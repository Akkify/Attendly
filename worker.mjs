import {createRemoteJWKSet,jwtVerify} from 'jose';
const GOOGLE_KEYS=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const SESSION='__Host-attendly_session',CHALLENGE='__Host-attendly_challenge';
const json=(data,status=200,cookies=[])=>{
 const headers=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'});
 for(const c of cookies)headers.append('Set-Cookie',c);
 return new Response(JSON.stringify(data),{status,headers})
};
function cookie(req,key){
 const value=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(key+'='));
 return value?.slice(key.length+1)||''
}
const setCookie=(name,value,seconds)=>name+'='+value+'; Path=/; Max-Age='+seconds+'; HttpOnly; Secure; SameSite=Lax';
const random=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','');
async function digest(v){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
}
const rowDefault=()=>({revision:0,data:null});
async function read(db,table,id){
 const query=table==='profile'?'SELECT revision,payload FROM attendly_profiles WHERE user_id=?':'SELECT revision,payload FROM attendly_settings WHERE name=?';
 const row=await db.prepare(query).bind(id).first();
 return row?{revision:row.revision,data:JSON.parse(row.payload)}:rowDefault()
}
async function write(db,table,id,revision,data){
 const profile=table==='profile';
 const sql=revision===0?
  (profile?'INSERT OR IGNORE INTO attendly_profiles (user_id,revision,payload,updated) VALUES (?,1,?,?) RETURNING revision':
  'INSERT OR IGNORE INTO attendly_settings (name,revision,payload,updated) VALUES (?,1,?,?) RETURNING revision'):
  (profile?'UPDATE attendly_profiles SET revision=revision+1,payload=?,updated=? WHERE user_id=? AND revision=? RETURNING revision':
  'UPDATE attendly_settings SET revision=revision+1,payload=?,updated=? WHERE name=? AND revision=? RETURNING revision');
 const payload=JSON.stringify(data),now=Date.now();
 const args=revision===0?[id,payload,now]:[payload,now,id,revision];
 const row=await db.prepare(sql).bind(...args).first();
 if(!row)return json({error:'Updated on another device',current:await read(db,table,id)},409);
 return json({revision:row.revision})
}
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const num=(n,hi=500000,lo=0)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const date=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&v>='2026-12-21'&&v<='2039-12-31'&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const byDate=(o,check)=>object(o)&&Object.keys(o).length<=1500&&Object.entries(o).every(([d,v])=>date(d)&&check(v,d));
const plain=(v,n=70)=>typeof v==='string'&&v.length<=n&&!/[<>\u0000-\u001f]/.test(v);
const batch=b=>typeof b==='string'&&/^[EFGH](9|10|11)$/.test(b);
const courses=new Set(['FFE','FFE/MDS','ADSA','DIS','DM','IPSE','ICSR','Open Elective','ADSAL','DISL','PBL','CDC','DM TUT','FFE TUT']);
function calendarOK(o){
 return object(o)&&Object.keys(o).every(k=>['stateHols','extra','overrides','cancellations'].includes(k))&&
 typeof o.stateHols==='boolean'&&byDate(o.extra,x=>plain(x,65)&&x.trim().length>0)&&byDate(o.overrides,x=>typeof x==='boolean')&&
 (o.cancellations===undefined||byDate(o.cancellations,day=>object(day)&&Object.entries(day).every(
  ([key,name])=>/^[EFGH](9|10|11):[0-5]$/.test(key)&&courses.has(name))))
}
const validRow=r=>object(r)&&plain(r.name,32)&&plain(r.room,20)&&plain(r.start,5)&&plain(r.end,5)&&
 /^\d\d:\d\d$/.test(r.start)&&/^\d\d:\d\d$/.test(r.end)&&['Practical','Lecture','Tutorial'].includes(r.kind)&&num(r.units,2,1)&&num(r.slot,5)&&
 ['yes','no','cancelled',''].includes(r.mark);
const validCount=v=>object(v)&&num(v.t)&&num(v.a,v.t);
function validLog(e){
 if(!validCount(e)||!batch(e.batch)||!num(e.t,40))return false;
 if(!e.rows)return !e.cancelled&&(e.lab===undefined||num(e.lab,2,1));
 if(!Array.isArray(e.rows)||e.rows.length>8||!e.rows.every(validRow))return false;
 const sum=mark=>e.rows.reduce((n,r)=>n+(r.mark===mark?r.units:0),0);
 return sum('yes')===e.a&&sum('no')+e.a===e.t&&e.rows.filter(r=>r.mark==='cancelled').length===(e.cancelled||0)
}
function accountOK(data){
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
 if(!object(data)||!batch(data.active)||!object(data.profiles)||!data.profiles[data.active])return false;
 return Object.entries(data.profiles).every(([b,p])=>batch(b)&&object(p)&&p.batch===b&&p.version===1&&num(p.lab,2,1)&&num(p.target,99,1)&&
  validCount(p.base)&&(!p.base.through||date(p.base.through))&&(!p.base.parts||Array.isArray(p.base.parts)&&p.base.parts.length===13&&p.base.parts.every(r=>Array.isArray(r)&&num(r[0],r[1])&&num(r[1])))&&
  !p.demo&&!('extra' in p)&&!('overrides' in p)&&!('stateHols' in p)&&!('cancellations' in p)&&num(p.plan,520,1)&&(!p.end||date(p.end))&&
  byDate(p.logs,(v,d)=>d<=today&&validLog(v))&&byDate(p.exceptions,v=>num(v,5,1))&&byDate(p.planned,v=>num(v,40)))
}
const isOwner=(env,email)=>Boolean(env.ATTENDLY_OWNER_EMAIL&&email&&email.trim().toLowerCase()===env.ATTENDLY_OWNER_EMAIL.toLowerCase());
async function identify(req,env,client){
 const value=cookie(req,SESSION);
 if(value&&client){
  const row=await env.DB.prepare('SELECT user_id,owner FROM attendly_sessions WHERE token_hash=? AND client_id=? AND expires>?').bind(await digest(value),client,Date.now()).first();
  if(row)return {key:row.user_id,owner:!!row.owner,method:'Google'}
 }
 // These identity headers are provided by the Sites gateway, never by app forms.
 const id=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email');
 if(!id||!email)return null;
 return {key:'s:'+await digest('sites/'+id),owner:isOwner(env,email),method:'ChatGPT'}
}
async function login(req,env,config,data){
 const nonce=cookie(req,CHALLENGE);
 if(!config||!nonce||typeof data.credential!=='string'||data.credential.length>12000)return json({error:'Restart Google sign-in.'},400);
 let claims;
 try{
  const result=await jwtVerify(data.credential,GOOGLE_KEYS,{issuer:['https://accounts.google.com','accounts.google.com'],audience:config,algorithms:['RS256'],requiredClaims:['exp','iat','sub','nonce'],maxTokenAge:600,clockTolerance:10});
  claims=result.payload;
  if(claims.nonce!==nonce||!claims.sub||claims.email_verified!==true||typeof claims.email!=='string'||claims.azp&&claims.azp!==config)throw Error()
 }catch{return json({error:'Could not verify this Google sign-in. Try again.'},401)}
 const key='g:'+await digest('google/'+claims.sub);
 const token=random(),duration=30*86400;
 const owner=claims.email.toLowerCase().endsWith('@gmail.com')&&isOwner(env,claims.email);
 await env.DB.batch([
  env.DB.prepare('DELETE FROM attendly_sessions WHERE expires<=?').bind(Date.now()),
  env.DB.prepare('INSERT INTO attendly_sessions(token_hash,user_id,owner,client_id,expires) VALUES(?,?,?,?,?)').bind(await digest(token),key,owner?1:0,config,Date.now()+1000*duration)
 ]);
 return json({ok:true},200,[setCookie(SESSION,token,duration),setCookie(CHALLENGE,'',0)])
}
export async function api(req,env){
 const url=new URL(req.url),route=url.pathname,db=env.DB,method=req.method;
 if(method==='GET'&&route==='/api/calendar')return json(await read(db,'settings','calendar'));
 if(method!=='GET'&&method!=='POST')return json({error:'Unsupported request'},405);
 let body={};
 if(method==='POST'){
  if(req.headers.get('origin')!==url.origin||req.headers.get('x-attendly')!=='1'||!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid origin'},403);
  if(Number(req.headers.get('content-length'))>1048576)return json({error:'Record too large'},413);
  const text=await req.text();if(text.length>1048576)return json({error:'Record too large'},413);
  try{body=JSON.parse(text);if(!object(body))throw Error()}catch{return json({error:'Invalid request'},400)}
 }
 const config=await read(db,'settings','google'),client=config.data||env.GOOGLE_CLIENT_ID||'';
 if(method==='POST'&&route==='/api/google/login')return login(req,env,client,body);
 if(method==='POST'&&route==='/api/google/challenge'&&client){
  const nonce=random();return json({nonce},200,[setCookie(CHALLENGE,nonce,600)])
 }
 if(method==='POST'&&route==='/api/google/logout'){
  const token=cookie(req,SESSION);if(token)await db.prepare('DELETE FROM attendly_sessions WHERE token_hash=?').bind(await digest(token)).run();
  return json({ok:true},200,[setCookie(SESSION,'',0),setCookie(CHALLENGE,'',0)])
 }
 const user=await identify(req,env,client);
 if(method==='GET'&&route==='/api/start'){
  const [calendar,record]=await Promise.all([read(db,'settings','calendar'),user?read(db,'profile',user.key):rowDefault()]);
  return json({calendar,record,client,user,configRev:config.revision})
 }
 if(!user)return json({error:'Sign in first.'},401);
 if(method!=='POST'||body.account!==user.key)return json({error:'Sign in again.'},403);
 if(!num(body.revision,2147483647))return json({error:'Invalid revision'},400);
 if(route==='/api/profile'){
  if(!accountOK(body.data))return json({error:'Check the dates and counts.'},400);
  return write(db,'profile',user.key,body.revision,body.data)
 }
 if(!user.owner)return json({error:'Only the site owner can make this change.'},403);
 if(route==='/api/calendar'){
  if(!calendarOK(body.data))return json({error:'Invalid calendar change.'},400);
  // An older tab that edits a holiday must not erase shared cancellations.
  if(body.data.cancellations===undefined){
   const previous=await read(db,'settings','calendar');
   if(previous.data?.cancellations)body.data.cancellations=previous.data.cancellations
  }
  return write(db,'settings','calendar',body.revision,body.data)
 }
 if(route==='/api/google/config'&&user.method==='ChatGPT'){
  if(typeof body.data!=='string'||!/^\d{4,30}-[a-zA-Z0-9_-]{8,160}\.apps\.googleusercontent\.com$/.test(body.data))return json({error:'Enter the public web client ID.'},400);
  return write(db,'settings','google',body.revision,body.data)
 }
 return json({error:'Unknown route'},404)
}
export default {async fetch(request,env){
 try{
  const path=new URL(request.url).pathname;
  if(path==='/version.json'&&request.method==='GET')return json({revision:ATTENDLY_REVISION});
  if(path.startsWith('/api/'))return await api(request,env);
  const route=path.replace(/\/$/,'')||'/';
  const content=route==='/'||route==='/index.html'?ATTENDLY_HTML:
    ['/privacy','/privacy-policy','/privacy.html'].includes(route)?ATTENDLY_PRIVACY:
    ['/terms','/terms-of-service','/terms.html'].includes(route)?ATTENDLY_TERMS:null;
  if(content&&['GET','HEAD'].includes(request.method))return new Response(request.method==='HEAD'?null:content,{headers:{
   'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff','Cross-Origin-Opener-Policy':'same-origin-allow-popups',
   'Content-Security-Policy':"default-src 'self'; script-src 'self' 'sha256-ATTENDLY_HASH' https://accounts.google.com/gsi/client; style-src 'unsafe-inline' https://accounts.google.com/gsi/style; font-src data:; img-src 'self' data: https://*.googleusercontent.com https://accounts.google.com; frame-src https://accounts.google.com; connect-src 'self' https://accounts.google.com; base-uri 'none'; object-src 'none'; form-action 'self'"
  }});
  return new Response('Not found',{status:404})
 }catch{return json({error:'Service unavailable. Please try again.'},503)}
}};
