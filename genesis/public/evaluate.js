// Each worker receives only the inputs for its own check. No network calls.
function assess({track,data}){
 if(track==='Survey'){
  if(!data)return ['Collect one reply per invited person. Track missing replies.']
  const {lo,hi,need}=data
  // Split the feasible integer interval until all leaves have one verdict.
  // A single decision boundary means at most two paths per depth.
  let checks=0
  function split(l,h){
   if(++checks>64)throw Error('Evaluation limit')
   if(l>=need||h<need)return [[l,h,l>=need?'meets':'misses']]
   const mid=Math.floor((l+h)/2)
   return [...split(l,mid),...split(mid+1,h)]
  }
  const parts=split(lo,hi),first=parts[0][2],last=parts.at(-1)[2]
  return [first===last?'All possible totals give one result. The survey '+first+' its threshold.':
   'Unresolved. '+lo+'–'+(need-1)+' yes replies miss. '+need+'–'+hi+' meet. Resolve at least '+(need-lo)+' more yes or '+(hi-need+1)+' more no replies.',
   checks+' interval checks. Stop until independent evidence changes.']
 }
 if(track==='Model'){
  const {low,high,slope,base,limit,rule}=data
  const fixed=s=>BigInt(s.replace('.','').replace(/^(-?)0+(?=\d)/,'$1'))*10n**BigInt(3-(s.split('.')[1]||'').length)
  for(let x=+low;x<=+high;x++){
   const y=fixed(slope)*BigInt(x)+fixed(base)
   if(rule==='at least'?y<fixed(limit):y>fixed(limit))return ['Counterexample at input '+x+'. Revise the claim.']
  }
  return ['Checked every integer from '+low+' through '+high+'. Check whether the assumptions apply in practice.']
 }
 if(track==='Evidence'){
  return [...data.gaps,...(data.agrees?[]:['Check survey replies against a separate business record.']),data.status+' · '+data.count+' source records.']
 }
 if(track==='Challenge'){
  return [data.rival,'Test this alternative separately. Stop if '+data.failure,'Use '+data.test]
 }
 throw Error('Unknown check')
}
self.onmessage=e=>self.postMessage(assess(e.data))
