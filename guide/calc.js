/* Michigan Playrooms DIY guide: calculator logic.
 *
 * Pure functions. No DOM. Reads window.GUIDE_SPEC and window.GUIDE_STEPS and the buyer's inputs,
 * returns everything the page needs to draw: materials, cost range, cuts, steps, time.
 * Exposed as window.GuideCalc.
 *
 * ---------------------------------------------------------------------------------------------
 * INPUTS (what app.js passes in, all lengths in inches)
 *   { layout:'single-run', pit:'4x8', clubhouse:true|false,
 *     components:{ 'climbing-wall':true, ... },
 *     ceilingIn:96, wallAIn:180, wallBIn:144,
 *     joists:'parallel'|'perpendicular'|'unknown', wallType:'studs'|'furring'|'unknown' }
 *
 * CONTEXT (ctx): what every rule below can read
 *   ctx.layout, ctx.pit, ctx.clubhouse, ctx.joists, ctx.wallType  (ids / strings)
 *   ctx.on['climbing-wall']   true if that component is picked
 *   Numbers: ceilingIn, wallAIn, wallBIn, wallsIn (A+B), pitWIn, pitLIn, pitPerimIn, pitAreaSqFt
 *   Plus every key in layout.vars and pitSize.vars (lets the spec add its own numbers per layout/pit).
 *   Missing room inputs are null, and any rule that needs them returns null ("Johnny to confirm").
 *
 * WHICH ITEMS APPLY (materials, cuts, steps, tools all use the same filter)
 *   component: 'all' | 'climbing-wall' | ['rope-net','monkey-bars']   (default 'all')
 *              item applies if any listed component is on. 'clubhouse' follows the clubhouse toggle.
 *   layouts:   ['single-run','l-shape']   optional, only these layouts
 *   pits:      ['5x10']                   optional, only these pit sizes
 *   when:      { joists:'parallel', wallType:['studs','unknown'], clubhouse:true }  optional,
 *              every key must match ctx[key] (value or list of allowed values)
 *
 * QUANTITY RULES (materials and cuts). First one present wins:
 *   qty: 4                      fixed number
 *   qty: null                   unknown; shows "Johnny to confirm"
 *   qty: function(ctx){...}     any JS, return a number or null
 *   qtyBy: { 'l-shape|5x10':6, 'l-shape':5, '5x10':4, 'clubhouse':2, 'default':3 }
 *          keys tried in this order: layout|pit, layout, pit, 'clubhouse' (only when on), 'default'.
 *          A key that is present with value null means unknown on purpose.
 *   qtyFormula: { f:'perFoot', of:'wallAIn', per:1 }    named formula, see FORMULAS below
 *   (no rule at all = 1)
 *
 * LENGTH RULES (cuts only), same shapes with the word "length":
 *   lengthIn: 45 | null | function(ctx) | rule object   lengthBy: {...}   lengthFormula: { f:'minus', of:'ceilingIn', minus:4 }
 *
 * FORMULAS. Each takes (args, ctx) and returns a number or null. `of` names a ctx number.
 *   linear   { of, times=1, divideBy=1, add=0, round='up'|'down'|'none', min, max }
 *            -> round(ctx[of] * times / divideBy + add)
 *   perFoot  { of, per=1, add=0 }            -> ceil(ctx[of]/12 * per) + add
 *   spacing  { of, spacingIn, add=1 }        -> floor(ctx[of] / spacingIn) + add   (studs, holds, rungs)
 *   minus    { of, minus=0 }                 -> ctx[of] - minus   (lengths: e.g. ceiling minus platform)
 *   sheets   { w, h, sheetW=48, sheetH=96, waste=0 }  w/h are ctx names or numbers (inches)
 *            -> ceil(w*h / (sheetW*sheetH) * (1+waste))
 *   pick     { of, map:{...}, else }        -> map[ctx[of]] (e.g. different qty for joists parallel)
 *   To add one: GuideCalc.FORMULAS.myName = function(args, ctx){ ... }  (spec.js can do this too)
 *
 * COST: material.costEach = 24.98 | [20, 30] | null, or costEachBy: { '4x8': 649, '5x10': 949 } (same keys
 *       as qtyBy). Line cost = qty * costEach (lo/hi).
 * DETAIL: optional short text after the name, detail:'256 cubes' or detailBy:{...}.
 * A material with no price is listed as "price not set" but is NOT flagged for Johnny unless
 *       needsJohnny is true or the qty is unknown.
 *       Total is a range; unpriced or unknown-qty lines are counted, not guessed.
 *
 * TIME: layout.hours and component.hours = [lo, hi] | number | null. Summed. Null = unknown.
 *
 * needsJohnny: true on any layout, component, material, cut or step shows the amber tag.
 *       Also set automatically when a qty/length/cost resolves to null.
 * --------------------------------------------------------------------------------------------- */
(function (root) {
  'use strict';

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function num(ctx, v) {            // a ctx name or a literal number
    if (isNum(v)) return v;
    if (typeof v === 'string' && isNum(ctx[v])) return ctx[v];
    return null;
  }
  function roundBy(v, how) {
    if (!isNum(v)) return null;
    if (how === 'down') return Math.floor(v);
    if (how === 'none') return Math.round(v * 100) / 100;
    return Math.ceil(v - 1e-9);
  }

  var FORMULAS = {
    linear: function (a, ctx) {
      var x = num(ctx, a.of); if (x === null) return null;
      var v = roundBy(x * (a.times == null ? 1 : a.times) / (a.divideBy || 1) + (a.add || 0), a.round);
      if (isNum(a.min)) v = Math.max(a.min, v);
      if (isNum(a.max)) v = Math.min(a.max, v);
      return v;
    },
    perFoot: function (a, ctx) {
      var x = num(ctx, a.of); if (x === null) return null;
      return Math.ceil(x / 12 * (a.per == null ? 1 : a.per) - 1e-9) + (a.add || 0);
    },
    spacing: function (a, ctx) {
      var x = num(ctx, a.of), s = num(ctx, a.spacingIn);
      if (x === null || !s) return null;
      return Math.floor(x / s + 1e-9) + (a.add == null ? 1 : a.add);
    },
    minus: function (a, ctx) {
      var x = num(ctx, a.of); if (x === null) return null;
      var m = a.minus == null ? 0 : num(ctx, a.minus);
      return m === null ? null : x - m;
    },
    sheets: function (a, ctx) {
      var w = num(ctx, a.w), h = num(ctx, a.h);
      if (w === null || h === null) return null;
      var sw = a.sheetW || 48, sh = a.sheetH || 96;
      return Math.ceil(w * h / (sw * sh) * (1 + (a.waste || 0)) - 1e-9);
    },
    pick: function (a, ctx) {
      var k = ctx[a.of];
      if (a.map && Object.prototype.hasOwnProperty.call(a.map, k)) return a.map[k];
      return a.else === undefined ? null : a.else;
    }
  };

  function lookupBy(map, ctx) {
    var keys = [ctx.layout + '|' + ctx.pit, ctx.layout, ctx.pit];
    if (ctx.clubhouse) keys.push('clubhouse');
    keys.push('default');
    for (var i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(map, keys[i])) return { found: true, value: map[keys[i]] };
    }
    return { found: false, value: null };
  }

  // Resolve a rule family: base='qty' reads item.qty / item.qtyBy / item.qtyFormula.
  // Returns { value, set } ; set=false means the item has no rule of that kind.
  function resolve(item, base, ctx) {
    var v;
    try {
      if (Object.prototype.hasOwnProperty.call(item, base)) {
        v = item[base];
        if (typeof v === 'function') v = v(ctx);
        else if (v && typeof v === 'object' && !Array.isArray(v)) v = ruleObj(v, ctx);
        return { value: isNum(v) ? v : (Array.isArray(v) ? v : null), set: true };
      }
      if (item[base + 'By']) {
        var r = lookupBy(item[base + 'By'], ctx);
        v = r.value;
        if (typeof v === 'function') v = v(ctx);
        if (v && typeof v === 'object' && v.f) v = runFormula(v, ctx);
        return { value: isNum(v) ? v : null, set: true };
      }
      var f = item[base + 'Formula'] || (base === 'qty' ? item.formula : null);
      if (f) return { value: runFormula(f, ctx), set: true };
    } catch (e) {
      if (root.console) console.warn('GuideCalc rule error on', item.id || item.name, e);
      return { value: null, set: true };
    }
    return { value: null, set: false };
  }

  // Spec rule objects, exactly one key (guide/data/spec.js format):
  //   {fixed:n} {byPit:{'4x8':n}} {byFamily:{single:n,l:n,twin:n}} {byPitFamily:{single:{'4x8':n}}}
  //   {perPlatform:n} {expr:'pitL / 12'}  (also {f:'perFoot',...} formulas, see FORMULAS)
  function ruleObj(r, ctx) {
    function get(m, k) { return m && Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }
    if ('fixed' in r) return r.fixed;
    if (r.byPit) return get(r.byPit, ctx.pit);
    if (r.byFamily) return get(r.byFamily, ctx.family);
    if (r.byPitFamily) return get(get(r.byPitFamily, ctx.family), ctx.pit);
    if (r.byLayout) return get(r.byLayout, ctx.layout);
    if ('perPlatform' in r) return isNum(r.perPlatform) && isNum(ctx.platforms) ? r.perPlatform * ctx.platforms : null;
    if (typeof r.expr === 'string') return evalExpr(r.expr, ctx);
    if (r.f) return runFormula(r, ctx);
    return null;
  }

  // Tiny arithmetic evaluator for {expr}: numbers, ctx names, + - * / ( ), ceil/floor/round/min/max.
  // No eval(); anything else returns null.
  function evalExpr(src, ctx) {
    var toks = String(src).match(/\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*\/(),]/g) || [], i = 0;
    var FN = { ceil: Math.ceil, floor: Math.floor, round: Math.round, min: Math.min, max: Math.max };
    function peek() { return toks[i]; }
    function atom() {
      var t = toks[i++];
      if (t === '(') { var v = sum(); i++; return v; }
      if (t === '-') return -atom();
      if (/^\d/.test(t)) return parseFloat(t);
      if (FN[t] && peek() === '(') {
        i++; var args = [sum()];
        while (peek() === ',') { i++; args.push(sum()); }
        i++; return FN[t].apply(null, args);
      }
      var v2 = ctx[t];
      if (typeof v2 === 'boolean') return v2 ? 1 : 0;
      if (!isNum(v2)) throw new Error('unknown ' + t);
      return v2;
    }
    function prod() { var v = atom(); while (peek() === '*' || peek() === '/') { v = toks[i++] === '*' ? v * atom() : v / atom(); } return v; }
    function sum() { var v = prod(); while (peek() === '+' || peek() === '-') { v = toks[i++] === '+' ? v + prod() : v - prod(); } return v; }
    try { var r = sum(); return isNum(r) ? r : null; } catch (e) { return null; }
  }

  function runFormula(f, ctx) {
    if (typeof f === 'string') f = { f: f };
    var fn = FORMULAS[f.f || f.key || f.name];
    if (!fn) { if (root.console) console.warn('GuideCalc: unknown formula', f); return null; }
    var v = fn(f, ctx);
    return isNum(v) ? v : null;
  }

  function list(v) { return v == null ? [] : (Array.isArray(v) ? v : [v]); }

  // Does this item apply to the current choices?
  function applies(item, ctx) {
    var comps = list(item.component != null ? item.component : item.components);
    if (comps.length && comps.indexOf('all') < 0) {
      var any = comps.some(function (c) { return !!ctx.on[c]; });
      if (!any) return false;
    }
    if (item.layouts && list(item.layouts).indexOf(ctx.layout) < 0) return false;
    if (item.pits && list(item.pits).indexOf(ctx.pit) < 0) return false;
    if (item.when) {
      for (var k in item.when) {
        if (!Object.prototype.hasOwnProperty.call(item.when, k)) continue;
        var want = list(item.when[k]);
        if (want.indexOf(ctx[k]) >= 0) continue;
        // Buyer hasn't checked yet: show every route, each labelled (see routeLabel).
        if (ctx[k] === 'unknown' && UNKNOWN_ROUTES[k]) continue;
        return false;
      }
    }
    return true;
  }

  var UNKNOWN_ROUTES = {
    wallType: { studs: 'If your wall is wood studs', furring: 'If your wall is furring on block' },
    joists: { perpendicular: 'If your joists run across the bar run', parallel: 'If your joists run with the bar run' }
  };
  // Label for an item that only shows because an input is 'unknown'.
  function routeLabel(item, ctx) {
    if (!item.when) return '';
    var out = [];
    for (var k in item.when) {
      if (ctx[k] !== 'unknown' || !UNKNOWN_ROUTES[k]) continue;
      var want = list(item.when[k]);
      if (want.indexOf('unknown') >= 0) continue;
      out.push(UNKNOWN_ROUTES[k][want[0]] || ('If ' + k + ' is ' + want.join(' or ')));
    }
    return out.join(' · ');
  }

  function byId(arr, id) {
    arr = arr || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  function range(v) {                     // number | [lo,hi] | null -> [lo,hi] | null
    if (isNum(v)) return [v, v];
    if (Array.isArray(v) && isNum(v[0])) return [v[0], isNum(v[1]) ? v[1] : v[0]];
    return null;
  }

  // Which layout options are allowed for clubhouse: layout.clubhouse true = always, false = never.
  function clubhouseState(layout) {
    if (!layout) return 'optional';
    if (layout.clubhouse === true || layout.clubhouse === 'required') return 'required';
    if (layout.clubhouse === false || layout.clubhouse === 'none') return 'none';
    if (layout.includes && list(layout.includes).indexOf('clubhouse') >= 0) return 'required';
    if ((layout.includes || layout.optional) && list(layout.optional).indexOf('clubhouse') < 0) return 'none';
    return 'optional';
  }

  // Components that can be shown for this layout (clubhouse is handled by its own toggle).
  // layouts[].includes / optional (if given) decide which components the layout offers.
  function availableComponents(spec, layoutId) {
    var lay = byId(spec.layouts, layoutId);
    var allowed = lay && (lay.includes || lay.optional) ? list(lay.includes).concat(list(lay.optional)) : null;
    return (spec.components || []).filter(function (c) {
      if (c.id === 'clubhouse') return false;
      if (c.layouts && list(c.layouts).indexOf(layoutId) < 0) return false;
      return !allowed || allowed.indexOf(c.id) >= 0;
    });
  }
  function defaultOn(spec, layout, c) {
    if (layout && layout.includes && list(layout.includes).indexOf(c.id) >= 0) return true;
    if (layout && layout.optional && list(layout.optional).indexOf(c.id) >= 0) return false;
    return !!c.defaultOn;
  }

  // Normalize inputs against the spec: valid layout/pit, clubhouse rules, requires chains.
  function normalize(spec, inputs) {
    var s = spec || {}, inp = inputs || {};
    var layouts = s.layouts || [], pits = s.pitSizes || [];
    var layout = byId(layouts, inp.layout) || layouts[0] || { id: '' };
    var pit = byId(pits, inp.pit) || pits[0] || { id: '' };
    var cs = clubhouseState(layout);
    var clubhouse = cs === 'required' ? true : cs === 'none' ? false : !!inp.clubhouse;

    var avail = availableComponents(s, layout.id);
    var on = {};
    avail.forEach(function (c) {
      var v = inp.components && Object.prototype.hasOwnProperty.call(inp.components, c.id)
        ? inp.components[c.id] : defaultOn(s, layout, c);
      if (c.required || c.always || c.locked) v = true;
      on[c.id] = !!v;
    });
    on.clubhouse = clubhouse;
    on.all = true;
    // requires: a component whose requirement is off gets switched off too.
    var changed = true, guard = 0;
    while (changed && guard++ < 20) {
      changed = false;
      avail.forEach(function (c) {
        if (!on[c.id]) return;
        list(c.requires).forEach(function (r) {
          if (r === 'all') return;
          if (!on[r]) { on[c.id] = false; changed = true; }
        });
      });
    }
    return { layout: layout, pit: pit, clubhouse: clubhouse, clubhouseState: cs, on: on, available: avail };
  }

  function buildCtx(spec, inputs) {
    var n = normalize(spec, inputs), inp = inputs || {};
    var pw = n.pit.widthIn, pl = n.pit.lengthIn;
    function len(v) { return isNum(v) && v > 0 ? v : null; }
    var ctx = {
      layout: n.layout.id, pit: n.pit.id, clubhouse: n.clubhouse, on: n.on,
      joists: inp.joists || 'unknown', wallType: inp.wallType || 'unknown', matIn: String(inp.matIn || '8'),
      ceilingIn: len(inp.ceilingIn), wallAIn: len(inp.wallAIn), wallBIn: len(inp.wallBIn),
      pitWIn: isNum(pw) ? pw : null, pitLIn: isNum(pl) ? pl : null,
      family: n.layout.family || n.layout.id, platforms: isNum(n.layout.platforms) ? n.layout.platforms : 1
    };
    // names used by spec.js formulaVars
    ctx.pitW = ctx.pitWIn; ctx.pitL = ctx.pitLIn; ctx.barRunIn = ctx.pitLIn;
    // clubhouse footprint: width = pit width (4 or 5 ft), length chosen 4-8 ft
    ctx.clubWFt = ctx.pitWIn !== null ? ctx.pitWIn / 12 : 4;
    ctx.clubLFt = Math.min(8, Math.max(4, parseFloat(inp.clubLenFt) || 6));
    ctx.clubPerimFt = 2 * (ctx.clubWFt + ctx.clubLFt);
    ctx.wallsIn = ctx.wallAIn === null ? null : ctx.wallAIn + (ctx.wallBIn || 0);
    ctx.pitPerimIn = ctx.pitWIn !== null && ctx.pitLIn !== null ? 2 * (ctx.pitWIn + ctx.pitLIn) : null;
    ctx.pitAreaSqFt = ctx.pitWIn !== null && ctx.pitLIn !== null ? ctx.pitWIn * ctx.pitLIn / 144 : null;
    [n.layout.vars, n.pit.vars].forEach(function (v) {
      if (v) for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) ctx[k] = v[k];
    });
    return { ctx: ctx, norm: n };
  }

  var DEFAULT_SUPPLIERS = [
    { id: 'michigan-playrooms', name: 'Michigan Playrooms', link: '/foam.html', ours: true,
      note: 'The same foam, pads and mats I put in my own builds. Pads and mats are made to your sizes: text me your plan and I\'ll send a quote.' },
    { id: 'home-depot', name: 'Home Depot', searchUrl: 'https://www.homedepot.com/s/{q}' },
    { id: 'lowes', name: "Lowe's", searchUrl: 'https://www.lowes.com/search?searchTerm={q}' },
    { id: 'amazon', name: 'Amazon', searchUrl: 'https://www.amazon.com/s?k={q}' },
    { id: 'jammar', name: 'Jammar Nets' },
    { id: 'ak-athletics', name: 'AK Athletics' },
    { id: 'other', name: 'Other' }
  ];

  function suppliers(spec) {
    var out = DEFAULT_SUPPLIERS.map(function (s) { return Object.assign({}, s); });
    (spec.suppliers || []).forEach(function (s) {
      var have = byId(out, s.id);
      if (have) Object.assign(have, s); else out.push(Object.assign({}, s));
    });
    return out;
  }

  function supplierFor(sups, id) {
    if (!id) return byId(sups, 'other');
    var key = String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var alias = { foam: 'michigan-playrooms', homedepot: 'home-depot', 'the-home-depot': 'home-depot',
      envirolite: 'michigan-playrooms', mp: 'michigan-playrooms', ak: 'ak-athletics', 'jammar-nets': 'jammar' };
    var hit = byId(sups, id) || byId(sups, key) || byId(sups, alias[key]);
    if (!hit) sups.forEach(function (s) { if (!hit && s.id !== 'other' && key.indexOf(s.id) === 0) hit = s; });
    if (hit && hit.id !== id && key !== hit.id && String(id).length > hit.name.length) {
      // e.g. 'AK Athletics (or another pad maker)': same group, keep the longer label as a note
      hit.alt = hit.alt || String(id).slice(hit.name.length).replace(/^[\s(]+|[)\s]+$/g, '');
    }
    if (!hit) { hit = { id: key, name: String(id) }; sups.push(hit); }
    return hit;
  }

  function linkFor(item, sup) {
    if (item.link) return item.link;
    if (sup.link && sup.ours) return sup.link;
    if (sup.searchUrl) return sup.searchUrl.replace('{q}', encodeURIComponent(item.search || item.name || ''));
    return sup.link || null;
  }

  function addRange(acc, r) { acc[0] += r[0]; acc[1] += r[1]; }

  function plan(spec, steps, inputs) {
    spec = spec || {}; steps = steps || [];
    var b = buildCtx(spec, inputs), ctx = b.ctx, n = b.norm;
    var sups = suppliers(spec);
    var known = 0;

    // Materials
    var mats = [], cost = [0, 0], unpriced = 0;
    (spec.materials || []).forEach(function (m) {
      if (!applies(m, ctx)) return;
      var q = resolve(m, 'qty', ctx);
      var qty = q.set ? q.value : 1;
      if (q.set && qty === 0) return;
      var ce = m.costEachBy ? lookupBy(m.costEachBy, ctx).value : m.costEach;
      if (ce && typeof ce === 'object' && !Array.isArray(ce)) ce = ruleObj(ce, ctx);
      var each = range(ce);
      var detail = m.detailBy ? lookupBy(m.detailBy, ctx).value : m.detail;
      var line = qty !== null && each ? [each[0] * qty, each[1] * qty] : null;
      if (line) addRange(cost, line); else unpriced++;
      var sup = supplierFor(sups, m.supplier);
      mats.push(Object.assign({}, m, {
        qty: qty, each: each, line: line, detail: detail || '', supplierObj: sup, href: linkFor(m, sup),
        route: routeLabel(m, ctx),
        needsJohnny: !!m.needsJohnny || (qty === null && !m.measure), measure: !!m.measure
      }));
    });
    var groups = [];
    mats.forEach(function (m) {
      var g = byId(groups, m.supplierObj.id);
      if (!g) { g = { id: m.supplierObj.id, supplier: m.supplierObj, items: [], cost: [0, 0], unpriced: 0 }; groups.push(g); }
      g.items.push(m);
      if (m.line) addRange(g.cost, m.line); else g.unpriced++;
    });
    groups.sort(function (a, b2) {            // our store first, then spec/default supplier order
      if (a.supplier.ours !== b2.supplier.ours) return a.supplier.ours ? -1 : 1;
      var ia = sups.indexOf(byId(sups, a.id)), ib = sups.indexOf(byId(sups, b2.id));
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });

    // Cuts
    var cuts = [];
    (spec.cuts || []).forEach(function (c) {
      if (!applies(c, ctx)) return;
      var q = resolve(c, 'qty', ctx), L = resolve(c, 'lengthIn', ctx);
      if (!L.set) L = resolve(c, 'length', ctx);
      var qty = q.set ? q.value : 1;
      if (q.set && qty === 0) return;
      var stock = byId(spec.materials, c.material || c.stock);
      cuts.push(Object.assign({}, c, {
        qty: qty, lengthIn: L.set ? L.value : null,
        stockName: stock ? stock.name : (c.stock || c.material || ''), route: routeLabel(c, ctx),
        needsJohnny: !!c.needsJohnny || (!c.measure && (qty === null || !L.set || L.value === null)), measure: !!c.measure
      }));
    });

    // Steps, grouped into sections in order
    var picked = steps.filter(function (s) { return applies(s, ctx); }).map(function (s) {
      var r = routeLabel(s, ctx); return r ? Object.assign({}, s, { route: r }) : s;
    });
    var order = (spec.sections || root.GUIDE_SECTIONS || []).map(function (s) { return typeof s === 'string' ? { id: s, name: s } : s; });
    var sections = [];
    picked.forEach(function (s) {
      var sid = s.section || 'Build';
      var sec = byId(sections, sid);
      if (!sec) {
        var meta = byId(order, sid) || { id: sid, name: sid };
        sec = { id: sid, name: meta.name || sid, intro: meta.intro, steps: [] };
        sections.push(sec);
      }
      sec.steps.push(s);
    });
    if (order.length) {
      sections.sort(function (a, b2) {
        var ia = order.indexOf(byId(order, a.id)), ib = order.indexOf(byId(order, b2.id));
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
      });
    }

    // Tools and safety
    var tools = (spec.tools || []).filter(function (t) { return typeof t === 'string' || applies(t, ctx); })
      .map(function (t) { return typeof t === 'string' ? { name: t } : Object.assign({}, t, { route: routeLabel(t, ctx) }); });
    var safety = (spec.safety || []).filter(function (t) { return typeof t === 'string' || applies(t, ctx); })
      .map(function (t) { return typeof t === 'string' ? { title: '', body: t } : t; });

    // Time
    var time = [0, 0], timeUnknown = 0, timeKnown = 0;
    function addTime(h) {
      var r = range(h);
      if (r) { addRange(time, r); timeKnown++; } else timeUnknown++;
    }
    addTime(n.layout.hours);
    n.available.forEach(function (c) { if (n.on[c.id] && c.hours !== undefined) addTime(c.hours); });
    var club = byId(spec.components, 'clubhouse');
    if (n.clubhouse && club && club.hours !== undefined) addTime(club.hours);

    var activeComps = n.available.filter(function (c) { return n.on[c.id]; });
    if (n.clubhouse) activeComps.unshift(club || { id: 'clubhouse', name: 'Clubhouse' });

    return {
      ctx: ctx, layout: n.layout, pit: n.pit, clubhouse: n.clubhouse, clubhouseState: n.clubhouseState,
      available: n.available, on: n.on, activeComponents: activeComps,
      materials: mats, groups: groups,
      cost: { lo: cost[0], hi: cost[1], unpriced: unpriced, any: cost[1] > 0,
        unpricedItems: mats.filter(function (m) { return !m.line; }) },
      cuts: cuts, sections: sections, steps: picked, tools: tools, safety: safety,
      time: { lo: time[0], hi: time[1], unknown: timeUnknown, known: timeKnown > 0 }
    };
  }

  // ---- length helpers for the UI ----
  function toIn(ft, inch) {
    var f = parseFloat(ft), i = parseFloat(inch);
    if (!isFinite(f) && !isFinite(i)) return null;
    var t = (isFinite(f) ? f * 12 : 0) + (isFinite(i) ? i : 0);
    return t > 0 ? Math.round(t * 8) / 8 : null;
  }
  function fmtIn(v) {
    if (!isNum(v)) return '';
    var neg = v < 0; v = Math.abs(v);
    var ft = Math.floor(v / 12 + 1e-9), inch = Math.round((v - ft * 12) * 8) / 8;
    if (inch >= 12) { ft++; inch -= 12; }
    var frac = '', whole = Math.floor(inch), rem = inch - whole;
    var F = { 0.125: '⅛', 0.25: '¼', 0.375: '⅜', 0.5: '½', 0.625: '⅝', 0.75: '¾', 0.875: '⅞' };
    if (rem > 0) frac = F[rem] || '';
    var inStr = (whole || !frac ? whole : '') + frac + '″';
    var s = ft ? ft + '′' + (inch ? ' ' + inStr : '') : inStr;
    return (neg ? '−' : '') + s;
  }

  // Inches with eighths, e.g. 32.375 -> 32⅜″ (cut lists read best in inches)
  function fmtInches(v) {
    if (!isNum(v)) return '';
    var r = Math.round(v * 8) / 8, whole = Math.floor(r), rem = r - whole;
    var F = { 0.125: '⅛', 0.25: '¼', 0.375: '⅜', 0.5: '½', 0.625: '⅝', 0.75: '¾', 0.875: '⅞' };
    return (whole || !rem ? whole : '') + (F[rem] || '') + '″';
  }

  root.GuideCalc = {
    FORMULAS: FORMULAS, plan: plan, normalize: normalize, buildCtx: buildCtx, applies: applies,
    resolve: resolve, ruleObj: ruleObj, evalExpr: evalExpr, routeLabel: routeLabel, availableComponents: availableComponents, clubhouseState: clubhouseState,
    suppliers: suppliers, toIn: toIn, fmtIn: fmtIn, fmtInches: fmtInches, range: range
  };
})(typeof window !== 'undefined' ? window : this);
