import {groups,fixtures,rounds,standings,bracket,bracketLabels,apply,teams,playerName,registrationLimit,makeDemo} from './engine.mjs?v=demo1';
import {API} from './config.mjs';
const v=document.querySelector('#view'),notice=document.querySelector('#notice'), key='bola16-demo-v1';
let previewUnlocked=false, beforeDemo=null;
const demoLock=key+'-admin-lock';
const demoIsSet=()=>Boolean(localStorage.getItem(demoLock));
const adminOpen=()=>API?Boolean(adminKey):previewUnlocked;
async function demoHash(value,salt){
 const enc=new TextEncoder(),base=await crypto.subtle.importKey('raw',enc.encode(value),'PBKDF2',false,['deriveBits']);
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:120000,hash:'SHA-256'},base,256);
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
let players=[],data={s:{},order:{},rev:0}, tab='groups', adminKey='', busy=false, ready=!API;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function info(x){notice.textContent=x}
function score(r){return r?`${r.h}–${r.a}${r.ph!=null?` <small>(P ${r.ph}–${r.pa})</small>`:''}`:'—'}
const label=id=>data.names?.[id]||id;
const roundName=id=>id[0]==='Q'?'Suku Akhir '+id[1]:id[0]==='S'?'Separuh Akhir '+id[1]:'Final';
function match(id,p){return `<div class="matchline">${bracketLabels[id]?`<div class="dim round-label">${roundName(id)}</div>`:''}<div class="match"><span>${esc(p[0]?label(p[0]):bracketLabels[id]?.[0])}</span><span class="score">${score(data.s[id])}</span><span>${esc(p[1]?label(p[1]):bracketLabels[id]?.[1])}</span></div></div>`}
function teamEditor(g){
 return `<details class="team-editor"><summary>Edit nama pasukan</summary>${teams.filter(id=>id[0]===g).map(id=>`<form class="team-form" data-team="${id}"><label for="team-${id}">${id}</label><input id="team-${id}" type="text" name="name" maxlength="40" placeholder="Nama pasukan" value="${esc(data.names?.[id])}"><button>Simpan</button></form>`).join('')}</details>`;
}
function form(id,p){if(!p.every(Boolean))return match(id,p);const r=data.s[id];return `<div class="adminrow"><b>${bracketLabels[id]?roundName(id):id} · ${esc(p.map(label).join(' vs '))}</b><form data-id="${id}"><input type="number" name="h" min="0" max="99" required aria-label="Gol ${p[0]}" value="${r?.h??''}"><span>:</span><input type="number" name="a" min="0" max="99" required aria-label="Gol ${p[1]}" value="${r?.a??''}">${fixtures[id]?'':`<span class="dim">Penalti (jika seri)</span><input type="number" name="ph" min="0" max="99" aria-label="Penalti ${p[0]}" value="${r?.ph??''}"><input type="number" name="pa" min="0" max="99" aria-label="Penalti ${p[1]}" value="${r?.pa??''}">`}<button class="primary">Simpan</button>${r?'<button type="button" data-clear>Padam skor</button>':''}</form></div>`}
const count=()=> beforeDemo ? players.length : API ? (data.registrationCount??null) : demoPlayers().length;
const demoPlayers=()=>{try{return JSON.parse(localStorage.getItem(key+'-players')||'[]')}catch{return []}};
const countText=()=>`${count()??'—'}/${registrationLimit}`;
function syncRegistration(){
 const n=document.getElementById('registration-count');
 if(n)n.textContent='Pendaftaran: '+countText();
 const btn=document.querySelector('#registration button');
 if(btn){const full=count()>=registrationLimit;btn.disabled=full||(!ready&&!beforeDemo);btn.textContent=full?'Pendaftaran penuh':'Daftar'}
}
function roster(){
 return `<section class="card roster"><h2>Pendaftaran Pemain · ${players.length}/${registrationLimit}</h2><p class="dim">Nama hanya untuk admin. Tetapkan pasukan secara manual.</p><button id="refresh-players">Muat semula senarai</button>${players.length ? players.map(p=>`<div class="adminrow person"><b>${esc(p.name)}</b><form data-player="${esc(p.id)}"><select name="team" aria-label="Pasukan ${esc(p.name)}"><option value="">Belum ditetapkan</option>${teams.map(t=>`<option ${t===p.team?'selected':''} value="${t}">${t}${data.names?.[t]?` · ${esc(data.names[t])}`:''}</option>`).join('')}</select><button>Simpan</button></form></div>`).join('') : '<p class="dim">Belum ada pendaftaran.</p>'}</section>`
}
function render(){
 const banner=document.getElementById('demo-banner');if(banner)banner.hidden=!beforeDemo;
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 const b=bracket(data.s,data.order);
 if(tab==='groups')v.innerHTML=`<div class="grid">${groups.map(g=>{const t=standings(g,data.s), rows=data.order[g]?.map(id=>t.find(x=>x.id===id))||t;const n=t.reduce((a,x)=>a+x.p,0)/2;return `<section class="card"><h2>Kumpulan ${g} <small class="dim">· ${n}/6</small></h2><table><thead><tr><th>Pasukan</th><th>Main</th><th>M</th><th>S</th><th>K</th><th>PG</th><th>Mata</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td class="${n===6&&i<2&&b && Object.values(b).slice(0,4).some(p=>p.includes(x.id))?'qual':''}">${esc(label(x.id))}</td><td>${x.p}</td><td>${x.w}</td><td>${x.d}</td><td>${x.l}</td><td>${x.gd}</td><td><strong>${x.pts}</strong></td></tr>`).join('')}</tbody></table><details><summary>Jadual & keputusan</summary>${Object.entries(fixtures).filter(([id])=>id[0]===g).map(([id,p])=>match(id,p)).join('')}</details></section>`}).join('')}</div><p class="dim">Menang 3 mata, seri 1. Susunan: mata, perbezaan gol (PG), gol dijaringkan. Jika masih seri, kedudukan kelayakan menunggu keputusan rasmi admin.</p>`;
 else if(tab==='bracket')v.innerHTML=`${b.champion?`<p class="card"><strong>🏆 Juara: ${esc(label(b.champion))}</strong></p>`:''}<div class="grid">${rounds.map((r,i)=>`<section class="card"><h2>${['Suku akhir','Separuh akhir','Final'][i]}</h2>${r.map(id=>match(id,b[id])).join('')}</section>`).join('')}</div>`;
 else if(tab==='register')v.innerHTML='<section class="card"><h2>Daftar Pemain</h2><div class="reg-count" id="registration-count" aria-live="polite"></div><p>Isi nama sahaja. Admin akan tetapkan pasukan anda.</p>'+(API?'':'<p class="dim">Mod ujian: guna nama contoh. Pendaftaran sebenar belum dibuka.</p>')+'<form id="registration"><label for="player">Nama</label><input id="player" name="name" type="text" autocomplete="name" maxlength="60" required><button class="primary">Daftar</button></form></section>';
 else if(!adminOpen()){
  const create=!API&&!demoIsSet();
  v.innerHTML=`<section class="card"><h2>${create?'Tetapkan kata laluan admin':'Akses Admin'}</h2>${API?'':'<p class="dim">Kunci ujian untuk pelayar ini sahaja, bukan perlindungan laman live.</p>'}<form id="login"><label for="secret">${API?'Kunci admin':'Kata laluan'}</label><input id="secret" type="password" autocomplete="${create?'new-password':'current-password'}" ${create?'minlength="8" ':''}required><button class="primary">${create?'Tetapkan':'Masuk'}</button></form></section>`;
 }
 else v.innerHTML=`${roster()}<p class="dim">${beforeDemo?'Skor demo tidak diterbitkan.':API?'Skor rasmi dikongsi dengan semua penonton.':'Mod ujian: skor hanya disimpan dalam pelayar ini.'}</p><div class="bar"><button id="toggle-demo" class="primary">${beforeDemo?"Keluar Mod Demo":"Mula Mod Demo"}</button><button id="logout">Keluar admin</button></div><div class="grid">${groups.map(g=>`<section class="card"><h2>Kumpulan ${g}</h2>${teamEditor(g)}${Object.entries(fixtures).filter(([id])=>id[0]===g).map(([id,p])=>form(id,p)).join('')}${Object.keys(fixtures).filter(id=>id[0]===g).every(id=>data.s[id])?`<details><summary>Pecah seri rasmi</summary><form data-group="${g}"><label>Susunan pasukan (contoh: ${g}2 ${g}1 ${g}3 ${g}4)<input name="order" type="text" required value="${esc((data.order[g]||[]).join(' '))}"></label><button>Simpan</button></form></details>`:''}</section>`).join('')}</div><div class="bar"></div><div class="grid">${rounds.map((r,i)=>`<section class="card"><h2>${['Suku akhir','Separuh akhir','Final'][i]}</h2>${r.map(id=>form(id,b[id])).join('')}</section>`).join('')}</div>`;
 if(tab==='register')syncRegistration();
}
async function request(path,opt){const r=await fetch(API+path,{cache:'no-store',...opt});const json=await r.json();if(!r.ok)throw Error(json.error||'Sambungan gagal.');return json}
async function refresh(){if(beforeDemo)return;if(!API){try{data=JSON.parse(localStorage.getItem(key))||data}catch{};return}const fresh=await request('/state');if(!beforeDemo){data=fresh;ready=true}}
async function save(op){
 if(busy||(!ready&&!beforeDemo)||!adminOpen())return;busy=true;
 try{
  const next=apply(data,op);
  const removed=rounds.flat().filter(id=>id!==op.id&&data.s[id]&&!next.s[id]);if(removed.length&&!confirm('Skor kalah mati yang terkesan akan dipadam: '+removed.join(', ')+'. Teruskan?'))return;
  if(beforeDemo)data={...next,rev:data.rev+1};
  else if(API)data=await request('/score',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+adminKey},body:JSON.stringify({...op,rev:data.rev})});
  else{data={...next,rev:data.rev+1};localStorage.setItem(key,JSON.stringify(data))}
  render();if(op.kind==='team'){const d=document.getElementById('team-'+op.id)?.closest('details');if(d)d.open=true}info(beforeDemo?'Skor demo disimpan untuk sesi ini sahaja.':API?'Disimpan pada pelayan.':'Disimpan dalam mod ujian.');
 }catch(e){info(e.message)}finally{busy=false}
}
const privateHeaders=()=>({Authorization:'Bearer '+adminKey});
async function loadPlayers(){if(beforeDemo)return;const fresh=API?await request('/players',{headers:privateHeaders()}):demoPlayers();if(!beforeDemo)players=fresh}
async function playerSave(f){
 if(busy||(f.id!=='registration'&&!adminOpen()))return;busy=true;
 try{
  const fd=new FormData(f), isReg=f.id==='registration';
  const op=isReg?{name:playerName(fd.get('name'))}:{id:f.dataset.player,team:fd.get('team')||null};
  if(beforeDemo){if(isReg){if(players.length>=registrationLimit)throw Error('Pendaftaran penuh.');players.push({...op,id:'demo-new-'+crypto.randomUUID(),team:null})}else{const p=players.find(p=>p.id===op.id);if(p)p.team=op.team}}
  else if(API)await request(isReg?'/register':'/assign',{method:'POST',headers:{'Content-Type':'application/json',...(isReg?{}:privateHeaders())},body:JSON.stringify(op)});
  else{await loadPlayers();if(isReg){if(players.length>=registrationLimit)throw Error('Pendaftaran penuh.');players.push({...op,id:crypto.randomUUID(),team:null})}else{const p=players.find(p=>p.id===op.id);if(p)p.team=op.team}localStorage.setItem(key+'-players',JSON.stringify(players))}
  if(isReg){f.reset();if(API)try{await refresh()}catch{}syncRegistration();info(beforeDemo?'Nama contoh ditambah dalam Mod Demo.':API?'Pendaftaran diterima. Tunggu admin tetapkan pasukan.':'Pendaftaran ujian disimpan dalam pelayar ini sahaja.')}
  else{await loadPlayers();render();info('Pasukan pemain dikemas kini.')}
 }catch(e){info(e.message)}finally{busy=false}
}
document.querySelector('nav').onclick=async e=>{if(!e.target.dataset.tab)return;tab=e.target.dataset.tab;render();try{if(tab==='admin'){if(adminOpen()){await refresh();await loadPlayers();if(tab==='admin')render()}}else{await refresh();if(tab==='groups'||tab==='bracket')render();else if(tab==='register')syncRegistration()}}catch(e){info(e.message)}};
function exitDemo(){if(!beforeDemo)return;({data,players}=beforeDemo);beforeDemo=null}
v.onclick=async e=>{if(e.target.id==='toggle-demo'&&adminOpen()&&!busy){
 if(beforeDemo){exitDemo();render();info('Mod Demo ditutup. Rekod asal tidak berubah.');return}
 const sample=makeDemo();beforeDemo={data,players};data=sample.state;players=sample.players;render();info('Mod Demo aktif. Semua perubahan hanya untuk sesi ini.');return
}if(e.target.id==='refresh-players')try{await loadPlayers();if(tab==='admin')render()}catch(e){info(e.message)}if(e.target.id==='logout'){if(busy)return;exitDemo();adminKey='';previewUnlocked=false;players=[];render();info('Admin dikunci.')}if(e.target.hasAttribute('data-clear')&&confirm('Padam skor perlawanan ini?'))save({kind:'score',id:e.target.form.dataset.id,score:null})};
v.onsubmit=async e=>{e.preventDefault();const f=e.target;
 if(f.id==='registration'||f.dataset.player){await playerSave(f);return}
 if(f.id==='login'){
  if(busy)return;busy=true;
  const k=f.querySelector('input').value;
  try{
   if(API){
    await request('/session',{headers:{Authorization:'Bearer '+k}});
    await refresh();adminKey=k;
   }else{
    if(!crypto.subtle)throw Error('Buka pratonton dalam pelayar seperti Safari atau Chrome untuk menggunakan kunci ujian.');
    const existing=localStorage.getItem(demoLock);
    if(!existing){
     if(k.length<8)throw Error('Guna sekurang-kurangnya 8 aksara.');
     const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
     localStorage.setItem(demoLock,JSON.stringify({salt,hash:await demoHash(k,salt)}));
    }else{
     const {salt,hash}=JSON.parse(existing);
     if(await demoHash(k,salt)!==hash)throw Error('Kata laluan tidak sepadan.');
    }
    previewUnlocked=true;
   }
   await loadPlayers();if(tab==='admin')render();info(API?'Akses admin disahkan.':'Akses admin ujian dibuka.');
  }catch(e){info(e.message)}finally{busy=false}return;
 }
 const fd=new FormData(f);if(f.dataset.team){save({kind:'team',id:f.dataset.team,name:fd.get('name')});return}if(f.dataset.group){save({kind:'order',g:f.dataset.group,order:fd.get('order').trim().toUpperCase().split(/[ ,]+/)});return}
 const n=k=>fd.get(k)==null||fd.get(k)===''?null:Number(fd.get(k));save({kind:'score',id:f.dataset.id,score:{h:n('h'),a:n('a'),ph:n('ph'),pa:n('pa')}})
};
try{await refresh();info(API?'Keputusan awam · dikemas kini automatik.':'Pratonton sahaja · nama dan skor ujian disimpan pada pelayar ini.')}catch(e){info('Belum dapat memuatkan keputusan: '+e.message)}render();
if(API)setInterval(async()=>{if(tab==='admin')return;try{const prev=data.rev;await refresh();if((tab==='groups'||tab==='bracket')&&prev!==data.rev)render();else if(tab==='register')syncRegistration()}catch{info('Sambungan terputus. Paparan menunjukkan data terakhir.')}},15000);
