"use strict";
const TERM_START='2026-12-21', DIVISIONS=['9','10','11'];
const batchList=division=>Array.from('EFGH',letter=>letter+division);
const BATCHES=DIVISIONS.flatMap(batchList);
const division=batch=>'SY-'+batch.slice(1);
const ZONE='Asia/Kolkata';
const isoDay=d=>d.toISOString().slice(0,10);
function puneDate(){return isoDay(new Date(Date.now()+19800000))}
const at=d=>new Date(d+'T12:00:00Z');
const later=(d,n)=>{let a=at(d);a.setUTCDate(a.getUTCDate()+n);return isoDay(a)};
const fmt=(d,opt)=>at(d).toLocaleDateString('en-GB',{timeZone:ZONE,...opt});
const short=d=>fmt(d,{day:'numeric',month:'short'});
const dated=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
const named=d=>fmt(d,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const dayname=d=>fmt(d,{weekday:'long'});
const full=d=>fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const plural=(n,unit)=>n+' '+unit+(n===1?'':'s');
const percent=(a,t)=>t===0?null:100*a/t;
const showPct=p=>p==null?'—':p.toFixed(1)+'%';
function firstState(){
  return {version:1,batch:'E10',lab:1,target:75,base:{a:0,t:0},logs:{},stateHols:false,
    overrides:{},extra:{},cancellations:{},exceptions:{},end:'2027-03-15',plan:7,planned:{}}
}
// Keep the original single-profile key intact. Its saved records remain available
// to their original batch until that batch has its own saved copy.
function readProfile(storage,key,batch){
 const old=JSON.parse(storage.getItem(key)||'null');
 const preferred=batch||storage.getItem(key+':active')||old?.batch;
 const id=BATCHES.includes(preferred)?preferred:'E10';
 const stored=JSON.parse(storage.getItem(key+':'+id)||'null');
 const state=stored||((old?.batch||'E10')===id?old:null);
 if(!state||state.version!==1)return {...firstState(),batch:id};
 const data={...firstState(),...state,batch:id};
 delete data.demo;
 return data
}
function writeProfile(storage,key,data){
 storage.setItem(key+':'+data.batch,JSON.stringify(data));
 storage.setItem(key+':active',data.batch)
}
const SLOTS=['10:00','11:00','12:45','13:45','15:00','16:00'], ENDS=['11:00','12:00','13:45','14:45','16:00','17:00'];
// Times are indexed by the PICT break-adjusted periods. Arrays follow E, F, G, H.
const rooms10={'ADSAL':['A3-309','A3-309','A3-302','A3-403B'],'DISL':['A3-303','A3-301','A3-301','A3-303'],
  'PBL':['A3-305','A2-403','A3-302','A3-403B'],'CDC':['A3-401','A2-403','A3-303','A3-401'],
  'DM TUT':['A3-406','A3-406','A3-407','A3-407'],'FFE TUT':['A3-301','A3-303','A3-302','A3-304']};
const week10 = [
  [],
  [[0,'FFE'],[1,'DIS'],[2,'FFE TUT'],[3,'DM'],[4,['ADSAL','DISL','ADSAL','DISL'],2]],
  [[0,'IPSE'],[1,'ADSA'],[2,['DISL','ADSAL','DISL','PBL'],2],[4,['DM TUT','','DM TUT','']],[5,'Open Elective']],
  [[0,['ADSAL','CDC','ADSAL','DISL'],2],[2,'DIS'],[3,'DM'],[4,['PBL','DISL','CDC','ADSAL'],2]],
  [[0,['DISL','PBL','PBL','CDC'],2],[2,'ADSA'],[3,'DIS'],[4,'ICSR'],[5,'Open Elective']],
  [[0,'FFE'],[1,'IPSE'],[2,['CDC','ADSA','DISL','ADSAL'],2],[4,['','DM TUT','','DM TUT']]],
  []
];
const sections={
  9:{room:'A3-405',rooms:{
    ADSAL:['A3-304','A3-402','A3-309 / A3-403A','A3-402'],
    DISL:['A3-403B / A3-304','A3-404','A2-403','A3-404'],
    PBL:['A3-305','A2-403','A3-301','A3-403A'],
    CDC:['A3-304','A3-403A','A3-302','A3-403A'],
    'DM TUT':['A3-405','A3-405','A3-405','A3-406'],
    'FFE TUT':['A3-301','A3-303','A3-302','A3-304']
  },week:[
    [],
    [[0,'FFE'],[1,'IPSE'],[2,'ADSA'],[3,'FFE TUT'],[4,['CDC','ADSAL','DISL','DISL'],2]],
    [[1,'DIS'],[2,['ADSAL','DISL','DISL','PBL'],2],[4,'DM'],[5,['DM TUT','','DM TUT','']]],
    [[0,['DISL','CDC','PBL','ADSAL'],2],[2,'IPSE'],[3,'DIS'],[4,['ADSAL','ADSAL','ADSAL','DISL'],2]],
    [[0,['DISL','DISL','ADSAL','CDC'],2],[2,'DM'],[3,'ICSR'],[4,'ADSA'],[5,['','DM TUT','','DM TUT']]],
    [[0,'FFE'],[1,'DIS'],[2,['PBL','PBL','CDC','ADSAL'],2],[4,'Open Elective'],[5,'Open Elective']],
    []
  ]},
  10:{room:'A3-406',rooms:rooms10,week:week10},
  11:{room:'A3-407',rooms:{
    ADSAL:['A3-403A','A3-402','A3-403B / A3-403A','A3-304'],
    DISL:['A3-404','A3-401','A3-305','A3-305'],
    PBL:['A3-401','A3-303','A3-302','A3-302'],
    CDC:['A3-401','A3-401','A3-304','A2-403'],
    'DM TUT':['A3-401','A3-402','A3-406','A3-407'],
    'FFE TUT':['','','A3-302','A3-304']
  },week:[
    [],
    [[0,'FFE/MDS'],[1,'DIS'],[2,'ADSA'],[3,'IPSE'],[4,['ADSAL','DISL','ADSAL','DISL'],2]],
    [[1,['DM TUT','DM TUT','','']],[2,['CDC','ADSAL','DISL','PBL'],2],[4,'Open Elective'],[5,'Open Elective']],
    [[0,['DISL','CDC','CDC','DISL'],2],[2,'IPSE'],[3,'DIS'],[4,['ADSAL','DISL','PBL','CDC'],2]],
    [[0,['PBL','ADSAL','DISL','ADSAL'],2],[2,'DIS'],[3,'ADSA'],[4,'DM'],[5,'ICSR']],
    [[0,'FFE/MDS'],[1,'DM'],[2,['DISL','PBL','ADSAL','ADSAL'],2],[4,['','','FFE TUT','FFE TUT']],[5,['','','DM TUT','DM TUT']]],
    []
  ]}
};
function schedule(s,w){
 const b='EFGH'.indexOf(s.batch[0]),section=sections[s.batch.slice(1)];
 return section.week[w].flatMap(([slot,name,span=1])=>{
   const n=Array.isArray(name)?name[b]:name;
   if(!n)return [];
   const lab=span>1&&n!=='Open Elective';
   return [{name:n,slot,span,start:SLOTS[slot],end:ENDS[slot+span-1],units:lab?s.lab:1,
     room:section.rooms[n]?.[b]??(lab||n==='Open Elective'?'':section.room),
     kind:lab?'Practical':n.endsWith('TUT')?'Tutorial':'Lecture'}]
 })
}
const national={'01-26':'Republic Day','08-15':'Independence Day','10-02':'Gandhi Jayanti'};
const regional={
'2026-12-25':'Christmas',
'2027-02-19':'Chhatrapati Shivaji Maharaj Jayanti','2027-03-06':'Maha Shivratri','2027-03-10':'Ramzan Eid',
'2027-03-22':'Holi','2027-03-26':'Good Friday','2027-04-07':'Gudi Padwa','2027-04-14':'Dr Babasaheb Ambedkar Jayanti',
'2027-04-15':'Ram Navami','2027-04-19':'Mahavir Janma Kalyanak','2027-05-01':'Maharashtra Day',
'2027-05-17':'Bakri Eid','2027-05-20':'Buddha Purnima','2027-06-16':'Muharram','2027-08-15':'Parsi New Year and Id-e-Milad',
'2027-09-04':'Ganesh Chaturthi','2027-10-09':'Dussehra','2027-10-29':'Diwali','2027-10-30':'Diwali Balipratipada',
'2027-11-14':'Guru Nanak Jayanti','2027-12-25':'Christmas'};
function holiday(s,d){
 if(s.extra[d]) return s.extra[d];
 const name=national[d.slice(5)]||regional[d];
 if(name && (s.overrides[d]??!!(national[d.slice(5)]||s.stateHols))) return name;
 return '';
}
const count=classes=>classes.reduce((a,c)=>a+c.units,0);
function dayData(s,d){
 let off=holiday(s,d),w=s.exceptions[d]??at(d).getUTCDay();
 let all=off||d<TERM_START||s.end&&d>s.end?[]:schedule(s,w);
 const classes=all.filter(c=>!isCancelled(s,d,c));
 return {date:d,off,all,classes,n:count(classes),w}
}
// Cancellation keys include both the batch and subject so another division,
// simultaneous practical or personal make-up schedule keeps its own entries.
const cancelKey=(batch,slot)=>batch+':'+slot;
function isCancelled(s,d,c){
 return s.cancellations?.[d]?.[cancelKey(s.batch,c.slot)]===c.name
}
function matchingBatches(batch,w,c){
 return batchList(batch.slice(1)).filter(b=>schedule({batch:b,lab:1},w)
  .some(r=>r.slot===c.slot&&r.name===c.name&&r.kind===c.kind))
}
function effectiveEntry(s,d,e=s.logs[d]){
 if(!e||!s.cancellations?.[d])return e;
 if(e.rows){
   // Overlay only while rendering or calculating. Restoring the class reveals
   // each original mark, including a student's independent personal cancellation.
   return logFromMarks(e.rows,e.rows.map(r=>isCancelled(s,d,r)?'cancelled':r.mark),s.batch)
 }
 // A count has no subject labels. Limit it to available entries when affected.
 const list=schedule({...s,lab:e.lab||s.lab},s.exceptions[d]??at(d).getUTCDay());
 const active=list.filter(c=>!isCancelled(s,d,c));
 if(active.length===list.length)return e;
 const t=Math.min(e.t,count(active));
 return {...e,t,a:Math.min(t,e.a),limited:t<e.t}
}
function overall(s){
 return Object.keys(s.logs).reduce((r,d)=>{
   if(holiday(s,d))return r;
   const e=effectiveEntry(s,d);
   return {a:r.a+e.a,t:r.t+e.t}
 },{a:s.base.a,t:s.base.t})
}
function pendingDates(s,today){
 const out=[];
 for(let d=TERM_START;d<=today&&d<=(s.end||today);d=later(d,1)){
   if(s.logs[d]||d<=s.base.through)continue;
   const info=dayData(s,d);if(info.n)out.push(info)
 }
 return out
}
function markDates(s,answers,today){
 for(const day of pendingDates(s,today)){
   const value=answers[day.date];
   if(value==='yes'||value==='no')s.logs[day.date]=logFromMarks(day.all,day.all.map(c=>isCancelled(s,day.date,c)?'':value),s.batch)
 }
}
function personal(profile){
 const {version,batch,lab,target,base,logs,exceptions,end,plan,planned}=profile;
 return structuredClone({version,batch,lab,target,base,logs,exceptions,end,plan,planned})
}
function scheduleTotal(s,until){
 let total=0,days=0;
 if(!until || until>later(TERM_START,1100))return {total,days};
 for(let d=TERM_START;d<=until;d=later(d,1)){
   const info=dayData(s,d),cancelled=s.logs[d]?.rows?.filter(r=>r.mark==='cancelled')||[];
   const n=count(info.classes.filter(c=>!cancelled.some(r=>r.slot===c.slot)));
   if(n){days++;total+=n}
 }
 return {total,days}
}
function required(tot,target){
 if(!tot.t)return 1;
 return Math.max(0,Math.ceil((target*tot.t-100*tot.a)/(100-target)));
}
function future(s,today){
 let days=[],end=s.end||later(today,365);
 let start=today<TERM_START?TERM_START:later(today,1);
 for(let d=start;d<=end && days.length<520;d=later(d,1)){
   const data=dayData(s,d);if(data.n)days.push(data)
 }
 return days
}
function goal(s,days,tot=overall(s)){
 const need=required(tot,s.target);
 const spare=Math.max(0,Math.floor((100*tot.a-s.target*tot.t)/s.target));
 if(!need)return {need,spare,days:0};
 let n=0;
 for(let i=0;i<days.length;i++){
   n+=days[i].n;
   if(n>=need)return {need,days:i+1,date:days[i].date,all:n};
 }
 return {need,days:null,all:n}
}
function project(s,days,plan=s.planned,limit=s.plan){
 const tot=overall(s),start=percent(tot.a,tot.t);
 let a=tot.a,t=tot.t;
 const series=[{a,t,p:start}];
 for(const {date,n} of days.slice(0,limit)){
   const going=Math.max(0,Math.min(plan[date]??n,n));
   a+=going;t+=n;
   series.push({date,a,t,p:percent(a,t),going,n})
 }
 return {series,start,end:series[series.length-1],added:a-tot.a,classes:t-tot.t}
}
function logFromMarks(classes,marks,batch){
 const rows=classes.map((cl,i)=>({...cl,mark:marks[i]||''}));
 const a=rows.reduce((n,r)=>n+(r.mark==='yes'?r.units:0),0);
 const t=rows.reduce((n,r)=>n+(['yes','no'].includes(r.mark)?r.units:0),0);
 const cancelled=rows.filter(r=>r.mark==='cancelled').length;
 return {rows,a,t,batch,cancelled};
}
const types=['Theory','Practical','Tutorial'];
const offerings=[
 ['ADSA','Theory','ADSA'],['DIS','Theory','DIS'],['DM','Theory','DM'],['FFE','Theory','FFE'],
 ['IPSE','Theory','IPSE'],['ICSR','Theory','ICSR'],['Open Elective','Theory','Open Elective'],
 ['ADSAL','Practical','ADSA'],['DISL','Practical','DIS'],['PBL','Practical','PBL'],['CDC','Practical','CDC'],
 ['DM TUT','Tutorial','DM'],['FFE TUT','Tutorial','FFE']
];
const emptyTotal=()=>({a:0,t:0});
const addTo=(v,a,t)=>{v.a+=a;v.t+=t};
function partIndex(row){
 const kind=row.kind==='Lecture'?'Theory':row.kind;
 return offerings.findIndex(([code,k,subject])=>k===kind&&(code===row.name||subject===row.name||code==='FFE'&&row.name==='FFE/MDS'));
}
function scheduledParts(s,through){
 const parts=offerings.map(()=>0);
 if(!through||through>later(TERM_START,1100))return parts;
 for(let d=TERM_START;d<=through;d=later(d,1)){
   for(const r of dayData(s,d).classes){const i=partIndex(r);if(i>=0)parts[i]+=r.units}
 }
 return parts
}
function breakdown(s){
 const subjects={},byType=Object.fromEntries(types.map(k=>[k,emptyTotal()]));
 const parts=offerings.map(()=>emptyTotal()),known=emptyTotal(),total=overall(s);
 const initial=s.base.parts;
 if(initial)initial.forEach(([a,t],i)=>addTo(parts[i],a,t));
 for(const [d,entry] of Object.entries(s.logs)){
   if(holiday(s,d))continue;
   for(const r of effectiveEntry(s,d,entry).rows||[]){
     if(!['yes','no'].includes(r.mark))continue;
     const i=partIndex(r);
     if(i>=0)addTo(parts[i],r.mark==='yes'?r.units:0,r.units)
   }
 }
 offerings.forEach(([code,kind,subject],i)=>{
   if(code==='FFE TUT'&&['E11','F11'].includes(s.batch)&&!parts[i].t)return;
   const display=subject==='FFE'&&s.batch.endsWith('11')?'FFE/MDS':subject;
   const row=subjects[display]??={total:emptyTotal()};
   row[kind]=parts[i];
   const {a,t}=parts[i];
   for(const dst of [row.total,byType[kind],known])addTo(dst,a,t)
 });
 return {subjects,byType,total,parts,unassigned:{a:total.a-known.a,t:total.t-known.t}}
}
