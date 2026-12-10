import * as WG from '../public/rpg/world.js';
import * as D from '../public/rpg/data.js';
const key=p=>`${p.kind||p.type||(p.wreck?'wreck':'')}:${Math.round(p.x*10)}:${Math.round(p.z*10)}`;
function remap(records,oldList,newList) {
  const saved=new Map(oldList.filter(p=>records?.[p.id]!==undefined).map(p=>[key(p),records[p.id]]));
  return Object.fromEntries(newList.filter(p=>saved.has(key(p))).map(p=>[p.id,saved.get(key(p))]));
}
// Runs once: keep holdings, ownership, cargo and workers when the city's frame moves.
export function migrateTerrain(W,chars,previous,next) {
  const a=previous.cities.find(c=>c.id==='tyndaris'),b=next.cities.find(c=>c.id==='tyndaris');
  const change=b.ry-a.ry, cs=Math.cos(change),sn=Math.sin(change);
  const move=p=>{const x=p.x-a.x,z=p.z-a.z;p.x=b.x+x*cs+z*sn;p.z=b.z-x*sn+z*cs;if(p.ry!=null)p.ry+=change;};
  const port=W.buildings.find(p=>p.type==='portus'&&(p.city==='tyndaris'||p.muni?.startsWith('tyndaris:')));
  for(const s of W.ships||[])if(port&&(s.berth?.startsWith(`b${port.id}:`)||(!s.route&&Math.abs(s.speed||0)<.5&&Math.hypot(s.x-port.x,s.z-port.z)<70))){
    move(s);s.berth=null;s.speed=0;
    if(!WG.shipOk(s.x,s.z)){
      outer:for(let r=25;r<=200;r+=10)for(let i=0;i<32;i++){
        const x=b.hx+Math.sin(b.ry+i*Math.PI/16)*r,z=b.hz+Math.cos(b.ry+i*Math.PI/16)*r;
        if(WG.shipOk(x,z)){s.x=x;s.z=z;break outer;}
      }
    }
  }
  for(const building of W.buildings){
    if(building.muni)continue;
    if(building.city==='tyndaris'||building.blk?.city==='tyndaris')move(building);
  }
  for(const c of Object.values(chars))if(c.x!=null&&Math.hypot(c.x-a.x,c.z-a.z)<a.R+100)move(c);
  W.nodes=remap(W.nodes,previous.nodes,next.nodes);
  W.camps=remap(W.camps,previous.camps||[],next.camps||[]);
  W.chests=remap(W.chests,previous.chests,next.chests);
  W.chestPos=remap(W.chestPos,previous.chests,next.chests);
  // Old routes may cross a new bay. Return undelivered cargo before pausing them.
  for(const r of W.routes||[]){
    const post=W.buildings.find(p=>p.id===r.post),target=post||(chars[r.owner]&&(chars[r.owner].guildCrates||={}));
    const stock=post?(post.crates||={}):target;
    if(stock)for(const k of r.transit?.load||[])stock[k]=(stock[k]||0)+1;
    delete r.transit;r.on=false;r.needsRepath=true;
    for(const id of r.ships||[]){const s=W.ships.find(s=>s.id===id);if(s){s.route=null;s.speed=0;}}
  }
  W.coastKeep=W.buildings.filter(b=>!b.muni).map(b=>[b.x,b.z,D.BUILDINGS[b.type]?.r||8]);
  W.terrainRevision=1;
}
