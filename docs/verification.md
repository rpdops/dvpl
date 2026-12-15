# Content inventory and verification record

Internal working document; it is not rendered on public pages. Audit date: 14 Dec 2026.

## How the live site was audited

`dvplindia.in` is a client-rendered React SPA (Vite build, Apache host). The `/home` HTML is an empty shell, so the audit read the production JS bundle (`/assets/index-DA-1WO_2.js`), which holds every route, label, text string and data array. Extracts are saved in `docs/reference/`:

- `live-site-copy.txt`: every visible text string longer than 25 characters
- `live-site-presence-map.json`: the "Our Presence" dataset (29 locations with completed and ongoing projects and coordinates)

`robots.txt` and `sitemap.xml` returned nothing over HTTPS (the site timed out on 443). Plain HTTP worked. No authentication was bypassed; only public assets were read.

**Not inspected:** the 64-page company profile PDF (`/DB/profile.pdf`). Profile-derived facts come from the VOINA brief's summary and are marked `historical-profile`. The CRISIL report was not inspected either.

## Live routes → new pages

| Live route | Component(s) | New location | Status |
|---|---|---|---|
| `/` `/home` | Loader, hero carousel, about text, counters (35+, 13, 100+, 500+, 3000+, 240+), green-rated carousel, latest projects carousel, client logo marquee | `/` sections 01–12 | Migrated |
| `/about` | Timeline (1989, 2012, 2025), mission, vision, values | `/company/` 02–03 | Migrated |
| `/dirdesk` | Leadership message (Dinesh Kumar Patel, on behalf of promoters and WTDs) | `/company/#leadership`, home 10 | Migrated (trimmed) |
| `/whatbuild` `/services` | Ten service areas with descriptions | `/infrastructure/`, home 06 | Migrated (rewritten tighter) |
| `/ourteam` | Promoters, WTDs, directors, president, VPs, key personnel with photos | `/company/#leadership` | Names migrated; **photos withheld pending approval** |
| `/ourmaps` | Leaflet map, 29 cities | Home 07 SVG survey map, `/projects/?state=` | Migrated; 4 coordinates corrected (below) |
| `/ourclients` | 12 client logos | Home `#clients`, `/company/#clients` | Same 12 logos, taken from the live site (`/icons/*`), cropped to the logo square |
| `/insproject` | Infra vertical | `/infrastructure/` | Migrated |
| `/realestate` | Evaraa: logo, renders, amenities, RERA no., brochure lead form, sales contacts; pipeline (Motibagh, Satna, Sector 31) | `/realty/` | Migrated; **lead form not connected** |
| `/realestatemarina` | 31 Marina | `/realty/#marina` | Own section: logo, renders, RERA facts. Live page not read: its certificate expired 28 Oct 2026 |
| `/mining` | Putulpani block, 100.137 ha, 25 km from Keonjhar | `/mining/` | Migrated |
| `/completedproject` `/ongoingproject` `/project` | Filterable galleries with search by name, client, state, city | `/projects/` | Migrated + sector/state/status filters + detail pages |
| `/gallery` | Category gallery | `/media/` gallery | Migrated |
| `/certification` `/achievment` | ISO certificates, green-rated certificates, appreciation letters | `/media/#achievements`, `/quality/#certifications` | Awards and green ratings under Media; ISO list under Quality; certificate scans pending |
| `/policy` | Quality, HSE, CSR policy text | `/quality/` | Migrated |
| `/events` | 2 event photos (no captions or dates) | `/media/` | Both photos lead the page, captioned from what they show and the PMO record of 1 Nov 2025 |
| `/jointeam` | Life at DVPL, quote, culture text | `/careers/` | Migrated |
| `/rewardplicy` | Four employee awards with photos | `/careers/#recognition` | Names and awards migrated; photos withheld |
| `/explorecarrier` | Opportunities, job portal links (Naukri, Indeed, Glassdoor, AmbitionBox icons) | `/careers/` | Email route migrated; portal URLs not found in bundle |
| `/testimonial` | Testimonial | n/a | **Not migrated**: no attributable testimonials |
| `/contact` | Offices, hours, contact form | `/contact/` | Migrated; form not connected |
| Footer | Terms of use, privacy policy | `/legal/` | Migrated |

## Facts and their status

| Fact | Value used | Source | Status |
|---|---|---|---|
| Founding year | 1989 | Live site timeline + profile | **Conflict**: CRISIL says 1980. Confirm. |
| Incorporation | 4 June 2012, CIN U45209CT2012PLC000382 | Brief (MCA) + live site | Verified (CIN matches live site, which drops the last digit) |
| Metrics 35+ / 13 / 100+ / 500+ / 3000+ / 240+ lakh sq ft | as stated | Live site counters | Verified official; date them before launch |
| ₹1,000 crore turnover in 2025 | as stated | Live site timeline | Verified official |
| CRISIL A/Positive, A1, ₹1,688 cr, ₹6,853 cr order book | stored, hidden | Brief | **Client approval required** (`FEATURES.credentials`) |
| Vidhan Sabha inaugurated 1 Nov 2025 | as stated | PMO | Verified official (government) |
| Vidhan Sabha status | "Ongoing" | Live site map | Live site not updated since inauguration? Confirm DVPL scope and handover |
| Green ratings: CARO GRIHA 5, AIIA ASSOCHAM 5 GEM, IIM Sambalpur GRIHA 4, ESIC Indore GRIHA 3 | as stated | Live site | Verified official |
| IGNCA: CPWD second best project 2021 | as stated | Live site | Verified official |
| Clients | 19 | Live site logo wall (12: CPWD, NHAI, NBCC, AAI, NPCIL, NALCO, SECL, SECR, Bridge & Roof, MRIDC, CGMSC, MPIDC) + brief/profile names (7: RVNL, IRCON, NTPC, MECON, MP PWD, MHADA, NRANVP) | Logo wall verified-official; the 7 names need confirming |
| People and groups | as live site Our Team | Live site | Verified; **titles shown only where the profile gives them** (presidents and VPs) |
| Rishabh Agrawal "independent" | profile | Brief | Historical profile |
| Brijesh Kumar Patel (additional director, Mar 2026) | not shown | Brief (registry) | Confirm before adding |
| Evaraa RERA PCGRERA080725001945 | as stated | Live site | Verified official |
| Realty renders | Evaraa images | Live site (marked illustrative there) | Shown with an "illustrative render" note |
| Evaraa logo | `realestates/evaraa-logo.webp` | File supplied by the studio owner, 15 Dec 2026 | DVPL brand mark |
| 31 Marina logo | `realestates/31-marina-logo.webp` | Cover of DVPL's brochure filed with Chhattisgarh RERA (application 2656) | DVPL brand mark |
| 31 Marina facts | 288,363 sq m, 341 group housing buildings, 216 flats, mixed development | DVPL's "Brief details" filing, RERA application 2656 | Verified official |
| 31 Marina RERA no. and completion | PCGRERA010926002151, 17 Aug 2031 | realestateiq.in copy of the RERA record; number also on saireality.in | Check on rera.cgstate.gov.in. Total units left out: sources disagree (779 / 809) |
| 31 Marina renders | 4 images | All in DVPL's RERA brochure, which is a low-resolution scan; larger copies from saireality.in (lakeside, towers) and realestateindia.com (evening, villas) | DVPL's renders via agents: **replace with originals from DVPL before any launch**. Copies with a Housing.com watermark were not used |
| Mining: Putulpani, 100.137 ha | as stated | Live site | Verified; **operational status not stated** (auction award vs operating mine unconfirmed) |

## Projects

51 records (`content/projects.ts`): 46 `verified-official` from the live site, 4 `historical-profile` (HUDCO plus three profile-only), 1 `client-approval`.

Profile-only, status `unconfirmed` (never shown as ongoing): GMC Manendragarh, GMC Janjgir-Champa, Gevra associated infrastructure, RAPS spent-fuel storage (**sensitive**: publish only approved information).

Possible duplicates to confirm: "Hotel Janpath" (map, Delhi completed) and "IGNCA, Janpath" (gallery). Treated as one record. The two "Chhatrapati Sambhaji Nagar" map entries are the same PMAY project.

Not migrated: "Undisclosed" (Ernakulam, Kerala), which appears on the live map with no name.

### Coordinate corrections (live map → this site)
| City | Live map | Used | Why |
|---|---|---|---|
| Chhatrapati Sambhaji Nagar (1st entry) | 19.9975, 73.7898 | 19.886, 75.336 | Live value is near Nashik |
| Damanjodi | 20.65, 84.89 | 18.76, 82.92 | Live value is in Angul district |
| Sipat | 21.3, 81.8 | 22.13, 82.29 | Live value is near Raipur |
| Shahdol | 23.3, 80.15 | 23.3, 81.36 | Longitude off by about 1.2° |
| Deori | 20.72, 79.05 | 21.07, 80.37 | Deori, Gondia district |
| Goa | 15.30, 74.12 | 15.65, 73.83 | Dhargal (North Goa), not the state centroid |

## Images

All project photographs are DVPL's own, downloaded from `dvplindia.in`, and are about 600–1000 px wide. **High-resolution originals are needed** for full-bleed use. The Dee Vee House image is an illustration and is captioned as one. Leadership portraits were added in the third pass (below), at the studio's request.

The Wikimedia Commons photograph (CC BY-SA 4.0) was used only as a modelling reference and is not published on the site.


## Added in the second pass (14 Dec 2026)

| Item | Source | Notes |
|---|---|---|
| 12 client logos (`public/media/dvpl/logos/`) | dvplindia.in `/icons/*`, as shown on its client wall | Cropped to remove the tile shadow; names from the live site's captions (B&R = Bridge & Roof Co. (India) Ltd; MRIDCL = Maharashtra Rail Infrastructure Development Corporation) |
| Inauguration photographs (`events/`) | dvplindia.in Events page | Captioned there as the inauguration of the new Vidhan Sabha building |
| Award photographs (`employees/`) | dvplindia.in Rewards page | Matched to names and awards as published there |
| India outline and state lines (`content/indiaMap.ts`) | DataMeet India community, CC BY 4.0 | Outer boundary follows the Survey of India composite; the state layer predates the 2019 Jammu & Kashmir / Ladakh split |
| Navigation groups and labels | dvplindia.in header menu (bundle) | Our Journey, Verticals, Projects, Media, Human resource; Testimonial omitted (no content) |

## Added in the third pass (14 Dec 2026)

| Item | Source | Notes |
|---|---|---|
| 32 leadership portraits (`public/media/dvpl/people/`) | dvplindia.in Our Team page (bundle `/assets/*`, `/contacts/*`) | Matched by the name each photo is assigned to on the live page; re-encoded to WebP, 520 px max. Shown in greyscale, colour on hover |
| Director's Desk banner (`director-desk.webp`) | dvplindia.in Director's Desk page header | Captioned "Director's Desk · Photo: dvplindia.in"; the person in it is not named in the caption because the live page does not name them |
| Timeline images (`timeline/1989.webp`, `timeline/2025.webp`; 2012 reuses `dvhouse.webp`) | dvplindia.in "Our Journey Through Time" | The 1989 image is a watercolour portrait of Shri Nanji Bhai Patel and the 2025 image is a painted collage; both are captioned as a portrait / illustration, not as photographs |
| Statue of Atal Bihari Vajpayee (hero caption, model) | IANS, Lokmat Times and PMIndia reports, 1 Nov 2025; reference photo from the studio | Unveiled at the inauguration, bronze, in landscaped gardens. Its position on the site is inferred (see docs/vidhan-sabha-model.md) |
| Timeline, Nov 2025 milestone photo (`events/1000014731.webp`) | DVPL inauguration photograph, already on the Vidhan Sabha project page | Same image and credit ("Photo: DVPL") as on that page |
| Timeline spans ("23 years", "13 years") | Computed from the milestone years (1989, 2012, 2025) | No new fact; arithmetic only |
| Footer map (Dee Vee House) | The Google Maps embed in dvplindia.in's own footer (same `pb` URL, place "DEE VEE HOUSE") | Darkened by CSS filter only; "Directions" opens a Google Maps search for Dee Vee House, VIP Road, Raipur |

## Added in the fourth pass (15 Dec 2026)

Photo credits and concept labels were removed from the pages; only the notice bar, `/concept`, the link preview text and `noindex` remain. Unconfirmed project statuses show blank instead of "Status to confirm".

Freely licensed photographs added where DVPL had none, each of the facility the project belongs to:

| Project | File (Wikimedia Commons) | Author, licence | Why it fits |
|---|---|---|---|
| NALCO 5th stream, Damanjodi | [NALCO_Alumina_Refinery.jpg](https://commons.wikimedia.org/wiki/File:NALCO_Alumina_Refinery.jpg) | DRajkhowa, CC BY-SA 4.0 | NALCO's alumina refinery (its only one is at Damanjodi) |
| Ash handling, Sipat | [NTPC_(2_x_500)_units.jpg](https://commons.wikimedia.org/wiki/File:NTPC_(2_x_500)_units.jpg) | Saket swagat sahoo, CC BY-SA 3.0 | Described as "NTPC, Sipat (C.G)" |
| Sindri land development | [Sindrifertilizer2.jpg](https://commons.wikimedia.org/wiki/File:Sindrifertilizer2.jpg) | Xyzabc1817, CC0 | The fertiliser plant at Sindri |
| Associated infrastructure, Gevra | [GEVRA_DUMPERS.jpg](https://commons.wikimedia.org/wiki/File:GEVRA_DUMPERS.jpg) | Meemoprasad, CC BY-SA 3.0 | Dumpers at the Gevra mine, Korba |

Left without a photograph:
- GMC Gondia, GMC Manendragarh, GMC Janjgir-Champa, Botanical Garden Noida, Niwas Complex Gandhinagar, Housing Nava Raipur, PMAY Indore, ICAI Noida: Commons only has other buildings in these towns.
- RAPS spent-fuel facility: a plant photo exists, but the brief marks the facility sensitive (DVPL-approved information only).

Rejected: dvplindia.in's `gallery/sipat.png` is a stock photograph of a nuclear plant with cooling towers, not NTPC Sipat.
