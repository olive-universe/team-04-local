// 하버로그 서버: 정적 페이지 + 대기자 등록 API + 문의 API + 관리자 API (외부 패키지 없음)
//   실행:  node serve.js          (포트: PORT, 기본 5173)
//   관리자 비밀번호: 운영 모드에는 ADMIN_PASSWORD 필수. 개발 모드에서만 임의 비밀번호를 출력합니다.
//   저장:  data/waitlist.jsonl      대기자 (이메일 · 유형 · 동의 · 시각)
//          data/inquiries.jsonl     문의 (접수번호 · 분류 · 회신 연락처 · 내용 · 동의 · 시각)
//          data/inquiry-status.json 문의 처리 상태 (완료 시각 포함)
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), net = require('net');

const PORT = process.env.PORT || 5173;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');   // 배포 시 영구 저장소(디스크) 경로를 DATA_DIR 로 지정
const WAIT_FILE = path.join(DATA_DIR, 'waitlist.jsonl');
const INQ_FILE = path.join(DATA_DIR, 'inquiries.jsonl');
const STATUS_FILE = path.join(DATA_DIR, 'inquiry-status.json');

const ROLES = new Set(['buyer', 'owner', 'partner']);
const CATEGORIES = new Set(['purchase', 'partner', 'privacy', 'other']);
const STATUSES = new Set(['new', 'doing', 'done']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^0\d{8,10}$/;
const RATE_LIMIT = 5;
const MAX_ENTRIES = 50000;
const MAX_INQUIRIES = 20000;
const SESSION_MS = 8 * 60 * 60 * 1000;
const TRUSTED_PROXY_IPS = new Set((process.env.TRUSTED_PROXY_IPS || '').split(',').map(s => s.trim()).filter(Boolean));

// ───────── 관리자 비밀번호 ─────────
let ADMIN_PW = process.env.ADMIN_PASSWORD;
let generated = false;
if (!ADMIN_PW && process.env.NODE_ENV === 'production') {
  console.error('ADMIN_PASSWORD is required in production');
  process.exit(1);
}
if (ADMIN_PW && process.env.NODE_ENV === 'production' && ADMIN_PW.length < 12) {
  console.error('ADMIN_PASSWORD must be at least 12 characters in production');
  process.exit(1);
}
if (!ADMIN_PW) { ADMIN_PW = crypto.randomBytes(9).toString('base64url'); generated = true; }
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const ADMIN_HASH = sha(ADMIN_PW);
const sessions = new Map();   // 토큰 → 만료 시각

// ───────── 파일 도우미 ─────────
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
if (process.platform !== 'win32') {
  fs.chmodSync(DATA_DIR, 0o700);
  for (const file of [WAIT_FILE, INQ_FILE, STATUS_FILE]) {
    if (fs.existsSync(file)) fs.chmodSync(file, 0o600);
  }
}
const readJsonl = file => {
  try {
    return fs.readFileSync(file, 'utf8').split('\n').filter(l => l.trim())
      .map(l => { try { return JSON.parse(l); } catch (_) { return null; } }).filter(Boolean);
  } catch (_) { return []; }
};
const writeJsonl = (file, rows) => {                 // 임시 파일에 쓴 뒤 교체
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, rows.map(r => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''), { mode: 0o600 });
  fs.renameSync(tmp, file);
};
const readStatus = () => { try { return JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8')); } catch (_) { return {}; } };
const writeStatus = obj => {
  const tmp = STATUS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj), { mode: 0o600 }); fs.renameSync(tmp, STATUS_FILE);
};

const statusOf = value => typeof value === 'string' ? value : value?.status || 'new';
const pastOneYear = (value, now) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date.getTime() <= now;
};
function pruneExpired() {
  const now = Date.now();
  const wait = readJsonl(WAIT_FILE);
  const activeWait = wait.filter(r => !pastOneYear(r.at, now));
  if (activeWait.length !== wait.length) writeJsonl(WAIT_FILE, activeWait);

  const statuses = readStatus();
  const inquiries = readJsonl(INQ_FILE);
  const activeInquiries = inquiries.filter(r => {
    const state = statuses[r.id];
    return !(statusOf(state) === 'done' && state?.doneAt && pastOneYear(state.doneAt, now));
  });
  if (activeInquiries.length !== inquiries.length) {
    writeJsonl(INQ_FILE, activeInquiries);
    const activeIds = new Set(activeInquiries.map(r => r.id));
    for (const id of Object.keys(statuses)) if (!activeIds.has(id)) delete statuses[id];
    writeStatus(statuses);
  }
  const activeEmails = new Set(activeWait.map(r => r.email));
  for (const email of seen) if (!activeEmails.has(email)) seen.delete(email);
}

const seen = new Set(readJsonl(WAIT_FILE).map(r => r.email));
pruneExpired();
setInterval(pruneExpired, 24 * 60 * 60 * 1000).unref();

// ───────── 공통 ─────────
function makeLimiter(max = RATE_LIMIT) {
  const hits = new Map();
  return ip => {
    const now = Date.now(), win = 60_000;
    const arr = (hits.get(ip) || []).filter(t => now - t < win);
    arr.push(now); hits.set(ip, arr);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < win)) hits.delete(k);
    return arr.length > max;
  };
}
const limitedWait = makeLimiter(), limitedInq = makeLimiter(), limitedLogin = makeLimiter(5), limitedRecord = makeLimiter(60);

const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src https://cdn.jsdelivr.net; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  ...(process.env.NODE_ENV === 'production' ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
};
const json = (res, code, obj, extra = {}) => {
  res.writeHead(code, { ...SEC, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(obj));
};
function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > max) { reject(new Error('too_large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const clientIp = req => {
  const peer = req.socket.remoteAddress || '';
  if (!TRUSTED_PROXY_IPS.has(peer)) return peer;
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim();
  return net.isIP(forwarded) ? forwarded : peer;
};

// JSON 본문 파싱 (콘텐츠 타입·크기 검사). 실패하면 응답을 보내고 null 반환.
async function parseJson(req, res, max) {
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) { json(res, 415, { ok: false, error: 'bad_type' }); return null; }
  let body;
  try { body = JSON.parse(await readBody(req, max)); }
  catch (e) { json(res, e.message === 'too_large' ? 413 : 400, { ok: false, error: 'bad_body' }); return null; }
  if (!body || typeof body !== 'object') { json(res, 400, { ok: false, error: 'bad_body' }); return null; }
  return body;
}
// 공개 폼용: 속도 제한 + 파싱 + 봇 입력(honeypot)
async function prepare(req, res, limited, max) {
  if (limited(clientIp(req))) { json(res, 429, { ok: false, error: 'rate_limited' }); return null; }
  const body = await parseJson(req, res, max);
  if (!body) return null;
  if (body.website) { json(res, 200, { ok: true }); return null; }
  return body;
}

// ───────── 이용 통계 (쿠키·식별자 없이 합계만) ─────────
// 날짜(KST)별로 "페이지 조회 횟수"와 "기능 사용 횟수"만 더한다. IP 주소, 기기 정보, 개별 방문자 식별자는 저장하지 않는다.
// 방문자 수는 셀 수 없고 조회 횟수(중복 포함)만 센다. 로그인한 관리자와 검색로봇은 세지 않는다.
const METRICS_FILE = path.join(DATA_DIR, 'metrics.json');
const METRIC_PAGES = new Set(['/', '/license-2', '/guide', '/privacy', '/terms']);
const METRIC_EVENTS = new Set(['rent_calc', 'cost_calc', 'diagram']);
const CHANNEL_RE = /^[a-z0-9_-]{1,20}$/;
const MAX_CHANNELS = 30, METRIC_DAYS = 400;
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|monitor|uptime|curl|wget/i;
const readMetrics = () => {
  try { const m = JSON.parse(fs.readFileSync(METRICS_FILE, 'utf8')); return m && typeof m.days === 'object' && m.days ? m : { days: {} }; }
  catch (_) { return { days: {} }; }
};
let metrics = readMetrics(), metricsDirty = false;
const dayKey = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const chOf = v => typeof v === 'string' && CHANNEL_RE.test(v) ? v : '';
function bump(kind, name, channel) {                 // kind: views | events
  const d = metrics.days[dayKey()] ||= { views: {}, events: {}, channels: {} };
  d[kind][name] = (d[kind][name] || 0) + 1;
  if (channel) {
    const known = Object.keys(d.channels);
    const key = d.channels[channel] || known.length < MAX_CHANNELS ? channel : 'other';
    const c = d.channels[key] ||= {};
    const k = kind === 'views' ? 'views' : name;
    c[k] = (c[k] || 0) + 1;
  }
  metricsDirty = true;
}
function flushMetrics() {
  if (!metricsDirty) return;
  const cutoff = new Date(Date.now() - METRIC_DAYS * 86400e3).toISOString().slice(0, 10);
  for (const k of Object.keys(metrics.days)) if (k < cutoff) delete metrics.days[k];
  const tmp = METRICS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(metrics), { mode: 0o600 }); fs.renameSync(tmp, METRICS_FILE);
  metricsDirty = false;
}
setInterval(flushMetrics, 30_000).unref();
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { try { flushMetrics(); } catch (_) {} process.exit(0); });
const countable = req => !BOT_RE.test(String(req.headers['user-agent'] || '')) && !String(req.headers.purpose || req.headers['sec-purpose'] || '').includes('prefetch') && !authed(req);
const limitedMetric = makeLimiter(60);

// ───────── 공개 API ─────────
async function waitlist(req, res) {
  const body = await prepare(req, res, limitedWait, 2048);
  if (!body) return;
  if (body.consent !== true) return json(res, 422, { ok: false, error: 'consent_required' });
  const email = String(body.email || '').trim().toLowerCase();
  const role = String(body.role || '');
  if (email.length > 254 || !EMAIL_RE.test(email)) return json(res, 422, { ok: false, error: 'invalid_email' });
  if (!ROLES.has(role)) return json(res, 422, { ok: false, error: 'invalid_role' });
  if (seen.has(email)) return json(res, 200, { ok: true });   // 이미 등록된 이메일도 같은 응답 (등록 여부를 알려 주지 않음)
  if (seen.size >= MAX_ENTRIES) return json(res, 503, { ok: false, error: 'full' });
  const row = JSON.stringify({ email, role, consent: true, marketing: body.marketing === true, at: new Date().toISOString() }) + '\n';
  try {
    fs.appendFileSync(WAIT_FILE, row, { mode: 0o600 });
    seen.add(email); bump('events', 'signup', chOf(body.c));
    return json(res, 200, { ok: true });
  } catch (err) {
    console.error('save failed:', err.message);
    return json(res, 500, { ok: false, error: 'save_failed' });
  }
}

async function inquiry(req, res) {
  const body = await prepare(req, res, limitedInq, 8192);
  if (!body) return;
  if (body.consent !== true) return json(res, 422, { ok: false, error: 'consent_required' });
  const category = String(body.category || '');
  const contactType = String(body.contactType || '');
  let contact = String(body.contact || '').trim();
  const name = String(body.name || '').trim().slice(0, 40);
  const message = String(body.message || '').trim();
  if (!CATEGORIES.has(category)) return json(res, 422, { ok: false, error: 'invalid_category' });
  if (contactType === 'email') {
    contact = contact.toLowerCase();
    if (contact.length > 254 || !EMAIL_RE.test(contact)) return json(res, 422, { ok: false, error: 'invalid_contact' });
  } else if (contactType === 'phone') {
    contact = contact.replace(/[\s-]/g, '');
    if (!PHONE_RE.test(contact)) return json(res, 422, { ok: false, error: 'invalid_contact' });
  } else return json(res, 422, { ok: false, error: 'invalid_contact' });
  if (message.length < 5 || message.length > 2000) return json(res, 422, { ok: false, error: 'invalid_message' });
  if (readJsonl(INQ_FILE).length >= MAX_INQUIRIES) return json(res, 503, { ok: false, error: 'full' });
  const id = 'Q-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const row = JSON.stringify({ id, category, name, contactType, contact, message, consent: true, at: new Date().toISOString() }) + '\n';
  try {
    fs.appendFileSync(INQ_FILE, row, { mode: 0o600 }); bump('events', 'inquiry', chOf(body.c));
    return json(res, 200, { ok: true, id });
  } catch (err) {
    console.error('save failed:', err.message);
    return json(res, 500, { ok: false, error: 'save_failed' });
  }
}

// ───────── 관리자 API ─────────
const cookieOf = (req, name) => {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return m ? m.slice(name.length + 1) : '';
};
const authed = req => {
  const t = cookieOf(req, 'mc_admin'), exp = sessions.get(t);
  if (!t || !exp) return false;
  if (exp < Date.now()) { sessions.delete(t); return false; }
  return true;
};
const secureFlag = () => process.env.NODE_ENV === 'production' ? '; Secure' : '';
const csvCell = v => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;           // 스프레드시트 수식 삽입 방지
  return '"' + s.replace(/"/g, '""') + '"';
};

async function admin(req, res, url) {
  if (url === '/api/admin/login') {
    if (req.method !== 'POST') { res.writeHead(405, SEC); return res.end(); }
    if (limitedLogin(clientIp(req))) return json(res, 429, { ok: false, error: 'rate_limited' });
    const body = await parseJson(req, res, 1024);
    if (!body) return;
    if (!crypto.timingSafeEqual(sha(body.password || ''), ADMIN_HASH)) return json(res, 401, { ok: false, error: 'bad_password' });
    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, Date.now() + SESSION_MS);
    return json(res, 200, { ok: true }, { 'Set-Cookie': `mc_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secureFlag(req)}` });
  }
  if (!authed(req)) return json(res, 401, { ok: false, error: 'unauthorized' });

  if (url === '/api/admin/logout' && req.method === 'POST') {
    sessions.delete(cookieOf(req, 'mc_admin'));
    return json(res, 200, { ok: true }, { 'Set-Cookie': `mc_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureFlag(req)}` });
  }
  if (url === '/api/admin/data' && req.method === 'GET') {
    const st = readStatus();
    const inquiries = readJsonl(INQ_FILE).map(r => ({ ...r, status: statusOf(st[r.id]) })).reverse();
    const waitlist = readJsonl(WAIT_FILE).reverse();
    return json(res, 200, { ok: true, inquiries, waitlist });
  }
  if (url === '/api/admin/waitlist.csv' && req.method === 'GET') {
    const rows = readJsonl(WAIT_FILE).reverse();
    const csv = '﻿' + ['이메일,유형,수집동의,광고성수신동의,신청일시', ...rows.map(r => [r.email, r.role, r.consent ? 'Y' : 'N', r.marketing ? 'Y' : 'N', r.at].map(csvCell).join(','))].join('\r\n');
    res.writeHead(200, { ...SEC, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="waitlist.csv"', 'Cache-Control': 'no-store' });
    return res.end(csv);
  }
  if (url === '/api/admin/status' && req.method === 'POST') {
    const body = await parseJson(req, res, 1024);
    if (!body) return;
    const id = String(body.id || ''), status = String(body.status || '');
    if (!STATUSES.has(status) || !readJsonl(INQ_FILE).some(r => r.id === id)) return json(res, 422, { ok: false, error: 'invalid' });
    const st = readStatus();
    const previousDoneAt = statusOf(st[id]) === 'done' ? st[id]?.doneAt : undefined;
    st[id] = status === 'done' ? { status, doneAt: previousDoneAt || new Date().toISOString() } : status;
    writeStatus(st);
    return json(res, 200, { ok: true });
  }
  if (url === '/api/admin/delete' && req.method === 'POST') {
    const body = await parseJson(req, res, 1024);
    if (!body) return;
    const key = String(body.key || '');
    if (body.type === 'inquiry') {
      const rows = readJsonl(INQ_FILE), left = rows.filter(r => r.id !== key);
      if (left.length === rows.length) return json(res, 404, { ok: false, error: 'not_found' });
      writeJsonl(INQ_FILE, left);
      const st = readStatus(); delete st[key]; writeStatus(st);
      return json(res, 200, { ok: true });
    }
    if (body.type === 'waitlist') {
      const rows = readJsonl(WAIT_FILE), left = rows.filter(r => r.email !== key);
      if (left.length === rows.length) return json(res, 404, { ok: false, error: 'not_found' });
      writeJsonl(WAIT_FILE, left); seen.delete(key);
      return json(res, 200, { ok: true });
    }
    return json(res, 422, { ok: false, error: 'invalid' });
  }
  if (url === '/api/admin/metrics' && req.method === 'GET') {
    const days = Object.keys(metrics.days).sort().slice(-120);
    return json(res, 200, { ok: true, days: Object.fromEntries(days.map(k => [k, metrics.days[k]])) });
  }
  res.writeHead(404, SEC); res.end();
}

// ───────── 서버 ─────────
const PAGES = {
  '/': 'index.html', '/index.html': 'index.html',
  '/privacy': 'privacy.html', '/privacy.html': 'privacy.html',
  '/terms': 'terms.html', '/terms.html': 'terms.html',
  '/guide': 'guide.html', '/guide.html': 'guide.html',
  '/license-2': 'license-2.html', '/license-2.html': 'license-2.html',
  '/admin': 'admin.html',
};

// Public design assets are explicitly allowlisted; never expose arbitrary project paths.
const PUBLIC_ASSETS = {
  '/site.css': ['site.css', 'text/css; charset=utf-8'],
  '/site.js': ['site.js', 'text/javascript; charset=utf-8'],
  '/assets/marine-mark.svg': ['assets/marine-mark.svg', 'image/svg+xml'],
  '/assets/ocean-yacht.png': ['assets/ocean-yacht.png', 'image/png'],
};

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url.startsWith('/api/admin/')) return admin(req, res, url);
  if (url === '/api/m' && req.method === 'POST') {            // 기능 사용 신호 (이름과 채널 표식만, 개인 정보 없음)
    if (limitedMetric(clientIp(req))) { res.writeHead(204, SEC); return res.end(); }
    return parseJson(req, res, 256).then(body => {
      if (!body) return;
      if (METRIC_EVENTS.has(body.e) && countable(req)) bump('events', body.e, chOf(body.c));
      res.writeHead(204, SEC); res.end();
    });
  }
  if (url === '/api/inquiry' && process.env.ENABLE_INQUIRY !== '1') { res.writeHead(404, SEC); return res.end(); }   // 문의 기능은 잠시 꺼 둠 (다시 켜려면 ENABLE_INQUIRY=1 과 /contact 경로 복구)
  if (url === '/api/waitlist' || url === '/api/inquiry') {
    if (req.method !== 'POST') { res.writeHead(405, { ...SEC, Allow: 'POST' }); return res.end(); }
    return (url === '/api/waitlist' ? waitlist : inquiry)(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, SEC); return res.end(); }
  if (url === '/healthz') {                                   // 호스팅 서비스의 상태 확인용
    res.writeHead(200, { ...SEC, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('ok');
  }
  if (url === '/robots.txt') {                                // 관리자·API 는 검색에 노출하지 않음
    res.writeHead(200, { ...SEC, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('User-agent: *\nDisallow: /api/\n');
  }
  if (Object.hasOwn(PUBLIC_ASSETS, url)) {
    const [file, contentType] = PUBLIC_ASSETS[url];
    return fs.readFile(path.join(__dirname, file), (e, data) => {
      if (e) { res.writeHead(500, SEC); return res.end('error'); }
      res.writeHead(200, { ...SEC, 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  }
  if (url === '/guide-diagram.js') {                               // 가이드의 점검 순서 그림 스크립트
    return fs.readFile(path.join(__dirname, 'guide-diagram.js'), (e, d) => {
      if (e) { res.writeHead(500, SEC); return res.end('error'); }
      res.writeHead(200, { ...SEC, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : d);
    });
  }
  if (Object.hasOwn(PAGES, url)) {
    if (req.method === 'GET' && METRIC_PAGES.has(PAGES[url] === 'index.html' ? '/' : '/' + PAGES[url].replace('.html', '')) && countable(req)) {
      const q = new URLSearchParams(req.url.split('?')[1] || '');
      bump('views', PAGES[url] === 'index.html' ? '/' : '/' + PAGES[url].replace('.html', ''), chOf(q.get('c')));
    }
    return fs.readFile(path.join(__dirname, PAGES[url]), (e, d) => {
      if (e) { res.writeHead(500, SEC); return res.end('error'); }
      const extra = url === '/admin' ? { 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' } : {};
      res.writeHead(200, { ...SEC, ...extra, 'Content-Type': 'text/html; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : d);
    });
  }
  res.writeHead(404, SEC); res.end('not found');
}).listen(PORT, process.env.HOST || '127.0.0.1', () => {
  console.log('listening on', PORT);
  if (generated) console.log('ADMIN PASSWORD (this run only):', ADMIN_PW);
});
