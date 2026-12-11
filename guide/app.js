/* Michigan Playrooms DIY guide: page app. Reads GUIDE_SPEC / GUIDE_STEPS, uses GuideCalc (calc.js). */

/* ---------------------------------------------------------------------------------------------
 * ACCESS HOOK. Real access control is server-side (Vercel Edge Middleware on /guide/*: valid
 * guide_token cookie or ?t= token, otherwise no page at all). If this page loaded, the server let
 * it through, so this is only a UX nicety. Keep it isolated so it can be changed in one place.
 * Return true to show the guide, false to show the "buy the guide" screen (#gateAccess).
 * ------------------------------------------------------------------------------------------- */
function checkAccess() {
  var h = location.hostname, q = new URLSearchParams(location.search);
  if (q.get('preview') === '1' || h === 'localhost' || h === '127.0.0.1' || /\.vercel\.app$/.test(h)) return true;
  if (window.GUIDE_FORCE_LOCKED) return false; // middleware can inject this to show the buy screen
  return true;
}

(function () {
  'use strict';
  var SPEC = window.GUIDE_SPEC || {}, STEPS = window.GUIDE_STEPS || [], C = window.GuideCalc;
  var KEY = 'mpg.guide.inputs.v1', KEY_DONE = 'mpg.guide.done.v1', KEY_AGREE = 'mpg.guide.agree.v1';
  var $ = function (id) { return document.getElementById(id); };
  // Review marks are for Johnny's preview. Set to false (or make it depend on ?preview=1) before launch.
  var SHOW_REVIEW_MARKS = false;
  var JTAG = SHOW_REVIEW_MARKS ? '<span class="jtag" title="Unknown or unconfirmed. Johnny to confirm before launch.">Johnny to confirm</span>' : '';
  function marks(o) {             // amber tag, Claude-suggestion marker, open question, route label
    if (!o) return '';
    var h = '';
    if (o.route) h += '<span class="route">' + esc(o.route) + '</span>';
    if (!SHOW_REVIEW_MARKS) return h;
    if (o.needsJohnny) h += JTAG;
    if (o.source === 'claude-proposed') h += '<span class="ctag" title="Proposed by Claude in Johnny\'s chats, used on the Dana build, not yet confirmed by Johnny.">Claude’s suggestion — Johnny to review</span>';
    return h;
  }
  function question(o) {
    return SHOW_REVIEW_MARKS && o && o.question ? '<p class="jq"><b>Question for Johnny:</b> ' + esc(o.question) + '</p>' : '';
  }
  function inputDef(id) { return (SPEC.inputs || []).filter(function (x) { return x.id === id; })[0] || null; }
  function inputDefault(id, d) { var x = inputDef(id); return x && x.default !== undefined ? x.default : d; }

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function moneyRange(lo, hi) { return Math.round(lo) === Math.round(hi) ? money(lo) : money(lo) + '–' + money(hi); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  var state = Object.assign({
    layout: inputDefault('layout', null), pit: inputDefault('pit', null), clubhouse: false, components: {},
    ceilingIn: null, wallAIn: null, wallBIn: null,
    joists: inputDefault('joists', 'unknown'), wallType: inputDefault('wallType', 'unknown'), matIn: inputDefault('matIn', '8'), clubLenFt: inputDefault('clubLenFt', '6')
  }, load(KEY, {}));
  // components are remembered per layout, so switching layouts gives that layout's defaults
  if (!state.compsByLayout) state.compsByLayout = {};
  var done = load(KEY_DONE, {});
  var plan = null;

  /* ---------------- gates ---------------- */
  function boot() {
    if (!checkAccess()) { $('gateAccess').hidden = false; return; }
    if (!load(KEY_AGREE, false)) {
      $('gateLegal').hidden = false;
      var box = $('agreeBox'), btn = $('agreeBtn');
      box.addEventListener('change', function () { btn.disabled = !box.checked; });
      btn.addEventListener('click', function () {
        if (!box.checked) return;
        save(KEY_AGREE, { at: new Date().toISOString() });
        $('gateLegal').hidden = true; openApp();
      });
      return;
    }
    openApp();
  }

  function openApp() {
    $('app').hidden = false;
    initInputs();
    render();
    document.querySelectorAll('.js-print').forEach(function (b) { b.addEventListener('click', printPlan); });
    $('expandAll').addEventListener('click', function () { toggleAll(true); });
    $('collapseAll').addEventListener('click', function () { toggleAll(false); });
  }

  /* ---------------- inputs ---------------- */
  function initInputs() {
    // layout cards
    $('layoutCards').innerHTML = (SPEC.layouts || []).map(function (l) {
      return '<button type="button" class="lay-card" role="radio" data-id="' + esc(l.id) + '">' +
        (l.photo ? '<img src="' + esc(l.photo) + '" alt="" loading="lazy">' : '<span class="lay-noimg"></span>') +
        '<span class="lc-body"><b>' + esc(l.name) + '</b>' + ((l.desc || l.blurb) ? '<small>' + esc(l.desc || l.blurb) + '</small>' : '') + marks({ needsJohnny: l.needsJohnny }) + '</span>' +
        '<span class="lc-tick" aria-hidden="true"></span></button>';
    }).join('');
    $('layoutCards').addEventListener('click', function (e) {
      var b = e.target.closest('.lay-card'); if (!b) return;
      state.compsByLayout[state.layout] = state.components;
      state.layout = b.dataset.id; state.components = state.compsByLayout[state.layout] || {}; commit();
    });

    // pit sizes
    $('pitSeg').innerHTML = (SPEC.pitSizes || []).map(function (p) {
      return '<button type="button" data-v="' + esc(p.id) + '">' + esc(p.name || p.id) + '</button>';
    }).join('');
    $('pitSeg').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; state.pit = b.dataset.v; commit();
    });

    $('clubToggle').addEventListener('change', function () { state.clubhouse = this.checked; commit(); });

    $('compGrid').addEventListener('change', function (e) {
      var t = e.target; if (!t.dataset.comp) return;
      var id = t.dataset.comp, comp = (SPEC.components || []).filter(function (c) { return c.id === id; })[0];
      state.components[id] = t.checked;
      if (t.checked && comp) (comp.requires || []).forEach(function (r) { if (r !== 'clubhouse') state.components[r] = true; else state.clubhouse = true; });
      commit();
    });

    document.querySelectorAll('.len-field').forEach(function (f) {
      var k = f.dataset.key, ins = f.querySelectorAll('input');
      if (state[k]) { ins[0].value = Math.floor(state[k] / 12) || ''; ins[1].value = +(state[k] % 12).toFixed(2) || ''; }
      f.addEventListener('input', function () { state[k] = C.toIn(ins[0].value, ins[1].value); commit(true); });
      // typing a big number in "in" with ft empty is fine (98 in), normalize on blur
      f.addEventListener('focusout', function () {
        var v = state[k]; if (!v) return;
        ins[0].value = Math.floor(v / 12) || ''; ins[1].value = +(v % 12).toFixed(2) || '';
      });
    });
    // joists / wallType: options, labels and help come from GUIDE_SPEC.inputs
    var FALLBACK = {
      joists: { label: 'Which way do the ceiling joists run?', options: [{ id: 'perpendicular', label: 'Across' }, { id: 'parallel', label: 'Same direction' }, { id: 'unknown', label: 'Not sure yet' }] },
      wallType: { label: 'What is behind the wall?', options: [{ id: 'studs', label: 'Wood studs' }, { id: 'furring', label: 'Furring on block' }, { id: 'unknown', label: 'Not sure yet' }] }
    };
    document.querySelectorAll('.pick-field').forEach(function (f) {
      var k = f.dataset.key, d = inputDef(k) || FALLBACK[k];
      f.innerHTML = '<p class="pf-label" id="pf-' + k + '">' + esc(d.label) + '</p>' +
        '<div class="opts" role="radiogroup" aria-labelledby="pf-' + k + '">' + (d.options || []).map(function (o) {
          var m = String(o.label).match(/^(.*?)\s*\((.*)\)\s*$/);
          return '<button type="button" role="radio" data-v="' + esc(o.id) + '"><span class="rd" aria-hidden="true"></span><span><b>' +
            esc(m ? m[1] : o.label) + '</b>' + (m ? '<small>' + esc(m[2]) + '</small>' : '') + '</span></button>';
        }).join('') + '</div>' + (d.help ? '<p class="help">' + esc(d.help) + '</p>' : '');
      f.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; state[k] = b.dataset.v; commit();
      });
    });
    var ci = inputDef('ceilingIn');
    if (ci && ci.label) $('ceilHelp').textContent = ci.label.replace(/^Ceiling height\s*\(inches,\s*/i, '').replace(/\)$/, '').replace(/^./, function (c) { return c.toUpperCase(); }) + '. Check a few spots and use the lowest.';
  }

  function commit(soft) { save(KEY, state); render(soft); }

  function setPressed(container, val) {
    container.querySelectorAll('button').forEach(function (b) {
      var on = (b.dataset.v || b.dataset.id) === val;
      b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('on', on);
    });
  }

  /* ---------------- render ---------------- */
  function render(soft) {
    plan = C.plan(SPEC, STEPS, state);
    state.layout = plan.layout.id; state.pit = plan.pit.id;

    setPressed($('layoutCards'), plan.layout.id);
    setPressed($('pitSeg'), plan.pit.id);
    document.querySelectorAll('.pick-field').forEach(function (f) { setPressed(f, state[f.dataset.key] || 'unknown'); });

    var ct = $('clubToggle'), cs = plan.clubhouseState;
    ct.checked = plan.clubhouse; ct.disabled = cs !== 'optional';
    var clf = $('clubLenField'); if (clf) clf.hidden = !plan.clubhouse;
    $('clubWrap').classList.toggle('locked', cs !== 'optional');
    $('clubText').textContent = cs === 'required' ? 'Included in this layout' : cs === 'none' ? 'Not offered on this layout' : (plan.clubhouse ? 'Clubhouse added' : 'Add a clubhouse');
    var club = (SPEC.components || []).filter(function (c) { return c.id === 'clubhouse'; })[0];
    var cnote = cs === 'required' ? ' This layout includes it.' : cs === 'none' ? '' : '';
    $('clubHelp').innerHTML = esc(((club && club.desc) || 'A clubhouse sits on the platform.') + cnote) + marks(club);

    if (!soft) renderComponents();
    document.querySelectorAll('.len-field').forEach(function (f) {
      var v = state[f.dataset.key];
      f.querySelector('.len-out').textContent = v ? '= ' + C.fmtIn(v) + (v >= 12 ? '  (' + (+v.toFixed(2)) + '″)' : '') : '';
    });

    renderSummary(); renderShop(); renderCuts(); renderSafety(); renderSteps();
  }

  function renderComponents() {
    $('compGrid').innerHTML = plan.available.map(function (c) {
      var locked = c.required || c.always || c.locked, on = plan.on[c.id];
      return '<label class="comp' + (on ? ' on' : '') + (locked ? ' locked' : '') + '">' +
        '<input type="checkbox" data-comp="' + esc(c.id) + '"' + (on ? ' checked' : '') + (locked ? ' disabled' : '') + '>' +
        '<span class="cb" aria-hidden="true"></span>' +
        '<span class="comp-t"><b>' + esc(c.name) + '</b>' +
        (c.desc ? '<small>' + esc(c.desc) + '</small>' : '') +
        (locked ? '<small class="inc">Always included</small>' : '') +
        marks(c) + question(c) + '</span></label>';
    }).join('');
  }

  function costText() {
    var c = plan.cost;
    if (!c.any) return 'Not priced yet';
    return moneyRange(c.lo, c.hi) + (c.unpriced ? ' + ' + plural(c.unpriced, 'item') + ' priced at the store' : '');
  }
  function timeText() {
    var t = plan.time;
    if (!t.known) return null;
    var s = Math.round(t.lo) === Math.round(t.hi) ? Math.round(t.lo) + ' hours' : Math.round(t.lo) + '–' + Math.round(t.hi) + ' hours';
    return s + (t.unknown ? '+' : '');
  }

  function renderSummary() {
    var l = plan.layout;
    $('sumImg').src = l.photo || '/img/build-finished.jpg';
    $('sumImg').alt = l.name ? l.name + ' layout' : '';
    var pn = plan.pit.name || plan.pit.id;
    $('sumTitle').textContent = (l.name || 'Your playroom') + ', ' + pn + (/pit/i.test(pn) ? '' : ' pit');
    $('sumChips').innerHTML = plan.activeComponents.map(function (c) { return '<li>' + esc(c.name) + '</li>'; }).join('');
    $('sumCost').innerHTML = plan.cost.any ? esc(moneyRange(plan.cost.lo, plan.cost.hi)) + (plan.cost.unpriced ? '<small>known items</small>' : '') : JTAG;
    var tt = timeText();
    $('sumTime').innerHTML = tt ? esc(tt) : JTAG;
    var fine = [];
    if (plan.cost.unpriced) fine.push('Known materials only. ' + plural(plan.cost.unpriced, 'more item') + ' to price');
    if (plan.time.known && plan.time.unknown) fine.push('+ ' + plural(plan.time.unknown, 'part') + ' not timed yet');
    fine.push('Tools not included.');
    $('sumFine').textContent = fine.join(' · ');
  }

  function renderShop() {
    var c = plan.cost;
    $('costBand').innerHTML =
      '<div class="cb-main"><span class="cb-k">Known materials</span><b>' + (c.any ? esc(moneyRange(c.lo, c.hi)) : 'Not priced yet') + '</b>' +
      (c.unpriced ? '<span class="cb-plus">+ ' + plural(c.unpriced, 'item') + ' priced at the store</span>' : '') + '</div>' +
      '<p class="cb-note">' + plural(plan.materials.length, 'item') + ' from ' + plural(plan.groups.length, 'store') + '.' +
      (c.unpriced ? ' Items without a price are not in the total, so the real number is higher.' : '') +
      ' Prices change. Check before you buy.</p>';

    $('shopList').innerHTML = plan.groups.map(function (g) {
      var s = g.supplier, ours = !!s.ours;
      var head = '<div class="sup-hd"><h3>' + (ours ? 'From Michigan Playrooms' : esc(s.name)) + '</h3>' +
        (ours ? '<span class="ours">Our store</span>' : '') +
        '<span class="sup-cost">' + (g.cost[1] > 0 ? esc(moneyRange(g.cost[0], g.cost[1])) + (g.unpriced ? '+' : '') : '') + '</span></div>' +
        ((s.note || s.alt) ? '<p class="sup-note">' + esc(s.note || ('Or ' + s.alt.replace(/^or\s+/i, '') + '.')) + '</p>' : '');
      var rows = g.items.map(function (m) {
        var qty = m.qty === null ? (m.measure ? '—' : '?') : (+m.qty.toFixed(2));
        var linkLbl = ours ? '' : /google\.com\/search/.test(m.href || '') ? 'Find ' + s.name : /\/s[\/?]|search/.test(m.href || '') ? 'Search ' + s.name : 'View';
        return '<li class="item' + (m.needsJohnny ? ' nj' : '') + '">' +
          '<span class="pbox" aria-hidden="true"></span>' +
          '<span class="it-q">' + esc(qty) + '<small>' + esc(m.unit || '') + '</small></span>' +
          '<span class="it-n"><b>' + esc(m.name) + '</b>' + (m.detail ? ' <span class="it-d">' + esc(m.detail) + '</span>' : '') +
          (m.note ? '<small>' + esc(m.note) + '</small>' : '') + '<span class="mk">' + marks(m) + '</span>' +
          (m.href && !ours ? '<a class="it-link no-print" href="' + esc(m.href) + '"' + (/^https?:/.test(m.href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(linkLbl) + ' →</a>' : '') +
          '</span>' +
          (m.line ? '<span class="it-c">' + esc(moneyRange(m.line[0], m.line[1])) + '</span>' : '<span class="it-c none">—</span>') + '</li>';
      }).join('');
      var btns = '';
      if (ours) {
        var hasFoam = g.items.some(function (m) { return /foam/i.test(m.id || '') || /cube/i.test(m.name || ''); });
        var custom = g.items.filter(function (m) { return !(/foam/i.test(m.id || '') || /cube/i.test(m.name || '')); });
        if (hasFoam) btns += '<a class="btn sup-btn no-print" href="/foam.html">Shop foam cubes</a>';
        if (custom.length) {
          var lay = (plan.layout && plan.layout.name) || '';
          var pit = (plan.pit && plan.pit.name) || '';
          var body = 'Hi Johnny, I have the DIY guide. Please quote my pads and mats. Layout: ' + lay + '. Pit: ' + pit + '. Items: ' +
            custom.map(function (m) { return m.name.replace(/\s*\(.*$/, ''); }).join('; ') + '.';
          btns += '<a class="btn sup-btn sup-btn2 no-print" href="sms:+17342498126?&body=' + encodeURIComponent(body) + '">Get a quote for pads and mats</a>';
        }
      }
      return '<div class="sup' + (ours ? ' sup-ours' : '') + '">' + head + '<ul class="items">' + rows + '</ul>' + (btns ? '<div class="sup-btns no-print">' + btns + '</div>' : '') + '</div>';
    }).join('') || '<p class="empty">No materials in the guide data yet.</p>';

    $('toolsBox').innerHTML = plan.tools.length ? '<h3>Tools you’ll need</h3><ul class="tool-list">' +
      plan.tools.map(function (t) {
        return '<li><b>' + esc(t.name) + '</b>' + (t.note ? '<small>' + esc(t.note) + '</small>' : '') + marks(t) + '</li>';
      }).join('') + '</ul>' : '';
  }

  function renderCuts() {
    if (!plan.cuts.length) { $('cutList').innerHTML = '<p class="empty">No cuts for these choices yet.</p>'; return; }
    $('cutList').innerHTML = '<table class="cut-t"><thead><tr><th>Part</th><th>Qty</th><th>Length</th><th>Cut from</th><th>Notes</th></tr></thead><tbody>' +
      plan.cuts.map(function (c) {
        return '<tr' + (c.needsJohnny ? ' class="nj"' : '') + '><td data-l="Part"><b>' + esc(c.part || c.name) + '</b></td>' +
          '<td data-l="Qty">' + (c.qty === null ? (c.measure ? 'Measure' : '?') : esc(c.qty)) + '</td>' +
          '<td data-l="Length" class="mono">' + (c.lengthIn === null ? (c.measure ? 'On site' : '?') : esc(C.fmtInches(c.lengthIn)) + (c.lengthIn >= 36 ? ' <small>(' + esc(C.fmtIn(c.lengthIn)) + ')</small>' : '')) + '</td>' +
          '<td data-l="Cut from">' + esc(c.stockName) + '</td>' +
          '<td data-l="Notes">' + esc(c.note || '') + (marks(c) ? '<span class="mk">' + marks(c) + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function renderSafety() {
    var sins = SPEC.sins || [];
    $('sinsList').innerHTML = sins.length ? '<h3 class="sins-h">The ' + sins.length + ' deadly sins of playroom building</h3>' +
      sins.map(function (s, i) {
        return '<div class="saf sin"><span class="saf-n">' + (i + 1) + '</span><div><h3>' + esc(s.title) +
          '</h3><div class="saf-b">' + esc(s.body) + '</div></div></div>';
      }).join('') + '<h3 class="sins-h">Everything else</h3>' : '';
    $('safetyList').innerHTML = plan.safety.map(function (s, i) {
      return '<div class="saf"><span class="saf-n">' + (i + 1) + '</span><div>' +
        (s.title ? '<h3>' + esc(s.title) + '</h3>' : '') + '<div class="saf-b">' + (s.body || '') + '</div>' +
        '<span class="mk">' + marks(s) + '</span>' + question(s) + '</div></div>';
    }).join('') || '<p class="empty">Safety content not loaded yet.</p>';

    // Permits, order-early and finish-first notes
    var blocks = [];
    var pm = SPEC.permits;
    if (pm && pm.body) blocks.push('<div class="bf"><h3>Permits</h3><p>' + esc(pm.body) + '</p>' + marks(pm) + question(pm) + '</div>');
    function lst(title, arr) {
      arr = (arr || []).filter(function (x) { return C.applies(x, plan.ctx); });
      if (!arr.length) return;
      blocks.push('<div class="bf"><h3>' + title + '</h3><ul>' + arr.map(function (x) {
        return '<li>' + esc(x.body || x.name || x) + marks(x) + '</li>';
      }).join('') + '</ul></div>');
    }
    lst('Order early', SPEC.leadTimes);
    lst('Finish first', SPEC.finishPlan);
    $('beforeBox').innerHTML = blocks.join('');
  }

  var openSecs = null;
  function renderSteps() {
    if (openSecs === null) openSecs = plan.sections.length ? [plan.sections[0].id] : [];
    var n = 0;
    $('stepList').innerHTML = plan.sections.map(function (sec) {
      var isOpen = openSecs.indexOf(sec.id) >= 0;
      var nDone = sec.steps.filter(function (s) { return done[s.id]; }).length;
      var seen = {};               // diagram key -> step number, so a section shows each drawing once
      var body = sec.steps.map(function (s) {
        n++;
        var d = !!done[s.id], figs = diagramsFor(s, n, seen);
        return '<li class="step' + (d ? ' is-done' : '') + (figs.indexOf('st-fig"') >= 0 ? ' has-fig' : '') + '" id="step-' + esc(s.id) + '">' +
          '<label class="st-check"><input type="checkbox" data-step="' + esc(s.id) + '"' + (d ? ' checked' : '') + '><span class="cb" aria-hidden="true"></span><span class="sr">Done</span></label>' +
          '<div class="st-main"><div class="st-hd"><span class="st-n">Step ' + n + '</span>' + marks(s) + '</div>' +
          '<h4>' + esc(s.title) + '</h4><div class="st-body">' + (s.body || '') + '</div>' +
          (s.warn ? '<p class="st-warn"><b>Careful:</b> ' + s.warn + '</p>' : '') + question(s) + figs +
          (s.photo ? '<img class="st-photo" src="' + esc(s.photo) + '" alt="" loading="lazy">' : '') +
          '</div></li>';
      }).join('');
      return '<div class="sec-blk' + (isOpen ? ' open' : '') + '" data-sec="' + esc(sec.id) + '">' +
        '<button type="button" class="sec-tg" aria-expanded="' + isOpen + '">' +
        '<span class="sec-name">' + esc(sec.name) + '</span>' +
        '<span class="sec-ct">' + nDone + '/' + sec.steps.length + '</span><span class="sec-ic" aria-hidden="true"></span></button>' +
        '<div class="sec-body">' + (sec.intro ? '<p class="sec-intro">' + sec.intro + '</p>' : '') + '<ol class="step-list">' + body + '</ol></div></div>';
    }).join('') || '<p class="empty">No steps loaded yet.</p>';
    updateProgress();
  }

  /* ---------------- diagrams (guide/diagrams.js) ---------------- */
  // Drawn from the current plan on every render, so they follow the inputs.
  function diagramsFor(s, n, seen) {
    var D = window.GuideDiagrams;
    if (!s.diagram || !D || !D.forStep) return '';
    var refs = [], html = '';
    D.forStep(s, plan).forEach(function (f) {
      if (seen[f.key]) { if (refs.indexOf(seen[f.key]) < 0) refs.push(seen[f.key]); return; }
      seen[f.key] = n;
      html += '<figure class="st-fig" data-key="' + esc(f.key) + '"><button type="button" class="fig-zoom" aria-label="Enlarge drawing">' + f.svg +
        '</button><figcaption class="no-print">Tap the drawing to enlarge it.</figcaption></figure>';
    });
    if (refs.length) html += '<p class="st-figref">Drawing: see Step ' + refs.join(' and ') + ' above.</p>';
    return html;
  }
  function openFig(fig) {
    var box = $('figBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'figBox'; box.className = 'fig-box no-print';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Drawing');
      box.innerHTML = '<button type="button" class="fb-close" aria-label="Close">Close ✕</button><div class="fb-in"></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.fb-close')) closeFig(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) closeFig(); });
    }
    box.querySelector('.fb-in').innerHTML = fig.querySelector('svg').outerHTML;
    box.hidden = false; document.documentElement.classList.add('fig-open');
    box.querySelector('.fb-close').focus();
  }
  function closeFig() { var box = $('figBox'); if (box) box.hidden = true; document.documentElement.classList.remove('fig-open'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.fig-zoom'); if (b) openFig(b.closest('.st-fig'));
  });

  function updateProgress() {
    var total = plan.steps.length, d = plan.steps.filter(function (s) { return done[s.id]; }).length;
    $('pgDone').textContent = d; $('pgTotal').textContent = total;
    $('pgBar').style.width = total ? (d / total * 100) + '%' : '0';
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('.sec-tg'); if (!t) return;
    var blk = t.parentNode, id = blk.dataset.sec, open = !blk.classList.contains('open');
    blk.classList.toggle('open', open); t.setAttribute('aria-expanded', open);
    openSecs = openSecs.filter(function (x) { return x !== id; }); if (open) openSecs.push(id);
  });
  document.addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.step; if (!id) return;
    if (e.target.checked) done[id] = 1; else delete done[id];
    save(KEY_DONE, done);
    e.target.closest('.step').classList.toggle('is-done', e.target.checked);
    var blk = e.target.closest('.sec-blk'), all = blk.querySelectorAll('[data-step]'), c = blk.querySelectorAll('[data-step]:checked');
    blk.querySelector('.sec-ct').textContent = c.length + '/' + all.length;
    updateProgress();
  });

  function toggleAll(open) {
    openSecs = open ? plan.sections.map(function (s) { return s.id; }) : [];
    document.querySelectorAll('.sec-blk').forEach(function (b) {
      b.classList.toggle('open', open); b.querySelector('.sec-tg').setAttribute('aria-expanded', open);
    });
  }

  /* ---------------- print ---------------- */
  function fillCover() {
    var l = plan.layout, ctx = plan.ctx;
    var pn = plan.pit.name || '';
    $('pcSub').textContent = (l.name || '') + ' layout · ' + pn + (/pit/i.test(pn) ? '' : ' foam pit') + ' · ' +
      new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    $('pcPhoto').src = l.photo || '/img/build-finished.jpg';
    var lbl = { unknown: 'Not sure yet' };
    ['joists', 'wallType', 'matIn'].forEach(function (k) {
      var d = inputDef(k); (d && d.options || []).forEach(function (o) { lbl[o.id] = String(o.label).replace(/\s*\(.*\)\s*$/, ''); });
    });
    var rows = [
      ['Layout', l.name], ['Foam pit', plan.pit.name], ['Landing mat', (lbl[ctx.matIn] || ctx.matIn + '"')], ['Clubhouse', plan.clubhouse ? ctx.clubWFt + ' x ' + ctx.clubLFt + ' ft' : 'No'],
      ['Parts', plan.activeComponents.map(function (c) { return c.name; }).join(', ')],
      ['Ceiling height', ctx.ceilingIn ? C.fmtIn(ctx.ceilingIn) : 'Not entered'],
      ['Main wall', ctx.wallAIn ? C.fmtIn(ctx.wallAIn) : 'Not entered'],
      ['Side wall', ctx.wallBIn ? C.fmtIn(ctx.wallBIn) : 'Not entered'],
      ['Ceiling joists', lbl[ctx.joists] || ctx.joists], ['Main wall type', lbl[ctx.wallType] || ctx.wallType],
      ['Known materials', plan.cost.any ? costText() : 'Not priced yet'],
      ['Build time', timeText() || 'Not set yet'],
      ['Steps', String(plan.steps.length)]
    ];
    $('pcInputs').innerHTML = rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');
  }
  function printPlan() { fillCover(); window.print(); }
  window.addEventListener('beforeprint', fillCover);

  boot();
})();
