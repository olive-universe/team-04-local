// 거래 내비 검색형 AI 정답률 시험. 실행: node tools/nav-test.mjs
// 질문과 정답(맞는 기준서 조항)은 규칙을 다듬기 전에 먼저 정해 둔다 (2026-11-25). 정답을 보고 질문을 고치지 않는다.
// 판정: 1등 조각이 정답이면 '정답', 3등 안에 있으면 '3등 안', 없으면 '틀림'. 'none'은 "기준서에 없다"고 답해야 정답.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CASES = [
  ['엔진 시동이 안 걸리면 돈은 어떻게 돼요?', /제7조/],
  ['계약금은 얼마 내야 해요?', /제3조/],
  ['판매자가 명의이전을 계속 미뤄요', /제9조/],
  ['판매자한테 돈은 언제 들어가요?', /제6조/],
  ['배 받고 나서 며칠 안에 문제 제기해야 해요?', /제2조|제5조|제7조/],
  ['잔금 넣으면 서류는 누가 확인해요?', /제4조/],
  ['고지한 거랑 실제가 다르면요?', /제8조/],
  ['보류 중에 판매자가 돈 달라고 하면?', /제10조/],
  ['합의가 안 되면 소송해야 하나요?', /제11조/],
  ['돛대 와이어가 녹슬었는지도 봐요?', /H-09/],
  ['배 밑바닥에 물집 생긴 건 어떻게 확인해요?', /H-02/],
  ['엔진 사용시간 조작한 건 어떻게 알아요?', /E-01/],
  ['저당 잡힌 배도 살 수 있어요?', /D-04|제4조/],
  ['판매자가 진짜 주인인지 어떻게 알아요?', /D-09|D-01|등록 명의/],
  ['사기 같으면 어떻게 해요?', /3-2/],
  ['해경에 낼 자료에는 뭐가 들어가요?', /3-3/],
  ['다른 사이트 사진 가져다 쓴 매물은 잡아요?', /3-1/],
  ['해양경찰이랑 제휴했어요?', /6절/],
  ['C등급은 무슨 뜻이에요?', /1-0/],
  ['오늘 점심 뭐 먹지?', 'none'],
];
// 새 질문 10개 (2026-11-25, 규칙을 다 다듬은 뒤에 처음 씀 · 이 질문을 보고 규칙을 고치지 않는다) → 정직한 점수
const HOLDOUT = [
  ['배터리 충전이 안 되면 검수에서 어떻게 봐요?', /L-01/],
  ['구명조끼 유효기간도 확인하나요?', /L-08/],
  ['프로펠러가 휘었는지 보나요?', /E-07/],
  ['플랫폼 수수료는 언제 빠져요?', /제6조/],
  ['인도할 때 서명하는 체크리스트에는 뭐가 있어요?', /제5조/],
  ['수리비가 너무 많이 나오면 계약 깰 수 있어요?', /제7조/],
  ['가입한 지 얼마 안 된 계정도 의심해요?', /3-1/],
  ['거래가 동결되면 누가 판단해요?', /3-2/],
  ['신고 자료에 해시값은 왜 넣어요?', /3-3/],
  ['비트코인 지금 사도 돼요?', 'none'],
];

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = pathToFileURL(join(ROOT, 'index.html')).href;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prof = mkdtempSync(join(tmpdir(), 'md-nav-'));
const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9336', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pend = new Map();
async function connect() { for (let i = 0; i < 40; i++) { try { const l = await (await fetch('http://127.0.0.1:9336/json')).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(250); } throw new Error('no chrome'); }
const send = (method, params = {}) => new Promise((ok, no) => { const i = ++id; pend.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };

try {
  ws = new WebSocket(await connect()); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.no(d.error) : p.ok(d.result); } };
  await send('Page.enable'); await send('Page.navigate', { url: PAGE }); await sleep(2500);
  const min = await ev('NAV_AI.MIN');
  for (const [name, SET] of [['다듬을 때 쓴 질문 20개', CASES], ['처음 보는 새 질문 10개', HOLDOUT]]) {
  console.log(`\n===== ${name} =====`);
  let top1 = 0, top3 = 0;
  for (const [q, want] of SET) {
    const hits = await ev(`NAV_AI.search(${JSON.stringify(q)}).map(h=>({ref:h.ref,title:h.title,score:h.score,ok:h.ok,cover:h.cover}))`);
    const answered = hits[0] && (hits[0].ok ?? hits[0].score >= min);
    let verdict;
    if (want === 'none') verdict = answered ? '틀림' : '정답';
    else if (!answered) verdict = '틀림(답 안 함)';
    else if (want.test(hits[0].ref + ' ' + hits[0].title)) verdict = '정답';
    else if (hits.slice(0, 3).some(h => want.test(h.ref + ' ' + h.title))) verdict = '3등 안';
    else verdict = '틀림';
    if (verdict === '정답') { top1++; top3++; } else if (verdict === '3등 안') top3++;
    console.log(`${verdict.padEnd(8)} | ${q}\n         → ${hits[0] ? `${hits[0].ref} · ${hits[0].title} (${hits[0].score}, 일치 ${hits[0].cover})` : '-'}`);
  }
  console.log(`[결과 · ${name}] 1등 정답 ${top1}/${SET.length} · 3등 안 ${top3}/${SET.length}`);
  }
} catch (e) { console.error('시험 중단:', e.message); process.exitCode = 1; }
finally { try { ws?.close(); } catch {} ch.kill(); }
