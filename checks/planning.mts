import assert from 'node:assert/strict'
import {plan} from '../src/lib/planning.ts'
const now=Date.parse('2026-12-21T16:00:00Z')
const row=(days:number,status='completed',paymentStatus='paid_square'):any=>({
 createdAt:{toMillis:()=>now-days*86400000,toDate:()=>new Date(now-days*86400000)},
 status,paymentStatus,subtotalCents:1500,eventId:'gym',userId:'a',
 items:[{menuItemId:'a',quantity:4,name:'Soup'}]})
const result=plan([row(1),row(8),row(29),row(2,'cancelled'),row(2,'pending','unpaid'),row(0,'ready')],{a:{version:1,parts:[{name:'Carrots',qty:3,unit:'oz',cost:null}]}},now)
assert.equal(result.current,1500)
assert.equal(result.previous,1500)
assert.equal(result.reviews.length,2)
assert.equal(result.items[0].quantity,2)
assert.equal(result.items[0].committed,4)
assert.equal(result.supplies.list[0].qty,6)
assert.equal(result.venues[0][1],3000)
assert.equal(plan(Array.from({length:10000},()=>row(1)),{},now).units,40000)
console.log('Demand, exceptions, event sales, grocery estimates and 10k-row local calculation passed')
import worker from '../cloudflare/ask-kate/worker.mjs'
const origin='https://simply-kates-kitchen.mynewline2025s.workers.dev'
const env={KITCHEN_ORIGIN:origin,ENABLED:'true',AI:{run:()=>{}},LIMITER:{limit:()=>({success:true})}}
for(const [source,status] of [[origin,200],['https://example.org',403]] as const){
 const r=await worker.fetch(new Request(origin+'/api/health',{headers:{Origin:source}}),env)
 assert.equal(r.status,status)
}
