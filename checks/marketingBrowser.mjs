import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
// This fixture is bundled only in test memory. No Firebase, network or push sender.
export async function fixture(){
 const result=await build({write:false,bundle:true,platform:'browser',jsx:'automatic',stdin:{
  contents:`import React from 'react';import {createRoot} from 'react-dom/client'
    import Center from './src/components/admin/MarketingCenter'
    createRoot(document.getElementById('root')).render(<Center/>)`,resolveDir:process.cwd(),loader:'tsx'},
  plugins:[{name:'isolate',setup(b){
   b.onResolve({filter:/\/(AuthContext|AppDataContext|operations|marketingStore|webPush)$/},()=>({path:'mock',namespace:'mock'}))
   b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`
   export const useAuth=()=>({user:{uid:'test'}}),useCycle=()=>({ready:true,data:{stock:{}}})
   export const useAppData=()=>({customers:[],orders:[],subscriptions:[],rewardsAccounts:[],menuItems:[],promoCodes:[],adminHealth:{orders:{},customers:{}}})
   export const watchLedger=()=>()=>{},devices=async()=>[{userRole:'customer',userId:'x',endpoint:'demo',topics:{announcements:true}}],
    profiles=async()=>[{uid:'x',notifications:{weeklyMenu:true}}],signals=async()=>[],fetchVapidStatus=async()=>({configured:true}),
    generate=async()=>({title:'Fresh lunches',body:'Explore the weekly menu.',ai:true}),
    cancel=()=>{},save=()=>{},launch=()=>{throw Error('Unexpected broadcast')},sendAdminPushNotification=()=>{throw Error('Unexpected send')}
   `}))
  }}]})
 return result.outputFiles[0].text
}
export async function verifyCenter(browser,html,prefix){
 const js=await fixture()
 const css=html.match(/href="([^"]+\.css)"/)[1]
 const style=await readFile('dist/'+css.slice(prefix.length),'utf8')
 for(const width of [375,1366]){
  const page=await browser.newPage({viewport:{width,height:860},serviceWorkers:'block'})
  try{
   page.setDefaultTimeout(5000)
   await page.route('**/*',route=>route.request().url()==='https://kitchen.test/'?route.fulfill({contentType:'text/html',body:'<!doctype html><html></html>'}):route.abort())
   await page.goto('https://kitchen.test/')
   await page.setContent('<style>'+style+'</style><main id="root" style="padding:16px"></main>')
   await page.addScriptTag({content:js})
   await page.getByText(/Push connected/).waitFor()
   const click=name=>page.getByRole('button',{name,exact:true}).click()
   for(const tab of ['Create Campaign','Scheduled','Campaign History','Analytics','Overview']){
    await click(tab)
    if(tab==='Create Campaign'){
     await click('Write with Ask Kate')
     await page.getByText('Fresh lunches',{exact:true}).waitFor()
     assert.equal(await page.getByRole('button',{name:'Review and send'}).isEnabled(),false)
     await page.getByRole('checkbox').check()
     assert.equal(await page.getByRole('button',{name:'Review and send'}).isEnabled(),true)
     await page.getByLabel(/Headline/).fill('Custom title')
     assert.equal(await page.getByRole('checkbox').isChecked(),false)
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab+' overflows at '+width)
   }
   console.log('Marketing tabs, AI preview, approval reset and width checks passed',width)
  }finally{await page.close()}
 }
}
