# Verification record

Executed locally on 8 December 2026 (Asia/Kolkata), before publication. These checks verify the discretised software model; they do not establish survey accuracy or construction readiness.

| Check | Actual result |
|---|---|
| `npm test` | 49 TypeScript tests passed |
| `npm run verify:export` | 41 solver cases, deterministic datasets and sample report generated |
| `.venv/bin/python -m pytest python -q` | 46 tests passed, including 41 browser-solver comparisons against independent SciPy HiGHS LPs |
| `npm run test:browser` | 7 production Chrome workflows passed |
| `npm run build` | TypeScript compilation and Vite production build passed |
| npm dependency audit after test-runner update | 0 reported vulnerabilities |

## Analytical fixtures

GEO-01: fill 28 m²; cut zero. GEO-02: cut 18.375 m²; fill zero. GEO-03: bounded integration cut 2.5 m² and fill 2.5 m². VOL-01: 400 m³ AEA. VOL-02: 393.333333333 m³ prismoidal. MAT-01: 800 reusable bank / 960 loose / 720 CE m³, 200 unsuitable bank m³, 180 CE m³ borrow need; borrow limited to 100 leaves 80 CE m³ unmet. OPT-01: S1→F1 100, S2→F2 100; 90 CE m³-km, INR 1,800, weighted mean 0.45 km. Separate nearest-pair baseline: INR 2,200.

Expected values are specified independently, not computed by the tested functions. Geometry checks include zero crossings, asymmetric mixed cut/fill, first daylight intersections, missing coverage, interpolation bounds and excessive longitudinal gaps. Solver checks include prohibited routes, custom costs/distances, borrowing limits, constrained disposal, incompatible materials, zero quantities and invalid conversion factors. Conservation residuals are checked explicitly.

## Independent solver comparison

`python/export-verification.ts` exports 40 reproducibly seeded constrained transport cases plus the complete synthetic corridor to an ignored generated JSON file. `python/test_reference.py` independently constructs a SciPy linear programme using explicit cut/fill equality constraints and borrow/waste capacity inequalities. It does not use the browser reservoir or shortest-path code. Feasibility and optimal objective agree for all 41 cases; feasible allocations satisfy node conservation and capacity checks.

Default synthetic AEA output: 17,454.236286674 bank m³ cut; 8,567.765897737 compacted m³ fill; 13,352.490759305 CE m³ reusable supply; zero borrow; 4,784.724861568 CE m³ surplus disposal; 2,618.135443001 bank m³ unsuitable cut. Reusable allocation cost INR 119,121.344318360 at assumed rates, workload 2,367.523569742 CE m³-km, residual approximately 1.14×10⁻¹³ CE m³. Unsuitable disposal is a separate feasible ledger.

## Production browser evidence

The seven Playwright tests run against the production build in Chrome:

1. Synthetic load, profile station selection and synchronised daylighted section.
2. Formation shift recomputes quantities and scenario comparison.
3. Malformed survey rejection, valid survey import and synthetic reset.
4. Transport allocation selection, infeasible zero-distance limit and restoration.
5. HTML report with three actual SVG plots, quantity CSV and JSON backup contents.
6. Project backup import and persistence after browser reload.
7. Mobile navigation and no horizontal page overflow at 390 px.

All workflows assert no uncaught browser exceptions. Screenshots in docs/screenshots are captured from the actual application. Current-state exports use the same computed model as displayed tables. Sample report is generated from that model, with independently specified analytical and LP tests as the verification basis.

The release workflow repeats numerical, LP and production-browser checks before deployment. Public deployment verification is recorded separately after the first successful Pages run.

## Public deployment verification

The [release run 48130677608](https://github.com/dipayansardar73-decode/GradeOps/actions/runs/48130677608) completed successfully for application commit `b731c2c15131c43b70727120b5c733303fd831fc`. Both `verify` and `deploy` jobs passed. Public verification followed deployment at the midnight boundary of 8–9 December 2026 IST.

- Public application: https://dipayansardar73-decode.github.io/GradeOps/
- All 7 production-browser workflows passed against that public URL without authentication (7.1 seconds).
- Live browser console check returned no warnings or errors.
- Public sample report returned HTTP 200 without authentication: https://dipayansardar73-decode.github.io/GradeOps/reports/synthetic-study.html
- Synthetic load, linked station geometry, formation recomputation, import validation, constraint infeasibility/restoration, allocation matrix, report/CSV/JSON exports, persistence and mobile navigation were exercised.

GitHub emitted a non-blocking notice that some action wrappers target the deprecated Node 20 runtime and were forced to Node 24. The application build uses Node 22; all verification and deployment steps succeeded. The documentation-only record commit skips CI; deployed application code remains the verified commit above.
