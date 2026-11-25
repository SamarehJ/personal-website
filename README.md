# Samareh Jack — the office

A point-and-click personal site. You arrive at a door, walk up, it swings
open onto your office, and objects in the room glow, introduce themselves,
and lead elsewhere.

## File map

    index.html        page structure (door, room, cards)
    css/style.css     all styling — has a table of contents at the top
    js/config.js      ★ THE FILE YOU EDIT — objects, welcome, door geometry
    js/main.js        the machinery — commented, with a table of contents
    js/editor.js      the ?edit hotspot tracer
    assets/           office.jpg, office-afternoon.jpg, office-night.jpg,
                      door.jpg

## Deploy on GitHub Pages

1. Create a repo (for a root URL, name it `YOURUSERNAME.github.io`).
2. Put the contents of this folder at the repo root and push.
3. Repo Settings → Pages → Source: "Deploy from a branch" → `main`, `/ (root)`.

No build step, no dependencies.

## Placeholders to replace (all in js/config.js)

- Buy Me a Coffee URL on the tea (`YOUR-PAGE-HERE`)
- The LinkedIn URL — I found `linkedin.com/in/samareh-jack-5b1713a` by
  search; confirm it's yours
- Resume URL — empty for now, which simply hides the button; drop a PDF
  in `assets/` and point the link at `assets/resume.pdf` when ready

The card descriptions were written from your live sites as of June 2026 —
reword freely as the sites evolve.

## Tracing hotspots yourself (?edit)

Open the site with `?edit` on the URL — locally that's
`index.html?edit`; deployed it's `yoursite.github.io/?edit`.

- Click around the edge of an object; each click drops a point.
- Existing hotspots show in faint gold. Drag to pan, as usual.
- "Copy config" puts the `hitbox:` and `outline:` lines on your
  clipboard — paste them into the object's entry in `js/config.js`.
- Undo removes the last point; Clear restarts the shape.

Visitors never see the editor; it only exists behind `?edit`.

## How the entrance works

Hallway, slowly drawing you toward the door → click → the walk-up
accelerates until the door fills the screen, nameplate centered → the
door swings inward, revealing the lit room → the room steps forward to
full size and drifts to center.

The door now greets every visit — it plays on each page load (refresh to
see it again). Reduced-motion visitors get a simple fade instead of the
swing. The name is real text overlaid on the plate; if you regenerate the
door image, update the `DOOR` block in config (the `leaf` rectangle and
the `plate` center).

## Time of day

The room shows one of three photos, chosen from the visitor's own clock
(their browser's local time, so daylight saving is already accounted for;
no location is asked for and nothing is sent anywhere):

- afternoon (`office-afternoon.jpg`): 1pm to 5pm
- night (`office-night.jpg`): 9pm to 5am
- everything else: the standard `office.jpg`

The photo list is `ROOM_IMAGES` and the hours are `ROOM_SCHEDULE`, both
near the top of `js/config.js`. Add `?time=day`, `?time=afternoon` or
`?time=night` to the URL to force one, to preview it or to share it.
The door is the same at every hour.

All three photos must have the same framing and dimensions
(2738 × 2298), or the hotspots and glows will drift off their objects.

## How highlighting works

- Only the guest chair is called out until the welcome is answered. The
  room is dimmed everywhere but around the chair, and the chair's name
  ("Take a seat") stays showing instead of waiting for hover. Other
  objects light only faintly on hover until then.
- The dim is set separately for each time of day in `INTRO_DIM`
  (`strength`, `clear`, `full` — explained in config).
- For the first few seconds after stepping in (`INTRO_CALM_SECONDS`),
  other objects ignore hover completely, so nothing competes with the
  chair. They stay clickable.
- After the welcome closes, the same quiet applies for
  `ANSWER_CALM_SECONDS` to everything that isn't relevant to the
  visitor's answer, so what is relevant gets the first look. The relevant
  objects respond to hover as normal. "Just wandering" visitors have no
  relevant objects, so nothing is muted for them.
- An answer pulses the relevant objects twice, then leaves a faint
  shimmer on them. Examining an object clears its shimmer. The hotspots
  themselves never turn off — hover and tap always work on everything.
- On narrow screens, left and right arrows at the edges pan the room when
  tapped. They breathe until the visitor first pans, then rest quietly,
  and each disappears when there is nowhere further to pan that way.
- "Just wandering" pulses everything once and shimmers nothing.
- The eye button (bottom right) re-pulses everything on demand.
- All of it resets on every page load. If someone clicked the tea on a
  previous visit and then refreshes, it shimmers again until they click
  it this visit — a fresh look each time.
- "everyone"-tagged objects (the tea, later the blog) shimmer for every
  visitor, including the "just wandering" crowd.

## Adding a new object

Copy any entry in `ROOM_OBJECTS` (js/config.js), then:

1. Trace its `hitbox` and `outline` with `?edit` (above).
2. Write its `title` (what it's about) and `flavor` (your voice, to the
   visitor).
3. Add `links` — by default a link opens in a new tab; an empty url hides
   its button. Add `embed: true` to a link to open it *inside* the office
   instead (a framed panel with a "Back to the room" bar). That only works
   for pages that allow framing — your own sites and PDFs do; LinkedIn and
   Buy Me a Coffee don't, so leave those without `embed`.
4. Pick `tags` so the welcome knows who it's for: `work`,
   `accompaniment`, `projects`, `creative`, or `everyone`. Multiple
   tags are fine.

A commented list of everything still waiting to move in sits at the
bottom of the objects array.

Three objects open special panels instead of an examine card, set by a
flag on the object: `about: true` (the desk chair → about-me),
`contact: true` (the pencil holder → message form), and
`guestbook: true` (the books → guest book). Their copy lives in the
`ABOUT`, `CONTACT`, and `GUESTBOOK` blocks of `js/config.js`.

## About me, contact, and the guest book

- **About me** (`ABOUT` in config): a short `teaser`, then a `full`
  version behind "read more". Currently PLACEHOLDER text — replace it.
- **Contact** (`CONTACT` in config) and **guest book sign form** both POST
  to Formspree. Set your endpoint once in `FORMSPREE_ENDPOINT`
  (already wired to your `f/mnjzeodj`). Each submission carries a hidden
  `type` field (`contact` / `guestbook`) so you can tell them apart in
  your inbox. The forms submit without leaving the office.
- **Guest book** (`GUESTBOOK` in config) is **curated by you**. Visitors
  send an entry through the sign form; it arrives in your Formspree inbox;
  you add the ones you like to `GUESTBOOK.entries` by hand and push. Each
  entry is `{ note, name, link }` (link optional); newest goes at the top.
  Nothing is public until you add it, so there's no spam to moderate and
  no database to run. Two example entries are in there now — replace or
  delete them.

The three hotspots ship with ROUGH placeholder coordinates so they're
clickable immediately — re-trace each (desk chair, pencil holder, books)
with `?edit` for a clean glow.

## Updating the images

- Office: replace `assets/office.jpg` (and the afternoon and night
  versions, which must match it exactly in framing and size). If the
  framing changed, re-trace hotspots with `?edit`; tracing always uses the
  standard daytime photo. If the dimensions changed, update the aspect
  ratio in `css/style.css` (sections [1] and [3] — two places). Save the
  photos as JPG at around quality 85; PNGs of these photos run 9–10MB.
- Door: replace `assets/door.jpg`, update the `DOOR` block in config
  (aspect, slab edges, nameplate center — all in % of the image).
