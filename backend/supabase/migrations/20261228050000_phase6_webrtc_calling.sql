-- ============================================================================
-- LivSync Phase 6: WebRTC Voice & Video Calling Schema & State Machine
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.call_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  caller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  callee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  call_type text NOT NULL CHECK (call_type IN ('audio', 'video')),
  status text NOT NULL DEFAULT 'initiating'
    CHECK (status IN (
      'initiating',
      'ringing',
      'accepted',
      'connecting',
      'connected',
      'ended',
      'declined',
      'busy',
      'unanswered',
      'failed',
      'cancelled'
    )),
  end_reason text,
  started_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (caller_id <> callee_id)
);

CREATE INDEX IF NOT EXISTS idx_call_sessions_callee_active
  ON public.call_sessions(callee_id, status, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_call_sessions_caller_active
  ON public.call_sessions(caller_id, status, started_at DESC);

ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.call_sessions TO authenticated;

DROP POLICY IF EXISTS "read_own_call_sessions" ON public.call_sessions;
CREATE POLICY "read_own_call_sessions"
  ON public.call_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = callee_id);

DROP POLICY IF EXISTS "insert_own_call_sessions" ON public.call_sessions;
CREATE POLICY "insert_own_call_sessions"
  ON public.call_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = caller_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = call_sessions.conversation_id
        AND ((c.participant_one = caller_id AND c.participant_two = callee_id)
          OR (c.participant_two = caller_id AND c.participant_one = callee_id))
    )
  );

DROP POLICY IF EXISTS "update_own_call_sessions" ON public.call_sessions;
CREATE POLICY "update_own_call_sessions"
  ON public.call_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = caller_id OR auth.uid() = callee_id)
  WITH CHECK (auth.uid() = caller_id OR auth.uid() = callee_id);

-- WebRTC Signaling Messages (SDP Offer/Answer & ICE Candidates)
CREATE TABLE IF NOT EXISTS public.call_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid NOT NULL REFERENCES public.call_sessions(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  signal_type text NOT NULL CHECK (signal_type IN ('offer', 'answer', 'ice-candidate', 'renegotiate')),
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_call_signals_call_id
  ON public.call_signals(call_id, created_at ASC);

ALTER TABLE public.call_signals ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.call_signals TO authenticated;

DROP POLICY IF EXISTS "read_own_call_signals" ON public.call_signals;
CREATE POLICY "read_own_call_signals"
  ON public.call_signals FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.call_sessions cs
      WHERE cs.id = call_signals.call_id
        AND (auth.uid() = cs.caller_id OR auth.uid() = cs.callee_id)
    )
  );

DROP POLICY IF EXISTS "insert_own_call_signals" ON public.call_signals;
CREATE POLICY "insert_own_call_signals"
  ON public.call_signals FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.call_sessions cs
      WHERE cs.id = call_signals.call_id
        AND (auth.uid() = cs.caller_id OR auth.uid() = cs.callee_id)
        AND cs.status IN ('initiating', 'ringing', 'accepted', 'connecting', 'connected')
    )
  );

-- Server-coordinated call initiation RPC (authorizes conversation, checks blocks & busy state)
CREATE OR REPLACE FUNCTION public.initiate_call_session(
  p_callee_id uuid,
  p_call_type text
)
RETURNS TABLE (
  call_id uuid,
  conversation_id uuid,
  status text,
  started_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id uuid := auth.uid();
  v_p1 uuid;
  v_p2 uuid;
  v_conv_id uuid;
  v_busy boolean;
  v_call_id uuid;
  v_started_at timestamptz;
  v_status text;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_callee_id IS NULL OR p_callee_id = v_caller_id THEN
    RAISE EXCEPTION 'Invalid callee';
  END IF;
  IF p_call_type NOT IN ('audio', 'video') THEN
    RAISE EXCEPTION 'Invalid call_type';
  END IF;

  -- Check block list
  IF EXISTS (
    SELECT 1 FROM public.blocked_users b
    WHERE (b.blocker_id = v_caller_id AND b.blocked_id = p_callee_id)
       OR (b.blocker_id = p_callee_id AND b.blocked_id = v_caller_id)
  ) THEN
    RAISE EXCEPTION 'Calling is blocked between these users';
  END IF;

  IF v_caller_id < p_callee_id THEN
    v_p1 := v_caller_id;
    v_p2 := p_callee_id;
  ELSE
    v_p1 := p_callee_id;
    v_p2 := v_caller_id;
  END IF;

  INSERT INTO public.conversations (participant_one, participant_two, last_message_at)
  VALUES (v_p1, v_p2, now())
  ON CONFLICT (participant_one, participant_two)
  DO UPDATE SET last_message_at = conversations.last_message_at
  RETURNING id INTO v_conv_id;

  -- Expire stale ringing calls older than 45 seconds
  UPDATE public.call_sessions
  SET status = 'unanswered', ended_at = now(), updated_at = now()
  WHERE (callee_id = p_callee_id OR caller_id = v_caller_id)
    AND status IN ('initiating', 'ringing')
    AND started_at < now() - interval '45 seconds';

  -- Check if callee is already in an active call
  SELECT EXISTS (
    SELECT 1 FROM public.call_sessions cs
    WHERE (cs.caller_id = p_callee_id OR cs.callee_id = p_callee_id)
      AND cs.status IN ('ringing', 'accepted', 'connecting', 'connected')
  ) INTO v_busy;

  v_status := CASE WHEN v_busy THEN 'busy' ELSE 'ringing' END;

  INSERT INTO public.call_sessions (
    conversation_id,
    caller_id,
    callee_id,
    call_type,
    status,
    ended_at
  )
  VALUES (
    v_conv_id,
    v_caller_id,
    p_callee_id,
    p_call_type,
    v_status,
    CASE WHEN v_busy THEN now() ELSE NULL END
  )
  RETURNING id, public.call_sessions.started_at INTO v_call_id, v_started_at;

  IF v_busy THEN
    INSERT INTO public.notifications (user_id, type, title, body, link_page)
    VALUES (
      p_callee_id,
      'call_missed',
      'Missed ' || p_call_type || ' call',
      'Someone tried to call you while you were on another call.',
      'connections'
    );
  END IF;

  RETURN QUERY SELECT v_call_id, v_conv_id, v_status, v_started_at;
END;
$$;

REVOKE ALL ON FUNCTION public.initiate_call_session(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.initiate_call_session(uuid, text) TO authenticated;

-- Server-coordinated state transitions with missed call notification recording
CREATE OR REPLACE FUNCTION public.transition_call_session(
  p_call_id uuid,
  p_next_status text,
  p_end_reason text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  status text,
  duration_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.call_sessions%ROWTYPE;
  v_duration integer := 0;
  v_answered timestamptz;
  v_ended timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_row
  FROM public.call_sessions cs
  WHERE cs.id = p_call_id
    AND (cs.caller_id = v_uid OR cs.callee_id = v_uid)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Call session not found or unauthorized';
  END IF;

  -- Prevent transitions out of terminal states
  IF v_row.status IN ('ended', 'declined', 'busy', 'unanswered', 'failed', 'cancelled') THEN
    RETURN QUERY SELECT v_row.id, v_row.status, v_row.duration_seconds;
    RETURN;
  END IF;

  v_answered := v_row.answered_at;
  v_ended := v_row.ended_at;

  IF p_next_status = 'connected' AND v_answered IS NULL THEN
    v_answered := now();
  END IF;

  IF p_next_status IN ('ended', 'declined', 'busy', 'unanswered', 'failed', 'cancelled') THEN
    v_ended := now();
    IF v_answered IS NOT NULL THEN
      v_duration := GREATEST(0, floor(extract(epoch FROM (v_ended - v_answered)))::integer);
    END IF;
  END IF;

  UPDATE public.call_sessions
  SET
    status = p_next_status,
    end_reason = COALESCE(p_end_reason, end_reason),
    answered_at = v_answered,
    ended_at = v_ended,
    duration_seconds = v_duration,
    updated_at = now()
  WHERE public.call_sessions.id = p_call_id;

  -- Record missed call notification for unanswered or cancelled ringing calls
  IF p_next_status IN ('unanswered', 'cancelled') AND v_row.status IN ('initiating', 'ringing') THEN
    INSERT INTO public.notifications (user_id, type, title, body, link_page)
    VALUES (
      v_row.callee_id,
      'call_missed',
      'Missed ' || v_row.call_type || ' call',
      'You missed a ' || v_row.call_type || ' call. Tap to open chat.',
      'connections'
    );
  END IF;

  RETURN QUERY SELECT p_call_id, p_next_status, v_duration;
END;
$$;

REVOKE ALL ON FUNCTION public.transition_call_session(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_call_session(uuid, text, text) TO authenticated;
