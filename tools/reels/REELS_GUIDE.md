# Daily Instagram reels: rules for the automated run

Every evening the scheduled run makes **1 reel for tomorrow at 11:11 Toronto** (16:11Z in winter/EST, 15:11Z in summer/EDT),
ready by 19:30 so the owner can check it at night. If tomorrow already has a Scheduled reel, the run makes nothing.
New reels are added to `public/reels/queue.json`. The owner's Mac posts each one when its time comes, unless the owner marked it
**Removed** in the Lead Tracker "Reel Queue" tab or paused posting.

## Audiences (rotate: never the same audience two days in a row, at least 4 different ones per 7 days)
- **IndusEye RS3** (`"product": "rs3"`): car washes & detailers, window/entry door/patio door manufacturers and installers,
  construction sites, realtors, jewellery shops, fleet bays and industrial docks.
- **POS + payments, powered by Helcim** (`"product": "pos"`): any retail shop. At most 2 POS reels per 7 days, never two days in a row.

## Topics: from this week's trends (last 7 days)
Research with web search before writing (news, trade columns, Reddit/LinkedIn/Instagram/TikTok trend round-ups, Canadian/GTA news):
weather (freeze-thaw, snow, salt season), retail theft and break-in news, construction site theft, holiday rush, card-fee news,
car-wash season, a popular meme *format* or hook ("POV:", "Nobody: / Your photo eye:", "Things that live rent-free…").
Each reel needs one clear link from the trend to the product. Put the source URL(s) in `"sources"`.

Allowed: original text and visuals using a trend's format. **Not allowed:** meme images, video clips, logos, characters, song
lyrics or trending audio from others; real people's names or faces; naming or mocking competitors; politics or tragedies
(no "after the shooting/fire…" hooks); fake news or statistics.

## Facts: only these (anything else is banned)
- RS3: 24 GHz FMCW radar + infrared sensor + HD camera; drives a 1,000 lb mag-lock; wires into standard relays and PLCs;
  ESP32-S3 controller, 10A relay; built in the GTA with local parts and engineering support; 30-day on-site pilot.
- RS3 field results, always with their attribution in the `source` line:
  34-bay car wash: 99.98% detection under heavy foam, zero false stops; 18-bay logistics: 4.2 min faster;
  fleet depot perimeter gate: zero misfires down to −35°C.
- **Never** an RS3 price. Never "$1.1M+", never customer testimonials or quotes, never "guaranteed" results for RS3.
- POS: hardware $1,199 one-time; software $599 one-time or $49.92/month for 12 months; payments powered by Helcim;
  Interac debit from 9¢ (12¢ tap); credit at interchange-plus; accepts tap, chip, Apple Pay, Google Pay;
  with hardware + software: 1 year hardware replacement + software support.
- POS crypto: the POS also accepts crypto through 22.Automations' own crypto checkout (Helcim handles card payments
  only, never say Helcim processes crypto). Allowed wording: "accepts crypto", "a POS from an Ontario team that also
  takes crypto". Never "the only one in Ontario", "first", "only" or any other exclusivity claim. Never name a coin,
  network, fee or settlement time for crypto (none confirmed yet).
- A number from the news may appear only in a `stat` scene with its source (publisher + year) on screen and the URL in `sources`.
- No fake urgency ("only 2 left", "ends tonight").

## Spec format (`tools/reels/specs/<id>.json`)
`id` = `YYYY-MM-DD-short-slug` (the publish date). Fields: `product`, `accent` (rs3: cyan/gold/orange; pos: green),
`voice` (rotate: am_michael, am_fenrir, af_heart, af_bella, bm_george, af_nicole), `speed` 1.05–1.15, `publish_at`,
`topic`, `sources`, `caption`, `scenes`.

Each scene has `type` and `vo` (one spoken sentence, spell acronyms like "R S 3", "H D", "P O S"; numbers in words).
Scene types:
- `hook` {lines[], bg: door|gate|rain|blueprint|counter|grid, alert?}: first 2 seconds; a punchy question or POV line.
- `text` {lines[], alert?}: short kinetic text (max 3 lines, ~14 characters per line).
- `product` {lines[], radar?, rain?}: RS3 3D reveal (rs3 only).
- `sensors` {lines[], labels{radar, ir, camera}}: the three sensors (rs3 only).
- `pcb` {lines[]}: real controller board with relay + ESP32 callouts (rs3 only).
- `truck` {lines[]}: truck confirmed at a gate (rs3 only).
- `stat` {big, lines[], source}: one big number with its source.
- `pos_rates`, `pos_exploded` {title}, `pos_pricing`, `pos_guarantee`: POS scenes (pos only).
- `cta` {word, sub, lines?}: always last. Words: SECURE, GATE, WASH, PARTNER, DOOR, POS, PILOT.

Camera and angles (optional, any scene):
- `camera`: static (default), push_in, pull_out, pan_left, pan_right, tilt_up, tilt_down, dutch, handheld, whip.
  Vary it: use at least 3 different moves per reel and don't copy the previous reel's sequence.
- `angle` (product scene only): left (default), right, front, high, low, orbit, closeup.
- Owner's style requests live in the Reel Style Desk (https://claude.ai/artifact/XSgWZAHKUm5oabfBCcu1qc, collection
  `styles`, doc id = publish date `YYYY-MM-DD`, else `default`). Follow its look (camera, angle, bg, accent, voice, mood)
  but never let it override the Facts, banned content, audience rotation or the checks below.

Length: 6–8 scenes, 18–30 seconds. The first scene must hook in under 2 seconds.

## Style: "ad" (product ad, like premium POS/SaaS ads) — use for at least 3 of every 7 reels
Set `"style": "ad"` in the spec. Calm, bright, product-first: brand-colour grounds (RS3 teal, POS green),
a headline pill on top for the first scenes, word-by-word captions under the picture, animated UI cards,
and a checkmark + button end card. Keep VO warm and simple; ~20–25 s; 4–6 scenes.
Spec keys: `"pill": ["LINE ONE", "LINE TWO"]` (max ~26 characters a line, caps), `"pill_scenes": 2`.
Scene types:
- `ad_product`: the product on a warm venue background. Keys: `warm` (bool), `ok` (POS shows Approved), `camera`.
- `ad_screen`: a countertop screen with one big number. Key `screen`: {"title", "big", "small", "rows": [≤4 short items], "button"}.
- `ad_timeline`: white card, then up to 5 steps appearing one by one. Keys: `card` {"title","sub","icon"}, `steps` [{"label","text","icon"}].
  Icons: radar, card, check, bell, dot. RS3 example: card "Wash entrance" / steps "Car detected → Foam ignored → Gate opens → Car confirmed".
- `ad_checks`: end card. Keys: `checks` [2–3 short lines], `button` (e.g. COMMENT “PILOT”), `sub`.
Every scene can have `cap`: the caption text when the spoken words differ from how they should read
(numbers, "22.Automations", "GTA"). Every step, number and check line must come from the Facts list.
Example: `specs/2026-12-12-pos-every-fee-ad.json`.

## Caption
Hook line, 2–3 short lines of value, CTA "Comment <WORD> …", 5–6 hashtags incl. #22Automations, max 2,200 characters.
POS captions must say "powered by Helcim".

## Checks before pushing
1. `python3 tools/reels/make_reel.py <spec> --stills`, then look at every still: no cut-off or overlapping text.
2. Full render; `ffprobe` shows 1080x1920, 30 fps, AAC audio; duration 15–35 s.
3. Re-read every caption and VO line against the Facts list. Remove anything not on it.
