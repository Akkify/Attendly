import assert from 'node:assert/strict'
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {api} from './worker.mjs'
export function createLocalDB(){
 const db=new DatabaseSync(':memory:');
 for(const migration of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+migration,'utf8'))
 return {prepare(sql){
  const stmt=db.prepare(sql)
  return {bind(...args){return {first:()=>stmt.get(...args),run:()=>stmt.run(...args)}}}
 },batch(list){return list.map(stmt=>stmt.run())}}
}
if(process.argv[1].endsWith('test-api.mjs')){
const env={ATTENDLY_OWNER_EMAIL:'owner@example.invalid',DB:createLocalDB()}
const origin='https://attendly.example'
async function call(name,endpoint='start',body=null,expect=200,from=origin){
 const headers=name?{'oai-authenticated-user-id':name,'oai-authenticated-user-email':name+'@example.invalid'}:{}
 const opts={headers};if(body){Object.assign(headers,{'Content-Type':'application/json',origin:from,'X-Attendly':'1'});Object.assign(opts,{method:'POST',body:JSON.stringify(body)})}
 const result=await api(new Request(origin+'/api/'+endpoint,opts),env)
 const r=await result.json()
 assert.equal(result.status,expect,name+' '+endpoint+' '+(r.error||''))
 return r
}
const read=fs.readFileSync('core.js','utf8')
const {firstState,personal,markDates,overall}=new Function(read+';return {firstState,personal,markDates,overall}')()
const empty=await call('')
assert.equal(empty.user,null)
const owner=(await call('owner')).user
assert.equal(owner.owner,true)
const first=(await call('student1')).user
const second=(await call('student2')).user
assert.equal(first.owner,false);assert.notEqual(first.key,second.key)
const fresh=firstState()
markDates(fresh,{'2026-12-21':'yes','2026-12-22':'no'},'2026-12-29')
const payload={account:first.key,revision:0,data:{active:'E10',profiles:{E10:personal(fresh)}}}
await call('','profile',payload,401)
await call('student2','profile',payload,403)
await call('student1','profile',payload,403,'https://untrusted.invalid')
assert.equal((await call('student1','profile',payload)).revision,1)
assert.equal((await call('student1')).record.data.profiles.E10.logs['2026-12-21'].a,5)
assert.equal((await call('student2')).record.data,null)
assert.equal((await call('owner')).record.data,null)
await call('student1','profile',payload,409)
assert.equal((await call('student1','profile',{...payload,revision:1})).revision,2)
const calendar={account:owner.key,revision:0,data:{extra:{'2026-12-22':'Winter holiday'},overrides:{},stateHols:false}}
await call('','calendar',calendar,401)
await call('student1','calendar',calendar,403)
await call('student1','calendar',{...calendar,account:first.key},403)
await call('owner','calendar',calendar)
await call('owner','calendar',calendar,409)
await call('owner','calendar',{...calendar,revision:1,data:{...calendar.data,extra:{invalid:'X'}}},400)
for(const name of ['','student1','student2','owner'])assert.deepEqual((await call(name)).calendar.data,calendar.data)
const again=await call('student1')
assert.deepEqual(overall({...again.record.data.profiles.E10,...again.calendar.data}),{a:5,t:5})
const changes={...calendar,revision:1,data:{...calendar.data,cancellations:{'2026-12-21':{'E10:0':'FFE','F10:0':'FFE'}}}}
await call('student1','calendar',{...changes,account:first.key},403)
await call('','calendar',changes,401)
for(const slots of [{'X9:1':'DM'},{'H11:6':'ADSA'},{'E10:0':'<a>'},{'G11:1':false}]){
 await call('owner','calendar',{...changes,data:{...changes.data,cancellations:{'2026-12-21':slots}}},400)
}
await call('owner','calendar',changes)
assert.deepEqual((await call('','calendar')).data,changes.data)
for(const name of ['student1','student2','owner',''])assert.deepEqual((await call(name)).calendar.data,changes.data)
const altered=await call('student1')
assert.deepEqual(overall({...altered.record.data.profiles.E10,...altered.calendar.data}),{a:4,t:4})
assert.deepEqual(altered.record,again.record)
await call('owner','calendar',changes,409)
await call('owner','calendar',{...calendar,revision:2})
assert.deepEqual((await call('','calendar')).data.cancellations,changes.data.cancellations)
await call('owner','calendar',{...changes,revision:3,data:{...changes.data,cancellations:{}}})
const restored=await call('student1')
assert.deepEqual(overall({...restored.record.data.profiles.E10,...restored.calendar.data}),{a:5,t:5})
const profiles={}
for(const b of new Function(read+';return BATCHES')()){
 const student={...firstState(),batch:b}
 for(const day of ['21','22','23','24','25']){
  markDates(student,{['2026-12-'+day]:'yes'},'2026-12-25')
 }
 profiles[b]=personal(student)
}
const studentInput={account:second.key,revision:0,data:{active:'H11',profiles}}
await call('student2','profile',studentInput)
assert.deepEqual((await call('student2')).record.data,studentInput.data)
studentInput.data.profiles.H11.cancellations={}
await call('student2','profile',{...studentInput,revision:1},400)
const id={account:owner.key,revision:0,data:'123456789-exampleclient.apps.googleusercontent.com'}
await call('student2','google/config',{...id,account:second.key},403)
await call('owner','google/config',{...id,data:'secret'},400)
await call('owner','google/config',id)
assert.equal((await call('')).client,id.data)
await call('','google/login',{credential:'not-real'},400)
console.log('Passed owner-only changes, shared calendar, anonymous reads, independent accounts, cross-device reads and stale-write checks.')
}
