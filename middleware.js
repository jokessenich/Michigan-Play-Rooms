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

export const config = { matcher: ['/guide', '/guide/:path*'] };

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
