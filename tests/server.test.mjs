import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

async function withServer(env, run) {
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: process.cwd(),
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', OPENAI_API_KEY: '', ...env },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const chunks = [];
  child.stderr.on('data', chunk => chunks.push(chunk));
  try {
    let port;
    const deadline = Date.now() + 7000;
    // PORT=0 is not suitable here: the app's startup log prints 0, so use a port provided by caller.
    port = env.PORT;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error('Server exited early: ' + Buffer.concat(chunks).toString());
      try {
        const response = await fetch('http://127.0.0.1:' + port + '/api/status');
        if (response.ok) break;
      } catch {}
      await delay(40);
    }
    const base = 'http://127.0.0.1:' + port;
    const status = await fetch(base + '/api/status');
    assert.equal(status.status, 200, 'Server must start');
    return await run(base);
  } finally {
    child.kill();
    if (child.exitCode === null) await Promise.race([once(child, 'exit'), delay(2000)]);
  }
}

test('local-mode status, static assets, and unknown routes', async () => {
  const port = await reservePort();
  await withServer({ PORT: String(port) }, async base => {
    const status = await fetch(base + '/api/status');
    assert.deepEqual(await status.json(), { ai: false });
    assert.match(status.headers.get('cache-control'), /no-store/);
    for (const path of ['/', '/index.html', '/app.js', '/style.css']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.ok((await response.text()).length > 0, path);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    }
    const missing = await fetch(base + '/missing');
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error, 'Not found.');
    const notAllowed = await fetch(base + '/api/status', { method: 'POST' });
    assert.equal(notAllowed.status, 404);
  });
});

test('without API credentials, resume generation reports unavailable', async () => {
  const port = await reservePort();
  await withServer({ PORT: String(port) }, async base => {
    const response = await fetch(base + '/api/resume', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role: 'Intern', description: 'Help build tools', profile: { projects: 'Built a tool' } })
    });
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error, 'Kai AI is not configured.');
  });
});

// Bind an ephemeral socket first to avoid relying on a fixed test port.
async function reservePort() {
  const { createServer } = await import('node:net');
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}
