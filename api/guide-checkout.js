// POST /api/guide-checkout   body: {"tier":"full"} or {"tier":"pdf"}
// Starts a Stripe Checkout Session for the DIY build guide and returns {url} to send the buyer to.
// Needs these environment variables, set in the Vercel dashboard:
//   STRIPE_SECRET_KEY  (sk_test_... on Preview, sk_live_... on Production only when Johnny says go)
//   GUIDE_PRICE_FULL   (price_... for the web guide tier)
//   GUIDE_PRICE_PDF    (price_... for the plain PDF tier)
// After payment Stripe sends the buyer to /guide/welcome.html?session_id=..., which trades the
// session id for a private access link (see api/guide-access.js).

const { TIERS, PRODUCT_TAG, siteBase, stripe } = require('./_guide-token');

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return {}; } }
  return {};
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST.' }); return; }

  const key = process.env.STRIPE_SECRET_KEY;
  const prices = { full: process.env.GUIDE_PRICE_FULL, pdf: process.env.GUIDE_PRICE_PDF };
  const tier = readBody(req).tier;
  if (!TIERS.includes(tier)) { res.status(400).json({ error: 'Pick the web guide or the PDF.' }); return; }
  if (!key || !prices[tier]) { res.status(503).json({ error: 'Checkout isn’t switched on yet. Text (734) 249-8126.' }); return; }

  const base = siteBase(req);
  const params = {
    mode: 'payment',
    'line_items[0][price]': prices[tier],
    'line_items[0][quantity]': '1',
    success_url: base + '/guide/welcome.html?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: base + '/guide/buy.html?canceled=1',
    'metadata[product]': PRODUCT_TAG,
    'metadata[tier]': tier,
    'payment_intent_data[metadata][product]': PRODUCT_TAG,
    'payment_intent_data[metadata][tier]': tier,
    'payment_intent_data[description]': 'Michigan Playrooms DIY Build Guide (' + tier + ')',
    'custom_text[submit][message]': 'After you pay, the next page gives you your private link to the guide. Bookmark it.'
  };

  try {
    const out = await stripe('POST', '/checkout/sessions', key, params);
    if (!out.ok || !out.j || !out.j.url) {
      console.error('guide-checkout stripe error', out.status, out.j && out.j.error && out.j.error.message);
      res.status(502).json({ error: 'Checkout didn’t start. Try again in a minute.' });
      return;
    }
    res.status(200).json({ url: out.j.url });
  } catch (e) {
    console.error('guide-checkout failed', e && e.message);
    res.status(502).json({ error: 'Checkout didn’t start. Try again in a minute.' });
  }
};
