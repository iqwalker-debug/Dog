// Test the public bundle without real accounts or network requests.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8')
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n')
new Function(code)
assert(html.includes("connect-src 'none'"))
assert(code.includes('cloud=false,'))
assert(code.includes('demo=true;db=fixtures()'))
const section=(a,b)=>{const n=code.indexOf(a);assert(n>=0);let end=code.indexOf(b,n);assert(end>n);return code.slice(n,end)}
const cues=JSON.parse(section('const audioLines=','let reading=null').replace('const audioLines=',''))
for(const k of Object.keys(cues))assert(fs.statSync(path.join(__dirname,'../dist/cues',k+'.mp3')).size>0,k)
const defs=section('const areaKeys=','const mapSpaces=')
const {areaKeys,templates5,measures5}=new Function(defs+';return {areaKeys,templates5,measures5}')()
assert.equal(areaKeys.length,7)
for(const [k,v] of Object.entries(templates5)){
 assert.equal(v.length,7);assert.equal(measures5[k].length,7)
 assert.equal(new Set(v).size,v.length)
}
const providers=section('async function providers(){',"document.addEventListener('click'")
const research=section('async function prepareSearch(', 'const topicsRD=').split('\n}\n')[0]+'\n}'
const sandbox={availability:{},providerResult:{},webStatus:{},permissions:{hidden:false}}
let requests=0
async function test(){
 const load=new Function('cloud','demo','$','api',providers+'\n'+research+';return {providers,prepareSearch}')
 for(const [cloud,demo] of [[false,true],[true,true],[false,false]]){
  const api=load(cloud,demo,id=>sandbox[id],async()=>{requests++;throw Error('No live calls in test')})
  await api.providers();await api.prepareSearch('sample')
  assert.match(sandbox.availability.textContent,/Live AI is off/)
 }
 assert.equal(requests,0)
 console.log('PASS',Object.keys(templates5).length,'templates,',Object.keys(cues).length,'audio files, offline AI and web search gates')
}
test().catch(e=>{console.error(e);process.exitCode=1})
