// 접근성·성능 자동 점검 (크롬 원격 제어 CDP). 실행: node tools/a11y-test.mjs
// 1) 첫 화면에서 불러온 파일 크기 합계 (목표 1MB 안)
// 2) 화면 5개의 글자 색 대비 (작은 글씨 4.5:1, 큰 글씨 3:1)
// 3) Tab 키로만 홈 화면을 끝까지 돌기: 초점이 보이는지, 이름 없는 버튼·링크가 있는지
// 4) 등록 창: Enter로 열고, 초점이 창 안에 있는지, Esc로 닫히고 초점이 돌아오는지
// 화면낭독기(NVDA 등)로 직접 듣는 시험은 아니다. 그건 사람이 따로 해야 한다.
import { spawn } from 'node:child_process';
import { mkdtempSync, statSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = pathToFileURL(join(ROOT, 'index.html')).href;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prof = mkdtempSync(join(tmpdir(), 'md-a11y-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${prof}`, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map(); const errors = []; const urls = [];
async function connect() {
  for (let i = 0; i < 40; i++) { try { const l = await (await fetch('http://127.0.0.1:9334/json')).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(250); }
  throw new Error('no chrome');
}
const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const key = async (k, code, kc, mods = 0) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: kc, modifiers: mods, ...(k === 'Enter' ? { text: String.fromCharCode(13) } : {}) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: kc, modifiers: mods }); };
const tab = () => key('Tab', 'Tab', 9);

// 페이지 안에서 돌릴 대비 계산
const CONTRAST = `(()=>{
  const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
  const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);return {c:p.slice(0,3),a:p.length>3?p[3]:1}};
  const bgOf=el=>{for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none')return null;const b=parse(cs.backgroundColor);if(b&&b.a>=.95)return b.c;}return [255,255,255]};
  const out=[];const seen=new Set();
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){const n=w.currentNode;if(!n.textContent.trim())continue;const el=n.parentElement;if(!el||seen.has(el))continue;seen.add(el);
    const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity===0)continue;
    if(el.closest('[hidden],[aria-hidden=true],dialog:not([open])'))continue;
    const fg=parse(cs.color);const bg=bgOf(el);if(!fg||!bg)continue;
    const L1=lum(fg.c),L2=lum(bg);const ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
    const size=parseFloat(cs.fontSize),bold=+cs.fontWeight>=700;const large=size>=24||(bold&&size>=18.66);
    const need=large?3:4.5; if(ratio<need) out.push({text:n.textContent.trim().slice(0,30),ratio:+ratio.toFixed(2),need,color:cs.color,size});}
  return out;})()`;

try {
  ws = new WebSocket(await connect());
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.no(d.error) : p.ok(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Network.requestWillBeSent') urls.push(d.params.request.url);
    if (d.method === 'Log.entryAdded' && /Content Security|Refused/i.test(d.params.entry.text)) errors.push('CSP: ' + d.params.entry.text); };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Page.navigate', { url: PAGE }); await sleep(3000);
  // 첫 인사 말풍선이 대비 측정을 가리지 않게 닫아 둔다
  await ev(`localStorage.setItem('md-greeted','1'); 1`); urls.length = 0; await send('Page.reload'); await sleep(3000);

  // 1) 첫 화면 전송량 (디스크 파일 크기로 계산)
  const res = urls.filter(u => u.startsWith('file:'));
  let total = 0, wire = 0; const rows = [];
  for (const u of [...new Set(res)]) { try { const p = fileURLToPath(u.split('#')[0].split('?')[0]); const sz = statSync(p).size; total += sz; wire += /\.(html|js|webmanifest|css|json)$/.test(p) ? gzipSync(readFileSync(p)).length : sz; rows.push([Math.round(sz / 1024), p.replace(ROOT, '')]); } catch {} }
  rows.sort((a, b) => b[0] - a[0]);
  console.log(`\n[1. 첫 화면 전송량] 디스크 ${Math.round(total / 1024)}KB · 서버 압축(gzip) 시 실제 전송 ${Math.round(wire / 1024)}KB (목표 1,024KB 안) → ${wire <= 1024 * 1024 ? '통과' : '넘침'}`);
  rows.slice(0, 20).forEach(([k, p]) => console.log(`   ${String(k).padStart(5)}KB  ${p}`));

  // 2) 화면별 대비
  let bad = 0;
  // 2026-11-25 메뉴 4개 축 개편: t1은 매물 카드, t2~t4는 거래 가이드 카드로 들어간다
  const OPEN = { t0: "document.getElementById('tab-t0').click()", t1: "document.querySelector('#cards .lcard[data-go=t1]').click()", t2: "document.querySelector('.gd-card[data-tab=t2]').click()", t3: "document.querySelector('.gd-card[data-tab=t3]').click()", t4: "document.querySelector('.gd-card[data-tab=t4]').click()", t5: "document.getElementById('tab-t5').click()", t6: "document.getElementById('tab-t6').click()", t7: "document.getElementById('tab-t7').click()" };
  for (const t of ['t0', 't5', 't6', 't7', 't1', 't2', 't3', 't4']) {
    await ev(`${OPEN[t]}; 1`); await sleep(500);
    const f = await ev(CONTRAST); bad += f.length;
    console.log(`\n[2. 대비 · ${t}] 기준 미달 ${f.length}곳`); f.slice(0, 5).forEach(x => console.log(`   ${x.ratio} < ${x.need}  "${x.text}"  ${x.color} ${x.size}px`));
  }

  // 3) Tab 키로 홈 화면 돌기
  await ev(`document.getElementById('tab-t0').click(); document.activeElement.blur(); window.scrollTo(0,0); 1`); await sleep(300);
  const stops = []; let noRing = [], noName = [];
  for (let i = 0; i < 120; i++) {
    await tab(); await sleep(30);
    const s = await ev(`(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const cs=getComputedStyle(e);
      const ring=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0)||(cs.boxShadow&&cs.boxShadow!=='none');
      const name=(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')&&document.getElementById(e.getAttribute('aria-labelledby'))?.textContent||e.innerText||e.value||e.title||e.alt||(e.labels&&e.labels[0]&&e.labels[0].innerText)||'').trim();
      const tag=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'');
      return {tag,ring,name:name.slice(0,24)}})()`);
    if (!s) continue;
    if (stops.length && stops[0].tag === s.tag && stops.length > 3) break; // 한 바퀴 돎
    stops.push(s); if (!s.ring) noRing.push(s.tag); if (!s.name) noName.push(s.tag);
  }
  console.log(`\n[3. Tab 키] 초점 멈춤 ${stops.length}곳 · 초점 테두리 안 보임 ${noRing.length}곳 · 이름 없음 ${noName.length}곳`);
  if (noRing.length) console.log('   테두리 없음:', [...new Set(noRing)].slice(0, 8).join(', '));
  if (noName.length) console.log('   이름 없음:', [...new Set(noName)].slice(0, 8).join(', '));

  // 4) 등록 창 키보드 흐름
  await ev(`document.getElementById('sellBtn').focus(); 1`);
  await key('Enter', 'Enter', 13); await sleep(400);
  const inDlg = await ev(`!!document.activeElement.closest('#sellDlg') && document.getElementById('sellDlg').open`);
  // 모달 창의 마지막 칸 다음에는 브라우저 주소창으로 잠깐 나갔다 돌아오는 게 표준 동작이라 body는 허용한다
  let escaped = true, where = ''; for (let i = 0; i < 40; i++) { await tab(); const w = await ev(`(()=>{const e=document.activeElement;if(!e||e===document.body)return 'body';return e.closest('#sellDlg')?'in':(e.tagName+'#'+e.id)})()`); if (w !== 'in' && w !== 'body') { escaped = false; where = w; break; } }
  if (!escaped) console.log('   창 밖으로 나간 초점:', where);
  await key('Escape', 'Escape', 27); await sleep(300);
  const closed = await ev(`!document.getElementById('sellDlg').open`);
  const back = await ev(`document.activeElement.id`);
  console.log(`\n[4. 등록 창] Enter로 열림·초점 안: ${inDlg ? '통과' : '실패'} · Tab 40번 동안 창 안에 머묾: ${escaped ? '통과' : '실패'} · Esc로 닫힘: ${closed ? '통과' : '실패'} · 초점 복귀(sellBtn): ${back === 'sellBtn' ? '통과' : '실패 (' + back + ')'}`);

  console.log(`\n[요약] 대비 미달 ${bad}곳 · 초점 안 보임 ${noRing.length} · 이름 없음 ${noName.length}`);
  console.log('[에러]', errors.length ? errors.join('\n') : '없음');
} catch (e) { console.error('시험 실패:', e.message); process.exitCode = 1; }
finally { try { ws?.close(); } catch {} ch.kill(); }
