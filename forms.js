let submitForm=null,tmp={},onRefresh,focusBefore;
function modal(title,html,submit,handler,wide=false){
 if(!dlg.open)focusBefore=document.activeElement;
 submitForm=handler;dlg.className=wide?'wide':'';
 dlg.innerHTML=`<form id="sheet"><div class="rowtop"><h2 id="dlgtitle">${title}</h2>${ib('close','x','Close','',20)}</div><div class="formbody">${html}</div>
 <div class="foot"><span id="error" role="alert"></span>${btn('close','Cancel','btn')}<button class="btn primary" type="submit" id="submit">${submit}</button></div></form>`;
 if(!dlg.open)dlg.showModal();else $('input,select,button',dlg)?.blur();
 $('#sheet').onsubmit=e=>{e.preventDefault();submitForm()};
}
function error(msg){$('#error').textContent=msg}
function commit(msg){
 if(dlg.open)dlg.close();save();render();if(msg&&storageOK&&!user)tell(msg)
}
function input(id,name,value,attrs='',type='number'){
 return `<label class="field">${name}<input id="${id}" name="${id}" type="${type}" ${type==='number'?'inputmode="numeric" min="0" step="1"':''} value="${esc(value)}" ${attrs}></label>`
}
function select(id,label,options,value){
 return `<label class="field">${label}<span class="select"><select id="${id}">${options.map(([key,label])=>`<option value="${key}" ${key==value?'selected':''}>${label}</option>`).join('')}</select>${icon('chevron-down',17)}</span></label>`
}
function totalsFields(t,a,max=100000){
 return '<div class="fields">'+input('held','Lectures held',t,'required max="'+max+'" placeholder="0"')+input('attended','Attended',a,'required max="'+max+'" placeholder="0"')+'</div><div id="calc" class="calc"></div>'
}
function calcTotals(base={a:0,t:0}){
 function check(){
   let t=+$('#held').value,a=+$('#attended').value;
   $('#attended').setCustomValidity(a>t?'Attended lectures cannot exceed lectures held.':'');
   $('#calc').innerHTML=a>t?'Attended cannot exceed lectures held.':'Overall attendance <b>'+showPct(percent(a+base.a,t+base.t))+'</b>'
 }
 $('#held').oninput=$('#attended').oninput=check;check()
}
function settings(){
 let picked=s.batch;
 modal('Batch and settings',`<p>PICT Pune · IT · Semester II</p>
 ${select('whichClass','Class',DIVISIONS.map(n=>[n,'SY-'+n]),picked.slice(1))}
 <fieldset class="batches"><legend>Practical batch</legend><div id="batchChoices"></div></fieldset>
 <p class="profileinfo" id="profileinfo"></p>
 ${select('lab','Two-hour practical',[[1,'Count as one attendance entry'],[2,'Count as two lecture periods']],s.lab)}
 ${input('term','Last teaching day (optional)',s.end,'min="'+TERM_START+'" max="2028-12-31"','date')}
 <p class="note">Batches have separate attendance and forecasts. Holidays are shared. Changes to practicals apply to new marks.</p>`,'Save settings',()=>{
   const changed=s.batch!==picked;
   const next=changed?openBatch(picked):s;
   if(next.lab!==+$('#lab').value)next.planned={};
   next.lab=+$('#lab').value;next.end=$('#term').value;
   s=next;commit(changed?'Switched to '+s.batch:'Planner settings updated')
 });
 const selectBatch=()=>{
   picked=$('input[name="batch"]:checked').value;
   const profile=picked===s.batch?s:openBatch(picked);
   $('#term').value=profile.end;$('#lab').value=profile.lab;
   const t=overall(profile,false);
   $('#profileinfo').textContent=picked+' · '+(t.t?t.a+' of '+t.t+' attended':'No saved lectures');
   $('#submit').textContent=picked===s.batch?'Save settings':'Switch to '+picked;
 };
 function showBatches(){
   const batches=batchList($('#whichClass').value);
   $('#batchChoices').innerHTML=batches.map(b=>'<label><input type="radio" name="batch" value="'+b+'" '+(picked[0]===b[0]?'checked':'')+'><span>'+b+'</span></label>').join('');
   $$('.batches input').forEach(radio=>radio.onchange=selectBatch);selectBatch()
 }
 $('#whichClass').onchange=showBatches;showBatches()
}
function editTarget(){
 modal('Attendance target',`<p>Set the minimum percentage you want to maintain.</p><label class="field">Target (%)<input id="target" type="number" required inputmode="numeric" min="1" max="99" step="1" value="${s.target}"></label>`,'Save target',()=>{
  s.target=+$('#target').value;commit('Attendance target updated')
 });$('#target').select()
}
function log(date=today){
 modal('Mark attendance',`${input('ondate','Class date',date,`required min="${TERM_START}" max="${today}"`,'date')}
 <div id="daily"></div>`,'Save attendance',saveLog,true);
 $('#ondate').onchange=loadDay;loadDay()
}
function loadDay(){
 const date=$('#ondate').value;
 if(!date||date>today||date<TERM_START){$('#daily').innerHTML='';$('#submit').disabled=true;return}
 if(holiday(s,date)){
   $('#daily').innerHTML='<div class="notice">'+icon('palmtree')+esc(holiday(s,date))+' · Holiday</div>';$('#submit').disabled=true;return
 }
 if(s.base.through&&date<=s.base.through){
   $('#daily').innerHTML='<div class="notice">This date is already included in earlier attendance through '+dated(s.base.through)+'.</div>';$('#submit').disabled=true;return
 }
 let entry=s.logs[date],data=dayData(s,date);
 let list=entry?.rows||data.all;
 const adjusted=effectiveEntry(s,date,entry);
 tmp={date,list,marks:list.map(c=>c.mark||''),mode:entry&&!entry.rows?'count':'list',t:adjusted?.t??data.n,a:adjusted?.a??'',batch:entry?.batch||s.batch};
 if(!list.length&&!entry){
   $('#daily').innerHTML='<div class="notice">'+icon('calendar-off')+'<span>'+(esc(data.off)||'No classes scheduled')+'. Check your timetable for class dates.</span></div>';$('#submit').disabled=true;return
 }
 if(!list.length)tmp.mode='count';
 drawDay()
}
function visibleMarks(){
 return logFromMarks(tmp.list,tmp.marks.map((m,i)=>isCancelled(s,tmp.date,tmp.list[i])?'cancelled':m),tmp.batch)
}
function bulkMark(value){
 tmp.marks=tmp.marks.map((m,i)=>m==='cancelled'||isCancelled(s,tmp.date,tmp.list[i])?m:value);
 refreshMarks()
}
function drawDay(){
 const active=tmp.list.filter(c=>!isCancelled(s,tmp.date,c));
 const affected=active.length!==tmp.list.length;
 $('#error').textContent='';$('#submit').disabled=false;
 $('#daily').innerHTML=`${tmp.list.length?'<div class="segment">'+btn('listmode','By class',tmp.mode==='list'?'active':'')+btn('countmode','By count',tmp.mode==='count'?'active':'')+'</div>':''}
 ${tmp.mode==='list'?`<div class="rowtop"><span class="note" id="markSummary"></span><div class="actions">${btn('all','All present','link')}${btn('none','All missed','link')}</div></div>
 ${tmp.list.map((c,i)=>`<div class="classrow">${period(c)}${marks(i,tmp.marks[i],'inlog',c)}</div>`).join('')}
 <div class="markkey">${icon('check',16)} Attended ${icon('x',16)} Missed ${icon('ban',15)} ${user?.owner?'Cancel for students':'Cancelled for me'}</div><p class="note">Cancelled and unmarked classes are excluded. ${user?.owner?'The cancel button opens a shared calendar change.':'Your own cancellations affect only your record.'}</p>`:
 `<p>${count(active)} scheduled entries. ${affected?'The owner cancelled a class. Check the remaining count.':'Adjust lectures held for cancellations or extra classes.'} A daily count updates overall attendance only. Use By class for subject totals.</p>${totalsFields(tmp.t,tmp.a,affected?count(active):40)}
 ${s.logs[tmp.date]?.rows?'<p>Saving a daily count replaces the marks for this date.</p>':''}`}`
 if(tmp.mode==='list')refreshMarks();
 else{const t=overall(s,false),entry=effectiveEntry(s,tmp.date);calcTotals({a:t.a-(entry?.a||0),t:t.t-(entry?.t||0)})}
}
function refreshMarks(){
 const e=visibleMarks();
 $('#markSummary').textContent=e.a+' attended · '+(e.t-e.a)+' missed'+(e.cancelled?' · '+e.cancelled+' cancelled':'');
 $$('#daily .mark').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mark===tmp.marks[+el.dataset.i]?'true':'false'));
 $('#error').textContent=''
}
function saveLog(){
 let e=tmp.mode==='list'?logFromMarks(tmp.list,tmp.marks,tmp.batch):{t:+$('#held').value,a:+$('#attended').value,batch:tmp.batch,lab:s.lab};
 if(!e.t&&!e.cancelled){error('Mark at least one lecture.');return}
 s.logs[tmp.date]=e;commit('Attendance saved for '+short(tmp.date))
}
function quick(el){
 let prev=s.logs[today],list=prev?.rows||dayData(s,today).all;
 const i=Number(el.dataset.i),m=el.dataset.mark;
 if(isCancelled(s,today,list[i]))return;
 if(m==='cancelled'&&user?.owner&&list[i].mark!=='cancelled')return cancelClass(today,list[i]);
 let status=list.map(c=>c.mark||'');status[i]=status[i]===m?'':m;
 const record=logFromMarks(list,status,prev?.batch||s.batch);
 if(record.t||record.cancelled)s.logs[today]=record;else delete s.logs[today];
 commit('')
}
function deleteLog(d){
 modal('Remove attendance?',`<p>This removes the record for ${named(d)} and recalculates your attendance.</p>`,'Remove',()=>{delete s.logs[d];commit('Record removed')});
}
function plan(){
 tmp={n:Math.min(s.plan,days.length),wanted:{...s.planned}};
 modal('Plan class days',`<p>Choose how many lectures you’ll attend. Missed lectures still count towards the total. Holidays and days off are skipped.</p>
 <div class="rowtop"><span>Next class days</span><div id="planstep"></div></div>
 ${s.end?btn('semester','Through '+dated(s.end)+' · '+plural(days.length,'class day'),'link'):''}
 <div class="rowtop tally"><div id="forecastSum"></div>${btn('allplan','Attend all','link')}</div>
 <div id="planrows"></div>`,'Apply plan',()=>{
   s.plan=tmp.n;s.planned={};for(const day of days.slice(0,tmp.n))if(tmp.wanted[day.date]!=null&&tmp.wanted[day.date]<day.n)s.planned[day.date]=tmp.wanted[day.date];commit('Forecast updated')
 },true);planRows();
}
function planRows(){
 $('#planstep').innerHTML=stepper(tmp.n,days.length,'planlength');
 $('#planrows').innerHTML=days.slice(0,tmp.n).map(day=>{
  let d=day.date,value=Math.min(tmp.wanted[d]??day.n,day.n);
  return `<div class="plannerrow"><label><input type="checkbox" data-go="${d}" ${value?'checked':''}><span><b>${dayname(d)}, ${short(d)}</b><small>${day.classes.map(c=>c.name).join(' · ')}</small></span></label>
  <select aria-label="Lectures attended on ${d}" data-cnt="${d}">${Array.from({length:day.n+1},(_,i)=>`<option value="${i}" ${value===i?'selected':''}>${i} of ${day.n}</option>`).join('')}</select></div>`
 }).join('');
 recalcPlan()
}
function recalcPlan(){
 let f=project(s,days,tmp.wanted,tmp.n);
 $('#forecastSum').innerHTML='<strong>'+showPct(f.end.p)+'</strong> · '+f.added+' of '+f.classes+' lectures'
}
function step(delta,manual){
 const inPlan=dlg.open,el=inPlan?$('#planlength'):$('#length'),v=Math.min(days.length,Math.max(1,Math.floor(manual||Number(el.value)+delta)));
 if(inPlan){tmp.n=v;planRows()}else{s.plan=v;save();renderForecast()}
}
function customHoliday(){
 modal('Add college holiday',`${input('holname','Holiday name','','required maxlength="65" placeholder="e.g. College break"','text')}
 <div class="fields">${input('begins','From',today,'required min="'+TERM_START+'" max="2028-12-31"','date')}${input('ends','Through',today,'required min="'+TERM_START+'" max="2028-12-31"','date')}</div>
 <p>Use the same date for a single holiday. These dates are excluded from forecasts.</p>`,'Add holiday',()=>{
 const name=$('#holname').value.trim(),from=$('#begins').value,to=$('#ends').value;
 if(!name)return error('Enter a name.');
 if(to<from)return error('Check the end date.');
 const next=calendarCopy();for(let d=from;d<=to;d=later(d,1))next.extra[d]=name;
 publishCalendar(next)
 });
 $('#begins').onchange=()=>{$('#ends').min=$('#begins').value;$('#ends').value=$('#begins').value}
}
function exception(){
 modal('Change a day',`${input('special','Class date',today,'min="'+TERM_START+'" max="2028-12-31" required','date')}
 ${select('follows','Follow the timetable for',['Monday','Tuesday','Wednesday','Thursday','Friday'].map((w,i)=>[i+1,w]),1)}
 <p>Shared holidays take priority over schedule changes.</p>`,'Save change',()=>{
 const d=$('#special').value;
 if(holiday(s,d))return error('This date is a shared holiday.');
 s.exceptions[d]=+$('#follows').value;commit('Schedule updated')
 })
}
const actions={
 settings,log:()=>log(),target:editTarget,quick,plan,exception,close:()=>dlg.close(),

 semester:()=>{tmp.n=days.length;planRows()},
 'add-holiday':customHoliday,'remove-holiday':el=>{const next=calendarCopy();delete next.extra[el.dataset.date];publishCalendar(next)},
 'remove-exception':el=>{delete s.exceptions[el.dataset.date];commit('Schedule restored')},
 'edit-log':el=>log(el.dataset.date),'delete-log':el=>deleteLog(el.dataset.date),
 listmode:()=>{tmp.mode='list';drawDay()},countmode:()=>{if(tmp.marks.some(Boolean))tmp.a=visibleMarks().a;tmp.mode='count';drawDay()},
 inlog:el=>{
   const i=+el.dataset.i,m=el.dataset.mark;
   if(isCancelled(s,tmp.date,tmp.list[i]))return;
   if(m==='cancelled'&&user?.owner&&tmp.marks[i]!=='cancelled')return cancelClass(tmp.date,tmp.list[i]);
   tmp.marks[i]=tmp.marks[i]===m?'':m;refreshMarks()
 },
 all:()=>bulkMark('yes'),none:()=>bulkMark('no'),
 allplan:()=>{tmp.wanted={};planRows()},'step-up':()=>step(1),'step-down':()=>step(-1)
};
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-action]');if(el&&!el.disabled)actions[el.dataset.action]?.(el)
});
document.addEventListener('change',e=>{
 const el=e.target,ds=el.dataset;
 if(ds.hol||el.id==='regional'){
  const next=calendarCopy();
  if(ds.hol)next.overrides[ds.hol]=el.checked;
  else{
    next.stateHols=el.checked;
    for(let d of Object.keys(next.overrides))if(regional[d]&&!national[d.slice(5)])delete next.overrides[d]
  }
  publishCalendar(next);return
 }
 if(ds.go||ds.cnt){
 let d=ds.go||ds.cnt,sel=dlg.querySelector('[data-cnt="'+d+'"]'),box=dlg.querySelector('[data-go="'+d+'"]');
 tmp.wanted[d]=ds.go?(box.checked?sel.options.length-1:0):Number(sel.value);
 sel.value=tmp.wanted[d];box.checked=tmp.wanted[d]>0;recalcPlan();return
 }
 if(['length','planlength'].includes(el.id))step(0,+el.value)
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&['length','planlength'].includes(e.target.id)){e.preventDefault();e.target.blur()}});
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close();render();window.scrollTo(0,0)});
window.addEventListener('resize',()=>{if($('#plot'))drawChart()});
window.addEventListener('storage',e=>{if(!user&&e.key===key+':'+s.batch&&!dlg.open){s=openBatch(s.batch);render()}});
function updateDate(){let d=puneDate();if(today!==d&&!dlg.open){today=displayDay=d;render()}}
setInterval(updateDate,60000);document.addEventListener('visibilitychange',updateDate);
