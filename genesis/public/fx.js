'use strict'
// Visual effects only. No data, no network.
{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches
// Stat tiles count up from zero when a page opens. Whole numbers only; text such as "3/30" is left as is.
const app=document.getElementById('app')
if(app&&!RM)new MutationObserver(()=>{for(const b of app.querySelectorAll('.num:not([data-fx])')){
 b.dataset.fx=1;const end=b.textContent;if(!/^\d{1,6}$/.test(end)||end==='0')continue
 const n=+end,t0=performance.now();b.textContent='0'
 const step=t=>{const p=Math.min(1,(t-t0)/600);b.textContent=String(Math.round(n*(1-(1-p)**3)));if(p<1)requestAnimationFrame(step);else b.textContent=end}
 requestAnimationFrame(step)
}}).observe(app,{childList:true,subtree:true})
}
