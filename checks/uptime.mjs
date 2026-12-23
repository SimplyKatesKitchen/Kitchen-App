import {readFileSync} from 'node:fs'
const config=JSON.parse(readFileSync('firebase-applet-config.json','utf8'))
const site='https://simplykateskitchen.github.io/Kitchen-App/'
const origin=new URL(site).origin
const checks={
 Storefront:async()=>{
 const html=await (await get(site)).text()
 const entry=html.match(/src="(\/Kitchen-App\/assets\/index-[^"]+\.js)"/)
 if(!entry||!html.includes('Simply Kate'))throw Error('Unexpected site markup')
 const js=await get(origin+entry[1])
 if(!js.headers.get('content-type')?.includes('javascript'))throw Error('Missing application bundle')
 await js.body?.cancel()
 const manifest=await (await get(site+'manifest.webmanifest')).json()
 if(manifest.start_url!=='/Kitchen-App/')throw Error('Invalid app launch path')
 },
 Worker:async()=>{
 const result=await (await get('https://simply-kates-ask-kate.mynewline2025s.workers.dev/api/health',{Origin:origin})).json()
 if(!result.configured||!result.adminAi)throw Error('Assistant configuration incomplete')
 },
 Firestore:async()=>{
 const response=await get('https://firestore.googleapis.com/v1/projects/'+config.projectId+'/databases/'+config.firestoreDatabaseId+'/documents/siteConfig/business?mask.fieldPaths=orderingEnabled')
 await response.body?.cancel()
 }
}
async function get(url,headers={}){
 const response=await fetch(url,{headers,signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error('HTTP '+response.status)
 return response
}
await Promise.all(Object.entries(checks).map(async([name,check])=>{
 for(let n=1;n<=3;n++){
 try{await check();console.log(name+' OK');return}
 catch(error){if(n===3){process.exitCode=1;console.error(name+' failed: '+error.message);return}
 await new Promise(resolve=>setTimeout(resolve,n*5000))}
 }
}))
