/* Michigan Playrooms DIY guide: to-scale build diagrams.
 *
 * window.GuideDiagrams[id](plan) -> SVG string, drawn from the current plan (GuideCalc.plan).
 * window.GuideDiagrams.forStep(step, plan) -> [{ key, svg }] for a step's `diagram` field.
 *
 * Every number comes from GUIDE_SPEC (cuts, components) or plan.ctx. Drawn to scale: one scale per
 * drawing, inches to px. Style matches the approved platform cross-section: cream background,
 * wood / end grain / plywood fills, amber dimension lines with tick ends, grey dashed leaders.
 * No <defs>, so any number of these can sit inline on one page.
 */
(function (root) {
  'use strict';

  var COL = {
    bg: '#fbf7ee', wood: '#e8cfa4', end: '#d9b57c', ply: '#f1dfbd', pad: '#2e6e86', padS: '#1d4b5c',
    ink: '#1f2d24', dim: '#b0763a', grey: '#7d8a83', steel: '#9aa3a0', steelS: '#6b7470',
    hid: '#8c958f', conc: '#e3ded3', concS: '#a39d90', pt: '#cfd9b8', dry: '#f4f1ea'
  };
  var FONT = 'Karla,Arial,sans-serif';

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // inches -> '19 3/4"' (nearest 1/16)
  function fr(v, q) {
    q = q || 16;
    var neg = v < 0; v = Math.abs(v);
    var s = Math.round(v * q) / q, w = Math.floor(s + 1e-9), r = Math.round((s - w) * q), t;
    if (!r) t = String(w);
    else { var n = r, d = q; while (n % 2 === 0) { n /= 2; d /= 2; } t = (w ? w + ' ' : '') + n + '/' + d; }
    return (neg ? '-' : '') + t + '"';
  }

  /* ---------------- spec lookups ---------------- */
  function spec() { return root.GUIDE_SPEC || {}; }
  function rawCut(id) { var c = (spec().cuts || []).filter(function (x) { return x.id === id; })[0]; return c || null; }
  function cut(plan, id) {
    var c = plan && (plan.cuts || []).filter(function (x) { return x.id === id; })[0];
    return c || rawCut(id);
  }
  function cutLen(plan, id, dflt) { var c = cut(plan, id); return c && isNum(c.lengthIn) ? c.lengthIn : dflt; }
  function cutQty(plan, id, dflt) { var c = cut(plan, id); return c && isNum(c.qty) ? c.qty : dflt; }
  function comp(id) { return (spec().components || []).filter(function (x) { return x.id === id; })[0] || {}; }
  function mat(id) { return (spec().materials || []).filter(function (x) { return x.id === id; })[0] || {}; }
  function ctxOf(plan) { return (plan && plan.ctx) || {}; }

  // Platform cross-section numbers (spec: c-post, c-joist, components.platform.deckHeightIn)
  function geo(plan) {
    var post = cutLen(plan, 'c-post', 19.75), joistL = cutLen(plan, 'c-joist', 20);
    var p = comp('platform'), fin = p.deckHeightIn && isNum(p.deckHeightIn.value) ? p.deckHeightIn.value : 28;
    var g = { post: post, rim: 5.5, joist: 3.5, deck: 0.75, skin: 0.5, joistL: joistL };
    g.fw = joistL + 3;                       // rim to rim outside: joist + 2 x 1 1/2" rims
    g.walk = g.fw + 2 * g.skin;              // 24" walkway over the skins
    g.rimTop = post + g.rim;                 // 25 1/4"
    g.deckTop = g.rimTop + g.deck;           // 26"
    g.finish = fin;                          // 28"
    g.pad = fin - g.deckTop;                 // 2"
    return g;
  }

  /* ---------------- drawing kit ---------------- */
  function Pic(S, ox, oy) { this.S = S; this.ox = ox; this.oy = oy; this.e = []; }
  Pic.prototype.X = function (i) { return this.ox + i * this.S; };
  Pic.prototype.Y = function (i) { return this.oy - i * this.S; };
  Pic.prototype.add = function (s) { this.e.push(s); return this; };
  function st(o, dStroke, dSw) {
    o = o || {};
    var s = ' stroke="' + (o.stroke || dStroke || COL.ink) + '" stroke-width="' + (o.sw != null ? o.sw : (dSw || 1.5)) + '"';
    if (o.dash) s += ' stroke-dasharray="' + o.dash + '"';
    if (o.op != null) s += ' opacity="' + o.op + '"';
    if (o.lj) s += ' stroke-linejoin="' + o.lj + '"';
    if (o.lc) s += ' stroke-linecap="' + o.lc + '"';
    return s;
  }
  // rect in inches, (x,y) = lower-left corner, y up
  Pic.prototype.rect = function (x, y, w, h, fill, o) {
    o = o || {};
    var X0 = this.X(x), Y0 = this.Y(y + h);
    return this.add('<rect x="' + r1(X0) + '" y="' + r1(Y0) + '" width="' + r1(w * this.S) + '" height="' + r1(h * this.S) +
      '" fill="' + (fill || 'none') + '"' + (o.rx ? ' rx="' + o.rx + '"' : '') + st(o) + '/>');
  };
  Pic.prototype.poly = function (pts, fill, o) {
    var self = this;
    return this.add('<polygon points="' + pts.map(function (p) { return r1(self.X(p[0])) + ',' + r1(self.Y(p[1])); }).join(' ') +
      '" fill="' + (fill || 'none') + '"' + st(o) + '/>');
  };
  Pic.prototype.pathPx = function (d, fill, o) { return this.add('<path d="' + d + '" fill="' + (fill || 'none') + '"' + st(o) + '/>'); };
  Pic.prototype.seg = function (x1, y1, x2, y2, o) {
    return this.lineP(this.X(x1), this.Y(y1), this.X(x2), this.Y(y2), o);
  };
  Pic.prototype.lineP = function (x1, y1, x2, y2, o) {
    return this.add('<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '"' + st(o, COL.ink, 1.5) + '/>');
  };
  Pic.prototype.dot = function (x, y, rpx, fill, o) {
    return this.add('<circle cx="' + r1(this.X(x)) + '" cy="' + r1(this.Y(y)) + '" r="' + rpx + '" fill="' + (fill || COL.ink) + '"' + (o ? st(o) : '') + '/>');
  };
  Pic.prototype.text = function (x, y, t, o) {
    o = o || {};
    var tr = o.rot ? ' transform="rotate(' + r1(o.rot) + ' ' + r1(x) + ' ' + r1(y) + ')"' : '';
    if (o.halo) tr += ' stroke="' + COL.bg + '" stroke-width="4" stroke-linejoin="round" paint-order="stroke"';
    return this.add('<text x="' + r1(x) + '" y="' + r1(y) + '" font-family="' + FONT + '" font-size="' + (o.size || 13) +
      '" font-weight="' + (o.weight || 600) + '" fill="' + (o.fill || COL.ink) + '" text-anchor="' + (o.anchor || 'start') + '"' + tr + '>' + esc(t) + '</text>');
  };
  var DIM = { stroke: COL.dim, sw: 1.2 };
  // vertical dimension at px x, from y0 to y1 inches. o.left puts the label left of the line.
  Pic.prototype.dimV = function (xpx, y0, y1, label, o) {
    o = o || {};
    var a = this.Y(y0), b = this.Y(y1);
    this.lineP(xpx, a, xpx, b, DIM);
    var self = this;
    [a, b].forEach(function (yy) { self.lineP(xpx - 6, yy, xpx + 6, yy, DIM); });
    if (o.ext != null) [a, b].forEach(function (yy) { self.lineP(o.ext, yy, xpx + (o.ext < xpx ? 6 : -6), yy, { stroke: COL.dim, sw: 0.6, dash: '2 3' }); });
    var ly = (o.ly != null ? o.ly : (a + b) / 2 + 4);
    this.text(o.left ? xpx - 10 : xpx + 10, ly, label, { size: o.size || 13, fill: COL.dim, weight: 700, anchor: o.left ? 'end' : 'start', halo: true });
    return this;
  };
  // horizontal dimension at px y, from x0 to x1 inches. o.below puts the label under the line.
  Pic.prototype.dimH = function (ypx, x0, x1, label, o) {
    o = o || {};
    var a = this.X(x0), b = this.X(x1), self = this;
    this.lineP(a, ypx, b, ypx, DIM);
    [a, b].forEach(function (xx) { self.lineP(xx, ypx - 6, xx, ypx + 6, DIM); });
    if (o.ext != null) [a, b].forEach(function (xx) { self.lineP(xx, o.ext, xx, ypx + (o.ext < ypx ? 6 : -6), { stroke: COL.dim, sw: 0.6, dash: '2 3' }); });
    if (label) this.text(o.lx != null ? o.lx : (a + b) / 2, o.below ? ypx + 19 : ypx - 8, label, { size: o.size || 13, fill: COL.dim, weight: 700, anchor: o.anchor || 'middle', halo: true });
    return this;
  };
  // aligned dimension between two points (inches), offset px to the left of p0->p1
  Pic.prototype.dimA = function (p0, p1, off, label) {
    var x0 = this.X(p0[0]), y0 = this.Y(p0[1]), x1 = this.X(p1[0]), y1 = this.Y(p1[1]);
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, nx = uy, ny = -ux;
    var ax = x0 + nx * off, ay = y0 + ny * off, bx = x1 + nx * off, by = y1 + ny * off, self = this;
    this.lineP(ax, ay, bx, by, DIM);
    [[ax, ay], [bx, by]].forEach(function (p) { self.lineP(p[0] - nx * 6, p[1] - ny * 6, p[0] + nx * 6, p[1] + ny * 6, DIM); });
    [[x0, y0, ax, ay], [x1, y1, bx, by]].forEach(function (p) { self.lineP(p[0] + nx * 3, p[1] + ny * 3, p[2] + nx * 6, p[3] + ny * 6, { stroke: COL.dim, sw: 0.6, dash: '2 3' }); });
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    if (ang > 90 || ang < -90) ang += 180;
    var mx = (ax + bx) / 2 + nx * 9, my = (ay + by) / 2 + ny * 9;
    this.text(mx, my + 4, label, { fill: COL.dim, weight: 700, anchor: 'middle', rot: ang, halo: true });
    return this;
  };
  // label at the right with a grey dashed leader to (tx,ty) px
  Pic.prototype.lab = function (lx, ly, tx, ty, t, o) {
    o = o || {};
    if (ty == null) ty = ly;
    var lead = { stroke: COL.grey, sw: 1, dash: '3 3' };
    if (Math.abs(ty - ly) < 0.5) this.lineP(tx + 6, ly, lx - 6, ly, lead);
    else {
      var kx = Math.max(tx + 14, lx - 40);
      this.add('<polyline points="' + r1(tx + 4) + ',' + r1(ty) + ' ' + r1(kx) + ',' + r1(ly) + ' ' + r1(lx - 6) + ',' + r1(ly) + '" fill="none"' + st(lead) + '/>');
    }
    this.text(lx, ly + 4, t, { size: o.size || 13, weight: o.weight || 600 });
    var self = this;
    (o.sub ? (Array.isArray(o.sub) ? o.sub : [o.sub]) : []).forEach(function (t2, i) { self.text(lx, ly + 20 + 16 * i, t2, { size: 12, weight: 500, fill: COL.grey }); });
    return this;
  };
  // diagonal hatch inside a px rectangle
  Pic.prototype.hatchPx = function (x, y, w, h, gap, o) {
    o = o || { stroke: COL.concS, sw: 0.8 };
    for (var k = -h; k < w; k += gap) {
      // line from (x+k, y+h) going up-right at 45deg, clipped to the rect
      var x1 = x + k, y1 = y + h, x2 = x + k + h, y2 = y;
      if (x1 < x) { y1 -= (x - x1); x1 = x; }
      if (x2 > x + w) { y2 += (x2 - (x + w)); x2 = x + w; }
      if (x2 > x1) this.lineP(x1, y1, x2, y2, o);
    }
    return this;
  };
  // vertical zigzag break line at px x from py0 to py1
  Pic.prototype.breakV = function (xpx, py0, py1) {
    var mid = (py0 + py1) / 2;
    this.add('<polyline points="' + r1(xpx) + ',' + r1(py0) + ' ' + r1(xpx) + ',' + r1(mid - 8) + ' ' + r1(xpx + 6) + ',' + r1(mid - 3) +
      ' ' + r1(xpx - 6) + ',' + r1(mid + 3) + ' ' + r1(xpx) + ',' + r1(mid + 8) + ' ' + r1(xpx) + ',' + r1(py1) + '" fill="none"' + st({ stroke: COL.ink, sw: 1.2 }) + '/>');
    return this;
  };
  Pic.prototype.breakH = function (ypx, px0, px1) {
    var mid = (px0 + px1) / 2;
    this.add('<polyline points="' + r1(px0) + ',' + r1(ypx) + ' ' + r1(mid - 8) + ',' + r1(ypx) + ' ' + r1(mid - 3) + ',' + r1(ypx - 6) +
      ' ' + r1(mid + 3) + ',' + r1(ypx + 6) + ' ' + r1(mid + 8) + ',' + r1(ypx) + ' ' + r1(px1) + ',' + r1(ypx) + '" fill="none"' + st({ stroke: COL.ink, sw: 1.2 }) + '/>');
    return this;
  };
  // angle arc at (cx,cy) inches, radius px, from a0 to a1 degrees (math angles, ccw from +x)
  Pic.prototype.arc = function (cx, cy, rpx, a0, a1, label) {
    var X0 = this.X(cx), Y0 = this.Y(cy), t0 = a0 * Math.PI / 180, t1 = a1 * Math.PI / 180;
    var sx = X0 + rpx * Math.cos(t0), sy = Y0 - rpx * Math.sin(t0), ex = X0 + rpx * Math.cos(t1), ey = Y0 - rpx * Math.sin(t1);
    this.pathPx('M' + r1(sx) + ' ' + r1(sy) + ' A' + rpx + ' ' + rpx + ' 0 0 0 ' + r1(ex) + ' ' + r1(ey), 'none', DIM);
    var tm = (t0 + t1) / 2;
    this.text(X0 + (rpx + 14) * Math.cos(tm), Y0 - (rpx + 14) * Math.sin(tm) + 4, label, { fill: COL.dim, weight: 700, anchor: 'middle' });
    return this;
  };
  Pic.prototype.svg = function (W, H, title, sub) {
    var head = '<text x="30" y="34" font-family="' + FONT + '" font-size="15" font-weight="800" fill="' + COL.ink + '">' + esc(title) + '</text>' +
      (sub ? '<text x="30" y="54" font-family="' + FONT + '" font-size="12" font-weight="500" fill="' + COL.grey + '">' + esc(sub) + '</text>' : '');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + Math.round(W) + ' ' + Math.round(H) + '" width="' + Math.round(W) + '" height="' + Math.round(H) +
      '" role="img" aria-label="' + esc(title) + '"><rect width="100%" height="100%" fill="' + COL.bg + '"/>' + head + this.e.join('') + '</svg>';
  };

  // Sutherland-Hodgman clip of a polygon against half-planes [{a,b,c}] meaning a*x + b*y <= c
  function clip(pts, planes) {
    planes.forEach(function (h) {
      var out = [];
      for (var i = 0; i < pts.length; i++) {
        var P = pts[i], Q = pts[(i + 1) % pts.length];
        var fp = h.a * P[0] + h.b * P[1] - h.c, fq = h.a * Q[0] + h.b * Q[1] - h.c;
        if (fp <= 0) out.push(P);
        if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
          var t = fp / (fp - fq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
        }
      }
      pts = out;
    });
    return pts;
  }

  // Platform in cross-section, to the right of its outer skin face at x = P. Used by ladder/stairs/ramp.
  function platformEdge(p, g, P, ext) {
    p.rect(P + g.skin, 0, 1.5, g.post, COL.end);                        // post
    p.rect(P + g.skin, g.post, 1.5, g.rim, COL.end);                     // rim, end-on
    p.rect(P + g.skin + 1.5, g.rimTop - g.joist, ext - g.skin - 1.5, g.joist, COL.wood); // joist
    p.rect(P, 0, g.skin, g.rimTop, COL.ply);                            // outer skin
    p.rect(P, g.rimTop, ext, g.deck, COL.ply);                          // deck
    p.rect(P, g.deckTop, ext, g.pad, COL.pad, { stroke: COL.padS });     // pad
    p.add('<rect x="' + r1(p.X(P + ext) + 1) + '" y="' + r1(p.Y(g.finish) - 4) + '" width="30" height="' + r1(g.finish * p.S + 8) + '" fill="' + COL.bg + '"/>');
    p.breakV(p.X(P + ext), p.Y(g.finish) - 6, p.Y(g.rimTop - g.joist) + 6);
  }
  function floorLine(p, x0, x1) { p.seg(x0, 0, x1, 0, { sw: 2 }); }

  /* ================= 1. platform cross-section (replicates platform.py) ================= */
  function platformSection(plan) {
    var g = geo(plan), S = 12, p = new Pic(S, 230, 470), fy = 470, fw = g.fw, post = g.post, rim = g.rim, joist = g.joist,
      deck = g.deck, pad = g.pad, skin = g.skin, X = p.X.bind(p), Y = p.Y.bind(p);
    p.lineP(X(-6), fy, X(fw + 8), fy, { sw: 2 });
    p.rect(0, 0, 1.5, post, COL.end); p.rect(fw - 1.5, 0, 1.5, post, COL.end);
    p.rect(0, post, 1.5, rim, COL.end); p.rect(fw - 1.5, post, 1.5, rim, COL.end);
    p.rect(1.5, post + rim - joist, fw - 3, joist, COL.wood);
    [1.5, fw - 1.5 - 0.15].forEach(function (xx) { p.rect(xx, post + rim - joist, 0.15, joist, COL.steel, { stroke: COL.steelS, sw: 1 }); });
    p.rect(-skin, 0, skin, post + rim, COL.ply);
    p.rect(fw, 0, skin, post + rim, COL.ply);
    p.rect(-skin, post + rim, fw + 2 * skin, deck, COL.ply);
    p.rect(-skin, post + rim + deck, fw + 2 * skin, pad, COL.pad, { stroke: COL.padS });
    var lx = X(fw + 0.5) + 70;
    function lab(y, t) { p.lab(lx, Y(y), X(fw + skin), null, t); }
    lab(post + rim + deck + pad / 2, fr(pad) + ' deck pad');
    lab(post + rim + deck / 2, '3/4" plywood deck');
    lab(post + rim - joist / 2, '2x4 joist in a hanger, 16" apart');
    lab(post + rim / 2 - 1.6, '2x6 rim (both sides)');
    lab(post - 6, '1/2" plywood skin, both sides (bracing)');
    lab(post / 2, '2x4 post, about 30" apart');
    p.dimV(X(-6) - 10, 0, post, fr(post));
    p.dimV(X(-6) - 55, 0, post + rim + deck + pad, fr(g.finish));
    p.dimV(X(-6) - 100, 0, post + rim + deck, fr(g.deckTop));
    p.dimH(Y(post + rim + deck + pad) - 18, -skin, fw + skin, fr(g.walk) + ' walkway');
    p.dimH(Y(post + rim - joist) + 22 + joist * S, 1.5, fw - 1.5, fr(g.joistL) + ' joist');
    p.text(X(-skin) - 4, fy + 20, 'room side', { size: 12, fill: COL.grey, anchor: 'end' });
    p.text(X(fw + skin) + 4, fy + 20, 'pit side', { size: 12, fill: COL.grey });
    return p.svg(X(fw + skin) + 330, fy + 40, 'PLATFORM CROSS-SECTION', 'Looking along the walkway. Drawn to scale.');
  }

  /* ================= 2. platform plan (top view, deck off) ================= */
  function runLength(plan) {
    var c = ctxOf(plan), rim = cut(plan, 'c-rim');
    if (rim && isNum(rim.lengthIn)) return { L: rim.lengthIn, why: 'rim length' };
    if (c.family === 'twin') return { L: c.pitWIn || 48, why: 'one of the two platforms, pit width' };
    return { L: c.pitLIn || 96, why: c.family === 'l' ? 'one leg of the L, pit length' : 'pit length' };
  }
  function joistCountSpec(plan, L) {
    // c-joist count per straight run: floor(L / 16) + 1 (same rule as the cut list)
    return Math.floor(L / 16 + 1e-9) + 1;
  }
  function postsPerRim(L) { return Math.floor(L / 30 + 1e-9) + 1; }   // c-post rule, per rim
  function platformPlan(plan) {
    var g = geo(plan), c = ctxOf(plan), run = runLength(plan), L = run.L, fw = g.fw, sk = g.skin;
    var S = Math.min(8, 640 / (L + 10));
    var p = new Pic(S, 110, 120 + (fw + 10) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    // joist layout: 16" o.c. from the wall end; flush end joists
    var js = [0.75], k;
    for (k = 1; 16 * k < L - 0.75 - 1e-6; k++) js.push(Math.min(16 * k, L - 0.75));
    var addEnd = js[js.length - 1] < L - 0.75 - 1e-6;
    if (addEnd) js.push(L - 0.75);
    var nSpec = joistCountSpec(plan, L);
    // posts: c-post count per rim; the wall end sits on the ledger, so spread them from the wall
    var np = postsPerRim(L), ps = [];
    for (k = 1; k <= np; k++) ps.push(Math.min(L * k / np, L - 1.75));
    // wall
    p.rect(-5, -10, 5, fw + 20, COL.conc, { stroke: COL.concS, sw: 1 });
    p.hatchPx(X(-5), Y(fw + 10), 5 * S, (fw + 20) * S, 7);
    p.seg(0, -10, 0, fw + 10, { sw: 1.5 });
    // ledger (hidden under the rim ends), long enough to catch two studs
    p.rect(0, -6, 1.5, fw + 12, 'none', { stroke: COL.hid, sw: 1.2, dash: '5 3' });
    // skins
    p.rect(0, -sk, L, sk, COL.ply, { sw: 1 }); p.rect(0, fw, L, sk, COL.ply, { sw: 1 });
    // rims
    p.rect(0, 0, L, 1.5, COL.wood); p.rect(0, fw - 1.5, L, 1.5, COL.wood);
    // joists + hangers
    js.forEach(function (x) {
      p.rect(x - 0.75, 1.5, 1.5, fw - 3, COL.wood);
      [1.5, fw - 1.5 - 0.45].forEach(function (y) { p.rect(x - 1.05, y, 2.1, 0.45, COL.steel, { stroke: COL.steelS, sw: 0.8 }); });
    });
    // posts, hidden under the rims
    ps.forEach(function (x) { [0, fw - 1.5].forEach(function (y) { p.rect(x - 1.75, y, 3.5, 1.5, 'none', { stroke: COL.ink, sw: 1, dash: '3 2' }); }); });
    // dimensions
    var yTop = Y(fw + sk);
    var postLbl = L / np;
    p.dimH(yTop - 16, 0, L, fr(L) + ' platform (' + run.why + ')');
    var chainY = Y(-sk) + 18;
    var prev = 0;
    js.slice(1).forEach(function (x, i) {
      var sp = x - prev, lbl = fr(sp);
      p.dimH(chainY, prev, x, (sp * S > 34 ? lbl : ''), { below: true });
      prev = x;
    });
    p.text(X(0) + 8, chainY + 44, 'Joist centers measured from the wall end.', { size: 12, fill: COL.grey, weight: 500 });
    p.text(X(0) + 8, chainY + 62, 'Dashed at the wall: 2x6 ledger under the rim ends, long enough to catch 2 studs.', { size: 12, fill: COL.grey, weight: 500 });
    p.dimV(X(L) + 22, -sk, fw + sk, fr(g.walk));
    // labels
    var lx = X(L) + 80, nJ = js.length;
    p.lab(lx, Y(fw - 0.75) - 6, X(L), Y(fw - 0.75), '2x6 rim, both sides');
    p.lab(lx, Y(fw / 2) - 8, X(js[js.length - 1]) + 0.75 * S, Y(fw / 2), nJ + ' joists, 2x4, ' + fr(g.joistL) + ' long',
      { sub: js.length > nSpec ? '16" o.c. from the wall end, plus one flush at the far end' : '16" o.c. from the wall end, last one flush at the end' });
    p.lab(lx, Y(fw / 2) + 34, X(js[js.length - 1]) + 1.05 * S, Y(1.7), 'LUS24 hanger at each joist end');
    p.lab(lx, Y(0.75) + 30, X(ps[ps.length - 1]) + 1.75 * S, Y(0.75), np + ' posts under each rim (dashed)', { sub: 'about ' + fr(Math.round(postLbl)) + ' apart, last one at the end' });
    p.text(X(-5) - 8, Y(fw / 2) + 4, 'wall', { size: 12, fill: COL.grey, anchor: 'end' });
    var sub = c.family === 'l' ? 'One leg of the L, deck off. Lay out the other leg the same way. Drawn to scale.'
      : c.family === 'twin' ? 'One of the two platforms, deck off. Drawn to scale.' : 'Looking down with the deck off. Drawn to scale.';
    p._nSpec = nSpec;
    return p.svg(lx + 290, chainY + 84, 'PLATFORM FRAMING PLAN', sub);
  }

  /* ================= 3. wall ledger (stud wall) ================= */
  function wallLedger(plan) {
    var g = geo(plan), S = 11, p = new Pic(S, 250, 470), X = p.X.bind(p), Y = p.Y.bind(p);
    var top = g.post, bot = g.post - 5.5;                   // rims rest on the ledger: top = post height
    var studs = [0, 16, 32, 48];
    var w0 = 18, w1 = w0 + g.walk;                          // walkway on the wall
    var rimL = [w0 + g.skin, w0 + g.skin + 1.5], rimR = [w1 - g.skin - 1.5, w1 - g.skin];
    var l0 = 16 - 0.75 - 0.75, l1 = w1;                    // ledger runs past the platform to catch the stud at 16"
    floorLine(p, -6, 54);
    studs.forEach(function (x) {
      p.seg(x - 0.75, 0, x - 0.75, 31, { stroke: COL.hid, sw: 1, dash: '6 4' });
      p.seg(x + 0.75, 0, x + 0.75, 31, { stroke: COL.hid, sw: 1, dash: '6 4' });
    });
    // ledger with the exposed end rounded
    var r = 1, x0 = X(l0), x1 = X(l1), yt = Y(top), yb = Y(bot), rp = r * S;
    p.pathPx('M' + r1(x0 + rp) + ' ' + r1(yt) + ' H' + r1(x1) + ' V' + r1(yb) + ' H' + r1(x0 + rp) + ' Q' + r1(x0) + ' ' + r1(yb) + ' ' + r1(x0) + ' ' + r1(yb - rp) +
      ' V' + r1(yt + rp) + ' Q' + r1(x0) + ' ' + r1(yt) + ' ' + r1(x0 + rp) + ' ' + r1(yt), COL.wood);
    // rims resting on top (ghost, end-on)
    [rimL, rimR].forEach(function (rr) { p.rect(rr[0], top, rr[1] - rr[0], g.rim, COL.end, { op: 0.55, dash: '4 3', sw: 1.2 }); });
    // screws: two per stud, one high one low
    var caught = studs.filter(function (x) { return x - 0.75 >= l0 && x + 0.75 <= l1; });
    caught.forEach(function (x) { [top - 1.5, bot + 1.5].forEach(function (y) { p.dot(x, y, 3.2, COL.ink); }); });
    // dims
    p.dimV(X(-6) - 14, 0, top, fr(top), { left: true, ext: X(l0) - 4 });
    p.dimV(X(-6) - 70, bot, top, fr(5.5), { left: true, ext: X(l0) - 4 });
    p.dimH(Y(0) + 26, 0, 16, '16" o.c.', { below: true }); p.dimH(Y(0) + 26, 16, 32, '16" o.c.', { below: true }); p.dimH(Y(0) + 26, 32, 48, '16" o.c.', { below: true });
    p.dimH(Y(top + g.rim) - 22, w0, w1, fr(g.walk) + ' walkway');
    var lx = X(54) + 30;
    p.lab(lx, Y(29), X(48.75), Y(29), 'Studs behind the drywall, 16" o.c.');
    p.lab(lx, Y(top + 2.75), X(rimR[1]), Y(top + 2.75), 'Rim ends rest on the ledger');
    p.lab(lx, Y(top - 1.5), X(32) + 4, Y(top - 1.5), 'GRK RSS 1/4" x 5", 2 per stud', { sub: 'one high, one low' });
    p.lab(lx, Y(bot + 1.5) + 22, X(l1), Y(bot + 2), '2x6 ledger: size it to reach at least 2 studs', { sub: 'may run past the platform; round the exposed end' });
    return p.svg(lx + 330, Y(0) + 60, 'WALL LEDGER ON A STUD WALL', 'Looking at the wall. Studs dashed. Top of ledger = top of posts. Drawn to scale.');
  }

  /* ================= 4. monkey bars, ceiling plan ================= */
  function barGeo(plan) {
    var c = ctxOf(plan), run = c.barRunIn || c.pitLIn || 96, pw = c.pitWIn || 48;
    var n = Math.floor(run / 11 + 1e-9) + 1;                // 9 for 96", 11 for 120" (bars note)
    var a = (run - (n - 1) * 11) / 2;                       // first rung, centered run
    var bl = mat('bars'), m = String(bl.name || '').match(/(\d+(?:\.\d+)?)"\)/);
    var bar = m ? parseFloat(m[1]) : 16.5;                  // Purife 16.5" bars: ledger c-c
    var ledL = cutLen(plan, 'c-bar-ledger', run + 32);
    var over = (ledL - run) / 2;                            // ledger past each end of the bar run
    return { run: run, pw: pw, n: n, a: a, bar: bar, ledL: ledL, over: over, yc: pw / 2 };
  }
  function drawBars(p, b) {
    for (var k = 0; k < b.n; k++) {
      var x = b.a + 11 * k;
      p.rect(x - 0.5, b.yc - b.bar / 2, 1, b.bar, COL.steel, { stroke: COL.steelS, sw: 1 });
      [b.yc - b.bar / 2, b.yc + b.bar / 2].forEach(function (y) { p.rect(x - 1, y - 2, 2, 4, '#c3c9c6', { stroke: COL.steelS, sw: 1 }); });
    }
  }
  // first rung, rung spacing, rung run (below the drawing)
  function bottomDims(p, b, yB) {
    p.dimH(yB + 16, 0, b.a, '');
    p.text(p.X(0) - 8, yB + 21, fr(b.a) + ' to the first rung (10" max)', { size: 13, fill: COL.dim, weight: 700, anchor: 'end' });
    p.dimH(yB + 56, b.a, b.a + 11, '11"', { below: true });
    p.dimH(yB + 96, b.a, b.a + (b.n - 1) * 11, b.n + ' rungs, ' + (b.n - 1) + ' x 11" = ' + fr((b.n - 1) * 11), { below: true });
  }
  function monkeyPerp(plan, title) {
    var b = barGeo(plan), S = Math.min(5, 560 / (b.run + 2 * b.over + 24)), x0 = -b.over;
    var p = new Pic(S, 240 + 24 * S, 205 + (b.pw + 10) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var yl = [b.yc - b.bar / 2, b.yc + b.bar / 2];
    // joists 16" o.c. from the ledger's start; the far end is trimmed back to land on a joist
    var ledCut = b.ledL, ledL = Math.floor(ledCut / 16 + 1e-9) * 16, trim = ledCut - ledL;
    // platform and pit on the floor below
    p.rect(-24, 0, 24, b.pw, COL.ply, { stroke: COL.hid, sw: 1, dash: '4 3', op: 0.7 });
    p.rect(0, 0, b.run, b.pw, 'none', { stroke: COL.hid, sw: 1.2, dash: '8 4' });
    // joists across, 16" o.c. from the ledger end
    var js = [];
    for (var x = x0; x <= x0 + ledL + 1e-6; x += 16) js.push(x);
    js.forEach(function (x) { p.rect(x - 0.75, -8, 1.5, b.pw + 16, 'none', { stroke: COL.hid, sw: 1, dash: '6 4' }); });
    // ledgers flat (trimmed piece dashed)
    yl.forEach(function (y) {
      p.rect(x0, y - 2.75, ledL, 5.5, COL.wood);
      if (trim > 0.01) p.rect(x0 + ledL, y - 2.75, trim, 5.5, 'none', { stroke: COL.ink, sw: 1, dash: '3 2' });
    });
    // screws: 2 per joist crossing, ~2 1/2" apart
    js.forEach(function (x) { yl.forEach(function (y) { [y - 1.25, y + 1.25].forEach(function (yy) { p.dot(x, yy, 2.2); }); }); });
    drawBars(p, b);
    // dims, top
    var yT = Y(b.pw + 8);
    if (trim > 0.01) {
      p.dimH(yT - 78, x0, x0 + ledCut, fr(ledCut) + ' ledger board = bar run + ' + fr(ledCut - b.run));
      p.dimH(yT - 44, x0, x0 + ledL, fr(ledL) + ' after trimming the far end back onto a joist');
    } else p.dimH(yT - 44, x0, x0 + ledL, fr(ledL) + ' ledger = bar run + ' + fr(ledL - b.run) + ', ends on joists');
    p.dimH(yT - 10, 0, b.run, fr(b.run) + ' bar run = pit length');
    // dims, bottom
    var yB = Y(-8);
    bottomDims(p, b, yB);
    p.dimH(yB + 56, js[js.length - 3], js[js.length - 2], '16" o.c.', { below: true });
    p.dimV(X(-24) - 18, yl[0], yl[1], fr(b.bar) + ' c-c', { left: true, ext: X(x0) - 4 });
    // labels
    var xr = X(x0 + ledCut), lx = xr + 60, l0 = Y(yl[1] + 2.75) - 30;
    p.lab(lx, l0, xr, Y(yl[1] + 1.5), '2x6 ledger, laid flat (2)', { sub: trim > 0.01 ? 'dashed end: trim back to the joist' : '' });
    p.lab(lx, l0 + 56, X(js[js.length - 1]) + 4, Y(yl[1] - 1.25), 'GRK RSS 1/4" x 5", 2 per joist', { sub: 'about 2 1/2" apart, every joist crossed' });
    p.lab(lx, l0 + 112, X(b.a + 11 * (b.n - 1)) + 4, Y(b.yc), 'Purife bar, ' + fr(b.bar), { sub: 'end plates centered on the ledgers' });
    p.lab(lx, l0 + 168, X(js[js.length - 1]) + 0.75 * S, Y(-4), 'Ceiling joists, 16" o.c. (dashed)', { sub: 'they cross under every ledger' });
    p.text(X(-12), Y(b.pw) - 6, 'platform', { size: 12, fill: COL.grey, anchor: 'middle' });
    p.text(X(b.run) - 4, Y(0) + 14, 'foam pit below', { size: 12, fill: COL.grey, anchor: 'end' });
    return p.svg(lx + 290, yB + 140, title || 'MONKEY BARS: CEILING PLAN', 'Joists run across the bar run. Looking up at the ceiling. Drawn to scale.');
  }
  function monkeyParallel(plan, title) {
    var b = barGeo(plan), S = Math.min(5, 560 / (b.run + 2 * b.over + 24)), x0 = -b.over;
    var jy = [b.yc - 24, b.yc - 8, b.yc + 8, b.yc + 24];   // joists 16" o.c., along the bars
    var cy0 = jy[0] - 4, cy1 = jy[3] + 4;                   // cross-ledger reaches every joist shown
    var p = new Pic(S, 240 + 24 * S, 175 + (cy1 + 4) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var yl = [b.yc - b.bar / 2, b.yc + b.bar / 2];
    var nx = cutQty(plan, 'c-cross', null) || (mat('cross-ledgers').qty && mat('cross-ledgers').qty.fixed) || 3;
    var cx = [];
    for (var i = 0; i < nx; i++) cx.push(x0 + 2.75 + i * (b.ledL - 5.5) / (nx - 1));
    p.rect(-24, 0, 24, b.pw, COL.ply, { stroke: COL.hid, sw: 1, dash: '4 3', op: 0.7 });
    p.rect(0, 0, b.run, b.pw, 'none', { stroke: COL.hid, sw: 1.2, dash: '8 4' });
    jy.forEach(function (y) { p.rect(x0 - 14, y - 0.75, b.ledL + 28, 1.5, 'none', { stroke: COL.hid, sw: 1, dash: '6 4' }); });
    cx.forEach(function (x) {
      p.rect(x - 2.75, cy0, 5.5, cy1 - cy0, COL.end);
      jy.forEach(function (y) { [x - 1.25, x + 1.25].forEach(function (xx) { p.dot(xx, y, 2.2); }); });
    });
    yl.forEach(function (y) { p.rect(x0, y - 2.75, b.ledL, 5.5, COL.wood); });
    drawBars(p, b);
    var yT = Y(cy1);
    p.dimH(yT - 44, x0, x0 + b.ledL, fr(b.ledL) + ' bar ledger = bar run + ' + fr(b.ledL - b.run));
    p.dimH(yT - 10, 0, b.run, fr(b.run) + ' bar run = pit length');
    var yB = Y(cy0);
    bottomDims(p, b, yB);
    p.dimV(X(x0 - 14) - 96, jy[0], jy[1], '16" o.c.', { left: true, ext: X(x0 - 14) - 4 });
    p.dimV(X(-24) - 18, yl[0], yl[1], fr(b.bar) + ' c-c', { left: true, ext: X(x0) - 4 });
    var lx = X(x0 + b.ledL + 14) + 50, xr = X(x0 + b.ledL), l0 = Y(cy1) - 4;
    p.lab(lx, l0, X(cx[nx - 1]) + 2.75 * S, Y(cy1 - 2), nx + ' cross-ledgers, 2x6 flat, first', { sub: '2 GRK RSS screws into every joist' });
    p.lab(lx, l0 + 56, xr, Y(yl[1]), '2x6 bar ledgers on top (2)');
    p.lab(lx, l0 + 112, X(b.a + 11 * (b.n - 1)) + 4, Y(b.yc), 'Purife bar, ' + fr(b.bar), { sub: 'end plates centered on the ledgers' });
    p.lab(lx, l0 + 168, X(x0 + b.ledL + 14), Y(jy[0]), 'Ceiling joists, 16" o.c. (dashed)', { sub: 'running the same way as the bars' });
    p.text(X(-12), Y(b.pw) - 6, 'platform', { size: 12, fill: COL.grey, anchor: 'middle' });
    return p.svg(lx + 290, yB + 140, title || 'MONKEY BARS: CEILING PLAN, JOISTS ALONG THE BARS', 'Cross-ledgers go up first, bar ledgers on top (about 1 1/2" of headroom). Looking up. Drawn to scale.');
  }

  /* ================= 5. climbing panel ================= */
  function climbingPanel(plan) {
    var S = 5, W = 48, H = 96, p = new Pic(S, 150, 120 + H * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var sheets = cutQty(plan, 'c-climb', null);
    // t-nut grid: rows 8" apart, holes 8" apart in a row, every other row shifted 4"
    var rows = [], ny = Math.floor((H - 12) / 8 + 1e-9) + 1, m = (H - (ny - 1) * 8) / 2;
    for (var j = 0; j < ny; j++) rows.push(m + 8 * j);
    var holes = [];
    rows.forEach(function (y, j) { for (var x = (j % 2 ? 10 : 6); x <= W - 6 + 1e-6; x += 8) holes.push([x, y]); });
    p.rect(0, 0, W, H, COL.ply);
    var studs = [0, 16, 32, 48];
    studs.forEach(function (x) {
      var a = Math.max(0, x - 0.75), b2 = Math.min(W, x + 0.75);
      p.rect(a, 0, b2 - a, H, 'none', { stroke: COL.hid, sw: 1, dash: '6 4' });
    });
    holes.forEach(function (h) { p.dot(h[0], h[1], 0.5 * S, '#fff', { stroke: COL.ink, sw: 1.2 }); });
    // screws: 6" o.c. on the sheet edges, 12" o.c. on the field studs
    studs.forEach(function (x) {
      var edge = x === 0 || x === W, xs = x === 0 ? 0.375 : x === W ? W - 0.375 : x, ys = [0.75];
      for (var y = edge ? 6 : 12; y < H - 1; y += edge ? 6 : 12) ys.push(y);
      ys.push(H - 0.75);
      ys.forEach(function (y) {
        var cx = X(xs), cy = Y(y);
        p.lineP(cx - 2.6, cy - 2.6, cx + 2.6, cy + 2.6, { sw: 1.4 }); p.lineP(cx - 2.6, cy + 2.6, cx + 2.6, cy - 2.6, { sw: 1.4 });
      });
    });
    // dims
    p.dimH(Y(H) - 16, 0, W, fr(W));
    p.dimV(X(0) - 70, 0, H, fr(H), { left: true });
    p.dimV(X(0) - 18, 0, rows[0], fr(rows[0]), { left: true });
    p.dimV(X(0) - 18, rows[0], rows[1], '8"', { left: true });
    p.dimV(X(0) - 18, rows[rows.length - 1], H, fr(H - rows[rows.length - 1]), { left: true });
    p.dimH(Y(0) + 18, 0, 6, '6"', { below: true });
    p.dimH(Y(0) + 18, 6, 14, '8"', { below: true });
    p.dimH(Y(0) + 18, 42, 48, '6"', { below: true });
    p.dimH(Y(0) + 58, 0, 16, '16" o.c.', { below: true }); p.dimH(Y(0) + 58, 16, 32, '16" o.c.', { below: true }); p.dimH(Y(0) + 58, 32, 48, '16" o.c.', { below: true });
    var lx = X(W) + 70;
    p.lab(lx, Y(rows[rows.length - 1]), X(42) + 4, Y(rows[rows.length - 1]), 'T-nut holes, 7/16": ' + holes.length + ' per sheet', { sub: '8" apart, rows 8" apart, every other row shifted 4"' });
    p.lab(lx, Y(rows[rows.length - 1]) + 56, X(42), Y(rows[rows.length - 2]), 'Outer holes 6" from the side edges');
    p.lab(lx, Y(H / 2) + 4, X(W) + 3, Y(H / 2 + 6), '#10 x 3" screws into the studs (x)', { sub: '6" o.c. on sheet edges, 12" o.c. in the field' });
    p.lab(lx, Y(H / 2) + 60, X(32) + 4, Y(H / 2 - 12), 'Studs behind, 16" o.c. (dashed)', { sub: 'sheet edges land on studs' });
    p.lab(lx, Y(H / 2) + 116, X(30) + 3, Y(rows[5]), 'T-nuts sit 2" off each stud line:', { sub: 'keep every screw clear of them' });
    var sub = 'One 4\' x 8\' sheet, 3/4" plywood, climbing face. ' + (sheets ? 'Your plan uses ' + sheets + '. ' : '') + 'Drawn to scale.';
    return p.svg(lx + 330, Y(0) + 90, 'CLIMBING PANEL: T-NUT GRID AND SCREWS', sub);
  }

  /* ================= 6. ladder ================= */
  function ladder(plan) {
    var g = geo(plan), S = 10, P = 40, rise = g.finish, ang = 60 * Math.PI / 180, w = 5.5;
    var side = cutLen(plan, 'c-ladder-side', 32.375), treadL = cutLen(plan, 'c-ladder-tread', 21);
    var p = new Pic(S, 120, 110 + (rise + 4) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var t = Math.tan(ang), plumbH = w / Math.cos(ang);       // 11" tall plumb face
    var A = [P - rise / t, 0], B = [P, rise], Cc = [P, rise - plumbH], D = [P - (rise - plumbH) / t, 0];
    floorLine(p, A[0] - 14, P + 18);
    platformEdge(p, g, P, 18);
    p.poly([A, B, Cc, D], COL.wood);
    // treads, 2x6 flat, tops every 7" (cut note), centered on the side where they fit
    var tops = [], step = rise / 4;
    for (var k = 1; k <= 3; k++) tops.push(step * k);
    tops.forEach(function (ty) {
      var ym = ty - 0.75, xu = A[0] + ym / t, xl = Math.min(D[0] + ym / t, P), cxm = (xu + xl) / 2;
      var x0 = Math.min(cxm - 2.75, P - 5.5);
      p.rect(x0, ty - 1.5, 5.5, 1.5, COL.end);
    });
    // dims
    var dx = X(A[0]) - 40;
    [0].concat(tops).forEach(function (y0, i) { var y1 = i < 3 ? tops[i] : rise; p.dimV(dx, y0, y1, fr(y1 - y0), { left: true }); });
    p.dimV(dx - 62, 0, rise, fr(rise), { left: true });
    p.dimA(A, B, 34, fr(side) + ' side (long point)');
    p.arc(A[0], 0, 46, 0, 60, '60°');
    tops.forEach(function (ty, i) { p.lineP(dx + 6, Y(ty), X(A[0] + ty / t) - 4, Y(ty), { stroke: COL.dim, sw: 0.6, dash: '2 3' }); });
    p.lineP(dx + 6, Y(rise), X(P), Y(rise), { stroke: COL.dim, sw: 0.6, dash: '2 3' });
    var lx = X(P + 18) + 60, y2 = tops[1] - 0.75, ySide = 8.5, xSide = D[0] + ySide / t;
    p.lab(lx, Y(rise - 1), X(P + 18) + 2, Y(rise - 1), 'Platform pad: the 4th step', { sub: fr(rise) + ' to the top' });
    p.lab(lx, Y(19), X(P) - 2, Y(19), 'Plumb cut, flat against the rim', { sub: 'two 4" structural screws per side' });
    p.lab(lx, Y(y2), X(Math.min(D[0] + y2 / t, P)) - 2, Y(y2), '2x6 treads, tops at ' + tops.map(function (v) { return fr(v).replace('"', ''); }).join(', ') + '"', { sub: fr(treadL) + ' long between the 1 1/2" sides (24" outside)' });
    p.lab(lx, Y(ySide) + 2, X(xSide) - 2, Y(ySide), '2x6 sides, 60°');
    p.lab(lx, Y(2.5) + 6, X(D[0]) - 3, Y(0.4), 'Level cut on the floor', { sub: 'square a line, go 3 3/16" along the edge' });
    return p.svg(lx + 330, Y(0) + 60, 'LADDER: SIDE VIEW', 'Cut through the middle, so the treads show end-on. Drawn to scale.');
  }

  /* ================= 7. stairs ================= */
  function stairs(plan) {
    var g = geo(plan), S = 9, P = 42, nR = 4, rise = g.finish / nR, run = 10, tread = 1.5, tD = 11.25, sw = 9.25;
    var p = new Pic(S, 150, 120 + (g.finish + 3) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var slope = rise / run, cosA = Math.cos(Math.atan(slope)), off = sw / cosA;
    // notch profile: riser lines at P - run*k, run lines at rise*k - tread
    var pts = [], k;
    var xr = function (k) { return P - run * (nR - k); };   // riser k (1..4) x position
    var topEdge = function (x) { return (rise * nR - tread) - (P - x) * slope; };
    var botEdge = function (x) { return topEdge(x) - off; };
    var xBotFloor = P - (topEdge(P) - off) / slope;         // bottom edge meets the floor
    pts.push([xr(1), 0]);
    for (k = 1; k <= nR - 1; k++) { pts.push([xr(k), rise * k - tread]); pts.push([xr(k + 1), rise * k - tread]); }
    pts.push([P, botEdge(P)]);
    pts.push([xBotFloor, 0]);
    floorLine(p, xr(1) - 24, P + 18);
    // the 1 1/2" cut off the bottom, dashed
    var xOrig = P - (topEdge(P) - off + tread) / slope;
    p.poly([[xr(1), 0], [xr(1), -tread], [xOrig, -tread], [xBotFloor, 0]], 'none', { stroke: COL.dim, sw: 1, dash: '4 3' });
    platformEdge(p, g, P, 18);
    p.poly(pts, COL.wood);
    for (k = 1; k <= nR - 1; k++) p.rect(xr(k + 1) - tD, rise * k - tread, tD, tread, COL.end);
    // dims
    var dx = X(xr(1) - tD + run) - 70;
    for (k = 0; k < nR; k++) p.dimV(dx, rise * k, rise * (k + 1), fr(rise), { left: true, ext: X(k ? xr(k + 1) - tD : xr(1)) - 4 });
    p.dimV(dx - 60, 0, g.finish, fr(g.finish), { left: true });
    p.lineP(dx + 6, Y(g.finish), X(P) - 3, Y(g.finish), { stroke: COL.dim, sw: 0.6, dash: '2 3' });
    var yR = Y(g.finish) - 24;
    for (k = 1; k <= nR - 1; k++) p.dimH(yR, xr(k), xr(k + 1), run + '"');
    [1, 2, 3, 4].forEach(function (k) { p.lineP(X(xr(k)), Y(k < 4 ? rise * k - tread : g.finish) - 4, X(xr(k)), yR + 6, { stroke: COL.dim, sw: 0.6, dash: '2 3' }); });
    p.dimV(X(xr(1)) - 12, -tread, 0, fr(tread) + ' cut off the bottom', { left: true, ly: Y(-tread) + 6 });
    var lx = X(P + 18) + 60, yT3 = rise * 3 - 0.75, yTop = botEdge(P) + 0.8, yStr = 8.5;
    p.lab(lx, Y(g.finish - 1), X(P + 18) + 2, Y(g.finish - 1), 'Platform pad: the 4th step', { sub: fr(g.finish) + ' floor to pad' });
    p.lab(lx, Y(yT3), X(P) - 2 - 2 * S, Y(yT3), '2x12 treads, ' + fr(tD) + ' on a 10" run', { sub: 'front edge rounded' });
    p.lab(lx, Y(yTop) + 6, X(P) - 2, Y(yTop), 'Top: A34 angles and structural screws', { sub: 'stringer top lands at ' + fr(rise * (nR - 1) - tread) + ', below the rim' });
    p.lab(lx, Y(yStr) + 10, X(P - 8), Y(yStr), '2x10 stringers, one each outside edge', { sub: nR + ' risers, ' + (nR - 1) + ' runs, laid out with a framing square' });
    return p.svg(lx + 340, Y(-tread) + 50, 'STAIRS: STRINGER LAYOUT', 'Side view. 4 risers at ' + fr(rise) + ', 3 runs at 10". Drawn to scale.');
  }

  /* ================= 8. ramp ================= */
  function ramp(plan) {
    var g = geo(plan), S = 8, h = g.deckTop, a = 30 * Math.PI / 180, P = 60;
    var run = h / Math.tan(a), len = h / Math.sin(a);
    var p = new Pic(S, 110, 120 + (g.finish + 4) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var d = [Math.cos(a), Math.sin(a)], nDn = [Math.sin(a), -Math.cos(a)], nUp = [-Math.sin(a), Math.cos(a)];
    var T0 = [P - run, 0], T1 = [P, h];
    function along(s, o, base) { base = base || T0; return [base[0] + d[0] * s + nDn[0] * o, base[1] + d[1] * s + nDn[1] * o]; }
    var cutPlanes = [{ a: 0, b: -1, c: 0 }, { a: 1, b: 0, c: P }];
    var ply = clip([along(-6, 0), along(len + 6, 0), along(len + 6, 0.75), along(-6, 0.75)], cutPlanes);
    var str = clip([along(-12, 0.75), along(len + 12, 0.75), along(len + 12, 4.25), along(-12, 4.25)], cutPlanes);
    floorLine(p, T0[0] - 10, P + 18);
    platformEdge(p, g, P, 18);
    p.poly(str, COL.wood);
    p.poly(ply, COL.ply);
    var cl = cut(plan, 'c-ramp-cleat'), nCl = cl && isNum(cl.qty) ? (ctxOf(plan).family === 'twin' ? cl.qty / 2 : cl.qty) : 6;
    var cs = [];
    for (var k = 0; k < nCl; k++) cs.push(6 + 8 * k);
    cs.forEach(function (s) {
      var q0 = [T0[0] + d[0] * s, T0[1] + d[1] * s], q1 = [q0[0] + d[0] * 2.5, q0[1] + d[1] * 2.5];
      p.poly([q0, q1, [q1[0] + nUp[0] * 0.75, q1[1] + nUp[1] * 0.75], [q0[0] + nUp[0] * 0.75, q0[1] + nUp[1] * 0.75]], COL.end, { sw: 1.2 });
    });
    // dims
    p.dimH(Y(0) + 30, T0[0], P, 'about ' + fr(Math.round(run)) + ' out', { below: true, ext: Y(0) + 4 });
    p.dimV(X(T0[0]) - 40, 0, h, fr(h) + ' to the deck', { left: true, ext: X(P) - 2 });
    p.dimA(T0, T1, 40, 'about ' + fr(Math.round(len)) + ' long');
    p.arc(T0[0], 0, 64, 0, 30, '30°');
    var c0 = [T0[0] + nUp[0] * 0.75, T0[1] + nUp[1] * 0.75];
    p.dimA(c0, [c0[0] + d[0] * 6, c0[1] + d[1] * 6], 16, '6"');
    p.dimA([c0[0] + d[0] * 6, c0[1] + d[1] * 6], [c0[0] + d[0] * 14, c0[1] + d[1] * 14], 16, '8"');
    var lx = X(P + 18) + 60;
    p.lab(lx, Y(g.finish - 1), X(P + 18) + 2, Y(g.finish - 1), fr(g.pad) + ' pad on the deck', { sub: 'top of the plywood deck at ' + fr(h) });
    var ci = cs.length - 2, cq = [T0[0] + d[0] * (cs[ci] + 1.25) + nUp[0] * 0.75, T0[1] + d[1] * (cs[ci] + 1.25) + nUp[1] * 0.75];
    p.lab(lx, Y(cq[1]) + 4, X(cq[0]) + 4, Y(cq[1]), nCl + ' cleats, 1x3, ' + fr(cutLen(plan, 'c-ramp-cleat', 22.5)) + ' long', { sub: 'every 8" up the ramp, from 6" up' });
    var fy = 11.5, fx = T0[0] + fy / Math.tan(a) + 0.2;
    p.lab(lx, Y(fy) + 2, X(fx) + 2, Y(fy), '3/4" plywood face, 24" wide', { sub: 'corners rounded' });
    var sy = 4.5, sx2 = T0[0] + (sy + 3) / Math.tan(a);
    p.lab(lx, Y(sy) + 8, X(sx2), Y(sy), '2x4 stringers (2 per ramp)', { sub: ['plumb cut at the top, level cut on the floor', 'two 4" structural screws each into the rim'] });
    return p.svg(lx + 330, Y(0) + 70, 'CLIMBING RAMP: SIDE VIEW', '30° ramp to a ' + fr(h) + ' deck. Drawn to scale.');
  }

  /* ================= 9. railing panel ================= */
  function railing(plan) {
    var g = geo(plan), S = 7.5, post = cutLen(plan, 'c-rail-post', 58), bal = cutLen(plan, 'c-baluster', 26.5);
    var nB = 7, gap = 3.0625, Wd = nB * 1.5 + (nB + 1) * gap;   // example opening: 35"
    var p = new Pic(S, 250, 110 + (post + 2) * S), X = p.X.bind(p), Y = p.Y.bind(p);
    var botTop = g.finish, topBot = post - 3.5;
    var e = 8;
    floorLine(p, -e - 4, Wd + e + 4);
    // platform behind
    p.rect(-e, 0, Wd + 2 * e, g.rimTop, COL.ply, { sw: 1 });
    p.rect(-e, g.rimTop, Wd + 2 * e, g.deck, COL.ply, { sw: 1 });
    p.rect(-e, g.deckTop, Wd + 2 * e, g.pad, COL.pad, { stroke: COL.padS, sw: 1 });
    p.add('<rect x="' + r1(X(-e) - 2) + '" y="' + r1(Y(g.finish) - 2) + '" width="' + r1(2 * S + 2) + '" height="' + r1(g.finish * S + 1) + '" fill="' + COL.bg + '"/>');
    p.add('<rect x="' + r1(X(Wd + e - 2)) + '" y="' + r1(Y(g.finish) - 2) + '" width="' + r1(2 * S + 2) + '" height="' + r1(g.finish * S + 1) + '" fill="' + COL.bg + '"/>');
    p.breakV(X(-e + 2), Y(g.finish) - 4, Y(0) - 1); p.breakV(X(Wd + e - 2), Y(g.finish) - 4, Y(0) - 1);
    // posts
    p.rect(-3.5, 0, 3.5, post, COL.wood); p.rect(Wd, 0, 3.5, post, COL.wood);
    // rails
    p.rect(0, botTop - 3.5, Wd, 3.5, COL.wood);
    p.rect(0, topBot, Wd, 3.5, COL.wood);
    for (var i = 0; i < nB; i++) p.rect(gap + i * (1.5 + gap), botTop, 1.5, topBot - botTop, COL.wood, { sw: 1.2 });
    // dims
    p.dimV(X(-e) - 76, 0, post, fr(post), { left: true, ext: X(-3.5) - 4 });
    p.dimV(X(-e) - 22, 0, g.finish, fr(g.finish), { left: true, ext: X(-e) - 4 });
    p.dimV(X(-e) - 22, g.finish, post, fr(post - g.finish), { left: true });
    p.dimV(X(Wd + 3.5) + 20, botTop, topBot, fr(bal) + ' balusters', { ext: X(Wd) + 2 });
    var gx = gap + 3 * (1.5 + gap);
    p.dimH(Y(36), gx - gap, gx, '', {});
    p.text(X(gx - gap / 2), Y(36) - 9, fr(gap), { fill: COL.dim, weight: 700, anchor: 'middle', halo: true });
    p.dimH(Y(post) - 18, 0, Wd, fr(Wd) + ' opening (example)');
    var lx = X(Wd + 3.5) + 160;
    p.lab(lx, Y(post - 1.75), X(Wd + 3.5) + 2, Y(post - 1.75), '2x4 top rail, top at ' + fr(post));
    p.lab(lx, Y(46), X(gx + 1.5) + 2, Y(46), '1x2 balusters, gaps 3" to 3 3/16"', { sub: nB + ' balusters with ' + fr(gap) + ' gaps here' });
    p.lab(lx, Y(botTop - 1.75) + 6, X(Wd + 3.5) + 2, Y(botTop - 1.75), '2x4 bottom rail on the outside of the rim', { sub: 'top level with the deck pad, ' + fr(g.finish) });
    p.lab(lx, Y(12), X(Wd + 3.5) + 2, Y(12), '2x4 posts to the floor', { sub: 'screwed into a platform post or wall stud' });
    return p.svg(lx + 330, Y(0) + 40, 'RAILING PANEL: ELEVATION', 'Seen from the open floor. Build each panel to your measured opening. Drawn to scale.');
  }

  /* ================= 10. clubhouse walls ================= */
  // Frame one wall in elevation at vertical offset y0 (inches, drawing coords). openings: [{c, w, sill, top, door}]
  function frameWall(p, L, H, ops) {
    var pl = 1.5, sw = 1.5, k;
    var studX = [0.75];
    for (k = 1; 16 * k < L - 0.75; k++) studX.push(16 * k);
    studX.push(L - 0.75);
    var kings = [];
    ops.forEach(function (o) { kings.push(o.c - o.w / 2 - sw / 2, o.c + o.w / 2 + sw / 2); });
    var inOp = function (x) { return ops.some(function (o) { return x > o.c - o.w / 2 && x < o.c + o.w / 2; }); };
    var tooClose = function (x) { return kings.some(function (kx) { return Math.abs(kx - x) < sw + 3 - 1e-6; }); };
    // skin behind, openings cut through it
    p.rect(0, 0, L, H, COL.ply, { sw: 1 });
    ops.forEach(function (o) { p.rect(o.c - o.w / 2, o.sill, o.w, o.top - o.sill, COL.bg, { sw: 1 }); });
    // plates (bottom plate cut out at doors)
    var cuts = ops.filter(function (o) { return o.door; }).map(function (o) { return [o.c - o.w / 2, o.c + o.w / 2]; }).sort(function (a, b) { return a[0] - b[0]; });
    var x = 0;
    cuts.forEach(function (c2) { p.rect(x, 0, c2[0] - x, pl, COL.wood); x = c2[1]; });
    p.rect(x, 0, L - x, pl, COL.wood);
    p.rect(0, H - pl, L, pl, COL.wood);
    // studs / cripples
    studX.forEach(function (sx) {
      if (inOp(sx)) {
        if (tooClose(sx)) return;
        var o = ops.filter(function (o2) { return sx > o2.c - o2.w / 2 && sx < o2.c + o2.w / 2; })[0];
        p.rect(sx - 0.75, o.top + pl, sw, H - pl - o.top - pl, COL.wood);
        if (!o.door) p.rect(sx - 0.75, pl, sw, o.sill - pl - pl, COL.wood);
      } else if (!tooClose(sx)) p.rect(sx - 0.75, pl, sw, H - 2 * pl, COL.wood);
    });
    ops.forEach(function (o) {
      var l = o.c - o.w / 2, r = o.c + o.w / 2;
      p.rect(l - sw, pl, sw, H - 2 * pl, COL.wood); p.rect(r, pl, sw, H - 2 * pl, COL.wood);   // kings
      p.rect(l, o.top, o.w, pl, COL.end);                                                     // flat header
      if (!o.door) p.rect(l, o.sill - pl, o.w, pl, COL.end);                                  // flat sill
    });
    p.rect(0, H, L, 0.75, COL.wood);                                                            // 1x4 cap
    return studX;
  }
  function clubhouseWall(plan) {
    var c = ctxOf(plan), H = (comp('clubhouse').wallHeightIn || {}).value || 54;
    var Lf = (c.clubLFt || 6) * 12, Ls = (c.clubWFt || 4) * 12;
    var S = Math.min(7, 600 / Lf), hdr = 42;    // opening tops: not in the spec, drawn at 42"
    var gapY = 150 / S;                          // space between the two elevations (px / S)
    var p = new Pic(S, 120, 160 + (2 * H + 0.75 + gapY) * S), X = p.X.bind(p);
    // front wall: door centered on the first layout stud, a window on a later one if it fits
    var ops = [{ c: 16, w: 18, sill: 0, top: hdr, door: true }];
    for (var wc = 32; wc <= Lf - 12 + 1e-6; wc += 16) {
      if (wc - 7.5 >= 16 + 9 + 1.5 + 3) { ops.push({ c: wc, w: 12, sill: hdr - 20, top: hdr }); break; }
    }
    // second (platform-side) wall drawn first, at the bottom
    var opSide = [{ c: Ls / 2, w: 30, sill: 0, top: hdr, door: true }];
    frameWall(p, Ls, H, opSide);
    // front wall above it
    var y0 = H + gapY;
    var p2 = new Pic(S, 120, p.Y(y0));
    frameWall(p2, Lf, H, ops);
    p.e = p.e.concat(p2.e); p2.e = [];
    var Yf = function (y) { return p2.Y(y); }, Ys = function (y) { return p.Y(y); };
    // front dims
    p.dimH(Yf(H + 0.75) - 52, 0, Lf, fr(Lf) + ' wall (' + c.clubLFt + ' ft clubhouse length)');
    p2.dimV(X(0) - 18, 0, H, fr(H), { left: true });
    var dr = ops[0];
    p2.dimH(Yf(0) + 22, dr.c - dr.w / 2, dr.c + dr.w / 2, fr(dr.w) + ' door', { below: true });
    if (ops[1]) {
      var wn = ops[1];
      p2.dimH(Yf(0) + 22, wn.c - wn.w / 2, wn.c + wn.w / 2, fr(wn.w), { below: true });
      p2.dimV(X(wn.c + wn.w / 2 + 1.5) + 14, wn.sill, wn.top, fr(wn.top - wn.sill));
    }
    p2.dimH(Yf(H + 0.75) - 18, 0, 16, '16" o.c.', { ext: Yf(H) });
    p2.dimH(Yf(H + 0.75) - 18, 16, 32, '16" o.c.', { ext: Yf(H) });
    p.e = p.e.concat(p2.e); p2.e = [];
    // side dims
    p.dimH(Ys(H + 0.75) - 18, 0, Ls, fr(Ls) + ' platform-side wall (' + c.clubWFt + ' ft, matches the pit)');
    p.dimV(X(0) - 18, 0, H, fr(H), { left: true });
    p.dimH(Ys(0) + 22, opSide[0].c - 15, opSide[0].c + 15, '30" opening to the platform', { below: true });
    var lx = X(Math.max(Lf, Ls)) + 60, xr = X(Lf);
    p.lab(lx, Yf(H + 0.375) - 4, xr + 2, Yf(H + 0.375), '1x4 cap over plate and skin, edges rounded');
    p.lab(lx, Yf(H - 0.75) + 22, xr - 4, Yf(H - 0.75), '2x3 top plate');
    var ls = ops[1] || ops[0];
    p.lab(lx, Yf(H / 2) + 6, X(ls.c + ls.w / 2 + 0.75), Yf(H / 2 + 4), '2x3 king stud each side of an opening');
    p.lab(lx, Yf(hdr + 0.75) - 14, X(ls.c + ls.w / 2) - 2, Yf(hdr + 0.75), 'Flat 2x3 header, cripples above');
    p.lab(lx, Yf(H / 2) + 52, X(Lf - 0.75) + 0, Yf(H / 2 - 8), '2x3 studs, 16" o.c.', { sub: '1/2" plywood skin on the outside' });
    p.lab(lx, Yf(0.75) + 4, xr + 2, Yf(0.75), '2x3 bottom plate, cut out at the door');
    p.text(X(0), Yf(0) + 60, 'FRONT WALL', { size: 12, weight: 800 });
    p.text(X(0), Ys(0) + 60, 'PLATFORM-SIDE WALL', { size: 12, weight: 800 });
    p.text(X(0), Ys(0) + 78, 'Opening and door heights are your call (shown topping out at ' + fr(hdr) + ').', { size: 12, fill: COL.grey, weight: 500 });
    return p.svg(lx + 330, Ys(0) + 96, 'CLUBHOUSE WALLS: FRAMING', 'Inside face. ' + fr(H) + ' walls in 2x3, studs 16" o.c. from the left end. Drawn to scale.');
  }

  /* ================= 11. block wall: new stud wall in front ================= */
  function blockWall(plan) {
    var c = ctxOf(plan), Hc = c.ceilingIn || 96, S = 11, lo = 20, hi = Hc - 16, gapIn = 3;
    var p = new Pic(S, 200, 0);
    // y map with a break: [ -5, lo ] and [ hi, Hc + 9 ]
    var baseY = 90 + ((Hc + 9) - hi + gapIn + lo) * S;
    p.Y = function (y) { return y <= lo + 0.01 ? baseY - y * S : baseY - (lo + gapIn + (y - hi)) * S; };
    var X = p.X.bind(p), Y = p.Y.bind(p);
    var bx0 = -8, f0 = 0, d0 = 0.75, d1 = 1.25, s0 = 1.25, s1 = 4.75, jD = 7.25;
    function band(ya, yb, fn) { fn(ya, yb); }
    function wallParts(ya, yb) {
      p.rect(bx0, ya, -bx0, yb - ya, COL.conc, { stroke: COL.concS, sw: 1 });
      p.hatchPx(X(bx0), Y(yb), -bx0 * S, (yb - ya) * S, 9);
      p.rect(f0, ya, 0.75, yb - ya, COL.wood, { sw: 1 });
      p.rect(d0, ya, 0.5, yb - ya, COL.dry, { sw: 1 });
    }
    // bottom part
    p.rect(-10, -5, 24, 5, COL.conc, { stroke: COL.concS, sw: 1 });
    p.hatchPx(X(-10), Y(0), 24 * S, 5 * S, 9);
    wallParts(0, lo);
    p.rect(s0, 0, 3.5, 1.5, COL.pt);
    p.rect(s0, 1.5, 3.5, lo - 1.5, COL.wood);
    // Tapcon
    var tx = X(3), tyT = Y(1.5), tyB = Y(-2.75);
    p.lineP(tx, tyT, tx, tyB, { sw: 2.2 }); p.lineP(tx - 5, tyT, tx + 5, tyT, { sw: 2.5 });
    for (var yy = tyT + 4; yy < tyB - 1; yy += 4) p.lineP(tx - 2.5, yy, tx + 2.5, yy + 1.5, { sw: 1 });
    // top part
    wallParts(hi, Hc);
    p.rect(bx0, Hc, -bx0, 0.5, COL.conc, { stroke: COL.concS, sw: 1 });
    p.rect(bx0, Hc, 22, 0.5 + jD + 1.5, 'none', { sw: 0 });
    p.rect(bx0, Hc + 0.5, 22, jD, COL.wood);                 // joist, running across the wall
    p.rect(f0, Hc, 14 - f0, 0.5, COL.dry, { sw: 1 });         // ceiling drywall
    p.rect(s0, Hc - 1.5, 3.5, 1.5, COL.wood);                 // top plate
    p.rect(s0, hi, 3.5, Hc - 1.5 - hi, COL.wood);              // stud
    var sx = X(3), syB = Y(Hc - 1.5), syT = Y(Hc + 0.5 + 3);
    p.lineP(sx, syB, sx, syT, { sw: 2.2 }); p.lineP(sx - 5, syB, sx + 5, syB, { sw: 2.5 });
    for (var y2 = syB - 4; y2 > syT + 1; y2 -= 4) p.lineP(sx - 2.5, y2, sx + 2.5, y2 - 1.5, { sw: 1 });
    // break band
    var yb0 = Y(lo), yb1 = Y(hi);
    p.add('<rect x="' + r1(X(-12)) + '" y="' + r1(yb1 + 1) + '" width="' + r1(28 * S) + '" height="' + r1(yb0 - yb1 - 2) + '" fill="' + COL.bg + '"/>');
    p.breakH(yb0, X(-10), X(8)); p.breakH(yb1, X(-10), X(8));
    p.add('<rect x="' + r1(X(14)) + '" y="' + r1(Y(Hc + 0.5 + jD) - 2) + '" width="20" height="' + r1(jD * S + 10) + '" fill="' + COL.bg + '"/>');
    p.breakV(X(14), Y(Hc + 0.5 + jD) - 4, Y(Hc) + 4);
    p.breakV(X(bx0), Y(Hc + 0.5 + jD) - 4, Y(-5) + 4);
    // dims
    p.dimH(Y(Hc + 0.5 + jD) - 16, s0, s1, '3 1/2"');
    p.dimV(X(s1) + 120, 0, Hc, fr(Hc) + ' floor to ceiling', { ext: X(s1) + 4, ly: (yb0 + yb1) / 2 + 4 });
    var lx = X(s1) + 220;
    p.lab(lx, Y(Hc + 4.5), X(14) - 4, Y(Hc + 4.5), 'Ceiling joist');
    p.lab(lx, Y(Hc + 1.6) + 8, sx + 4, Y(Hc + 1.6), 'Structural screws up into every joist', { sub: 'parallel joists: add blocking first' });
    p.lab(lx, Y(Hc - 0.75) + 30, X(s1), Y(Hc - 0.75), '2x4 top plate');
    p.lab(lx, Y(hi + 8), X(s1), Y(hi + 8), 'New 2x4 studs, 16" o.c.', { sub: 'ledgers and climbing panels go on these' });
    p.lab(lx, Y(lo - 2), X(1.25), Y(lo - 6), 'Old drywall on 3/4" furring', { sub: 'furring holds drywall and nothing else' });
    p.lab(lx, Y(lo - 2) + 46, X(-4), Y(lo - 11), 'Block wall');
    p.lab(lx, Y(0.75) - 2, X(s1), Y(0.75), 'Pressure-treated 2x4 bottom plate');
    p.lab(lx, Y(-2) + 16, tx + 4, Y(-2), 'Tapcons into the slab', { sub: 'every 16-24", plus one near each end' });
    return p.svg(lx + 330, Y(-5) + 40, 'BLOCK WALL: NEW STUD WALL IN FRONT', 'Section through the wall. Anchored at the floor AND the ceiling. Drawn to scale, middle cut out.');
  }

  /* ---------------- registry ---------------- */
  var D = {
    'platform-section': platformSection,
    'platform-plan': platformPlan,
    'wall-ledger': wallLedger,
    'monkeybar-plan': function (plan) { return ctxOf(plan).joists === 'parallel' ? monkeyParallel(plan) : monkeyPerp(plan); },
    'monkeybar-plan-perpendicular': function (plan) { return monkeyPerp(plan); },
    'monkeybar-plan-parallel': function (plan) { return monkeyParallel(plan); },
    'climbing-panel': climbingPanel,
    'ladder': ladder,
    'stairs': stairs,
    'ramp': ramp,
    'railing-panel': railing,
    'clubhouse-wall': clubhouseWall,
    'block-wall': blockWall
  };
  // Expand a step's diagram field into concrete drawings for this plan.
  function keysFor(id, plan) {
    if (id === 'monkeybar-plan') {
      var j = ctxOf(plan).joists;
      if (j === 'parallel') return ['monkeybar-plan-parallel'];
      if (j === 'unknown') return ['monkeybar-plan-perpendicular', 'monkeybar-plan-parallel'];
      return ['monkeybar-plan-perpendicular'];
    }
    return [id];
  }
  var TITLES_UNKNOWN = {
    'monkeybar-plan-perpendicular': 'IF YOUR JOISTS RUN ACROSS THE BARS',
    'monkeybar-plan-parallel': 'IF YOUR JOISTS RUN ALONG THE BARS'
  };
  function forStep(step, plan) {
    var ids = step && step.diagram ? (Array.isArray(step.diagram) ? step.diagram : [step.diagram]) : [];
    var out = [];
    ids.forEach(function (id) {
      keysFor(id, plan).forEach(function (k) {
        if (!D[k]) return;
        var svg;
        try {
          if (ctxOf(plan).joists === 'unknown' && TITLES_UNKNOWN[k]) svg = (k === 'monkeybar-plan-parallel' ? monkeyParallel : monkeyPerp)(plan, 'MONKEY BARS: ' + TITLES_UNKNOWN[k]);
          else svg = D[k](plan);
        } catch (e) { if (root.console) console.warn('GuideDiagrams', k, e); return; }
        if (out.some(function (o) { return o.key === k; })) return;
        out.push({ key: k, svg: svg });
      });
    });
    return out;
  }
  D.forStep = forStep;
  D.ids = ['platform-section', 'platform-plan', 'wall-ledger', 'monkeybar-plan', 'monkeybar-plan-parallel', 'climbing-panel',
    'ladder', 'stairs', 'ramp', 'railing-panel', 'clubhouse-wall', 'block-wall'];
  D.fr = fr;
  root.GuideDiagrams = D;
})(typeof window !== 'undefined' ? window : this);
