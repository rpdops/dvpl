# Vidhan Sabha model: sources and approximations

The hero model is an **architectural approximation** of the new Chhattisgarh Vidhan Sabha, Sector 19, Nava Raipur (Atal Nagar). It aims to be recognisable, not dimensionally accurate.

## References used

| Reference | What it gave us |
|---|---|
| DVPL gallery photo `gallery/nvs.webp` (front, near ground level, during construction) | Front elevation: G+2/G+3 wings, central portico with paired columns, stepped tower and drum dome, corner pavilions with domes and ground-floor colonnades |
| Wikimedia Commons, *Chhattisgarh New Vidhan Sabha, Sector 19, Atal Nagar* (Wikiuser829, CC BY-SA 4.0, 29 Oct 2025) | Whole-complex view from a raised angle: dome count (~11), symmetric three-part composition, 8-column giant portico on a raised entrance, 4-column mid-pavilion porches, 6-column end colonnades, curved elevated forecourt ramp around a lawn, boundary wall and gates |
| India TV photo gallery, 31 Oct 2025 (interiors) | Assembly chamber with a leaf-pattern ceiling and an elongated leaf-shaped skylight (drawn as a leaf outline on the rear chamber roof) |
| PMO / PTI (ThePrint), 1 Nov 2025 | Three wings: A (assembly secretariat), B (main chamber, Central Hall, offices of the Speaker and Chief Minister), C (ministers' offices); about 51 acres |

## What is read from photographs
- Symmetry about the central axis; centre block taller than the wings
- One large drum dome over the centre, two smaller domed towers at the centre block's front corners
- Per wing: a domed mid-pavilion with a four-column porch, a small dome behind it, and an end pavilion with two domed towers and a six-column ground-floor colonnade
- Eight-column giant order on a raised terrace at the main entrance
- Curved ramps rising around a front lawn to the entrance terrace
- Storey counts: centre G+4; wings G+3; end-pavilion fronts G+2

## What is inferred (no published plan was found)
- Plan depth and the **courtyard layout** (two courtyards per wing, a rear range)
- The **rear chamber volume** behind Wing B and the position of the skylight on its roof
- Exact dimensions: the model is about 400 m across. That is consistent with the photo's proportions and a 51-acre site, but it is not surveyed.
- Which dome sits over which hall. Labels name wings only.

## How to improve fidelity
1. Ask DVPL for a site plan or roof plan, or architectural GA drawings at any level of detail. Swapping dimensions in `lib/hologram/vidhanSabha.ts` takes minutes.
2. A licensed drone or satellite view would settle the courtyard question.
3. Façade bay counts can be tuned per block through the `bay` parameter.
