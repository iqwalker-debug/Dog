const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const html=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8')
const piece=(start,end)=>{const a=html.indexOf(start),b=html.indexOf(end,a+1);assert(a>0&&b>a);return html.slice(a,b)}
const logic=piece('function solveLever(','function listBooks(')
const {recipes5,evaluateRecipe,solveLever}=new Function(logic+';return {recipes5,evaluateRecipe,solveLever}')()
const expected=[280,20,100/6,20,4/15*100,70,40,10,18,1000,-6,552,80,20,19/22*100,10,9,2/35*100,15,980,80,4,368,20,40,21,13/35*100,88,80,45]
assert.equal(recipes5.length,expected.length)
let checked=0
for(const [i,r] of recipes5.entries()){
 const data=r[5].map(String)
 assert.equal(data.length,r[4].split('|').length)
 const compare=evaluateRecipe(r,data,0,String(+data[0]+1))
 assert(compare&&Math.abs(expected[i]-compare.before)<1e-8,r[1])
 assert.equal(evaluateRecipe(r,data,0,''),null)
 assert.equal(evaluateRecipe(r,data,0,'-3'),null)
 const hit=solveLever(r,data,String(Math.ceil(expected[i])+1),'min')
 const lower=solveLever(r,data,String(Math.floor(expected[i])-1),'max')
 assert(hit.solutions.length+lower.solutions.length>0,r[1])
 for(const x of hit.solutions){assert(x.after+1e-8>=Math.ceil(expected[i])+1,r[1]);checked++}
 for(const x of lower.solutions){assert(x.after<=Math.floor(expected[i])-1+1e-8,r[1]);checked++}
 assert.deepEqual(data,r[5].map(String))
}
const profit=recipes5[0],raw=profit[5].map(String)
const high=solveLever(profit,raw,'400','min')
assert(!high.solutions.some(x=>x.j===0));assert(high.solutions.some(x=>x.j===3&&x.value==='56'))
assert.equal(evaluateRecipe(recipes5[2],['1','0'],0,'0'),null)
assert.equal(evaluateRecipe(recipes5[2],['1','9'],0,'10'),null)
assert.equal(evaluateRecipe(recipes5[2],['1','9'],0,'2.5'),null)
assert.equal(evaluateRecipe(recipes5[23],['500','10','12'],0,'300'),null)
assert.equal(evaluateRecipe(recipes5[0],raw,1,'101'),null)
assert(solveLever(profit,raw,'280','min').met)
console.log('PASS',recipes5.length,'baselines,',checked,'single-input solutions, plus capacity and missing-data cases')
