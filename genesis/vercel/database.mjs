// Deploy each business separately. Project and database are selected by
// server configuration only. Never fall back to Blob on a database error.
import pg from 'pg'
let pool
export function documentStore(kind,fallback,env=process.env,connection){
 if(!env.GENESIS_DATABASE_URL&&!connection)return fallback
 if(!/^[a-z0-9-]{1,48}$/.test(env.GENESIS_INSTANCE||'')||!env.GENESIS_ORIGIN)throw Error('Missing deployment identity')
 const client=connection||(pool??=new pg.Pool({connectionString:env.GENESIS_DATABASE_URL,max:2,connectionTimeoutMillis:5000}))
 const id=env.GENESIS_INSTANCE+'/'+kind
 return {
  async read(){
   const {rows}=await client.query('SELECT body,version FROM genesis_documents WHERE id=$1',[id])
   if(!rows.length)return {data:kind==='identity'?{used:[],sessions:[],keys:[],challenges:[]}:{revision:0,devices:{},workspaces:[[],[],[]],history:[]}}
   return {data:rows[0].body,etag:String(rows[0].version)}
  },
  async write(data,etag){
   const {rows}=etag?await client.query('UPDATE genesis_documents SET body=$2::json, version=version+1 WHERE id=$1 AND version=$3 RETURNING version',[id,JSON.stringify(data),etag]):await client.query('INSERT INTO genesis_documents(id,body) VALUES($1,$2::json) ON CONFLICT DO NOTHING RETURNING version',[id,JSON.stringify(data)])
   if(rows.length!==1)throw Error('Conflict')
  }
 }
}
