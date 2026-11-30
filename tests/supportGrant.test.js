'use strict';
// The Crads-AI app tells Sam where a server is when its owner grants support
// access (2026-11-30): api/support-grant.js validates and emails Sam.
const test = require('node:test');
const assert = require('node:assert');

const ALERTS = [];
let alertFails = false;
let count = 0;
let kvFails = false;
const THROTTLE_KEYS = [];
require.cache[require.resolve('../lib/email')] = {
  exports: { sendSamAlert: async (a) => { if (alertFails) throw new Error('resend down'); ALERTS.push(a); } },
};
require.cache[require.resolve('../lib/kv')] = {
  exports: { defaultKv: () => ({ incrementThrottle: async (k) => { if (kvFails) throw new Error('kv down'); THROTTLE_KEYS.push(k); return ++count; } }) },
};
const handler = require('../api/support-grant');

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: null };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.end = () => res;
  return res;
}
const inHours = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();
const grant = (over = {}) => ({ address: '203.0.113.7', login: 'member', alias: 'golova-box', assistant: 'Golova', expires_at: inHours(23.9), ...over });
async function post(body, method = 'POST') {
  const res = mockRes();
  await handler({ method, body, headers: { 'x-forwarded-for': '198.51.100.9, 10.0.0.1' } }, res);
  return res;
}
function reset() { ALERTS.length = 0; THROTTLE_KEYS.length = 0; alertFails = false; kvFails = false; count = 0; }

test('support-grant: a live grant emails Sam the address and the login line', async () => {
  reset();
  const res = await post(grant());
  assert.strictEqual(res.statusCode, 200);
  assert.deepStrictEqual(res.body, { ok: true });
  assert.strictEqual(res.headers['cache-control'], 'no-store');
  assert.strictEqual(ALERTS.length, 1);
  assert.match(ALERTS[0].subject, /^support access: Golova at 203\.0\.113\.7 until \d+ \w{3} \d{4} \d\d:\d\d UTC$/);
  assert.match(ALERTS[0].body, /Server: +Golova \(golova-box\)/);
  assert.match(ALERTS[0].body, /ssh -i ~\/\.ssh\/crads_support member@203\.0\.113\.7/);
  assert.match(ALERTS[0].body, /closes it by itself/);
  assert.match(ALERTS[0].body, /treat this as noise/);
  assert.ok(!ALERTS[0].subject.includes('—') && !ALERTS[0].body.includes('—'), 'no em dashes');
  assert.deepStrictEqual(THROTTLE_KEYS, ['support-grant:198.51.100.9'], 'throttled on the first forwarded address');
});

test('support-grant: only POST', async () => {
  reset();
  const res = await post(grant(), 'GET');
  assert.strictEqual(res.statusCode, 405);
  assert.strictEqual(ALERTS.length, 0);
});

test('support-grant: unreachable or malformed addresses are refused', async () => {
  for (const address of ['', '10.1.2.3', '192.168.0.4', '127.0.0.1', '172.20.1.1', '100.64.0.1', '169.254.1.1', '::1', 'fd00::1', 'localhost', 'golova.local', 'not an address', 'a'.repeat(260), 'evil.com/x']) {
    reset();
    const res = await post(grant({ address }));
    assert.strictEqual(res.statusCode, 400, `refused: ${address}`);
    assert.deepStrictEqual(res.body, { error: 'bad_address' });
    assert.strictEqual(ALERTS.length, 0);
  }
});

test('support-grant: a public IPv6 address or a DNS name is accepted', async () => {
  for (const address of ['2a01:4f9:c010:1234::1', 'golova.example.com']) {
    reset();
    const res = await post(grant({ address }));
    assert.strictEqual(res.statusCode, 200, address);
    assert.ok(ALERTS[0].body.includes(`member@${address}`));
  }
});

test('support-grant: the expiry must be in the future and inside a grant window', async () => {
  for (const expires_at of ['', 'tomorrow', inHours(-1), inHours(80)]) {
    reset();
    const res = await post(grant({ expires_at }));
    assert.strictEqual(res.statusCode, 400, `refused: ${expires_at}`);
    assert.deepStrictEqual(res.body, { error: 'bad_expiry' });
  }
});

test('support-grant: login and alias are checked; the assistant name is cleaned', async () => {
  reset();
  assert.strictEqual((await post(grant({ login: 'root; rm -rf /' }))).statusCode, 400);
  assert.strictEqual((await post(grant({ alias: 'golova box' }))).statusCode, 400);
  reset();
  const res = await post(grant({ assistant: 'Golo\nva https://evil.example  ok', alias: '' }));
  assert.strictEqual(res.statusCode, 200);
  assert.match(ALERTS[0].subject, /^support access: Golo va ok at /);
  assert.match(ALERTS[0].body, /Server: +Golo va ok\n/);
});

test('support-grant: a missing name still names the server by its alias', async () => {
  reset();
  const res = await post(grant({ assistant: '' }));
  assert.strictEqual(res.statusCode, 200);
  assert.match(ALERTS[0].subject, /^support access: golova-box at /);
});

test('support-grant: more than five posts in the window are refused', async () => {
  reset();
  count = 5;
  const res = await post(grant());
  assert.strictEqual(res.statusCode, 429);
  assert.strictEqual(ALERTS.length, 0);
});

test('support-grant: a KV outage still sends; a Resend outage is a 502', async () => {
  reset();
  kvFails = true;
  assert.strictEqual((await post(grant())).statusCode, 200);
  assert.strictEqual(ALERTS.length, 1);
  reset();
  alertFails = true;
  const res = await post(grant());
  assert.strictEqual(res.statusCode, 502);
  assert.deepStrictEqual(res.body, { error: 'send_failed' });
});

test('support-grant: bad JSON is a 400', async () => {
  reset();
  const res = await post('{not json');
  assert.strictEqual(res.statusCode, 400);
});
