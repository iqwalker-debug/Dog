// One canvas follows the visible workspace. Render a bundle of threads around
// a (2,3) torus knot. Depth and tangent vary along each strand.
;(() => {
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
 if(!ctx)return
 canvas.setAttribute('aria-hidden','true')
 const control=document.createElement('button'), reduce=matchMedia('(prefers-reduced-motion: reduce)')
 control.type='button'
 control.className='motion'
 let paused=reduce.matches, root, visible=false, frame=0, last=0, phase=0
 // Adaptive detail: a slow frame halves the strands and points, so phones keep
 // each frame far below the 50 ms long-task limit.
 const small=matchMedia('(max-width: 600px), (pointer: coarse)').matches
 let strands=small?28:56, stride=small?2:1, ready=document.readyState==='complete'
 const {sin,cos,PI}=Math
 const points=Array.from({length:241},(_,i)=>{
  const a=i*PI/120
  return [cos(2*a),sin(2*a),cos(3*a),sin(3*a),a]
 })
 function draw(){
  const start=performance.now(), w=root.clientWidth,h=root.clientHeight,d=Math.min(devicePixelRatio,2)
  if(!w||!h)return
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  ctx.setTransform(d,0,0,d,w*d/2,h*d/2)
  ctx.clearRect(-w/2,-h/2,w,h)
  const scale=Math.min(w,h)*.137
  ctx.rotate(.35+.17*sin(phase))
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<155;i++){
   const a=i*13.79+phase*.09,r=scale*(1.8+(i*137%151)/34)
   ctx.fillStyle='rgba(166,218,255,'+(.36+.28*sin(i+phase*2))+')'
   ctx.beginPath();ctx.arc(r*cos(a),r*sin(a),i%7===0?1.15:.6,0,7);ctx.fill()
  }
  const tilt=.45+.22*cos(phase*.7)
  for(let j=0;j<strands;j++){
   const u=j/(strands-1),t=u*2*PI,off=.37*cos(t+phase),deep=.54*sin(t+phase)
   const hue=162+104*u
   ctx.strokeStyle='hsla('+hue+',95%,65%,.32)'
   ctx.lineWidth=Math.max(.52,scale*.009)
   ctx.beginPath()
   for(let p=0;p<points.length;p+=stride){
    const [cx,sy,c,s,a]=points[p]
    const r=2.02+.86*c+off+.14*cos(a*5+t+phase)
    const z=1.13*s+deep, y=r*sy
    const k=scale*8/(8+z*cos(tilt)+y*sin(tilt))
    ctx.lineTo(k*r*cx,k*(y*cos(tilt)-z*sin(tilt)))
   }
   ctx.stroke()
  }
  if(performance.now()-start>8&&strands>14){strands=Math.ceil(strands/2);stride=Math.min(stride*2,4)}
 }
 function tick(now){
  if(now-last>=40){
   phase+=Math.min(now-last,80)*.00048
   last=now;draw()
  }
  frame=requestAnimationFrame(tick)
 }
 function refresh(){
  cancelAnimationFrame(frame)
  control.textContent=paused?'▶':'Ⅱ'
  control.setAttribute('aria-label',paused?'Play animation':'Pause animation')
  if(!ready||!root||!visible||document.hidden)return
  draw()
  if(!paused)frame=requestAnimationFrame(tick)
 }
 const resize=new ResizeObserver(refresh)
 const watch=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.target===root){visible=e.isIntersecting;refresh()}
 })
 function attach(){
  const next=document.querySelector('#gate:not([hidden]) .orbit, #shell:not([hidden]) .orbit')
  if(root===next)return
  resize.disconnect();watch.disconnect();visible=false;root=next
  if(root){root.append(canvas,control);resize.observe(root);watch.observe(root)}
  refresh()
 }
 control.onclick=()=>{paused=!paused;refresh()}
 reduce.onchange=()=>{paused=reduce.matches;refresh()}
 document.addEventListener('visibilitychange',refresh)
 const observer=new MutationObserver(attach)
 for(const id of ['gate','shell'])observer.observe(document.getElementById(id),{attributes:true,attributeFilter:['hidden']})
 observer.observe(document.getElementById('app'),{childList:true})
 attach()
 // Start after load and an idle moment, so the first draws do not delay input.
 const start=()=>(window.requestIdleCallback||setTimeout)(()=>{ready=true;refresh()},{timeout:2000})
 if(ready){ready=false;start()}else addEventListener('load',start,{once:true})
})()
