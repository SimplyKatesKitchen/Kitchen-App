import type {MenuItem, OrderLineItem} from '../types'
import {getRewardsTier} from './validation'

export function progress(points:number){
 const target=[150,500,1000].find(n=>n>points)
 return target?{target,remaining:target-points,tier:getRewardsTier(target)}:null
}

export function repeatPlan(previous:OrderLineItem[],bag:OrderLineItem[],menu:MenuItem[],stock:Record<string,number>){
 const items=bag.map(i=>({...i})),changes:string[]=[]
 let added=0
 for(const line of previous){
  const m=menu.find(x=>x.id===line.menuItemId)
  const old=items.find(x=>x.menuItemId===line.menuItemId)
  if(!m||m.status!=='published'||m.isDevelopmentSample||m.availability==='sold_out'||!m.priceCents||m.priceCents<0||!Number.isInteger(m.priceCents)){
   changes.push(line.name+' is unavailable');continue
  }
  if(!old&&items.length>=4){changes.push(m.name+' exceeds the four-item limit');continue}
  const room=Math.min(stock[m.id]??50,50)-(old?.quantity??0)
  const qty=Math.min(room,line.quantity)
  if(!Number.isInteger(qty)||qty<1){changes.push(m.name+' has no more available portions');continue}
  if(qty<line.quantity)changes.push(m.name+' limited to '+qty+' more')
  if(m.priceCents!==line.unitPriceCents||(old&&old.unitPriceCents!==m.priceCents))changes.push(m.name+' price updated')
  const updated={menuItemId:m.id,name:m.name,quantity:(old?.quantity??0)+qty,unitPriceCents:m.priceCents,priceLabel:m.priceLabel??null}
  if(old)Object.assign(old,updated);else items.push(updated)
  added+=qty
 }
 return {items,changes,added}
}
export function adjust(balance:number,lifetime:number,delta:number){
 if(!Number.isSafeInteger(delta)||!delta||balance+delta<0)throw new Error('Invalid reward adjustment')
 return {nextBalance:balance+delta,nextLifetime:lifetime+Math.max(0,delta)}
}
