
import React,{useState} from 'react'
import {useAppData} from '../context/AppDataContext'
import {useCart} from '../context/CartContext'
import {useCycle} from '../lib/operations'
import {progress,repeatPlan} from '../lib/loyalty'
import {formatCurrencyCents as money} from '../lib/validation'
import type {CustomerOrder} from '../types'

export function AccountShortcuts(){
 const {myOrders,myRewards}=useAppData()
 const active=myOrders.filter(o=>!['completed','cancelled'].includes(o.status))
 const jump=(id:string)=>document.getElementById(id)?.scrollIntoView({block:'center'})
 return <section className="rounded-3xl bg-[#f9e5eb] p-5 space-y-3">
 <div className="flex justify-between items-baseline gap-2"><h2 className="font-display text-2xl">Your kitchen</h2><button onClick={()=>jump('loyalty')} className="font-semibold text-[#97123f]">{myRewards?.pointsBalance??0} available points</button></div>
 <div className="flex flex-wrap gap-2">{Object.entries({orders:'Orders',loyalty:'Rewards',plans:'Meal prep',gifts:'Gift cards',saved:'Favorites'}).map(([k,v])=><button key={k} className="rounded-full bg-white px-4 py-3 text-xs font-semibold" onClick={()=>jump(k)}>{v}</button>)}</div>
 {active.map(o=><button key={o.id} onClick={()=>jump('order-'+o.id)} className="block w-full text-left rounded-xl p-3 bg-white text-sm"><b>{o.orderNumber}</b> · {o.status} · {o.subtotalCents===0?'No balance due':o.paymentStatus.replaceAll('_',' ')} {o.pickupWindow?' · '+o.pickupWindow:''}</button>)}
 </section>
}
export function Loyalty(){
 const {myOrders,myRewards}=useAppData()
 const points=myRewards?.lifetimePoints??0,next=progress(points)
 const earned=myOrders.filter(o=>Number(o.pointsAwarded)>0)
 return <div className="mt-5 border-t border-white/20 pt-4 text-sm text-white space-y-3">
 {next?<><p>{next.remaining} lifetime points to {next.tier}</p><progress className="w-full accent-[#f09bb4]" aria-label={'Progress to '+next.tier} value={points} max={next.target}/></>:<p>Highest tier reached · Gold Kitchen VIP</p>}
 <details><summary className="cursor-pointer font-semibold">Order points history</summary>
 <p className="my-3 text-xs">Awards on loaded orders only. Kate verifies payment before awarding points. Balance adjustments and redemptions can change available points.</p>
 {earned.length===0&&<p>No order awards to show yet.</p>}
 {earned.map(o=><button key={o.id} onClick={()=>document.getElementById('order-'+o.id)?.scrollIntoView({block:'center'})} className="flex w-full justify-between py-3 border-t border-white/20"><span>{o.orderNumber} · {o.createdAt?.toDate().toLocaleDateString()}</span><b>+{o.pointsAwarded} pts</b></button>)}
 </details></div>
}
export function Repeat({order}:{order:CustomerOrder}){
 const {menuItems,siteConfig}=useAppData(),{items,reorderItems,orderType}=useCart(),{data,ready,closed,upcoming}=useCycle()
 const [show,set]=useState(false)
 const plan=repeatPlan(order.items,items,menuItems,data.stock)
 const blocked=!siteConfig.orderingEnabled||orderType==='popup_preorder'||!ready||closed||upcoming
 if(!show){
 const quick=!blocked&&!items.length&&orderType==='menu_pickup'&&order.orderType==='menu_pickup'&&plan.added>0&&!plan.changes.length
 return <button className="bg-[#271e22] text-white rounded-full px-4 py-3 text-xs" onClick={()=>quick?reorderItems(plan.items,'menu_pickup'):set(true)}>{quick?'Add same order to bag':'Review reorder'}</button>
 }
 return <div className="p-4 rounded-xl bg-white border border-[#eddbe2] space-y-2 text-sm">
 <b>Review your pickup bag</b><p>Includes existing items. Choose a new pickup time and apply any current offers at checkout.</p>
 {plan.items.map(i=><p key={i.menuItemId}>{i.quantity} × {i.name} · {i.unitPriceCents?money(i.quantity*i.unitPriceCents):'Check price'}</p>)}
 {plan.changes.map((c,i)=><p key={i} className="text-[#a51442]">{c}</p>)}
 {blocked&&<p>{orderType==='popup_preorder'?'Finish your pop-up bag or switch it to pickup first.':'Check ordering availability before continuing.'}</p>}
 <button className="bg-[#aa1545] rounded-full text-white p-3 disabled:opacity-40" disabled={blocked||!plan.added} onClick={()=>{reorderItems(plan.items,items.length?orderType:'menu_pickup');set(false)}}>Add {plan.added} to bag</button>
 <button className="p-3" onClick={()=>set(false)}>Cancel</button></div>
}
export function GiftCode({code}:{code:string}){
 const [message,set]=useState('Copy code')
 return <button className="ml-3 underline" onClick={async()=>{try{await navigator.clipboard.writeText(code);set('Copied')}catch{set('Select code to copy')}}}>{message}</button>
}
