# DVPL: visual language

What this study looks like and what it's made of. Read it before starting a new VOINA study, so you can borrow what works here and avoid repeating DVPL's signature pieces (see `../CLAUDE.md`, "Visual language file"). Details and tuning are in `README.md`.

## Idea in one line

DVPL builds the buildings Chhattisgarh is proud of. So the site opens on one of them: the new Vidhan Sabha, rebuilt as a blue point cloud. Scrolling flies you from its plan down to its main gate. Around it, calm Swiss editorial pages present a contractor's record.

## Tokens

**Colour.** DVPL blue `#0c5cb0`, taken from the logo, is the only accent. Everything else is neutral.

| Role | Token | Hex |
|---|---|---|
| Accent | `--dvpl-blue` | `#0c5cb0` |
| Page | `--paper` | `#f4f3ef` |
| Text | `--ink` | `#111317` |
| Dark sections | `--night` | `#04060c` |
| Muted text | `--muted` | `#45474c` |
| Hologram only | `--ice` | `#bfe8ff` |

**Type.** One family carries the site.
- Inter Tight Variable for everything.
- IBM Plex Mono only for small data (specs, coordinates).
- The scale runs from `--t-display` (up to 10rem) to body at 1.125rem.

**Grid.**
- 12 columns on desktop, 8 on tablet, 4 on phone.
- Margins `clamp(20px, 4vw, 64px)`.
- Spacing comes from a 4-based scale, `--s1` to `--s10` (4 to 128 px).
- Section gap: `clamp(48px, 5vw, 80px)`.

**Shape.** Square corners everywhere. Hairline rules appear only on section labels and data rows.

**Motion.**
- Reveals: 0.45–0.7 s.
- Photo windows: 0.9 s.
- Page curtain: 450 ms in, 600 ms out, `cubic-bezier(.7,0,.2,1)`.
- Typing: 15 ms per letter.
- Logo marquee: 60 s per loop.

## Signature pieces (DVPL only: don't reuse as they are)

| Piece | What it means | Where |
|---|---|---|
| Vidhan Sabha point-cloud hero | The landmark they built, flown into: plan → drone → eye level → the main gate and statue. A cursor wake parts the points. | `lib/hologram/*`, `components/hero/VidhanSabhaHero.tsx` |
| Blue page curtain with the destination's name | The brand blue as the page-change moment. | `components/site/PageTransition.tsx` |
| Where DVPL builds | Every project city in large type, with a light moving through the list and a small India map glowing beside it. | `components/sections/CityScroll.tsx` |
| India presence map forming from Raipur | The outline draws, then state lines, then project points spread out from the home city. | `components/sections/PresenceExplorer.tsx` |
| How DVPL works blueprint | One drawn building goes up through the six execution stages as you scroll. | `components/sections/BuildStages.tsx`, `BuildDrawing.tsx` |
| Opening doors | The Vidhan Sabha front opens onto its chamber. | `components/sections/OpeningDoors.tsx` |
| Three businesses on one blue line | EPC, realty and mining as steps on a line that draws. | `components/sections/BusinessSteps.tsx` |
| "Since 1989" typed heading | The founding year, typed once. | `components/ui/TypeHeading.tsx` |
| Evaraa 3D floor picker | A realty project you can pick floors in, with realistic trees. | `components/evaraa/`, `/realty/evaraa/`: on GitHub, not yet pulled here. Describe it in this file after `git pull`. |

## Reusable patterns

Use these in any study. The last column shows where they have been used already, so a third study can see what's getting familiar.

| Pattern | Notes | Files | Used in |
|---|---|---|---|
| Scroll-position progress | Ties any effect to scroll, both ways, so a fling can't skip it. | `lib/scrubWall.ts` | DVPL, Avinash |
| Fling-safe reveals | `data-reveal` = `up`, `mask`, `rule`, `stagger` or `asm`. Auto-tagged. On a hard scroll, content shows at once and nothing stays hidden. | `components/site/ScrollFx.tsx`, `lib/scrollSpeed.ts` | DVPL, Avinash (scrollSpeed) |
| Window-opening photo grid | 4:3 photos in even rows, each opening from its lower-left corner once. | `components/ui/WindowGrid.tsx` | DVPL; Avinash as `PhotoGrid` |
| Even photo set with a colour-block wipe | Same frame shape, rows aligned; a brand-colour block crosses each frame once. | `components/ui/Assembly.tsx` | DVPL |
| 3D photo wall | Tiles tumble forward from a dim cluster into a grid, pinned. `lastTileFill()` keeps the last row full. | `components/projects/FlightWall.tsx`, `WallTile.tsx` | DVPL |
| Staircase wall | Columns rise from a centre-high staircase into even rows. Not pinned. | `components/projects/CompletedWall.tsx` | DVPL |
| Word-by-word message | A letter assembles from the right, word by word, pinned if it fits. | `components/sections/DeskMessage.tsx` | DVPL |
| Team behind a pinned title | Portraits scroll past a fixed title that inverts over them; each is sized so nobody is cut off. | `components/sections/TeamScroll.tsx` | DVPL |
| Filling timeline | A centre line fills as you scroll; milestones light up and their photos open from the line. | `components/sections/JourneyTimeline.tsx` | DVPL |
| Hold-and-slide row | Drag, swipe, arrow keys or dots; loops; never moves by itself. | `components/sections/LandmarkSlider.tsx` | DVPL |
| Logo marquee | Two rows running opposite ways in the logos' own colours; `mix-blend-mode: multiply` hides baked-in white. | `components/sections/Directory.tsx` | DVPL |
| Frosted menu sheet | A full-width sheet drops from the header and blurs the page. | `components/site/SiteHeader.tsx` | DVPL |
| Ruled numbers grid | Metrics with row lines and a one-time count-up. | `components/ui/MetricGrid.tsx` | DVPL |
| Gallery by sector | Builds itself from the project pictures. | `components/sections/PhotoGallery.tsx` | DVPL |
| Point-cloud engine | One draw call, a shuffled buffer so quality drops by subsampling, performance tiers, 2D canvas fallback. | `lib/hologram/sampler.ts`, `perf.ts`, `fallback.ts` | DVPL |
| Headless test driver | Modes `--fling`, `--nav`, `--map`, `--menu` and more. | `scripts/shoot.mjs` | DVPL, Avinash |

The wall, desk and team motions are our own code, made from screenshots of paid Skiper UI demos. Never paste that kit's source.

## Tried and dropped

- **A long-lens hero (12–30°):** it made the building look like a toy model on a table. Use real lenses, 32–42°.
- **"01 / 02" section numbers and tiny grey mono labels:** they get lost while scrolling.
- **Micro-graphics that carry no data.**
- **Photos at varied sizes and offsets:** the user wants even grids.
- **Visual clutter:** many dividers, grey section bands ("grey reads as footer") and big white gaps under headings.
- **Reveals triggered only on entering the screen:** a fast scroll skipped them. For example, the first version of the map draw-in. Both were rebuilt on scroll position.
- **"Media → Achievements" pointing to the QHSE page.** It now goes to `/media/#achievements`.
- **Testimonials:** left out, because none can be attributed.
- **Financial credentials:** built, but hidden behind `FEATURES.credentials` until DVPL approves them.

## Not built yet

- A pass on real phones: the map forming, slider and gallery swipes, and the footer map.
- Writing up Evaraa in this file once it is pulled.
