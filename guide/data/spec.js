/* Michigan Playrooms DIY build guide — spec data.
 * window.GUIDE_SPEC is read by guide/calc.js. No build step.
 *
 * Every number carries a `source`:
 *   'johnny'          Johnny decided or corrected it (past chats).
 *   'sheet'           Pricing sheet 1GgvEwuNl2fZNNjXJrmhcbVcncrwu4jsQyuBtYD7S8BM (Single Run / L-Shape tabs).
 *   'site'            michiganplayrooms.com (layouts.html, foam.html).
 *   'claude-proposed' Proposed by Claude in Johnny's chats and used on the Dana build, but not
 *                     explicitly confirmed by Johnny. Johnny should review these.
 * Unknown values are null with needsJohnny:true. Show those with the amber "Johnny to confirm" tag.
 *
 * Quantity rules (materials[].qty and cuts[].qty) — exactly one key:
 *   {fixed:n}                          same for every build
 *   {byPit:{'4x8':n,'5x10':n}}         by foam pit size
 *   {byFamily:{single:n,l:n,twin:n}}   by layout family (layouts[].family)
 *   {byPitFamily:{single:{'4x8':n,'5x10':n}, l:{...}, twin:{...}}}
 *   {expr:'...'}                       JS expression; variables listed in GUIDE_SPEC.formulaVars
 *   {perPlatform:n}                    n x layouts[].platforms
 * A null anywhere inside means "Johnny to confirm".
 * A material/cut only counts when its `component` is on (components[].id) and, if set,
 * its `when` condition matches (e.g. {wallType:'furring'}).
 */
window.GUIDE_SPEC = {
  version: '0.1-draft',
  updated: '2026-12-11',

  /* ---------- buyer inputs for the calculator ---------- */
  inputs: [
    { id: 'layout', label: 'Layout', type: 'select', default: 'single-run', optionsFrom: 'layouts' },
    { id: 'pit', label: 'Foam pit size', type: 'select', default: '4x8', optionsFrom: 'pitSizes' },
    { id: 'matIn', label: 'Landing mat under the cubes', type: 'select', default: '8',
      options: [
        { id: '8', label: '8" landing mat (what I put in my builds)' },
        { id: '4', label: '4" landing mat (lower cost)' }
      ],
      help: 'The mat sits on the floor under the foam. A thinner mat means more foam for the same pit depth.' },
    { id: 'clubLenFt', label: 'Clubhouse length', type: 'select', default: '6',
      options: [ { id: '4', label: "4 ft" }, { id: '5', label: "5 ft" }, { id: '6', label: "6 ft" }, { id: '7', label: "7 ft" }, { id: '8', label: "8 ft" } ],
      help: 'Width matches your pit: 4 ft for a 4x8 pit, 5 ft for a 5x10. Length is up to your room.' },
    { id: 'clubhouse', label: 'Clubhouse', type: 'bool', default: false,
      note: 'Double Decker and L Clubhouse include it. Locked on for those.' },
    { id: 'components', label: 'What you want in the room', type: 'toggles', optionsFrom: 'components' },
    { id: 'ceilingIn', label: 'Ceiling height (inches, floor to the underside of the drywall)', type: 'number', default: 96, min: 72, max: 120 },
    { id: 'wallType', label: 'What is behind the wall where the climbing wall and ledgers go?', type: 'select', default: 'studs',
      options: [
        { id: 'studs', label: 'Wood studs (hollow behind the drywall)' },
        { id: 'furring', label: 'Furring strips on block or poured wall (about 3/4" then concrete)' },
        { id: 'unknown', label: 'Not sure yet' }
      ],
      help: 'Pull an outlet cover and look. About 3 1/2" of hollow is studs. About 3/4" then concrete is furring.' },
    { id: 'joists', label: 'Which way do the ceiling joists run, compared to the monkey bar run?', type: 'select', default: 'perpendicular',
      options: [
        { id: 'perpendicular', label: 'Across the bar run (the ledgers will cross several joists)' },
        { id: 'parallel', label: 'Same direction as the bar run' },
        { id: 'unknown', label: 'Not sure yet' }
      ],
      help: 'Look up in an unfinished part of the basement, or pull one recessed light and look through the hole.' }
  ],

  formulaVars: {
    pitW: 'pit width, inches (48 or 60)',
    pitL: 'pit length, inches (96 or 120)',
    ceilingIn: 'ceiling height input, inches',
    platforms: 'number of platforms for the layout',
    clubhouse: '1 if clubhouse on, else 0',
    clubWFt: 'clubhouse width, ft (= pit width: 4 or 5)',
    clubLFt: 'clubhouse length, ft (buyer picks 4-8)',
    clubPerimFt: 'clubhouse wall length all the way round, ft',
    barRunIn: 'monkey bar run, inches (= pit length, see components.monkeybars)'
  },

  /* ---------- layouts (from layouts.html; five layouts Johnny offers) ---------- */
  layouts: [
    { id: 'single-run', name: 'The Single Run', family: 'single', platforms: 1, clubhouse: 'optional',
      desc: 'Platform, foam pit and climbing wall in one line along a single wall.',
      includes: ['platform', 'ladder', 'railing', 'climbingwall', 'ropenet', 'monkeybars', 'foampit', 'pads'],
      optional: ['stairs', 'tunnel', 'paint', 'swingrope', 'clubhouse'],
      photo: '/img/layouts-page/single-run.jpg', source: 'site',
      note: 'layouts.html does not list monkey bars under the Single Run "included" list, but Johnny said monkey bars are included in every build (Dec 2026) and the Single Run pricing tab has them.' },
    { id: 'double-decker', name: 'The Double Decker', family: 'single', platforms: 1, clubhouse: 'required',
      desc: 'The Single Run with a clubhouse. Shown as a two-story double decker.',
      includes: ['platform', 'ladder', 'railing', 'clubhouse', 'secondlevel', 'climbingwall', 'ropenet', 'monkeybars', 'foampit', 'pads'],
      optional: ['stairs', 'paint', 'floormats', 'swingrope'],
      photo: '/img/layouts-page/double-decker.jpg', source: 'site' },
    { id: 'l-shape', name: 'The L-Shape', family: 'l', platforms: 1, clubhouse: 'optional',
      desc: 'A railed platform that wraps two walls around a big foam pit.',
      includes: ['platform', 'ladder', 'railing', 'climbingwall', 'ropenet', 'monkeybars', 'foampit', 'pads'],
      optional: ['stairs', 'tunnel', 'paint', 'swingrope', 'floormats', 'clubhouse'],
      photo: '/img/layouts-page/l-shape.jpg', source: 'site',
      note: 'This is the layout of Johnny\'s first client build (Dana). Most structural numbers in this guide come from that build.' },
    { id: 'l-clubhouse', name: 'The L Clubhouse', family: 'l', platforms: 1, clubhouse: 'required',
      desc: 'The L-shaped platform with a clubhouse built on top.',
      includes: ['platform', 'ladder', 'railing', 'clubhouse', 'climbingwall', 'ropenet', 'monkeybars', 'foampit', 'pads'],
      optional: ['tunnel', 'paint', 'stairs', 'swingrope', 'floormats'],
      photo: '/img/layouts-page/l-clubhouse.jpg', source: 'site' },
    { id: 'twin-platform', name: 'The Twin Platform', family: 'twin', platforms: 2, clubhouse: 'optional',
      desc: 'A platform on each side of the foam pit, with the climbing wall in the middle.',
      includes: ['platform', 'ramps', 'railing', 'climbingwall', 'ropenet', 'monkeybars', 'foampit', 'pads'],
      optional: ['tunnel', 'paint', 'floormats', 'stairs', 'swingrope'],
      photo: '/img/layouts-page/twin-platform.jpg', source: 'site',
      note: 'Two platforms, each 24" wide and 4-5 ft long. Materials are double the Single Run platform (Johnny, Dec 11). Rail every edge that faces open floor.' }
  ],

  /* ---------- foam pit sizes ---------- */
  pitSizes: [
    { id: '4x8', name: "4' x 8' foam pit", widthIn: 48, lengthIn: 96,
      foamCubes: 256, foamProduct: 'p48', foamPrice: 649, crashPad: "4' x 8' x 8\" landing mat",
      source: 'site', sourceNote: 'Cube count and price from foam.html (6" cubes).' },
    { id: '5x10', name: "5' x 10' foam pit", widthIn: 60, lengthIn: 120,
      foamCubes: 384, foamProduct: 'p510', foamPrice: 949, crashPad: "5' x 10' x 8\" landing mat",
      source: 'site', sourceNote: 'Cube count and price from foam.html (6" cubes).' }
  ],

  /* ---------- components ---------- */
  components: [
    { id: 'platform', name: 'Raised platform', requires: [], defaultOn: true, locked: true, section: 'platform',
      desc: '2x6 rim beams, 2x4 joists in hangers, 3/4" plywood deck, posts under the rims, ends resting on wall ledgers.',
      deckHeightIn: { value: 28, source: 'johnny', note: '26" to the top of the plywood + 2" deck pad = 28" finished (Dana build).' },
      framingWidthIn: { value: 24, source: 'johnny', note: 'Standard walkway: 24" top with 20" joists (Johnny, Dec 11). Narrower than Dana\'s 25" L build.' } },
    { id: 'ladder', name: 'Ladder', requires: ['platform'], defaultOn: true, section: 'platform',
      desc: '2x6 sides and 2x6 treads. No top rung: the platform is the top step.' },
    { id: 'ramps', name: 'Climbing ramps', requires: ['platform'], defaultOn: true, section: 'platform', source: 'claude-proposed',
      desc: '24" wide plywood ramp at 30 degrees, on two 2x4 stringers, with rounded cleats every 8". About 52" long and 45" out from the platform for a 26" deck. Ramps cost no more than ladders.' },
    { id: 'stairs', name: 'Stairs instead of the ladder', requires: ['platform'], defaultOn: false, section: 'platform',
      desc: 'Short run of stairs up to the platform.' },
    { id: 'railing', name: 'Railing', requires: ['platform'], defaultOn: true, section: 'platform',
      desc: 'Rails on every platform edge that faces open floor. Edges that face the foam pit stay open as jump-off points.' },
    { id: 'tunnel', name: 'Tunnel under the platform', requires: ['platform'], defaultOn: false, section: 'platform',
      desc: 'Crawl space under the platform with openings cut in the outer skin.' },
    { id: 'monkeybars', name: 'Monkey bars', requires: [], defaultOn: true, section: 'monkeybars',
      desc: 'Pre-painted bars on two 2x6 ledgers fastened into the ceiling joists. The bar run is over the foam pit.',
      barRunRule: { value: 'pit length', source: 'claude-proposed', note: '"The 8\' bar run matters: it\'s the pit\'s length." Johnny on Dana: bars do not run past the pit onto open floor.' } },
    { id: 'clubhouse', name: 'Clubhouse', requires: ['platform'], defaultOn: false, section: 'clubhouse',
      desc: 'A small house on the platform. 54" walls framed in 2x3, 1/2" plywood skin, an 18" front door, 12" x 20" windows and a 30" opening to the platform. Open top by default; add a roof or gable front if you like.',
      wallHeightIn: { value: 54, source: 'johnny', note: 'Standard 54". Go taller if your ceiling allows.' } },
    { id: 'secondlevel', name: 'Second level (double decker)', requires: ['clubhouse'], defaultOn: false, section: 'clubhouse', source: 'johnny',
      desc: 'A walled upper room on a 2x6 floor. Underneath is a tunnel or a ground-floor clubhouse, depending on your ceiling height and layout.' },
    { id: 'climbingwall', name: 'Climbing wall', requires: [], defaultOn: true, section: 'climbing',
      desc: '3/4" plywood panel with a t-nut grid, holds bolted on.' },
    { id: 'ropenet', name: 'Rope net', requires: [], defaultOn: true, section: 'climbing',
      desc: 'Knotted net hung from a 2x6 ledger screwed into the wall studs, anchored top and bottom.' },
    { id: 'swingrope', name: 'Swinging rope', requires: [], defaultOn: false, section: 'climbing', needsJohnny: true,
      desc: 'Single swinging rope. Needs clear air all round and foam where it lands.',
      question: 'How do you hang the swinging rope (hardware, which joists, height above the foam)?' },
    { id: 'foampit', name: 'Foam pit', requires: [], defaultOn: true, locked: true, section: 'pit',
      desc: '8" landing mat on the floor, foam cubes on top. No liner on the room walls. If the climbing wall is beside the pit, you can run it down to the floor behind the foam.' },
    { id: 'pads', name: 'Safety pads', requires: [], defaultOn: true, locked: true, section: 'pit',
      desc: 'Corner pad on the platform edge that faces the pit, deck pads on the platform top.' },
    { id: 'floormats', name: 'Floor mats', requires: [], defaultOn: false, section: 'pit',
      desc: 'Mats on the open floor under the climbing wall or the bars where there is no pit.' },
    { id: 'paint', name: 'Paint and mural', requires: [], defaultOn: false, section: 'finish',
      desc: 'Low-VOC primer and paint. The climbing wall can be the mural.' }
  ],

  /* ---------- materials / shopping list ---------- */
  materials: [
    // FOAM PIT
    { id: 'foam-cubes', component: 'foampit', name: 'Foam pit cubes, 6" (EnviroLite, CertiPUR-US, no flame retardants)',
      unit: 'pit set', qty: { fixed: 1 }, costEach: { byPit: { '4x8': 649, '5x10': 949 } },
      supplier: 'Michigan Playrooms', link: '/foam.html', source: 'site',
      note: '4x8 set = 256 cubes. 5x10 set = 384 cubes. Refills are 64 cubes for $175.' },
    { id: 'landing-mat', component: 'foampit', when: { matIn: '8' }, name: 'Landing mat for the pit floor, 8" thick, non-folding',
      unit: 'each', qty: { fixed: 1 }, costEach: { byPit: { '4x8': 1600, '5x10': 2000 } },
      supplier: 'Michigan Playrooms', link: null, source: 'johnny',
      note: 'Made to your pit size, 18 oz vinyl, your color. Ordered through Michigan Playrooms. Includes shipping.' },
    { id: 'landing-mat-4', component: 'foampit', when: { matIn: '4' }, name: 'Landing mat for the pit floor, 4" thick, non-folding',
      unit: 'each', qty: { fixed: 1 }, costEach: { byPit: { '4x8': 1000, '5x10': 1500 } },
      supplier: 'Michigan Playrooms', link: null, source: 'johnny',
      note: 'Lower-cost option. Made to your pit size, 18 oz vinyl, your color. Ordered through Michigan Playrooms. Includes shipping.' },
    // PADS
    { id: 'pads-set', component: 'pads', name: 'Corner pad for the platform pit edge + deck pads',
      unit: 'set', qty: { fixed: 1 },
      costEach: { byFamily: { single: 750, l: 2250, twin: 1500 } },
      supplier: 'Michigan Playrooms', link: null,
      source: 'johnny',
      note: 'Made to your platform sizes, 18 oz vinyl, your color. Corner pads: 3" on top of the deck, 21" down the pit face, angle-cut where two meet. Deck pads: 2" foam, 24" wide to match the walkway, velcro on the long sides. Ordered through Michigan Playrooms. Includes velcro. Single Run $750, L-Shape $2,250, Twin $1,500.' },
    { id: 'velcro', component: 'pads', name: 'Velcro strips for the pads',
      unit: 'set', qty: { fixed: 1 }, costEach: null, supplier: 'Michigan Playrooms', link: null, source: 'johnny',
      note: 'Comes with the pad order: velcro strips for the wall and deck side, loop side sewn to the pads.' },
    { id: 'floor-mats', component: 'floormats', name: '12 ft folding floor mat (standard size)', unit: 'each', qty: { fixed: 1 }, costEach: 400,
      supplier: 'Michigan Playrooms', link: null, source: 'johnny',
      note: 'Standard folding mat for open floor under climbing that is not over the pit. Add more if you have more open floor. Ordered through Michigan Playrooms.' },
    // CLIMBING WALL
    { id: 'climb-ply', component: 'climbingwall', name: '3/4" plywood, climbing panel (4\' x 8\' sheets)',
      unit: 'sheet', qty: { byPit: { '4x8': 2, '5x10': 3 } }, costEach: 90,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/3%2F4%20plywood%20sanded', source: 'sheet',
      note: 'Never thinner than 3/4". Cheaper plywood is fine if you will paint it.' },
    { id: 'holds', component: 'climbingwall', name: 'Climbing holds with bolts (mostly big jugs for kids)',
      unit: 'hold', qty: { byPit: { '4x8': 40, '5x10': 60 } }, costEach: 4,
      supplier: 'Amazon', link: 'https://www.amazon.com/s?k=kids+climbing+holds+bulk+3%2F8+bolts', source: 'sheet',
      note: 'Pick 3/8"-16 bolts to match the t-nuts. M10 bolts will not thread into 3/8" t-nuts.' },
    { id: 'tnuts', component: 'climbingwall', name: 'Climbing t-nuts, 3/8"-16, pronged, zinc (pack of 100)',
      unit: 'pack', qty: { byPit: { '4x8': 1, '5x10': 2 } }, costEach: 25,
      supplier: 'Amazon', link: 'https://www.amazon.com/s?k=3%2F8-16+climbing+wall+t-nuts+100', source: 'sheet' },
    { id: 'climb-screws', component: 'climbingwall', name: '#10 x 3" construction screws (hang the panel into studs)',
      unit: 'box', qty: { fixed: 1 }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/10%20x%203%20construction%20screws', source: 'johnny',
      note: 'Construction screws like GRK R4 or SPAX, not drywall or deck screws. No lags needed.' },
    { id: 'satin-clear', component: 'climbingwall', name: 'Water-based clear satin (2 coats on the climbing face)',
      unit: 'quart', qty: { fixed: 1 }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/water%20based%20satin%20polyurethane', source: 'claude-proposed', needsJohnny: true },
    { id: 'wedge-anchors', component: 'climbingwall', when: { wallType: 'furring' },
      name: '3/8" wedge anchors into the block (furring walls only)', unit: 'box', qty: { fixed: null }, costEach: null,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/3%2F8%20wedge%20anchor', source: 'claude-proposed', needsJohnny: true,
      note: 'Route B for block walls. Claude priced it at about $60 and 3 hours on Dana. Count depends on the wall.' },
    // ROPE NET
    { id: 'rope-net', component: 'ropenet', name: 'Custom knotted climbing net (Jammar Nets), sized to your wall and ceiling height',
      unit: 'each', qty: { fixed: 1 }, costEach: null,
      supplier: 'Jammar Nets', link: 'https://www.google.com/search?q=Jammar+Nets+climbing+cargo+net', source: 'johnny',
      note: 'Custom made, so the price depends on net size and ceiling height. Send Jammar your wall width and floor-to-ceiling height and get a quote. Order their mounting channels with it. Mesh openings must measure under 17" or over 28" around.' },
    { id: 'net-lags', component: 'ropenet', name: '1/4" x 3" lag bolts for the net mounting channels', unit: 'box', qty: { fixed: 1 },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/1%2F4%20x%203%20lag%20bolt', source: 'johnny',
      note: 'One on each side of every channel, into a stud, joist or the net ledger. Pre-drill.' },
    { id: 'net-ledger', component: 'ropenet', name: '2x6 net ledger (only if the channels will not land on studs or joists)',
      unit: 'board', qty: { fixed: 2 }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/2x6', source: 'johnny',
      note: 'Depends on your framing. If the channel spots miss the studs or joists, run a 2x6 across them, fastened into every stud or joist it crosses, and lag the channels to that. Length = net width.' },
    // MONKEY BARS
    { id: 'bars', component: 'monkeybars', name: 'Purife monkey bars, powder-coated steel, sets of 6 (16.5")',
      unit: 'set', qty: { fixed: 1 }, costEach: 300, supplier: 'Amazon',
      link: 'https://www.amazon.com/s?k=purife+monkey+bars+set+of+6', source: 'johnny',
      note: 'Johnny uses Purife. Sold in sets of 6, so a full run takes two sets (cost line covers the run). Set the two ledgers so each bar\'s end plates land centered on a ledger. Buy only the Purife sets with the higher weight rating. Check the listing before you order. Rungs 11" apart: 9 rungs for an 8 ft run (4x8 pit), 11 for a 10 ft run (5x10 pit). Use the screws that come in the box: 4 per bar, all 4 into the ledgers. Keep them 2" away from your joist screws.' },
    { id: 'bar-ledgers', component: 'monkeybars', name: '2x6 bar ledgers (two, laid flat on the ceiling)',
      unit: 'board', qty: { fixed: 2 }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/2x6', source: 'johnny',
      note: 'Pick the straightest boards. Run them the full room length if you can; it looks like a beam, not an add-on.' },
    { id: 'cross-ledgers', component: 'monkeybars', when: { joists: 'parallel' },
      name: '2x6 cross-ledgers (joists parallel to the bar run)', unit: 'board', qty: { fixed: null }, costEach: null,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/2x6', source: 'claude-proposed', needsJohnny: true,
      note: 'Two or three 2x6s laid flat across the joists first, bar ledgers on top. Costs about 1 1/2" of headroom.' },
    { id: 'bar-screws', component: 'monkeybars', name: 'GRK RSS 1/4" x 5" structural screws (bar ledgers into joists)',
      unit: 'box', qty: { fixed: 1 }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/grk%20rss%205', source: 'johnny',
      note: 'Two per joist, about 2 1/2" apart. Only for drywall tight to the joists. A gap means blocking first, not longer screws.' },
    // PLATFORM
    { id: 'ramp-ply', component: 'ramps', name: '3/4" plywood, ramp faces (one sheet makes two 24" x 52" ramps)', unit: 'sheet',
      qty: { fixed: 1 }, costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/3%2F4%20plywood', source: 'claude-proposed',
      note: 'Rip the sheet into two 24" strips, cut each to 52". Round the corners.' },
    { id: 'ramp-stringers', component: 'ramps', name: '2x4 x 10 ft, ramp stringers (one board per ramp makes both stringers)', unit: 'board',
      qty: { byFamily: { single: 1, l: 1, twin: 2 } }, costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/2x4%2010', source: 'claude-proposed' },
    { id: 'ramp-cleats', component: 'ramps', name: '1x3 x 8 ft pine, ramp cleats (6 per ramp)', unit: 'board',
      qty: { byFamily: { single: 2, l: 2, twin: 4 } }, costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/1x3%20pine', source: 'claude-proposed',
      note: 'Cut cleats 22 1/2" so they stop short of the edges. Round over every edge.' },
    { id: 'platform-lumber', component: 'platform', name: 'Platform lumber and hardware (2x6 rims and ledgers, 2x4 joists and posts, 3/4" deck, 1/2" skins, hangers, screws)',
      unit: 'set', qty: { perPlatform: 1 }, costEach: { byFamily: { single: 500, l: 1000, twin: 500 } },
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/2x6', source: 'sheet',
      note: 'Sheet line "Platform + ladder + fence, lumber & hardware": $500 Single Run, $1,000 L-Shape. Twin is $500 x 2 platforms (Johnny: just double).' },
    { id: 'deck-ply', component: 'platform', name: '3/4" plywood, deck', unit: 'sheet',
      qty: { byFamily: { single: 1, l: 3, twin: 1 } }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/3%2F4%20plywood', source: 'claude-proposed', needsJohnny: true,
      note: 'Deck is 24" wide: rip each 4x8 into two 24" strips (8 ft of walkway per strip). L: Dana used 3 sheets. Twin: one sheet ripped in two covers both 4-5 ft platforms. Johnny: use cheaper plywood for platforms, not finished birch.' },
    { id: 'hangers-lus24', component: 'platform', name: 'Simpson LUS24 joist hangers', unit: 'each',
      qty: { byFamily: { single: null, l: 24, twin: null } }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/simpson%20lus24', source: 'claude-proposed', needsJohnny: true,
      note: 'Two per joist. 24 on Dana\'s L. Fill every hole with Simpson SD screws or hanger nails, not deck or drywall screws.' },
    { id: 'a34', component: 'platform', name: 'Simpson A34 angles (rim to post, rim to ledger, leg to leg)', unit: 'each',
      qty: { fixed: null }, costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/simpson%20a34',
      source: 'johnny', needsJohnny: true, note: 'Johnny locked in A34 brackets on Dana. No cleats.' },
    { id: 'sd-screws', component: 'platform', name: 'Simpson SD9112 hanger screws', unit: 'box', qty: { fixed: 2 },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/simpson%20sd9112', source: 'claude-proposed' },
    { id: 'grk-3', component: 'platform', name: 'GRK RSS 1/4" x 5" structural screws (wall ledgers into studs)', unit: 'box', qty: { fixed: 1 },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/grk%20rss%205', source: 'johnny',
      note: 'GRK structural screws (Johnny). 5" length: 1 1/2" ledger + 1/2" drywall leaves 3" in the stud. Two per stud, one high, one low. Not deck or construction screws.' },
    { id: 'adhesive', component: 'platform', name: 'Construction adhesive', unit: 'tube', qty: { fixed: 3 },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/construction%20adhesive', source: 'claude-proposed' },
    { id: 'tapcons', component: 'platform', name: 'Tapcons (posts to a bare slab)', unit: 'box', qty: { fixed: null },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/tapcon', source: 'claude-proposed', needsJohnny: true,
      note: 'Only if posts land on concrete. On a plywood subfloor, adhesive plus screws.' },
    // RAILING / LADDER / STAIRS / TUNNEL
    { id: 'rail-stock', component: 'railing', name: 'Railing posts, rails and 1x2 balusters', unit: 'set', qty: { fixed: 1 },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/1x2%20pine', source: 'johnny', needsJohnny: true,
      note: 'Included in the sheet\'s platform set. Linear feet depend on how many edges face open floor.' },
    { id: 'ladder-2x6', component: 'ladder', name: '2x6 for ladder sides and treads (select pine)', unit: 'board', qty: { fixed: null },
      costEach: null, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/2x6%20select%20pine', source: 'johnny', needsJohnny: true },
    { id: 'stairs-stock', component: 'stairs', name: 'Stair stock', unit: 'set', qty: { fixed: null }, costEach: null,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/2x12', source: 'johnny', needsJohnny: true,
      note: 'Dana: two runs, 4 risers at 6 1/2", 3 treads each. Stringer and tread stock not recorded.' },
    { id: 'tunnel-skin', component: 'tunnel', name: '1/4" plywood, tunnel inner skin (optional, looks only)', unit: 'sheet',
      qty: { byFamily: { single: null, l: 3, twin: null } }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/1%2F4%20plywood', source: 'claude-proposed', needsJohnny: true },
    // CLUBHOUSE
    { id: 'clubhouse-lumber', component: 'clubhouse', name: 'Clubhouse lumber and hardware (framing, 1/2" ply walls, trim)',
      unit: 'set', qty: { byPitFamily: { single: { '4x8': 1, '5x10': 1.5 }, l: { '4x8': 1, '5x10': 1 }, twin: { '4x8': null, '5x10': null } } },
      costEach: 1000, supplier: 'Home Depot', link: 'https://www.homedepot.com/s/1%2F2%20plywood', source: 'sheet' },
    { id: 'clubhouse-ply', component: 'clubhouse', name: '1/2" plywood, clubhouse walls (one sheet per 4 ft of wall)',
      unit: 'sheet', qty: { expr: 'ceil(clubPerimFt / 4)' }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/1%2F2%20plywood', source: 'claude-proposed',
      note: 'Stand the sheet up and cut it at 54". Save the 42" offcuts for a gable front or the cap. Part of the clubhouse set above.' },
    { id: 'clubhouse-studs', component: 'clubhouse', name: '2x3 x 8 ft studs, clubhouse framing', unit: 'board', qty: { expr: 'ceil(clubPerimFt * 12 / 16) + 10 + ceil(clubPerimFt / 4) + 1' }, costEach: null,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/2x3%208', source: 'claude-proposed',
      note: 'Studs 16" on center, bottom plate, top plate, plus king studs and a flat header at each door and window. 2x3 saves weight and inside space over 2x4.' },
    { id: 'second-joists', component: 'secondlevel', name: '2x6 x 8 ft, second-level floor framing (rims and joists)', unit: 'board',
      qty: { expr: 'ceil((clubLFt * 12 / 16 + 1) * clubWFt / 8) + 2' }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/2x6%208', source: 'johnny', note: '2x6 floor (Johnny). Joists 16" on center in hangers.' },
    { id: 'second-deck', component: 'secondlevel', name: '3/4" plywood, second-level floor', unit: 'sheet',
      qty: { expr: 'ceil(clubWFt * clubLFt / 32)' }, costEach: null, supplier: 'Home Depot',
      link: 'https://www.homedepot.com/s/3%2F4%20plywood', source: 'claude-proposed' },
    { id: 'clubhouse-cap', component: 'clubhouse', name: '1x4 x 8 ft cap for the top of the walls (open-top clubhouse)', unit: 'board', qty: { expr: 'ceil(clubPerimFt / 8) + 1' }, costEach: null,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/1x4%20pine', source: 'claude-proposed',
      note: 'Kids grab the top edge. Cap it flat over the top plate and skin, and round both edges.' },
    // PAINT
    { id: 'paint', component: 'paint', name: 'Low-VOC primer and paint', unit: 'gallon', qty: { fixed: null }, costEach: null,
      supplier: 'Home Depot', link: 'https://www.homedepot.com/s/zero%20voc%20paint', source: 'johnny', needsJohnny: true,
      note: 'Johnny builds with VOC-free / low-VOC paint.' }
  ],


  /* ---------- deadly sins (Johnny, Dec 11) ---------- */
  sins: [
    { id: 'sin-foam', title: 'Foam with formaldehyde or flame-retardant treatment', source: 'johnny',
      body: 'Kids bury their faces in it. Use CertiPUR-certified foam cubes.' },
    { id: 'sin-bars', title: 'Monkey bars not fastened into structure', source: 'johnny',
      body: 'Drywall, anchors or a screw crossing an air gap will fail. Ledgers into the ceiling joists only.' },
    { id: 'sin-edges', title: 'Sharp edges and corners', source: 'johnny',
      body: 'Round every corner and ease every edge a kid can touch. Run your hand over all of them before anyone plays.' },
    { id: 'sin-drops', title: 'Drops onto a hard floor', source: 'johnny',
      body: 'Every place a kid can fall from lands in foam or on a mat. And put pits where the drops are, not everywhere.' },
    { id: 'sin-gaps', title: 'Gaps that trap heads', source: 'johnny',
      body: 'No openings between 3 1/2" and 9" in railings, nets or tunnels. Check with a tape after the foam is in. It pushes things out.' },
    { id: 'sin-wall', title: 'A climbing wall on drywall or furring', source: 'johnny',
      body: 'Know what is behind the drywall before you buy anything. Furring on block holds drywall and nothing else.' },
    { id: 'sin-fence', title: 'Open platform edges with no railing', source: 'johnny',
      body: 'Every platform edge that faces open floor gets a railing. Only the edges over the foam pit stay open.' },
    { id: 'sin-voc', title: 'High-VOC paint in a closed basement', source: 'johnny',
      body: 'Kids breathe it for weeks. Use low- or zero-VOC primer, paint and clear coat.' }
  ],
  /* ---------- cut list ---------- */
  cuts: [
    { id: 'c-joist', component: 'platform', part: 'Platform joists', stock: '2x4', lengthIn: 20, qty: { byFamily: { single: null, l: 14, twin: null } },
      source: 'johnny', note: 'Standard 24" walkway top, 20" joists (Johnny, Dec 11). Cut ONE, test it in a hanger, then run the rest off a stop block. 16" on center, laid out from the corner.' },
    { id: 'c-rim', component: 'platform', part: 'Rim beams', stock: '2x6', lengthIn: null, qty: { perPlatform: 2 },
      source: 'claude-proposed', needsJohnny: true, note: 'Length = platform length. On an L the outside rims are longer than the inside rims by the framing width. Measure the room.' },
    { id: 'c-post', component: 'platform', part: 'Posts under each rim', stock: '2x4', lengthIn: 19.75, qty: { fixed: null },
      source: 'johnny', note: 'About 30" apart, lined up across from each other. 19 3/4" post + 5 1/2" rim + 3/4" deck = 26" to the plywood, + 2" pad = 28" finished. Measure your floor: if it is out of level, cut each post to the line, not to the number. Corner post = two 2x4s glued into an L.' },
    { id: 'c-ledger', component: 'platform', part: 'Wall ledger the rims rest on', stock: '2x6', lengthIn: 25, qty: { fixed: null },
      source: 'johnny', needsJohnny: true, note: 'Must catch at least two studs (Johnny). Find the studs first and size the ledger to reach two. Where something hides it (a clubhouse), run it longer to catch three. On a 24" walkway the ledger may need to run past the platform to reach two studs: paint it, hide it behind the railing or trim it out, whatever works for your room. Round the exposed end so no kid catches a corner.' },
    { id: 'c-deck', component: 'platform', part: 'Deck panels', stock: '3/4" ply', lengthIn: 96, qty: { byFamily: { single: 1, l: 3, twin: 1 } },
      source: 'claude-proposed', needsJohnny: true, note: 'Single: full sheet, no cut. Round every outside corner and rout a 1/4" roundover on every exposed edge before assembly.' },
    { id: 'c-ramp', component: 'ramps', part: 'Ramp face', stock: '3/4" ply', lengthIn: 52, qty: { byFamily: { single: 1, l: 1, twin: 2 } },
      source: 'claude-proposed', note: '24" wide. Round the corners and ease all edges.' },
    { id: 'c-ramp-stringer', component: 'ramps', part: 'Ramp stringers', stock: '2x4', lengthIn: 56, qty: { byFamily: { single: 2, l: 2, twin: 4 } },
      source: 'claude-proposed', note: 'Rough length. Top end: plumb cut at 30 degrees to sit flat against the rim. Bottom: level cut to sit flat on the floor. Cut one, test it, then copy it.' },
    { id: 'c-ramp-cleat', component: 'ramps', part: 'Ramp cleats', stock: '1x3', lengthIn: 22.5, qty: { byFamily: { single: 6, l: 6, twin: 12 } },
      source: 'claude-proposed', note: 'Every 8" up the ramp, starting 6" from the bottom.' },
    { id: 'c-skin', component: 'platform', part: 'Outer skin (room side) — this is the shear bracing', stock: '1/2" ply', lengthIn: null, qty: { fixed: null },
      source: 'claude-proposed', needsJohnny: true, note: 'Screws 6" on center into every post and both rims. Put sheet seams on a post.' },
    { id: 'c-pitskin', component: 'pads', part: 'Pit-side skin (behind the corner pad)', stock: '1/2" ply', lengthIn: null, qty: { fixed: null },
      source: 'johnny', needsJohnny: true, note: 'Johnny: the corner pad velcro needs plywood behind it, so the pit side gets 1/2" ply. Plain sanded, it is hidden.' },
    { id: 'c-tunnel-open', component: 'tunnel', part: 'Tunnel openings (cut in the outer skin after it is on)', stock: '—', lengthIn: null, qty: { perPlatform: 1 },
      source: 'claude-proposed', needsJohnny: true, note: 'Dana: 22" x 24" openings, one per leg. Ease every cut edge. Tunnel clear height ~21 3/4".' },
    { id: 'c-baluster', component: 'railing', part: 'Balusters', stock: '1x2', lengthIn: 26.5, qty: { fixed: null },
      source: 'johnny', note: 'Johnny wanted the render look: bottom rail is a band on the outside of the rim, top level with the pad; top rail top at 58" off the floor (28" deck + 30"). Gap 3" to 3 3/16". Count = opening / spacing; cut 10% extra.' },
    { id: 'c-rail', component: 'railing', part: 'Top and bottom rails', stock: '3 1/2" rail stock', lengthIn: null, qty: { fixed: null },
      source: 'johnny', needsJohnny: true, note: 'Build panels flat to the exact opening. Set one post, fasten the panel, set the second post tight to it.' },
    { id: 'c-rail-post', component: 'railing', part: 'Railing posts', stock: '4x4', lengthIn: null, qty: { fixed: null },
      source: 'claude-proposed', needsJohnny: true, note: 'From the rim bottom up to 58" (about 3 ft on Dana). Notched and bolted to the rim with blocking behind.' },
    { id: 'c-ladder-side', component: 'ladder', part: 'Ladder sides (60°, both ends cut parallel)', stock: '2x6', lengthIn: 32.375, qty: { fixed: 2 },
      source: 'claude-proposed', note: 'For a 28" rise. Cut at 34" and trim the bottom in place. Mark 60° on a 5 1/2" board: square a line, go 3 3/16" along the edge, connect.' },
    { id: 'c-ladder-tread', component: 'ladder', part: 'Ladder treads', stock: '2x6', lengthIn: null, qty: { fixed: 3 },
      source: 'johnny', needsJohnny: true, note: '3 treads, tops at 7", 14", 21". The platform at 28" is the 4th step. Ladder 21" outside on Dana; tread length depends on side thickness.' },
    { id: 'c-bar-ledger', component: 'monkeybars', part: 'Monkey bar ledgers', stock: '2x6', lengthIn: null, qty: { fixed: 2 },
      source: 'johnny', note: 'Bar run plus one more joist past each end bar. With joists 16" apart, plan on the bar run + about 32" and trim so each end lands on a joist. A 10 ft bar run usually means 12 ft boards. Full room length looks best.' },
    { id: 'c-climb', component: 'climbingwall', part: 'Climbing panels', stock: '3/4" ply', lengthIn: 96, qty: { byPit: { '4x8': 2, '5x10': 3 } },
      source: 'sheet', note: 'Use full sheets where you can. Put seams on a stud.' },
    { id: 'c-net-ledger', component: 'ropenet', part: 'Net ledger(s)', stock: '2x6', lengthIn: null, qty: { fixed: 2 },
      source: 'johnny', needsJohnny: true, note: 'Lay out the net loops first (about 9" apart on Dana) so anchors do not land on a screw.' },
    { id: 'c-club-wall', component: 'clubhouse', part: 'Clubhouse walls', stock: '1/2" ply', lengthIn: 48, qty: { fixed: 4 },
      source: 'claude-proposed', needsJohnny: true, note: '48" x 48" panels, two per sheet. Door and window sizes not set.' }
  ],

  /* ---------- tools ---------- */
  tools: [
    { id: 't-saw', name: 'Circular saw (or table saw)', component: 'all' },
    { id: 't-miter', name: 'Miter saw', component: 'all', note: 'Not required. Johnny cut ladder angles with a circular saw and a template.' },
    { id: 't-drill', name: 'Drill and impact driver', component: 'all' },
    { id: 't-level', name: '4\' level', component: 'all' },
    { id: 't-square', name: 'Speed square and tape', component: 'all' },
    { id: 't-stud', name: 'Deep-scan stud finder + small test bit (1/16")', component: 'all', note: 'Confirm every joist and stud with a pilot hole. Shavings on the bit = wood.' },
    { id: 't-router', name: 'Router with 1/4" roundover bit', component: 'platform' },
    { id: 't-brad', name: 'Brad nailer', component: 'platform' },
    { id: 't-bradpoint', name: '7/16" brad-point bit', component: 'climbingwall', source: 'claude-proposed', note: 'Standard hole for 3/8" climbing t-nuts. Test-fit one t-nut in scrap first.' },
    { id: 't-jig', name: '2x4 drilling block with a square 7/16" hole + sacrificial sheet under the panel', component: 'climbingwall', source: 'claude-proposed' },
    { id: 't-hammer', name: 'Hammer and a wood block (set t-nuts by hand, not with a drill)', component: 'climbingwall', source: 'claude-proposed' },
    { id: 't-golftees', name: 'Golf tees (plug every t-nut while painting/moving)', component: 'climbingwall', source: 'claude-proposed' },
    { id: 't-rotary', name: 'Rotary hammer (block walls only)', component: 'climbingwall', when: { wallType: 'furring' }, source: 'claude-proposed' },
    { id: 't-stapler', name: 'Staple gun (velcro to plywood)', component: 'pads' },
    { id: 't-hepa', name: 'Shop vac with HEPA bags, plastic sheeting', component: 'all' }
  ],

  /* ---------- safety rules ---------- */
  safety: [
    { id: 's-joists', title: 'Hang from joists only', source: 'claude-proposed',
      body: 'Monkey bars and anything you hang from go into ceiling joists through a 2x6 ledger. Never into drywall alone. Never flanges or plates bearing on drywall with nothing behind.' },
    { id: 's-joist-routes', title: 'Joists across the bar run vs. along it', source: 'claude-proposed',
      body: 'Across (perpendicular): the two bar ledgers cross five or six joists. Two structural screws into every joist crossed. No blocking. Along (parallel): put two or three 2x6 cross-ledgers flat across the joists first, screwed into every joist, then the bar ledgers on top. Costs about 1 1/2" of headroom. Check direction by pulling a recessed light. Do not guess.' },
    { id: 's-dropped-ceiling', title: 'Ceiling with a gap or purlins', source: 'claude-proposed',
      body: 'If the drywall is not tight to the joists (strapping, purlins or a dropped ceiling), never bridge the gap with longer screws. Open a strip of drywall, fill the gap with solid blocking screwed into every joist, then hang the ledger. Ask if unsure.' },
    { id: 's-walls', title: 'Find out what is behind the wall', source: 'claude-proposed',
      body: 'Studs: structural screws into studs. Furring on block: furring holds drywall and nothing else. Use 3/8" wedge anchors into the block webs, or build a freestanding 2x4 wall on the slab tied to the joists. Pull an outlet cover to check. A stud finder reads furring the same as studs.' },
    { id: 's-rack', title: 'Rack test before the skins go on', source: 'claude-proposed',
      body: 'After the frame is landed and the corner is gusseted, get on it and shove hard both ways. Fix any movement now. Once the plywood skin is on you cannot reach those joints again.' },
    { id: 's-hangers', title: 'Fill every hanger hole', source: 'claude-proposed',
      body: 'Simpson SD screws or hanger nails only. Deck and drywall screws are hardened and can snap.' },
    { id: 's-pads-drops', title: 'Pads under every drop', source: 'johnny',
      body: 'Rated matting or foam under everything a kid can climb or hang from. The platform edge facing the pit gets the corner pad. Nowhere a kid can land on bare wood.' },
    { id: 's-pits-drops', title: 'Pits go only where the drops are', source: 'johnny',
      body: 'The foam pit sits under the bars and next to the jump-off edge. Not everywhere. Every climbing element should empty into the pit.' },
    { id: 's-bars-start', title: 'First bar just past the platform', source: 'claude-proposed',
      body: 'First rung not directly over the platform, and no more than 10" out from it. Rungs 9" to 12" apart (11" on Dana). The bars do not run past the pit onto open floor.' },
    { id: 's-gaps', title: 'No head traps', source: 'claude-proposed',
      body: 'No rigid opening between 3 1/2" and 9" anywhere: balusters, ladder sides, gaps between deck and wall. Keep baluster gaps 3" to 3 3/16". Check again after the foam is in, it presses outward.' },
    { id: 's-net', title: 'Rope net openings', source: 'claude-proposed',
      body: 'Net openings must measure under 17" or over 28" around. Tension the net as you hang it. A slack net sags into the danger size under load.' },
    { id: 's-rails', title: 'Rails on open edges', source: 'claude-proposed',
      body: 'Edges facing open floor get a railing. Edges facing the pit stay open as jump-off points. Say that out loud in your house rules. For kids 2-5, platforms over 20" need a rail; for 5-12, over 30".' },
    { id: 's-supervision', title: 'Supervision', source: 'johnny',
      body: 'Write down weight limits, age range and supervision rules and keep them by the room. The bars are sized for the older kid; spot younger ones.', needsJohnny: true,
      question: 'What weight limit and age range do you hand over?' },
    { id: 's-inspect', title: 'Monthly inspection', source: null, needsJohnny: true,
      body: 'Check holds, rungs, ledger screws, net knots and pad velcro on a schedule.',
      question: 'Is monthly right? What is your checklist? (Dana handover: re-torque holds, hang on every rung, check gaps and net openings.)' },
    { id: 's-utilities', title: 'Keep clear of utilities', source: 'claude-proposed',
      body: 'Working smoke detector in the basement. Keep the pit clear of the furnace, water heater and electrical panel. Check for wiring before driving long screws near ceiling lights.' }
  ],

  /* ---------- prime / finish-first plan ---------- */
  finishPlan: [
    { id: 'f-flat', source: 'claude-proposed', body: 'Prefinish framing and panels flat on horses in the shop before assembly. Sand, one coat, both faces. It is the biggest time saver on the job and beats painting inside a tunnel on your back.' },
    { id: 'f-climb', source: 'johnny', body: 'Climbing wall order: cut, drill the t-nut holes, finish (2 coats satin clear, or prime and paint), set t-nuts from the back, hang, holds last. Plug t-nuts with golf tees if anything goes on after they are set.' },
    { id: 'f-tg', source: 'johnny', body: 'Tongue-and-groove: prime three sides (face, tongue, groove) before install, so seams that open in winter do not show raw wood.' },
    { id: 'f-cheap-ply', source: 'johnny', body: 'Use cheaper plywood for platform decks. The pad covers them. Save finished birch for faces people see.' },
    { id: 'f-dust', source: 'claude-proposed', body: 'Finish all dusty work before pads and foam go in. Foam and vinyl hold sawdust.' },
    { id: 'f-paint-order', source: 'claude-proposed', body: 'Clubhouse interior paint goes on before carpet and trim.' },
    { id: 'f-lowvoc', source: 'johnny', body: 'Low-VOC or zero-VOC primer and paint throughout.' }
  ],

  /* ---------- permits (Michigan) ---------- */
  permits: {
    source: 'claude-proposed',
    body: 'Michigan\'s list of work that needs no permit is narrow: painting, flooring, cabinets and similar finish work. Framing a new wall is an alteration and needs a permit. Play structures can be read either way. Call your local building department before you start and ask: "Interior play structures and a climbing wall, no electrical or plumbing changes. Does this need a permit?" A basement playroom is not a sleeping room, so one egress window anywhere in the basement usually covers it. Keep the path to it clear.',
    note: 'From the "Playroom design permits" chat (Oct 2026). Johnny to confirm the wording for a DIY homeowner.',
    needsJohnny: true
  },

  /* ---------- ordering lead times ---------- */
  leadTimes: [
    { id: 'lt-foam', source: 'claude-proposed', body: 'Order foam first. It needs 2-4 days to expand after it arrives.' },
    { id: 'lt-pads', source: 'johnny', body: 'Pads and the landing mat are made to order and take 4-5 weeks. Text me your plan the day you decide to build, before you buy lumber.' }
  ]
};
