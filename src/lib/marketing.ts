import type { CustomerOrder, PushSubscriptionRecord, UserProfile, NotificationPrefs, MealPrepSubscription, RewardsAccount } from '../types'
export const tabs=['Overview','Create Campaign','Scheduled','Campaign History','Analytics']
export const types={
 'Weekly menu':'weeklyMenu','New meal':'weeklyMenu','Special offer':'promotions','Gym pop-up':'popupEvents',
 'Meal prep':'mealPrepUpdates','Catering':'promotions','Holiday special':'promotions','Rewards':'promotions',
 'Low stock':'weeklyMenu','Welcome back':'promotions'
} satisfies Record<string,keyof NotificationPrefs>
export const audiences=['All eligible customers','New in 30 days','Repeat buyers','Inactive for 60 days','Rewards members','Meal prep subscribers','Bought this meal']
export const routes=['menu','events','meal-prep','catering','gift-cards','account','home'] as const
export const blank={title:'',body:'',route:'menu' as typeof routes[number],category:'Weekly menu' as keyof typeof types,
 audience:audiences[0],meal:'',promo:'',image:'',ai:false}
export type Copy=typeof blank
export type Campaign={id:string,copy:Copy,state:'Draft'|'Template'|'Scheduled'|'Sending'|'Cancelled'|'Sent'|'Partial'|'Failed'|'Paused'|'Resumed',actor:string,
 at:number,due:number,receipts?:Record<string,string>,sent?:number,failed?:number,expired?:number,issue?:string}
export const owners=['mynewline2025s@gmail.com','simplykatesllc@gmail.com']
export const paid=(o:CustomerOrder)=>o.status!=='cancelled'&&['paid_square','paid_venmo'].includes(o.paymentStatus)
export function recipients(c:Copy,devices:PushSubscriptionRecord[],data:{customers:UserProfile[],orders:CustomerOrder[],subscriptions:MealPrepSubscription[],rewardsAccounts:RewardsAccount[]},now=Date.now()){
 const people=new Map(data.customers.map(x=>[x.uid,x]))
 const orders=new Map<string,CustomerOrder[]>()
 for(const o of data.orders)if(o.userId&&paid(o))orders.set(o.userId,[...(orders.get(o.userId)||[]),o])
 const seen=new Set<string>()
 return devices.filter(d=>{
   const p=people.get(d.userId), os=orders.get(d.userId)||[]
   if(!p||d.userRole!=='customer'||!d.topics?.announcements||!p.notifications?.[types[c.category]]||
      (c.promo&&!p.notifications.promotions)||seen.has(d.endpoint))return false
   const day=86400000
   const pass=[true,(p.memberSince?.toMillis()||0)>=now-30*day,os.length>=2,
      os.length>0&&os.every(o=>o.createdAt&&o.createdAt.toMillis()<now-60*day),
      data.rewardsAccounts.some(x=>x.userId===p.uid),
      data.subscriptions.some(x=>x.userId===p.uid&&x.status==='active'),
      !!c.meal&&os.some(o=>o.items.some(i=>i.menuItemId===c.meal))][audiences.indexOf(c.audience)]
   if(pass)seen.add(d.endpoint)
   return !!pass
 })
}
export type Signal={visit:string,product:string,at:number,campaign:string}
export function report(runs:Campaign[],signals:Signal[],orders:CustomerOrder[]){
 const clicks=new Map<string,{id:string,at:number}[]>()
 const metrics=new Map(runs.map(r=>[r.id,{shown:new Set<string>(),opened:new Set<string>(),dismissed:new Set<string>(),clicked:new Set<string>(),landing:new Set<string>(),orders:0,cents:0}]))
 const index=new Map(runs.map(r=>[r.id,r]))
 for(const s of signals){
   const run=index.get(s.campaign),uid=run?.receipts?.[s.visit],m=metrics.get(s.campaign)
   if(!m||!run||typeof uid!=='string'||!uid||s.at<run.at-60000)continue
   if(s.product==='shown'||s.product==='opened'||s.product==='dismissed'||s.product==='clicked')m[s.product].add(uid)
   if(s.product==='clicked'){
     m.landing.add(s.visit)
     clicks.set(uid,[...(clicks.get(uid)||[]),{id:run.id,at:s.at}])
   }
 }
 for(const o of orders){
   if(!paid(o)||!o.userId||!o.createdAt)continue
   const t=o.createdAt.toMillis()
   const last=clicks.get(o.userId)?.filter(c=>t>=c.at&&t-c.at<=86400000).sort((a,b)=>b.at-a.at)[0]
   if(last){const m=metrics.get(last.id)!;m.orders++;m.cents+=o.subtotalCents}
 }
 return metrics
}
