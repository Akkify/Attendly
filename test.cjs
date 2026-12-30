const assert = require('node:assert/strict')
const fs = require('node:fs')
const src = fs.readFileSync('core.js','utf8')
const {breakdown,scheduledParts,partIndex,personal,pendingDates,markDates}=new Function(src+';return {breakdown,scheduledParts,partIndex,personal,pendingDates,markDates}')()
const {firstState,schedule,count,future,required,project,goal,logFromMarks,overall,dayData,scheduleTotal,holiday}=new Function(src+';return {firstState,schedule,count,future,required,project,goal,logFromMarks,overall,dayData,scheduleTotal,holiday}')()
let state=firstState()
const {readProfile,writeProfile}=new Function(src+';return {readProfile,writeProfile}')()
const memory=new Map()
const storage={getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)}
const old={...firstState(),base:{a:14,t:20,through:'2026-12-24'},logs:{'2026-12-28':{a:3,t:5,batch:'E10'}}}
memory.set('test',JSON.stringify(old))
assert.deepEqual(readProfile(storage,'test'),old)
for (const batch of ['F10','G10','H10']){
 const profile=readProfile(storage,'test',batch)
 assert.equal(profile.base.t,0)
 assert.deepEqual(profile.logs,{})
 profile.logs['2026-12-28']={a:batch.charCodeAt(0)-68,t:5,batch}
 writeProfile(storage,'test',profile)
 assert.deepEqual(readProfile(storage,'test'),profile)
 assert.deepEqual(readProfile(storage,'test','E10'),old)
}
writeProfile(storage,'test',readProfile(storage,'test','E10'))
assert.deepEqual(readProfile(storage,'test'),old)
assert.equal(storage.getItem('test'),JSON.stringify(old))
assert.deepEqual(['E10','F10','G10','H10'].map(b=>overall(readProfile(storage,'test',b)).a),[17,2,3,4])
for(const [batch,expected] of Object.entries({E10:'ADSAL DISL ADSAL PBL DISL CDC',F10:'DISL ADSAL CDC DISL PBL ADSA',G10:'ADSAL DISL ADSAL CDC PBL DISL',H10:'DISL PBL DISL ADSAL CDC ADSAL'})){
 const list=[1,2,3,4,5].flatMap(w=>schedule({...state,batch},w))
 assert.equal(list.filter(c=>c.kind==='Practical').map(c=>c.name).join(' '),expected)
 assert.equal(count(list),22)
 assert.equal(schedule({...state,batch},['E10','G10'].includes(batch)?2:5).find(c=>c.name==='DM TUT').start,'15:00')
}
assert.deepEqual(overall(state),{a:0,t:0})
assert.deepEqual(breakdown(state).byType,{Theory:{a:0,t:0},Practical:{a:0,t:0},Tutorial:{a:0,t:0}})
const fresh={...firstState(),extra:{'2026-12-25':'College holiday'}}
assert.deepEqual(pendingDates(fresh,'2026-12-29').map(info=>info.date),['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-28','2026-12-29'])
markDates(fresh,{'2026-12-21':'yes','2026-12-23':'no','2026-12-25':'no','2026-12-26':'yes','2026-12-30':'yes'},'2026-12-29')
assert.deepEqual(overall(fresh),{a:5,t:9})
assert.equal(Object.keys(fresh.logs).length,2)
fresh.extra['2026-12-23']='A holiday'
assert.deepEqual(overall(fresh),{a:5,t:5})
assert.equal(breakdown(fresh).byType.Practical.t,1)
assert.equal(Object.keys(fresh.logs).length,2)
assert.ok(!('extra' in personal(fresh)))
assert.ok(!pendingDates(fresh,'2027-01-27').some(a=>a.date==='2027-01-26'))
assert.equal(pendingDates(fresh,'2027-12-15').at(-1).date,'2027-03-15')
for (const batch of ['E10','F10','G10','H10']){
 for (const w of [1,2,3,4,5]) {
   for(const row of schedule({...state,batch},w))assert.ok(partIndex(row)>=0)
 }
}
const planned=scheduledParts(state,'2026-12-29')
assert.equal(planned.reduce((a,t)=>a+t,0),32)
const autoState={...state,demo:false,base:{a:32,t:32,parts:planned.map(t=>[t,t])}}
assert.deepEqual(breakdown(autoState).byType,{Theory:{a:20,t:20},Practical:{a:8,t:8},Tutorial:{a:4,t:4}})
const week=s=>[1,2,3,4,5,6,0].map(w=>count(schedule(s,w)))
assert.deepEqual(week(state),[5,5,4,5,3,0,0])
assert.deepEqual(week({...state,batch:'H10'}),[5,4,4,5,4,0,0])
assert.deepEqual(week({...state,lab:2}),[6,6,6,6,4,0,0])
assert.equal(schedule(state,3).map(o=>o.name).join(' '),'ADSAL DIS DM PBL')
assert.equal(schedule(state,5)[2].name,'CDC')
assert.deepEqual(scheduleTotal(state,state.end),{days:60,total:264})
assert.deepEqual(scheduleTotal(state,'2026-12-29'),{days:7,total:32})
assert.deepEqual(scheduleTotal({...state,stateHols:true},state.end),{days:57,total:254})
assert.equal(dayData(state,'2026-12-18').n,0)
assert.equal(dayData(state,'2027-03-15').n,5)
assert.equal(dayData(state,'2027-03-16').n,0)
assert.equal(dayData(state,'2027-01-26').n,0)
assert.equal(holiday(state,'2027-01-26'),'Republic Day')
assert.equal(dayData({...state,overrides:{'2027-01-26':false}},'2027-01-26').n,5)
assert.equal(dayData({...state,exceptions:{'2027-01-02':2}},'2027-01-02').n,5)
assert.equal(future(state,'2027-01-25')[0].date,'2027-01-27')
assert.equal(future(state,'2027-03-15').length,0)
const days=future(state,'2026-12-29')
assert.equal(days.length,53)
assert.equal(days.at(-1).date,'2027-03-15')
state.base={a:19,t:29}
assert.deepEqual(goal(state,days),{need:11,days:3,date:'2027-01-01',all:12})
assert.equal(goal({...state,extra:{'2027-01-01':'Day off'}},future({...state,extra:{'2027-01-01':'Day off'}},'2026-12-29')).date,'2027-01-04')
assert.equal(project(state,days).end.p.toFixed(1),'83.3')
assert.equal(project(state,days,{'2026-12-30':0,'2026-12-31':2}).end.p.toFixed(1),'71.7')
assert.equal(goal(state,days,{a:80,t:100}).spare,6)
assert.equal(goal(state,days,{a:75,t:100}).days,0)
assert.equal(goal(state,days,{a:0,t:100}).days,null)
assert.equal(goal(state,days,{a:0,t:0}).need,1)
state.demo=false
state.base={a:14,t:20,through:'2026-12-24'}
state.logs['2026-12-29']=logFromMarks(schedule(state,2),['yes','no','','yes','yes'],'E10')
assert.equal(overall(state).a,17)
assert.equal(overall(state).t,24)
assert.deepEqual(breakdown(state).unassigned,{a:14,t:20})
assert.deepEqual(breakdown(state).byType,{Theory:{a:2,t:3},Practical:{a:0,t:0},Tutorial:{a:1,t:1}})
assert.deepEqual(breakdown(state).subjects.DM.total,{a:1,t:1})
state.logs['2026-12-29']={a:2,t:5}
assert.equal(overall(state).a,16)
assert.equal(overall(state).t,25)
assert.deepEqual(breakdown(state).unassigned,{a:16,t:25})
const cancelledOnly=logFromMarks(schedule(state,2),['','','cancelled','',''],'E10')
assert.deepEqual([cancelledOnly.a,cancelledOnly.t,cancelledOnly.cancelled],[0,0,1])
const mixed=logFromMarks(schedule(state,2),['yes','no','cancelled','yes','yes'],'E10')
const check={...firstState(),demo:false,logs:{'2026-12-29':mixed}}
assert.deepEqual(overall(check),{a:3,t:4})
assert.deepEqual(breakdown(check).byType.Practical,{a:0,t:0})
assert.deepEqual(scheduleTotal(check,'2026-12-29'),{days:7,total:31})
for(const target of [1,55,75,80,90,99])for(let t=1;t<=275;t++)for(let a=0;a<=t;a++){
  const n=required({a,t},target)
  assert.ok(100*(a+n)>=target*(t+n))
  if(n)assert.ok(100*(a+n-1)<target*(t+n-1))
}
const {BATCHES,matchingBatches,effectiveEntry}=new Function(src+';return {BATCHES,matchingBatches,effectiveEntry}')()
assert.equal(BATCHES.length,12)
const labOrder={
 E9:'CDC ADSAL DISL ADSAL DISL PBL',F9:'ADSAL DISL CDC ADSAL DISL PBL',
 G9:'DISL DISL PBL ADSAL ADSAL CDC',H9:'DISL PBL ADSAL DISL CDC ADSAL',
 E11:'ADSAL CDC DISL ADSAL PBL DISL',F11:'DISL ADSAL CDC DISL ADSAL PBL',
 G11:'ADSAL DISL CDC PBL DISL ADSAL',H11:'DISL PBL DISL CDC ADSAL ADSAL'
}
for(const batch of BATCHES){
 const student={...firstState(),batch}
 const list=[1,2,3,4,5].flatMap(w=>schedule(student,w))
 if(labOrder[batch])assert.equal(list.filter(r=>r.kind==='Practical').map(r=>r.name).join(' '),labOrder[batch])
 const reduced=['E11','F11'].includes(batch)
 assert.equal(count(list),reduced?21:22,batch)
 assert.equal(list.filter(r=>r.kind==='Lecture').length,14,batch)
 assert.equal(list.filter(r=>r.kind==='Practical').length,6,batch)
 assert.equal(list.filter(r=>r.name==='FFE TUT').length,reduced?0:1,batch)
 assert.equal(list.filter(r=>r.name==='DM TUT').length,1,batch)
 assert.equal(list.filter(r=>r.name==='Open Elective').length,2,batch)
 for(const c of list)assert.ok(partIndex(c)>=0,batch+' '+c.name)
 markDates(student,Object.fromEntries(pendingDates(student,'2026-12-25').map(v=>[v.date,'yes'])),'2026-12-25')
 assert.deepEqual(breakdown(student).byType,{Theory:{a:14,t:14},Practical:{a:6,t:6},Tutorial:{a:reduced?1:2,t:reduced?1:2}})
 assert.equal(breakdown(student).unassigned.t,0)
 assert.equal(breakdown(student).subjects[batch.endsWith('11')?'FFE/MDS':'FFE'].total.t,reduced?2:3)
 assert.equal(scheduleTotal(student,'2026-12-25').total,count(list))
 writeProfile(storage,'three',personal(student))
 assert.deepEqual(overall(readProfile(storage,'three',batch)),{a:list.length,t:list.length})
}
assert.deepEqual(week({...firstState(),batch:'E9'}),[5,4,4,4,5,0,0])
assert.deepEqual(week({...firstState(),batch:'H9'}),[5,3,4,5,5,0,0])
assert.deepEqual(week({...firstState(),batch:'F11'}),[5,4,4,5,3,0,0])
assert.deepEqual(week({...firstState(),batch:'G11'}),[5,3,4,5,5,0,0])
assert.equal(schedule({...firstState(),batch:'E9'},3)[0].room,'A3-403B / A3-304')
assert.deepEqual(schedule({...firstState(),batch:'G11'},5).slice(-2).map(c=>[c.name,c.room]),[['FFE TUT','A3-302'],['DM TUT','A3-406']])
assert.equal(schedule({...firstState(),batch:'F11'},2)[0].start,'11:00')
const mon='2026-12-21',tue='2026-12-22',test=firstState()
const allMonday=schedule(test,1)
assert.deepEqual(matchingBatches('E10',1,allMonday[0]),['E10','F10','G10','H10'])
assert.deepEqual(matchingBatches('E10',1,allMonday.at(-1)),['E10','G10'])
test.logs[mon]=logFromMarks(allMonday,['yes','no','yes','cancelled','yes'],'E10')
const raw=structuredClone(personal(test))
test.cancellations[mon]={'E10:0':'FFE','E10:1':'DIS','E10:3':'DM','E10:4':'ADSAL'}
assert.equal(dayData(test,mon).n,1)
assert.equal(dayData({...test,batch:'E9'},mon).n,5)
assert.equal(dayData({...test,batch:'F10'},mon).n,5)
assert.deepEqual(overall(test),{a:1,t:1})
assert.equal(breakdown(test).subjects.FFE.Theory.t,0)
assert.deepEqual(breakdown(test).byType.Tutorial,{a:1,t:1})
assert.equal(effectiveEntry(test,mon).cancelled,4)
assert.equal(scheduleTotal(test,mon).total,1)
assert.deepEqual(personal(test),raw)
test.cancellations[mon]['E10:2']='FFE TUT'
assert.equal(future(test,'2026-12-20')[0].date,tue)
assert.equal(scheduleTotal(test,mon).days,0)
assert.equal(overall(test).t,0)
assert.equal(pendingDates({...test,logs:{}},mon).length,0)
delete test.cancellations[mon]
assert.deepEqual(overall(test),{a:3,t:4})
assert.deepEqual(personal(test),raw)
test.cancellations[tue]={'E10:2':'DISL'}
assert.equal(project(test,future(test,mon),{},1).classes,4)
assert.equal(dayData({...test,lab:2},tue).n,4)
markDates(test,{[tue]:'yes'},tue)
assert.equal(test.logs[tue].rows[2].mark,'')
assert.equal(overall(test).t,8)
const counted={...test,logs:{[tue]:{t:5,a:5,batch:'E10'}}}
assert.deepEqual(overall(counted),{a:4,t:4})
assert.deepEqual(overall({...counted,cancellations:{}}),{a:5,t:5})
assert.ok(!('cancellations' in personal(test)))
console.log('Passed all 12 timetables, practical rooms, holidays, attendance, cancellations, restoration and forecasts.')
