# GradeOps

**Highway Earthwork & Mass-Haul Optimisation**

A browser-based civil engineering workstation that turns reduced survey measurements into daylighted cross-sections, earthwork quantity sheets, material balances and constrained minimum-cost haul allocations.

**[Live application](https://dipayansardar73-decode.github.io/GradeOps/) · [Sample technical report](https://dipayansardar73-decode.github.io/GradeOps/reports/synthetic-study.html) · [Methodology](docs/METHODOLOGY.md) · [Verification](docs/VERIFICATION.md)**

By **Dipayan Sardar**, Department of Civil Engineering, Jadavpur University, India.

![Actual GradeOps engineering workstation](docs/screenshots/overview.png)

Highway excavation and embankment seldom balance at the same location. GradeOps connects survey interpretation, independent cut/fill geometry, material shrink/swell assumptions, borrow/waste planning and transportation costs in one inspectable workflow. The independent synthetic study is not an official NHAI or NH-748A project analysis.

## Working features

- Validated metric survey and formation CSV import; portable project JSON import/export and browser autosave.
- Editable left/right widths, crossfalls, formation control RLs, vertical shift and cut/fill slopes.
- Interactive longitudinal profile linked to selected cross-sections, with first daylight intersections and exact linear cut/fill integration.
- AEA or interpolated-midpoint prismoidal interval volumes, explicit survey-gap exclusions and incomplete daylight warnings.
- Separate bank, loose and compacted-equivalent material ledgers; pre-allocation cumulative mass diagram.
- Continuous minimum-cost flow with reverse residual arcs, optional bounded borrow, bounded reusable disposal, material compatibility, prohibited routes, custom distances, directional rates and maximum haul limits.
- Independently accounted unsuitable bank/loose waste ledger, infeasibility diagnostics and nearest-pair baseline comparison.
- Scenario snapshots and full downstream recomputation; cost categories and payload-aware loose-volume trip estimates.
- Self-contained printable HTML reports containing actual SVG geometry, quantity/allocation CSVs and JSON backups.
- Responsive interface; all study calculations run locally in the browser with no Python, server, API key or authentication requirement for visitors.

## Quick start

Node.js 22.12+ and npm:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The synthetic corridor loads automatically; **Survey & terrain → Load synthetic example** resets it. Select a station in the profile, edit geometry in **Longitudinal profile**, then inspect quantities, material balance and haul allocations. Snapshot a scenario before changing inputs. **Technical report** exports the current complete calculation record.

```sh
npm test
npm run verify:export
python3 -m venv .venv
.venv/bin/pip install -r python/requirements.txt
.venv/bin/python -m pytest python -q
npx playwright install --with-deps chrome
npm run test:browser
npm run build
```

The build is `dist/`, using relative asset paths so it works below `/GradeOps/`. GitHub Actions verifies numerical fixtures, independent LPs and the production browser before publishing. In GitHub repository **Settings → Pages**, select **GitHub Actions** as the source.

## Architecture

```mermaid
flowchart LR
  A[Survey CSV / project JSON] --> B[Validated metric inputs]
  F[Formation controls and geometry] --> G[Piecewise-linear cross-sections]
  B --> G
  G --> Q[Independent cut / fill areas]
  Q --> V[AEA / prismoidal intervals]
  V --> M[Bank / loose / compacted ledgers]
  M --> C[Pre-allocation mass curve]
  M --> O[Browser minimum-cost flow]
  R[Sites / material / route constraints] --> O
  O --> E[Allocation schedule / costs / reports]
  V --> E
  O -. independent checks .-> P[SciPy HiGHS LP]
```

Pure TypeScript functions in `src/engine/` are independent of React. SVG plots use calculated geometry, not stock drawings. React handles state and workspaces; browser-local persistence uses a versioned, validated schema. Python only generates teaching data and independently verifies numerical outputs.

## Equations and data

`d(x) = ground − formation`; `A_cut = ∫max(d,0)dx`; `A_fill = ∫max(−d,0)dx`. Geometry splits at every polyline vertex and zero crossing. `V_AEA = L(A₁+A₂)/2`; `V_prismoidal = L(A₁+4Aₘ+A₂)/6`. Missing daylight or excessive longitudinal gaps exclude affected volumes.

Reusable compacted-equivalent supply = bank cut × reuse fraction × bank-to-compacted factor. Optimise `Σxᵢⱼ(distance × haul rate + handling + procurement + disposal)`, under explicit capacity, demand, compatibility and route constraints. Default distances use interval midpoint chainages, not verified routes. See [the full modelling assumptions](docs/METHODOLOGY.md).

The reproducible 1 km teaching survey has 21 stations at 50 m intervals and 41 offsets per station. The source formula, original CSV, formation and backup project are in `data/synthetic/`. The example uses assumed 22 m formation width and user-editable material/price factors. It is not field-survey data.

## Independent benchmarks

| Fixture | Independent expected result |
|---|---|
| GEO-01: 10 m width, 2 m fill, 2H:1V | Fill 28 m²; cut 0 |
| GEO-02: 10 m width, 1.5 m cut, 1.5H:1V | Cut 18.375 m²; fill 0 |
| GEO-03: bounded mixed section | Cut 2.5 m² and fill 2.5 m² |
| VOL-01 | AEA 400 m³ |
| VOL-02 | Prismoidal 393.333333 m³ |
| MAT-01 | 800 bank / 960 loose / 720 CE m³; borrow 180 CE m³ |
| OPT-01 | 90 CE m³-km, INR 1,800, 0.45 km weighted mean |

OPT-01's globally nearest-pair heuristic produces INR 2,200; the optimiser returns the independently specified lower-cost allocation. This is an illustrative benchmark, not an observed highway saving. See [actual executed checks](docs/VERIFICATION.md).

## Scope and limitations

GradeOps is a preliminary engineering prototype. No construction approval, slope stability, pavement/vertical-curve design, verified haul routes, contract compliance or field accuracy is claimed. Unsuitable and reusable waste have independently configured capacities; users must apportion real shared disposal availability. Coordinate import, public Badami DEM processing, per-interval material stratigraphy, transition densification and 3D modelling are deferred. [Full limitations](docs/LIMITATIONS.md).

[Sources and software attribution](docs/SOURCES.md) identify the primary engineering references and HydroCorridor provenance inspected for a future public-data study. HydroCorridor was not modified. Original source code is MIT licensed; dependencies retain their own licenses.

## CV bullets

- Built GradeOps, a React/TypeScript workstation for survey processing, daylighted cross-section earthwork estimation, material balancing and preliminary highway construction planning.
- Implemented continuous minimum-cost haul allocation with capacity, compatibility and route constraints; verified results against independent SciPy HiGHS linear programmes and analytical engineering benchmarks.
- Developed linked SVG engineering plots, scenario comparisons and portable HTML/CSV/JSON reports, with numerical and production-browser checks in a GitHub Pages release pipeline.
