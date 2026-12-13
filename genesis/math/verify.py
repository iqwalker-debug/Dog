"""Generate Lean from bounded integers only. Arb independently encloses each scaled result."""
import json, re, subprocess, tempfile, sys
from pathlib import Path
from decimal import Decimal
from flint import arb, ctx
ctx.prec = 160
root=Path(__file__).resolve().parents[1]
code=(root/'public/app.js').read_text()
models=json.loads(next(line.split('=',1)[1] for line in code.splitlines() if line.startswith('const certified=')))
if len(sys.argv)>1:
    models=json.loads(Path(sys.argv[1]).read_text())
if not isinstance(models,list) or not 1<=len(models)<=100: raise ValueError('Supply 1 to 100 models')
def scalar(v):
    if not isinstance(v,str) or not re.fullmatch(r'-?[0-9]{1,9}(?:\.[0-9]{1,3})?',v):raise ValueError('Invalid coefficient')
    return int(Decimal(v)*1000)
def domain(v):
    if not isinstance(v,str) or not re.fullmatch(r'[0-9]{1,7}',v):raise ValueError('Invalid domain')
    return int(v)
proofs=['import Lean']
for i,m in enumerate(models):
    a,b,t=map(scalar,(m['slope'],m['base'],m['limit']))
    l,h=domain(m['low']),domain(m['high'])
    if not 0<=h-l<=10000:raise ValueError('Invalid range')
    op={'at least':'≥','at most':'≤'}[m['rule']]
    proofs.append(f'theorem bound{i} (x : Int) (lo : {l} ≤ x) (hi : x ≤ {h}) : ({a}) * x + ({b}) {op} ({t}) := by omega')
    for x in range(l,h+1):
        # Keep thousandths as integers so exact equality can be certified.
        y=arb(a)*arb(x)+arb(b)
        gap=y-arb(t) if op=='≥' else arb(t)-y
        if not gap>=0:raise ValueError(f'Model {i} failed or unresolved at {x}')
    print(f'Arb OK model {i}, {h-l+1} integer inputs, precision {ctx.prec} bits')
proofs.append('theorem twentyPercent (manual assisted : Int) (positive : 0 < manual) (elapsed : 0 ≤ assisted) :\n    100 * (manual - assisted) ≥ 20 * manual ↔ 5 * assisted ≤ 4 * manual := by omega')
path=root/'math/Bounds.lean'
source='\n'.join(proofs)+'\n'
if len(sys.argv)==1:
    if '--' in source or source!=path.read_text(): raise ValueError('Bounds.lean does not match the model registry')
with tempfile.TemporaryDirectory() as tmp:
    out=Path(tmp)/'Checked.lean'
    out.write_text(source)
    subprocess.run(['lean',str(out)],check=True,timeout=90)
print('Lean checked all stated inequalities. Model assumptions and field evidence require review.')
