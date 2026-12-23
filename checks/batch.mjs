import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing'
import {doc,setDoc,updateDoc,getDoc,serverTimestamp,setLogLevel,writeBatch} from 'firebase/firestore'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
setLogLevel('silent')
const env=await initializeTestEnvironment({projectId:'demo-kate',firestore:{host:'127.0.0.1',port:8282,rules:readFileSync('firestore.rules','utf8')}})
const as=(uid,email=uid+'@example.org',verified=true)=>env.authenticatedContext(uid,{email,email_verified:verified}).firestore()
const a=as('a','mynewline2025s@gmail.com'), b=as('b','simplykatesllc@gmail.com'),u=as('owner'),other=as('other'),guest=env.unauthenticatedContext().firestore(),unverified=as('unverified','mynewline2025s@gmail.com',false)
const t=serverTimestamp(),dates={createdAt:t,updatedAt:t},email='owner@example.org',customerName='Test',userId='owner',base={...dates,customerName,email,userId,phone:'5555555555'}
const item=i=>({menuItemId:'food'+i,quantity:1,name:'Meal',unitPriceCents:1000,priceLabel:null})
const order={...base,notes:'notes',preferredDate:'2099-01-01',pickupWindow:'test',orderNumber:'TEST01',orderType:'menu_pickup',items:[item(0)],subtotalCents:1000,hasUnpricedItems:false,status:'pending',paymentStatus:'unpaid',eventId:'',promoId:null,promoCode:null,discountCents:null}
const event={status:'published',preorderEnabled:true,isDevelopmentSample:false,title:'Pop',date:'2099-01-01'}
const promo={code:'SAVE',active:true,discountType:'percent',discountValue:10,expiresAt:'2099-01-01',minSubtotalCents:500}
const set=(db,path,v)=>setDoc(doc(db,path),v)
const change=(db,path,v)=>updateDoc(doc(db,path),{...v,updatedAt:t})
const read=(db,path)=>getDoc(doc(db,path))
try{
await env.withSecurityRulesDisabled(async c=>{
const db=c.firestore()
for(let i=0;i<8;i++)await set(db,'menuItems/food'+i,{status:'published',availability:'available',name:'Meal',priceCents:1000,isDevelopmentSample:false})
await set(db,'siteConfig/business',{orderingEnabled:true})
await set(db,'events/gym',event)
await set(db,'promoCodes/sale',promo)
await set(db,'promoCodes/expired',{...promo,expiresAt:'2020-01-01'})
})
const card={...dates,senderName:'Sender',senderEmail:email,recipientName:'Receiver',recipientEmail:email,requestedByUid:userId,amountCents:2000,balanceCents:2000,status:'requested',paymentStatus:'unpaid'}
await set(u,'giftCards/card',card)
await assertFails(change(a,'giftCards/card',{status:'active',code:'ABC'}))
await assertFails(change(a,'giftCards/card',{paymentStatus:'paid_cash'}))
await change(b,'giftCards/card',{status:'active',code:'ABC',paymentStatus:'paid_venmo'})
await assertFails(read(other,'giftCards/card'))
await set(guest,'orders/guest',{...order,userId:null})
await set(u,'orders/test',order);console.log('small passed')
const big={...order,orderType:'popup_preorder',eventId:'gym',eventTitle:'Pop',items:Array.from({length:4},(_,i)=>item(i)),subtotalCents:3600,discountCents:400,promoId:'sale',promoCode:'SAVE'}
await set(u,'orders/big',big)
console.log('Guest, owner and four-item event/promo checkout passed')
for(const edit of [{subtotalCents:1},{discountCents:50},{promoId:'expired'},{items:[item(0),{...item(1),quantity:0},item(2)]},{status:'confirmed'},{paymentStatus:'paid_square'},{adminNotes:'secret'},{eventTitle:'wrong'},{items:[...big.items,item(7)]}])await assertFails(set(u,'orders/bad',{...big,...edit}))
await assertFails(change(u,'orders/test',{paymentStatus:'paid_square'}))
await assertFails(change(a,'orders/test',{status:'preparing'}))
await assertFails(change(b,'orders/test',{paymentStatus:'paid_cash'}))
await change(b,'orders/test',{paymentStatus:'paid_square',status:'confirmed'})
await change(a,'orders/big',{paymentStatus:'paid_venmo'})
console.log('Pricing, discount and payment controls passed')
for(const col of ['orders','giftCards','cateringInquiries','mealPrepSubscriptions']){
 const id=col+'__test',path='staffNotes/'+id
 await set(a,path,{targetCollection:col,targetId:'test',note:'internal',updatedBy:'a',...dates})
 await change(b,path,{note:'edited',updatedBy:'b'})
 for(const db of [guest,u,other,unverified]){await assertFails(read(db,path));await assertFails(change(db,path,{note:'private'}))}
}
await assertFails(change(a,'orders/test',{adminNotes:'secret'}))
await assertFails(read(other,'orders/test'))
assert.equal((await read(u,'orders/test')).data().adminNotes,undefined)
console.log('Four private note scopes passed')
const ledger='rewardAwards/order_test',award={userId,points:10,orderId:'test',orderNumber:'TEST01',awardedBy:'a',createdAt:t}
await assertFails(set(a,ledger,award))
const grant=()=>{const w=writeBatch(a);w.set(doc(a,ledger),award);w.update(doc(a,'orders/test'),{pointsAwarded:10,updatedAt:t});w.set(doc(a,'rewardsAccounts/owner'),{userId,customerName,email,pointsBalance:10,lifetimePoints:10,updatedAt:t});return w.commit()}
const attempts=await Promise.allSettled([grant(),grant()])
assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1,attempts[0].reason?.message)
await assertFails(read(u,ledger))
await assertFails(change(u,'rewardsAccounts/owner',{pointsBalance:11}))
assert.equal((await read(u,'rewardsAccounts/owner')).data().pointsBalance,10)
console.log('Concurrent rewards and ledger privacy passed')
}finally{await env.cleanup()}
