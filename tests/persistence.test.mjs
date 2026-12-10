import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

test('catch, office points and reserved identifiers survive restart',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'insula-wreck-'));
  try{
    fs.writeFileSync(path.join(directory,'rpg-chars.json'),JSON.stringify({c11111:{id:'c11111',name:'Legacy',items:[],tunaCarry:{id:2000000,kg:116},officePoints:{messana:20},doneQuests:[2097152],warRent:[{id:1048576,type:'inf',rent:true}],sunk:[{id:987654,type:'scapha',name:'Saved wreck'}]}}));
    const source="import {G,loadAll,saveAll,nid} from './rpg/state.js';loadAll();G.W.ships.push({id:700,type:'barca',x:0,z:0,ry:0,owner:'c11111',hp:260,maxHp:260,cargo:{},tunaHold:[{id:2000001,kg:148},null]});saveAll();loadAll();console.log(JSON.stringify({tunaCarry:G.chars.c11111.tunaCarry,officePoints:G.chars.c11111.officePoints,done:G.chars.c11111.doneQuests,hold:G.W.ships.find(s=>s.id===700).tunaHold,next:nid(),wreck:G.chars.c11111.sunk[0],rental:G.chars.c11111.warRent[0]}));";
    const child=spawnSync(process.execPath,['--input-type=module','-e',source],{cwd:new URL('..',import.meta.url),env:{...process.env,DATA_DIR:directory},encoding:'utf8',timeout:90000});
    assert.equal(child.status,0,child.stderr);
    const result=JSON.parse(child.stdout.trim().split('\n').at(-1));
    assert(result.next>2097152,'new ship and entity identifiers must not collide with a saved wreck');
    assert.deepEqual(result.hold,[{id:2000001,kg:148},null]);assert.equal(result.tunaCarry.kg,116);assert.equal(result.officePoints.messana,20);assert.deepEqual(result.done,[2097152]);
    assert.equal(result.rental.id,1048576);assert.equal(result.wreck.id,987654);assert.equal(result.wreck.name,'Saved wreck');
  }finally{fs.rmSync(directory,{recursive:true,force:true});}
});

test('terrain upgrade runs once across real save/load cycles and keeps Tyndaris holdings',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'insula-geography-'));
 try{
  const source=`import fs from 'node:fs';import path from 'node:path';import {G,D,WG,DATA_DIR,newChar,loadAll,saveAll} from './rpg/state.js';
   const old=WG.generateWorld(9001,{legacyLayout:true}),t=old.cities.find(c=>c.id==='tyndaris'),c=newChar('owner','Owner',D.COLORS[0]);c.den=713;c.x=t.x;c.z=t.z;c.home=20;
   const b={id:20,type:'warehouse',city:'tyndaris',owner:'owner',ownerName:'Owner',x:t.x+30,z:t.z+30,ry:t.ry,built:true,cost:{plank:20},prog:{plank:20},hp:100,maxHp:100,store:{oil:17},items:[{uid:50,k:'gladius',q:1}],level:1};
   fs.writeFileSync(path.join(DATA_DIR,'rpg-world.json'),JSON.stringify({seed:9001,geo:7,buildings:[b],ships:[],slaves:[{id:30,owner:'owner',name:'Worker',bld:20,grade:1,trait:'strong'}],routes:[],nodes:{},chests:{},plots:{'tyndaris:5:5':'owner'}}));
   fs.writeFileSync(path.join(DATA_DIR,'rpg-chars.json'),JSON.stringify({owner:c}));
   loadAll();const first=G.W.buildings.find(b=>b.id===20),frame={x:first.x,z:first.z,cx:G.chars.owner.x,cz:G.chars.owner.z};saveAll();loadAll();const again=G.W.buildings.find(b=>b.id===20);
   console.log(JSON.stringify({frame,again:{x:again.x,z:again.z,cx:G.chars.owner.x,cz:G.chars.owner.z},store:again.store,item:again.items[0].uid,worker:G.W.slaves.find(s=>s.id===30).bld,den:G.chars.owner.den,home:G.chars.owner.home,plot:G.W.plots['tyndaris:5:5'],revision:G.W.terrainRevision}));`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',source],{cwd:new URL('..',import.meta.url),env:{...process.env,DATA_DIR:directory},encoding:'utf8',timeout:90000});
  assert.equal(child.status,0,child.stderr);const data=JSON.parse(child.stdout.trim().split('\n').at(-1));
  assert.equal(data.revision,1);assert.deepEqual(data.frame,data.again);assert.deepEqual(data.store,{oil:17});assert.equal(data.item,50);assert.equal(data.worker,20);assert.equal(data.den,713);assert.equal(data.home,20);assert.equal(data.plot,'owner');
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});

test('family accounts, mint quota, heraldry, membership and pirate timers survive restart',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'insula-family-save-'));
 try{
  const source=`import {G,D,newChar,loadAll,saveAll,now} from './rpg/state.js';import * as FM from './rpg/families.js';loadAll();
  const c=newChar('owner','Owner',D.COLORS[0]);c.den=5000;c.bag={silver:10};G.chars.owner=c;const p={id:1,char:c,alive:true,x:0,z:0,ws:{readyState:1,send(){}}};G.players.set(1,p);
  for(const m of [{type:'familyCreate',name:'Saved family'},{type:'familyDeposit',n:300},{type:'familyMint',n:200},{type:'familyAllocate',member:'owner',n:80},{type:'familyBuy',k:'cloak'}])FM.familyMsg(p,m);
  const f=FM.familyOf(c);G.W.ships.push({id:900,type:'corbita',owner:'owner',x:-2400,z:0,ry:0,hp:500,maxHp:500,sailFamily:f.id});G.W.camps.base_pirate_west={destroyedAt:now()};saveAll();G.players.clear();loadAll();const restored=G.chars.owner,r=FM.familyOf(restored);console.log(JSON.stringify({name:r.name,issued:r.issued,reserve:r.coins,wallet:r.wallets.owner,den:r.den,cloak:FM.familyLook(restored),sail:FM.sailLook(G.W.ships.find(s=>s.id===900)),timer:G.W.camps.base_pirate_west.destroyedAt}));`;
  const child=spawnSync(process.execPath,['--input-type=module','-e',source],{cwd:new URL('..',import.meta.url),env:{...process.env,DATA_DIR:directory},encoding:'utf8',timeout:90000});assert.equal(child.status,0,child.stderr);const r=JSON.parse(child.stdout.trim().split('\n').at(-1));assert.equal(r.name,'Saved family');assert.equal(r.issued,200);assert.equal(r.reserve,120);assert.equal(r.wallet,40);assert.equal(r.den,100);assert.equal(r.cloak.id,r.sail.id);assert(r.timer>0);
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
