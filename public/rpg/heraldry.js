import * as THREE from 'three';
import {validHeraldry,DEFAULT_HERALDRY} from './family-rules.js';
export const CREST_PATHS={
 eagle:'M50 29L39 37 15 27 24 48 40 56 34 71 46 64 50 79 54 64 66 71 60 56 76 48 85 27 61 37 54 32 59 26 52 24Z',
 wolf:'M27 67L25 39 34 22 42 39 60 36 70 23 73 51 62 68 49 79 37 70 44 58 54 59 59 48 39 48Z',
 lion:'M50 20L64 25 73 37 76 53 69 70 56 80 43 78 28 66 24 48 31 30ZM37 39L40 58 50 68 61 57 64 39 55 44 45 44Z',
 anchor:'M46 35A10 10 0 1 1 54 35V61L67 51 63 47 80 45 75 63 71 58 54 76 50 80 46 76 29 58 25 63 20 45 37 47 33 51 46 61ZM46 25A4 4 0 1 0 54 25 4 4 0 1 0 46 25Z',
 laurel:'M47 81Q20 69 26 35L32 23 35 40 29 45 37 45 35 56 30 55 40 61 39 68 47 73ZM53 81Q80 69 74 35L68 23 65 40 71 45 63 45 65 56 70 55 60 61 61 68 53 73ZM43 38H57V65H43Z',
 sun:'M50 15L56 32 70 22 67 39 86 39 72 50 86 61 67 61 70 78 56 68 50 85 44 68 30 78 33 61 14 61 28 50 14 39 33 39 30 22 44 32Z'};
const design=v=>validHeraldry(v)?v:DEFAULT_HERALDRY;
export function crestSVG(value,cls='family-crest'){
 const h=design(value);let field='';
 if(h.pattern==='split')field=`<path d="M50 3H97V97H50Z" fill="${h.ink}" opacity=".28"/>`;
 if(h.pattern==='cross')field=`<path d="M43 3H57V97H43ZM3 43H97V57H3Z" fill="${h.ink}" opacity=".3"/>`;
 if(h.pattern==='diagonal')field=`<path d="M3 8L92 97H97V77L23 3H3Z" fill="${h.ink}" opacity=".3"/>`;
 return `<svg class="${cls}" viewBox="0 0 100 100" role="img" aria-label="Герб семьи"><path d="M5 5H95V60Q90 84 50 97Q10 84 5 60Z" fill="${h.color}" stroke="${h.ink}" stroke-width="3"/>${field}<path d="${CREST_PATHS[h.symbol]}" fill="${h.ink}" fill-rule="evenodd"/></svg>`;
}
const cache=new Map();
function material(value){
 const h=design(value),key=JSON.stringify(h);if(cache.has(key))return cache.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');c.scale(2.56,2.56);c.fillStyle=h.color;c.fillRect(0,0,100,100);c.fillStyle=h.ink;c.globalAlpha=.25;
 if(h.pattern==='split')c.fillRect(50,0,50,100);
 if(h.pattern==='cross'){c.fillRect(42,0,16,100);c.fillRect(0,42,100,16);}
 if(h.pattern==='diagonal'){c.beginPath();c.moveTo(0,0);c.lineTo(22,0);c.lineTo(100,78);c.lineTo(100,100);c.closePath();c.fill();}
 c.globalAlpha=1;c.fill(new Path2D(CREST_PATHS[h.symbol]),'evenodd');
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const mat=new THREE.MeshStandardMaterial({map:texture,color:0xffffff,side:THREE.DoubleSide,roughness:.92});cache.set(key,mat);
 if(cache.size>64){const first=cache.keys().next().value,old=cache.get(first);cache.delete(first);old.map.dispose();old.dispose();}
 return mat;
}
export function applyFamilyCape(human,look){
 const u=human.userData;if(u.familyCape){u.familyCape.parent?.remove(u.familyCape);u.familyCape.traverse(o=>o.geometry?.dispose());u.familyCape=null;u.cape=u.originalCape;}if(!look){if(u.cape)u.cape.visible=true;return;}if(!Object.hasOwn(u,'originalCape'))u.originalCape=u.cape;if(u.cape)u.cape.visible=false;if(u.gear?.cloak)u.gear.cloak.visible=false;
 const g=new THREE.Group(),geo=new THREE.PlaneGeometry(.61,1.08,4,8);geo.translate(0,-.5,0);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(1-y*.26),y,-.06*Math.cos(x/.61*Math.PI)-.03);}geo.computeVertexNormals();
 const cloth=new THREE.Mesh(geo,material(look));cloth.castShadow=true;g.add(cloth);g.position.set(0,.47,-.15);u.torso.add(g);u.cape=g;u.familyCape=g;
}
export function applyFamilySail(ship,look){
 for(const plane of ship.userData.sailSurfaces||[ship.userData.sailSurface]){if(!plane)continue;plane.userData.originalMaterial||=plane.material;plane.material=look?material(look):plane.userData.originalMaterial;}
 for(const emblem of ship.userData.sailEmblems||[])emblem.visible=!look;
}
export function familyBanner(look){const g=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,5,6),new THREE.MeshStandardMaterial({color:0x806244}));pole.position.y=2.5;g.add(pole);const flag=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.7),material(look));flag.position.set(1.2,4.1,0);g.add(flag);return g;}
