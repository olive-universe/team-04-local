// Supabase Edge Function: lookup-vessel
// 해양수산부_선박제원정보 서비스(공공데이터포털 15055851)를 서버에서 대신 불러,
// 매물 등록 폼의 "공적 기록 대조"에 필요한 칸만 돌려준다. 인증키는 화면에 보내지 않는다.
//
// 근거: research/2026-11-26-거래앱-선박-공개API-조사.md (2026-11-26 보강)
//  - 한글 선박명 검색은 결과가 맞지 않아 쓰지 않는다. 호출부호 또는 영문명만 받는다.
//
// 비밀 설정: supabase secrets set MOF_SERVICE_KEY=<공공데이터포털 일반 인증키(Decoding)>
// 배포:      supabase functions deploy lookup-vessel --no-verify-jwt
//            (화면의 공개용 키는 JWT가 아니라서 JWT 검사를 끈다. 입력 검사·결과 수 제한으로 막는다.)
// 호출:      GET /functions/v1/lookup-vessel?clsgn=17951   또는   ?eng=PAPARAGI

const API = 'https://apis.data.go.kr/1192000/SicsVsslManp3/Info3';
const CLSGN_RE = /^[A-Z0-9]{2,10}$/;
const ENG_RE = /^[A-Z0-9][A-Z0-9 .\-]{1,39}$/;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function tag(xml: string, name: string): string {
  const m = xml.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return m ? m[1].trim() : '';
}

function num(v: string): number | null {
  if (v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'GET') return json({ error: 'method' }, 405);

  const key = Deno.env.get('MOF_SERVICE_KEY') ?? '';
  if (!key) return json({ error: 'server_key_missing' }, 500);

  const u = new URL(req.url);
  const clsgn = (u.searchParams.get('clsgn') ?? '').trim().toUpperCase();
  const eng = (u.searchParams.get('eng') ?? '').trim().toUpperCase().replace(/\s+/g, ' ');

  const q = new URLSearchParams({ serviceKey: key, pageNo: '1', numOfRows: '5' });
  if (clsgn) {
    if (!CLSGN_RE.test(clsgn)) return json({ error: 'bad_input' }, 400);
    q.set('clsgn', clsgn);
  } else if (eng) {
    if (!ENG_RE.test(eng)) return json({ error: 'bad_input' }, 400);
    q.set('vsslNm', eng);
  } else {
    return json({ error: 'bad_input' }, 400);
  }

  let xml = '';
  try {
    const r = await fetch(`${API}?${q}`, { signal: AbortSignal.timeout(10000) });
    xml = await r.text();
  } catch {
    return json({ error: 'upstream' }, 502);
  }
  if (tag(xml, 'resultCode') !== '00') return json({ error: 'upstream' }, 502);

  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5).map(([, it]) => ({
    clsgn: tag(it, 'clsgn'),
    korName: tag(it, 'vsslKorNm'),
    engName: tag(it, 'vsslEngNm'),
    kind: tag(it, 'vsslKnd'),
    nation: tag(it, 'vsslNlty'),
    grossTon: num(tag(it, 'grtg')),
    totalLengthM: num(tag(it, 'vsslTotLt')),
    widthM: num(tag(it, 'shdth')),
    built: tag(it, 'vsslCnstrDt').slice(0, 10),
  }));

  return json({
    source: '해양수산부_선박제원정보 서비스 (공공데이터포털)',
    sourceUrl: 'https://www.data.go.kr/data/15055851/openapi.do',
    total: num(tag(xml, 'totalCount')) ?? items.length,
    items,
  });
});
