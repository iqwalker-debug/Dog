// Optional server error reports to Sentry. Off unless SENTRY_DSN is set. No SDK: one HTTPS POST.
// Sends the error type, a cleaned message and stack frames only. No request body, keys, codes or records.
import {randomUUID} from 'node:crypto'

const clean=s=>String(s??'').replace(/[a-f0-9]{32,}/gi,'[hex]').replace(/[^\s@]+@[^\s@]+/g,'[email]').replace(/(key|token|secret|password)=\S+/gi,'$1=[cut]').slice(0,200)

export function createReporter(dsn=process.env.SENTRY_DSN,send=fetch,env=process.env){
 if(!dsn)return async()=>false
 let url,key,project
 try{
  const u=new URL(dsn);key=u.username;project=u.pathname.split('/').pop()
  if(u.protocol!=='https:'||!key||!/^\d+$/.test(project))throw Error()
  url=`https://${u.host}${u.pathname.slice(0,-project.length)}api/${project}/envelope/`
 }catch{console.warn('genesis.sentry: SENTRY_DSN is not a valid https DSN. Reports are off.');return async()=>false}
 return async(error,op)=>{
  const id=randomUUID().replace(/-/g,''),frames=String(error?.stack||'').split('\n').slice(1,30).map(l=>{
   const m=l.match(/at (?:(.+?) \()?(?:file:\/\/)?(.+?):(\d+):\d+\)?$/)
   return m&&{function:m[1]||'?',filename:m[2].replace(/^.*\/(api|node_modules)\//,'$1/').replace(/^\/.*\//,''),lineno:Number(m[3])}
  }).filter(Boolean).reverse()
  const event={event_id:id,timestamp:Date.now()/1000,platform:'node',level:'error',environment:env.VERCEL_ENV||'local',
   tags:{op:clean(op).slice(0,40)},exception:{values:[{type:clean(error?.name||'Error'),value:clean(error?.message),stacktrace:{frames}}]}}
  const body=[{event_id:id,sent_at:new Date().toISOString()},{type:'event'},event].map(x=>JSON.stringify(x)).join('\n')
  try{
   const r=await send(url,{method:'POST',headers:{'Content-Type':'application/x-sentry-envelope','X-Sentry-Auth':`Sentry sentry_version=7, sentry_key=${key}, sentry_client=genesis/1`},body,signal:AbortSignal.timeout(1500)})
   return r.ok
  }catch{return false}
 }
}
