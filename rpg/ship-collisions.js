import {G,WG} from './state.js';
import {sweepHull,hullGap} from '../public/rpg/ship-physics.js';
export function moveHull(s,target){
 const result=sweepHull(s,target,[...G.W.ships,...G.eships.values()]);Object.assign(s,{x:result.x,z:result.z,ry:result.ry});return result;
}
export function collidesAt(s){return [...G.W.ships,...G.eships.values()].some(o=>o!==s&&o.id!==s.id&&o.hp>0&&hullGap(s,o)<-.01);}
// Loading old saves can leave hulls on top of each other. Separate them on water once.
export function separateSavedShips(){
 for(const s of G.W.ships){if(!collidesAt(s))continue;const original={x:s.x,z:s.z};let found=false;
  for(let r=3;r<=100&&!found;r+=3)for(let i=0;i<32;i++){
   const a=i*Math.PI/16,p={...s,x:original.x+Math.sin(a)*r,z:original.z+Math.cos(a)*r};
   if(WG.shipOk(p.x,p.z)&&!collidesAt(p)){s.x=p.x;s.z=p.z;s.berth=null;s.speed=0;found=true;break;}
  }
 }
}
