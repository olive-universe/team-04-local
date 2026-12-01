// 거래 내비 검색형 AI의 지식 조각(KB) 만들기: operations-standard.md → index.html 안의 KB 배열
// 기준서를 고치면 다시 실행:  node tools/build-kb.js  →  node tools/update-csp.js
// 원칙: 기준서 문장을 그대로 쓴다(요약·각색 안 함). [설계 가정]·[확인 필요] 표시도 그대로 둔다.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const md = fs.readFileSync(path.join(root, 'operations-standard.md'), 'utf8').replace(/\r/g, '');
const clean = s => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
const cells = line => line.split('|').slice(1, -1).map(c => clean(c));
const KB = [];
const add = (ref, title, text, tags = '') => KB.push({ ref, title: clean(title), text: clean(text), tags });

// 절(## ) · 소절(### ) 단위로 자른다
const lines = md.split('\n');
let sec = '', sub = '';
const blocks = []; let cur = null;
for (const ln of lines) {
  if (/^## /.test(ln)) { sec = ln.replace(/^## /, '').trim(); sub = ''; cur = { sec, sub, lines: [] }; blocks.push(cur); continue; }
  if (/^### /.test(ln)) { sub = ln.replace(/^### /, '').trim(); cur = { sec, sub, lines: [] }; blocks.push(cur); continue; }
  if (cur) cur.lines.push(ln);
}

for (const b of blocks) {
  const rows = b.lines.filter(l => /^\|/.test(l) && !/^\|[-\s|]+\|$/.test(l));
  const head = rows.length ? cells(rows[0]) : [];
  const body = rows.slice(1).map(cells);
  const prose = b.lines.filter(l => !/^\|/.test(l)).join('\n').trim();
  const subNo = (b.sub.match(/^(\d+-\d+)/) || [])[1] || '';

  // 1-1 ~ 1-4 검수 항목: 한 줄 = 한 조각
  if (/^1-[1-4]/.test(b.sub)) {
    const area = b.sub.replace(/^\d+-\d+\.\s*/, '');
    for (const r of body) {
      const [no, item, ...rest] = r;
      add(`1절 ${subNo} ${no}`, `${no} ${item}`, head.slice(2).map((h, i) => `${h}: ${rest[i]}`).join(' / '), `검수 ${area}`);
    }
    continue;
  }
  if (/^1-0/.test(b.sub)) { add('1절 1-0', '판정 등급 (A 양호 · B 경미 · C 주의 · D 중대 · N 확인 불가)', body.map(r => `${r[0]}: ${r[1]}, ${r[3]}`).join(' / '), '검수 등급 리포트'); continue; }
  if (/^1-5/.test(b.sub)) { add('1절 1-5', '판매자 고지 확약 항목', prose.replace(/\n\d+\. /g, ' / '), '고지 확약 판매자 서명 등록'); continue; }

  // 2절 약관: 제N조 = 한 조각
  if (/^2\. /.test(b.sec) && !b.sub) {
    const parts = prose.split(/\n(?=\*\*제\d+조)/);
    for (const p of parts) {
      const m = p.match(/^\*\*(제\d+조) \(([^)]+)\)\*\*\s*([\s\S]*)/);
      if (m) add(`2절 ${m[1]}`, `${m[1]} ${m[2]}`, m[3], '안전거래 에스크로 약관');
    }
    continue;
  }
  if (/^2-1/.test(b.sub)) { add('2절 2-1', '안전거래 4단계 한눈에 보기', body.map(r => `${r[0]}단계 — 돈: ${r[1]} / 넘어가는 조건: ${r[2]} / 막히면: ${r[3]}`).join(' · '), '안전거래 단계 에스크로'); continue; }

  // 3절 사기
  if (/^3-1/.test(b.sub)) {
    for (const r of body) add(`3절 3-1`, `사기 신호 · ${r[0]}: ${r[1]}`, `가중치: ${r[2]}`, '사기 의심 탐지 신호');
    const band = prose.match(/점수 구간[^\n]*/); if (band) add('3절 3-1', '사기 의심 점수 구간', band[0], '사기 점수 노출 중단');
    continue;
  }
  if (/^3-2/.test(b.sub)) {
    add('3절 3-2', '사기 의심 거래 운영 조치 절차', body.map(r => `${r[0]}. ${r[1]} (${r[2]}, ${r[3]})`).join(' / '), '사기 의심 동결 조치 절차');
    const rule = prose.split('원칙:')[1]; if (rule) add('3절 3-2', '사기 대응 원칙 (플랫폼은 수사기관이 아님 · 본인 신고)', rule.replace(/\n- /g, ' / '), '신고 해경 원칙');
    continue;
  }
  if (/^3-3/.test(b.sub)) { for (const r of body) add('3절 3-3', `해경 신고 증거 패킷 ${r[0]} ${r[1]}`, `${r[2]} (형식: ${r[3]})`, '신고 해경 증거 패킷'); continue; }

  // 6절 하지 않은 것 (솔직한 답을 위해)
  if (/^6\. /.test(b.sec)) { add('6절', '아직 하지 않은 것 (제휴·인터뷰·실제 AI 모델)', prose.replace(/\n- /g, ' / '), '제휴 협의 해경 금융 마리나 인터뷰'); continue; }
}

const json = JSON.stringify(KB);
const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const re = /\/\*KB:START\*\/[\s\S]*?\/\*KB:END\*\//;
if (!re.test(html)) throw new Error('index.html에 /*KB:START*/ ... /*KB:END*/ 자리가 없음');
html = html.replace(re, `/*KB:START*/${json}/*KB:END*/`);
fs.writeFileSync(file, html);
console.log(`KB 조각 ${KB.length}개 → index.html (${Math.round(json.length / 1024)}KB)`);
const by = {}; KB.forEach(k => { const s = k.ref.split(' ')[0]; by[s] = (by[s] || 0) + 1; }); console.log(by);
