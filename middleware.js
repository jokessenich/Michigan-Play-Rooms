// Vercel Routing Middleware (edge). Server-side gate for the paid DIY guide at /guide/.
// No dependencies: Web APIs only (URL, Response, crypto.subtle).
//
// Free under /guide/: buy*, welcome*, *.css and images.
// Everything else (index.html, data/*.js, calc.js, ...) needs a valid access token, from the
// `guide_token` cookie or a `?t=` param. A valid ?t= sets the cookie and redirects to strip it.
// Missing/invalid/revoked -> redirect to /guide/buy.html.
//
// Token format must match api/_guide-token.js exactly:
//   base64url(JSON payload) + "." + base64url(HMAC-SHA256(<payload part string>, GUIDE_TOKEN_SECRET))
//
// Env: GUIDE_TOKEN_SECRET (required, or the guide stays closed), GUIDE_REVOKED (comma-separated
// Checkout Session ids), GUIDE_PREVIEW_OPEN=1 opens the guide on *.vercel.app hosts only (for
// reviewing previews). Default closed.

export const config = { matcher: ['/guide', '/guide/:path*', '/p', '/p/:path*'] };

// ---- Password-protected client proposals at /p/<name>/ ----
// Each entry is SHA-256 of 'mp-proposal:<name>:<password>' (hex). To add one: make the page at
// /p/<name>/, then add its hash here. The cookie lasts 90 days and only covers that proposal's folder.
const PROPOSALS = {
  samantha: 'f29d586eed0b7f6baed6c4565f86b0a924df46ac53a8208f3ed78452760fabf1',
  farah: '3117ed2d1dfbb84102b38503dc11a347aa5970fd1cfd9073ee059495e0d68b48',
  vera: '1c6324272265efd5ad5fd9cd512a49bf9608c02d5a170e6a410e7b4ab98d4c8e'
};
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
function loginPage(name, bad) {
  const title = name.charAt(0).toUpperCase() + name.slice(1);
  const html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex,nofollow"><title>Playroom proposal · Michigan Playrooms</title><link rel="icon" type="image/png" href="/img/favicon.png">' +
    '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1B2A20;font-family:Karla,"Helvetica Neue",Arial,sans-serif;color:#2B2318;padding:20px}' +
    '.c{background:#F8F2E4;border-radius:18px;padding:30px 26px;width:380px;max-width:100%;text-align:center}' +
    '.c img{height:46px;background:#1B2A20;border-radius:10px;padding:8px 12px}' +
    'h1{font-family:Archivo,"Helvetica Neue",Arial,sans-serif;font-size:24px;color:#1B2A20;margin:18px 0 6px}' +
    'p{color:#6E6152;margin:0 0 18px;font-size:15.5px}' +
    'input{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:13px 14px;border:1.5px solid #D6C7A8;border-radius:10px;background:#FFFCF5}' +
    'button{width:100%;margin-top:12px;min-height:50px;border:0;border-radius:100px;background:#F0B44C;color:#2A1E08;font:inherit;font-weight:700;font-size:17px;cursor:pointer}' +
    '.e{color:#C4472F;font-size:14.5px;margin:10px 0 0}</style></head><body><form class="c" method="post">' +
    '<img src="/img/logo-lockup.png" alt="Michigan Playrooms"><h1>' + title + '’s playroom proposal</h1>' +
    '<p>Enter the password Johnny sent you.</p>' +
    '<input type="password" name="pw" autocomplete="current-password" aria-label="Password" autofocus required>' +
    (bad ? '<p class="e">That password didn’t work. Try again, or text (734) 249-8126.</p>' : '') +
    '<button type="submit">View proposal</button></form></body></html>';
  return new Response(html, { status: bad ? 401 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
}
async function proposalGate(request, url) {
  const m = url.pathname.match(/^\/p\/([a-z0-9-]+)(\/.*)?$/);
  if (!m || !PROPOSALS[m[1]]) return new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex' } });
  const name = m[1], rest = m[2] || '', want = PROPOSALS[name], ck = 'prop_' + name;
  if (!rest) return redirect(url.origin + '/p/' + name + '/');
  if (request.method === 'POST') {
    let pw = '';
    try { const f = await request.formData(); pw = String(f.get('pw') || '').trim(); } catch (_) {}
    const got = await sha256Hex('mp-proposal:' + name + ':' + pw);
    if (got !== want) return loginPage(name, true);
    const secure = url.protocol === 'https:' ? '; Secure' : '';
    return new Response(null, { status: 303, headers: { Location: '/p/' + name + '/', 'Cache-Control': 'no-store',
      'Set-Cookie': ck + '=' + want + '; Path=/p/' + name + '; Max-Age=7776000; HttpOnly; SameSite=Lax' + secure } });
  }
  if (readCookie(request.headers.get('cookie'), ck) === want) return; // signed in: serve the page, images and PDF
  if (rest === '/' || /\.html?$/.test(rest)) return loginPage(name, false);
  return new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex' } });
}

const COOKIE = 'guide_token';
const TIERS = ['full', 'pdf', 'video1', 'video3', 'visit1', 'visit3'];
const FREE = [
  /^\/guide\/buy(\.html)?\/?$/,
  /^\/guide\/welcome(\.html)?\/?$/,
  /^\/guide\/.+\.css$/i,
  /^\/guide\/.+\.(png|jpe?g|webp|gif|svg|avif|ico)$/i
];

function b64urlToBytes(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Returns { ok: true, payload } or { ok: false, reason } — same shape as the Node version.
export async function verifyTokenEdge(token, secret, revoked) {
  if (!secret) return { ok: false, reason: 'not-configured' };
  if (typeof token !== 'string' || token.length > 2000) return { ok: false, reason: 'malformed' };
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: 'malformed' };
  if (!/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) return { ok: false, reason: 'malformed' };
  const enc = new TextEncoder();
  let good = false;
  try {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    good = await crypto.subtle.verify('HMAC', key, b64urlToBytes(parts[1]), enc.encode(parts[0]));
  } catch (_) { return { ok: false, reason: 'malformed' }; }
  if (!good) return { ok: false, reason: 'bad-signature' };
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0]))); } catch (_) { return { ok: false, reason: 'malformed' }; }
  if (!payload || typeof payload.sid !== 'string' || !TIERS.includes(payload.tier)) return { ok: false, reason: 'malformed' };
  const list = String(revoked || '').split(',').map(s => s.trim()).filter(Boolean);
  if (list.includes(payload.sid)) return { ok: false, reason: 'revoked' };
  return { ok: true, payload };
}

function readCookie(header, name) {
  const m = String(header || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}

function cookieValue(token, url) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`;
}

function redirect(location, setCookie) {
  const headers = { Location: location, 'Cache-Control': 'no-store' };
  if (setCookie) headers['Set-Cookie'] = setCookie;
  return new Response(null, { status: 302, headers });
}

function toBuy(url, clear) {
  const dest = new URL('/guide/buy.html', url);
  dest.searchParams.set('link', 'bad');
  return redirect(dest.toString(), clear ? `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax` : null);
}

// Vercel calls the default export with (request, context); env comes from process.env.
export default function middleware(request) {
  return gate(request, typeof process !== 'undefined' && process.env ? process.env : {});
}

// Exported so tests can pass their own env.
export async function gate(request, env) {
  const url = new URL(request.url);
  const p = url.pathname;
  if (p === '/p' || p.startsWith('/p/')) return proposalGate(request, url);

  // Health check: proves the middleware is running on a deployment.
  if (p === '/guide/__gate') return new Response('gate ok', { headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } });
  if (FREE.some(r => r.test(p))) return; // continue to the static file
  // Preview deployments (non-main branches) stay open so Johnny can review without buying.
  // Production never matches: VERCEL_ENV is 'production' there.
  if (url.hostname.endsWith('.vercel.app') &&
      (env.VERCEL_ENV === 'preview' || env.GUIDE_PREVIEW_OPEN === '1')) return;

  const secret = env.GUIDE_TOKEN_SECRET;
  const fromParam = url.searchParams.get('t');

  if (fromParam) {
    const v = await verifyTokenEdge(fromParam, secret, env.GUIDE_REVOKED);
    if (!v.ok) return toBuy(url, true);
    url.searchParams.delete('t');
    return redirect(url.toString(), cookieValue(fromParam, url));
  }

  const fromCookie = readCookie(request.headers.get('cookie'), COOKIE);
  if (!fromCookie) {
    const dest = new URL('/guide/buy.html', url);
    return redirect(dest.toString());
  }
  const v = await verifyTokenEdge(fromCookie, secret, env.GUIDE_REVOKED);
  if (!v.ok) return toBuy(url, true);
  return; // valid: serve the file
}
