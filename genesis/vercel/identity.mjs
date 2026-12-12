import {documentStore} from './database.mjs'
import {createHash,randomBytes} from 'node:crypto'
import {get,put} from '@vercel/blob'
import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server'

const hash=s=>createHash('sha256').update(s).digest('hex')
const site=process.env.GENESIS_ORIGIN||'https://genesis-business-pilot-iqwalker-5660s-projects.vercel.app'
const path=process.env.GENESIS_INSTANCE?'genesis/'+process.env.GENESIS_INSTANCE+'/identity-v1.json':'genesis/identity-v1.json'
const canMail=()=>!!(process.env.RESEND_API_KEY&&process.env.GENESIS_OWNER_EMAIL&&process.env.GENESIS_FROM)
const store={
 async read(){
  const res=await get(path,{access:'private',useCache:false})
  if(!res)return {data:{used:[],sessions:[],challenges:[],keys:[]}}
  if(res.statusCode!==200||!res.blob.etag)throw Error()
  return {data:await new Response(res.stream).json(),etag:res.blob.etag}
 },
 async write(data,etag){
  await put(path,JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})})
 }
}
export function identity(storage=documentStore('identity',store),origin=site,setup=process.env.GENESIS_SETUP){
 const rpID=new URL(origin).hostname
 return async function authenticate(req,reply,owner){
  const {op,code,answer,challenge}=req.body||{}
  const token=req.headers['x-genesis-session']
  if(req.method==='GET'&&req.query?.ready==='1'){
   try{
    const {data}=await storage.read()
    if(data.owner&&data.owner!==owner)throw Error()
    const [digest,expiry]=(setup||'').split('.')
    return reply(200,{mail:canMail(),passkey:data.keys.length>0,setup:!!(digest&&Number(expiry)>Date.now()&&!data.used.includes(digest))})
   }catch{return reply(503,{error:'Sign-in storage unavailable.'})}
  }
  if(req.headers.origin!==origin||req.headers.host!==new URL(origin).host)return reply(403,{error:'Open the bookmarked Genesis staging address in Safari.'})
  const deny=()=>reply(403,{error:'Sign-in failed. Check the code or use another sign-in method.'})
  try{
   const {data:d,etag}=await storage.read()
   if(d.owner&&d.owner!==owner)return deny()
   d.owner=owner
   const now=Date.now()
   d.sessions=d.sessions.filter(x=>x.until>now)
   d.challenges=d.challenges.filter(x=>x.until>now)
   const sid=token&&hash(token)
   const active=sid&&d.sessions.some(x=>x.id===sid)
   const original=!!req.headers['x-genesis-device']&&hash(req.headers['x-genesis-device'])===owner
   async function save(body){
    await storage.write(d,etag)
    return reply(200,body)
   }
   async function start(){
    const session=randomBytes(32).toString('hex')
    d.sessions.push({id:hash(session),until:now+3600000})
    d.sessions=d.sessions.slice(-8)
    return save({session})
   }
   if(op==='auth.email'){
    if(!canMail())return reply(503,{error:'Email delivery not configured.'})
    if(d.mail?.sent>now-120000)return reply(429,{error:'Wait two minutes before requesting another code.'})
    const secret=randomBytes(16).toString('hex')
    d.mail={digest:hash(secret),sent:now,until:now+600000}
    await storage.write(d,etag)
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.GENESIS_FROM,to:[process.env.GENESIS_OWNER_EMAIL],subject:'Genesis owner sign-in',text:'Your one-time Genesis code expires in ten minutes. Use it only on '+origin+' and never share it.\n\n'+secret}),signal:AbortSignal.timeout(8000)})
    if(!response.ok)return reply(503,{error:'Email delivery failed. Use another sign-in method.'})
    return reply(200,{ok:true})
   }
   if(op==='auth.code'){
    if(typeof code!=='string'||!/^([a-f0-9]{32})$/.test(code))return deny()
    const digest=hash(code),[expected,expiry]=(setup||'').split('.')
    if(d.mail?.digest===digest&&d.mail.until>now)d.mail.until=0
    else if(d.recovery===digest)d.recovery=null
    else if(expected===digest&&Number(expiry)>now&&!d.used.includes(digest))d.used.push(digest)
    else return deny()
    d.sessions=[];d.challenges=[];if(d.mail)d.mail.until=0
    return await start()
   }
   if(op==='auth.logout'){
    if(!active)return deny()
    d.sessions=d.sessions.filter(x=>x.id!==sid)
    return await save({ok:true})
   }
   if(op==='auth.backup'){
    if(!active&&!original)return deny()
    const backup=randomBytes(16).toString('hex')
    d.recovery=hash(backup)
    return await save({backup})
   }
   if(op==='auth.enroll'||op==='auth.login'){
    const enroll=op==='auth.enroll'
    if(enroll&&!active&&!original)return deny()
    if(!enroll&&!d.keys.length)return reply(400,{error:'Use your email code first. Then add a passkey.'})
    const options=enroll?await generateRegistrationOptions({rpName:'Genesis',rpID,userName:'Genesis owner',userID:Buffer.from(owner,'hex'),authenticatorSelection:{userVerification:'required',residentKey:'required'},excludeCredentials:d.keys.map(({id})=>({id}))}):await generateAuthenticationOptions({rpID,userVerification:'required'})
    d.challenges.push({value:options.challenge,until:now+120000,enroll,session:enroll?(sid||owner):null})
    d.challenges=d.challenges.slice(-20)
    return await save({options})
   }
   if(op==='auth.finish'){
    const item=d.challenges.find(x=>x.value===challenge)
    if(!item)return deny()
    d.challenges=d.challenges.filter(x=>x!==item)
    const checks={response:answer,expectedChallenge:challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true}
    if(item.enroll){
     if(!(active||original)||item.session!==(sid||owner)||d.keys.length>=8)return deny()
     const result=await verifyRegistrationResponse(checks)
     if(!result.verified)return deny()
     const {id,publicKey,counter}=result.registrationInfo.credential
     if(d.keys.some(k=>k.id===id))return deny()
     d.keys.push({id,publicKey:Buffer.from(publicKey).toString('base64url'),counter})
     return await save({ok:true})
    }
    const key=d.keys.find(k=>k.id===answer.id)
    if(!key)return deny()
    const result=await verifyAuthenticationResponse({...checks,credential:{...key,publicKey:Buffer.from(key.publicKey,'base64url')}})
    if(!result.verified)return deny()
    key.counter=result.authenticationInfo.newCounter
    return await start()
   }
   if(active)return true
   return reply(401,{error:'Session expired. Lock and sign in again.'})
  }catch{return reply(503,{error:'Could not verify or save sign-in. Please retry.'})}
 }
}
