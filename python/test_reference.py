"""Independent continuous LP verification using SciPy HiGHS, not residual-flow code."""
import json
from pathlib import Path
import numpy as np
import pytest
from scipy.optimize import linprog

ROOT = Path(__file__).resolve().parents[1]
CASES = json.loads((ROOT / 'data/synthetic/solver-verification.json').read_text())

def reference(case):
    nodes, options = case['nodes'], case['options']
    edges, costs = [], []
    for s in nodes:
        if s['kind'] not in ('cut', 'borrow'):
            continue
        for t in nodes:
            if t['kind'] not in ('fill', 'waste') or (s['kind'] == 'borrow' and t['kind'] == 'waste'):
                continue
            if t['kind'] == 'fill' and t.get('accepts') != 'any' and s.get('material') != t.get('accepts'):
                continue
            r = next((r for r in options['routes'] if r['source'] == s['id'] and r['target'] == t['id']), {})
            distance = r.get('distance', abs(s['chainage'] - t['chainage']) / 1000)
            if r.get('prohibited') or distance > options['maxHaul']:
                continue
            edges.append((s['id'], t['id']))
            costs.append(distance * r.get('rate', options['rate']) + r.get('handling', options['handling']) + (s.get('unitCost', 0) if s['kind'] == 'borrow' else 0) + (t.get('unitCost', 0) if t['kind'] == 'waste' else 0))
    equality, eq_rhs, bounds, bound_rhs = [], [], [], []
    for n in nodes:
        row = [int(n['id'] == e[0] if n['kind'] in ('cut', 'borrow') else n['id'] == e[1]) for e in edges]
        if n['kind'] in ('cut', 'fill'):
            equality.append(row)
            eq_rhs.append(n['quantity'])
        else:
            bounds.append(row)
            bound_rhs.append(n['quantity'])
    if not edges:
        feasible = all(n['quantity'] == 0 for n in nodes if n['kind'] in ('cut', 'fill'))
        return feasible, 0
    lp = linprog(costs, A_ub=np.array(bounds) if bounds else None, b_ub=bound_rhs or None, A_eq=np.array(equality) if equality else None, b_eq=eq_rhs or None, bounds=(0, None), method='highs')
    return lp.success, lp.fun if lp.success else None

@pytest.mark.parametrize('case', CASES, ids=[c['name'] for c in CASES])
def test_browser_solver_against_independent_lp(case):
    feasible, objective = reference(case)
    actual = case['result']
    assert (actual['status'] == 'optimal') == feasible
    if feasible:
        assert actual['cost'] == pytest.approx(objective, abs=1e-5)
        assert actual['residual'] < 1e-6
        for n in case['nodes']:
            q = sum(a['quantity'] for a in actual['allocations'] if a['source' if n['kind'] in ('cut', 'borrow') else 'target'] == n['id'])
            if n['kind'] in ('cut', 'fill'):
                assert q == pytest.approx(n['quantity'], abs=1e-6)
            else:
                assert q <= n['quantity'] + 1e-6

@pytest.mark.parametrize('width,height,slope,area', [(10,2,2,28), (10,1.5,1.5,18.375), (10,1,2,12), (10,1.5,2,19.5)])
def test_independent_trapezoid_fixtures(width,height,slope,area):
    assert width * height + slope * height**2 == area

def test_synthetic_ground_model():
    import csv, math
    with (ROOT / 'data/synthetic/survey.csv').open() as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == 861
    for r in rows:
        s,x = float(r['chainage_m']),float(r['offset_m'])
        g = 100+.005*s+1.6*math.sin(2*math.pi*s/400)+.45*math.cos(2*math.pi*s/170)+.032*x+.25*math.cos(math.pi*x/30)
        assert float(r['ground_rl_m']) == pytest.approx(g, abs=1e-10)
