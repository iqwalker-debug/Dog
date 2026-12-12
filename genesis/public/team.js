'use strict'
let cloud=false,revision=-1,deviceKey,deviceId
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
async function identify(){
 deviceKey=$('credential').value.trim()
 if(!/^[a-f0-9]{64}$/.test(deviceKey))throw Error('Enter a private key or create one first.')
 deviceId=hex(await crypto.subtle.digest('SHA-256',encode.encode(deviceKey)))
 $('fingerprint').textContent=deviceId
}
async function api(op,extra={}){
 const r=await fetch('/api/workspace',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Genesis-Device':deviceKey},body:JSON.stringify({op,lane,revision,...extra})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Team access unavailable. Use local mode.')
 const body=await r.json()
 if(!r.ok)throw Error(body.error||'Access denied')
 return body
}
$('generate').onclick=async()=>{
 if($('credential').value&&!confirm('Replace the key in this field? Save your previous key first.'))return
 $('credential').value=hex(bytes(32));await identify()
 $('teamNote').textContent='Save the private key before leaving this page.'
}
$('credential').oninput=()=>{$('fingerprint').textContent='';if(/^[a-f0-9]{64}$/.test($('credential').value))identify()}
$('reveal').onclick=()=>{const show=$('credential').type==='password';$('credential').type=show?'text':'password';$('reveal').textContent=show?'Hide key':'Show key'}
$('join').onclick=async()=>{
 $('join').disabled=true
 try{
  await identify()
  const selected=Number($('teamLane').value)
  const reply=await api('read',{lane:selected})
  lane=selected
  validate(reply.rows);requireScope(reply.rows)
  revision=reply.revision;db=stored=reply.rows;secret=true;cloud=true
  $('permissions').hidden=!reply.admin
  $('credential').value='';openWorkspace('Team pilot')
 }catch(e){$('teamNote').textContent=e.message}
 finally{$('join').disabled=false}
}
async function loadGrants(){
 const r=await api('permissions')
 $('assigned').replaceChildren()
 for(const [id,scopes] of Object.entries(r.devices)){
  const b=document.createElement('button')
  b.textContent=id.slice(0,12)+'… · '+scopes.map(x=>vaults[x]).join(', ')
  b.onclick=()=>{$('grantID').value=id;document.querySelectorAll('[data-scope]').forEach(x=>x.checked=scopes.includes(+x.dataset.scope))}
  $('assigned').append(b)
 }
 $('log').textContent=r.history.map(x=>x.at.slice(0,16)+' UTC · '+x.device.slice(0,12)+'… · '+(x.scopes.map(i=>vaults[i]).join(', ')||'Revoked')).join('\n')
}
$('permissions').ontoggle=()=>{if($('permissions').open)loadGrants().catch(e=>$('adminNote').textContent=e.message)}
$('grant').onclick=async()=>{
 const device=$('grantID').value.trim()
 const scopes=Array.from(document.querySelectorAll('[data-scope]:checked'),x=>+x.dataset.scope)
 if(!/^[a-f0-9]{64}$/.test(device)){$('adminNote').textContent='Enter a valid access ID.';return}
 if(!confirm((scopes.length?'Grant '+scopes.map(i=>vaults[i]).join(', '):'Revoke all access')+' for '+device+'?'))return
 try{const r=await api('grant',{device,scopes});revision=r.revision;$('adminNote').textContent='Permissions saved.';await loadGrants()}catch(e){$('adminNote').textContent=e.message}
}
