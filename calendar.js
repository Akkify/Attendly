// The shared calendar is separate from every student's attendance.
const changeDialog=$('#change');
function batchOptions(){
 return BATCHES.map(b=>[b,division(b)+' · '+b])
}
function cancelledGroups(owner=false){
 const groups=new Map();
 for(const d of Object.keys(shared.cancellations||{}).sort()){
  for(const [k,name] of Object.entries(shared.cancellations[d]).sort()){
   const [batch,slot]=k.split(':');
   if(!owner&&batch!==s.batch)continue;
   const id=[d,division(batch),slot,name].join('/');
   if(!groups.has(id))groups.set(id,{d,slot:+slot,name,batches:[]});
   groups.get(id).batches.push(batch)
  }
 }
 return Array.from(groups.values())
}
function cancellationsPanel(){
 const owner=!!user?.owner,list=cancelledGroups(owner);
 if(!list.length)return '';
 function row(g){
  return '<div class="item calledOff"><div><b>'+esc(g.name)+' · '+time(SLOTS[g.slot])+'</b><small>'+named(g.d)+' · '+g.batches.join(', ')+'</small></div>'+
   (owner?btn('restoreClass',icon('rotate-ccw',16)+'Restore','btn small','data-group="'+list.indexOf(g)+'"'):'<span>Cancelled</span>')+'</div>'
 }
 const past=list.filter(x=>x.d<today).reverse(),upcoming=list.filter(x=>x.d>=today);
 return '<section class="panel" id="cancellations"><div class="rowtop"><h2>'+icon('ban',20)+' Cancelled lectures</h2></div><p class="note">'+
  (owner?'These classes are excluded for the listed batches. Restore a lecture to bring back earlier marks.':'The owner cancelled these classes for '+s.batch+'. They are excluded from attendance and forecasts.')+'</p>'+
  upcoming.map(row).join('')+(past.length?'<details><summary>Past cancellations ('+past.length+')</summary>'+past.map(row).join('')+'</details>':'')+
  '</section>'
}
function nextChange(){
 const next=cancelledGroups().find(g=>g.d>=today&&(!s.end||g.d<=s.end)&&!holiday(s,g.d));
 if(!next)return '';
 return '<a href="#timetable" class="notice changeNotice">'+icon('ban',18)+'<span><b>'+esc(next.name)+' cancelled</b> · '+short(next.d)+' at '+time(SLOTS[next.slot])+' · '+s.batch+'</span><strong>Timetable</strong></a>'
}
function calendarForm(title,content,label,submit){
 changeDialog.innerHTML='<form id="changeForm"><div class="rowtop"><h2 id="changeTitle">'+title+'</h2>'+ib('closeChange','x','Close calendar change')+'</div>'+
   '<div class="formbody">'+content+'<p id="changeError" role="alert"></p></div>'+
   '<div class="foot">'+btn('closeChange','Back','btn')+'<button class="btn primary" id="changeSubmit">'+label+'</button></div></form>';
 $('#changeForm').onsubmit=e=>{e.preventDefault();if(!calendarBusy)submit()};
 changeDialog.showModal()
}
function cancelClass(date=today,row=null){
 if(!user?.owner)return;
 const initial=at(date).getUTCDay();
 // A quick action uses the actual class shown, including a make-up schedule.
 const fixed=!!row;
 let current=null;
 calendarForm('Cancel a lecture',
  (fixed?'<p><b>'+esc(row.name)+' · '+time(row.start)+'</b><br>'+named(date)+' · '+division(s.batch)+'</p>':
   '<div class="fields">'+input('cancelDate','Class date',date,'required min="'+TERM_START+'" max="2028-12-31"','date')+
   select('cancelBatch','Timetable',batchOptions(),s.batch)+'</div><div id="cancelSlots"></div>')+
  '<div id="cancelScope"></div><p class="note">This removes the lecture from attendance and forecasts for everyone in the selected batches. Restore it from Timetable to bring back earlier marks.</p>',
  'Confirm cancellation',()=>{
    if(!current)return;
    const selected=$$('#cancelScope input:checked').map(el=>el.value);
    if(!selected.length){$('#changeError').textContent='Select at least one batch.';return}
    const {d,c}=current,next=calendarCopy(),slots=next.cancellations[d]??={};
    for(const batch of selected)slots[cancelKey(batch,c.slot)]=c.name;
    publishCalendar(next,'Cancelled '+c.name+' for '+selected.join(', ')+'.')
  });
 function show(d,batch,w,c){
  current=null;$('#changeError').textContent='';
  const eligible=c?matchingBatches(batch,w,c).filter(b=>!shared.cancellations[d]?.[cancelKey(b,c.slot)]):[];
  if(c&&fixed&&!eligible.includes(batch)&&!shared.cancellations[d]?.[cancelKey(batch,c.slot)])eligible.push(batch);
  $('#changeSubmit').disabled=!eligible.length;
  if(!eligible.length){
    $('#cancelScope').innerHTML='<p class="notice">'+(holiday(s,d)?esc(holiday(s,d))+' · Holiday':c?'This lecture is already cancelled.':'No scheduled lectures on this date.')+'</p>';
    return
  }
  current={d,c};
  $('#cancelScope').innerHTML='<fieldset><legend>Cancel for these batches</legend><div class="audience">'+eligible.map(b=>
    '<label><input type="checkbox" value="'+b+'" '+(c.kind==='Lecture'||b===batch?'checked':'')+'>'+b+'</label>').join('')+'</div></fieldset>';
  const toggle=()=>{$('#changeSubmit').disabled=!$('#cancelScope input:checked')};
  $$('#cancelScope input').forEach(el=>el.onchange=toggle);toggle()
 }
 if(fixed){show(date,s.batch,s.exceptions[date]??initial,row);return}
 function fill(){
  const d=$('#cancelDate').value,batch=$('#cancelBatch').value;
  const valid=d&&$('#cancelDate').checkValidity(),w=valid?at(d).getUTCDay():0;
  const list=valid&&!holiday(s,d)?schedule({batch,lab:1},w):[];
  const options=list.map((c,i)=>[i,c.start+' – '+c.end+' · '+c.name+(shared.cancellations[d]?.[cancelKey(batch,c.slot)]?' (cancelled)':'')]);
  $('#cancelSlots').innerHTML=list.length?select('cancelSlot','Lecture',options,0):'';
  const update=()=>show(d,batch,w,list[+($('#cancelSlot')?.value||0)]);
  if(list.length)$('#cancelSlot').onchange=update;
  update()
 }
 $('#cancelBatch').onchange=$('#cancelDate').onchange=fill;fill()
}
function restoreClass(el){
 if(!user?.owner)return;
 const g=cancelledGroups(true)[+el.dataset.group];
 if(!g)return;
 calendarForm('Restore lecture?','<p><b>'+esc(g.name)+' · '+time(SLOTS[g.slot])+'</b><br>'+named(g.d)+' · '+g.batches.join(', ')+'</p><p>Students in these batches will see this lecture again. Their earlier marks will count unless the date is a holiday.</p>','Restore lecture',()=>{
   const next=calendarCopy(),slots=next.cancellations[g.d];
   for(const b of g.batches)delete slots[cancelKey(b,g.slot)];
   if(!Object.keys(slots).length)delete next.cancellations[g.d];
   publishCalendar(next,'Restored '+g.name+' for '+g.batches.join(', ')+'.')
 })
}
changeDialog.addEventListener('cancel',e=>{if(calendarBusy)e.preventDefault()});
changeDialog.addEventListener('close',()=>{if(!changeDialog.open)changeDialog.innerHTML=''});
Object.assign(actions,{cancelClass:()=>cancelClass(),restoreClass,closeChange:()=>{if(!calendarBusy)changeDialog.close()}});
