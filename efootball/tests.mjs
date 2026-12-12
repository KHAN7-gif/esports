import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apply,bracket,fixtures,standings,teams,playerName} from './engine.mjs';
const fresh=()=>({s:{},order:{}});
const goal=(s,id,h,a,ph,pa)=>apply(s,{kind:'score',id,score:{h,a,ph,pa}});
const fill=(h,a)=>Object.keys(fixtures).reduce((s,id)=>goal(s,id,h,a),fresh());
test('four teams per group, six unique fixtures per group, ranks and qualifiers',()=>{
 assert.equal(teams.length,16);assert.equal(Object.keys(fixtures).length,24);assert.equal(new Set(Object.values(fixtures).map(p=>p.join(':'))).size,24);
 const s=fill(1,0);
 assert.deepEqual(standings('A',s.s).map(v=>[v.id,v.pts]),[['A1',9],['A2',6],['A3',3],['A4',0]]);
 assert.deepEqual(bracket(s.s,s.order).Q1,['A1','B2']);
});
test('ties block advance until a valid official decision',()=>{
 let s=fill(0,0);assert.deepEqual(bracket(s.s,s.order).Q1,[null,null]);
 s=apply(s,{kind:'order',g:'A',order:['A4','A1','A3','A2']});assert.equal(bracket(s.s,s.order).Q1[0],'A4');
 assert.throws(()=>apply(s,{kind:'order',g:'A',order:['B1','A1','A3','A2']}));
});
test('knockout validates shootout, advances to winner, clears dependent scores if participants change',()=>{
 let s=fill(1,0);assert.throws(()=>goal(s,'Q1',1,1,4,4));
 s=goal(s,'Q1',1,1,5,4);for(const k of ['Q2','Q3','Q4','S1','S2','F'])s=goal(s,k,2,1);
 assert.equal(bracket(s.s,s.order).champion,'A1');
 s=goal(s,'Q1',0,1);
 assert.equal(s.s.S1,undefined);assert.equal(s.s.F,undefined);assert.equal(s.s.S2.h,2);
});
test('names are trimmed and reject non-name input',()=>{
 assert.equal(playerName('  Siti   Nur Aisyah  '),'Siti Nur Aisyah');
 assert.equal(playerName('Édison Anak O’Neil'),'Édison Anak O’Neil');
 for(const bad of ['', 'AJ123','<img>',null,'x'.repeat(61)])assert.throws(()=>playerName(bad));
});
import worker from './worker.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {timingSafeEqual} from 'node:crypto';
test('registration stays private, admin assigns team, and scores publish with revision guard',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 if(!crypto.subtle.timingSafeEqual)crypto.subtle.timingSafeEqual=(a,b)=>timingSafeEqual(Buffer.from(a),Buffer.from(b));
 const wrap=(q,args=[])=>({bind:(...args)=>wrap(q,args),first:async()=>db.prepare(q).get(...args),all:async()=>({results:db.prepare(q).all(...args)}),run:async()=>({meta:{changes:Number(db.prepare(q).run(...args).changes)}})});
 const env={DB:{prepare:wrap},PUBLIC_ORIGIN:'https://example.github.io',ADMIN_KEY:'x'.repeat(64),REGISTRATION_OPEN:'true'};
 const call=(path,body,key,origin=env.PUBLIC_ORIGIN)=>worker.fetch(new Request('https://api.example.com'+path,{method:body?'POST':'GET',headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);
 assert.equal((await call('/register',{name:'AK Tester'})).status,201);
 assert.equal((await call('/players')).status,401);
 assert.equal((await call('/session',null,'wrong')).status,401);
 const [p]=await (await call('/players',null,env.ADMIN_KEY)).json();assert.equal(p.name,'AK Tester');assert.equal(p.team,null);
 assert.equal((await call('/assign',{id:p.id,team:'A1'})).status,401);
 assert.equal((await call('/assign',{id:p.id,team:'A1'},env.ADMIN_KEY)).status,200);
 assert.equal((await (await call('/players',null,env.ADMIN_KEY)).json())[0].team,'A1');
 const op={kind:'score',id:'A1',score:{h:2,a:0},rev:0};
 assert.equal((await call('/score',op)).status,401);
 assert.equal((await call('/score',op,env.ADMIN_KEY,'https://other.example')).status,403);
 assert.equal((await call('/score',op,env.ADMIN_KEY)).status,200);
 assert.equal((await call('/score',op,env.ADMIN_KEY)).status,409);
 const pub=await (await call('/state')).json();assert.equal(pub.s.A1.h,2);assert.equal(pub.rev,1);
 assert.ok(!JSON.stringify(pub).includes('AK Tester'));
 for(let i=1;i<16;i++)assert.equal((await call('/register',{name:'Nama Ujian'})).status,201);
 assert.equal((await call('/register',{name:'Peserta Lebih'})).status,409);
 assert.equal((await (await call('/state')).json()).registrationCount,16);
 env.REGISTRATION_OPEN='false';assert.equal((await call('/register',{name:'Test'})).status,403);
});
test('bracket advertises seeded paths before qualifying; editing labels preserves scores and seeds',async()=>{
 const {bracketLabels}=await import('./engine.mjs');
 assert.deepEqual(bracketLabels.Q1,['Johan A','Naib Johan B']);
 assert.deepEqual(bracketLabels.Q4,['Johan D','Naib Johan C']);
 const s=goal(fill(1,0),'Q1',2,0);
 const named=apply(s,{kind:'team',id:'A1',name:'  Labuan   FC '});
 assert.equal(named.names.A1,'Labuan FC');
 assert.deepEqual(bracket(named.s,named.order),bracket(s.s,s.order));
 assert.equal(goal(named,'Q2',2,0).names.A1,'Labuan FC');
 assert.deepEqual(apply(named,{kind:'team',id:'A1',name:''}).names,{});
});
