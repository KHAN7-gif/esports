import {apply,teams,playerName,registrationLimit} from './engine.mjs';
async function authorized(req,env){
 const token=req.headers.get('Authorization');
 if(!token||!env.ADMIN_KEY||env.ADMIN_KEY.length<32)return false;
 const enc=new TextEncoder();
 const [a,b]=await Promise.all([token,'Bearer '+env.ADMIN_KEY].map(x=>crypto.subtle.digest('SHA-256',enc.encode(x))));
 return crypto.subtle.timingSafeEqual(a,b);
}
async function current(db){
 const r=await db.prepare('SELECT rev,payload FROM tournament WHERE id=1').first();
 if(!r)throw Error('Missing initial state');
 return {...JSON.parse(r.payload),rev:r.rev};
}
export default {async fetch(req,env){
 const origin=req.headers.get('Origin'), allowed=env.PUBLIC_ORIGIN;
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
 if(origin&&origin===allowed){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type, Authorization'};
 const res=(x,status=200)=>new Response(JSON.stringify(x),{status,headers});
 if(origin&&origin!==allowed)return res({error:'Asal permintaan tidak dibenarkan.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 const path=new URL(req.url).pathname;
 try{
  if(req.method==='GET'&&path==='/state'){const [state,count]=await Promise.all([current(env.DB),env.DB.prepare('SELECT COUNT(*) AS total FROM registrations').first()]);return res({...state,registrationCount:count.total});}
  if(req.method==='GET'&&path==='/session')return await authorized(req,env)?res({ok:true}):res({error:'Kunci admin tidak sah.'},401);
  if(req.method==='GET'&&path==='/players'){
   if(!await authorized(req,env))return res({error:'Akses admin diperlukan.'},401);
   const x=await env.DB.prepare('SELECT id,name,team FROM registrations ORDER BY created,id LIMIT 1000').all();
   return res(x.results);
  }
  if(req.method!=='POST')return res({error:'Halaman tidak dijumpai.'},404);
  if(origin!==allowed||!allowed)return res({error:'Gunakan laman kejohanan.'},403);
  if(!['/score','/register','/assign'].includes(path))return res({error:'Halaman tidak dijumpai.'},404);
  if(path!=='/register'&&!await authorized(req,env))return res({error:'Akses admin diperlukan.'},401);
  if(!req.headers.get('Content-Type')?.startsWith('application/json'))return res({error:'Format permintaan tidak sah.'},415);
  // Stop reading at the body cap, even for a streamed request.
  if(!req.body)return res({error:'Data diperlukan.'},400);
  const reader=req.body.getReader(), decoder=new TextDecoder();let raw='',size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return res({error:'Permintaan terlalu besar.'},413)}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();
  let body;try{body=JSON.parse(raw);if(!body||typeof body!=='object')throw Error()}catch{return res({error:'Data tidak sah.'},400)}
  if(path==='/register'){
   if(env.REGISTRATION_OPEN!=='true')return res({error:'Pendaftaran belum dibuka.'},403);
   let name;try{name=playerName(body.name)}catch(e){return res({error:e.message},400)}
   const id=crypto.randomUUID();
   const x=await env.DB.prepare('INSERT INTO registrations (id,name,created) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM registrations)<?').bind(id,name,Date.now(),registrationLimit).run();
   return x.meta.changes===1?res({ok:true},201):res({error:'Pendaftaran penuh.'},409);
  }
  if(path==='/assign'){
   if(typeof body.id!=='string'||body.id.length>80||!(body.team===null||teams.includes(body.team)))return res({error:'Pemain atau pasukan tidak sah.'},400);
   const x=await env.DB.prepare('UPDATE registrations SET team=? WHERE id=?').bind(body.team,body.id).run();
   return x.meta.changes===1?res({ok:true}):res({error:'Pendaftaran tidak ditemui.'},404);
  }
  const state=await current(env.DB);
  const conflict=()=>res({error:'Keputusan baru disimpan oleh admin lain. Buka semula tab Admin sebelum mencuba lagi.'},409);
  if(body.rev!==state.rev)return conflict();
  let next;try{next=apply(state,body)}catch(e){return res({error:e.message},400)}
  const x=await env.DB.prepare('UPDATE tournament SET rev=rev+1,payload=? WHERE id=1 AND rev=?').bind(JSON.stringify(next),state.rev).run();
  return x.meta.changes===1?res({...next,rev:state.rev+1}):conflict();
 }catch{return res({error:'Pelayan tidak dapat memproses permintaan.'},500)}
}};
