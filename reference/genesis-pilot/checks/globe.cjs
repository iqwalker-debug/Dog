'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8')
const pick=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,a);return html.slice(i,j)}
const api=new Function(pick('const globePlaces=','function globeReadout(')+';return {globePlaces,globeGeometry,globeLayout,nearestGlobeLink,onGlobeCurve}')()
const ids=['bookings','team','money','research','marketing','visits','profit']
const paths=[['marketing','bookings'],['team','bookings'],['bookings','visits'],['visits','money'],['money','profit'],['profit','research'],['research','bookings']].map(([u,v])=>({u,v}))
const geometry=api.globeGeometry(ids,paths)
let count=0,bad=0,worst=1e3,worstCase
function check(d,yaw,tilt){
 const frame=api.globeLayout(geometry,d*.407,yaw,tilt)
 assert(frame.side>=44)
 assert.equal(frame.points.length,7)
 for(let i=0;i<frame.points.length;i++){
  const p=frame.points[i]
  assert(Number.isFinite(p.x+p.y+p.z))
  assert(Math.abs(p.x)+frame.side/2<d/2+.02&&Math.abs(p.y)+frame.side/2<d/2+.02,'outside stage')
  for(const q of frame.points.slice(0,i)){
   const margin=Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))-frame.side
   if(margin<worst){worst=margin;worstCase=[d,yaw,tilt]}
   if(margin<0)bad++
  }
 }
 count++
}
for(const d of [256,280,293,320,375,390,430,524,710]){
 for(let tilt=-65;tilt<=65;tilt+=5)for(let yaw=0;yaw<360;yaw++)check(d,yaw,tilt)
 for(const [lon,lat] of Object.values(api.globePlaces))check(d,-lon,lat)
 const home=api.globeLayout(geometry,d*.407,0,0)
 for(const [i,c] of home.curves.entries()){
  const p=api.onGlobeCurve(c,.5)
  assert.equal(api.nearestGlobeLink(home.curves,p.x,p.y),i)
 }
 assert.equal(api.nearestGlobeLink(home.curves,-d,d),-1)
}
console.log({count,bad,worst,worstCase})
assert.equal(bad,0)
// A paused tap must update the visual targets before another input can arrive.
const exercise=new Function('assert',pick('const limitGlobe=', 'function globePoint(')+`
let yaw=0,tilt=0,anim={},scheduled=7,trail=9,drawn=[],queued=0,cancelled=[]
let still=true
const paused=()=>still
const cancelAnimationFrame=n=>cancelled.push(n)
function paint(){scheduled=0;drawn.push([yaw,tilt])}
const requestPaint=()=>queued++
`+pick(' function moveTo(a,b,duration=285)', ' function choose(id){')+`
moveTo(-37,-44);moveTo(55,-6)
assert.deepEqual(drawn,[[-37,-44],[55,-6]])
assert.deepEqual(cancelled,[7])
assert.equal(queued,0)
assert.equal(anim,null)
assert.equal(trail,0)
still=false;moveTo(0,0)
assert.equal(queued,1)
assert.equal(anim.dyaw,-55)
`)
exercise(assert)
console.log('PASS rapid paused selections repaint immediately and animated selections queue one frame')
