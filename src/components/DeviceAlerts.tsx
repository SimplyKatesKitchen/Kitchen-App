import React,{useState} from 'react'
import {enabled,toggleAlerts} from '../lib/deviceAlerts'
export function DeviceAlerts({uid}:{uid:string}){
 const [on,set]=useState(()=>enabled(uid))
 const [message,say]=useState('')
 return <section className="rounded-2xl bg-white border p-4 text-sm">
 <button type="button" className="underline font-semibold" aria-pressed={on} onClick={async()=>{
 try{set(await toggleAlerts(uid));say('Preferences saved on this device.')}
 catch(e){say(e instanceof Error?e.message:'Check notification settings.')}
 }}>{on?'Turn off':'Turn on'} device order alerts</button>
 <p>While the app is running, show a private alert when an order changes. Closing the app can stop alerts. Add pickups to your calendar for a separate reminder.</p>
 <p role="status">{message}</p></section>
}
