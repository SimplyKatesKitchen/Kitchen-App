const pref=(uid:string)=>'sk-device-order-alerts:'+uid
export function enabled(uid:string){
 try{return 'Notification' in window && Notification.permission==='granted' && localStorage.getItem(pref(uid))==='on'}catch{return false}
}
export async function toggleAlerts(uid:string){
 if(enabled(uid)){localStorage.removeItem(pref(uid));return false}
 if(!('Notification' in window)||!('serviceWorker' in navigator)||!(await navigator.serviceWorker.getRegistration())?.active)
   throw Error('Open the installed app or refresh after installation.')
 if(await Notification.requestPermission()!=='granted')throw Error('Notifications are blocked in device settings.')
 localStorage.setItem(pref(uid),'on')
 return true
}
export async function notify(uid:string){
 if(!enabled(uid))return
 try{
   const registration=await navigator.serviceWorker.getRegistration()
   if(registration&&enabled(uid))await registration.showNotification("Simply Kate’s",{
     body:"An order update is available. Open your account for details.",
     tag:"kitchen-order-update"
   })
 }catch{/* The in-app notification remains available. */}
}
