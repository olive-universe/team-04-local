// index.html과 assets/ 사진·글꼴을 파일 하나(share/marinedealer-demo.html)로 묶는다.
// 슬랙·메일로 파일 하나만 보내도 사진까지 다 보이게 하려는 것. 원본 index.html은 바꾸지 않는다.
// 실행: node tools/build-onefile.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const dataUri = rel => {
  const file = path.join(root, 'assets', rel);
  return `data:${MIME[path.extname(rel)]};base64,${fs.readFileSync(file).toString('base64')}`;
};

// 1) 화면에 안 보이는 링크(홈 화면 아이콘·공유 미리보기·PWA)는 파일 하나에서는 뺀다
html = html.replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '')
           .replace(/<meta property="og:image"[^>]*>\n?/, '')
           .replace(/<link rel="manifest"[^>]*>\n?/, '');

// 2) 글꼴: @font-face의 src를 woff2 하나로
html = html.replace(/src:url\(\.\/assets\/fonts\/PretendardVariable-subset\.woff2\)[^;}]*/,
  `src:url(${dataUri('fonts/PretendardVariable-subset.woff2')}) format("woff2-variations")`);

// 3) 글자 그대로 적힌 ./assets/파일 경로
html = html.replace(/\.\/assets\/([A-Za-z0-9_-]+\.(?:jpg|png))/g, (m, f) => dataUri(f));

// 4) 스크립트가 이름으로 부르는 매물 사진: EMBED 표에서 먼저 찾게 한다
const names = [...new Set([...html.matchAll(/['"`]((?:us|yacht|fraud)-[A-Za-z0-9_-]+\.jpg)['"`]/g)].map(m => m[1]))];
const embed = Object.fromEntries(names.map(n => [n, dataUri(n)]));
const before = "img.src='./assets/'+f;";
if (!html.includes(before)) throw new Error('사진 불러오는 줄을 찾지 못함');
html = html.replace(before, "img.src=EMBED[f]||('./assets/'+f);");
html = html.replace('<script>', `<script>\nconst EMBED=${JSON.stringify(embed)};\n`);

// 5) CSP: 스크립트 해시 다시 계산, 글꼴 data: 허용
const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
html = html.replace(/script-src [^;]+;/, `script-src ${hashes.join(' ')};`)
           .replace("font-src 'self'", "font-src 'self' data:");

const out = path.join(root, 'share', 'marinedealer-demo.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('만듦:', out, (fs.statSync(out).size / 1048576).toFixed(1) + 'MB', '· 매물 사진', names.length + '장');
