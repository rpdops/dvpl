# DVPL: website reconstruction (concept)

A speculative redesign of [dvplindia.in](https://www.dvplindia.in/) for **Dee Vee Projects Limited**, prepared by VOINA as an unsolicited proposal.

> This is **not** the official DVPL website. Every page carries the concept notice bar at the top (`ConceptNotice`, linking to `/concept`), search indexing is disabled (`noindex, nofollow`), link previews describe it as a concept, and the forms send nothing.
>
> To show DVPL the site as it would be, nothing else on the pages says "concept" or names a source. Photo captions say only what and where. Sources, photo credits and open questions live on `/concept` and in `docs/verification.md`. The notice bar, the noindex and the preview text are the safeguards: keep them.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static export to out/
npm start            # serve out/ locally
npm run typecheck
```

Requires Node 20+. Built with Next.js 16 (App Router, static export), TypeScript and three.js. There are no other runtime dependencies besides two self-hosted font packages.

## Project structure

```
app/                     routes (one folder per page; projects/[slug] is pre-rendered per project)
components/
  site/                  ConceptNotice, SiteHeader (grouped nav), SiteFooter, ScrollFx (scroll animation)
  ui/                    SectionIndex, Assembly (photo layouts), Figure, MetricGrid, Spec, PageHead
  hero/VidhanSabhaHero   the point-cloud hero (client component)
  projects/              ProjectCard, ProjectDirectory (search + filters)
  sections/              PresenceMap + PresenceExplorer (India map), Directory (client logos, certifications, leadership, media), ContactForm
  evaraa/                the Evaraa page (/realty/evaraa/): data.ts (all project data), Evaraa (UI), scene (three.js tower), Tour (guided tour + photo viewer), BookingModal, evaraa.css
content/                 all company content as typed data, with a source and verification status
  company.ts             identity, metrics, timeline, people, clients, certifications, policies
  projects.ts            the project database
  site.ts                navigation, verticals, capabilities, realty, mining, offices, downloads, media
  sources.ts             every source cited
  indiaMap.ts            India outline + state lines (generated, see scripts/build-india-map.py)
lib/hologram/            the WebGL hero, framework-free
  sampler.ts             point sampling primitives
  vidhanSabha.ts         the procedural building
  shaders.ts             GPU dispersion + rendering
  engine.ts              renderer, camera, pointer trail, adaptive quality
  perf.ts                performance tiers
  fallback.ts            2D canvas fallback (no WebGL)
public/media/dvpl/       photographs from dvplindia.in (see docs/verification.md)
docs/                    model notes, content inventory, verification record, audit extracts
scripts/shoot.mjs        headless visual test driver
scripts/build-india-map.py  regenerates content/indiaMap.ts from DataMeet GeoJSON
```

## The hero

### How the building is generated
`lib/hologram/vidhanSabha.ts` describes the Vidhan Sabha as about 40 architectural calls: `block()` (a parapeted volume with floor lines, piers and window openings), `colonnade()`, `domedTower()` (stepped tiers, drum, dome, finial), plus the forecourt drive, lawn, terrace wall, boundary wall, road and street lights, trees, a far tree line and a ground scatter that thins towards the horizon. The central block is sampled at 1.7× density, the main gate at 3× and the statue garden at 1.4×, because the camera passes close to them. The statue is a simplified standing figure (lathe profile, arms, garland) on a pedestal; no likeness is attempted. Dimensions are in metres. Sources and limits are in [docs/vidhan-sabha-model.md](docs/vidhan-sabha-model.md).

### How particle sampling works
`lib/hologram/sampler.ts` writes points straight from surface maths, with no intermediate meshes:
- **edges and lines**: stratified samples along segments, rings and dome meridians (dense, so silhouettes read)
- **surfaces**: area-proportional random fill (sparse, so walls read as scan texture)
- **domes**: rings, ribs and a fill that is uniform by area
- every point carries `aData = (seed, intensity, kind, height)`

The result is two `Float32Array`s in a single `BufferGeometry`, drawn as one `THREE.Points` with one `ShaderMaterial`: **one draw call**. The array is shuffled, so any prefix is a uniform subsample, which is how quality is reduced at runtime (`setDrawRange`).

### How cursor displacement works
All on the GPU (`shaders.ts`), driven by a cursor *stroke* rather than separate ripples:

- **Head.** The live cursor is followed by a smoothed head (a short exponential follow, a frame or two behind), so fast moves stay fluid and never lag.
- **Path in world space.** Behind the head, its path is laid down as up to 15 marks, each placed in the world on the plane through the camera's target. Each frame the marks are re-projected with the current camera. When the camera flies on scroll, the wake travels with the building instead of staying stuck to the screen. A still cursor over a moving scene lays new marks as the content slides under it, so scrolling leaves a wake that streams off the cursor.
- **One continuous capsule.** The shader measures each point's distance to the stroke's segments and takes the strongest, not the sum. The stroke is one capsule with no beads or rings.
- **Motion.** Points part away from the stroke and drift a little along it, with a small per-point spread like spray.
- **Fade.** Marks only fade (no elastic overshoot), widen as they age like a spreading wake and taper towards the tail, so the field glides back without ringing.
- **Touch.** The finger parts the field while it is down, until the browser takes the gesture as a scroll. A tap leaves one splash.

Tuning lives in `engine.ts`: `RADIUS`, `SPACING`, the mark gains and fade rate in `updateTrail`, and `uPush`. `node scripts/shoot.mjs "http://localhost:3456/?tier=high" --cursor` shoots a fast sweep, a fast scroll under a still cursor and the settled state.

### How the scroll camera works
The hero flies for `440vh` (`280vh` on phones, `--flight` in `globals.css`) with a sticky `100svh` stage. When the flight ends the stage stays pinned for one more screen while the rest of the home page (`.over`) slides up over it with a blue edge, and it dims. Scroll progress, `-rect.top / (flight − viewport)`, is the single source of truth. The engine eases towards it and flies the camera along one centripetal Catmull-Rom spline through four keys (`KEYS` and `KEY_T` in `engine.ts`), with the look-at target on its own spline:

| eased progress | view | lens |
|---|---|---|
| 0 | high above the site, looking down at the plan | 36° |
| 0.28 | three-quarter drone view from the front right | 38° |
| 0.6 | eye level from the road, looking up at the portico and dome | 42° |
| 1 | at the main gate: the lens narrows and pushes in between the gate piers, the statue garden on the axis, the building beyond | 32° |

Portrait screens have their own keys (head-on, wider lens). Real lenses give true perspective convergence; an earlier long lens (12–30°) flattened the building into a tabletop model. Point size is world-scaled and interpolates with height so the plan does not go dim; on the last stretch it shrinks and its pixel cap drops (`uMaxPx`) so the statue stays crisp, and cursor parallax and drift calm down so the gate stays framed. An atmospheric fade dims everything far beyond the building. When the camera reaches the gate, the caption on the right changes from the building to the statue. Scrolling up reverses it exactly. For testing, `?p=0.5` pins progress.

### Where DVPL builds (Company page)
`components/sections/CityScroll.tsx` is a pinned dark section (`340vh`) that lists every confirmed project city once, in large type, in project-list order.

- **Moving light:** as you scroll, the light travels through the list. About three names are white and the rest are dark grey.
- **Line-by-line glide:** the block glides up a line at a time to keep the lit names in place.
- **Map:** each lit city's dot glows on a small India map.
- **Statement:** near the end, a line comes in. It reads "DVPL builds for clients in 13 states…", using the states figure from `METRICS`.
- **Smoothing:** scroll sets a target, and a short rAF follow eases towards it, running only while the section is on screen.
- **Reduced motion:** a plain static list with everything lit.

The list comes from `PROJECTS` (`projectCities()` in `app/company/page.tsx`), so it updates itself as projects are added. `node scripts/shoot.mjs "http://localhost:3456/company/" --cities` shoots it at four scroll points.

### Page transitions
`components/site/PageTransition.tsx` catches clicks on internal links to another page in the capture phase, before Next's Link handler.

1. A DVPL-blue curtain rises over the page in 450 ms. The old content fades and lifts, and the destination's name appears on the curtain.
2. The route changes underneath, and the page jumps to its top (or the linked section) out of sight.
3. The curtain lifts off the top in 600 ms and the new page fades up.
4. The `dvpl:revealed` event fires, and only then does ScrollFx start the new page's headline and list reveals, so they play in view.

What is left out:
- **Same-page links:** hash links glide with smooth scroll (`data-scroll-behavior="smooth"` on `<html>`, so Next turns it off during route changes), and `?status=` filters stay instant.
- **Ordinary browser actions:** new-tab and modified clicks, downloads, files and other origins.
- **Back/forward:** a short fade instead of the curtain.
- **Reduced motion:** nothing is intercepted.

`node scripts/shoot.mjs "http://localhost:3456/" --nav` shoots the curtain mid-flight and checks back, cross-page and same-page hash links.

### Performance tiers
`perf.ts` picks a tier from pointer type, viewport, CPU cores and device memory. `?tier=high|standard|mobile|low` overrides it.

| tier | sampler density | points drawn | DPR cap |
|---|---|---|---|
| high | 0.55 | ~122k | 1.75 |
| standard | 0.40 | ~82k | 1.5 |
| mobile | 0.26 | ~50k | 1.5 |
| low | 0.18 | ~24k, no dispersion | 1 |

After a 2.5 s warm-up the engine averages frame times every 90 frames. Above 26 ms it draws 30% fewer points and lowers the DPR, up to four times; it never steps back up. Rendering pauses when the hero is off-screen (`IntersectionObserver`) or the tab is hidden, and all GPU resources are disposed on unmount. Software rasterisers (SwiftShader, llvmpipe) drop to `low`.

Measured: **51 fps with 103k points on SwiftShader** (a CPU renderer, so the worst case) at 1600×763, before the gate and statue added about 18k points at the high tier. Real GPUs are expected to hold 60 fps; verify on target devices.

three.js loads as a separate lazy chunk (~123 KB gzip) after the page is interactive. Every hero word is server-rendered HTML.

### Fallbacks
- **No WebGL / context lost**: `fallback.ts` projects the same cloud once onto a 2D canvas.
- **`prefers-reduced-motion`**: a single static view, no scroll camera, no dispersion, no ambient motion, no scroll animations anywhere, and the hero shrinks to one screen.

## Scroll animation and photo layouts

`components/site/ScrollFx.tsx` runs every 2D animation from data attributes, with one `IntersectionObserver` for reveals and one for parallax:

| attribute | effect |
|---|---|
| `data-reveal="mask"` | headline wipes up from a mask (watched through its parent: Chrome counts `clip-path` in intersection) |
| `data-reveal="up"` | rises and fades in |
| `data-reveal="rule"` | section rule draws left to right |
| `data-reveal="stagger"` | children arrive in sequence |
| `data-reveal="asm"` | photo set (below) |
| `data-count` | number counts up once |
| `data-parallax` | image drifts inside its frame |

Common patterns (section headings, leads, card grids, tables) are tagged automatically, so pages need little markup. Nothing is hidden until the script has run (`html.fx`), and nothing runs under reduced motion.

The site is built for people reading, not watching, so the animation never holds content back:

- Reveals are short (0.45 to 0.7 s) and start just before content reaches the screen, not after it is already in view.
- `lib/scrollSpeed.ts` tracks scroll speed. On a hard scroll (over about two screens a second) content is shown at once (`is-instant`), with no entrance.
- Anything a fling carries past the screen unseen is shown too, so scrolling back never finds blank space. `node scripts/shoot.mjs <url> --fling` checks this: it flings to the footer and back and counts what is still hidden (it should be 0).

`components/ui/Assembly.tsx` sets photographs on an even grid: every frame in a set the same shape (`ratio`), rows top-aligned, `cols` across (two on tablets, one on phones). Visitors scan them like a contact sheet. Each frame is crossed once by a quick brand-blue block, left to right, leaving the photograph behind; the image then drifts slightly with scroll.

`components/ui/WindowGrid.tsx` is used for the home page's photographs: 4:3 pictures in even rows, three across (two on tablets, one on phones). Each opens like a window from its bottom-left corner: the clipping frame scales up from that corner while the picture inside is counter-scaled, so it holds still and only settles from 112% to 100%. A window starts opening just before it reaches the screen, takes 0.9 s, opens once and stays open. On a hard scroll it is simply open. It is a port of a GSAP/Tailwind component to plain CSS and one small rAF tween, so it adds no dependency.

**Layout rules (Swiss, for people looking for facts):**

- One hairline per section, the section label's.
- No grey bands: grey reads as footer.
- Section gaps come from `--section`. A heading sits 32 px above its content, and a label 24 px above its heading.
- The first section starts right under the page header.
- Data tables and spec rows keep their row lines; decorative dividers are gone.

The Company page's journey (`components/sections/JourneyTimeline.tsx`) is one centre line that fills with brand blue as you scroll. Milestones alternate left and right with the photo on the other side. When the line reaches a milestone, its year marker lights up, the text comes to full strength and the photo opens outwards from the line; it then stays lit. The span between milestones is written on the line. Below 1024 px the line moves to the left edge.

All projects (`/projects/`) and ongoing ones (`?status=ongoing`) are one full-width photo wall on a dark stage (`components/projects/FlightWall.tsx`). The All tab also prints each project's status. The stage pins under the header and the wall assembles in 3D as you scroll: tiles start as a dim, flipped cluster far behind the screen, tumble forward and lock into the grid. The motion follows scroll position both ways, so a hard scroll cannot skip it. The length of the pinned stretch is the height of `.owall-run` in `globals.css` (120vh). Lists of 8 or fewer and reduced motion get the finished wall with no pinning. `lastTileFill()` in `WallTile.tsx` widens the last tile so the last row is always full, whatever the count. The motion is our own code, made after watching the public demo of Skiper UI's "Scroll images reveal 001" (skiper32). That component is paid: do not paste its source in here without a licence.

Completed projects (`/projects/?status=completed`, `components/projects/CompletedWall.tsx`) are a photo wall whose columns start as a dimmed staircase, centre column highest, and rise into even rows as the wall reaches the header. The page is not pinned. The height of the stairs is the `drop` line in that file. Our own code, from screenshots of another paid Skiper UI demo; the same licence note applies. Both walls share `lib/scrubWall.ts` (scroll position to progress) and `WallTile.tsx`.

The home page's "Since 1989" heading types itself once when it comes on screen (`components/ui/TypeHeading.tsx`; `PACE` is the speed, 15 ms a letter). The text is laid out in full from the start, so nothing moves while it types.

The three businesses on the home page (`components/sections/BusinessSteps.tsx`) are steps on one blue line that draws as you scroll. It is pinned for `70vh` (`.trio__run` in `globals.css`) if it fits on screen; on phones the line runs down the side and nothing is pinned. Check it with `--trio`.

The Director's Desk message on `/company/#directors-desk`, and its first paragraph on the home page, (`components/sections/DeskMessage.tsx`) assembles word by word from the right as you scroll. It is pinned while that happens if the message and signature fit on screen; on shorter screens the words settle as they scroll past. The length of the pinned stretch follows the word count (`--run` in that file). Our own code, from screenshots of Skiper UI's skiper72 (paid; same licence note). Check it with `node scripts/shoot.mjs http://localhost:3456/company/ --desk`.

Our team on `/company/#leadership` (`components/sections/TeamScroll.tsx`) pins the title in the middle of a dark stage while the portraits scroll past it. Each portrait is scaled to the room it has between the header and the bottom of the screen, so nobody is cut off; the title inverts what passes behind it, and a blue tag names the group on screen. `FIVE` in that file sets which columns each row uses on desktop; tablets and phones are placed automatically. Adding a person in `content/company.ts` is enough, as long as their portrait is in `public/media/dvpl/people/`. Our own code, from screenshots of a paid Skiper UI demo (same licence note). Check it with `node scripts/shoot.mjs http://localhost:3456/company/ --team`.

The footer carries the head office map. It is the same Google Maps embed of Dee Vee House that the live site's footer uses, darkened with a CSS filter to sit in the footer. The office details are on the left at the map's height, and the legal links are in the base bar.

"How DVPL works" on the home page is a blueprint: one building goes up through the six stages of `EXECUTION` as you scroll (`components/sections/BuildStages.tsx`), held for `150vh` (`.build__run` in `globals.css`) if it fits. The drawing (`BuildDrawing.tsx`) is made from a few numbers, not a real project; `data-in` and `data-out` on each part say at which stage it arrives and goes. Check it with `--build`.

The media page leads with the first item of `MEDIA` in `content/site.ts`; the rest are news cards (give each an `image`, or a `figure`). The front of the Vidhan Sabha then opens like doors onto the chamber (`components/sections/OpeningDoors.tsx`, held for `90vh`: `.doors__run`). The gallery (`PhotoGallery.tsx`) builds itself from project pictures, grouped by sector. Check it with `node scripts/shoot.mjs http://localhost:3456/media/ --media`.

The client logos run on two lines, left and right, in their own colours (60 s per loop, paused on hover, still rows under reduced motion). The files have a white background baked in; `mix-blend-mode: multiply` over the page colour hides it.

The landmark projects on the home page (`components/sections/LandmarkSlider.tsx`) are a hold-and-slide row: drag, swipe, click a neighbour, use a dot or the arrow keys. It loops and never moves by itself. Check it with `--slider`.

## Navigation

The header follows the live site's menu: Our Journey, Verticals, Projects, Media, Human resource, plus Contact (`NAV_GROUPS` in `content/site.ts`). Every link goes to a real page or anchor here. "Testimonial" is left out: there are no attributable testimonials. On desktop, hovering a group drops one full-width frosted sheet and blurs the page behind it; `more` in `NAV_GROUPS` is its second column. Check it with `--menu`.

## Evaraa (`/realty/evaraa/`)

A 3D page for Evaraa, linked from the Realty page and from Verticals → Realty → Evaraa in the menu. The tower is built in code with three.js (`components/evaraa/scene.ts`, no model files); `Evaraa.tsx` holds the state and the panels. It moves through three states: **tower → floor → home**.

- **Data:** every number and path lives in one typed object, `EVARAA` in `components/evaraa/data.ts`: floors (20), the four home types A–D (3 BHK / 4 BHK, city or garden side, carpet and balcony area in sq ft; sq m is computed), prices (placeholders), availability (a seeded hash, the same on every load, with per-floor overrides), the evening slider's range, location lines and image paths. Values marked TODO are placeholders to replace with DVPL's own. The floor count drives the 3D tower too.
- **Tour:** "Take the tour" (page bar, or the tower panel) plays a guided sequence that mixes DVPL's renders and interior photographs with flights through the live 3D model: arrival render → the turning tower → plaza and aerial renders → floor 14 → home 14A → rooms → a closing card (Book a visit / Explore on your own). The steps live in `EVARAA.tour` (each a photo, room, tower, floor, home or end step with its own duration). While a photograph is up, the 3D flight to the next step starts underneath so the cut back to the model lands on a settled view. Arrow keys, space and Esc work; the progress bar's segments jump to a step.
- **Photographs:** the tower panel shows DVPL's renders (`EVARAA.renders`), and each home shows room photographs (`EVARAA.rooms`); either opens a full-screen viewer. The 3D loop pauses while the viewer covers it. **The room photographs in `public/media/dvpl/realestates/evaraa-interiors/` are Unsplash stock photos standing in for DVPL's show-flat photography** (sources and licence in `SOURCES.md` there): swap the files, keep the names, and the page picks them up.
- **Header:** the site header stays; under it the page has its own bar (Realty / Evaraa, The tower, Homes, Location, Amenities, Book a visit).
- **Tower:** the tower turns slowly at dusk among low-rise neighbours, trees, street lamps and traffic, under a low sun with real shadows; its glass reflects the sky and its windows glow (bloom) as night falls. Hovering a floor (or the floor rail) lights its band and shows that floor's homes and availability in the side panel; on touch, the first tap shows a floor and a second opens it.
- **Floor:** opening a floor lifts every floor above it away and flies the camera down onto a cut-away plate (with ambient occlusion on desktop): four furnished homes (A–D) around the lift core, each with a pin. Hover a home on the plate or in the list to highlight both; click to step inside.
- **Home:** the camera flies into the home. The panel has carpet and balcony area, a short note, Book a visit (a form that, like the contact form, sends nothing) and the 5:15–6:30 pm slider, which moves the sun, sky, stars, window light and lamplight across the whole scene.
- **URLs:** the state is in the hash (`#floor-19`, `#floor-19-home-a`), so back, forward and deep links work. Esc steps back a level.
- **Fallback:** without WebGL the page shows the twilight render behind the panel.
- **Styles:** `components/evaraa/evaraa.css`, imported by the page only; every class starts `ev-`. It uses the site's own type, rules and colours (globals.css). Under reduced motion the camera cuts instead of flying and the tower does not turn.

## Presence map

`PresenceExplorer` draws India from the DataMeet composite boundary (Survey of India outline, CC BY 4.0) with faint state lines, and places each city by its coordinates. Cities closer than a point's width share one point. The map forms with the scroll (`scrubWall`): the outline draws, the state lines follow, then the points appear outward from Raipur, finished once the map sits under the header, or centred on a phone. Check it with `--map`. Selecting a point lists that location's projects with photos and links. To regenerate the paths, download the two GeoJSON files named in `scripts/build-india-map.py` and run it. The state layer predates the 2019 split of Jammu & Kashmir and Ladakh, so that one internal line is missing; the outer boundary is complete.

## Updating content

All content is in `content/*.ts`. Components never hard-code facts.

- **Metrics**: edit `METRICS` in `content/company.ts` (value, suffix, unit, label, source, verification).
- **Add a project**: add a `p({...})` entry to `content/projects.ts`. Required: `name`, `sector`, `loc` (a key in the `L` table; add the city if it's new), `status`. Optional: `client`, `scope`, `summary`, `certifications`, `awards`, `cover`, `gallery`, `milestones`, `featured`, `landmark`. Leave unknown fields out; the UI drops empty rows. Pages and the presence map update automatically.
- **Replace images**: put the file under `public/media/…` and point `cover.src` or `gallery` at it. Keep `alt`, `credit` and, for renders, `note: "Illustrative render"`. `credit` is not shown under pictures. Photos that are not DVPL's own use `web()` in `content/projects.ts`, with `sourceUrl`, and are credited on `/concept`.
- **No photograph**: project cards show a blue tile with the city and sector, and the project page leaves out the banner. Only use an outside photo when it shows the facility the project belongs to, never another building in the same town.
- **Financial credentials**: `CREDENTIALS` exists but stays hidden until `FEATURES.credentials = true`, which needs DVPL's approval.

The content layer is plain typed data, so a headless CMS can replace it field for field.

## Integrations still pending

| Item | Status |
|---|---|
| Contact form | Front end and validation only; it says plainly that nothing was sent. Needs an endpoint or form service. |
| Realty brochure / lead form | The live site posts to a lead endpoint (Salesforce-style fields). Needs credentials from DVPL. |
| Careers openings | No jobs feed. Needs a CMS list or ATS link. |
| Downloads | Company profile and Evaraa brochure link to dvplindia.in; certificates and policies need files from DVPL. |
| Client logos | The 12 logos from dvplindia.in's client wall are shown; the other 7 clients appear by name. |
| Analytics | None. |

## Needs DVPL approval before publishing

See [docs/verification.md](docs/verification.md). In short: founding year (1989 vs 1980), Vidhan Sabha handover status and DVPL's scope, board titles, CRISIL figures, the four profile-only projects, high-resolution photographs, and the RAPS spent-fuel facility (sensitive).

## Visual tests

```bash
npm run dev -- -p 3456
node scripts/shoot.mjs "http://localhost:3456/?tier=high"            # desktop: scroll, dispersion, fps, full page
node scripts/shoot.mjs "http://localhost:3456/?tier=mobile" --mobile # phone
node scripts/shoot.mjs "http://localhost:3456/?tier=high" --hero     # hero flight only, seven positions
```

Screenshots go to `test-shots/`, which git ignores.
