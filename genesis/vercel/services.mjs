// Owner-only. Never forward messages, visit details or transaction identifiers to the model.
export async function services(op,rows,env=process.env,request=fetch){
 const {GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret,GOOGLE_REFRESH_TOKEN:refresh_token,STRIPE_READ_KEY:stripe,OPENAI_API_KEY:key,GENESIS_MODEL:model}=env
 const google=!!(client_id&&client_secret&&refresh_token)
 const ai=!!(key&&model)
 const state=(name,on)=>name+(on?' · configured':' · offline')
 if(op==='providers')return {read:google||!!stripe,ai,sources:[state('Gmail',google),state('Calendar',google),state('Stripe',stripe),'Venmo Business · CSV only',state('AI',ai)]}
 async function json(url,options){
  const r=await request(url,{...options,signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('Provider unavailable')
  return r.json()
 }
 if(op==='insight'&&ai){
  const counts={pendingDecisions:rows.filter(r=>r.area==='Decisions'&&r.status==='Pending').length,
   proposedVisits:rows.filter(r=>r.area==='Visits'&&r.status==='Proposed').length,
   openObjections:rows.filter(r=>r.state&&r.objection&&r.state!=='Closed').length}
  const r=await json('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model,store:false,max_output_tokens:450,input:'Draft a short review for the owner from these counts only. Label uncertainty. Suggest a check, a counterargument and a next step. No decisions or actions. '+JSON.stringify(counts)})})
  const text=r.output.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join(' ')
  if(!text)throw Error()
  return {text:'Draft for review · '+text.slice(0,1400)}
 }
 if(op!=='summary')throw Error()
 const end=Date.now(),start=end-7*86400000,parts=['Prior seven days. Counts are independent. They cannot verify payment or booking identity.']
 const summarize=async(name,fn)=>{try{parts.push(name+' · '+await fn())}catch{parts.push(name+' · unavailable')}}
 if(google){
  let token
  try{token=(await json('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,refresh_token,grant_type:'refresh_token'})})).access_token}catch{}
  for(const [name,url,field] of [
   ['Gmail candidates','https://gmail.googleapis.com/gmail/v1/users/me/messages?'+new URLSearchParams({q:'after:'+Math.floor(start/1000)+' before:'+Math.floor(end/1000)+' {subject:booking subject:cancellation}',maxResults:'100',fields:'nextPageToken,messages(id)'}),'messages'],
   ['Calendar events','https://www.googleapis.com/calendar/v3/calendars/primary/events?'+new URLSearchParams({timeMin:new Date(start).toISOString(),timeMax:new Date(end).toISOString(),maxResults:'100',singleEvents:'true',fields:'nextPageToken,items(id)'}),'items']
  ])await summarize(name,async()=>{
   if(!token)throw Error()
   const r=await json(url,{headers:{Authorization:'Bearer '+token}})
   return (r[field]||[]).length+(r.nextPageToken?' or more · partial':'')
  })
 }
 if(stripe)await summarize('Stripe charges',async()=>{
  const r=await json('https://api.stripe.com/v1/charges?limit=100&created[gte]='+Math.floor(start/1000)+'&created[lt]='+Math.floor(end/1000),{headers:{Authorization:'Bearer '+stripe}})
  return r.data.filter(x=>x.paid&&x.captured).length+' paid and captured, including later refunds'+(r.has_more?' · partial':'')
 })
 return {text:parts.join('\n')}
}
