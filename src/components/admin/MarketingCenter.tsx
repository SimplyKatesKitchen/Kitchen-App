import React,{useEffect,useRef,useState} from 'react'
import {BellRing,CalendarClock,Copy as Duplicate,RefreshCw,Send,Sparkles,Smartphone} from 'lucide-react'
import {useAuth} from '../../context/AuthContext'
import {useAppData} from '../../context/AppDataContext'
import {useCycle} from '../../lib/operations'
import {fetchVapidStatus,sendAdminPushNotification} from '../../lib/webPush'
import {audiences,blank,recipients,report,routes,tabs,types,type Campaign,type Copy,type Signal} from '../../lib/marketing'
import {cancel,devices,generate,launch,profiles,save,signals,watchLedger} from '../../lib/marketingStore'
import type {PushSubscriptionRecord,UserProfile} from '../../types'
import {DigitalReadout} from './AdminTelemetryKit'

const panel='rounded-3xl border border-[#EBC8D3] bg-white p-5 shadow-sm space-y-4'
const btn='inline-flex min-h-[42px] justify-center items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold border disabled:opacity-50 disabled:cursor-not-allowed '
const primary=btn+'bg-[#C91852] border-[#C91852] text-white hover:bg-[#A61344]'
const light=btn+'bg-white text-[#84223F] border-[#EBC8D3] hover:bg-[#FDF3F5]'
const input='block w-full mt-1.5 bg-[#FFFBFC] border border-[#EBC8D3] rounded-xl px-3 py-3 text-base font-normal focus:outline-[#C91852]'
const when=(ms:number)=>new Date(ms).toLocaleString()
const money=(n:number)=>'$'+(n/100).toFixed(2)
const users=(a:PushSubscriptionRecord[])=>new Set(a.map(x=>x.userId)).size
const percent=(a:number,b:number)=>b?(100*a/b).toFixed(1)+'%':'—'
const safeImage=(s:string)=>s.startsWith('/')&&!s.startsWith('//')?new URL(s,location.origin).href:s
const unique=(a:Campaign[])=>a.filter((r,i)=>a.findIndex(q=>q.id===r.id)===i)
function Preview({copy:c}:{copy:Copy}){
 return <div className="bg-gradient-to-br from-[#FCE2EB] to-[#EBC8D3] rounded-3xl p-4">
 <p className="uppercase font-bold text-[10px] tracking-[.18em] mb-3 text-[#84223F]">Lock screen preview</p>
 <div className="bg-white/95 rounded-2xl p-4 shadow-sm space-y-2 break-words">
 <div className="flex items-center gap-2 text-xs text-[#66535a]"><BellRing size={15} color="#C91852"/>Simply Kate’s Kitchen <span className="ml-auto">now</span></div>
 <p className="font-bold">{c.title||'Your headline'}</p><p className="text-sm">{c.body||'Your notification will appear here.'}</p>
 {c.image&&<img className="h-32 w-full object-cover rounded-xl" src={c.image} alt="Selected meal"/>}
 </div><p className="text-xs mt-3">Opens /{c.route} · Images depend on device support</p></div>
}
export default function MarketingCenter(){
 const {user}=useAuth(),data=useAppData(),cycle=useCycle()
 const [tab,setTab]=useState(0),[copy,setCopy]=useState<Copy>(blank),[due,date]=useState(''),[brief,describe]=useState('')
 const [rows,ledger]=useState<Campaign[]>([]),[events,measure]=useState<Signal[]>([]),[subs,list]=useState<PushSubscriptionRecord[]>([])
 const [people,profilesLoaded]=useState<UserProfile[]>([]),[busy,working]=useState(false),[msg,note]=useState(''),[ready,connect]=useState(false),[preview,setPreview]=useState(false),[loaded,load]=useState(false)
 const [now,tick]=useState(Date.now),[approved,review]=useState(false)
 const lock=useRef(false),id=useRef(crypto.randomUUID()),top=useRef<HTMLDivElement>(null)
 function go(i:number){setTab(i);requestAnimationFrame(()=>top.current?.scrollIntoView({block:'start'}))}
 function edit(v:Partial<Copy>){setCopy(c=>({...c,...v}));review(false);id.current=crypto.randomUUID()}
 async function run(job:()=>Promise<string>){
  if(lock.current)return
  lock.current=true;working(true);note('')
  try{note(await job())}catch(e){note(e instanceof Error&&!/Firebase|permission|JSON/i.test(e.message)?e.message.slice(0,180):'Unable to complete this request. Refresh and check campaign history before retrying.')}
  finally{lock.current=false;working(false)}
 }
 async function refresh(){
  const [d,status]=await Promise.all([devices(),fetchVapidStatus(true)])
  const p=await profiles(d)
  list(d);profilesLoaded(p);connect(status.configured);setPreview(Boolean(status.previewMode));load(true)
  measure(await signals())
  return ''
 }
 useEffect(()=>{
  const end=watchLedger(ledger,()=>note('Campaign history unavailable. Check admin access.'))
  void run(refresh)
  const timer=setInterval(()=>tick(Date.now()),15000)
  return ()=>{end();clearInterval(timer)}
 },[])
 const history=unique(rows.filter(r=>!['Paused','Resumed'].includes(r.state)))
 const paused=rows.find(x=>['Paused','Resumed'].includes(x.state))?.state==='Paused'
 const queue=history.filter(r=>r.state==='Scheduled')
 const runs=history.filter(r=>['Sending','Sent','Partial','Failed'].includes(r.state)).map(r=>{
  const claim=rows.find(x=>x.id===r.id&&x.state==='Sending')
  return {...r,receipts:claim?.receipts,at:claim?.at||r.at}
 })
 const stats=report(runs,events,data.orders)
 const meals=data.menuItems.filter(m=>m.status==='published'&&!m.isDevelopmentSample&&m.availability==='available'&&cycle.data.stock[m.id]!==0&&cycle.ready&&!cycle.closed&&!cycle.upcoming)
 const promos=data.promoCodes.filter(p=>p.active&&(!p.expiresAt||new Date(p.expiresAt+'T23:59:59').getTime()>now))
 const dish=meals.find(m=>m.id===copy.meal),deal=promos.find(p=>p.id===copy.promo)
 const eligible=recipients(copy,subs,{...data,customers:people})
 const customers=subs.filter(s=>s.userRole==='customer')
 const totals=(key:'opened'|'clicked'|'dismissed'|'shown')=>new Set([...stats.values()].flatMap(m=>[...m[key]])).size
 const partial=data.adminHealth.orders.truncated||!!data.adminHealth.orders.error
 function validate(c:Copy){
  if(!c.title.trim()||!c.body.trim())throw Error('Enter a headline and a message.')
  if(c.meal&&!meals.some(x=>x.id===c.meal))throw Error('This meal is unavailable. Choose another meal.')
  if(c.promo&&!promos.some(x=>x.id===c.promo))throw Error('This offer is no longer available.')
  if(c.audience===audiences[6]&&!c.meal)throw Error('Select a meal to target previous buyers.')
  const idx=audiences.indexOf(c.audience)
  const health=[2,3,6].includes(idx)?data.adminHealth.orders:idx===4?data.adminHealth.rewardsAccounts:idx===5?data.adminHealth.subscriptions:null
  if(health&&(health.error||health.truncated))throw Error('Audience history is incomplete. Load all relevant records before sending.')
 }
 async function dispatch(c:Copy,key:string,time:number){
  validate(c)
  if(paused||!ready||data.loadingAdmin)throw Error('Check push status and resume campaigns first.')
  const d=await devices(), p=await profiles(d)
  const targets=recipients(c,d,{...data,customers:p})
  if(!targets.length)throw Error('No eligible devices. Check customer preferences.')
  if(!time&&!window.confirm('Send “'+c.title+'” to '+users(targets)+' customers on '+targets.length+' devices now?'))return 'Send cancelled.'
  return launch(key,c,time,targets)
 }
 const attempted=useRef(new Set<string>())
 useEffect(()=>{
  if(!ready||paused||busy||data.loadingAdmin||!cycle.ready||document.hidden)return
  const next=queue.find(r=>r.due<=now&&now-r.due<900000&&!attempted.current.has(r.id))
  if(next){attempted.current.add(next.id);void run(()=>dispatch(next.copy,next.id,next.due))}
 },[now,ready,paused,busy,rows,cycle.ready,data.loadingAdmin])
 async function submit(){
  validate(copy)
  const time=due?new Date(due).getTime():0
  if(!approved||paused)throw Error('Review and approve this message first.')
  if(due){
   if(!Number.isFinite(time)||time<=Date.now())throw Error('Choose a future date and time.')
   if(!confirm('Approve “'+copy.title+'” for '+copy.audience+' at '+when(time)+'? Recipients are checked again at send time.'))return 'Schedule cancelled.'
   await save('Scheduled',copy,time,id.current)
   go(2);edit(blank);date('');return 'Scheduled. Keep this center open at send time.'
  }
  const result=await dispatch(copy,id.current,0)
  if(result!=='Send cancelled.'){go(3);edit(blank)}
  return result
 }
 const counts=[['Push users',users(customers)],['Devices',customers.length],['Opened',totals('opened')],['Click-throughs',totals('clicked')]] as const
 const rollup=Array.from(stats.values())
 return <div ref={top} className="space-y-5 text-[#1B1718] scroll-mt-28">
 <section className="bg-[#1B1718] rounded-3xl p-5 text-white shadow-sm space-y-4">
 <div className="flex items-center gap-3 flex-wrap"><div className="mr-auto"><p className="text-[#F6B3C7] tracking-[.18em] uppercase text-[10px] font-bold">Simply Kate’s · Customer outreach</p><h2 className="text-2xl font-display font-semibold mt-1">Marketing Center</h2></div>
 <button className={light} disabled={busy} onClick={()=>run(refresh)}><RefreshCw size={14}/>Refresh</button>
 <button className={primary} onClick={()=>go(1)}>Create campaign</button></div>
 <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{counts.map(([label,v],i)=><DigitalReadout key={label} label={label} value={loaded?v:'—'} tone={i%2?'sage':'berry'} onClick={()=>go(4)}/>)}</div>
 <p className="text-xs text-[#F6DDE6]">{loaded?(ready?'Push connected':preview?'Preview mode (live push uses Cloudflare production)':'Push unavailable'):'Checking subscriptions…'} · {paused?'Sending paused':queue.length+' scheduled'} · {users(customers.filter(x=>x.topics.announcements))} customers opted into announcements</p>
 </section>
 <nav aria-label="Marketing sections" className="flex gap-2 flex-wrap">{tabs.map((t,i)=><button key={t} aria-pressed={tab===i} className={tab===i?primary:light} onClick={()=>go(i)}>{t}</button>)}</nav>
 <div role="status" className="text-sm font-semibold text-[#902046] break-words">{busy?'Working…':msg}</div>
 {tab===0&&<div className="grid lg:grid-cols-2 gap-4">
 <section className={panel}><h3 className="font-display font-semibold text-xl">From Kate’s kitchen</h3><p className="text-sm">{meals.length} available meals · {promos.length} active offers</p>
 {Object.keys(types).map(k=><button key={k} className={light+' mr-2 mb-2'} onClick={()=>{edit({...blank,category:k as Copy['category'],route:k==='Gym pop-up'?'events':k==='Catering'?'catering':k==='Meal prep'?'meal-prep':'menu'});date('');describe('');go(1)}}>{k}</button>)}</section>
 <section className={panel}><h3 className="font-display font-semibold text-xl">Latest campaign</h3>{runs[0]?<><Preview copy={runs[0].copy}/><button className={light} onClick={()=>go(4)}>View performance</button></>:<p className="text-sm">Your first campaign preview and results will appear here.</p>}<p className="text-xs">Only customers with matching notification preferences qualify. Test messages go to your own subscribed devices.</p></section></div>}
 {tab===1&&<div className="grid xl:grid-cols-[1.25fr_1fr] gap-4 items-start">
 <fieldset disabled={busy} className={panel+' min-w-0 text-sm font-semibold'}>
 <h3 className="text-xl font-display font-semibold">Create a notification</h3>
 <label className="block">Campaign type<select className={input} value={copy.category} onChange={e=>edit({category:e.target.value as Copy['category']})}>{Object.keys(types).map(k=><option key={k}>{k}</option>)}</select></label>
 <label className="block">Audience<select className={input} value={copy.audience} onChange={e=>edit({audience:e.target.value})}>{audiences.map(k=><option key={k}>{k}</option>)}</select></label>
 <label className="block">Menu item<select className={input} value={copy.meal} onChange={e=>edit({meal:e.target.value,image:''})}><option value="">No specific meal</option>{meals.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
 {dish?.imageUrl&&safeImage(dish.imageUrl).startsWith(location.origin+'/')&&safeImage(dish.imageUrl).length<=350&&<label className="block"><input type="checkbox" checked={!!copy.image} onChange={e=>edit({image:e.target.checked?safeImage(dish.imageUrl!):''})}/> Include meal photo</label>}
 <label className="block">Active deal<select className={input} value={copy.promo} onChange={e=>edit({promo:e.target.value})}><option value="">No discount</option>{promos.map(p=><option key={p.id} value={p.id}>{p.code} · {p.description}</option>)}</select></label>
 <div className="rounded-2xl bg-[#FDF3F5] p-4 space-y-3"><label>Creative direction (optional)<input className={input} maxLength={160} placeholder="Friendly, upbeat, one emoji" value={brief} onChange={e=>describe(e.target.value)}/></label>
 <button className={light} onClick={()=>run(async()=>{
 const draft=await generate({type:copy.category,style:brief,meal:dish?.name,stock:dish?cycle.data.stock[dish.id]:undefined,menu:meals.slice(0,4).map(m=>m.name.slice(0,44)),promotion:deal?{code:deal.code,type:deal.discountType,value:deal.discountValue,minCents:deal.minSubtotalCents,expires:deal.expiresAt}:null})
 edit(draft);return 'AI draft ready. Check the wording, prices and terms before approving.'
 })}><Sparkles size={15}/>{copy.ai?'Regenerate':'Write with Ask Kate'}</button></div>
 <label className="block">Headline · {copy.title.length}/80<input className={input} value={copy.title} maxLength={80} onChange={e=>edit({title:e.target.value})}/></label>
 <label className="block">Message · {copy.body.length}/240<textarea className={input} rows={4} maxLength={240} value={copy.body} onChange={e=>edit({body:e.target.value})}/></label>
 <label className="block">Open when tapped<select className={input} value={copy.route} onChange={e=>edit({route:e.target.value as Copy['route']})}>{routes.map(r=><option key={r}>{r}</option>)}</select></label>
 <div className="flex flex-wrap gap-2">{(['Draft','Template'] as const).map(k=><button key={k} className={light} disabled={!copy.title.trim()} onClick={()=>run(async()=>{await save(k,copy);return k+' saved in Campaign History.'})}>Save {k.toLowerCase()}</button>)}</div>
 </fieldset>
 <section className={panel}><Preview copy={copy}/>
 <p className="text-sm">{users(eligible)} eligible customers · {eligible.length} devices</p>
 <button className={light} disabled={busy||!ready||!copy.title.trim()||!copy.body.trim()} onClick={()=>run(async()=>{
 const r=await sendAdminPushNotification({...copy,tag:'sk-preview',targetUids:[user!.uid],ignoreTopicOptIn:true})
 return r.error||(!r.targeted?'Enable notifications in My Account first.':r.sent+' of '+r.targeted+' test pushes accepted.')
 })}><Smartphone size={15}/>Test my devices</button>
 <label className="block text-sm">Send time · local time, blank for now<input type="datetime-local" className={input} value={due} onChange={e=>{date(e.target.value);review(false)}}/></label>
 <p className="text-xs">Scheduled campaigns require this tab open and visible. A send expires after 15 minutes. Keep private customer details out of notifications.</p>
 <label className="flex gap-2 text-sm"><input type="checkbox" checked={approved} onChange={e=>review(e.target.checked)}/>I reviewed the audience, content and offer.</label>
 <button className={primary} disabled={!approved||busy||paused||!ready||!eligible.length} onClick={()=>run(submit)}><Send size={15}/>{due?'Approve schedule':'Review and send'}</button></section></div>}
 {tab===2&&<section className={panel}><h3 className="flex gap-2 items-center text-xl font-display font-semibold"><CalendarClock/>Scheduled campaigns</h3>
 <p className="text-sm">Keep Marketing Center open and visible on a signed-in admin device. Only one admin can claim each send. A pause blocks future sends and cannot recall notifications already in flight.</p>
 <button className={paused?primary:light} disabled={busy} onClick={()=>run(async()=>{if(paused&&!confirm('Resume? Any campaigns within their 15 minute send window can send now.'))return 'Still paused.';await save(paused?'Resumed':'Paused',blank);return paused?'Sending resumed.':'Sending paused.'})}>{paused?'Resume campaigns':'Pause all campaigns'}</button></section>}
 {tab===4&&<section className={panel}><h3 className="font-display font-semibold text-xl">Audience & engagement</h3>
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">{[
 ['Registered customers',data.customers.length+(data.adminHealth.customers.truncated?'+':'')],
 ['New device opt-ins',events.filter(e=>e.campaign==='subscriptions'&&e.product==='enabled').length],
 ['Device opt-outs',events.filter(e=>e.campaign==='subscriptions'&&e.product==='disabled').length],
 ['Display reports',totals('shown')],['Dismissed',totals('dismissed')],['Accepted',runs.reduce((a,r)=>a+(r.sent||0),0)],
 ['Failed / unknown',runs.reduce((a,r)=>a+(r.failed||0),0)],['Expired removed',runs.reduce((a,r)=>a+(r.expired||0),0)],
 ['Attributed orders',rollup.reduce((a,m)=>a+m.orders,0)],['Paid subtotals',money(rollup.reduce((a,m)=>a+m.cents,0))]
 ].map(([label,v])=><DigitalReadout key={label} dark={false} label={String(label)} value={v}/>)}</div>
 <p className="text-xs leading-relaxed">Push activation counts customer accounts with a saved subscription. Device changes count actions since tracking began. Opens are notification taps. Click-throughs are arrivals inside the app. Display, dismissal and interaction reports count unique accounts and depend on browser support and privacy settings. Missing reports do not prove inactivity. Acceptance is per device and does not guarantee delivery.</p>
 <p className="text-xs">Paid orders use the latest recorded arrival for that customer within 24 hours before ordering. {partial?'Partial order history. Load more orders and refresh.':'Only loaded orders are included.'} Revenue attribution is an estimate.</p></section>}
 {tab>=2&&<div className="space-y-4">
 {(tab===2?queue:tab===3?history:runs).length===0&&<p className={panel}>No campaigns here yet.</p>}
 {(tab===2?queue:tab===3?history:runs).map(r=>{
 const m=stats.get(r.id)
 return <article className={panel} key={r.id}>
 <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[#FCE7EE] text-[#982346] text-xs font-bold px-3 py-1">{r.state==='Scheduled'&&now-r.due>900000?'Missed window':r.state}</span>
 <span className="text-xs">{when(r.due||r.at)} · {r.copy.ai?'AI assisted':'Manual'}</span></div>
 <h3 className="text-xl font-display font-semibold break-words">{r.copy.title}</h3><p className="text-sm break-words">{r.copy.body}</p>
 <p className="text-xs break-words">{r.copy.audience} · /{r.copy.route} · {r.actor}</p>
 {r.issue&&<p role="alert">{r.issue}</p>}
 {m&&<><p className="text-xs">{r.sent??'—'} accepted · {r.failed??'—'} failed / unconfirmed · {r.expired??'—'} expired · {m.orders} orders · {money(m.cents)}</p>
 {(['shown','opened','dismissed','clicked'] as const).map(k=><div key={k} className="flex items-center gap-3 text-xs"><span className="w-24 capitalize">{k==='clicked'?'Click-through':k}</span><div className="h-2 flex-1 rounded-full bg-[#FCE7EE]"><div className="h-full bg-[#C91852] rounded-full" style={{width:Math.min(100,100*m[k].size/Math.max(1,new Set(Object.values(r.receipts||{})).size))+'%'}}/></div><strong>{m[k].size}</strong></div>)}
 <p className="text-xs">Device click-through rate · {percent(m.landing.size,r.sent||0)} of accepted pushes</p></>}
 <div className="flex gap-2 flex-wrap"><button className={light} onClick={()=>{edit(r.copy);date('');describe('');go(1)}}><Duplicate size={14}/>{r.state==='Template'?'Use template':'Copy to editor'}</button>
 {r.state==='Scheduled'&&<button className={light} disabled={busy} onClick={()=>run(async()=>{if(!confirm('Cancel this scheduled campaign?'))return '';await cancel(r);return 'Cancelled.'})}>Cancel schedule</button>}</div></article>
 })}</div>}
 </div>
}
