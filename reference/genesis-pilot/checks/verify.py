"""Run python check.py in the trusted pilot development environment.
Run with Node, python-flint and Lean 4 on PATH. LEAN can specify the Lean binary. Set FIXTURE_JSON to a JSON file of exported route snapshots
for offline arithmetic-only comparison instead of executing local JavaScript.
"""
import json
import os
import pathlib
import subprocess
import hashlib
import flint
from flint import arb, ctx

here = pathlib.Path(__file__).resolve().parent
ctx.prec = 160
cases = ['before', 'solo', 'source', 'solo_source', 'empty']
links = ['marketing-bookings', 'team-bookings', 'bookings-visits', 'visits-money',
         'money-profit', 'profit-research', 'research-bookings']
lean = os.getenv('LEAN', 'lean')
paths = here.parent / 'dist' / 'index.html'
engine = here / 'engine.cjs'

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def run(cmd, **kw):
    return subprocess.run(cmd, cwd=here, check=True, capture_output=True, text=True,
                          timeout=45, **kw).stdout.strip()

def js_fixtures():
    if os.getenv('FIXTURE_JSON'):
        data=json.loads(pathlib.Path(os.environ['FIXTURE_JSON']).read_text())
        return data.get('states',data)
    header='\n'.join(engine.read_text().splitlines()[:4])
    runner=r"""
async function extract(){
 const out={}
 const capture=()=>businessPaths().map(({u,v,n,total})=>({u,v,n,total,display:matchRatio({u,v,n,total}).text}))
 for(const name of ['before','solo','source','solo_source']){
  demo=true;page='Overview';db=fixtures();validate(db);runs.length=0
  for(const [id,kind] of [['bookings','solo'],['research','source']]){
   if(!name.split('_').includes(kind))continue
   const plan=quickPlans(citySignals().find(h=>h.id===id)).find(t=>t.kind===kind)
   assert.ok(plan)
   await applyPlan(plan,{reviewDay:shortDate(),email:false,calendar:false})
   validate(db)
  }
  out[name]=capture()
 }
 db=[];out.empty=capture()
 console.log(JSON.stringify(out))
}
Function('assert','"use strict";\n'+program+'\n'+'\nreturn ('+extract.toString()+')()')(assert).catch(e=>{console.error(e);process.exitCode=1})
"""
    text=run(['node','-',str(paths)],input=header+runner)
    return json.loads(text)

def lean_answers():
    ans={state:[] for state in cases}
    for row in run([lean,'Flow.lean']).splitlines():
        state,n,d,k=row.split()
        ans[state].append((int(n),int(d),int(k)))
    ans['empty']=[(0,0,None)]*len(links)
    for state in cases:
        require(len(ans[state])==len(links),'Incomplete Lean rows')
    return ans

def arb_check(n,d,k):
    require(type(n) is int and type(d) is int and 0<=n<=d,'Counts outside domain')
    if d==0:
        require(k is None,'Undefined ratio must not display a number')
        return 'Unknown', None
    pct=arb(n)*100/arb(d)
    require(pct.is_finite() and pct>=0 and pct<=100,'Arb percentage outside range')
    q,r=divmod(1000*n,d)
    if 2*r==d:
        require(k==q+1,'Half-up tie check failed')
    else:
        require(abs(10*pct-k)<arb(1)/2,'Rounding interval not certified')
    require((2*k-1)*d <= 2000*n < (2*k+1)*d,'Integer cross-check failed')
    return f'{k//10}.{k%10}%',pct.str(32)

def certificate():
    baseline=lean_answers()
    states=js_fixtures()
    output={}
    for state in cases:
        require(len(states[state])==len(links),f'Incomplete {state} fixture')
        records=[]
        for slot,row in enumerate(states[state]):
            u,v,n,d=[row[key] for key in ['u','v','n','total']]
            require(f'{u}-{v}'==links[slot],'Wrong path or order')
            expected_n,expected_d,k=baseline[state][slot]
            require((n,d)==(expected_n,expected_d),f'Count mismatch {state} {u}-{v}: {(n,d)}')
            display,interval=arb_check(n,d,k)
            require(display==row.get('display',display),f'Display mismatch {state} {u}-{v}')
            records.append(dict(u=u,v=v,n=n,total=d,tenths=k,display=display,arb_interval=interval))
        output[state]=records
    require(arb_check(1,16,63)[0]=='6.3%', 'Half-up fixture')
    for invalid in [(0,0,0),(2,1,2000),(3,18,166),(1,16,62)]:
        try:
            arb_check(*invalid)
        except ValueError:
            continue
        raise ValueError('Negative fixture passed')
    return dict(version=1,
        scope='Fixed fictional sample counts and arithmetic only. No source-data assurance, UI rendering, causal claim or business outcome.',
        input='exported snapshots' if os.getenv('FIXTURE_JSON') else 'sample engine and paths',
        lean=run([lean,'--version']),arb=f'python-flint {flint.__version__}, {ctx.prec} bits',
        rounding='Nearest 0.1 percentage point. Exact ties round up. A zero denominator is unknown.',
        proof_sha256=digest(here/'Flow.lean'),
        paths_sha256=None if os.getenv('FIXTURE_JSON') else digest(paths),
        states=output)

if __name__=='__main__':
    result=certificate()
    (here/'certificate.json').write_text(json.dumps(result,indent=2)+'\n')
    print('PASS 7 routes × 4 sample states, 7 empty ratios, half-up tie and 4 rejection checks')
