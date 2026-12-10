import {SHIPS,ENEMY_SHIPS} from './data.js';
const BEAMS={scapha:1.6,barca:4.8,corbita:4.6,liburna:3.2,trireme:4.2,quadrireme:5,penteres:5.4,pirate_ship:3.4,punic_ship:4.6,punic_merchant:4.6};
export function hull(s){const def=SHIPS[s.type]||ENEMY_SHIPS[s.type]||s.def,L=def?.len||10,beam=BEAMS[s.type]||4,r=beam/2+.12,d=Math.max(0,L/2-beam/2),x=Math.sin(s.ry||0)*d,z=Math.cos(s.ry||0)*d;return{ax:s.x-x,az:s.z-z,bx:s.x+x,bz:s.z+z,r,L};}
const pointSegment=(x,z,a)=>{const dx=a.bx-a.ax,dz=a.bz-a.az,t=Math.max(0,Math.min(1,((x-a.ax)*dx+(z-a.az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.ax-dx*t,z-a.az-dz*t);};
const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
export function hullGap(a,b){
 const A=hull(a),B=hull(b),dx=A.bx-A.ax,dz=A.bz-A.az,ex=B.bx-B.ax,ez=B.bz-B.az,det=cross(dx,dz,ex,ez),cx=B.ax-A.ax,cz=B.az-A.az;
 let d=Math.min(pointSegment(A.ax,A.az,B),pointSegment(A.bx,A.bz,B),pointSegment(B.ax,B.az,A),pointSegment(B.bx,B.bz,A));
 if(Math.abs(det)>1e-8){const t=cross(cx,cz,ex,ez)/det,u=cross(cx,cz,dx,dz)/det;if(t>=0&&t<=1&&u>=0&&u<=1)d=0;}
 return d-A.r-B.r;
}
export function sweepHull(ship,target,others){
 const start={x:ship.x,z:ship.z,ry:ship.ry||0},delta=Math.atan2(Math.sin((target.ry??start.ry)-start.ry),Math.cos((target.ry??start.ry)-start.ry));
 const steps=Math.max(1,Math.ceil(Math.hypot(target.x-start.x,target.z-start.z)/.65),Math.ceil(Math.abs(delta)*hull(ship).L/.65));let safe={...start},hit=null;
 for(let i=1;i<=steps;i++){
  const t=i/steps,p={...ship,x:start.x+(target.x-start.x)*t,z:start.z+(target.z-start.z)*t,ry:start.ry+delta*t};
  for(const other of others){if(other===ship||other.hp<=0)continue;const far=(hull(ship).L+hull(other).L)/2+1;if(Math.abs(p.x-other.x)>far||Math.abs(p.z-other.z)>far)continue;
   const gap=hullGap(p,other);if(gap<-.015&&gap<Math.min(0,hullGap({...ship,...safe},other))-.001){hit=other;break;}
   if(gap<-.015&&hullGap({...ship,...safe},other)>=-.015){hit=other;break;}
  }
  if(hit)break;safe={x:p.x,z:p.z,ry:p.ry};
 }
 return{...safe,hit,blocked:!!hit};
}
