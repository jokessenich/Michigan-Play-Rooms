// Shared helpers for the DIY guide checkout and access links.
// Files in api/ that start with "_" are not deployed as their own endpoints.
//
// Token format: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload part, GUIDE_TOKEN_SECRET))
// Payload: { sid: Checkout Session id, email, tier: "full" | "pdf", iat: "YYYY-MM-DD" }
// No database. To cut off a link, add its session id to GUIDE_REVOKED (comma-separated) and redeploy.

const crypto = require('crypto');

const TIERS = ['full', 'pdf', 'video1', 'video3', 'visit1', 'visit3'];
const PRODUCT_TAG = 'diy-guide'; // set on every guide Checkout Session, checked before granting access

const ALLOWED_HOSTS = ['michiganplayrooms.com', 'www.michiganplayrooms.com', 'localhost', '127.0.0.1'];

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s) {
  return Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

function hmac(secret, data) {
  return crypto.createHmac('sha256', secret).update(data).digest();
}

function signToken(payload, secret) {
  if (!secret) throw new Error('missing secret');
  const body = b64url(JSON.stringify(payload));
  return body + '.' + b64url(hmac(secret, body));
}

function revokedList(env) {
  return String(env.GUIDE_REVOKED || '').split(',').map(s => s.trim()).filter(Boolean);
}

// Returns { ok: true, payload } or { ok: false, reason }.
function verifyToken(token, secret, env = process.env) {
  if (!secret) return { ok: false, reason: 'not-configured' };
  if (typeof token !== 'string' || token.length > 2000) return { ok: false, reason: 'malformed' };
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: 'malformed' };
  const expected = hmac(secret, parts[0]);
  const given = fromB64url(parts[1]);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return { ok: false, reason: 'bad-signature' };
  }
  let payload;
  try { payload = JSON.parse(fromB64url(parts[0]).toString('utf8')); } catch (_) { return { ok: false, reason: 'malformed' }; }
  if (!payload || typeof payload.sid !== 'string' || !TIERS.includes(payload.tier)) return { ok: false, reason: 'malformed' };
  if (revokedList(env).includes(payload.sid)) return { ok: false, reason: 'revoked' };
  return { ok: true, payload };
}

// Base URL for redirects. Uses the request host when it is ours (so Vercel previews work),
// otherwise SITE_URL, otherwise the live site.
function siteBase(req, env = process.env) {
  const host = String((req.headers && (req.headers['x-forwarded-host'] || req.headers.host)) || '').split(',')[0].trim();
  const name = host.split(':')[0];
  if (name && (ALLOWED_HOSTS.includes(name) || /^michigan-play-rooms[a-z0-9-]*\.vercel\.app$/.test(name))) {
    const local = name === 'localhost' || name === '127.0.0.1';
    return (local ? 'http://' : 'https://') + host;
  }
  return (env.SITE_URL || 'https://michiganplayrooms.com').replace(/\/+$/, '');
}

// Calls the Stripe REST API with form-encoded params. Uses global fetch (Node 18+).
async function stripe(method, path, key, params) {
  const opts = { method, headers: { Authorization: 'Bearer ' + key } };
  let url = 'https://api.stripe.com/v1' + path;
  if (params) {
    const body = new URLSearchParams(params).toString();
    if (method === 'GET') url += '?' + body;
    else { opts.body = body; opts.headers['Content-Type'] = 'application/x-www-form-urlencoded'; }
  }
  const r = await fetch(url, opts);
  let j = null;
  try { j = await r.json(); } catch (_) {}
  return { ok: r.ok, status: r.status, j };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

module.exports = { TIERS, PRODUCT_TAG, signToken, verifyToken, revokedList, siteBase, stripe, today, b64url, fromB64url };
