import assert from 'node:assert/strict'
import {progress,adjust,repeatPlan} from '../src/lib/loyalty.ts'
import worker from '../cloudflare/ask-kate/worker.mjs'
for(const n of [150,500,1000])assert.equal(progress(n-1)?.remaining,1)
assert.equal(progress(1000),null)
assert.deepEqual(adjust(50,160,-50),{nextBalance:0,nextLifetime:160})
assert.throws(()=>adjust(12,160,-13))
assert.deepEqual(adjust(0,160,10),{nextBalance:10,nextLifetime:170})
const line={name:'Lunch',menuItemId:'a',quantity:3,unitPriceCents:100}
const item={id:'a',name:'Lunch',status:'published',priceCents:200,availability:'available'} as any
const plan=repeatPlan([line],[line],[item],{a:4})
assert.equal(plan.added,1)
assert.equal(plan.items[0].unitPriceCents,200)
assert.equal(line.quantity,3)
for(const menu of [[],[{...item,status:'draft'}],[{...item,availability:'sold_out'}],[{...item,isDevelopmentSample:true}],[{...item,priceCents:null}]])assert.equal(repeatPlan([line],[],menu,{}).added,0)
assert.equal(repeatPlan([line],['b','c','d','e'].map(menuItemId=>({...line,menuItemId})),[item],{}).added,0)
const env={ENABLED:'true',AI:{run:()=>{throw Error('unexpected')}},LIMITER:{limit:()=>({success:true})}}
const req=(path:string,method='GET')=>new Request('https://example.org/api/'+path,{method,headers:{Origin:'https://simplykateskitchen.github.io','Content-Type':'application/json','Content-Length':'2'}})
assert.equal((await worker.fetch(req('admin-ai','POST'),env)).status,403)
assert.equal((await worker.fetch(req('admin-ai','OPTIONS'),env)).status,204)
assert.equal((await (await worker.fetch(req('health'),env)).json()).adminAi,true)
assert.equal((await worker.fetch(req('area'),env)).status,200)
console.log('Tier thresholds, redemption, reorders, and Worker safeguards passed')
