# michiganplayrooms.com

Single-page site for Michigan Playrooms — custom indoor play structures, Ann Arbor MI.
A division of Kessenich Carpentry.

No build step, no dependencies. One HTML file plus images.

```
index.html          the home page — markup, styles and script
services.html       services & pricing page (Design $2,000 / Design + Build from $9,000)
design.html         "See it in your room": photo + style picks -> AI concept render + starting price
api/render.js       Vercel function behind design.html (calls OpenAI image edits)
vercel.json         gives the render function up to 120 seconds
img/
  playroom-hero.jpg   hero photo, my basement
  build-*.jpg         client build: finished room (video poster) + 4 progress shots
  concept.jpg         design concept render (labelled as such on the page)
  mark.png            logo mark, transparent
  logo-lockup.png     full logo, transparent
  favicon.png         browser tab / home screen icon
```

## Deploying

Drag the folder into Netlify, Vercel or Cloudflare Pages. Point
michiganplayrooms.com at it. Nothing to configure.

To preview locally:

```
python3 -m http.server 8000
```

then open http://localhost:8000

## Editing

**Build slots.** Search `EDIT THESE TWO LINES` in index.html. Update the season, the
count, and the filled bars as jobs book. Keep it true.

**Prices.** Search `most rooms start around` in index.html, and the prices in services.html.

**Form.** Posts to Formspree at `xjyvegab`. Search `var ENDPOINT` to change it.
Fields are name, city, email, phone.

**Colours.** All in `:root` at the top of the stylesheet.
Ground `--cream`, accent `--glow`, plus six climbing-hold colours `--h1c` to `--h6c`.

**Type.** Archivo Expanded for display, Karla for body, loaded from Google Fonts.
`font-picker.html` in the project history has alternatives if you want to change it.

## Notes

- `concept.jpg` is a design render, not a finished build, and is captioned that way
  on the page. Swap it for a real photo once a job is complete.
- The logo is raster. Get a vector version from the designer before ordering any
  signage, decals or shirts.
- The drawing in the How It Works section is an SVG drawn inline — no image file.
  Edit the geometry constants at the top of the `<svg>` block if the standard
  layout changes.

## Render tool (design.html)

Customers upload a room photo, pick a setup, curvy/straight, theme and colors, and leave
name + email. The lead goes to Formspree first (subject "Render tool lead"), then
`/api/render` sends the photo to OpenAI and shows the concept render with a starting price.

**Switching it on:** in Vercel > Project > Settings > Environment Variables, add
`OPENAI_API_KEY` (Production), then redeploy. Until then the page says it isn't switched on yet.
Set a monthly spending limit in the OpenAI dashboard.

Optional variables: `OPENAI_IMAGE_MODEL` (default `gpt-image-1`) and `RENDER_QUALITY`
(`low` / `medium` / `high`, default `medium`).

Limits: 3 renders per browser per day, about 4 per hour per IP address, and the function only
answers requests from michiganplayrooms.com.

**Starting prices** on the page are in `FROM` and the layout cards in design.html.
