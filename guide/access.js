// Buyer info for /guide/. The real gate is server-side (middleware.js at the repo root):
// if this script is running on /guide/, the server already let the visitor in.
// This only looks up the tier/email for display. Include on guide/index.html:
//   <script src="access.js"></script>
// Sets window.GUIDE_ACCESS = {ok, tier, email} and fires a 'guide-access' event on document.
// It never redirects, so previews opened with GUIDE_PREVIEW_OPEN=1 still work.
(function () {
  var KEY = 'mp_guide_token';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (_) {}
  window.GUIDE_ACCESS = { ok: true, tier: 'full', email: null, pending: true };

  function done(a) {
    window.GUIDE_ACCESS = a;
    document.dispatchEvent(new CustomEvent('guide-access', { detail: a }));
  }
  // The httpOnly guide_token cookie goes along automatically; the saved token is a fallback.
  fetch('/api/guide-access' + (saved ? '?token=' + encodeURIComponent(saved) : ''), { credentials: 'same-origin' })
    .then(function (r) { return r.json().catch(function () { return {}; }); })
    .then(function (j) {
      if (j && j.ok) done({ ok: true, tier: j.tier, email: j.email });
      else done({ ok: true, tier: 'full', email: null, unknown: true });
    })
    .catch(function () { done({ ok: true, tier: 'full', email: null, unknown: true }); });
})();
