// 서버(Supabase) 연결 시험. 실행: node tools/server-test.mjs
// 하는 일: 화면에서 시험용 계정으로 가입 → 매물 등록(사진 1장) → 서버에 저장됐는지, 상태가 '검수 대기'인지,
//          개인정보가 본인에게만 보이는지, 로그인 안 한 사람에게 안 보이는지 확인 → 시험 매물·사진 삭제.
// 남는 것: 시험용 계정 1개 (공개 키로는 계정을 지울 수 없음). Supabase → Authentication → Users에서 지운다.
// 비밀번호는 매번 새로 만들고 화면에 찍지 않는다.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = pathToFileURL(join(ROOT, 'index.html')).href;
const PHOTO = join(ROOT, 'assets', 'yacht-06-cabin.jpg');
const SB = 'https://cjyeupxawxockywampnk.supabase.co', KEY = 'sb_publishable_27rKHo-duFfaftW4PmBolg_r5mvaznN';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const EMAIL = `md-test-${Date.now()}@marinedealer-test.com`;
const PW = randomBytes(12).toString('base64url');

const prof = mkdtempSync(join(tmpdir(), 'md-srv-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9335', `--user-data-dir=${prof}`, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map(); const errors = [];
async function connect() { for (let i = 0; i < 40; i++) { try { const l = await (await fetch('http://127.0.0.1:9335/json')).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(250); } throw new Error('no chrome'); }
const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const ok = (label, pass, extra = '') => console.log(`${pass ? '통과' : '실패'} · ${label}${extra ? ' — ' + extra : ''}`);
const api = (path, tk, opt = {}) => fetch(SB + path, { ...opt, headers: { apikey: KEY, Authorization: 'Bearer ' + (tk || KEY), 'Content-Type': 'application/json', ...(opt.headers || {}) } });

let session = null, listingId = null, paths = [];
try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.no(d.error) : p.ok(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Log.entryAdded' && /Content Security|Refused/i.test(d.params.entry.text)) errors.push('CSP: ' + d.params.entry.text); };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Page.navigate', { url: PAGE }); await sleep(3000);

  // 1) 가입 (화면에서)
  await ev(`document.getElementById('acctBtn').click(); 1`); await sleep(300);
  await ev(`(()=>{const f=document.getElementById('authForm'); f.email.value=${JSON.stringify(EMAIL)}; f.pw.value=${JSON.stringify(PW)}; document.getElementById('auUp').click(); return 1})()`);
  await sleep(4000);
  const acct = await ev(`document.getElementById('acctBtn').textContent+' | '+document.getElementById('aerr').textContent`);
  session = await ev(`JSON.parse(localStorage.getItem('md-sb')||'null')`);
  ok('회원가입·로그인', !!session, acct);
  if (!session) throw new Error('가입 실패로 중단');

  // 2) 매물 등록 (화면에서, 로그인 상태 → 서버 저장)
  await ev(`document.getElementById('sellBtn').click(); 1`); await sleep(300);
  const mode = await ev(`document.getElementById('sfMode').textContent`);
  ok('등록 창에 "서버에 저장" 안내', /서버/.test(mode), mode.slice(0, 40));
  await ev(`(()=>{const f=document.getElementById('sellForm'); f.type.value='sail'; f.nm.value='시험호'; f.ft.value=33; f.yr.value=2019; f.port.value='thebay'; f.man.value=21000; f.owner.value='홍길동'; f.idName.value='홍길동'; ['d1','d2','d3','d4'].forEach(k=>f[k].value='no'); f.agree.checked=true; return 1})()`);
  const { root } = await send('DOM.getDocument'); const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#sfPhotos' });
  await send('DOM.setFileInputFiles', { nodeId, files: [PHOTO] });
  await ev(`document.getElementById('sfPhotos').dispatchEvent(new Event('change')); document.getElementById('sfSubmit').click(); 1`);
  await sleep(6000);
  const res = await ev(`(()=>{const b=document.getElementById('sellResult'); return b.hidden?('FORM: '+document.getElementById('ferr').textContent):b.innerText.replace(/\\s+/g,' ').slice(0,80)})()`);
  ok('화면 등록 결과', !res.startsWith('FORM'), res);

  // 3) 서버 확인 (본인 토큰)
  const mine = await (await api('/rest/v1/listings?select=id,name,status,owner_id,photo_paths&name=eq.' + encodeURIComponent('시험호'), session.at)).json();
  listingId = mine[0]?.id; paths = mine[0]?.photo_paths || [];
  ok('서버에 매물 저장', mine.length === 1, mine[0] ? `상태=${mine[0].status}, 사진 ${paths.length}장` : JSON.stringify(mine).slice(0, 80));
  ok('상태는 서버가 정함 (검수 대기)', mine[0]?.status === 'pending');
  ok('주인 = 가입한 계정', mine[0]?.owner_id === session.uid);
  const priv = await (await api('/rest/v1/listing_private?select=reg_owner&listing_id=eq.' + listingId, session.at)).json();
  ok('개인정보: 본인에게 보임', priv.length === 1);
  const img = paths[0] ? await fetch(`${SB}/storage/v1/object/public/listing-photos/${paths[0]}`) : { status: 0 };
  ok('사진이 보관함에 올라감', img.status === 200, 'HTTP ' + img.status);

  // 4) 남이 보면 (로그인 안 함)
  const anon = await (await api('/rest/v1/listings?select=id&id=eq.' + listingId)).json();
  ok('로그인 안 한 사람에게 검수 대기 매물 안 보임', Array.isArray(anon) && anon.length === 0);
  const anonPriv = await api('/rest/v1/listing_private?select=reg_owner');
  ok('로그인 안 한 사람은 개인정보 표 접근 거부', anonPriv.status === 401 || anonPriv.status === 403, 'HTTP ' + anonPriv.status);
  // 상태를 직접 'approved'로 바꾸려는 시도 → 막혀야 함
  const hack = await api('/rest/v1/listings?id=eq.' + listingId, session.at, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) });
  ok('본인도 상태를 "공개"로 직접 못 바꿈', hack.status === 401 || hack.status === 403, 'HTTP ' + hack.status);

  // 5) 새로 고침 뒤에도 목록에 있음 (서버에서 다시 불러옴)
  await send('Page.reload'); await sleep(4000);
  const names = await ev(`[...document.querySelectorAll('#cards .lcard .nm')].map(n=>n.textContent).join(' / ')`);
  ok('새로 고침 뒤 서버 매물 표시', names.includes('시험호'), names.slice(0, 60));
  console.log('\n[에러]', errors.length ? errors.join('\n') : '없음');
} catch (e) { console.error('시험 중단:', e.message); process.exitCode = 1; }
finally {
  // 6) 정리: 시험 매물과 사진 삭제
  if (session && listingId) {
    for (const p of paths) await api(`/storage/v1/object/listing-photos/${p}`, session.at, { method: 'DELETE' });
    const del = await api('/rest/v1/listings?id=eq.' + listingId, session.at, { method: 'DELETE' });
    console.log(`정리: 시험 매물 삭제 HTTP ${del.status}, 사진 ${paths.length}장 삭제 요청`);
  }
  if (session) console.log(`남은 시험 계정: ${EMAIL} (Supabase → Authentication → Users에서 삭제)`);
  try { ws?.close(); } catch {} ch.kill();
}
