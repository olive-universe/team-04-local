// Supabase Edge Function: verify-photo-hashes
// Storage(listing-photos)에 올라온 실제 이미지를 서버에서 읽어 9x8 dHash를 계산하고
// server_set_photo_hashes() RPC로 검증된 지문과 서버 리스크 점수를 갱신한다.
//
// 배포: supabase functions deploy verify-photo-hashes
// 호출: POST { "listing_id": "<uuid>" } (Authorization: Bearer <service_role or admin JWT>)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function computeDHash(img: Image): string {
  const resized = img.clone().resize(9, 8);
  const bitmap = resized.bitmap; // RGBA 4 bytes per pixel
  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let i = 0; i < 8; i++) {
      const a = (y * 9 + i) * 4;
      const b = a + 4;
      const ga = bitmap[a] * 0.299 + bitmap[a + 1] * 0.587 + bitmap[a + 2] * 0.114;
      const gb = bitmap[b] * 0.299 + bitmap[b + 1] * 0.587 + bitmap[b + 2] * 0.114;
      bits += ga > gb ? '1' : '0';
    }
  }
  return BigInt('0b' + bits).toString(16).padStart(16, '0');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Missing Supabase env' }), { status: 500 });
  }

  let body: { listing_id?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
  }

  const listingId = String(body?.listing_id ?? '').trim();
  if (!UUID_RE.test(listingId)) {
    return new Response(JSON.stringify({ error: 'Invalid listing_id' }), { status: 400 });
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const { data: listing, error: fetchErr } = await admin
    .from('listings')
    .select('id, photo_paths')
    .eq('id', listingId)
    .single();

  if (fetchErr || !listing) {
    return new Response(JSON.stringify({ error: 'Listing not found' }), { status: 404 });
  }

  const paths: string[] = Array.isArray(listing.photo_paths) ? listing.photo_paths : [];
  const hashes: string[] = [];

  for (const path of paths) {
    const { data: fileData, error: dlErr } = await admin.storage
      .from('listing-photos')
      .download(path);
    if (dlErr || !fileData) {
      return new Response(JSON.stringify({ error: `Failed to download ${path}` }), { status: 422 });
    }
    const bytes = new Uint8Array(await fileData.arrayBuffer());
    const img = await Image.decode(bytes);
    hashes.push(computeDHash(img));
  }

  const { error: rpcErr } = await admin.rpc('server_set_photo_hashes', {
    p_id: listingId,
    p_hashes: hashes,
  });

  if (rpcErr) {
    return new Response(JSON.stringify({ error: rpcErr.message }), { status: 500 });
  }

  return new Response(
    JSON.stringify({ ok: true, listing_id: listingId, hash_verified: true, count: hashes.length }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
});
