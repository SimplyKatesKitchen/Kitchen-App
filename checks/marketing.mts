import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {blank,recipients,report,audiences} from '../src/lib/marketing.ts'
const now=Date.now(), clock=(n:number)=>({toMillis:()=>n})
const u={uid:'shopper',notifications:{weeklyMenu:true,promotions:false},memberSince:clock(now)}
const d={userId:u.uid,userRole:'customer',endpoint:'unique',topics:{announcements:true}}
const o={userId:u.uid,status:'completed',paymentStatus:'paid_square',items:[{menuItemId:'pasta'}],createdAt:clock(now),subtotalCents:1599}
const data:any={customers:[u],orders:[o,o],subscriptions:[],rewardsAccounts:[]}
const audience=(copy={})=>recipients({...blank,...copy},[d,d,{...d,endpoint:'optout',topics:{announcements:false}},{...d,endpoint:'admin',userRole:'admin'}] as any,data,now).length
assert.equal(audience(),1)
assert.equal(audience({promo:'discount'}),0)
assert.equal(audience({category:'Special offer'}),0)
assert.equal(audience({audience:audiences[2]}),1)
assert.equal(audience({audience:audiences[3]}),0)
assert.equal(audience({audience:audiences[6],meal:'pasta'}),1)
assert.equal(audience({audience:audiences[6],meal:'other'}),0)
const runs=['one','two'].map(id=>({id,at:now-5000,receipts:{a:u.uid,b:u.uid}})) as any
const signals=['shown','dismissed','opened','clicked','clicked'].map(product=>({campaign:'one',visit:'a',at:now-900,product}))
signals.push({campaign:'one',visit:'b',at:now-800,product:'clicked'},{campaign:'two',visit:'a',at:now-100,product:'clicked'},{campaign:'two',visit:'unknown',at:now,product:'opened'})
const r=report(runs,signals,[o,{...o,paymentStatus:'unpaid'},{...o,status:'cancelled'},{...o,createdAt:clock(now+86400000)}] as any)
assert.equal(r.get('one')?.clicked.size,1)
assert.equal(r.get('one')?.landing.size,2)
assert.equal(r.get('one')?.orders,0)
assert.equal(r.get('two')?.opened.size,0)
assert.equal(r.get('two')?.cents,1599)
const handlers:any={}, calls:string[]=[]
let notification:any,opened='',allow=true
const root='https://simply-kates-kitchen.pages.dev/'
runInNewContext(readFileSync('public/push-sw.js','utf8'),{URL,self:{
 location:new URL(root),addEventListener:(k:string,v:any)=>handlers[k]=v,
 registration:{scope:root,showNotification:async(_:string,n:any)=>{notification=n}},
 clients:{matchAll:async()=>[],openWindow:async(url:string)=>{opened=url}}
},caches:{open:async()=>({match:async()=>({text:async()=>allow?'on':'off'})})},
fetch:async(_:string,req:any)=>calls.push(JSON.parse(req.body).writes[0].update.fields.product.stringValue)})
const payload={campaign:crypto.randomUUID(),visit:crypto.randomUUID(),route:'menu'}
async function simulate(type:string){
 const jobs:Promise<any>[]=[]
 handlers[type]({data:{json:()=>payload},notification:{...notification,close(){}},waitUntil:(p:Promise<any>)=>jobs.push(p)})
 await Promise.all(jobs)
}
await simulate('push')
await simulate('notificationclose')
await simulate('push')
await simulate('notificationclick')
await simulate('notificationclose')
assert.equal(opened,root+'?sk_push='+payload.campaign+'.'+payload.visit+'.menu#/menu')
allow=false
await simulate('push')
assert.deepEqual(calls,['shown','dismissed','shown','opened'])
console.log('Marketing audiences, deduplication, opt-out, paid attribution and service worker events passed')
