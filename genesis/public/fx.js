'use strict'
// Visual effects only. Adapted from the project's genesis-landing.html. No data, no network.
{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches
// 1. ASCII warp surface on the sign-in screen. Stops when the screen is hidden or the tab is in the background.
const gate=document.getElementById('gate'),h1=gate&&gate.querySelector('h1')
if(h1){
 const box=document.createElement('div'),pre=document.createElement('pre')
 box.id='warp';box.setAttribute('aria-hidden','true');box.append(pre);h1.after(box)
 const COLS=64,ROWS=18,CH=' .:-=+*#%@';let tt=0,yaw=.6
 const H=(x,y,t)=>{const r=Math.hypot(x,y);return .35*Math.cos(r*2.4-t)*Math.exp(-r*.35)-2.4*Math.exp(-r*r*.6)}
 function draw(){
  const out=new Array(COLS*ROWS).fill(' '),zb=new Float32Array(COLS*ROWS),cy=Math.cos(yaw),sy=Math.sin(yaw),ca=Math.cos(.5),sa=Math.sin(.5),K=COLS*1.15
  for(let u=-3.4;u<=3.4;u+=.03)for(let v=-3.4;v<=3.4;v+=.03){
   if(u*u+v*v>11.5)continue
   const fu=Math.abs(u/.8-Math.round(u/.8)),fv=Math.abs(v/.8-Math.round(v/.8));if(fu>.04&&fv>.04)continue
   const h=H(u,v,tt),xr=u*cy-v*sy,yr=u*sy+v*cy,Y=yr*ca-h*sa,Z=h*ca+yr*sa,D=1/(Y+7)
   const x=Math.round(COLS/2+xr*D*K*.8),y=Math.round(ROWS*.4-Z*D*K*.3);if(x<0||x>=COLS||y<0||y>=ROWS)continue
   const o=y*COLS+x;if(D>zb[o]){zb[o]=D;out[o]=CH[Math.max(1,Math.min(9,Math.round((D-.1)/.11*8+(h<-.6?1:0))))]}
  }
  let s='';for(let r=0;r<ROWS;r++)s+=out.slice(r*COLS,r*COLS+COLS).join('')+'\n';pre.textContent=s
 }
 draw()
 if(!RM){let last=0;const loop=t=>{if(!gate.hidden){if(!document.hidden&&t-last>50){last=t;tt+=.08;yaw+=.004;draw()}requestAnimationFrame(loop)}};requestAnimationFrame(loop)}
}
// 2. Stat tiles count up from zero when a page opens. Whole numbers only; text such as "3/30" is left as is.
const app=document.getElementById('app')
if(app&&!RM)new MutationObserver(()=>{for(const b of app.querySelectorAll('.num:not([data-fx])')){
 b.dataset.fx=1;const end=b.textContent;if(!/^\d{1,6}$/.test(end)||end==='0')continue
 const n=+end,t0=performance.now();b.textContent='0'
 const step=t=>{const p=Math.min(1,(t-t0)/600);b.textContent=String(Math.round(n*(1-(1-p)**3)));if(p<1)requestAnimationFrame(step);else b.textContent=end}
 requestAnimationFrame(step)
}}).observe(app,{childList:true,subtree:true})
}
