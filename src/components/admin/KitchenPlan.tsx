import React,{useState,useMemo} from 'react'
import {collection,getDocsFromServer,query,where,setDoc} from 'firebase/firestore'
import {db} from '../../lib/firebase'
import {entry,logRef} from '../../lib/operations'
import {recipes} from '../../lib/kitchenReports'
import {round,type Recipes} from '../../lib/kitchenMath'
import {formatCurrencyCents as money} from '../../lib/validation'
import {today} from '../../lib/fulfillment'
import {plan} from '../../lib/planning'
import {useAppData} from '../../context/AppDataContext'

type Supply={name:string,unit:string,onHand:number,waste:number,vendor:string,day:string}
const field='rounded-lg border p-2 w-full bg-white text-sm'
export default function KitchenPlan(){
 const {orders,adminHealth}=useAppData()
 const [parts,setParts]=useState<Recipes>()
 const [stock,setStock]=useState<Supply[]>([])
 const [status,say]=useState('')
 const [busy,lock]=useState(false)
 const [clock,tick]=useState(Date.now)
 const report=useMemo(()=>plan(orders,parts,clock),[orders,parts,clock])
 const [filter,search]=useState('')
 const [page,move]=useState(0)
 const shown=report.items.filter(i=>i.name.toLowerCase().includes(filter.toLowerCase()))
 async function reload(){
   const [book,logs]=await Promise.all([recipes(),getDocsFromServer(query(collection(db,'activity'),where('action','==','Stock check')))])
   setParts(book)
   setStock(logs.docs.map(d=>d.data()).sort((a,b)=>b.at.toMillis()-a.at.toMillis()).map(d=>d.supply))
   tick(Date.now())
 }
 async function run(supply?:Supply){
   if(busy)return
   lock(true);say('')
   let saved=false
   try{
     if(supply){await setDoc(logRef(),{...entry('Stock check',supply.name),supply});saved=true}
     await reload()
     say(saved?'Stock check saved.':'Recipes and stock refreshed.')
   }catch{say(saved?'Saved. Refresh before recording more waste.':'Check your connection and refresh before retrying.')}
   finally{lock(false)}
 }
 return <section className="rounded-2xl border bg-white text-[#301923] p-5 space-y-4 text-sm">
 <h2 className="text-2xl font-display">Weekly kitchen plan</h2>
 <p>Based on {orders.length} loaded orders. Paid sales for the last seven complete Eastern days were {money(report.current)}, compared with {money(report.previous)} the week before. {report.units} portions sold over 28 days.</p>
 {(adminHealth.orders.truncated||adminHealth.orders.error)&&<p role="alert" className="text-red-800">Partial history. Load more in Orders before relying on estimates.</p>}
 <p>{report.returning} repeat accounts · {report.inactive} accounts with no paid purchase in 30 days. Guests excluded.</p>
 <details><summary>Payment review ({report.reviews.length})</summary>
 <p>Check the reference and amount in Square or Venmo before updating Orders. This list never cancels orders or releases stock.</p>
 {report.reviews.map((r,i)=><p key={i}>{r.number} · {money(r.cents)} · {r.reason}</p>)}</details>
 <details><summary>Pop-up sales by event</summary>
 {report.venues.length?report.venues.map(([k,v])=><p key={k}>{k} · {money(v)}</p>):<p>No paid event orders in this period.</p>}</details>
 <details><summary>Demand by dish</summary>
 <p>Four-week average, rounded up. Weeks with no orders count as zero. Open paid portions are separate and may overlap the forecast. Prepare from the Prep Sheet.</p>
 <input className={field} placeholder="Find a dish" aria-label="Find a dish" value={filter} onChange={e=>{search(e.target.value);move(0)}}/>
 {shown.slice(page*10,page*10+10).map(p=><p className="py-1" key={p.menuItemId}>{p.name} · {p.quantity}/week · {p.committed} open</p>)}
 <button disabled={!page} className="p-2 underline disabled:opacity-40" onClick={()=>move(page-1)}>Previous</button>
 <button disabled={shown.length<=(page+1)*10} className="p-2 underline disabled:opacity-40" onClick={()=>move(page+1)}>Next</button></details>
 <button disabled={busy} onClick={()=>run()} className="underline">{busy?'Updating…':'Load forecast grocery list and supplier records'}</button>
 <p role="status">{status}</p>
 {parts&&<><p>Forecast ingredients use saved recipes. Missing recipes: {report.supplies.missing.join(', ')||'none'}. Check stock dates before ordering.</p>
 {report.supplies.list.map(p=>{
 const rows=stock.filter(r=>r.name.toLowerCase()===p.name.toLowerCase()&&r.unit===p.unit)
 const last=rows[0]
 return <details key={JSON.stringify([p.name,p.unit])} className="border-t py-2">
 <summary>{p.name} · {last?'Buy '+round(Math.max(0,p.qty-last.onHand)):'Need '+round(p.qty)} {p.unit} {last?.vendor}</summary>
 <p>Weekly forecast {round(p.qty)} {p.unit}. {last?'Stock as of '+last.day+': '+last.onHand:'Stock unknown'}. Waste logged today {round(rows.filter(r=>r.day===today()).reduce((n,r)=>n+r.waste,0))} {p.unit}.</p>
 <form key={rows.length} className="grid gap-2" onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget)
 void run({name:p.name,unit:p.unit,onHand:Number(f.get('stock')),waste:Number(f.get('waste')),vendor:String(f.get('vendor')).trim(),day:today()})
 }}>
 <label>Supplier<input name="vendor" maxLength={90} defaultValue={last?.vendor} className={field}/></label>
 <label>Usable stock after waste<input type="number" name="stock" step="any" min="0" max="1000000" required className={field}/></label>
 <label>New waste only<input type="number" name="waste" step="any" min="0" max="1000000" defaultValue="0" required className={field}/></label>
 <button disabled={busy} className="underline">Save stock check</button>
 </form></details>})}</>}
 </section>
}
