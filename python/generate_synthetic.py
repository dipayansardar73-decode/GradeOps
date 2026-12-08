"""Reproduce the teaching survey in metres; no external terrain inputs."""
from pathlib import Path
import csv
import math
out = Path(__file__).resolve().parents[1] / 'data/synthetic/survey.csv'
with out.open('w', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(['point_id','chainage_m','offset_m','ground_rl_m','source'])
    i = 0
    for s in range(0, 1001, 50):
        for x in range(-40, 41, 2):
            i += 1
            g = 100 + .005*s + 1.6*math.sin(2*math.pi*s/400) + .45*math.cos(2*math.pi*s/170) + .032*x + .25*math.cos(math.pi*x/30)
            writer.writerow([f'P{i}',s,x,g,'synthetic'])
print(f'Wrote {i} synthetic points to {out}')
