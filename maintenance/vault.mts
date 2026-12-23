import {Timestamp} from 'firebase/firestore'
import {collections, singles, seal, openBackup, type Snapshot} from '../src/lib/recovery.ts'
import {writeFile,readFile,mkdir} from 'node:fs/promises'
import {isDeepStrictEqual} from 'node:util'
import {pathToFileURL} from 'node:url'

const project='gen-lang-client-0844833732'
const database='ai-studio-ccd7795b-abd8-44a4-9062-6e3981be9d77'
const prefix='projects/'+project+'/databases/'+database+'/documents/'
const endpoint='https://firestore.googleapis.com/v1/'+prefix
type Fields=Record<string,any>
const decodeFields=(fields:Fields={})=>Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,decode(value)]))
function decode(v:Fields):unknown{
  if('timestampValue' in v){
    const iso=v.timestampValue
    const match=/^(.*?)(?:\.(\d{1,9}))?Z$/.exec(iso)
    if(!match)throw Error('Timestamp')
    return new Timestamp(Date.parse(match[1]+'Z')/1000,Number((match[2]||'').padEnd(9,'0')))
  }
  if('mapValue' in v)return decodeFields(v.mapValue.fields)
  if('arrayValue' in v)return (v.arrayValue.values||[]).map(decode)
  if('nullValue' in v)return null
  if('integerValue' in v && Number.isSafeInteger(Number(v.integerValue)))return Number(v.integerValue)
  if(Number.isFinite(v.doubleValue))return v.doubleValue
  if('booleanValue' in v)return v.booleanValue
  if('stringValue' in v)return v.stringValue
  throw Error('Unsupported data type')
}
export async function snapshot(token:string, request:typeof fetch=fetch, budget=5000){
  if(!token || !Number.isSafeInteger(budget)||budget<25||budget>10000)throw Error('Configuration')
  const created=new Date(Date.now()-10000).toISOString()
  const records:Snapshot['records']=[]
  let reads=0,bytes=0
  const menus=new Set<string>()
  for(const path of [...singles,...collections]){
    const single=singles.includes(path)
    let pageToken=''
    do{
      if(reads>=budget)throw Error('Read budget')
      const url=new URL(endpoint+path)
      url.searchParams.set('readTime',created)
      if(!single)url.searchParams.set('pageSize',String(Math.min(100,budget-reads)))
      if(pageToken)url.searchParams.set('pageToken',pageToken)
      const res=await request(url,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{Authorization:'Bearer '+token}})
      if(single&&res.status===404){reads++;break}
      if(!res.ok)throw Error('Snapshot read')
      const data=await res.json()
      const documents=single?[data]:data.documents||[]
      reads+=Math.max(1,documents.length)
      for(const doc of documents){
        if(!doc.name.startsWith(prefix))throw Error('Database mismatch')
        const key=doc.name.slice(prefix.length)
        if(single?key!==path:!key.startsWith(path+'/'))throw Error('Path mismatch')
        bytes+=Buffer.byteLength(JSON.stringify(doc))
        if(bytes>24*1024*1024)throw Error('Storage budget')
        if(path==='menuItems')menus.add(key)
        records.push([key,decodeFields(doc.fields)])
      }
      pageToken=data.nextPageToken||''
    }while(pageToken)
  }
  if(!menus.size)throw Error('Expected Kitchen menu absent')
  return {project,database,created,records}
}
export async function verify(snap:Snapshot,key:string,data:Blob){
  const restored=await openBackup(data,key,project,database)
  if(!isDeepStrictEqual(restored,snap))throw Error('Round trip mismatch')
}
async function main(){
  const key=process.env.VAULT_PASSWORD||''
  if(process.env.GITHUB_REPOSITORY!=='SimplyKatesKitchen/Kitchen-Vault'||process.env.GITHUB_REF!=='refs/heads/main'||key.length<24)throw Error('Private vault required')
  const snap=await snapshot(process.env.FIRESTORE_TOKEN||'',fetch,Number(process.env.READ_CAP||5000))
  const blob=await seal(snap,key)
  const file='sealed/kitchen-'+snap.created.replace(/:/g,'-')+'.skbk'
  await mkdir('sealed',{recursive:true,mode:0o700})
  await writeFile(file,new Uint8Array(await blob.arrayBuffer()),{flag:'wx',mode:0o600})
  await verify(snap,key,new Blob([new Uint8Array(await readFile(file))]))
  console.log('Verified encrypted Kitchen backup')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  main().catch(()=>{console.error('Vault run failed. Check identity, Firestore access, key and size limits. Keep previous copies.');process.exitCode=1})
}
