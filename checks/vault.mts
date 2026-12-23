import assert from 'node:assert/strict'
import {snapshot,verify} from '../maintenance/vault.mts'
import {seal} from '../src/lib/recovery.ts'
let time=''
const fake=async(input:any)=>{
 const u=new URL(input)
 time ||= u.searchParams.get('readTime')!
 assert.equal(time,u.searchParams.get('readTime'))
 const name=u.pathname.slice(4)
 if(name.endsWith('/business')||name.endsWith('/live'))return new Response(null,{status:404})
 if(!name.endsWith('/menuItems'))return Response.json({})
 const page=u.searchParams.get('pageToken')
 return Response.json({documents:[{name:name+'/'+(page||'first'),fields:{at:{timestampValue:'2026-01-01T00:00:00.123456789Z'},tags:{arrayValue:{values:[{booleanValue:false},{integerValue:'2'}]}}}}],nextPageToken:page?'':'second'})
}
const snap=await snapshot('test',fake)
assert.equal(snap.records.length,2)
assert.equal((snap.records[0][1].at as any).nanoseconds,123456789)
const pass='synthetic test passphrase only'
const blob=await seal(snap,pass)
await verify(snap,pass,blob)
await assert.rejects(verify(snap,pass+'!',blob))
await assert.rejects(snapshot('test',async()=>new Response(null,{status:403})))
await assert.rejects(snapshot('test',async()=>Response.json({})))
console.log('Cloud backup pagination, read consistency, encryption, recovery and failure checks passed')
