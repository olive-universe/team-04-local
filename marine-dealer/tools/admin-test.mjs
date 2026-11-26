// 관리자 승인 · 서버 점수 · 입찰 시험 (supabase/002-admin-server-score.sql 적용 뒤)
// 세 단계로 나눠 돌린다. 관리자 지정은 공개 키로 할 수 없어서, 단계 사이에 대시보드 SQL Editor에서 한 줄을 실행한다.
//   1) node tools/admin-test.mjs setup <상태파일.json>   → 판매자·매수인 시험 계정, 정상 매물 1·사기 의심 매물 1 등록
//      (대시보드) insert into public.admins (user_id) values ('<출력된 매수인 id>');
//   2) node tools/admin-test.mjs run <상태파일.json>     → 관리자 목록·승인·공개 확인·입찰·판매자 확인·화면 관리자 버튼
//   3) node tools/admin-test.mjs cleanup <상태파일.json> → 시험 매물 삭제
//      (대시보드) delete from public.admins where user_id = '<매수인 id>';  시험 계정은 Authentication → Users에서 삭제
// 상태 파일에는 시험 계정의 접속 토큰(1시간 유효)이 들어간다. 저장소 밖 임시 폴더에 두고, 끝나면 지운다.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';

const SB = 'https://cjyeupxawxockywampnk.supabase.co', KEY = 'sb_publishable_27rKHo-duFfaftW4PmBolg_r5mvaznN';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [mode, stateFile] = process.argv.slice(2);
if (!mode || !stateFile) { console.log('사용법: node tools/admin-test.mjs setup|run|cleanup <상태파일.json>'); process.exit(1); }
const ok = (label, pass, extra = '') => { console.log(`${pass ? '통과' : '실패'} · ${label}${extra ? ' — ' + extra : ''}`); if (!pass) process.exitCode = 1; };
const api = (path, tk, opt = {}) => fetch(SB + path, { ...opt, headers: { apikey: KEY, Authorization: 'Bearer ' + (tk || KEY), 'Content-Type': 'application/json', ...(opt.headers || {}) } });
const json = async r => { try { return await r.json(); } catch { return null; } };

async function signUp(tag) {
  const email = `md-test-${tag}-${Date.now()}@marinedealer-test.com`, pw = randomBytes(12).toString('base64url');
  const r = await api('/auth/v1/signup', null, { method: 'POST', body: JSON.stringify({ email, password: pw }) }); const j = await json(r);
  if (!j || !j.access_token) throw new Error('가입 실패: ' + r.status);
  return { email, uid: j.user.id, at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
}
async function addListing(tk, body, priv) {
  const r = await api('/rest/v1/listings', tk, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(body) });
  const [row] = await json(r); if (!row) throw new Error('등록 실패 ' + r.status);
  const r2 = await api('/rest/v1/listing_private', tk, { method: 'POST', body: JSON.stringify({ listing_id: row.id, ...priv }) });
  if (!r2.ok) throw new Error('개인정보 등록 실패 ' + r2.status);
  const [s] = await json(await api(`/rest/v1/listings?select=status,risk_server,signals_server&id=eq.${row.id}`, tk));
  return { id: row.id, ...s };
}

if (mode === 'setup') {
  const seller = await signUp('seller'), buyer = await signUp('buyer');
  const base = { boat_type: 'sail', length_ft: 33, year: 2019, port: 'thebay', price_man: 21000, d1: 'no', d2: 'no', d3: 'no', d4: 'no', photo_paths: [], risk_client: 0, signals: [] };
  const good = await addListing(seller.at, { ...base, name: '시험정상호', photo_hashes: ['ffffffffffffffff'], shots: ['full','hull','deck','eng','nav','cabin','doc'] }, { reg_owner: '홍길동', id_name: '홍 길동' });
  ok('정상 매물: 서버가 점수를 계산함', good.risk_server != null, `점수 ${good.risk_server} · 상태 ${good.status} · ${good.signals_server.map(s => s.ko).join(' / ')}`);
  ok('정상 매물: 검수 대기', good.status === 'pending');
  // 화면 점수를 0으로 속여 보내도, 서버가 명의 불일치·알려진 사진(「Bavaria SR36」 지문)·'모름'을 잡아 노출 중단해야 한다
  const bad = await addListing(seller.at, { ...base, name: '시험의심호', price_man: 9000, d3: 'unk', d4: 'unk', photo_hashes: ['80808079ce1c60c0'], risk_client: 0 }, { reg_owner: '김철수', id_name: '홍길동' });
  ok('사기 의심 매물: 화면 점수 0을 무시하고 서버가 노출 중단', bad.status === 'blocked' && bad.risk_server >= 70, `점수 ${bad.risk_server} · ${bad.signals_server.map(s => s.ko).join(' / ')}`);
  const r = await api('/rest/v1/rpc/admin_queue', buyer.at, { method: 'POST', body: '{}' });
  ok('관리자가 아닌 계정은 검수 목록 거부', r.status === 403, 'HTTP ' + r.status);
  const r3 = await api('/rest/v1/rpc/recompute_risk', seller.at, { method: 'POST', body: JSON.stringify({ p_id: good.id }) });
  ok('점수 계산 함수를 이용자가 직접 못 부름', r3.status === 401 || r3.status === 403 || r3.status === 404, 'HTTP ' + r3.status);
  writeFileSync(stateFile, JSON.stringify({ seller, buyer, good: good.id, bad: bad.id }));
  console.log(`\n다음: 대시보드 SQL Editor에서 실행 → insert into public.admins (user_id) values ('${buyer.uid}');`);
}

if (mode === 'run') {
  const st = JSON.parse(readFileSync(stateFile, 'utf8')); const { seller, buyer } = st;
  const isAdm = await json(await api('/rest/v1/rpc/is_admin', buyer.at, { method: 'POST', body: '{}' }));
  ok('매수인 계정이 관리자로 지정됨', isAdm === true);
  const q = await json(await api('/rest/v1/rpc/admin_queue', buyer.at, { method: 'POST', body: '{}' }));
  const mine = (q || []).filter(x => x.id === st.good || x.id === st.bad);
  ok('관리자 검수 목록에 시험 매물 2건', mine.length === 2);
  const g = mine.find(x => x.id === st.good);
  ok('관리자는 등록 명의·본인인증 이름을 봄', g && g.reg_owner === '홍길동' && g.id_name === '홍 길동');
  let r = await api('/rest/v1/rpc/admin_set_status', buyer.at, { method: 'POST', body: JSON.stringify({ p_id: st.good, p_status: 'approved', p_note: 'admin-test' }) });
  ok('관리자가 정상 매물 공개', r.ok, 'HTTP ' + r.status);
  r = await api('/rest/v1/rpc/admin_set_status', seller.at, { method: 'POST', body: JSON.stringify({ p_id: st.bad, p_status: 'approved' }) });
  ok('관리자가 아닌 판매자는 공개 못 함', r.status === 403, 'HTTP ' + r.status);
  const anon = await json(await api(`/rest/v1/listings?select=id,status&id=eq.${st.good}`, null));
  ok('공개 매물은 로그인 안 한 사람에게도 보임', anon && anon.length === 1 && anon[0].status === 'approved');
  const anonBad = await json(await api(`/rest/v1/listings?select=id&id=eq.${st.bad}`, null));
  ok('노출 중단 매물은 안 보임', anonBad && anonBad.length === 0);
  r = await api('/rest/v1/bids', seller.at, { method: 'POST', body: JSON.stringify({ listing_id: st.good, amount_man: 20000 }) });
  ok('판매자는 자기 매물에 입찰 못 함', r.status === 403 || r.status === 401, 'HTTP ' + r.status);
  r = await api('/rest/v1/bids', buyer.at, { method: 'POST', body: JSON.stringify({ listing_id: st.good, amount_man: 20500 }) });
  ok('매수인이 공개 매물에 입찰', r.ok, 'HTTP ' + r.status);
  r = await api('/rest/v1/bids', buyer.at, { method: 'POST', body: JSON.stringify({ listing_id: st.bad, amount_man: 9000 }) });
  ok('노출 중단 매물에는 입찰 못 함', r.status === 403 || r.status === 401, 'HTTP ' + r.status);
  const sb = await json(await api(`/rest/v1/bids?select=amount_man&listing_id=eq.${st.good}`, seller.at));
  ok('판매자가 받은 입찰을 봄', sb && sb.length === 1 && +sb[0].amount_man === 20500);
  const ab = await json(await api(`/rest/v1/bids?select=amount_man&listing_id=eq.${st.good}`, null));
  ok('로그인 안 한 사람은 입찰 금액을 못 봄', !Array.isArray(ab) || ab.length === 0);

  // 화면: 관리자 세션으로 열면 '관리자' 버튼과 검수 창이 보이는지 (크롬 헤드리스)
  const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PAGE = pathToFileURL(join(ROOT, 'index.html')).href;
  const prof = mkdtempSync(join(tmpdir(), 'md-adm-'));
  const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9336', `--user-data-dir=${prof}`, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
  const sleep = ms => new Promise(res => setTimeout(res, ms)); let ws, id = 0; const pend = new Map(); const errors = [];
  try {
    let url; for (let i = 0; i < 40 && !url; i++) { try { const l = await (await fetch('http://127.0.0.1:9336/json')).json(); url = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!url) await sleep(250); }
    ws = new WebSocket(url); await new Promise(res => ws.onopen = res);
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.no(d.error) : p.ok(d.result); }
      if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
      if (d.method === 'Log.entryAdded' && /Content Security|Refused/i.test(d.params.entry.text)) errors.push('CSP: ' + d.params.entry.text); };
    const send = (method, params = {}) => new Promise((res, no) => { const i = ++id; pend.set(i, { ok: res, no }); ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async expr => { const x = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (x.exceptionDetails) throw new Error(JSON.stringify(x.exceptionDetails)); return x.result.value; };
    await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
    await send('Page.navigate', { url: PAGE }); await sleep(1500);
    await ev(`localStorage.setItem('md-sb', ${JSON.stringify(JSON.stringify({ at: buyer.at, rt: buyer.rt, exp: buyer.exp, uid: buyer.uid, email: buyer.email }))}); 1`);
    await send('Page.reload'); await sleep(4000);
    const vis = await ev(`!document.getElementById('admBtn').hidden`);
    ok('화면: 관리자 계정에 "관리자" 버튼 보임', vis);
    await ev(`document.getElementById('admBtn').click(); 1`); await sleep(3000);
    const txt = await ev(`document.getElementById('admBody').innerText.replace(/\\s+/g,' ')`);
    ok('화면: 검수 창에 시험 매물과 서버 점수', /시험의심호/.test(txt) && /서버 점수/.test(txt), txt.slice(0, 120));
    const card = await ev(`(()=>{ const c=[...document.querySelectorAll('.lcard')].find(x=>/시험정상호/.test(x.innerText)); return c?c.innerText.replace(/\\s+/g,' ').slice(0,80):'' })()`);
    ok('화면: 공개된 시험 매물이 목록 카드로 보임', !!card, card);
    ok('화면 오류 없음', errors.length === 0, errors.join(' | ').slice(0, 200));
  } finally { try { ws && ws.close(); } catch {} ch.kill(); }
}

if (mode === 'cleanup') {
  const st = JSON.parse(readFileSync(stateFile, 'utf8'));
  for (const lid of [st.good, st.bad]) { const r = await api(`/rest/v1/listings?id=eq.${lid}`, st.seller.at, { method: 'DELETE' }); console.log(`시험 매물 삭제 HTTP ${r.status}`); }
  console.log(`남은 시험 계정: ${st.seller.email}, ${st.buyer.email} (Authentication → Users에서 삭제)`);
  console.log(`대시보드에서 실행: delete from public.admins where user_id = '${st.buyer.uid}';`);
}
