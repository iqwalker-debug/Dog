// Build the owner map page from ChatGPT's reference pilot (reference/genesis-pilot/dist).
// Each inline <script> becomes its own file, in order, so the page runs under
// script-src 'self' with no 'unsafe-inline'. Strict mode stays per file, as it was per block.
// Sound is cut (Ian, 13 Dec 2026): no audio cues ship, and the map's Listen buttons are removed.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
// Each edit must match exactly the expected number of times, so a new pilot version fails loudly.
function edit(html,from,to,count){
 const n=html.split(from).length-1
 if(n!==count)throw Error('Owner map: expected '+count+' of '+JSON.stringify(from.slice(0,60))+', found '+n)
 return html.split(from).join(to)
}
function cutSound(html){
 html=edit(html,`const listenButton=()=>'<button type="button" class="listen" aria-label="Listen" title="Listen">'+mi('sound')+'</button>'`,`const listenButton=()=>''`,1)
 for(const el of ['bar','hall','planet'])html=edit(html,el+".querySelector('.listen').onclick=",';('+el+".querySelector('.listen')||{}).onclick=",1)
 html=edit(html,",\n   ['research','sound','Listen','Use the speaker to hear a summary.','Tap search for labels, motion and other tools.']",'',1)
 html=edit(html,"r.audio=new Audio('cues/'+key+'.mp3')",'r.audio={play:()=>Promise.reject(),pause(){}}',1)
 return html
}
export function buildOwnerMap(src,out){
 let html=cutSound(readFileSync(src+'index.html','utf8'))
 mkdirSync(out,{recursive:true})
 const scripts=[]
 html=html.replace(/<script>([\s\S]*?)<\/script>/g,(_,code)=>{const name='s'+scripts.length+'.js';scripts.push(name);writeFileSync(out+name,code);return '<script defer src="'+name+'"></script>'})
 if(!scripts.length||/<script>/.test(html))throw Error('Owner map: inline script left')
 const csp="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; worker-src blob:; frame-src 'self' about:; form-action 'none'; base-uri 'none'; connect-src 'none'; img-src 'self' data:"
 const before=html
 html=html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/,'<meta http-equiv="Content-Security-Policy" content="'+csp+'">')
 if(html===before)throw Error('Owner map: CSP not found')
 html=html.replace(/(<title>[^<]*<\/title>)/,'$1<link rel=icon href="../favicon.svg" type="image/svg+xml">')
 writeFileSync(out+'index.html',html)
 return scripts
}
