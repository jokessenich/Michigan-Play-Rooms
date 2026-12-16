// POST /api/render
// Makes a concept render of a Michigan Playrooms build: in the customer's own room when they send a
// photo of it, otherwise in a typical finished basement. An optional inspiration photo guides the feel.
// Needs the OPENAI_API_KEY environment variable, set in the Vercel dashboard.
// Saves the room photo, inspiration photo and render to Vercel Blob (BLOB_READ_WRITE_TOKEN) so Johnny can see them;
// the links go back to the page, which emails them to him through Formspree. Saving never blocks a render.
// Optional: OPENAI_IMAGE_MODEL (tried first), RENDER_QUALITY (low | medium | high, default medium).
// OpenAI retires image models now and then, so if one is gone the next model in MODELS is tried.

const LAYOUTS = {
  single: 'a "single run" along the back wall: a raised birch platform about 4 feet high with a wood railing and a ladder, a cozy padded nook under the platform, a floor-level foam pit with a padded rim right beside it, a climbing wall with holds on the wall behind the pit, a freestanding rope cargo net panel in a birch frame at the end of the pit, and birch monkey bars hung from the ceiling over the pit',
  lshape: 'an L-shaped raised birch deck about 4 feet high with padded tops and a short wood railing, wrapping around a foam pit that is set into the deck so the pit is level with the deck top, a ladder up the front, a cozy padded nook under one end, a climbing wall with holds on the wall behind the pit, a freestanding rope cargo net panel in a birch frame at the end, and birch monkey bars hung from the ceiling over the pit',
  double: 'a two-story birch clubhouse at one end with vertical board siding, framed windows and a doorway, sitting above a cozy padded nook, next to a raised birch deck with padded tops and a foam pit set into it, a rounded crawl tunnel through the base of the deck, a ladder, a climbing wall with holds behind the pit, a freestanding rope cargo net panel in a birch frame, and birch monkey bars hung from the ceiling over the pit',
  twinclub: 'two birch clubhouses, one at each end, with vertical board siding, framed windows and doorways, connected high up by a hanging rope-net tunnel bridge that spans over a raised birch deck with padded tops and a foam pit set into it, ladders up into each clubhouse, a rounded crawl tunnel through the base of the deck, a cozy padded nook under one clubhouse, and a climbing wall with holds on the wall behind the pit'
};
const LINES = {
  clean: 'Clean, simple shapes: straight lines, square and rectangular openings with softly rounded corners, crisp edges, and a calm mural with straight horizon lines.',
  arches: 'Soft arched shapes: tall arched doorways and arched windows trimmed in a contrasting color, rounded top corners on the structure, and gently wavy lines in the mural.',
  flowing: 'Curvy, flowing shapes: a wavy, swooping roofline, round porthole windows, curved deck edges and a curved foam pit rim, arched tunnel openings, and swirling, flowing lines in the mural.',
  geometric: 'Playful geometric shapes: peaked roof lines, triangle and pentagon-shaped windows and doorways, angled tunnel openings, and bold angular shapes in the mural.'
};
const LOOKS = {
  coastal: 'Mural and colors: soft layered hills painted in light, medium and deep blue across the walls on a cream background, with one big golden-yellow sun. Navy and blue padding, foam cubes in navy, light blue and cream, monkey bar rungs alternating blue and yellow, climbing holds in navy, yellow and cream.',
  peaks: 'Mural and colors: crisp snow-capped mountain peaks in navy, teal, periwinkle, lavender and pink under a dusky blue sky with small white stars, a few pine trees. Bright turquoise padding, foam cubes in purple, pink, navy and yellow, climbing holds in navy, lavender and pink.',
  ribbons: 'Mural and colors: bold rainbow ribbons in blue, yellow, orange, red and purple sweeping across the walls and up onto the ceiling on a white background. Lavender padding, foam cubes in bright rainbow colors, rainbow-colored climbing holds.',
  forest: 'Mural and colors: soft layered mountains in sage and forest green with pine trees and a warm orange sun, on a cream background. Forest green padding, foam cubes in sage green and cream, climbing holds in bright mixed colors.',
  lake: 'Mural and colors: a vintage Michigan lake scene, a calm slate-blue lake with a wooden dock, a sandy shoreline, rolling green hills and dark green pine trees, on a cream sky. Slate blue padding, foam cubes in slate blue and cream, climbing holds in blue, green and cream.',
  pony: 'Mural and colors: a soft pastel rainbow arch in pink, yellow, lavender and mint over gentle green hills with wildflowers and a few galloping horses, on a cream background. Lavender padding, pastel foam cubes in pink, yellow, mint and lavender, monkey bar rungs in pastel pink, yellow and lavender.'
};

let blobPut = null;
try { blobPut = require('@vercel/blob').put; } catch (e) { console.error('blob package missing', e && e.message); }

function slug(v) {
  return String(v || 'visitor').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'visitor';
}

// Upload one JPEG; resolves to its public URL, or null if saving is off or fails.
async function saveJpeg(path, buf) {
  if (!buf || !blobPut || !process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const r = await Promise.race([
      blobPut(path, buf, { access: 'public', addRandomSuffix: true, contentType: 'image/jpeg' }),
      new Promise((_, no) => setTimeout(() => no(new Error('blob timeout')), 20000))
    ]);
    return (r && r.url) || null;
  } catch (e) { console.error('blob save failed', path, e && e.message); return null; }
}

const ALLOWED_HOSTS = ['michiganplayrooms.com', 'www.michiganplayrooms.com', 'localhost', '127.0.0.1'];
const hits = new Map(); // best-effort limit per server instance

function allowedOrigin(req) {
  const o = req.headers.origin || req.headers.referer || '';
  if (!o) return false;
  try {
    const h = new URL(o).hostname;
    return ALLOWED_HOSTS.includes(h) || /^michigan-play-rooms[a-z0-9-]*\.vercel\.app$/.test(h);
  } catch (_) { return false; }
}

function tooMany(ip) {
  const now = Date.now(), hour = 3600e3;
  const list = (hits.get(ip) || []).filter(t => now - t < hour);
  if (list.length >= 4) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list);
  return false;
}

const STYLE_TAIL = [
  'Materials: birch plywood and solid wood with a clear finish, padded vinyl, natural rope. Everything looks safe, solid and professionally built.',
  'Photorealistic interior photograph, like a feature in a design magazine. No people, no text, no logos, no watermarks.'
];
const INSPO = 'The last attached image is an inspiration photo the family likes. Borrow its general feel and any standout ideas, but stick to the chosen layout, shapes and colors, and do not copy it exactly.';

function buildPrompt(c, hasRoom, hasInspo) {
  const parts = hasRoom ? [
    'Edit the first attached photo of a real room. Keep the room itself exactly as it is: the same walls, windows, doors, ceiling height, ceiling details, floor, lighting and camera angle. Do not move or resize the room.',
    `Add a custom-built indoor children's play structure, made by a skilled carpenter and scaled realistically to this room (assume an 8-foot ceiling, adjust to what the photo shows): ${LAYOUTS[c.layout]}.`
  ] : [
    'Create a photo of a finished basement playroom in a typical Michigan home: an 8-foot ceiling with recessed lights, one small basement window, light carpet and warm white walls, shot from the doorway at adult eye level with a wide-angle lens.',
    `In it is a custom-built indoor children's play structure, made by a skilled carpenter and scaled realistically to the room: ${LAYOUTS[c.layout]}.`
  ];
  parts.push(LINES[c.lines], LOOKS[c.look]);
  if (hasInspo) parts.push(INSPO);
  return parts.concat(STYLE_TAIL).join(' ');
}

const MODELS = [...new Set([process.env.OPENAI_IMAGE_MODEL, 'gpt-image-2.5-sunburst', 'gpt-image-2.6-sunburst', 'gpt-image-2.5-flare'].filter(Boolean))];
function modelGone(out) {
  return !out.ok && (out.status === 400 || out.status === 404) && /model/i.test(JSON.stringify(out.j)) && /does not exist|not found|invalid_value|deprecated|shut down/i.test(JSON.stringify(out.j));
}

function quality() {
  return ['low', 'medium', 'high'].includes(process.env.RENDER_QUALITY) ? process.env.RENDER_QUALITY : 'medium';
}

async function callEdits(key, model, prompt, images) {
  const form = new FormData();
  form.append('model', model);
  images.forEach((buf, i) => form.append(images.length > 1 ? 'image[]' : 'image', new Blob([buf], { type: 'image/jpeg' }), `img${i}.jpg`));
  form.append('prompt', prompt);
  form.append('size', '1536x1024');
  form.append('quality', quality());
  form.append('output_format', 'jpeg');
  form.append('output_compression', '85');
  const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

async function callGenerate(key, model, prompt) {
  const r = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, size: '1536x1024', quality: quality(), output_format: 'jpeg', output_compression: 85, n: 1 })
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

function readJpeg(v) {
  if (!v) return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(v));
  if (!m) return false;
  const buf = Buffer.from(m[1], 'base64');
  return buf.length < 5e3 || buf.length > 3.2e6 ? false : buf;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST.' }); return; }
  if (!allowedOrigin(req)) { res.status(403).json({ error: 'Not allowed.' }); return; }

  const key = process.env.OPENAI_API_KEY;
  if (!key) { res.status(503).json({ error: 'The render tool isn’t switched on yet.' }); return; }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) { res.status(429).json({ error: 'That’s a lot of renders for one hour. Try again later, or text (734) 249-8126.' }); return; }

  const b = req.body || {};
  if (b.website) { res.status(400).json({ error: 'Bad request.' }); return; } // honeypot
  const c = { layout: b.layout, lines: b.lines, look: b.look };
  if (!LAYOUTS[c.layout] || !LINES[c.lines] || !LOOKS[c.look]) {
    res.status(400).json({ error: 'Pick a room you love, the shapes you like and a setup first.' }); return;
  }
  const room = readJpeg(b.photo), inspo = readJpeg(b.inspo);
  if (room === false || inspo === false) { res.status(400).json({ error: 'One of those photos is too small or too large. Try another one.' }); return; }

  const folder = `visualizer/${new Date().toISOString().slice(0, 10)}/${slug(b.who)}`;
  const photosSaved = Promise.all([saveJpeg(`${folder}/room.jpg`, room), saveJpeg(`${folder}/inspiration.jpg`, inspo)]);
  const saved = async (renderBuf) => {
    const [roomUrl, inspoUrl] = await photosSaved;
    const renderUrl = renderBuf ? await saveJpeg(`${folder}/render.jpg`, renderBuf) : null;
    return { room: roomUrl, inspo: inspoUrl, render: renderUrl };
  };

  const prompt = buildPrompt(c, !!room, !!inspo);
  const images = [room, inspo].filter(Boolean);
  try {
    let out;
    for (const model of MODELS) {
      out = images.length ? await callEdits(key, model, prompt, images) : await callGenerate(key, model, prompt);
      if (!modelGone(out)) break;
      console.error('model unavailable, trying next', model, JSON.stringify(out.j).slice(0, 200));
    }
    const b64 = out.ok && out.j && out.j.data && out.j.data[0] && out.j.data[0].b64_json;
    if (!b64) {
      console.error('render failed', out.status, JSON.stringify(out.j).slice(0, 500));
      const blocked = out.status === 400 && /safety|moderation/i.test(JSON.stringify(out.j));
      res.status(502).json({ error: blocked ? 'That photo couldn’t be used. Try a photo of just the empty room.' : 'The render didn’t come through. Try again in a minute.', saved: await saved(null) });
      return;
    }
    res.status(200).json({ image: `data:image/jpeg;base64,${b64}`, saved: await saved(Buffer.from(b64, 'base64')) });
  } catch (e) {
    console.error('render error', e && e.message);
    res.status(502).json({ error: 'The render didn’t come through. Try again in a minute.', saved: await saved(null).catch(() => null) });
  }
};
