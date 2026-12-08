# Engineering methodology

GradeOps 1.0 implements a static preliminary earthwork and construction-planning study. Earthwork formation levels are distinct from final pavement levels. All geometry uses metres in a local transverse coordinate system. Raw total-station angle/distance reduction and alignment projection are not implemented.

## Input contract

Survey CSV requires point_id, chainage_m, offset_m, ground_rl_m, source. Chainage accepts decimal metres and kilometre notation (1+250). The parser rejects missing elevations, duplicate station offsets/point IDs, nonmetric schemas, malformed CSV and fewer than two offsets per station. At least two stations are required. Limits are 50,000 points and 500 stations. Source labels preserve the user's declarations; the application does not authenticate field observations. Formation CSV requires chainage_m, formation_rl_m and at least two unique controls.

The largest permitted longitudinal interpolation gap is configurable. Intervals exceeding it are excluded and explicitly flagged. Terrain is never extrapolated outside surveyed offsets. Chainage limits select fully bounded surveyed intervals; unmatched limits trigger a partial coverage warning. A formation control profile must cover each evaluated section.

## Cross-section geometry

The left/right formation edge levels are CL_RL − width × crossfall/100. Positive crossfall falls away from the centreline. Cut and fill slope ratios are H:1V, independently configurable. Starting at each edge, the engine chooses a cut slope rising outward if the local ground is above formation, or a fill slope falling outward if below. It intersects each surveyed linear segment in outward order and retains the first daylight point. No intersection means incomplete geometry and null areas; associated volumes are excluded.

Split the integration domain at all terrain and formation vertices and every zero crossing of d(x) = G(x) − F(x). Then:

- A_cut = ∫max(d,0) dx
- A_fill = ∫max(−d,0) dx

Each subinterval is linear, so trapezoidal integration is exact for this discretised transverse model. The centreline sign never classifies an entire section. Transverse terrain coverage and completeness are visible in the section register.

## Interval volume

Default Average End Area: V = L(A₁ + A₂)/2. Calculate cut and fill separately. Prismoidal option: V = L(A₁ + 4Aₘ + A₂)/6. Midpoint terrain is obtained by averaging the two linearly interpolated end-section ground surfaces at their combined offset vertices within common coverage. Midpoint formation is evaluated from the supplied piecewise-linear profile. Midpoint geometry is recomputed, including daylight intersections. It is an interpolated model, not a measured section. Missing midpoint coverage excludes that interval. Neither method corrects for alignment curvature, abrupt material boundaries or sparse longitudinal terrain sampling. No automatic transition densification is claimed.

## Material accounting

Reusable bank = bank cut × reusable fraction. Reusable loose = reusable bank × bank-to-loose factor. Reusable CE = reusable bank × bank-to-compacted factor. Unsuitable bank = cut − reusable bank. Fill demand is compacted volume. Cumulative mass at each interval end = cumulative (reusable CE − fill). Borrow is not inserted into this pre-allocation curve.

Every site's conversion factors apply only when reporting its allocations back to bank and loose volumes. Transport locations are interval midpoint chainages, an approximation to distributed earthwork. The default haul distance is absolute chainage difference / 1000. Users can override routes with measured distances, direction-specific rates/handling or prohibitions.

## Optimisation

Minimise Σxᵢⱼ(dᵢⱼrᵢⱼ + handlingᵢⱼ + procurementᵢ + disposalⱼ). Nonnegative quantities, exact fill demands, all cut supply assigned, bounded optional borrow, bounded optional waste, compatibility, permitted routes and maximum haul distance are enforced. No borrow-to-waste arcs exist. All costs must be nonnegative.

The browser implements continuous minimum-cost flow using successive shortest augmenting paths with Bellman–Ford and reverse residual arcs. A reservoir balances optional borrow and waste. Flow can reverse previous choices; it is not a greedy nearest-neighbour allocation. TypeScript outputs are independently checked with a direct SciPy HiGHS linear program with cut/fill equalities and borrow/waste inequalities. The nearest permitted pair heuristic is shown as a separate baseline. Percentage comparisons appear only when both allocations are feasible and cost bases match. Infeasible solver flows are diagnostic, with unmet fill and unassigned cut shown explicitly. Constraints are never silently relaxed.

Unsuitable excavation is a separate bank-volume minimum-cost disposal problem. Waste sites declare independent capacities for reusable CE and unsuitable bank ledgers. These are not a shared physical capacity; users must apportion site availability appropriately. Unsuitable haul uses the same numeric rate but explicitly per bank m³-km, and waste costs per bank m³. Route overrides with UI1, UI2 etc. affect unsuitable sources. No single globally optimal model across coupled physical capacities or multiple material grades is claimed.

## Costs and equipment

Excavation cost = cut bank × assumed excavation rate; compaction cost = compacted fill × compaction rate. Reusable and unsuitable ledgers separately itemise haul, handling, borrow procurement and disposal. Total scenario cost includes both ledgers plus excavation and compaction without duplicate category charges. Dispatch uses loose volume, with effective truck capacity = min(loose capacity, payload / loose density) when both payload and density are supplied. Whole trips round up separately per allocation; this does not imply fleet scheduling or verified production rates.

## References consulted

FHWA Earthwork Design, supplement to PDDM 9.5.1, headings “Determination of Excavation and Embankment Volumes” (Equation 9.5.1A(1)) and “Shrink and Swell Factors”: https://highways.fhwa.dot.gov/federal-lands/pddm/dpg/earthwork-design

Google OR-Tools Minimum Cost Flows, network supplies/demands and flow conservation: https://developers.google.com/optimization/flow/mincostflow

These references support the modelling concepts, not validation of this project's assumed dimensions, slopes, costs or actual highway compliance. The app does not bundle OR-Tools or reproduce copyrighted standard text.
