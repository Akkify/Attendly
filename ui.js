const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const app=$('#app'), dlg=$('#modal'), nav=$('nav');
const key='attendly-pict-sy10-v1';
let today=puneDate(),days,storageOK=true,toastId,displayDay=today;
let s=firstState();
function tell(msg){
 const el=$('#toast');el.textContent=msg;el.classList.add('show');
 clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('show'),3800)
}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const icon=(name,size=19)=>`<svg width="${size}" height="${size}" class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const btn=(act,content,cls='btn',att='')=>`<button type="button" class="${cls}" data-action="${act}" ${att}>${content}</button>`;
const ib=(act,ic,title,att='',size=17,cls='ib')=>btn(act,icon(ic,size),cls,`aria-label="${title}" title="${title}" ${att}`);
const pages={dashboard:['Dashboard','layout-dashboard'],subjects:['Subjects','book-open'],timetable:['Timetable','calendar-days'],holidays:['Holidays','palmtree'],history:['History','history']};
const route=()=>Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'dashboard';
const label=(date,other)=>`<div class="meta">${icon('calendar-days',16)}${esc(date)}${other||''}</div>`;
const primary=()=>btn('log',icon('plus',20)+'Mark attendance','btn primary');
const heading=(text,sub,actions)=>`<div class="heading"><div><h1>${text}</h1>${sub}</div><div class="actions">${actions}</div></div>`;
function render(){
 days=future(s,today);
 const page=route();
 document.title=pages[page][0]+' · Attendly';
 nav.innerHTML=Object.entries(pages).map(([id,[title,ic]])=>`<a href="#${id}" ${id===page?'aria-current="page"':''}>${icon(ic,18)}${title}</a>`).join('');
 $('#profile').innerHTML=`<span class="cap">${icon('graduation-cap',22)}</span><span>${division(s.batch)} <b>·</b> ${s.batch}</span>${icon('chevron-down',16)}`;
 $('#profile').setAttribute('aria-label','Batch and planner settings, '+division(s.batch)+' '+s.batch);
 $('#division').textContent=division(s.batch);
 renderAccount();
 app.innerHTML=({dashboard,subjects:subjectsPage,timetable,holidays,history:historyPage}[page])();
 if(page==='dashboard')renderForecast()
}
function ring(t){
 let p=percent(t.a,t.t);
 return `<div class="ring" aria-label="${showPct(p)} attendance"><svg viewBox="0 0 160 160" aria-hidden="true">
 <defs><linearGradient id="ringfill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#24bd80"/><stop offset="1" stop-color="#06965e"/></linearGradient></defs>
 <circle cx="80" cy="80" r="71" stroke="#eaf0ed" stroke-width="13" fill="none"/>
 ${p?'<circle cx="80" cy="80" r="71" transform="rotate(-90 80 80)" stroke="url(#ringfill)" stroke-linecap="round" pathLength="100" stroke-dasharray="'+p+' 100" stroke-width="13" fill="none"/>':''}</svg>
 <div><strong>${showPct(p)}</strong><span>${!t.t?'No records':100*t.a>=s.target*t.t?'On target':'Below target'}</span></div></div>`
}
function summary(tot){
 return `<section class="panel summary"><div class="rowtop"><h2>Overall attendance</h2><a class="link" href="#history">View history</a></div>
 <div class="split">${ring(tot)}<div class="figures">
 ${[['Attended','circle-check',tot.a,'good'],['Missed','circle-x',tot.t-tot.a,'bad'],['Total lectures','layers',tot.t,'neutral']].map(([name,ic,n,cls])=>`<div class="fig"><span class="${cls}">${icon(ic,18)}</span>${name}<strong>${n}</strong></div>`).join('')}
 </div></div></section>`
}
function goalPanel(tot){
 const g=goal(s,days,tot);
 let big,copy,when;
 if(!tot.t){
   big='Your goal';copy='Mark your classes to see how many days you need to reach '+s.target+'%.';when='Through '+dated(s.end||later(today,365))
 }else if(!g.need){
   big='Target met';copy=g.spare?'You can miss '+plural(g.spare,'lecture')+' and stay at or above '+s.target+'%.':'Attend the next lecture to build a buffer.';
   when='No extra days needed'
 }else if(g.days===null){
   big='Out of reach';copy='With all '+g.all+' remaining lectures, your best is <b>'+showPct(percent(tot.a+g.all,tot.t+g.all))+'</b>.';when='By '+dated(s.end||later(today,365))
 }else{
   big=plural(g.days,'day');copy=tot.t?'Attend the next <b>'+plural(g.need,'lecture')+'</b> to reach '+s.target+'% attendance.':'Mark your first lecture as attended to reach your target.';when='By '+named(g.date)
 }
 return `<section class="panel goal">${$('#landscape').innerHTML}<div class="goalbody"><h2>${icon('target',22)} Path to ${s.target}% ${ib('target','pencil','Edit attendance target','',15)}</h2><strong class="big ${big.length>9?'smaller':''}">${big}</strong><p>${copy}</p><div class="when">${icon(!g.need?'circle-check':'calendar-check',17)}${when}</div></div></section>`
}
const time=t=>{let [h,m]=t.split(':');return (+h%12||12)+':'+m+(+h<12?' AM':' PM')};
const hues={'FFE/MDS':'#5597f3',IPSE:'#8b7ceb',ADSA:'#5499f2',DISL:'#f3a449','DM TUT':'#29ba8a','Open Elective':'#e880ad',FFE:'#5597f3',DIS:'#3eb589','FFE TUT':'#9683ef',DM:'#ed8b66',ADSAL:'#e7a128',PBL:'#9082e4',ICSR:'#ed8872',CDC:'#29b889'};
function period(c){return `<span class="time">${time(c.start)}<small>${time(c.end)}</small></span><span class="bar" style="background:${hues[c.name]||'#45ac8b'}"></span><div class="course"><b>${esc(c.name)}</b><small>${c.kind}${c.room?' · '+c.room:''}${c.units===2?' · ×2':''}</small></div>`}
function marks(i,m,context,c){
 const d=context==='quick'?displayDay:tmp.date;
 if(isCancelled(s,d,c))return '<span class="ownerCancelled">'+icon('ban',15)+'Cancelled by owner</span>';
 const cancellation=user?.owner?'Cancel for students':'Cancelled for me';
 return `<div class="marks">${[['yes','check','Attended'],['no','x','Missed'],['cancelled','ban',cancellation]].map(([v,ic,l])=>ib(context,ic,l+' · '+esc(c.name)+' '+time(c.start),`data-i="${i}" data-mark="${v}" aria-pressed="${v===m}"`,16,'mark '+v)).join('')}</div>`
}
function todayCard(){
 const d=displayDay, data=dayData(s,d), entry=effectiveEntry(s,d);
 const previous=d!==today;
 const classes=entry?.rows||data.all;
 if(data.off)return '<section class="panel classes"><h2>Today’s classes</h2><div class="empty">'+icon('palmtree',32)+'<h3>'+esc(data.off)+'</h3><p>No lectures today.</p></div></section>';
 return `<section class="panel classes">
 <div class="rowtop"><h2>${previous?short(d)+' classes':"Today’s classes"}</h2><a href="#timetable" class="link">View timetable</a></div>
 <div>${d<=s.base.through?`<div class="empty">${icon('clipboard-check',32)}<h3>Already recorded</h3><p>Earlier attendance includes classes through ${dated(s.base.through)}.</p><a href="#history" class="link">View history</a></div>`:entry&&!entry.rows?`<div class="empty">${icon('clipboard-check',32)}<h3>${entry.a} of ${entry.t} lectures attended</h3><p>Attendance was recorded as a daily total.${entry.limited?' Reduced for a cancellation. Review the count.':''}</p>${btn('log','Edit attendance','btn small')}</div>`:
 classes.length?classes.map((c,i)=>`<div class="classrow">${period(c)}${marks(i,c.mark,'quick',c)}</div>`).join(''):
 `<div class="empty">${icon('palmtree',32)}<h3>${esc(data.off)||'No classes today'}</h3><p>${days.length?'Next class day is '+named(days[0].date)+'.':'No upcoming class days in this term.'}</p></div>`}
 </div></section>`
}
function dashboard(){
 const t=overall(s);
 return heading('Attendance overview',label(full(today),s.end?'<span class="separator">·</span><span>Term ends '+dated(s.end)+'</span>':''),primary())+nextChange()+
 `<div class="cards topcards">${summary(t)}${goalPanel(t)}</div>
 <div class="cards lower"><section class="panel forecast" id="forecast"></section>${todayCard()}</div>
 <section class="panel additional"><div class="rowtop"><h2>${icon('book-open',21)} Attendance by type</h2><a href="#subjects" class="link">View subjects</a></div>${typeStrip(breakdown(s))}</section>`
}
function typeStrip(data){
 const stats={...data.byType,Total:data.total};
 return `<div class="typestats">${Object.entries(stats).map(([kind,v],i)=>{
   const p=percent(v.a,v.t);
   return `<div class="stat" style="--bar:${['#5c91eb','#9280dc','#eda33c','#0aa26b'][i]}">
    <div>${kind}<strong>${showPct(p)}</strong></div><div class="track"><i style="width:${p||0}%"></i></div>
    <small>${v.t?v.a+' of '+v.t+' attended':'No records yet'}</small></div>`
 }).join('')}</div>`+(data.unassigned.t?`<p class="notice unassigned">${icon('info',17)}<span>${data.unassigned.a} attended out of ${data.unassigned.t} held have no subject details. These entries count only towards the overall total.</span></p>`:'')
}
function subjectsPage(){
 const data=breakdown(s);
 function cell(v,label){
  if(!v)return '<td class="na">—</td>';
  const good=v.a*100>=v.t*s.target;
  return `<td><span class="unitname">${label}</span><b class="${!v.t?'emptyvalue':good?'high':'low'}">${showPct(percent(v.a,v.t))}</b><small>${v.t?v.a+' / '+v.t:'No marks'}</small></td>`
 }
 return heading('Attendance breakdown','<div class="meta">'+division(s.batch)+' · '+s.batch+' · Semester II'+'</div>',primary())+
 `<section class="panel"><h2>${icon('layers',21)} Attendance by type</h2>${typeStrip(data)}</section>
 <section class="panel additional"><div class="rowtop subjecthead"><h2>${icon('book-open',21)} Subject-wise attendance</h2><span class="note">Attended / held</span></div>
 <table class="subjecttable"><thead><tr><th>Subject</th><th>Theory</th><th>Practical</th><th>Tutorial</th><th>Total</th></tr></thead>
 <tbody>${Object.entries(data.subjects).map(([name,row])=>{
  const related=offerings.filter(([c,k,subject])=>subject===(name==='FFE/MDS'?'FFE':name)&&c!==subject&&row[k]).map(([c])=>c);
  return `<tr><th scope="row"><b>${name}</b>${related.length?'<small>Includes '+related.join(' · ')+'</small>':''}</th>${types.map(k=>cell(row[k],k)).join('')}${cell(row.total,'Total')}</tr>`
 }).join('')}</tbody></table>
 <p class="note source">Each percentage uses attended classes divided by classes held. Labs and tutorials count towards their parent subject. PBL and CDC are practicals. Use By class when marking attendance to keep this breakdown up to date.</p></section>`
}
function stepper(n,max,id='length'){
 return `<span class="stepper">${ib('step-down','minus','Fewer class days',n<=1?'disabled':'',16)}<input type="number" inputmode="numeric" id="${id}" min="1" max="${max}" aria-label="Number of class days" value="${n}">${ib('step-up','plus','More class days',n>=max?'disabled':'',16)}</span>`
}
function renderForecast(){
 const panel=$('#forecast');if(!panel)return;
 const n=Math.min(days.length,s.plan),f=project(s,days), custom=f.added!==f.classes;
 if(!overall(s).t&&pendingDates(s,today).length&&!tryPlan){
  const missing=pendingDates(s,today);
  panel.innerHTML='<div class="rowtop"><h2>'+icon('chart-no-axes-combined',22)+' Attendance forecast</h2>'+(days.length?btn('simulate','Try a forecast','link'):'')+'</div><div class="empty fresh"><div class="calendar-art">'+icon('calendar-check-2',34)+'</div><h3>Which days did you attend?</h3><p>Review '+plural(missing.length,'class day')+' from '+short(missing[0].date)+' to '+short(missing.at(-1).date)+'. Leave any dates you’re unsure about blank.</p>'+btn('past',icon('calendar-days',17)+'Review class days','btn primary')+'</div>';
  return
 }
 let gain=f.start==null?null:f.end.p-f.start;
 panel.innerHTML=`<div class="rowtop"><h2>${icon('chart-no-axes-combined',22)} Attendance forecast</h2>${days.length?btn('plan',icon('sliders-horizontal',15)+'<span>Plan days</span>','btn small','aria-label="Plan days"'):''}</div>
 ${!n?'<div class="empty"><h3>No class days left</h3><p>Check your semester end date or holidays.</p>'+btn('settings','Planner settings','btn small')+'</div>':
 `<div class="projection">
 <div class="whattxt"><span>${custom?'Plan for the next':'Attend the next'}</span>${stepper(n,days.length)}<span>class ${n===1?'day':'days'}</span></div>
 <div class="estimate" aria-live="polite"><strong>${showPct(f.end.p)}</strong>${gain==null?'':`<span class="change ${gain<0?'negative':''}" title="Change in percentage points">${icon(gain<0?'trending-down':'trending-up',15)}${gain>0?'+':''}${gain.toFixed(1)} pp</span>`}</div></div>
 <div class="chart" id="plot"></div><div class="legend"><span><i></i>Projected</span><span><i></i>${s.target}% target</span><span>${custom?f.added+' of ':''}${plural(f.classes,'lecture')} · ${short(days[0].date)}${n>1?' – '+short(f.end.date):''}</span></div>`}
 `;
 if(n)drawChart(f)
}
function drawChart(f=project(s,days)){
 const plot=$('#plot');if(!plot)return;
 const W=plot.clientWidth,H=plot.clientHeight;if(!W||!H)return;
 const series=f.series,values=[s.target,...series.map(o=>o.p).filter(p=>p!=null)];
 let lo=Math.min(...values),hi=Math.max(...values),step=[2,5,10,15,20,25].find(v=>(hi-lo+2)/v<=4)||25;
 let min=Math.max(0,Math.floor((lo-1)/step)*step),max=Math.min(100,Math.ceil((hi+1)/step)*step);
 while((max-min)/step<3){if(min>0)min=Math.max(0,min-step);else if(max<100)max=Math.min(100,max+step);else break}
 const pad=41,right=25,top=13,bottom=H-34;
 const X=i=>pad+i*(W-pad-right)/(series.length-1),Y=v=>top+(max-v)*(bottom-top)/(max-min);
 const pts=series.map((v,i)=>[X(i),Y(v.p),v.p]).filter(p=>p[2]!=null);
 let path='M'+pts[0][0]+','+pts[0][1];
 for(let i=1;i<pts.length;i++){
   const [x0,y0]=pts[i-1],[x1,y1]=pts[i],dx=(x1-x0)/3;
   const tan=j=>{let prev=pts[j-1],curr=pts[j],next=pts[j+1];if(!prev||!next)return y1-y0;
   let a=curr[1]-prev[1],b=next[1]-curr[1];return a*b>0?2*a*b/(a+b):0};
   path+=' C'+[x0+dx,y0+tan(i-1)/3,x1-dx,y1-tan(i)/3,x1,y1].join(' ')
 }
 let svg=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" role="img" aria-label="Projected attendance after ${plural(series.length-1,'class day')} is ${showPct(f.end.p)}">
 <defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#27bb80" stop-opacity=".23"/><stop offset="1" stop-color="#27bb80" stop-opacity=".02"/></linearGradient></defs>`;
 for(let v=min;v<=max;v+=step){
   svg+=`<path d="M${pad} ${Y(v)}H${W-right}" stroke="#e5ebe9" stroke-dasharray="4 4"/><text x="0" y="${Y(v)+4}">${v}%</text>`
 }
 let intervals=Math.max(1,Math.min(series.length-1,Math.floor((W-pad-right)/62)));
 while(intervals>1 && Math.floor((series.length-1)/intervals)*(W-pad-right)/(series.length-1)<53)intervals--;
 for(let k=0;k<=intervals;k++){
   let i=Math.round(k*(series.length-1)/intervals);
   svg+=`<text text-anchor="middle" x="${X(i)}" y="${H-8}">${i?short(series[i].date):'Today'}</text>`
 }
 svg+=`<path d="${path} L${W-right} ${bottom} H${pts[0][0]}Z" fill="url(#wash)"/>
 <path d="M${pad} ${Y(s.target)}H${W-right}" stroke="#e5a12b" stroke-width="1.8" stroke-dasharray="6 5"/>
 <path d="${path}" fill="none" stroke="#0ba36b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
 pts.forEach(([x,y],i)=>{if(pts.length<=18||!i||i===pts.length-1){
 let end=i===pts.length-1;if(end)svg+=`<circle cx="${x}" cy="${y}" r="10" fill="#1bb87a" opacity=".15"/>`;
 svg+=`<circle cx="${x}" cy="${y}" r="${end?5:4}" stroke="${end?'white':'#0ba36b'}" stroke-width="2.3" fill="${end?'#0ba36b':'white'}"/>`}})
 plot.innerHTML=svg+'<g id="cursor"></g></svg><div id="tip" hidden></div>';
 plot.onpointermove=ev=>{
  const i=Math.min(series.length-1,Math.max(0,Math.round((ev.clientX-plot.getBoundingClientRect().left-pad)/(W-pad-right)*(series.length-1))));
  const point=series[i],tip=$('#tip');tip.innerHTML=(i?short(point.date):'Today')+' · <b>'+showPct(point.p)+'</b><br>'+point.a+' of '+point.t+' attended';
  tip.hidden=false;tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,X(i)-tip.offsetWidth/2))+'px';tip.style.top=Math.max(-16,Y(point.p??max)-73)+'px';
  $('#cursor').innerHTML=`<path d="M${X(i)} ${top}V${bottom}" stroke="#0a9360" stroke-dasharray="3 3" opacity=".4"/>`
 };
 plot.onpointerleave=()=>{$('#tip').hidden=true;$('#cursor').innerHTML=''}
}
function timetable(){
 const week=[1,2,3,4,5], each=week.map(w=>schedule(s,w));
 const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday'];
 const labDesc=s.lab===1?'one entry':'two entries',term=scheduleTotal(s,s.end);
 return heading('Weekly timetable','<div class="meta">PICT Pune · IT · '+division(s.batch)+' · Semester II</div>',btn('settings',icon('settings-2')+'Batch '+s.batch,'btn')+(user?.owner?btn('cancelClass',icon('ban',17)+'Cancel lecture','btn primary'):''))+
 `${cancellationsPanel()}<section class="panel"><div class="rowtop weekhead"><h2>${icon('calendar-days',21)} ${count(each.flat())} lectures per week</h2><span class="note">${s.end?'21 Dec 2026 – '+dated(s.end):'From 21 Dec 2026'}</span></div>
 ${s.end?'<p class="note">This semester has '+plural(term.days,'class day')+' and '+plural(term.total,'scheduled lecture')+' after holidays and cancellations.</p>':''}
 <div class="week">${each.map((list,i)=>`<section class="weekday"><h3>${weekdays[i]}<span>${count(list)}</span></h3><div class="blocks">${list.map(c=>`<div class="slot" style="grid-row:${c.slot+1}/span ${c.span};--hue:${hues[c.name]}"><b>${c.name}</b><span>${c.start} – ${c.end}</span><small>${c.kind}${c.room?' · '+c.room:''}</small></div>`).join('')}</div></section>`).join('')}</div>
 <p class="note explain">${icon('info',17)} Each two-hour practical counts as ${labDesc}. Breaks, Saturdays and Sundays are excluded.</p>
 </section>
 <section class="panel additional"><div class="rowtop"><h2>Schedule changes</h2>${btn('exception',icon('plus',17)+'Change a day','btn small')}</div><p class="note">Use another weekday’s schedule for a make-up class or working Saturday. Shared holidays take priority.</p>
 ${Object.keys(s.exceptions).sort().map(d=>`<div class="item"><b>${named(d)}</b><span>${weekdays[s.exceptions[d]-1]} schedule</span>${ib('remove-exception','trash-2','Remove schedule change','data-date="'+d+'"')}</div>`).join('')}
 </section>`
}
function holidays(){
 const owner=!!user?.owner,nat={};
 for(let year=2027;year<=Math.max(2027,Number((s.end||later(today,365)).slice(0,4)));year++)
  for(const [d,n] of Object.entries(national))nat[year+'-'+d]=n;
 const list={...regional,...nat,...s.extra};
 const row=d=>`<div class="item holiday"><span class="caldate"><b>${short(d)}</b>${d.slice(0,4)}</span><div><b>${esc(list[d])}</b><small>${dayname(d)} · ${s.extra[d]?'College holiday':nat[d]?'National holiday':'Maharashtra public holiday'}</small></div>
 ${!owner?'<span class="holstatus '+(holiday(s,d)?'excluded':'')+'">'+(holiday(s,d)?'Holiday':'Not observed')+'</span>':s.extra[d]?ib('remove-holiday','trash-2','Remove college holiday','data-date="'+d+'"'):
 `<label class="switch"><input type="checkbox" data-hol="${d}" aria-label="Exclude ${esc(list[d])}" ${holiday(s,d)?'checked':''}><i></i></label>`}</div>`;
 const dates=Object.keys(list).sort().filter(d=>!s.end||d<=s.end||s.extra[d]),past=dates.filter(d=>d<today);
 return heading('Holidays','<div class="meta">PICT Pune · SY-9, SY-10 and SY-11</div>',owner?btn('add-holiday',icon('plus')+'Add holiday','btn primary'):'')+
 `<section class="panel"><div class="rowtop"><h2>${icon('palmtree',22)} Holiday calendar</h2>${owner?'<label class="switch"><span>Include state holidays</span><input type="checkbox" id="regional" '+(s.stateHols?'checked':'')+'><i></i></label>':'<span class="note readOnly">'+icon('lock-keyhole',15)+' Read only</span>'}</div>
 <p class="note">${owner?'Edits apply to all 12 batches, including students using the public link.':'The site owner manages this calendar for all 12 batches.'} Holiday dates are excluded from attendance and forecasts. Earlier marks are retained in History.</p>
 ${dates.filter(d=>d>=today).map(row).join('')}
 ${past.length?'<details><summary>Past holidays ('+past.length+')</summary>'+past.map(row).join('')+'</details>':''}
 <p class="note source">State dates come from Maharashtra’s <a href="https://maharashtra.gov.in/site/Upload/pdf/Public-Holiday-2026.pdf" target="_blank" rel="noopener">2026</a> and <a href="https://maharashtra.gov.in/site/Upload/pdf/Public-Holidays-2027.pdf" target="_blank" rel="noopener">2027</a> public holiday lists. PICT closures may differ.</p></section>`
}
function historyPage(){
 const records=Object.keys(s.logs).sort().reverse();
 return heading('Attendance history','<div class="meta">Only marked lectures on class days count towards your total.</div>',(pendingDates(s,today).length?btn('past','Review dates','btn'):'')+primary())+
 `${s.base.t?'<section class="panel"><div class="rowtop"><h2>'+icon('layers',20)+' Earlier attendance</h2><strong>'+showPct(percent(s.base.a,s.base.t))+'</strong></div><p class="note">'+s.base.a+' of '+s.base.t+' lectures attended '+(s.base.through?'from 21 Dec 2026 through '+dated(s.base.through)+'.':'before your daily records.')+' Included in your overall attendance.</p></section>':''}
 <section class="panel ${s.base.t?'additional':''}"><div class="rowtop"><h2>${icon('history',21)} Daily records</h2><span class="note">${plural(records.length,'day')}</span></div>
 ${records.length?records.map(d=>{const e=effectiveEntry(s,d);return `<div class="item record"><div><b>${named(d)}</b><small>${holiday(s,d)?'Holiday · Excluded · ':''}${e.a} attended · ${e.t-e.a} missed${e.batch?' · '+e.batch:''}</small>${e.limited?'<small>Daily count reduced for a cancellation. Review this count.</small>':''}${e.cancelled?'<small>Cancelled · '+e.rows.filter(r=>r.mark==='cancelled').map(r=>esc(r.name)+(isCancelled(s,d,r)?' (owner)':'')).join(', ')+'</small>':''}</div><strong>${holiday(s,d)?'—':showPct(percent(e.a,e.t))}</strong><div>${holiday(s,d)?'':ib('edit-log','pencil','Edit attendance for '+d,'data-date="'+d+'"')}${ib('delete-log','trash-2','Remove record for '+d,'data-date="'+d+'"')}</div></div>`}).join(''):
 `<div class="empty">${icon('clipboard-list',35)}<h3>No daily records yet</h3><p>Mark attendance for today or a previous class day.</p></div>`}</section>`
}
