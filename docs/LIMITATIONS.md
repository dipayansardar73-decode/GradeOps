# Release 1 limitations

- Preliminary quantity estimation and material movement planning only. No construction-ready quantities, contractual approvals, NHAI association or geotechnical certification.
- Synthetic survey is an analytical teaching scenario, not total-station observations or official NH-748A alignment data. Arbitrary vertical datum; local metric offsets.
- No pavement design, vertical curves, sight distance, automatic grade optimisation, slope stability, stratigraphy or material classification testing.
- Reduced chainage/offset CSV import only. Coordinate projection, instrument setup and raw angle/distance reduction are deferred.
- Piecewise-linear terrain between observed offsets; no extrapolation. AEA and interpolated-midpoint prismoidal estimates do not resolve unsurveyed terrain detail. No automatic insertion of cut/fill transition stations.
- Maximum longitudinal gap is enforced; incomplete intervals are omitted. Partial totals and diagnostic allocations are labelled. Disconnected spans must be reviewed separately.
- Default travel distances use midpoint chainage differences; they are not planned/verified haul routes. User-supplied route distances and restrictions are supported.
- Single corridor material class ('common'), with selectable fill compatibility and named borrow materials. Per-interval geotechnical material classes are deferred.
- Reusable disposal CE capacity and unsuitable disposal bank capacity are independently configured. Users must apportion a real site's shared physical capacity; no coupled optimisation across the two ledgers.
- All costs and material conversion factors are assumptions; no market-price claims. Whole truckloads round up per allocation and are not a fleet/dispatch schedule.
- Scenario snapshots remain in memory during a session. Current project autosaves to this browser; export JSON for durable portable backups. No backend/accounts or collaborative storage.
- Public Badami terrain demonstration and 3D corridor viewer are deferred. HydroCorridor was inspected read-only; no source data was imported or altered.
- SVG plots use vertical exaggeration and are for inspection, not engineering drawing sheets at a certified scale.
