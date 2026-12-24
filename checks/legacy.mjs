import {host,legacy,primary} from './hosts.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const target = host(process.env.KITCHEN_URL || primary)
if (target === legacy) throw Error('Legacy forwarder cannot target itself')
const old = new URL(legacy).pathname
const tags=readFileSync('dist/index.html','utf8').match(/<meta name="(?:google-site-verification|msvalidate\.01)" content="[\w-]+">/g)||[]
const script=`const path=location.pathname.slice('${old}'.length)
const suffix=/^discover\\/[a-z0-9-]+(?:\\/[a-z0-9-]+)*\\/?$/.test(path)?path:''
location.replace('${target}'+suffix+location.search+location.hash)`
for(const [path,expected] of [['',''],['discover/menu/','discover/menu/'],['//example.com','']]){
 let actual
 Function('location',script)({pathname:old+path,search:'?ref=a',hash:'#/menu',replace:url=>actual=url})
 assert.equal(actual,target+expected+'?ref=a#/menu')
}
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8">${tags.join('')}<title>Simply Kate’s has moved</title><link rel="canonical" href="${target}"><script>${script}</script><noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript></head><body><a href="${target}">Open Simply Kate’s Kitchen</a></body></html>`
mkdirSync('legacy-site',{recursive:true})
for(const file of ['index.html','404.html'])writeFileSync('legacy-site/'+file,html)
writeFileSync('legacy-site/sw.js',`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()))`)
