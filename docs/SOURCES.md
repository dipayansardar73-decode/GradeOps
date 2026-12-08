# Sources and attribution

Author: Dipayan Sardar, Department of Civil Engineering, Jadavpur University, India.

## Released dataset

Original analytical synthetic survey, generated reproducibly in python/generate_synthetic.py and src/engine/project.ts. Chainages 0–1000 m at 50 m intervals; offsets −40–40 m at 2 m intervals; 861 points in 21 sections. Local metric coordinates, arbitrary vertical datum. F(s)=100+0.005s. G(s,x)=F(s)+1.6 sin(2πs/400)+0.45 cos(2πs/170)+0.032x+0.25 cos(πx/30), with radians.

Example assumptions: 22 m formation, 1.5H:1V cut, 2H:1V fill, 0% crossfall, 85% reuse, 1.20 loose/bank, 0.90 compacted/bank, INR 20/CE m³-km. Borrow B1 and waste W1 are hypothetical configurable sites; no real land access or disposal approval is implied.

## Consulted primary sources

- [FHWA Earthwork Design](https://highways.fhwa.dot.gov/federal-lands/pddm/dpg/earthwork-design): AEA Equation 9.5.1A(1), shrink/swell discussion. Checked 8 December 2026.
- [Google OR-Tools Minimum Cost Flows](https://developers.google.com/optimization/flow/mincostflow): node supply/demand, arc capacity/cost and conservation model. Checked 8 December 2026. GradeOps uses its own browser solver independently compared with SciPy HiGHS.
- [HydroCorridor source register](https://github.com/dipayansardar73-decode/HydroCorridor/blob/main/data/data_sources.csv) and [provenance](https://github.com/dipayansardar73-decode/HydroCorridor/blob/main/docs/PROVENANCE.md): inspected read-only, 8 December 2026. Its Badami derivative contains Copernicus GLO-30 DSM projected bilinearly to EPSG:32643 at 30 m, EGM2008 heights; OSM SH14 geometry is not a verified official project alignment. These are candidate future inputs only. No raster, road geometry, acquisition date or derived GradeOps quantities are invented here; public-data ingestion is deferred pending a transverse-sampling and coverage verification pipeline.

IRC:SP:84-2014 was supplied as contextual background. No specific clauses or compliance requirements from that standard are implemented or asserted. Current project-specific standards and contract provisions require separate review.

## Software

React (MIT), Vite (MIT), TypeScript (Apache-2.0), lucide-react (ISC), Vitest (MIT), Playwright (Apache-2.0), SciPy (BSD-3-Clause), pytest (MIT). Dependencies retain their own notices. No external image/stock imagery, map tiles, fonts, paid APIs or credentials are required by the shipped demonstration.
