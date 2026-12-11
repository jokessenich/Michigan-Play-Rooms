/* Michigan Playrooms DIY build guide — build steps.
 * window.GUIDE_STEPS: one entry per step, in build order.
 * component: a components[].id from spec.js, or 'all'.
 * source: 'johnny' | 'sheet' | 'site' | 'claude-proposed' (see spec.js header).
 * needsJohnny:true = show the amber "Johnny to confirm" tag.
 * Optional `when` limits a step to an input value, e.g. {joists:'parallel'}.
 * Optional `diagram`: an id (or list) from guide/diagrams.js, drawn to scale from the current plan.
 */
window.GUIDE_SECTIONS = [
  { id: 'prep', name: 'Prep and layout' },
  { id: 'order', name: 'Order materials' },
  { id: 'shop', name: 'Shop: build the parts flat' },
  { id: 'ledgers', name: 'Ledgers' },
  { id: 'platform', name: 'Platform' },
  { id: 'monkeybars', name: 'Monkey bars' },
  { id: 'clubhouse', name: 'Clubhouse' },
  { id: 'climbing', name: 'Climbing wall and rope' },
  { id: 'pit', name: 'Foam pit and pads' },
  { id: 'finish', name: 'Finish and check' }
];

window.GUIDE_STEPS = [
  /* ---------- PREP ---------- */
  { id: 'p1', section: 'prep', component: 'all', title: 'Check what is behind the walls', source: 'johnny',
    body: '<p>Pull an outlet cover and measure. About 3 1/2" of hollow is studs. About 3/4" then concrete is furring on block.</p><p>Do not trust a stud finder for this. Furring reads the same.</p>',
    warn: 'Furring holds drywall and nothing else. A climbing wall or ledger on furring alone will pull off.' },
  { id: 'p2', section: 'prep', component: 'monkeybars', title: 'Find the joist direction', source: 'johnny',
    body: '<p>Look up in an unfinished part of the basement, or pull one recessed light and look through the hole. You will also see where the wiring runs.</p><p>Mark joist centers with tape. Confirm each one with a 1/16" pilot hole.</p>' },
  { id: 'p3', section: 'prep', component: 'all', title: 'Measure the room and the stairwell', source: 'johnny',
    body: '<p>Wall to wall, ceiling height in a few spots, outlets, registers and the door. Measure the stairwell width and turns so long boards and the landing mat fit down.</p>' },
  { id: 'p4', photo: '/img/build-layout.jpg', section: 'prep', component: 'all', title: 'Lay out the pit where the drops are', source: 'johnny',
    body: '<p>Put the pit under the monkey bars and next to the platform edge kids jump from. Every climbing element should empty into it. Tape the pit, platform and climbing wall on the floor.</p>' },
  { id: 'p5', section: 'prep', component: 'all', title: 'Call your building department', source: 'johnny',
    body: '<p>Rules vary by city and state. Ask: "Interior play structures and a climbing wall, no electrical or plumbing changes. Does this need a permit?" In Michigan, framing a new wall usually does.</p>' },

  /* ---------- ORDER ---------- */
  { id: 'o1', section: 'order', component: 'foampit', title: 'Order foam cubes', source: 'johnny',
    body: '<p>Order the cube set for your pit size from the Michigan Playrooms foam page. Foam needs 2-4 days to expand after it arrives, so it should land before build day.</p>' },
  { id: 'o2', section: 'order', component: 'pads', title: 'Order pads and the landing mat', source: 'johnny',
    body: '<p>Pads and mats are made to your sizes and take 4-5 weeks. Use the "Get a quote" button in your shopping list to text me your plan. Pick your vinyl color.</p>' },
  { id: 'o3', section: 'order', component: 'all', title: 'Order holds, t-nuts, net and bars', source: 'johnny',
    body: '<p>Holds with 3/8"-16 bolts to match the t-nuts. Net with its anchors. Purife monkey bars, the higher weight-rated sets only. The screws in the box go into the ledgers.</p>' },
  { id: 'o4', section: 'order', component: 'all', title: 'Buy lumber', source: 'johnny',
    body: '<p>Pick the straightest 2x6s in the stack. Put a tape on long boards before loading them. Ask the store to rip deck sheets if your layout needs it.</p>' },

  /* ---------- SHOP ---------- */
  { id: 's1', section: 'shop', component: 'platform', title: 'Cut and prefinish the framing flat', source: 'johnny',
    body: '<p>Cut rims, posts and joists. Sand and give everything one coat while it is flat on horses.</p>' },
  { id: 's2', diagram: 'platform-plan', photo: '/img/build-joists.jpg', section: 'shop', component: 'platform', title: 'Hangers on the rims, then joists', source: 'johnny',
    body: '<p>Mark 16" on center from the corner end, not each board\'s own end. Nail the hangers on with the rims laid flat. Cut one joist, test it in a hanger, then cut the rest off a stop block.</p>',
    warn: 'Fill every hanger hole with Simpson SD screws or hanger nails. Not deck or drywall screws.' },
  { id: 's3', section: 'shop', component: 'platform', title: 'Assemble each platform frame and check square', source: 'johnny',
    body: '<p>Glue and screw. Measure both diagonals. They should match.</p>' },
  { id: 's4', section: 'shop', component: 'platform', title: 'Cut deck panels and round the edges', source: 'johnny',
    body: '<p>Round every outside corner. Rout a 1/4" roundover on every exposed edge now, while you can get a router on it.</p>' },
  { id: 's5', diagram: 'climbing-panel', section: 'shop', component: 'climbingwall', title: 'Climbing panel: cut, drill, finish, t-nuts', source: 'johnny',
    body: '<p>Snap a line for every row. Drill the t-nut grid on an 8" staggered pattern with a 7/16" brad-point bit, climbing face up, scrap sheet under. Keep the first and last rows about 6" from the edge.</p><p>Finish the face: 2 coats satin clear, or prime and paint. Then hammer the t-nuts in from the back by hand, flange on the back face.</p>',
    warn: 'T-nuts must go in before the panel is hung. You cannot reach behind it later.' },
  { id: 's6', diagram: 'ladder', section: 'shop', component: 'ladder', title: 'Build the ladder', source: 'johnny',
    body: '<p>2x6 sides and treads. 60°. For a 28" platform: 3 treads with tops at 7", 14", 21". The platform is the top step. Ease the front edge of each tread.</p>' },
  { id: 's7', diagram: 'railing-panel', section: 'shop', component: 'railing', title: 'Build railing panels', source: 'johnny',
    body: '<p>Cut and finish balusters flat. Assemble each panel on the bench to the exact opening. Gaps 3" to 3 3/16". Pocket screws from the rail into the baluster.</p>' },
  { id: 's8', diagram: 'clubhouse-wall', section: 'shop', component: 'clubhouse', title: 'Build the clubhouse walls flat', source: 'johnny',
    body: '<p>Frame each wall on the bench: 2x3 studs 16" on center, top and bottom plate, 54" tall overall. Frame the openings: 18" front door, 12" wide x 20" tall windows, 30" opening to the platform. Skin the outside with 1/2" plywood, glued and screwed. Cut the openings through the skin with a jigsaw and round every corner.</p><p>Sand and finish the walls flat. Prime tongue-and-groove on three sides before it goes on.</p>' },

  /* ---------- LEDGERS ---------- */
  { id: 'l1', section: 'ledgers', component: 'all', title: 'Protect the room', source: 'johnny',
    body: '<p>Plastic down, stairs protected, shop vac with a HEPA bag ready.</p>' },
  { id: 'l2', diagram: 'wall-ledger', section: 'ledgers', component: 'platform', title: 'Platform ledgers on the wall (studs)', source: 'johnny', when: { wallType: 'studs' },
    body: '<p>2x6 ledgers on the wall where the platform meets it. GRK structural screws, two per stud, into at least two studs. Level end to end, twice. Everything after this references it.</p>' },
  { id: 'l3', diagram: 'block-wall', section: 'ledgers', component: 'all', title: 'Block wall? Build a stud wall first', source: 'johnny', when: { wallType: 'furring' },
    body: '<p>Build a new 2x4 wall in front of the block, studs 16" on center, as long as the climbing wall and ledgers need. Pressure-treated bottom plate, Tapcons into the slab every 16-24". Top plate screwed up into every ceiling joist with structural screws. If the joists run parallel to the wall, add blocking between them first so the top plate has wood to grab.</p><p>Then hang the ledgers and climbing panels on the new studs, exactly like a stud wall.</p>',
    warn: 'Anchor it at the floor AND the ceiling. A stud wall held only at the bottom will rock.' },
  { id: 'l4', section: 'ledgers', component: 'all', title: 'Not sure about the wall? Stop and check', source: 'johnny', when: { wallType: 'unknown' },
    body: '<p>Pull an outlet cover before you buy anything structural. The route for studs and the route for block are different.</p>' },

  /* ---------- PLATFORM ---------- */
  { id: 'pl1', diagram: ['platform-section', 'platform-plan'], section: 'platform', component: 'platform', title: 'Set posts', source: 'johnny',
    body: '<p>One line of posts under each rim, about 30" apart, lined up across from each other. On carpet over slab, cut a small square of carpet at each post. Hand tight for now.</p>' },
  { id: 'pl2', diagram: ['platform-section', 'platform-plan'], section: 'platform', component: 'platform', title: 'Land the frame', source: 'johnny',
    body: '<p>Rims rest on the ledgers and on the post tops. Screws through the rim into the ledger, A34 angle on the inside face. No cleats. On an L, set the leg that carries the corner first, then butt the other leg into it and gusset the corner.</p>' },
  { id: 'pl3', section: 'platform', component: 'platform', title: 'Rack test', source: 'johnny',
    body: '<p>Get on it and shove hard both ways. Fix any movement now.</p>',
    warn: 'This is the only time you can reach these joints.' },
  { id: 'pl4', section: 'platform', component: 'platform', title: 'Skins and deck', source: 'johnny',
    body: '<p>Outer skin, 1/2" plywood, screws 6" on center into every post and rim. This is the bracing. 1/2" plywood on the pit side too, for the pad velcro. Deck down, screws every 8".</p>' },
  { id: 'pl5', section: 'platform', component: 'tunnel', title: 'Cut tunnel openings', source: 'johnny',
    body: '<p>Cut openings in the outer skin after it is on, as wide and tall as the framing allows. Round the top corners and ease every cut edge.</p><p>On the standard platform (24" walkway, 19 3/4" posts) the inside of the tunnel is about 19 1/2" wide x 21 3/4" tall. Fine for small kids, tight for bigger ones.</p><p><b>Want a roomier tunnel?</b> Decide before you cut any framing. Go to a 28" walkway with 24" joists for about 23 1/2" of width, and/or 22" posts for about 24" of height (the deck ends up near 30", so the ladder gets a fourth tread). Aim for at least 22" x 24" if your kids are past preschool.</p>' },
  { id: 'pl6', diagram: 'ladder', section: 'platform', component: 'ladder', title: 'Hang the ladder', source: 'johnny',
    body: '<p>Ladder stands on the floor. At the top, a plumb cut lands flat on the rim. Two 4" structural screws per side through it into the rim.</p>' },
  { id: 'pl7', diagram: 'stairs', section: 'platform', component: 'stairs', title: 'Build the stairs', source: 'johnny',
    body: '<p>Measure floor to the top of the finished deck pad (about 28"). Divide by 4 for the riser: 7" on a standard platform. Runs are 10".</p><p>Lay out two 2x10 stringers with a framing square: 4 rises, 3 runs. Cut 1 1/2" off the bottom of each so the first step matches once the treads are on. Fasten the tops to the platform rim with A34 angles and structural screws, stringers at the outside edges. Screw 2x12 treads on, front edges rounded.</p>',
    warn: 'Every riser the same height. A short or tall step is what trips kids.' },
  { id: 'pl8', diagram: 'ramp', section: 'platform', component: 'ramps', title: 'Build the climbing ramps', source: 'johnny',
    body: '<p>30 degrees. For a 26" deck the ramp runs about 45" out and is about 52" long. Measure your deck height and adjust.</p><p>Cut two 2x4 stringers: plumb cut at the top so it sits flat on the rim, level cut at the bottom. Glue and screw the 3/4" plywood face on top. Cleats every 8", glued and screwed from underneath so no screw heads show. Fasten each stringer to the rim with two 4" structural screws.</p>',
    warn: 'Mat at the foot of the ramp. Kids slide down them.' },
  { id: 'pl9', diagram: 'railing-panel', section: 'platform', component: 'railing', title: 'Install the railing', source: 'johnny',
    body: '<p>Rails on edges that face open floor. Leave pit edges open. 2x4 posts run from the floor to the top of the rail and are screwed into a stud, either a platform post or a wall stud. Set one post, fasten the panel to it, then set the second post tight to the other end.</p>' },

  /* ---------- MONKEY BARS ---------- */
  { id: 'm1', diagram: 'monkeybar-plan-parallel', section: 'monkeybars', component: 'monkeybars', title: 'Cross-ledgers first (joists run with the bars)', source: 'johnny', when: { joists: 'parallel' },
    body: '<p>Two or three 2x6s flat on the ceiling, across the joists. Two structural screws into every joist. The bar ledgers go on top of these.</p>' },
  { id: 'm2', diagram: 'monkeybar-plan', section: 'monkeybars', component: 'monkeybars', title: 'Lay out the bars', source: 'johnny',
    body: '<p>Bars run over the pit. Rungs 11" apart. First rung just past the platform edge, not over it, and no more than 10" out.</p>' },
  { id: 'm3', diagram: 'monkeybar-plan', section: 'monkeybars', component: 'monkeybars', title: 'Assemble ledgers and rungs on the floor', source: 'johnny',
    body: '<p>Fasten the rungs to both 2x6 ledgers on the floor so it is one ladder. Lift it as a unit.</p>' },
  { id: 'm3b', section: 'monkeybars', component: 'monkeybars', title: 'Check the drywall is tight to the joists', source: 'johnny',
    body: '<p>Drill a small test hole at a joist mark. The bit should hit wood right after the drywall. If it drops through air first, or you hit strapping or a dropped ceiling, stop. The gap has to be filled with solid blocking screwed into every joist before the ledgers go up.</p><p>Not sure? Text a photo before you go further.</p>' },
  { id: 'm4', diagram: 'monkeybar-plan', section: 'monkeybars', component: 'monkeybars', title: 'Fasten into every joist', source: 'johnny',
    body: '<p>GRK RSS 1/4" x 5" structural screws into every joist the ledger crosses. Two per joist, about 2 1/2" apart. With drywall tight to the joists that leaves about 3" of thread in the joist. Mark joist centers on the ledger before you lift it and drive only on the marks.</p><p>Keep screws at least 2" away from any rung holes in the ledger.</p>',
    warn: 'Never hang bars from drywall. Never let a screw cross an air gap.' },
  { id: 'm5', section: 'monkeybars', component: 'monkeybars', title: 'Hang on every rung', source: 'johnny',
    body: '<p>An adult hangs on each rung before kids use it.</p>' },

  /* ---------- CLUBHOUSE ---------- */
  { id: 'c1', diagram: 'clubhouse-wall', section: 'clubhouse', component: 'clubhouse', title: 'Stand the walls', source: 'johnny',
    body: '<p>Set each wall on the deck. Screw the bottom plate down through the deck into the joists and rims below, two structural screws per joist. Screw the corners together and plumb each wall before the next.</p><p>Leave it open-top, or add a roof or gable front: your call. If you leave it open, cap the top of every wall with a 1x4 and round both edges. Kids grab it.</p>',
    warn: 'Window openings are 12" wide on purpose. Never build an opening between 3 1/2" and 9": a head goes through, the body does not.' },
  { id: 'c2', section: 'clubhouse', component: 'clubhouse', title: 'Skin and trim', source: 'johnny',
    body: '<p>Plywood walls. Tongue-and-groove needs backing at every corner and an expansion gap top and bottom. Paint the inside before carpet and trim.</p>' },
  { id: 'c3', section: 'clubhouse', component: 'secondlevel', title: 'Second level', source: 'johnny',
    body: '<p>Decide what goes underneath first. With a ceiling around 7 1/2 to 8 ft or higher, you can fit a ground-floor clubhouse under the upper room. Below that, make the space underneath a tunnel instead. Tape the heights on the wall and have your kids sit in both spots: you decide what headroom is acceptable on each level.</p><p>Frame the upper floor with 2x6 rims and 2x6 joists in hangers, 16" on center, and deck it with 3/4" plywood. Bear the floor on posts or the walls below, and tie it into the platform. Build walls around the upper room the same way as the clubhouse walls: 2x3 framing, 1/2" plywood. Leave room between the top of the walls and the ceiling so a kid can never get wedged there.</p><p>Get up with an exterior ladder, built like the platform ladder, through a door opening in the upper wall. An interior ladder through a floor hatch works too if you prefer it.</p>',
    warn: 'The upper room always gets walls, never an open edge.' },

  /* ---------- CLIMBING WALL & ROPE ---------- */
  { id: 'w1', diagram: 'climbing-panel', section: 'climbing', component: 'climbingwall', title: 'Hang the climbing panels (studs)', source: 'johnny', when: { wallType: 'studs' },
    body: '<p>Mark studs and snap lines. #10 x 3" construction screws (GRK R4, SPAX or similar, not drywall screws), 12" on center into every stud, 6" at the edges. Keep screws clear of t-nut holes. Lower panel first if the wall runs down behind the pit.</p>' },
  { id: 'w2', section: 'climbing', component: 'climbingwall', title: 'Hang the climbing panels (block wall)', source: 'johnny', when: { wallType: 'furring' },
    body: '<p>Hang them on the new stud wall you built, same screws and spacing as a stud wall. Never into furring.</p>' },
  { id: 'w3', section: 'climbing', component: 'ropenet', title: 'Mount the net channels', source: 'johnny',
    body: '<p>Jammar sells small mounting channels for the net. Each one takes a 1/4" lag bolt on either side, into a stud or a ceiling joist. Mark studs and joists first and lay the net out so the channels land on them. If they will not line up, fasten a 2x6 ledger across the studs or joists and lag the channels into that. 1/4" x 3" lags, pre-drilled.</p>' },
  { id: 'w4', section: 'climbing', component: 'ropenet', title: 'Hang and tension the net', source: 'johnny',
    body: '<p>Anchor top and bottom. Tension as you go, then check openings under load: under 17" or over 28" around.</p>' },
  { id: 'w5', section: 'climbing', component: 'swingrope', title: 'Hang the swinging rope', source: 'johnny',
    body: '<p>Find the center of one ceiling joist over the pit, where the rope can swing without reaching a wall, post or the monkey bars. Pre-drill and lag the swivel hanger into that joist. Clip the rope on.</p><p>How high the bottom of the rope hangs is your call. A good starting point is about a foot above the foam, so it never drags or tangles. Swing it hard by hand and check it clears everything all the way round.</p>',
    warn: 'No loops anywhere on the rope. Into the joist only, never between joists. If the drywall is not tight to the joist, block it first.' },
  { id: 'w6', section: 'climbing', component: 'climbingwall', title: 'Holds last', source: 'johnny',
    body: '<p>Pull the golf tees. Mostly big jugs for kids. Fill about two-thirds of the t-nuts so you can move holds as they grow. Tighten each one.</p>' },

  /* ---------- PIT & PADS ---------- */
  { id: 'k1', section: 'pit', component: 'foampit', title: 'Walls around the pit', source: 'johnny',
    body: '<p>No liner needed on the room walls. If your climbing wall sits beside the pit, you can run the bottom panel down to the floor behind the foam.</p>' },
  { id: 'k2', section: 'pit', component: 'foampit', title: 'Landing mat in', source: 'johnny',
    body: '<p>Landing mat flat on the floor, butted tight to all sides.</p>' },
  { id: 'k3', section: 'pit', component: 'pads', title: 'Corner pad on the platform edge', source: 'johnny',
    body: '<p>Laps onto the deck and drops down the pit face. Velcro to the pit-side plywood.</p>' },
  { id: 'k4', photo: '/img/build-pads.jpg', section: 'pit', component: 'pads', title: 'Deck pads', source: 'johnny',
    body: '<p>Heavy-duty velcro, hook side stapled to the plywood. Pads butt into the corner pad lip. No bare wood a kid can land on.</p>' },
  { id: 'k5', section: 'pit', component: 'foampit', title: 'Fill with foam', source: 'johnny',
    body: '<p>Fill an inch or two above the rim. It settles.</p>' },
  { id: 'k6', section: 'pit', component: 'floormats', title: 'Floor mats', source: 'johnny',
    body: '<p>Mats on open floor under anything kids climb that is not over the pit.</p>' },

  /* ---------- FINISH ---------- */
  { id: 'f1', section: 'finish', component: 'paint', title: 'Paint and touch up', source: 'johnny',
    body: '<p>Low-VOC paint. Touch up travel scuffs on the climbing panels.</p>' },
  { id: 'f2', section: 'finish', component: 'all', title: 'Walk every edge by hand', source: 'johnny',
    body: '<p>Ease anything sharp.</p>' },
  { id: 'f3', section: 'finish', component: 'all', title: 'Check every gap with a tape', source: 'johnny',
    body: '<p>Nothing between 3 1/2" and 9", now that the foam is pressing out.</p>' },
  { id: 'f4', section: 'finish', component: 'climbingwall', title: 'Re-tighten every hold', source: 'johnny',
    body: '<p>Then again after the first week.</p>' },
  { id: 'f5', section: 'finish', component: 'all', title: 'Write the house rules', source: 'johnny',
    body: '<p>Post them by the room. Start with: 150 lb or less per person, and under the lowest product weight rating. One kid per rung, one on the rope. Jump only into the pit. Adult nearby. Add your own.</p>' },
  { id: 'f6', photo: '/img/build-finished.jpg', section: 'finish', component: 'all', title: 'Clean up', source: 'johnny',
    body: '<p>Vacuum with the HEPA bag. Pull the plastic.</p>' }
];
