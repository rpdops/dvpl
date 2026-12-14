# DVPL: website reconstruction (concept)

A speculative redesign of [dvplindia.in](https://www.dvplindia.in/) for **Dee Vee Projects Limited**, prepared by VOINA as an unsolicited proposal.

> This is **not** the official DVPL website. Every page carries a concept notice, search indexing is disabled (`noindex, nofollow`), and the forms send nothing.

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
All on the GPU (`shaders.ts`). Each vertex is projected to clip space and compared, in aspect-corrected screen space, with a short trail of pointer samples passed as `uniform vec4 uTrail[10]` (`xy` position, `z` strength, `w` radius). Points inside the radius are pushed outward with a smooth quadratic falloff, plus a per-particle scatter so the field breaks up rather than sliding as a sheet. Displacement is added in clip space, so it stays accurate at every camera angle.

Rest positions are never modified. Recovery comes from the strength envelope, computed on the CPU per trail sample: `exp(-4.4t)·cos(5.4t)`. That pushes out, overshoots slightly inward (the elastic feel) and settles in about 0.9 s. On touch devices only a tap disturbs the field; vertical scrolling is never blocked (`touch-action: pan-y`).

Tuning lives in `engine.ts`: `RADIUS`, `uPush`, and the envelope constants.

### How the scroll camera works
The hero is a `440vh` section (`280vh` on phones) with a sticky `100svh` stage. Scroll progress, `-rect.top / (height − viewport)`, is the single source of truth. The engine eases towards it and flies the camera along one centripetal Catmull-Rom spline through four keys (`KEYS` and `KEY_T` in `engine.ts`), with the look-at target on its own spline:

| eased progress | view | lens |
|---|---|---|
| 0 | high above the site, looking down at the plan | 36° |
| 0.28 | three-quarter drone view from the front right | 38° |
| 0.6 | eye level from the road, looking up at the portico and dome | 42° |
| 1 | at the main gate: the lens narrows and pushes in between the gate piers, the statue garden on the axis, the building beyond | 32° |

Portrait screens have their own keys (head-on, wider lens). Real lenses give true perspective convergence; an earlier long lens (12–30°) flattened the building into a tabletop model. Point size is world-scaled and interpolates with height so the plan does not go dim; on the last stretch it shrinks and its pixel cap drops (`uMaxPx`) so the statue stays crisp, and cursor parallax and drift calm down so the gate stays framed. An atmospheric fade dims everything far beyond the building. When the camera reaches the gate, the caption on the right changes from the building to the statue. Scrolling up reverses it exactly. For testing, `?p=0.5` pins progress.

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
| `data-reveal="map"` | India outline draws itself, then the points pop in |
| `data-reveal="asm"` | photo assembly (below) |
| `data-count` | number counts up once |
| `data-parallax` | image drifts inside its frame |

Common patterns (section headings, leads, card grids, tables) are tagged automatically, so pages need little markup. Nothing is hidden until the script has run (`html.fx`), and nothing runs under reduced motion.

`components/ui/Assembly.tsx` lays photographs out on the 12-column grid at different spans, ratios and vertical offsets instead of equal blocks. Each frame is crossed by a brand-blue block along a grid edge, in sequence, leaving the photograph behind; then the image settles and drifts slightly with scroll. `RHYTHM` is a five-step layout used for long lists (the media gallery, sectors).

`components/ui/WindowGrid.tsx` is used for the home page's photographs: square pictures three across (two on tablets, one on phones) in two alternating kinds of row. Each opens like a window from the bottom corner facing the middle of its row: the clipping frame scales up from that corner while the picture inside is counter-scaled, so it holds still and only settles from 112% to 100%. It plays whenever a picture comes properly into view, up or down, and shuts once it is fully off screen. It is a port of a GSAP/Tailwind component to plain CSS and one small rAF tween, so it adds no dependency.

The client logos run as a slow marquee in their own colours (70 s per loop, paused on hover, a still row under reduced motion).

## Navigation

The header follows the live site's menu: Our Journey, Verticals, Projects, Media, Human resource, plus Contact (`NAV_GROUPS` in `content/site.ts`). Every link goes to a real page or anchor here. "Testimonial" is left out: there are no attributable testimonials.

## Presence map

`PresenceExplorer` draws India from the DataMeet composite boundary (Survey of India outline, CC BY 4.0) with faint state lines, and places each city by its coordinates. Cities closer than a point's width share one point. Selecting a point lists that location's projects with photos and links. To regenerate the paths, download the two GeoJSON files named in `scripts/build-india-map.py` and run it. The state layer predates the 2019 split of Jammu & Kashmir and Ladakh, so that one internal line is missing; the outer boundary is complete.

## Updating content

All content is in `content/*.ts`. Components never hard-code facts.

- **Metrics**: edit `METRICS` in `content/company.ts` (value, suffix, unit, label, source, verification).
- **Add a project**: add a `p({...})` entry to `content/projects.ts`. Required: `name`, `sector`, `loc` (a key in the `L` table; add the city if it's new), `status`. Optional: `client`, `scope`, `summary`, `certifications`, `awards`, `cover`, `gallery`, `milestones`, `featured`, `landmark`. Leave unknown fields out; the UI drops empty rows. Pages and the presence map update automatically.
- **Replace images**: put the file under `public/media/…` and point `cover.src` or `gallery` at it. Keep `alt`, `credit` and, for renders, `note: "Illustrative render"`.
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
