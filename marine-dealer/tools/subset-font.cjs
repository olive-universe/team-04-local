// 글꼴 줄이기: Pretendard 전체(약 2MB)에서 화면에 쓰는 글자 + 자주 쓰는 한글 2,350자 + 영문·숫자·기호만 남긴다.
// 화면 문구를 크게 바꾸면 다시 실행한다. 없는 글자(드문 한글·한자·일본어)는 휴대폰 기본 글꼴로 자연스럽게 대신 보인다.
// 준비: 아무 폴더에서 `npm install subset-font@2` 한 뒤, 그 폴더의 node_modules를 NODE_PATH로 알려 준다.
//   NODE_PATH=<그 폴더>/node_modules node tools/subset-font.cjs
const fs = require('fs');
const path = require('path');
const subsetFont = require('subset-font');

const root = path.join(__dirname, '..');
const SRC = path.join(root, 'assets/fonts/PretendardVariable.woff2');
const OUT = path.join(root, 'assets/fonts/PretendardVariable-subset.woff2');

const set = new Set();
// 1) 화면 파일 안의 모든 글자
for (const f of ['index.html', 'pitch.html']) {
  const p = path.join(root, f);
  if (fs.existsSync(p)) for (const ch of fs.readFileSync(p, 'utf8')) set.add(ch);
}
// 2) 자주 쓰는 한글 2,350자 (KS X 1001 완성형: EUC-KR 0xB0A1~0xC8FE) — 이용자가 배 이름 등을 입력할 때 대비
const dec = new TextDecoder('euc-kr');
for (let hi = 0xb0; hi <= 0xc8; hi++) for (let lo = 0xa1; lo <= 0xfe; lo++) {
  const ch = dec.decode(Uint8Array.of(hi, lo));
  if (ch.length === 1 && ch >= '가' && ch <= '힣') set.add(ch);
}
// 3) 영문·숫자·기호, 한글 자모
for (let c = 0x20; c <= 0x7e; c++) set.add(String.fromCharCode(c));
for (let c = 0x3131; c <= 0x318e; c++) set.add(String.fromCharCode(c));
'·…–—‘’“”「」『』₩×→←↑↓≠≤≥※○●■□△▲▼%'.split('').forEach(c => set.add(c));

const text = [...set].join('');
subsetFont(fs.readFileSync(SRC), text, { targetFormat: 'woff2' }).then(buf => {
  fs.writeFileSync(OUT, buf);
  console.log(`글자 ${set.size}개 → ${OUT} (${Math.round(buf.length / 1024)}KB, 원본 ${Math.round(fs.statSync(SRC).size / 1024)}KB)`);
});
