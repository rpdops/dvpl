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
  site/                  ConceptNotice, SiteHeader, SiteFooter
  ui/                    SectionIndex, Figure, MetricGrid, Spec, PageHead
  hero/VidhanSabhaHero   the point-cloud hero (client component)
  projects/              ProjectCard, ProjectDirectory (search + filters)
  sections/              PresenceMap, Directory (clients, certifications, leadership, media), ContactForm
content/                 all company content as typed data, with a source and verification status
  company.ts             identity, metrics, timeline, people, clients, certifications, policies
  projects.ts            the project database
  site.ts                navigation, verticals, capabilities, realty, mining, offices, downloads, media
  sources.ts             every source cited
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
```

## The hero

### How the building is generated
`lib/hologram/vidhanSabha.ts` describes the Vidhan Sabha as about 40 architectural calls: `block()` (a parapeted volume with floor lines, piers and window openings), `colonnade()`, `domedTower()` (stepped tiers, drum, dome, finial), plus the forecourt ramps, lawn, boundary wall, trees and a survey grid. Dimensions are in metres. Sources and limits are in [docs/vidhan-sabha-model.md](docs/vidhan-sabha-model.md).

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
The hero is a `230vh` section (`170vh` on phones) with a sticky `100svh` stage. Scroll progress, `-rect.top / (height − viewport)`, is the single source of truth. The engine eases towards it and interpolates spherical coordinates around a moving target:

| | polar (from vertical) | field of view | target |
|---|---|---|---|
| plan (0) | 1° (avoids the lookAt singularity) | 12° (near-orthographic) | site centre |
| elevation (1) | 76° | 30° | façade centre |

Distance is recomputed every frame so the model fills a band of the viewport (`BAND`), and the view is lifted with `setViewOffset` to keep the headline clear. Scrolling up reverses it exactly. For testing, `?p=0.5` pins progress.

### Performance tiers
`perf.ts` picks a tier from pointer type, viewport, CPU cores and device memory. `?tier=high|standard|mobile|low` overrides it.

| tier | sampler density | points drawn | DPR cap |
|---|---|---|---|
| high | 0.42 | ~62k | 1.75 |
| standard | 0.30 | ~40k | 1.5 |
| mobile | 0.18 | ~19k | 1.5 |
| low | 0.18 | ~12k, no dispersion | 1 |

After a 2.5 s warm-up the engine averages frame times every 90 frames. Above 26 ms it draws 30% fewer points and lowers the DPR, up to four times; it never steps back up. Rendering pauses when the hero is off-screen (`IntersectionObserver`) or the tab is hidden, and all GPU resources are disposed on unmount. Software rasterisers (SwiftShader, llvmpipe) drop to `low`.

Measured: **47 fps with 62k points on SwiftShader** (a CPU renderer, so the worst case) at 1600×900. Real GPUs are expected to hold 60 fps; verify on target devices.

three.js loads as a separate lazy chunk (~123 KB gzip) after the page is interactive. Every hero word is server-rendered HTML.

### Fallbacks
- **No WebGL / context lost**: `fallback.ts` projects the same cloud once onto a 2D canvas.
- **`prefers-reduced-motion`**: a single static elevation view, no scroll camera, no dispersion, no ambient motion, and the hero shrinks to one screen.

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
| Client logos | Shown as names only until use is authorised. |
| Analytics | None. |

## Needs DVPL approval before publishing

See [docs/verification.md](docs/verification.md). In short: founding year (1989 vs 1980), Vidhan Sabha handover status and DVPL's scope, board titles, CRISIL figures, the four profile-only projects, high-resolution photographs, and the RAPS spent-fuel facility (sensitive).

## Visual tests

```bash
npm run dev -- -p 3456
node scripts/shoot.mjs "http://localhost:3456/?tier=high"            # desktop: scroll, dispersion, fps, full page
node scripts/shoot.mjs "http://localhost:3456/?tier=mobile" --mobile # phone
```

Screenshots go to `test-shots/`, which git ignores.
