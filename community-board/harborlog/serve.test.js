const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

const yearAgo = new Date(Date.now() - 366 * 24 * 60 * 60 * 1000).toISOString();
const recent = new Date().toISOString();

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function withServer(seed, run, extraEnv = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'harborlog-test-'));
  seed(dir);
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(__dirname, 'serve.js')], {
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), ADMIN_PASSWORD: 'test-password', ...extraEnv },
    stdio: 'ignore',
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try { ready = (await fetch(base + '/healthz')).ok; } catch (_) {}
      if (ready) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.ok(ready, 'server starts');
    await run(base, dir);
  } finally {
    child.kill();
    await new Promise(resolve => child.once('exit', resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function login(base) {
  const res = await fetch(base + '/api/admin/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'test-password' }),
  });
  assert.equal(res.status, 200);
  return res.headers.get('set-cookie').split(';')[0];
}

test('license guide and design assets are available without exposing project files', async () => {
  await withServer(() => {}, async base => {
    const guide = await fetch(base + '/license-2');
    assert.equal(guide.status, 200);
    assert.match(guide.headers.get('content-type'), /text\/html/);
    assert.match(await guide.text(), /면허시험 합격 전 6개월/);
    for (const [url, type] of [['/site.css', 'text/css'], ['/site.js', 'text/javascript'], ['/assets/marine-mark.svg', 'image/svg+xml'], ['/assets/ocean-yacht.png', 'image/png']]) {
      const asset = await fetch(base + url);
      assert.equal(asset.status, 200, url);
      assert.ok(asset.headers.get('content-type').startsWith(type), url);
      assert.ok((await asset.arrayBuffer()).byteLength > 0, url);
      const head = await fetch(base + url, { method: 'HEAD' });
      assert.equal(head.status, 200, url);
      assert.equal((await head.arrayBuffer()).byteLength, 0, url);
    }
    assert.equal((await fetch(base + '/site.css', { method: 'POST' })).status, 405);
    for (const url of ['/serve.js', '/package.json', '/data/waitlist.jsonl', '/assets/serve.js', '/assets/%2e%2e%2fserve.js']) {
      assert.equal((await fetch(base + url)).status, 404, url);
    }
    for (const url of ['/guide', '/privacy', '/terms']) assert.equal((await fetch(base + url)).status, 200, url);
    assert.equal((await fetch(base + '/contact')).status, 404);   // 문의 기능은 잠시 꺼 둠
  });
});

test('changing X-Forwarded-For cannot bypass login rate limit', async () => {
  await withServer(() => {}, async base => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const res = await fetch(base + '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `198.51.100.${i + 1}` },
        body: JSON.stringify({ password: 'wrong' }),
      });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
  });
});

test('an explicitly trusted proxy supplies the client address', async () => {
  await withServer(() => {}, async base => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const res = await fetch(base + '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `198.51.100.${i + 1}` },
        body: JSON.stringify({ password: 'wrong' }),
      });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 401]);
  }, { TRUSTED_PROXY_IPS: '127.0.0.1' });
});

test('expired waitlist and completed inquiries are removed from disk on startup', async () => {
  await withServer(dir => {
    const wait = [
      { email: 'old@example.com', role: 'buyer', at: yearAgo },
      { email: 'new@example.com', role: 'buyer', at: recent },
    ];
    const inquiries = [
      { id: 'Q-OLD', at: yearAgo, message: 'old done' },
      { id: 'Q-OPEN', at: yearAgo, message: 'still open' },
      { id: 'Q-NEW', at: yearAgo, message: 'recently done' },
      { id: 'Q-LEGACY', at: yearAgo, message: 'done before completion dates existed' },
    ];
    fs.writeFileSync(path.join(dir, 'waitlist.jsonl'), wait.map(JSON.stringify).join('\n') + '\n');
    fs.writeFileSync(path.join(dir, 'inquiries.jsonl'), inquiries.map(JSON.stringify).join('\n') + '\n');
    fs.writeFileSync(path.join(dir, 'inquiry-status.json'), JSON.stringify({
      'Q-OLD': { status: 'done', doneAt: yearAgo },
      'Q-NEW': { status: 'done', doneAt: recent },
      'Q-LEGACY': 'done',
    }));
  }, async (base, dir) => {
    const cookie = await login(base);
    const res = await fetch(base + '/api/admin/data', { headers: { Cookie: cookie } });
    const data = await res.json();
    assert.deepEqual(data.waitlist.map(r => r.email), ['new@example.com']);
    assert.deepEqual(data.inquiries.map(r => r.id).sort(), ['Q-LEGACY', 'Q-NEW', 'Q-OPEN']);
    assert.equal(fs.readFileSync(path.join(dir, 'waitlist.jsonl'), 'utf8').includes('old@example.com'), false);
    assert.equal(fs.readFileSync(path.join(dir, 'inquiries.jsonl'), 'utf8').includes('Q-OLD'), false);
    assert.equal(JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, 'inquiry-status.json'), 'utf8'))).includes('Q-OLD'), false);
    const again = await fetch(base + '/api/waitlist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'old@example.com', role: 'buyer', consent: true }),
    });
    assert.equal((await again.json()).duplicate, undefined);
  });
});

test('new waitlist entries remain on disk and appear in admin data', async () => {
  await withServer(() => {}, async (base, dir) => {
    const res = await fetch(base + '/api/waitlist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fresh@example.com', role: 'buyer', consent: true }),
    });
    assert.equal(res.status, 200);
    const cookie = await login(base);
    const data = await (await fetch(base + '/api/admin/data', { headers: { Cookie: cookie } })).json();
    assert.equal(data.waitlist[0].email, 'fresh@example.com');
    assert.match(fs.readFileSync(path.join(dir, 'waitlist.jsonl'), 'utf8'), /fresh@example\.com/);
  });
});

test('marking an inquiry done records its completion time', async () => {
  await withServer(dir => {
    fs.writeFileSync(path.join(dir, 'inquiries.jsonl'), JSON.stringify({ id: 'Q-ONE', at: recent }) + '\n');
  }, async (base, dir) => {
    const cookie = await login(base);
    const res = await fetch(base + '/api/admin/status', {
      method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'Q-ONE', status: 'done' }),
    });
    assert.equal(res.status, 200);
    const state = JSON.parse(fs.readFileSync(path.join(dir, 'inquiry-status.json'), 'utf8'));
    assert.equal(state['Q-ONE'].status, 'done');
    assert.ok(Date.now() - Date.parse(state['Q-ONE'].doneAt) < 5000);
  });
});

test('production refuses to start without an administrator password', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'harborlog-test-'));
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(__dirname, 'serve.js')], {
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), NODE_ENV: 'production', ADMIN_PASSWORD: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  try {
    const result = await Promise.race([
      new Promise(resolve => child.once('exit', code => resolve(code))),
      new Promise(resolve => setTimeout(() => resolve('still-running'), 1000)),
    ]);
    assert.equal(result, 1);
    assert.match(output, /ADMIN_PASSWORD is required in production/);
  } finally {
    child.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('production session cookies are Secure and responses include HSTS', async () => {
  await withServer(() => {}, async base => {
    const res = await fetch(base + '/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'test-password' }),
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('set-cookie'), /; Secure(?:;|$)/);
    assert.match(res.headers.get('strict-transport-security'), /max-age=/);
  }, { NODE_ENV: 'production' });
});

test('new data files use owner-only permissions on POSIX', { skip: process.platform === 'win32' }, async () => {
  await withServer(() => {}, async (base, dir) => {
    const res = await fetch(base + '/api/waitlist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'private@example.com', role: 'buyer', consent: true }),
    });
    assert.equal(res.status, 200);
    assert.equal(fs.statSync(path.join(dir, 'waitlist.jsonl')).mode & 0o777, 0o600);
  });
});

// ───────── 선박 이력서 ─────────
async function postJson(base, cookie, url, body) {
  const res = await fetch(base + url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

test('usage metrics count page views and feature use without identifiers, skip bots and admins', async () => {
  await withServer(() => {}, async base => {
    const ua = { 'User-Agent': 'Mozilla/5.0 (test browser)' };
    assert.equal((await fetch(base + '/api/admin/metrics')).status, 401);
    await fetch(base + '/?c=band1', { headers: ua });
    await fetch(base + '/guide', { headers: ua });
    await fetch(base + '/', { headers: { 'User-Agent': 'Googlebot/2.1' } });          // 검색로봇은 세지 않음
    await fetch(base + '/?c=BAD CHANNEL!', { headers: ua });                          // 형식이 틀린 채널 표식은 버림
    const beacon = (e, c) => fetch(base + '/api/m', { method: 'POST', headers: { ...ua, 'Content-Type': 'application/json' }, body: JSON.stringify({ e, c }) });
    assert.equal((await beacon('rent_calc', 'band1')).status, 204);
    assert.equal((await beacon('unknown_event')).status, 204);                        // 허용하지 않는 이름은 무시
    const cookie = await login(base);
    await fetch(base + '/', { headers: { ...ua, Cookie: cookie } });                  // 로그인한 관리자는 세지 않음
    const res = await fetch(base + '/api/admin/metrics', { headers: { Cookie: cookie } });
    const { days } = await res.json();
    const day = Object.values(days)[0];
    assert.equal(day.views['/'], 2);
    assert.equal(day.views['/guide'], 1);
    assert.equal(day.events.rent_calc, 1);
    assert.equal(day.events.unknown_event, undefined);
    assert.equal(day.channels.band1.views, 1);
    assert.equal(day.channels.band1.rent_calc, 1);
    assert.ok(!JSON.stringify(days).includes('127.0.0.1'), 'no IP address in metrics');
  });
});

test('production refuses an administrator password shorter than 12 characters', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'harborlog-test-'));
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(__dirname, 'serve.js')], {
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), NODE_ENV: 'production', ADMIN_PASSWORD: 'short-pw' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', c => { output += c; });
  child.stderr.on('data', c => { output += c; });
  try {
    const result = await Promise.race([
      new Promise(resolve => child.once('exit', code => resolve(code))),
      new Promise(resolve => setTimeout(() => resolve('still-running'), 1000)),
    ]);
    assert.equal(result, 1);
    assert.match(output, /at least 12 characters/);
  } finally {
    child.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('responses carry a content security policy and a duplicate signup looks identical to a new one', async () => {
  await withServer(() => {}, async base => {
    const home = await fetch(base + '/');
    const csp = home.headers.get('content-security-policy');
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(home.headers.get('permissions-policy'), /camera=\(\)/);
    const body = JSON.stringify({ email: 'dup@example.com', role: 'buyer', consent: true });
    const post = () => fetch(base + '/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    const first = await (await post()).json(), second = await (await post()).json();
    assert.deepEqual(second, first);
    assert.equal((await (await fetch(base + '/robots.txt')).text()).includes('/admin'), false);
  });
});

test('the inquiry form and API are switched off for now', async () => {
  await withServer(() => {}, async base => {
    assert.equal((await fetch(base + '/contact')).status, 404);
    const res = await fetch(base + '/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category: 'other', contactType: 'email', contact: 'a@example.com', message: '문의 내용입니다', consent: true }) });
    assert.equal(res.status, 404);
  });
});
