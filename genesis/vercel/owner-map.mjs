// Build the owner map page from ChatGPT's reference pilot (reference/genesis-pilot/dist).
// Each inline <script> becomes its own file, in order, so the page runs under
// script-src 'self' with no 'unsafe-inline'. Strict mode stays per file, as it was per block.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,copyFileSync} from 'node:fs'
export function buildOwnerMap(src,out){
 let html=readFileSync(src+'index.html','utf8')
 mkdirSync(out+'cues',{recursive:true})
 const scripts=[]
 html=html.replace(/<script>([\s\S]*?)<\/script>/g,(_,code)=>{const name='s'+scripts.length+'.js';scripts.push(name);writeFileSync(out+name,code);return '<script defer src="'+name+'"></script>'})
 if(!scripts.length||/<script>/.test(html))throw Error('Owner map: inline script left')
 const csp="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; worker-src blob:; frame-src 'self' about:; form-action 'none'; base-uri 'none'; connect-src 'none'; media-src 'self'; img-src 'self' data:"
 const before=html
 html=html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/,'<meta http-equiv="Content-Security-Policy" content="'+csp+'">')
 if(html===before)throw Error('Owner map: CSP not found')
 html=html.replace(/(<title>[^<]*<\/title>)/,'$1<link rel=icon href="../favicon.svg" type="image/svg+xml">')
 writeFileSync(out+'index.html',html)
 for(const f of readdirSync(src+'cues'))copyFileSync(src+'cues/'+f,out+'cues/'+f)
 return scripts
}
