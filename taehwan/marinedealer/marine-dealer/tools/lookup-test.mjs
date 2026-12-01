// 매물 등록 폼의 "공적 기록과 대조" 버튼을 크롬 원격 제어(CDP)로 실제로 눌러 본다. (2026-11-26)
// 서버 함수 lookup-vessel(Supabase)과 해양수산부 선박제원 API가 살아 있어야 한다.
// 사용: node tools/lookup-test.mjs [스크린샷경로.png]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGE = 'file:///C:/Users/GG/OneDrive/Documents/llm-academy/marine-dealer/index.html';
const SHOT = process.argv[2];
const prof = mkdtempSync(join(tmpdir(), 'md-lookup-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${prof}`, '--window-size=1280,1400', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let ws, id = 0; const pend = new Map(); const errors = [];
async function connect() {
  for (let i = 0; i < 40; i++) { try { const l = await (await fetch('http://127.0.0.1:9334/json')).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(250); }
  throw new Error('no chrome');
}
const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };

const check = async (label, fill) => {
  await ev(`(()=>{const f=document.getElementById('sellForm'); ${fill}; return 1;})()`);
  await ev(`document.getElementById('sfRegBtn').click(); 1`);
  for (let i = 0; i < 40; i++) { await sleep(500); const busy = await ev(`document.getElementById('sfRegBtn').disabled`); if (!busy) break; }
  const out = await ev(`document.getElementById('sfRegOut').innerText.replace(/\\s+/g,' ').slice(0,400)`);
  console.log(`\n[${label}]`, out);
  return out;
};

try {
  ws = new WebSocket(await connect());
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.no(d.error) : p.ok(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Log.entryAdded' && /Content Security|Refused/i.test(d.params.entry.text)) errors.push('CSP: ' + d.params.entry.text); };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Page.navigate', { url: PAGE }); await sleep(2500);
  await ev(`document.getElementById('sellBtn').click(); 1`); await sleep(300);

  const a = await check('호출부호 17951 · 39ft · 1986 (맞는 값)', `f.nm.value='파파라기'; f.clsgn.value='17951'; f.ft.value=39; f.yr.value=1986`);
  const b = await check('호출부호 17951 · 45ft · 2005 (틀린 값)', `f.ft.value=45; f.yr.value=2005`);
  const c = await check('호출부호 없음 · 영문명 CELESTIAL SOUND', `f.clsgn.value=''; f.nm.value='Celestial Sound'; f.ft.value=72; f.yr.value=2024`);
  const d = await check('호출부호 없음 · 한글명만', `f.clsgn.value=''; f.nm.value='파파라기'`);
  const e = await check('없는 호출부호 ZZZZ99', `f.clsgn.value='ZZZZ99'`);

  const pass = [
    /파파라기/.test(a) && (a.match(/입력값과 맞아요/g) || []).length === 2,
    (b.match(/입력값과 달라요/g) || []).length === 2,
    /CELESTIAL SOUND/.test(c),
    /호출부호나 영문 배 이름/.test(d),
    /찾지 못했어요/.test(e),
  ];
  console.log('\n[판정]', pass.map((p, i) => `${'abcde'[i]}:${p ? '통과' : '실패'}`).join(' '));

  if (SHOT) {
    await check('스크린샷용', `f.nm.value='파파라기'; f.clsgn.value='17951'; f.ft.value=39; f.yr.value=1986`);
    await ev(`document.getElementById('sfReg').scrollIntoView({block:'center'}); 1`); await sleep(300);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(SHOT, Buffer.from(data, 'base64'));
    console.log('\n[스크린샷]', SHOT);
  }
  console.log('\n[에러]', errors.length ? errors.join('\n') : '없음');
  if (errors.length || pass.includes(false)) process.exitCode = 1;
} catch (err) {
  console.error('실패:', err.message); process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  ch.kill();
}
