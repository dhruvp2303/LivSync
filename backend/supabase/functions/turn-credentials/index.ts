// Supabase Edge Function: Issue short-lived WebRTC TURN credentials (RFC 5766 / coturn HMAC-SHA1)
// Never expose TURN_SECRET in frontend source code.
// Deploy with:
//   supabase secrets set TURN_SECRET=... TURN_URLS=turn:turn.yourdomain.com:3478,turns:turn.yourdomain.com:5349
//   supabase functions deploy turn-credentials

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const STUN_FALLBACK = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

async function hmacSha1Base64(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const turnSecret = Deno.env.get('TURN_SECRET');
    const turnUrlsRaw = Deno.env.get('TURN_URLS');

    if (!turnSecret || !turnUrlsRaw) {
      return new Response(
        JSON.stringify({
          iceServers: STUN_FALLBACK,
          turnConfigured: false,
          ttlSeconds: 3600,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const ttlSeconds = 3600; // 1 hour short-lived credential
    const unixExpiry = Math.floor(Date.now() / 1000) + ttlSeconds;
    const username = `${unixExpiry}:${user.id}`;
    const credential = await hmacSha1Base64(turnSecret, username);
    const urls = turnUrlsRaw
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);

    return new Response(
      JSON.stringify({
        iceServers: [
          ...STUN_FALLBACK,
          {
            urls,
            username,
            credential,
          },
        ],
        turnConfigured: true,
        ttlSeconds,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
