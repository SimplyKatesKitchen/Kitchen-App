import type {CustomerOrder as Order} from '../types'
import {dated,paid} from './finance'
import {today} from './fulfillment'
import {shopping,type Recipes} from './kitchenMath'

export function plan(orders:Order[], recipes:Recipes={}, now=Date.now()){
 const day=today(new Date(now))
 const products=new Map<string,{name:string,weeks:number[],committed:number}>()
 const venues=new Map<string,number>()
 const repeat=new Map<string,{count:number,last:number}>()
 const reviews:{number:string,reason:string,cents:number}[]=[]
 let current=0,previous=0,units=0
 for(const order of orders){
   const age=now-(order.createdAt?.toMillis()??now)
   if(order.status==='cancelled'&&order.paymentStatus.startsWith('paid_'))
     reviews.push({number:order.orderNumber,reason:'Cancelled with payment · check refund',cents:order.subtotalCents})
   if(order.status!=='cancelled'&&order.paymentStatus==='unpaid'&&order.subtotalCents>0&&age>=3600000)
     reviews.push({number:order.orderNumber,reason:'Unverified for '+Math.floor(age/3600000)+'h',cents:order.subtotalCents})
   if(!paid(order))continue
   const date=dated(order)
   const days=(Date.parse(day)-Date.parse(date))/86400000
   if(order.userId&&days>=0){
     const r=repeat.get(order.userId)||{count:0,last:Infinity}
     repeat.set(order.userId,{count:r.count+1,last:Math.min(r.last,days)})
   }
   const history=days>=1&&days<=28
   const open=['confirmed','preparing','ready'].includes(order.status)
   if(!history&&!open)continue
   if(history){
     if(days<=7)current+=order.subtotalCents
     else if(days<=14)previous+=order.subtotalCents
     if(order.eventId){
       const venue=order.eventTitle||order.eventId
       venues.set(venue,(venues.get(venue)||0)+order.subtotalCents)
     }
   }
   for(const item of order.items){
     const p=products.get(item.menuItemId)||{name:item.name,weeks:[0,0,0,0],committed:0}
     if(history){p.weeks[Math.floor((days-1)/7)]+=item.quantity;units+=item.quantity}
     if(open)p.committed+=item.quantity
     products.set(item.menuItemId,p)
   }
 }
 const items=[...products].map(([menuItemId,p])=>({
   ...p,menuItemId,unitPriceCents:null,
   quantity:Math.ceil(p.weeks.reduce((sum,v)=>sum+v,0)/4)
 })).sort((a,b)=>b.quantity-a.quantity)
 const supplies=shopping([{items:items.filter(i=>i.quantity>0)}],recipes)
 const customers=[...repeat.values()]
 return {items,supplies,current,previous,units,reviews,venues:[...venues].sort((a,b)=>b[1]-a[1]),
 returning:customers.filter(r=>r.count>1).length,inactive:customers.filter(r=>r.last>=30).length}
}
