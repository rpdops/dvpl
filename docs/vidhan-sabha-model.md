# Vidhan Sabha model: sources and approximations

The hero model is an **architectural approximation** of the new Chhattisgarh Vidhan Sabha, Sector 19, Nava Raipur (Atal Nagar). It aims to be recognisable, not dimensionally accurate.

## References used

| Reference | What it gave us |
|---|---|
| DVPL gallery photo `gallery/nvs.webp` (front, near ground level, during construction) | Front elevation: G+2/G+3 wings, central portico with paired columns, stepped tower and drum dome, corner pavilions with domes and ground-floor colonnades |
| Wikimedia Commons, *Chhattisgarh New Vidhan Sabha, Sector 19, Atal Nagar* (Wikiuser829, CC BY-SA 4.0, 29 Oct 2025) | Whole-complex view from a raised angle: dome count (~11), symmetric three-part composition, giant portico on a raised entrance, 4-column mid-pavilion porches, 6-column end colonnades, curved elevated forecourt ramp around a lawn, boundary wall and gates |
| India TV photo gallery, 31 Oct 2025 (interiors) | Assembly chamber with a leaf-pattern ceiling and an elongated leaf-shaped skylight (drawn as a leaf outline on the rear chamber roof) |
| Oneindia and Dynamite News lead photographs, Oct–Nov 2025 (ground level, front) | The central portico: six giant columns across the front with returns, a deep entablature, flat-topped towers either side, the dome close behind on a low drum, and a long retaining wall in front of the terrace |
| DVPL Events photographs, 1 Nov 2025 | The portico from the lawn; the chamber's leaf-pattern ceiling |
| Reference photograph supplied by the studio (statue on its pedestal, garlanded, in a garden) | The statue's standing form, kurta, jacket and dhoti, the garland, and a pedestal with three inscribed panels |
| IANS / Lokmat Times / PMIndia, 1 Nov 2025 | The Prime Minister unveiled a bronze statue of Atal Bihari Vajpayee at the new Vidhan Sabha at its inauguration, set amid landscaped gardens |
| PMO / PTI (ThePrint), 1 Nov 2025 | Three wings: A (assembly secretariat), B (main chamber, Central Hall, offices of the Speaker and Chief Minister), C (ministers' offices); about 51 acres |

## What is read from photographs
- Symmetry about the central axis; centre block taller than the wings
- One large drum dome over the centre, two smaller domed towers at the centre block's front corners
- Per wing: a domed mid-pavilion with a four-column porch, a small dome behind it, and an end pavilion with two domed towers and a six-column ground-floor colonnade
- Giant order at the main entrance: six columns across the front plus two returns each side, on a raised terrace behind a long retaining wall
- Curved ramps rising around a front lawn to the entrance terrace
- Storey counts: centre G+4; wings G+3; end-pavilion fronts G+2

## What is inferred (no published plan was found)
- Plan depth and the **courtyard layout** (two courtyards per wing, a rear range)
- The **rear chamber volume** behind Wing B and the position of the skylight on its roof
- Exact dimensions: the model is about 400 m across. That is consistent with the photo's proportions and a 51-acre site, but it is not surveyed.
- Which dome sits over which hall. Labels name wings only.
- **Where the statue stands.** Reports say landscaped gardens; the exact position is not published. It is placed on the main axis inside the gate, in a round plaza with palms, because that is where the camera ends.
- **The main gate.** No photograph of it was found. Two tall capped piers with finials, iron leaves standing open and lower side piers are a plausible stand-in.

## Camera and scale (second pass)
The first version used a long lens (12–30°) that flattened the building into a tabletop model. The camera now uses real lenses (36–44°) and flies from a high plan view, through a three-quarter drone view, to eye level on the forecourt, so the portico and dome rise above the viewer and the wings recede. The survey grid was removed; a ground that thins towards the horizon, the road, street lights and a far tree line give scale instead.

## The gate approach (third pass)
The flight was lengthened (hero `440vh`) and given a fourth key: after eye level from the road, the camera drops to standing height, narrows to a 32° lens and pushes in to the main gate, with the statue framed between the piers and the portico and dome beyond. The statue is drawn mostly from contour lines (hems, shoulders, neck, head, side silhouettes, button line) with a dim surface fill and the garland as the brightest line, so it reads as a figure rather than a bright blob.

## How to improve fidelity
1. Ask DVPL for a site plan or roof plan, or architectural GA drawings at any level of detail. Swapping dimensions in `lib/hologram/vidhanSabha.ts` takes minutes.
2. A licensed drone or satellite view would settle the courtyard question.
3. Façade bay counts can be tuned per block through the `bay` parameter.
