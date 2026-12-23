import {verifyCenter} from './marketingBrowser.mjs'
import {createServer} from 'node:http'
import {chromium} from "playwright-core"
import {readFile} from "node:fs/promises"
import {extname,join,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve('dist')
const html=await readFile('dist/index.html','utf8')
const prefix=html.includes('src="/Kitchen-App/assets/')?'/Kitchen-App/':'/'
const app=createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://localhost').pathname
 if(!path.startsWith(prefix))throw Error()
 const file=resolve(root,path.slice(prefix.length)||'index.html')
 if(!file.startsWith(root+sep))throw Error()
 const data=await readFile(file)
 res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css'})[extname(file)]||'application/octet-stream')
 res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'")
 res.end(data)
 }catch{res.writeHead(404);res.end()}
})
await new Promise(r=>app.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 await verifyCenter(browser,html,prefix)
 const origin='http://127.0.0.1:'+app.address().port
 for(const [route,width,pattern] of [['menu',390,/Freshly prepared weekly selections/i],['account',1366,/Continue with Google/i]]){
   const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'})
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
   const page=await ctx.newPage()
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message.slice(0,150)))
   try{
     await page.goto(origin+prefix+'#/'+route)
     await page.getByRole('button',{name:/Enter Simply Kate/}).click({timeout:12000})
     await page.getByText(pattern).first().waitFor({state:'visible',timeout:20000})
     assert.equal(errors.length,0)
     console.log(route,width,'rendered with external requests blocked')
   }catch(e){
     console.error(errors, (await page.locator('body').innerText()).slice(0,250))
     throw e
   }finally{await ctx.close()}
 }
}finally{await browser.close();app.close()}
