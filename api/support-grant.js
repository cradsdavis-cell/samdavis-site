// api/support-grant.js: POST from the Crads-AI app the moment a member grants
// Crads AI support access (2026-11-30). The grant opens the server's door to
// the support key, but nothing told Sam WHERE that server is: Crads keeps no
// list of member servers, so every grant needed a second message from the
// member ("here's my IP"). Roger was the first to hit it. The app now sends the
// address it dials, after the grant has landed on the server, and Sam gets an
// email with the login line.
//
// Nothing is stored on the site: the email is the record. Anyone can post here,
// so the alert says so; a forged post costs Sam one refused login, nothing more.
'use strict';

const net = require('node:net');
const { sendSamAlert } = require('../lib/email');
const { defaultKv } = require('../lib/kv');

const MAX_PER_WINDOW = 5; // per caller address, per 15 minutes (the throttle TTL)
const MAX_AHEAD_MS = 73 * 3600 * 1000; // grants run 1 to 72 hours
const HOST_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const LOGIN_RE = /^[a-z_][a-z0-9_-]{0,31}$/;
const ALIAS_RE = /^[A-Za-z0-9._-]{1,64}$/;

function clean(s, max) {
  return String(s || '')
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

// A server Sam can reach: a public IP or a DNS name. Private, loopback and
// link-local addresses are refused, since a support login can never reach one.
function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const v = ip.toLowerCase();
  return v === '::1' || v === '::' || /^fe[89ab]/.test(v) || /^f[cd]/.test(v);
}
function validAddress(a) {
  if (!a || a.length > 253) return false;
  if (net.isIP(a)) return !privateIp(a);
  return HOST_RE.test(a) && !/^localhost$/i.test(a) && !/\.local$/i.test(a);
}

function parseBody(req) {
  if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8'));
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return req.body || {};
}

function callerIp(req) {
  const fwd = String((req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim();
  return fwd || (req.socket && req.socket.remoteAddress) || 'unknown';
}

function utc(ms) {
  const d = new Date(ms);
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${d.getUTCDate()} ${mon} ${d.getUTCFullYear()} ${hh}:${mm} UTC`;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method_not_allowed' }); return; }
  let body;
  try { body = parseBody(req); } catch { res.status(400).json({ error: 'invalid_json' }); return; }

  const address = String(body.address || '').trim().toLowerCase();
  const login = String(body.login || 'member').trim();
  const alias = String(body.alias || '').trim();
  const assistant = clean(body.assistant, 40);
  const expires = Date.parse(String(body.expires_at || ''));
  const now = Date.now();

  if (!validAddress(address)) { res.status(400).json({ error: 'bad_address' }); return; }
  if (!LOGIN_RE.test(login)) { res.status(400).json({ error: 'bad_login' }); return; }
  if (alias && !ALIAS_RE.test(alias)) { res.status(400).json({ error: 'bad_alias' }); return; }
  if (!Number.isFinite(expires) || expires <= now || expires > now + MAX_AHEAD_MS) {
    res.status(400).json({ error: 'bad_expiry' });
    return;
  }

  try {
    const n = await defaultKv().incrementThrottle('support-grant:' + callerIp(req));
    if (n > MAX_PER_WINDOW) { res.status(429).json({ error: 'too_many' }); return; }
  } catch (err) {
    // A KV outage must not lose a live grant: send anyway.
    console.error('[support-grant] throttle failed', err && err.message);
  }

  const who = assistant || alias || 'A member';
  const server = assistant && alias ? `${assistant} (${alias})` : (assistant || alias || 'not named');
  try {
    await sendSamAlert({
      subject: `support access: ${who} at ${address} until ${utc(expires)}`,
      body: `A member just granted Crads AI support access from the Crads-AI app.

  Server:      ${server}
  Address:     ${address}
  Log in:      ssh -i ~/.ssh/crads_support ${login}@${address}
  Open until:  ${utc(expires)} (the server closes it by itself)

The app sent this after the grant landed on the server. Nothing is stored on the site.
Anyone can post to this address, so if the key is refused, treat this as noise.`,
    });
  } catch (err) {
    console.error('[support-grant] alert failed', err && err.message);
    res.status(502).json({ error: 'send_failed' });
    return;
  }
  res.status(200).json({ ok: true });
};

module.exports.validAddress = validAddress;
