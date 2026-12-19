// Run alongside the WWW server with its existing pg installation.
// A separate restricted read-only role is mandatory. Never use the app's DATABASE_URL.
import {pathToFileURL} from 'node:url'
export const sql = `
SELECT count(*)::int AS appointments,
 count(*) FILTER (WHERE a.status = 'confirmed')::int AS confirmed,
 count(*) FILTER (WHERE a.payment_status = 'paid')::int AS marked_paid,
 count(*) FILTER (WHERE a.payment_status = 'paid' AND NULLIF(trim(a.stripe_payment_id),'') IS NULL AND o.paid_at IS NULL)::int AS check_funding,
 count(*) FILTER (WHERE a.payment_status = 'paid' AND a.paw_points_paid_service_cents IS NULL)::int AS missing_amount,
 count(*) FILTER (WHERE o.paid_at IS NOT NULL)::int AS off_app,
 count(*) FILTER (WHERE o.paid_at IS NOT NULL AND NULLIF(trim(a.stripe_payment_id),'') IS NOT NULL)::int AS mixed_sources
FROM public.appointments a LEFT JOIN public.off_app_booking_logs o ON o.appointment_id = a.id
WHERE a.date >= $1 AND a.date < $2 AND a.date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`
export async function summary(client,from,until){
 const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
 if(!valid(from)||!valid(until)||until<=from||Date.parse(until)-Date.parse(from)>31*86400000)throw Error('Use 1–31 days')
 await client.query('BEGIN READ ONLY')
 try{
  await client.query("SET LOCAL statement_timeout = '5s'")
  const {rows:[counts]}=await client.query(sql,[from,until])
  return {format:'www-summary-1',from,until,counts}
 } finally {await client.query('ROLLBACK')}
}
async function run(){
 const url=process.env.GENESIS_READONLY_URL
 if(!url||url===process.env.DATABASE_URL)throw Error('Missing separate read-only configuration')
 const pg=(await import('pg')).default
 const u=new URL(url)
 if(!['postgres:','postgresql:'].includes(u.protocol)||u.search||u.hash)throw Error('Invalid connection')
 const c=new pg.Client({host:u.hostname,port:Number(u.port||5432),database:decodeURIComponent(u.pathname.slice(1)),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),ssl:{rejectUnauthorized:true},connectionTimeoutMillis:5000})
 try{await c.connect();console.log(JSON.stringify(await summary(c,...process.argv.slice(2))))}finally{await c.end()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)run().catch(()=>{console.error('HOLD: check read-only settings, connection, date range and schema. No result.');process.exitCode=1})
