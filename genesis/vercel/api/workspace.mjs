import {documentStore} from '../database.mjs'
import {services} from '../services.mjs'
import {identity} from '../identity.mjs'
import {createHash} from 'node:crypto'
import {get,put} from '@vercel/blob'
import {validate,queues,protectHistory} from '../rules.mjs'
import {createReporter} from '../sentry.mjs'

const path=process.env.GENESIS_INSTANCE?'genesis/'+process.env.GENESIS_INSTANCE+'/pilot-v2.json':'genesis/pilot-v2.json'
const idPattern=/^[a-f0-9]{64}$/
const init=()=>({revision:0,devices:{},expires:{},workspaces:[[],[],[]],history:[]})
// Employee device keys expire. A grant with no expiry date counts as expired.
const deviceDays=Math.max(1,Math.min(90,Number(process.env.GENESIS_DEVICE_DAYS)||30))
// One JSON line per security event in the Vercel runtime log. No keys, codes or record content.
const securityLog=entry=>console.info(JSON.stringify({event:'genesis.security',...entry}))
const logged=op=>op==='grant'||op==='save'||String(op).startsWith('auth.')
const store={
 async read(){
  const res=await get(path,{access:'private',useCache:false})
  if(!res)return {data:init()}
  if(res.statusCode!==200||!res.blob.etag)throw Error()
  return {data:await new Response(res.stream).json(),etag:res.blob.etag}
 },
 async write(data,etag){
  await put(path,JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})})
 }
}
export function createHandler(storage=documentStore('workspace',store),owner=process.env.GENESIS_OWNER_DEVICE,authenticate=identity(),{log=securityLog,now=Date.now,days=deviceDays,report=createReporter()}={}){
 return async (req,res)=>{
 let actor='anonymous'
 const reply=(code,obj)=>{
  const op=typeof req.body?.op==='string'?req.body.op.slice(0,40):req.method
  if(code>=400||logged(op))try{log({at:new Date(now()).toISOString(),op,status:code,actor})}catch{}
  return res.status(code).json(obj)
 }
 res.setHeader('Cache-Control','private, no-store')
 if(req.method==='GET'&&req.query?.ready==='1'&&idPattern.test(owner||''))return authenticate(req,reply,owner)
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return reply(405,{error:'Use JSON POST'})
 if(!idPattern.test(owner||''))return reply(503,{error:'Owner device not paired'})
 const cookie='__Host-genesis'
 const cookieHeader=value=>res.setHeader('Set-Cookie',cookie+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(value?600:0))
 if(req.headers['x-genesis-session']==='cookie'){
  const value=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookie+'='))?.split('=')[1]
  if(!value||!idPattern.test(value))return reply(401,{error:'Session expired. Sign in again.'})
  req.headers['x-genesis-session']=value
 }
 if(req.body?.op==='auth.logout')cookieHeader('')
 const authReply=(status,body)=>{
  if(status===200&&body.session&&req.body?.remember===true){
   cookieHeader(body.session)
   return reply(200,{session:'cookie'})
  }
  return reply(status,body)
 }
 let session=false
 if(req.headers['x-genesis-session']||String(req.body?.op).startsWith('auth.')){
  const result=await authenticate(req,authReply,owner)
  if(result!==true)return result
  session=true
 }
 const token=req.headers['x-genesis-device']
 if(!session&&(typeof token!=='string'||!idPattern.test(token)))return reply(401,{error:'Device required'})
 const id=session?owner:createHash('sha256').update(token).digest('hex')
 const admin=id===owner
 actor=admin?'owner':id.slice(0,12)
 const {op,lane,revision,rows,device,scopes}=req.body||{}
 try{
  const {data,etag}=await storage.read()
  data.expires||={}
  const live=Date.parse(data.expires[id]||'')>now()
  const allowed=admin?[0,1,2]:live?data.devices[id]||[]:[]
  if(['providers','summary','insight','research'].includes(op)){
   if(!admin||lane!==0)return reply(403,{error:'Business owner required'})
   try{return reply(200,await services(op,data.workspaces[0],process.env,fetch,req.body.query))}catch(e){await report(e,op);return reply(503,{error:'Source unavailable. Verify provider setup.'})}
  }
  if(op==='permissions'&&admin)return reply(200,{devices:data.devices,expires:data.expires,revision:data.revision,history:data.history.slice(-20)})
  if(op==='grant'&&admin){
   if(!idPattern.test(device)||typeof device!=='string'||device===owner||!Array.isArray(scopes)||scopes.length>3||!scopes.every(s=>allowed.includes(s)))return reply(400,{error:'Invalid device or scope'})
   if(scopes.length){data.devices[device]=[...new Set(scopes)];data.expires[device]=new Date(now()+days*864e5).toISOString()}
   else{delete data.devices[device];delete data.expires[device]}
   data.history.push({at:new Date().toISOString(),device,scopes})
  }else{
   if(!allowed.includes(lane))return reply(403,{error:'This device has no access to that workspace'})
   if(op==='read')return reply(200,{rows:data.workspaces[lane],revision:data.revision,admin})
   if(op!=='save')return reply(403,{error:'Owner access required'})
   try{
    const previous=data.workspaces[lane]
    if(!admin&&rows.slice(previous.length).some(r=>r.area==='Reconciliations'||r.area==='Outcomes'&&r.decision==='Repeat'||r.area==='Reviews'&&r.decision==='Advance'))return reply(403,{error:'Owner review required'})
    validate(rows,previous)
    if(!rows.every(r=>lane===0?!queues.includes(r.area):r.area===queues[lane-1]))throw Error()
    const old=data.workspaces[lane]
    protectHistory(old,rows)
    if(rows.length<old.length||old.some((x,i)=>x.area!==rows[i].area))throw Error()
   }catch{return reply(400,{error:'Invalid records, closure or scope'})}
   const changed=rows.flatMap((r,i)=>JSON.stringify(r)===JSON.stringify(data.workspaces[lane][i])?[]:[i])
   if(changed.length)data.history.push({at:new Date().toISOString(),device:id,lane,revision:revision+1,edits:changed.slice(0,25),count:changed.length})
   data.workspaces[lane]=rows
  }
  if(revision!==data.revision)return reply(409,{error:'State changed. Lock and reopen.'})
  data.revision++
  data.history=data.history.slice(-1000)
  const revoke=op==='grant'&&!scopes.length
  if(!revoke&&Buffer.byteLength(JSON.stringify(data))>1500000)return reply(413,{error:'Pilot capacity reached'})
  await storage.write(data,etag)
  return reply(200,{revision:data.revision})
 }catch(e){await report(e,typeof req.body?.op==='string'?req.body.op:req.method);return reply(503,{error:'Storage unavailable or changed. Lock and reopen.'})}
 }
}
export default createHandler()
