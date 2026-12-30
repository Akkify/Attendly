// Guests use browser-local records. Signed-in users read and update only their server profile.
const hosted=location.protocol==='https:'||location.protocol==='http:';
const emptyCalendar=()=>({stateHols:false,extra:{},overrides:{},cancellations:{}});
let shared=emptyCalendar(),calendarRev=0,calendarBusy=false,tryPlan=false;
let user=null,googleClient='',googleRev=0,serverReady=false,profiles={},revision=0,baseCopy=null;
let queued=false,saving=false,conflict=null,syncError='',firstLogin=false,refreshing=false;
const calendarCopy=()=>structuredClone(shared);
const ownData=()=>({active:s.batch,profiles:structuredClone(profiles)});
function localData(batch){
 try{return readProfile(localStorage,key,batch)}
 catch{storageOK=false;return {...firstState(),batch:batch||'E10'}}
}
function openBatch(batch){
 const data=user?{...firstState(),...structuredClone(profiles[batch]||{}),batch:batch||'E10'}:localData(batch);
 return Object.assign(data,calendarCopy())
}
function save(){
 if(user){
  profiles[s.batch]=personal(s);queued=true;flush();return
 }
 try{writeProfile(localStorage,key,personal(s));storageOK=true}
 catch{storageOK=false;tell('Storage is blocked. Changes only last until you close this page.')}
}
async function request(route,data){
 const init={credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)};
 if(data!==undefined)Object.assign(init,{method:'POST',headers:{'Content-Type':'application/json','X-Attendly':'1'},body:JSON.stringify(data)});
 const response=await fetch('/api/'+route,init);
 const json=await response.json();
 if(!response.ok)throw Object.assign(new Error(json.error||'Could not save'),{code:response.status,current:json.current});
 return json
}
function mergeLocal(before,current,other){
 // Three-way merging preserves concurrent edits to different dates. Never silently
 // choose a winner when two devices disagree about the same day's attendance.
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function merge(a,b,c,path){
  if(same(b,c)||same(a,c))return b;
  if(same(a,b))return c;
  if(path==='active')return b;
  if(path.includes('.logs.')||!b||!c||typeof b!=='object'||typeof c!=='object'||Array.isArray(c)||Array.isArray(b))throw Error('Overlap');
  const out={};
  for(const k of new Set([...Object.keys(b),...Object.keys(c)])){
   const value=merge(a?.[k],b[k],c[k],path?path+'.'+k:k);
   if(value!==undefined)out[k]=value
  }
  return out
 }
 return merge(before,current,other,'')
}
function useAccount(record){
 revision=record.revision;baseCopy=structuredClone(record.data);
 profiles=structuredClone(record.data?.profiles||{});
 s=openBatch(record.data?.active||localData().batch)
}
function renderAccount(){
 const control=$('#account');control.hidden=!hosted;
 const text=user?(user.owner?'Owner':'Account'):'Sign in';
 control.innerHTML=icon(user?user.owner?'shield-check':'cloud-check':'user-round',17)+'<span>'+text+'</span>';
 control.setAttribute('aria-label',text);
 $('#storage').textContent=user?(syncError?'Changes not synced':saving||queued?'Saving to cloud…':'Saved to cloud'):(storageOK?'Saved on this device':'Storage unavailable · Session only');
 const alert=$('#syncalert');
 alert.hidden=!syncError;
 alert.innerHTML=syncError?'<span>'+esc(syncError)+'</span>'+btn(conflict?'resolve':'retry',conflict?'Review':'Retry','btn small'):''
}
async function flush(){
 if(!user||saving||conflict)return;
 saving=true;syncError='';renderAccount();
 try{
  while(queued){
   queued=false;
   const snapshot=ownData();
   try{
    const response=await request('profile',{account:user.key,revision,data:snapshot});
    revision=response.revision;baseCopy=snapshot
   }catch(e){
    queued=true;
    if(e.code===409&&e.current){
     try{
      const merged=mergeLocal(baseCopy,ownData(),e.current.data);
      baseCopy=structuredClone(e.current.data);revision=e.current.revision;
      profiles=merged.profiles;s=openBatch(merged.active);
      render();continue
     }catch{
      conflict=e.current;syncError='Two devices edited the same records. Review before closing.';break
     }
    }
    syncError=e.code===401||e.code===403?'Your session changed. Sign in again in a separate tab, then retry.':'Not synced. Keep this page open and retry.';break
   }
  }
 }finally{saving=false;renderAccount()}
}
function resolve(){
 if(!conflict)return;
 modal('Review unsynced changes','<p>Records also changed on another device. You can keep the version from this device or load the latest cloud copy. This choice replaces the other version for this account.</p>'+btn('loadRemote','Use cloud copy','btn'),'Use this device',()=>{
  revision=conflict.revision;baseCopy=conflict.data;conflict=null;dlg.close();queued=true;flush()
 })
}
function installCalendar(row){
 shared={...emptyCalendar(),...row?.data};calendarRev=row?.revision||0;
 Object.assign(s,calendarCopy());
 try{localStorage.setItem(key+':calendar',JSON.stringify({revision:calendarRev,data:shared}))}catch{}
}
async function publishCalendar(data,announcement=''){
 if(!user?.owner||calendarBusy)return;
 calendarBusy=true;
 if($('#submit'))$('#submit').disabled=true;
 $$('.holiday input,#regional,.holiday button,#change button,#change input,#change select').forEach(el=>el.disabled=true);
 try{
  const res=await request('calendar',{account:user.key,revision:calendarRev,data});
  installCalendar({revision:res.revision,data});
  if(announcement){
   changeDialog.close();
   if(dlg.open&&$('#daily')){
    drawDay();
    $('#error').textContent=announcement
   }else {if(dlg.open)dlg.close();tell(announcement)}
  }else{
   if(dlg.open)dlg.close();
   tell('Holidays updated for all batches.')
  }
 }catch(e){
  if(e.current)installCalendar(e.current);
  const msg=e.current?'The calendar changed. Reopen and review before trying again.':'Could not update the calendar. Please retry.';
  if(changeDialog.open){
   $('#changeError').textContent=msg;
   if(e.current)$('#changeSubmit').hidden=true
  }else if(dlg.open)error(msg);else tell(msg)
 }finally{
  calendarBusy=false;
  if($('#submit'))$('#submit').disabled=false;
  $$('#change button,#change input,#change select').forEach(el=>el.disabled=false);render()
 }
}
async function refreshShared(){
 if(!hosted||refreshing||document.hidden||calendarBusy||saving||queued)return;
 refreshing=true;
 try{
  const snapshot=revision;
  const status=await request('start');
  if(saving||queued||calendarBusy||snapshot!==revision)return;
  if((status.user?.key||'')!==(user?.key||'')){
    if(!dlg.open)location.reload();return
  }
  serverReady=true;
  googleClient=status.client;googleRev=status.configRev;
  if(dlg.open||changeDialog.open)return;
  let changed=false;
  if(status.calendar.revision>calendarRev){installCalendar(status.calendar);changed=true}
  if(user&&status.record.revision>revision){useAccount(status.record);changed=true}
  if(changed)render()
 }catch{}finally{refreshing=false}
}
window.addEventListener('online',()=>{if(queued)flush();else refreshShared()});
window.addEventListener('focus',refreshShared);
document.addEventListener('visibilitychange',refreshShared);
window.addEventListener('beforeunload',event=>{if(queued||saving||calendarBusy){event.preventDefault();event.returnValue=''}});
window.addEventListener('pageshow',e=>{if(e.persisted&&hosted)location.reload()});
setInterval(refreshShared,20000);
dlg.addEventListener('close',refreshShared);
changeDialog.addEventListener('close',refreshShared);
function pastDays(onboarding=false){
 let batch=s.batch,profile=s,answers={},defer=onboarding;
 const visible=()=>pendingDates(profile,today);
 function saveDays(){
  markDates(profile,answers,today);s=profile;defer=false;firstLogin=false;
  commit('Attendance updated')
 }
 modal('Which days were you present?',`
  <p>Choose Present or Absent for each class date. Leave a date blank if you’re unsure. You can adjust individual lectures later.</p>
  <div class="historyBatch"><span>${short(TERM_START)} – ${short(today<s.end||!s.end?today:s.end)}</span>
  ${select('dateBatch','Batch',batchOptions(),batch)}</div>
  <div id="carry"></div><div id="pastList"></div>`,'Save days',saveDays,true);
 if(onboarding){
  $('.foot [data-action="close"]').textContent='Skip for now';
  dlg.addEventListener('close',()=>{if(defer&&firstLogin){
    firstLogin=false;
    if(s.batch!==batch)s=openBatch(batch);
    save();render()
   }},{once:true})
 }
 function fill(){
  const dates=visible(),old=localData(batch);
  $('#carry').innerHTML=user&&!profile.base.t&&!Object.keys(profile.logs).length&&(Object.keys(old.logs).length||old.base.t)?
   '<p class="notice">This browser has attendance for '+batch+'. '+btn('importLocal','Use saved records','link')+'</p>':'';
  $('#carry').hidden=!$('#carry').innerHTML;
  const take=$('#carry button');
  if(take)take.onclick=()=>{profile=Object.assign(old,calendarCopy());answers={};fill();$('#carry').hidden=false;$('#carry').innerHTML='<p class="notice">Saved records selected. Choose Save days to copy them to this account.</p>'};
  $('#pastList').innerHTML=dates.length?dates.map(({date,n})=>`<div class="dayPick"><div><b>${date===today?'Today':fmt(date,{weekday:'short'})}, ${short(date)}</b><small>${plural(n,'lecture')}</small></div><div class="picks">
    ${['yes','no'].map((v,i)=>`<button type="button" aria-pressed="false" data-pick="${v}" data-day="${date}" aria-label="${i?'Absent':'Present'} on ${dated(date)}">${icon(i?'x':'check',15)}${i?'Absent':'Present'}</button>`).join('')}
  </div></div>`).join(''):'<p class="notice">There are no unmarked class dates through today.</p>';
  $$('#pastList button').forEach(el=>el.onclick=()=>{
   const {pick,day}=el.dataset;answers[day]=answers[day]===pick?'':pick;
   for(const b of el.parentElement.children)b.setAttribute('aria-pressed',String(b.dataset.pick===answers[day]))
  })
 }
 $('#dateBatch').onchange=e=>{batch=e.target.value;profile=batch===s.batch?s:openBatch(batch);answers={};fill()};
 fill()
}
function signDialog(){
 if(!serverReady){
  modal('Cloud connection unavailable','<p>Check your connection and retry to sign in. Your local attendance is still available.</p>','Retry',()=>location.reload());return
 }
 if(user){
  const canConfigure=user.owner&&user.method==='ChatGPT';
  modal(user.owner?'Owner account':'Your account',`
   <p class="notice">${icon('cloud-check',21)}${syncError?'Changes need to sync before you sign out.':'Signed in via '+user.method+'. Use this same sign-in method on your other devices.'}</p>
   ${btn('past',icon('calendar-days')+'Review unmarked dates','btn')}
   ${user.owner?'<a class="btn" id="manageCalendar" href="#holidays">'+icon('palmtree')+'Manage shared holidays</a>'+btn('cancelClass',icon('ban')+'Cancel a lecture','btn'):''}
   ${canConfigure?btn('googleSettings',icon('settings-2')+(googleClient?'Google sign-in settings':'Set up Google sign-in'),'btn'):''}
   ${user.owner&&!canConfigure?'<p>Use your owner ChatGPT sign-in to change Google settings.</p>':''}
   <p class="note">Sign out when using a shared device. Guest marks stay in this browser.</p>`,'Sign out',async()=>{
    if(saving||queued)return error('Wait for sync or retry first.');
    if(user.method==='Google'){
     try{await request('google/logout',{});location.replace('/')}catch{error('Could not sign out. Try again.')}
    }else window.top.location.href='/signout-with-chatgpt?return_to=%2F'
   });
   if($('#manageCalendar'))$('#manageCalendar').onclick=()=>dlg.close();return
 }
 modal('Sync your attendance',`
  <p>Sign in to sync attendance across devices. Attendly uses your account ID to find your records and checks your email for owner access.</p>
  ${googleClient?'<div id="googleButton">Loading Google sign-in…</div>':''}
  <a class="btn loginlink" target="_top" href="/signin-with-chatgpt?return_to=%2F">${icon('cloud',19)} Continue with ChatGPT</a>
  <p class="note">${googleClient?'Google and ChatGPT sign-ins keep separate records.':'You can choose Continue with Google on the ChatGPT sign-in screen.'} As a guest, your marks stay on this browser.</p>
  <div class="policies">${$('footer .policies').innerHTML}</div>`,'Continue as guest',()=>dlg.close());
 $('.foot [data-action="close"]').hidden=true;
 if(googleClient)loadGoogle()
}
function googleSettings(){
 if(!user?.owner||user.method!=='ChatGPT')return;
 modal('Set up Google sign-in',`
 <p>In <a target="_blank" rel="noopener" class="link" href="https://console.cloud.google.com/auth/clients">Google Cloud Console</a>, create a Web application client for an external audience. Add this exact authorised JavaScript origin.</p>
 <code class="origin">${esc(location.origin)}</code>
 ${input('googleId','Web client ID',googleClient,'required maxlength="235" placeholder="…apps.googleusercontent.com"','text')}
 <p class="note">Use only the public client ID. Keep the client secret private. Students need to be allowed by your Google consent settings.</p>
 <p class="note">This enables Google for everyone. Existing ChatGPT sign-ins keep their own records. Changing the client signs out existing Google sessions.</p>`,'Save client ID',async()=>{
  const value=$('#googleId').value.trim();
  if(!/^\d{4,30}-[\w-]{8,160}\.apps\.googleusercontent\.com$/.test(value))return error('Enter a valid public client ID.');
  $('#submit').disabled=true;
  try{
   const res=await request('google/config',{account:user.key,revision:googleRev,data:value});googleRev=res.revision;googleClient=value;
   dlg.close();tell('Google sign-in configured. Test it in a private browser window.')
  }catch(e){error('Could not save. Reload and check the client ID.')}finally{if($('#submit'))$('#submit').disabled=false}
 })
}
async function loadGoogle(){
 const container=$('#googleButton');
 try{
  const {nonce}=await request('google/challenge',{});
  if(!window.google?.accounts?.id)await new Promise((resolve,reject)=>{
   const lib=document.createElement('script');lib.src='https://accounts.google.com/gsi/client';lib.async=true;lib.onload=resolve;lib.onerror=reject;document.head.append(lib)
  });
  if(!dlg.open||!container.isConnected)return;
  container.textContent='';
  google.accounts.id.initialize({client_id:googleClient,nonce,auto_select:false,callback:async response=>{
    try{await request('google/login',{credential:response.credential});location.replace('/')}
    catch{container.textContent='Google could not verify sign-in. Reopen this window to retry.'}
  }});
  google.accounts.id.renderButton(container,{type:'standard',size:'large',theme:'outline',text:'signin_with',width:Math.min(380,Math.floor(container.clientWidth))})
 }catch{container.textContent='Google sign-in is unavailable. Please try again later.'}
}
Object.assign(actions,{
 account:signDialog,googleSettings,past:()=>pastDays(false),simulate:()=>{tryPlan=true;renderForecast()},
 retry:()=>flush(),resolve,loadRemote:()=>{useAccount(conflict);conflict=null;queued=false;syncError='';dlg.close();render()}
});
async function start(){
 if(!hosted)for(const a of $$('.policies a'))a.href='https://attendly-planner-r7m3.ovoidfield32.chatgpt.site'+a.getAttribute('href');
 app.innerHTML='<div class="loading">Opening your timetable…</div>';
 $('#profile').disabled=true;
 if(hosted){
  try{
   const result=await request('start');user=result.user;googleClient=result.client;googleRev=result.configRev;serverReady=true;
   installCalendar(result.calendar);firstLogin=!!user&&!result.record.data;
   if(user)useAccount(result.record)
  }catch{
   try{const cache=JSON.parse(localStorage.getItem(key+':calendar'));if(cache)installCalendar(cache)}catch{}
   tell('Cloud unavailable. You’re using the local guest view.')
  }
 }
 if(!user)s=openBatch();
 $('#profile').disabled=false;render();
 if(firstLogin)pastDays(true)
}
start();
