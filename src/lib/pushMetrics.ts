import { disabled } from './traffic'
import { doc,serverTimestamp,setDoc } from 'firebase/firestore'
import { db } from './firebase'
export async function syncPrivacy(){
 try{
  const cache=await caches.open('sk-notification-privacy')
  await cache.put('/sk-measure',new Response(disabled()?'off':'on'))
 }catch{}
}
export function measure(product:'enabled'|'disabled'|'clicked',visit:string=crypto.randomUUID(),campaign='subscriptions'){
 if(disabled())return
 void setDoc(doc(db,'traffic','push_'+visit+'_'+product),{
  visit,product,campaign,kind:'engagement',page:'notifications',source:'push',medium:'webpush',mode:'push',device:'',country:'',region:'',city:'',browser:'',platform:'',returning:false,seconds:0,at:serverTimestamp()
 }).catch(()=>{})
}
export function arrival(route:string){
 const url=new URL(location.href),raw=url.searchParams.get('sk_push')
 if(!raw)return
 url.searchParams.delete('sk_push')
 history.replaceState(history.state,'',url)
 const [campaign,visit,dest]=raw.split('.')
 if(dest===route&&[campaign,visit].every(x=>/^[a-f0-9-]{36}$/.test(x)))measure('clicked',visit,campaign)
}
