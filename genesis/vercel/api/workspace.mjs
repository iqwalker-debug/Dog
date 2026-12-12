import {identity} from '../identity.mjs'
import {createHash} from 'node:crypto'
import {get,put} from '@vercel/blob'
import {validate,queues} from '../rules.mjs'

const path='genesis/pilot-v2.json'
const idPattern=/^[a-f0-9]{64}$/
const init=()=>({revision:0,devices:{},workspaces:[[],[],[]],history:[]})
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
export function createHandler(storage=store,owner=process.env.GENESIS_OWNER_DEVICE,authenticate=identity()){
 return async (req,res)=>{
 const reply=(code,obj)=>res.status(code).json(obj)
 res.setHeader('Cache-Control','private, no-store')
 if(req.method==='GET'&&req.query?.ready==='1'){
  const [digest,expiry]=(process.env.GENESIS_SETUP||'').split('.')
  const ready=!!(idPattern.test(owner||'')&&idPattern.test(digest)&&Number(expiry)>Date.now()&&process.env.BLOB_READ_WRITE_TOKEN)
  return reply(ready?200:503,{configured:ready})
 }
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')return reply(405,{error:'Use JSON POST'})
 if(!idPattern.test(owner||''))return reply(503,{error:'Owner device not paired'})
 let session=false
 if(req.headers['x-genesis-session']||String(req.body?.op).startsWith('auth.')){
  const result=await authenticate(req,reply,owner)
  if(result!==true)return result
  session=true
 }
 const token=req.headers['x-genesis-device']
 if(!session&&(typeof token!=='string'||!idPattern.test(token)))return reply(401,{error:'Device required'})
 const id=session?owner:createHash('sha256').update(token).digest('hex')
 const admin=id===owner
 const {op,lane,revision,rows,device,scopes}=req.body||{}
 try{
  const {data,etag}=await storage.read()
  const allowed=admin?[0,1,2]:data.devices[id]||[]
  if(op==='permissions'&&admin)return reply(200,{devices:data.devices,revision:data.revision,history:data.history.slice(-20)})
  if(op==='grant'&&admin){
   if(!idPattern.test(device)||typeof device!=='string'||device===owner||!Array.isArray(scopes)||scopes.length>3||!scopes.every(s=>allowed.includes(s)))return reply(400,{error:'Invalid device or scope'})
   if(scopes.length)data.devices[device]=[...new Set(scopes)]
   else delete data.devices[device]
   data.history.push({at:new Date().toISOString(),device,scopes})
  }else{
   if(!allowed.includes(lane))return reply(403,{error:'This device has no access to that workspace'})
   if(op==='read')return reply(200,{rows:data.workspaces[lane],revision:data.revision,admin})
   if(op!=='save')return reply(403,{error:'Owner access required'})
   try{
    validate(rows)
    if(!rows.every(r=>lane===0?!queues.includes(r.area):r.area===queues[lane-1]))throw Error()
    const old=data.workspaces[lane]
    if(rows.length<old.length||old.some((x,i)=>x.area!==rows[i].area))throw Error()
   }catch{return reply(400,{error:'Invalid records, closure or scope'})}
   data.workspaces[lane]=rows
  }
  if(revision!==data.revision)return reply(409,{error:'State changed. Lock and reopen.'})
  data.revision++
  if(Buffer.byteLength(JSON.stringify(data))>1500000)return reply(413,{error:'Pilot capacity reached'})
  await storage.write(data,etag)
  return reply(200,{revision:data.revision})
 }catch{return reply(503,{error:'Storage unavailable or changed. Lock and reopen.'})}
 }
}
export default createHandler()
