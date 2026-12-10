import {G,D,WG,now} from './state.js';
import {collidesAt} from './ship-collisions.js';
import {FAMILY} from '../public/rpg/family-rules.js';
export const pirateBases=()=>G.world.camps.filter(c=>c.base);
export function baseActive(c,t=now()){const state=G.W.camps?.[c.id];return !state?.destroyedAt||t-state.destroyedAt>=FAMILY.baseRespawn;}
export function activeBases(){return pirateBases().filter(c=>baseActive(c));}
export function pirateSpawn(base,index=0){
 const island=WG.islandById(base.island);if(!island)return null;
 const heading=Math.atan2(130-island.z,40-island.x)+index*.55;
 for(let r=island.r+25;r<island.r+240;r+=15)for(let k=0;k<16;k++){
  const a=heading+(index?1:-1)*k*.18,x=island.x+Math.sin(a)*r,z=island.z+Math.cos(a)*r;
  if(WG.shipOk(x,z)&&WG.terrainHeight(x,z)<-3&&!collidesAt({id:-1,type:'pirate_ship',hp:1,x,z,ry:a}))return{x,z,a};
 }
 return null;
}
export const PIRATE_PATROL=[{x:-1600,z:100},{x:-250,z:-920},{x:1550,z:-260},{x:1560,z:650},{x:1050,z:1310},{x:-500,z:1250}];
