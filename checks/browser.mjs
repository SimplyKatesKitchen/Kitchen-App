import {createServer} from 'node:http'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {tmpdir} from 'node:os'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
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
 if(file===join(root,'index.html'))res.end(html.replace('<head>','<head><script>sessionStorage.setItem("sk_splash_entered_v1","true")</script>'))
 else res.end(data)
 }catch{res.writeHead(404);res.end()}
})
await new Promise(r=>app.listen(0,'127.0.0.1',r))
try{
 for(const [route,width,pattern] of [['menu',390,/Freshly prepared weekly selections/i],['account',1366,/Continue with Google/i]]){
 const dir=await mkdtemp(join(tmpdir(),'kitchen-ui-'))
 try{
 const {stdout}=await promisify(execFile)(process.env.CHROME||'google-chrome',[
 '--headless','--disable-background-networking','--disable-gpu','--no-first-run','--user-data-dir='+dir,'--window-size='+width+',844',
 '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--virtual-time-budget=7000','--dump-dom',
 'http://127.0.0.1:'+app.address().port+prefix+'#/'+route
 ],{timeout:30000,maxBuffer:4000000})
 assert(pattern.test(stdout.replace(/<[^>]*>/g,' ')),route+' did not render')
 console.log(route,width,'rendered offline with external connections blocked')
 }finally{await rm(dir,{recursive:true,force:true,maxRetries:3})}
 }
}finally{app.close()}
