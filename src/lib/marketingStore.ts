import {collection,documentId,doc,getDocsFromServer,limit,onSnapshot,query,runTransaction,setDoc,where} from 'firebase/firestore'
import {auth,db} from './firebase'
import {entry} from './operations'
import {owners, type Campaign,type Copy,type Signal} from './marketing'
import type {PushSubscriptionRecord,UserProfile} from '../types'
import {sendAdminPushNotification} from './webPush'

function owner(){
 const u=auth.currentUser
 if(!u?.emailVerified||!owners.includes(u.email?.toLowerCase()||''))throw Error('Verified Kitchen administrator required.')
 return u
}
const ref=(id:string)=>doc(db,'activity','push_'+id)
function row(id:string,state:Campaign['state'],copy:Copy,due=0){
 owner()
 return {...entry('push '+state,'marketing/'+id),channel:'marketing',id,state,copy,due}
}
export function watchLedger(update:(rows:Campaign[])=>void,error:()=>void){
 owner()
 return onSnapshot(query(collection(db,'activity'),where('channel','==','marketing')),s=>{
  update(s.docs.map(x=>({...x.data(),at:x.data({serverTimestamps:'estimate'}).at?.toMillis()||0} as Campaign)).sort((a,b)=>b.at-a.at))
 },error)
}
export async function devices(){
 owner()
 const s=await getDocsFromServer(query(collection(db,'pushSubscriptions'),limit(251)))
 if(s.size>250)throw Error('More than 250 subscriptions. Sending blocked until the recipient list is paginated.')
 return s.docs.map(x=>({...x.data(),id:x.id} as PushSubscriptionRecord))
}
export async function profiles(rows:PushSubscriptionRecord[]){
 const ids=[...new Set(rows.map(x=>x.userId))]
 const customers:UserProfile[]=[]
 for(let i=0;i<ids.length;i+=30){
  const s=await getDocsFromServer(query(collection(db,'users'),where(documentId(),'in',ids.slice(i,i+30))))
  customers.push(...s.docs.map(x=>({...x.data(),uid:x.id} as UserProfile)))
 }
 return customers
}
export async function signals(){
 owner()
 const s=await getDocsFromServer(query(collection(db,'traffic'),where('medium','==','webpush'),limit(5001)))
 if(s.size>5000)throw Error('Event report exceeds 5,000 rows. Narrow reporting before using these totals.')
 return s.docs.map(x=>({...x.data(),at:x.data().at?.toMillis()||0} as Signal))
}
export async function save(state:'Draft'|'Template'|'Scheduled'|'Paused'|'Resumed',copy:Copy,due=0,id=crypto.randomUUID()){
 await setDoc(ref(id),row(id,state,copy,due))
}
export async function cancel(c:Campaign){
 await setDoc(ref(c.id+'_lock'),row(c.id,'Cancelled',c.copy,c.due))
}
export async function launch(id:string,c:Copy,due:number,targets:PushSubscriptionRecord[]){
 const tickets=new Map(targets.map(t=>[t.id,crypto.randomUUID()]))
 const receipts=Object.fromEntries(targets.map(t=>[tickets.get(t.id)!,t.userId]))
 // Both cancel and dispatch compete for one immutable Firestore document.
 await runTransaction(db,async tx=>{
  const lock=ref(id+'_lock')
  if((await tx.get(lock)).exists())throw Error('Already claimed or cancelled.')
  if(due){
   const scheduled=(await tx.get(ref(id))).data()
   if(scheduled?.state!=='Scheduled'||scheduled.due!==due||due>Date.now()||Date.now()-due>900000)throw Error('Outside scheduled window.')
  }
  tx.set(lock,{...row(id,'Sending',c,due),receipts})
 })
 const result=await sendAdminPushNotification({title:c.title,body:c.body,route:c.route,tag:'sk-'+id,
  targetRole:'customer',topic:'announcements',marketing:{campaign:id,tickets,image:c.image}})
 const failed=Math.max(result.failed,targets.length-result.sent)
 await setDoc(ref(id+'_summary'),{...row(id,result.sent?(failed?'Partial':'Sent'):'Failed',c,due),
  sent:result.sent,failed,expired:result.pruned,issue:result.error?'Review delivery status before retrying.':''})
 return result.sent+' accepted · '+failed+' failed or unconfirmed'
}
export async function generate(facts:object){
 const token=await owner().getIdToken()
 const res=await fetch('/api/admin-ai',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
 body:JSON.stringify({activeTab:'marketing-copy',message:JSON.stringify(facts).slice(0,990)})})
 if(!res.ok)throw Error('Ask Kate is unavailable. Try again later or write your own message.')
 const reply=(await res.json()).reply||''
 const parts=reply.match(/\{[\s\S]*\}/)
 const draft=parts&&JSON.parse(parts[0])
 if(!draft||typeof draft.title!=='string'||typeof draft.body!=='string')throw Error('Try generating another draft.')
 return {title:draft.title.slice(0,80),body:draft.body.slice(0,240),ai:true}
}
