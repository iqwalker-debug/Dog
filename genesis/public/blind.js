'use strict'
// Complete tournaments on three distinct options. A cycle has no winner.
function winner(edges){
 return ['A','B','C'].find(x=>edges.filter(e=>e[0]===x).length===2)||'NONE'
}
function shuffled(items){
 const pool=[...items],out=[]
 while(pool.length){
  const n=pool.length
  let x
  do{x=crypto.getRandomValues(new Uint8Array(1))[0]}while(x>=256-256%n)
  out.push(...pool.splice(x%n,1))
 }
 return out
}
function pairRound(labels){
 const [a,b,c]=labels
 const cases=shuffled([[[a,b],[b,c],[a,c]],[[a,b],[b,c],[c,a]]])
 return {task:'In each case, return the option that beats every rival or NONE if no such option exists. Return only two comma-separated answers.\n'+cases.map((table,i)=>(i+1)+'. '+shuffled(table).map(e=>e.join(' beats ')).join(', ')).join('\n'),key:cases.map(winner).join(',')}
}
if(typeof document!=='undefined'){
 const el=id=>document.getElementById(id),desk=el('desk'),notice=el('notice')
 el('kind').onchange=()=>{el('custom').hidden=!el('kind').selectedIndex}
 const add=(parent,tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 el('setup').onsubmit=e=>{
  e.preventDefault()
  const codes=el('names').value.split(',').map(x=>x.trim())
  if(codes.length<2||new Set(codes.map(x=>x.toLowerCase())).size!==codes.length||codes.some(x=>!x))return notice.textContent='Use at least two distinct codes.'
  const isCustom=el('kind').selectedIndex===1,labels=shuffled('ABC')
  const rounds=isCustom?[{task:el('task').value.trim(),key:el('key').value.trim()}]:[pairRound(labels),pairRound(labels.reverse())]
  if(!rounds[0].task||!rounds[0].key)return notice.textContent='Provide the prompt and the private answer.'
  notice.textContent=''
  function collect(i){
   desk.replaceChildren()
   const round=rounds[i]
   add(desk,'b','Round '+(i+1)+' of '+rounds.length+' · Share only this prompt')
   const prompt=add(desk,'textarea',round.task);prompt.readOnly=true;prompt.onclick=()=>prompt.select()
   add(desk,'p','Paste every reply before revealing any result. '+(isCustom?'Exact match after trimming.':'Case and spaces do not count.'))
   const form=add(desk,'form','')
   const fields=codes.map(code=>{const f=add(add(form,'label',code),'input','');f.required=true;f.autocomplete='off';f.maxLength=300;return f})
   add(form,'button',i+1<rounds.length?'Lock replies and open holdout':'Lock all replies and reveal')
   form.onsubmit=event=>{
    event.preventDefault()
    const answers=fields.map(f=>f.value.trim())
    if(answers.some(x=>!x))return notice.textContent='Record every reply.'
    notice.textContent=''
    round.answers=answers
    if(i+1<rounds.length)return collect(i+1)
    desk.replaceChildren()
    add(desk,'b','Referee results · all rounds locked')
    const clean=s=>isCustom?s:s.toUpperCase().replace(/\s/g,'')
    const pass=codes.map((code,j)=>{
     const checks=rounds.map(r=>clean(r.answers[j])===r.key)
     add(desk,'p',code+' · '+checks.map((ok,k)=>'R'+(k+1)+' '+(ok?'PASS':'FAIL')+' ('+rounds[k].answers[j]+')').join(' · '))
     return checks.every(Boolean)
    })
    rounds.forEach((r,j)=>{add(desk,'p',r.task);add(desk,'b','Round '+(j+1)+' key · '+r.key)})
    add(desk,'p',pass[0]?'Baseline passed. No improvement demonstrated.':pass.slice(1).some(Boolean)?'A challenger passed this test. Replicate with fresh cases before changing methods.':'No method passed all rounds.')
    add(desk,'button','Print private report').onclick=()=>window.print()
   }
  }
  collect(0)
 }
}
