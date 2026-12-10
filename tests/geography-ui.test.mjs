import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as WG from '../public/rpg/world.js';
import {G} from '../rpg/state.js';
import * as NAV from '../rpg/nav.js';
import {projectileBlocked} from '../rpg/projectiles.js';
import {migrateTerrain} from '../rpg/geography.js';
import {buildRoadbeds} from '../public/rpg/roadbed.js';
import {SHIPS} from '../public/rpg/data.js';
import {shipThumbnail,shipOverview,filterFleet,shipFolds,shipFold,foldShipBody} from '../public/rpg/ship-cards.js';
const world=WG.generateWorld(9001);

test('Messana municipal geometry is identical to the released 0.4.5 baseline',()=>{
 const c=world.cities.find(c=>c.id==='messana');
 const payload=Object.fromEntries(['layout','streets','gates','aqueduct','junctions'].map(k=>[k,c[k]]));
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex'),'0578bbb0f80772efcc2030b98656581b2f7f6e463d3c2831de78cb7d427ca51c');
});
test('Tyndaris is more than twice as far from Messana; the other centres are retained',()=>{
 const m=world.cities[0],t=world.cities.find(c=>c.id==='tyndaris');
 assert(Math.hypot(t.x-m.x,t.z-m.z)>650);
 assert(Math.abs(world.cities.find(c=>c.id==='syracusae').x-1070.8344558841752)<1e-8);
});
test('each redesigned city has an irregular wall and gates on that shared contour',()=>{
 for(const c of world.cities.filter(c=>c.id!=='messana')){
  const radii=Array.from({length:64},(_,i)=>WG.wallRadius(c,i/64*Math.PI*2));
  assert(Math.max(...radii)-Math.min(...radii)>c.R*.15,c.id);
  for(const g of c.gates)assert(Math.abs(WG.wallDistance(c,g.x,g.z))<1e-7,c.id);
 }
});
test('land walls and the apron in front stay low and level, including Syracuse',()=>{
 for(const c of world.cities.filter(c=>c.id!=='messana'))for(let i=0;i<180;i++){
  const a=i/180*Math.PI*2;
  for(const offset of [0,8,18]){
   const r=WG.wallRadius(c,a)+offset,x=c.x+Math.sin(a)*r,z=c.z+Math.cos(a)*r,h=WG.terrainHeight(x,z);
   if(h<1.5||WG.waterEdgeDist(x,z)<20||WG.sdfBase(x,z)<15)continue;
   assert(h<2.1,`${c.id}: ${h}`);
  }
 }
});
test('navigation and projectiles use the indented wall rather than an invisible circle',()=>{
 const c=world.cities.find(c=>c.id==='hybla'),angle=c.ry+Math.PI/4,p=WG.wallPoint(c,angle);
 G.world={cities:[c],nodes:[],riverRocks:[]};G.W={buildings:[],gates:{}};NAV.buildStatic();NAV.navTick(Date.now()/1000);
 assert.equal(NAV.free(p.x,p.z),false);
 assert(projectileBlocked(p.x,WG.terrainHeight(p.x,p.z)+3,p.z));
 const old={x:c.x+Math.sin(angle)*c.R,z:c.z+Math.cos(angle)*c.R};
 assert(NAV.free(old.x,old.z));assert(!projectileBlocked(old.x,WG.terrainHeight(old.x,old.z)+3,old.z));
});
test('bays carve real coastal water while harbour approaches remain stable',()=>{
 const points=WG.COAST_COVES.map(b=>({x:b.x,z:b.z}));
 WG.generateWorld(9001,{legacyLayout:true});const before=points.map(p=>WG.terrainHeight(p.x,p.z));
 WG.generateWorld(9001);const after=points.map(p=>WG.terrainHeight(p.x,p.z));
 assert(after.filter((h,i)=>h<-.8&&h<before[i]-.2).length>=4);
 const m=world.cities[0],port=m.layout.find(b=>b.type==='portus');
 assert(WG.terrainHeight(port.x+Math.sin(port.ry)*35,port.z+Math.cos(port.ry)*35)<0);
});
test('all 17 small colony islands can be traversed from their beaches',()=>{
 for(const isl of WG.ISLANDS_LIST.filter(i=>i.kind==='colony')){
  const step=2,n=Math.ceil(isl.r*2.7/step),offset=isl.r*1.35,points=new Map(),starts=[];
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const x=isl.x-offset+i*step,z=isl.z-offset+j*step;if(Math.hypot(x-isl.x,z-isl.z)>isl.r*1.4)continue;
   const h=WG.terrainHeight(x,z);if(h<.2)continue;
   const id=j*(n+1)+i;points.set(id,{x,z,h,i,j});
   if(h<2&&[[step,0],[-step,0],[0,step],[0,-step]].some(([dx,dz])=>WG.terrainHeight(x+dx,z+dz)<.1))starts.push(id);
  }
  const queue=[...starts],seen=new Set(queue);
  for(let k=0;k<queue.length;k++){
   const p=points.get(queue[k]);
   for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
    const i=p.i+di,j=p.j+dj;if(i<0||j<0||i>n||j>n)continue;
    const id=j*(n+1)+i,q=points.get(id);if(!q||seen.has(id)||Math.abs(q.h-p.h)>Math.hypot(di,dj)*step*1.5)continue;
    seen.add(id);queue.push(id);
   }
  }
  assert(starts.length>0,isl.id);assert(seen.size/points.size>.98,`${isl.id}: ${seen.size}/${points.size}`);
 }
});
test('wide road grading removes tall side ridges without filling water',()=>{
 const roads=[{id:'cut',pts:[[0,0],[100,0]]}],natural=(x,z)=>2+Math.min(26,Math.abs(z)*3),bed=buildRoadbeds(roads,natural,{shoulder:64});
 for(const z of [4,8,12,20])assert(bed.terrain(50,z,natural(50,z))<=2+(z-3)*.35+1e-8);
 assert.equal(bed.terrain(50,0,-5),-5);assert.equal(bed.terrain(50,80,28),28);
});
test('geography migration retains property ids, inventory, workers, plot ownership and route cargo',()=>{
 const old=WG.generateWorld(9001,{legacyLayout:true}),next=WG.generateWorld(9001),a=old.cities.find(c=>c.id==='tyndaris'),b=next.cities.find(c=>c.id==='tyndaris');
 const c={id:'owner',den:713,x:a.x,z:a.z,home:20,bag:{wood:17}},building={id:20,type:'warehouse',city:'tyndaris',owner:'owner',x:a.x+10,z:a.z,ry:a.ry,store:{oil:13},items:[{uid:41,k:'gladius',q:1}]};
 const W={buildings:[building],ships:[],slaves:[{id:31,owner:'owner',bld:20}],plots:{'tyndaris:1:2':'owner'},routes:[{id:50,post:20,owner:'owner',ships:[],on:true,transit:{load:['crate2','crate2']}}],nodes:{},chests:{},camps:{},chestPos:{}};
 const common=old.nodes.find(p=>next.nodes.some(q=>q.kind===p.kind&&q.x===p.x&&q.z===p.z));assert(common);W.nodes[common.id]={a:0,t:999};
 migrateTerrain(W,{owner:c},old,next);
 assert.equal(building.id,20);assert(Math.abs(Math.hypot(building.x-b.x,building.z-b.z)-10)<1e-7);
 assert.deepEqual(building.store,{oil:13});assert.equal(building.items[0].uid,41);assert.equal(W.slaves[0].bld,20);assert.equal(W.plots['tyndaris:1:2'],'owner');
 assert.equal(c.den,713);assert.deepEqual(c.bag,{wood:17});assert.equal(c.home,20);assert.equal(c.x,b.x);
 assert.equal(building.crates.crate2,2);assert.equal(W.routes[0].on,false);assert(W.routes[0].needsRepath);assert(!W.routes[0].transit);
 const mapped=next.nodes.find(q=>q.kind===common.kind&&q.x===common.x&&q.z===common.z);assert.equal(W.nodes[mapped.id].t,999);
});
test('all ship types have distinct accessible vector thumbnails',()=>{
 const pictures=Object.keys(SHIPS).map(shipThumbnail);assert.equal(new Set(pictures).size,Object.keys(SHIPS).length);
 for(const [i,k] of Object.keys(SHIPS).entries()){assert(pictures[i].includes('role="img"'));assert(pictures[i].includes(SHIPS[k].name));assert(!pictures[i].includes('http'));}
});
test('fleet search accepts names or types, sorts ships, and escapes player names',()=>{
 const ships=[{id:2,type:'trireme',name:'Заря',hp:50,maxHp:100,cargo:{},crates:[]},{id:1,type:'corbita',name:'Альба <script>',hp:100,maxHp:100,cargo:{},crates:[]}];
 assert.deepEqual(filterFleet(ships).map(s=>s.id),[1,2]);assert.equal(filterFleet(ships,'КОРБИТА')[0].id,1);assert.equal(filterFleet(ships,'зар')[0].id,2);assert.equal(filterFleet(ships,'нет').length,0);
 assert(!shipOverview(ships[1]).includes('<script>'));assert(shipOverview(ships[1]).includes('&lt;script&gt;'));
});
test('fold state survives rebuilding the markup and ship sections can all be collapsed',()=>{
 shipFolds.clear();let html=shipFold('fleet:1','Ship','Body');assert(!html.match(/<details[^>]*\sopen/));
 shipFolds.set('fleet:1',true);html=shipFold('fleet:1','Ship','Body');assert(html.match(/<details[^>]*\sopen/));
 shipFolds.set('fleet:1',false);assert(!shipFold('fleet:1','Ship','Body').match(/<details[^>]*\sopen/));
 const body=foldShipBody('<div>Summary</div><h3 class="sec">Cargo</h3><div>Crates</div><h3 class="sec">Upgrades</h3><div>Armour</div>',1);assert.equal((body.match(/<details/g)||[]).length,2);assert(!body.includes('<h3 class="sec">'));shipFolds.clear();
});
