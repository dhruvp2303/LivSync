-- ============================================================================
-- LivSync Phase 5: Production-Grade Real-Time Messaging & E2EE Schema
-- ============================================================================
-- Adds:
--   1. Idempotent client_message_id, delivery/read timestamps, attachment metadata,
--      and E2EE ciphertext/metadata columns on public.messages
--   2. Per-participant soft-deletion & retention window on public.conversations
--   3. public.user_device_keys for ECDH P-256 public key distribution & rotation
--   4. profiles.last_seen_at for real presence fallback
--   5. Idempotent send_message_idempotent, mark_messages_delivered,
--      mark_messages_read, and delete_conversation_for_user RPCs
-- ============================================================================

-- 1. Profiles last_seen_at for real presence
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz DEFAULT now();

-- 2. Conversations soft-delete & retention
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS deleted_by_p1_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by_p2_at timestamptz,
  ADD COLUMN IF NOT EXISTS retention_days integer NOT NULL DEFAULT 365
    CHECK (retention_days BETWEEN 7 AND 3650);

-- 3. Messages idempotency, receipts, attachments & E2EE
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS client_message_id text,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS attachment_type text
    CHECK (attachment_type IS NULL OR attachment_type IN ('image', 'audio', 'video')),
  ADD COLUMN IF NOT EXISTS attachment_mime text,
  ADD COLUMN IF NOT EXISTS attachment_size integer,
  ADD COLUMN IF NOT EXISTS ciphertext text,
  ADD COLUMN IF NOT EXISTS encryption_meta jsonb,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_idempotency
  ON public.messages(conversation_id, sender_id, client_message_id)
  WHERE client_message_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_messages_unread
  ON public.messages(conversation_id, read_at)
  WHERE read_at IS NULL AND deleted_at IS NULL;

-- Allow recipients to acknowledge delivery/read receipts
GRANT UPDATE (delivered_at, read_at) ON public.messages TO authenticated;

DROP POLICY IF EXISTS "update_recipient_message_receipts" ON public.messages;
CREATE POLICY "update_recipient_message_receipts"
  ON public.messages FOR UPDATE
  TO authenticated
  USING (
    sender_id <> auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (auth.uid() = c.participant_one OR auth.uid() = c.participant_two)
    )
  )
  WITH CHECK (
    sender_id <> auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (auth.uid() = c.participant_one OR auth.uid() = c.participant_two)
    )
  );

-- 4. Device public keys for E2EE (private keys NEVER leave the client device)
CREATE TABLE IF NOT EXISTS public.user_device_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  key_version integer NOT NULL DEFAULT 1,
  public_key_jwk jsonb NOT NULL,
  fingerprint text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  rotated_at timestamptz,
  UNIQUE (user_id, device_id, key_version)
);

CREATE INDEX IF NOT EXISTS idx_user_device_keys_active
  ON public.user_device_keys(user_id, is_active, created_at DESC);

ALTER TABLE public.user_device_keys ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.user_device_keys TO authenticated;

DROP POLICY IF EXISTS "read_device_public_keys" ON public.user_device_keys;
CREATE POLICY "read_device_public_keys"
  ON public.user_device_keys FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "insert_own_device_public_keys" ON public.user_device_keys;
CREATE POLICY "insert_own_device_public_keys"
  ON public.user_device_keys FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_device_public_keys" ON public.user_device_keys;
CREATE POLICY "update_own_device_public_keys"
  ON public.user_device_keys FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Idempotent message send RPC (checks blocks, prevents duplicates, notifies recipient)
CREATE OR REPLACE FUNCTION public.send_message_idempotent(
  p_recipient_id uuid,
  p_client_message_id text,
  p_body text DEFAULT '',
  p_image_url text DEFAULT NULL,
  p_attachment_type text DEFAULT NULL,
  p_attachment_mime text DEFAULT NULL,
  p_attachment_size integer DEFAULT NULL,
  p_ciphertext text DEFAULT NULL,
  p_encryption_meta jsonb DEFAULT NULL
)
RETURNS TABLE (
  message_id uuid,
  conversation_id uuid,
  created_at timestamptz,
  was_duplicate boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender_id uuid := auth.uid();
  v_p1 uuid;
  v_p2 uuid;
  v_conv_id uuid;
  v_existing_id uuid;
  v_existing_ts timestamptz;
  v_msg_id uuid;
  v_msg_ts timestamptz;
BEGIN
  IF v_sender_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_recipient_id IS NULL OR p_recipient_id = v_sender_id THEN
    RAISE EXCEPTION 'Invalid recipient';
  END IF;
  IF p_client_message_id IS NULL OR length(trim(p_client_message_id)) = 0 THEN
    RAISE EXCEPTION 'client_message_id is required';
  END IF;

  -- Enforce block list in both directions
  IF EXISTS (
    SELECT 1 FROM public.blocked_users b
    WHERE (b.blocker_id = v_sender_id AND b.blocked_id = p_recipient_id)
       OR (b.blocker_id = p_recipient_id AND b.blocked_id = v_sender_id)
  ) THEN
    RAISE EXCEPTION 'Messaging is blocked between these users';
  END IF;

  IF v_sender_id < p_recipient_id THEN
    v_p1 := v_sender_id;
    v_p2 := p_recipient_id;
  ELSE
    v_p1 := p_recipient_id;
    v_p2 := v_sender_id;
  END IF;

  INSERT INTO public.conversations (participant_one, participant_two, last_message_at)
  VALUES (v_p1, v_p2, now())
  ON CONFLICT (participant_one, participant_two)
  DO UPDATE SET
    last_message_at = now(),
    deleted_by_p1_at = CASE WHEN conversations.participant_one = v_sender_id THEN NULL ELSE conversations.deleted_by_p1_at END,
    deleted_by_p2_at = CASE WHEN conversations.participant_two = v_sender_id THEN NULL ELSE conversations.deleted_by_p2_at END
  RETURNING id INTO v_conv_id;

  SELECT m.id, m.created_at
    INTO v_existing_id, v_existing_ts
  FROM public.messages m
  WHERE m.conversation_id = v_conv_id
    AND m.sender_id = v_sender_id
    AND m.client_message_id = p_client_message_id
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN QUERY SELECT v_existing_id, v_conv_id, v_existing_ts, true;
    RETURN;
  END IF;

  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    client_message_id,
    body,
    image_url,
    attachment_type,
    attachment_mime,
    attachment_size,
    ciphertext,
    encryption_meta
  )
  VALUES (
    v_conv_id,
    v_sender_id,
    p_client_message_id,
    COALESCE(p_body, ''),
    p_image_url,
    p_attachment_type,
    p_attachment_mime,
    p_attachment_size,
    p_ciphertext,
    p_encryption_meta
  )
  RETURNING id, public.messages.created_at INTO v_msg_id, v_msg_ts;

  -- Trigger notification without exposing encrypted message plaintext
  INSERT INTO public.notifications (user_id, type, title, body, link_page)
  VALUES (
    p_recipient_id,
    'message',
    'New encrypted message',
    'You received a new message in LivSync.',
    'connections'
  );

  RETURN QUERY SELECT v_msg_id, v_conv_id, v_msg_ts, false;
END;
$$;

REVOKE ALL ON FUNCTION public.send_message_idempotent(uuid, text, text, text, text, text, integer, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_message_idempotent(uuid, text, text, text, text, text, integer, text, jsonb) TO authenticated;

-- 6. Delivery & Read Receipt RPCs
CREATE OR REPLACE FUNCTION public.mark_messages_delivered(p_conversation_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RETURN 0; END IF;

  UPDATE public.messages m
  SET delivered_at = now()
  WHERE m.conversation_id = p_conversation_id
    AND m.sender_id <> v_uid
    AND m.delivered_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = p_conversation_id
        AND (c.participant_one = v_uid OR c.participant_two = v_uid)
    );
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_messages_delivered(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_messages_delivered(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_messages_read(p_conversation_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RETURN 0; END IF;

  UPDATE public.messages m
  SET delivered_at = COALESCE(m.delivered_at, now()),
      read_at = now()
  WHERE m.conversation_id = p_conversation_id
    AND m.sender_id <> v_uid
    AND m.read_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = p_conversation_id
        AND (c.participant_one = v_uid OR c.participant_two = v_uid)
    );
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_messages_read(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_messages_read(uuid) TO authenticated;

-- 7. Per-user conversation soft-deletion
CREATE OR REPLACE FUNCTION public.delete_conversation_for_user(p_conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  UPDATE public.conversations
  SET
    deleted_by_p1_at = CASE WHEN participant_one = v_uid THEN now() ELSE deleted_by_p1_at END,
    deleted_by_p2_at = CASE WHEN participant_two = v_uid THEN now() ELSE deleted_by_p2_at END
  WHERE id = p_conversation_id
    AND (participant_one = v_uid OR participant_two = v_uid);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_conversation_for_user(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_conversation_for_user(uuid) TO authenticated;
