export const groups=['A','B','C','D'];
export const fixtures=Object.fromEntries(groups.flatMap(g=>[[1,2],[3,4],[1,3],[2,4],[1,4],[2,3]].map(([a,b],i)=>[g+(i+1),[g+a,g+b]])));
export const rounds=[['Q1','Q2','Q3','Q4'],['S1','S2'],['F']];
export const ids=[...Object.keys(fixtures),...rounds.flat()];
export function standings(g,s){
 const t=Object.fromEntries([1,2,3,4].map(i=>[g+i,{id:g+i,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
 for(const [id,[a,b]] of Object.entries(fixtures)){const r=s[id];if(id[0]!==g||!r)continue;for(const [x,gf,ga] of [[a,r.h,r.a],[b,r.a,r.h]]){const v=t[x];v.p++;v.gf+=gf;v.ga+=ga;v.w+=+(gf>ga);v.d+=+(gf===ga);v.l+=+(gf<ga);v.pts+=gf>ga?3:gf===ga?1:0}}
 return Object.values(t).map(v=>({...v,gd:v.gf-v.ga})).sort((a,b)=>b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.id.localeCompare(b.id));
}
const quarterPaths={Q1:['A1','B2'],Q2:['C1','D2'],Q3:['B1','A2'],Q4:['D1','C2']};
export const bracketLabels=Object.fromEntries([
 ...Object.entries(quarterPaths).map(([id,paths])=>[id,paths.map(p=>(p[1]==='1'?'Johan ':'Naib Johan ')+p[0])]),
 ['S1',['Pemenang Suku 1','Pemenang Suku 2']],['S2',['Pemenang Suku 3','Pemenang Suku 4']],['F',['Pemenang Separuh 1','Pemenang Separuh 2']]
]);
export function bracket(s,order={}){
 const q=(g,n)=>{if(!Object.keys(fixtures).filter(id=>id[0]===g).every(id=>s[id]))return null;const t=standings(g,s),p=t[n-1],tied=t.filter(v=>v.pts===p.pts&&v.gd===p.gd&&v.gf===p.gf);if(tied.length===1)return p.id;return order[g]?.[n-1]||null};
 const out=Object.fromEntries(Object.entries(quarterPaths).map(([id,paths])=>[id,paths.map(p=>q(p[0],Number(p[1])))]));
 const w=id=>{const r=s[id],p=out[id];if(!r||!p?.every(Boolean)||r.home!==p[0]||r.away!==p[1])return null;return p[r.h===r.a? +(r.ph<r.pa):+(r.h<r.a)]};
 out.S1=[w('Q1'),w('Q2')];out.S2=[w('Q3'),w('Q4')];out.F=[w('S1'),w('S2')];return {...out,champion:w('F')};
}
export function validOrder(g,s,v){
 if(!Array.isArray(v)||v.length!==4||new Set(v).size!==4)return false;
 const t=standings(g,s);return v.every((id,i)=>{const p=t.find(x=>x.id===id);return p&&['pts','gd','gf'].every(k=>p[k]===t[i][k])});
}
export function edit(state,id,input){
 const s={...state.s},order={...state.order};
 if(!ids.includes(id))throw Error('Perlawanan tidak sah.');
 const pair=fixtures[id]||bracket(s,order)[id];
 if(!pair?.every(Boolean))throw Error('Pasukan belum ditentukan.');
 if(input===null)delete s[id];
 else{
  const {h,a,ph,pa}=input, ok=x=>Number.isInteger(x)&&x>=0&&x<=99;
  if(!ok(h)||!ok(a))throw Error('Skor mesti antara 0 dan 99.');
  if(!fixtures[id]&&h===a&&(!ok(ph)||!ok(pa)||ph===pa))throw Error('Masukkan keputusan penalti yang tidak seri.');
  s[id]={h,a,home:pair[0],away:pair[1],...(!fixtures[id]&&h===a?{ph,pa}:{})};
 }
 if(fixtures[id])delete order[id[0]];
 for(const k of rounds.flat()){const p=bracket(s,order)[k];if(s[k]&&(s[k].home!==p[0]||s[k].away!==p[1]))delete s[k]}
 return {s,order};
}
export function apply(state,op){
 const names=state.names||{};
 if(op?.kind==='score')return {...edit(state,op.id,op.score),names};
 if(op?.kind==='team'){
  if(!teams.includes(op.id)||typeof op.name!=='string')throw Error('Slot pasukan tidak sah.');
  const name=op.name.trim().replace(/\s+/g,' ');
  if(name.length>40||/[\x00-\x1f\x7f<>]/.test(name))throw Error('Nama pasukan tidak sah (maksimum 40 aksara).');
  const next={...names};
  if(name)next[op.id]=name;else delete next[op.id];
  return {s:state.s,order:state.order,names:next};
 }
 if(op?.kind!=='order'||!groups.includes(op.g)||!Object.keys(fixtures).filter(id=>id[0]===op.g).every(id=>state.s[id])||!validOrder(op.g,state.s,op.order))throw Error('Susunan hanya boleh memecahkan seri sebenar selepas semua perlawanan kumpulan tamat.');
 const order={...state.order,[op.g]:op.order},s={...state.s};
 for(const id of rounds.flat()){const p=bracket(s,order)[id];if(s[id]&&(s[id].home!==p[0]||s[id].away!==p[1]))delete s[id]}
 return {s,order,names}
}
export const teams=groups.flatMap(g=>[1,2,3,4].map(n=>g+n));
export function playerName(input){
 if(typeof input!=='string')throw Error('Masukkan nama.');
 const n=input.trim().replace(/\s+/g,' ');
 if(!n||n.length>60||!/^[\p{L}\p{M}][\p{L}\p{M} .'’/-]*$/u.test(n))throw Error('Masukkan nama yang sah (maksimum 60 aksara).');
 return n;
}

export const registrationLimit=teams.length;

export function makeDemo(){
 let state={s:{},order:{},names:Object.fromEntries(teams.map(id=>[id,'Demo '+id])),rev:0};
 for(const id of Object.keys(fixtures))state={...apply(state,{kind:'score',id,score:{h:1+(Number(id[1])%3),a:0}}),rev:0};
 return {state,players:teams.slice(0,8).map((team,i)=>({id:'demo-'+(i+1),name:'Pemain Demo '+(i+1),team:i<4?team:null}))};
}
