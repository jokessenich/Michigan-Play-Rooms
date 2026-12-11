// GET /api/guide-access?session_id=cs_...  -> checks with Stripe that the guide was paid for
//                                             (or that it was a $500+ store order: free guide),
//                                             returns {ok, token, tier, email}
// GET /api/guide-access?token=...           -> checks the signature, returns {ok, tier, email}
// Needs: STRIPE_SECRET_KEY, GUIDE_TOKEN_SECRET (long random string).
// Optional: GUIDE_REVOKED = comma-separated Checkout Session ids whose links should stop working
// (refunds, shared links). No database.

const { PRODUCT_TAG, TIERS, signToken, verifyToken, revokedList, stripe, today } = require('./_guide-token');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.status(405).json({ ok: false, error: 'Use GET.' }); return; }

  const secret = process.env.GUIDE_TOKEN_SECRET;
  if (!secret) { res.status(503).json({ ok: false, error: 'Guide access isn’t switched on yet.' }); return; }

  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);

  // Token from ?token= or from the guide_token cookie (set by middleware.js / welcome page).
  const cm = String((req.headers && req.headers.cookie) || '').match(/(?:^|;\s*)guide_token=([^;]*)/);
  const tokenIn = q.token || (!q.session_id && cm ? decodeURIComponent(cm[1]) : '');
  if (tokenIn) {
    const v = verifyToken(String(tokenIn), secret);
    if (!v.ok) {
      res.status(v.reason === 'revoked' ? 403 : 401).json({ ok: false, error: v.reason === 'revoked'
        ? 'This link has been turned off. Text (734) 249-8126 if you think that’s a mistake.'
        : 'That link isn’t valid. Use the link from your welcome page or receipt.' });
      return;
    }
    res.status(200).json({ ok: true, tier: v.payload.tier, email: v.payload.email || null });
    return;
  }

  const sid = String(q.session_id || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sid)) { res.status(400).json({ ok: false, error: 'Missing or bad session id.' }); return; }
  if (revokedList(process.env).includes(sid)) { res.status(403).json({ ok: false, error: 'This purchase has been turned off. Text (734) 249-8126.' }); return; }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { res.status(503).json({ ok: false, error: 'Guide access isn’t switched on yet.' }); return; }

  try {
    const out = await stripe('GET', '/checkout/sessions/' + encodeURIComponent(sid), key);
    if (!out.ok || !out.j) { res.status(404).json({ ok: false, error: 'We couldn’t find that purchase.' }); return; }
    const s = out.j;
    const md = s.metadata || {};
    if (md.product !== PRODUCT_TAG || !TIERS.includes(md.tier)) {
      // Not a guide purchase. Any other Michigan Playrooms order (foam, pads, mats) of
      // GUIDE_FREE_MIN_CENTS or more (default $500) unlocks the guide free, automatically.
      const min = parseInt(process.env.GUIDE_FREE_MIN_CENTS || '50000', 10);
      let total = typeof s.amount_total === 'number' ? s.amount_total : 0;
      const buyer = (s.customer_details && s.customer_details.email) || s.customer_email || '';
      // Each cube color is its own payment link, so one shopping trip can be several orders.
      // Under the line? Add up this customer's other paid store orders from the last 30 days.
      if (s.payment_status === 'paid' && total < min && buyer) {
        try {
          const since = Math.floor(Date.now() / 1000) - 30 * 86400;
          const list = await stripe('GET', '/checkout/sessions', key, {
            'customer_details[email]': buyer, 'created[gte]': String(since), status: 'complete', limit: '100'
          });
          const rows = (list.ok && list.j && Array.isArray(list.j.data)) ? list.j.data : [];
          const sum = rows.filter(x => x.id !== sid && x.payment_status === 'paid' &&
            !(x.metadata && x.metadata.product === PRODUCT_TAG))
            .reduce((n, x) => n + (typeof x.amount_total === 'number' ? x.amount_total : 0), 0);
          total += sum;
        } catch (_) { /* fall back to this order alone */ }
      }
      if (s.payment_status === 'paid' && total >= min) {
        const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
        const token = signToken({ sid, email, tier: 'full', iat: today() }, secret);
        res.status(200).json({ ok: true, token, tier: 'full', email, bonus: true });
        return;
      }
      res.status(403).json({ ok: false, eligible: false, paid: s.payment_status === 'paid', totalCents: total, minCents: min,
        error: 'That order is under $500, so the guide isn’t included.' });
      return;
    }
    if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') {
      res.status(402).json({ ok: false, error: 'Payment hasn’t gone through yet. Refresh in a minute.' }); return;
    }
    const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
    const token = signToken({ sid, email, tier: md.tier, iat: today() }, secret);
    res.status(200).json({ ok: true, token, tier: md.tier, email });
  } catch (e) {
    console.error('guide-access failed', e && e.message);
    res.status(502).json({ ok: false, error: 'Couldn’t check your purchase. Try again in a minute.' });
  }
};
