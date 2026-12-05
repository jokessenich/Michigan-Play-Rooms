// POST /api/render
// Turns a photo of a customer's room into a concept render of a Michigan Playrooms build.
// Needs the OPENAI_API_KEY environment variable, set in the Vercel dashboard.
// Optional: OPENAI_IMAGE_MODEL (default gpt-image-1), RENDER_QUALITY (low | medium | high, default medium).

const LAYOUTS = {
  single: 'a "single run" along one wall: a raised birch platform about 4 feet high with a wood railing and a ladder, a foam pit with a padded rim right beside it, a climbing wall with colorful holds, a rope cargo net and monkey bars overhead',
  twin: 'a "twin platform" build: a raised birch platform on each side of a foam pit with padded rims, a climbing ramp up to each platform, a climbing wall with holds behind the pit, a rope cargo net and monkey bars overhead',
  lshape: 'an L-shaped raised birch platform about 4 feet high with a wood railing, wrapping two walls around a large foam pit with padded rims, stairs up to the platform, an arched tunnel under the platform, monkey bars overhead, a rope cargo net and a climbing wall with holds',
  double: 'a "double decker": a raised birch platform along one wall with a two-story clubhouse at one end (a lower room with a door and an upper room with windows), stairs, a foam pit with padded rims beside it, monkey bars over the pit, a climbing wall with holds and a rope cargo net',
  lclub: 'an L-shaped raised birch platform with a wood railing and a small clubhouse with windows built on top of it, ladders, an arched tunnel under the platform, a large foam pit with padded rims, monkey bars, a rope cargo net and a climbing wall with holds',
  notsure: 'a raised birch platform with a wood railing, a foam pit with padded rims, a climbing wall with holds, a rope cargo net and monkey bars, arranged to fit this particular room as well as possible'
};
const LINES = {
  curvy: 'Soft, curvy design language: arched openings, rounded corners and wavy, flowing shapes in the painted mural.',
  straight: 'Clean, straight design language: square openings, crisp edges and bold geometric shapes in the painted mural.'
};
const THEMES = {
  lake: 'Michigan lake cottage theme: horizontal shiplap on the platform and clubhouse faces, and a hand-painted mural of a calm lake, a wooden dock and pine trees.',
  beach: 'Lake Michigan beach house theme: vertical board-and-batten faces, and a hand-painted mural of sand dunes, beach grass and a lighthouse.',
  mountain: 'Mountain cabin theme: warm wood faces, and a hand-painted mural of layered mountains and pine trees.',
  rainbow: 'Rainbow theme: a large hand-painted mural of bold concentric rainbow arches.',
  house: 'Little house theme: the structure has a cottage front with a peaked roofline, a little front door and window boxes, and a simple hand-painted sky mural.'
};
const PALETTES = {
  forest: 'deep forest green, sage green, warm amber and cream',
  lake: 'navy, lake blue, sky blue, sand and white',
  sunset: 'coral, tangerine, golden yellow, blush pink and cream',
  bright: 'bright red, orange, yellow, green, blue and purple on white',
  neutral: 'oatmeal, warm white, sage and a terracotta accent with natural birch'
};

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

function buildPrompt(c) {
  return [
    'Edit this photo of a real room. Keep the room itself exactly as it is: the same walls, windows, doors, ceiling height, ceiling details, floor, lighting and camera angle. Do not move or resize the room.',
    `Add a custom-built indoor children's play structure, made by a skilled carpenter and scaled realistically to this room (assume an 8-foot ceiling, adjust to what the photo shows): ${LAYOUTS[c.layout]}.`,
    LINES[c.lines],
    THEMES[c.theme],
    `Color palette: ${PALETTES[c.colors]}. Use it for the mural paint, the vinyl padding, the foam cubes and the climbing holds.`,
    'Materials: birch plywood and solid wood with a clear finish, padded vinyl, natural rope. Everything looks safe, solid and professionally built.',
    'Photorealistic interior photograph, like a feature in a design magazine. No people, no text, no logos, no watermarks.'
  ].join(' ');
}

async function callOpenAI(key, prompt, imgBuf, withFidelity) {
  const form = new FormData();
  form.append('model', process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1');
  form.append('image', new Blob([imgBuf], { type: 'image/jpeg' }), 'room.jpg');
  form.append('prompt', prompt);
  form.append('size', '1536x1024');
  form.append('quality', ['low', 'medium', 'high'].includes(process.env.RENDER_QUALITY) ? process.env.RENDER_QUALITY : 'medium');
  form.append('output_format', 'jpeg');
  form.append('output_compression', '85');
  if (withFidelity) form.append('input_fidelity', 'high');
  const r = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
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
  const c = { layout: b.layout, lines: b.lines, theme: b.theme, colors: b.colors };
  if (!LAYOUTS[c.layout] || !LINES[c.lines] || !THEMES[c.theme] || !PALETTES[c.colors]) {
    res.status(400).json({ error: 'Pick a layout, a style, a theme and colors first.' }); return;
  }
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.photo || ''));
  if (!m) { res.status(400).json({ error: 'Add a photo of your room first.' }); return; }
  const imgBuf = Buffer.from(m[1], 'base64');
  if (imgBuf.length < 5e3 || imgBuf.length > 3.2e6) { res.status(400).json({ error: 'That photo is too small or too large. Try another one.' }); return; }

  const prompt = buildPrompt(c);
  try {
    let out = await callOpenAI(key, prompt, imgBuf, true);
    if (!out.ok && out.status === 400 && /input_fidelity/i.test(JSON.stringify(out.j))) {
      out = await callOpenAI(key, prompt, imgBuf, false);
    }
    const b64 = out.ok && out.j && out.j.data && out.j.data[0] && out.j.data[0].b64_json;
    if (!b64) {
      console.error('render failed', out.status, JSON.stringify(out.j).slice(0, 500));
      const blocked = out.status === 400 && /safety|moderation/i.test(JSON.stringify(out.j));
      res.status(502).json({ error: blocked ? 'That photo couldn’t be used. Try a photo of just the empty room.' : 'The render didn’t come through. Try again in a minute.' });
      return;
    }
    res.status(200).json({ image: `data:image/jpeg;base64,${b64}` });
  } catch (e) {
    console.error('render error', e && e.message);
    res.status(502).json({ error: 'The render didn’t come through. Try again in a minute.' });
  }
};
