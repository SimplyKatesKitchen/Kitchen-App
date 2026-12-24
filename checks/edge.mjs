import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,statSync,readdirSync} from 'node:fs'
import {host,legacy,primary} from './hosts.mjs'
const base=host(process.env.KITCHEN_URL||primary)
if(base===legacy) throw Error("Use root hosting for Cloudflare")
Object.assign(process.env,{KITCHEN_URL:base,VITE_KITCHEN_URL:base,VITE_BASE_PATH:'/',VITE_ASK_KATE_ENDPOINT:base+'api/ask-kate'})
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'})
run('node_modules/vite/bin/vite.js','build')
for(const file of readdirSync('dist',{recursive:true})){
 const path='dist/'+file
 if(statSync(path).size>25*1024*1024)throw Error('Oversized asset: '+file)
 if(/\.(?:skbk|pem|env|rules|map)$/i.test(file))throw Error('Private file in web output')
}
const html=readFileSync('dist/index.html','utf8').replaceAll(legacy,base).replaceAll(primary,base)
writeFileSync('dist/index.html',html)
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
writeFileSync(
  'dist/_headers',
  [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Frame-Options: SAMEORIGIN',
    '/',
    '  Cache-Control: no-cache',
    '/index.html',
    '  Cache-Control: no-cache',
    '/404.html',
    '  Cache-Control: no-cache',
    '/manifest.webmanifest',
    '  Cache-Control: no-cache',
    '/sw.js',
    '  Cache-Control: no-cache',
    '/registerSW.js',
    '  Cache-Control: no-cache',
    '/version.json',
    '  Cache-Control: no-store, no-cache, must-revalidate',
    '/*.xml',
    '  Cache-Control: no-cache',
    '/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  ].join('\n')
)
if(!process.argv.includes('--offline-test'))run('checks/discovery.mjs')
writeFileSync('dist/404.html',readFileSync('dist/index.html','utf8'))
// Only switch public browser tab navigation after the .com production build is enabled.
// Never cross-origin redirect an installed standalone PWA — doing so forces iOS, Android,
// Windows, and macOS to drop out of standalone mode and display an out-of-scope URL bar.
if(base==='https://simplykateskitchen.com/'){
  const redirect = '<script>(function(){var s=window.navigator.standalone===true||(window.matchMedia&&(window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: fullscreen)").matches||window.matchMedia("(display-mode: minimal-ui)").matches||window.matchMedia("(display-mode: window-controls-overlay)").matches));if(!s&&["simply-kates-kitchen.pages.dev","www.simplykateskitchen.com"].includes(location.hostname))location.replace("https://simplykateskitchen.com"+location.pathname+location.search+location.hash)})()</script>'
  for(const path of readdirSync('dist',{recursive:true})){
    if(path==='index.html'||path==='404.html'||(path.startsWith('discover/')&&path.endsWith('.html'))){
      const file='dist/'+path
      writeFileSync(file,readFileSync(file,'utf8').replace('<head>','<head>'+redirect))
    }
  }
}
