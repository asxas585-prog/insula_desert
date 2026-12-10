import {register} from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
register(new URL('../tools/three-test-loader.mjs',import.meta.url),import.meta.url);
const noop=()=>{},ctx=new Proxy({measureText:s=>({width:s.length*10}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>k in o?o[k]:noop});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};globalThis.Path2D=class{constructor(path){this.path=path;}};
const THREE=await import('three'),MD=await import('../public/rpg/models.js');
await import('../public/rpg/models_city.js');
const {applyFamilyCape,applyFamilySail,crestSVG}=await import('../public/rpg/heraldry.js');
const {familyHtml}=await import('../public/rpg/family-ui.js');
const {makeSeabirds}=await import('../public/rpg/seabirds.js');
const heraldry={color:'#853e36',ink:'#ead6a4',symbol:'eagle',pattern:'cross'};
test('torch burning end stays above either hand while idle, walking and attacking',()=>{
 for(const gear of [{weapon:'gladius',torch:true},{weapon:'torch'}])for(const speed of [0,5]){
  const h=MD.makeHuman();MD.setGear(h,gear);h.rotation.y=1.1;
  for(let i=0;i<50;i++){MD.animateHuman(h,.05,{speed,t:i*.05,attack:i>20?{kind:gear.weapon==='torch'?'torch':'blade',p:(i%20)/20}:null});h.updateWorldMatrix(true,true);const torch=h.userData.heldTorch;assert(torch);const grip=torch.getWorldPosition(new THREE.Vector3()),flame=h.userData.torchFlame.getWorldPosition(new THREE.Vector3());assert(flame.y>grip.y+.5,JSON.stringify({gear,speed,grip,flame}));}
 }
});
test('family cape changes design without accumulating cloth and restores the default cape',()=>{
 const h=MD.makeHuman({cape:0x883322}),original=h.userData.cape;MD.setGear(h,{body:'hamata'});const count=h.userData.torso.children.length;
 applyFamilyCape(h,heraldry);assert(h.userData.familyCape);assert(!original.visible);
 for(let i=0;i<10;i++)applyFamilyCape(h,{...heraldry,symbol:'wolf'});
 assert.equal(h.userData.torso.children.length,count+1);assert(h.userData.cape.children[0].material.map.isCanvasTexture);
 applyFamilyCape(h,null);assert.equal(h.userData.torso.children.length,count);assert.equal(h.userData.cape,original);assert(original.visible);
});
test('family sail decorates the existing sail and can restore the original canvas',()=>{
 for(const type of ['corbita','liburna','trireme','quadrireme','penteres']){
  const s=MD.makeShip(type),plane=s.userData.sailSurface;assert(plane,type);const original=plane.material;
  applyFamilySail(s,heraldry);assert.notEqual(plane.material,original);assert(plane.material.map.isCanvasTexture);applyFamilySail(s,null);assert.equal(plane.material,original);
 }
});
test('family UI escapes names and provides actionable joining and management screens',()=>{
 const html=familyHtml('home',{family:{invites:[{id:'family-1',name:'<script>bad</script>'}]}},{},null,new Map());assert(!html.includes('<script>'));assert(html.includes('familyAccept'));assert(html.includes('familyCreate'));
 const f={id:'f',name:'Test',heraldry,role:'leader',level:1,members:[{id:'a',name:'A',role:'leader',wallet:0}],memberCap:10,cities:[],completed:0,wallet:0,coins:0,issued:0,cap:1000,den:0,history:[],quests:[],cloak:true};
 for(const tab of ['home','members','tasks','bank','shop','heraldry','cities'])assert(familyHtml(tab,{id:'a',family:{own:f}},{cityState:{},families:[]},{cities:[{id:'messana',name:'Мессина'}]},new Map()).length>100);
 assert(!crestSVG({...heraldry,color:'\" onload=alert(1)'}).includes('onload'));
});
test('seagulls use three instanced batches, appear over water and disappear indoors',()=>{
 const scene=new THREE.Scene(),update=makeSeabirds(scene);assert.equal(scene.children.length,3);assert(scene.children.every(o=>o.isInstancedMesh&&o.count===18));update(.05,10,{x:0,z:0},()=>-30);const matrix=new THREE.Matrix4();scene.children[0].getMatrixAt(0,matrix);assert(matrix.elements[0]!==0||matrix.elements[2]!==0);update(.05,11,{x:0,z:0},()=>-30,true);assert(scene.children.every(o=>!o.visible));update(.05,20,{x:0,z:0},()=>10);for(let i=0;i<18;i++){scene.children[0].getMatrixAt(i,matrix);assert(Math.abs(matrix.elements[0])===0);assert(Math.abs(matrix.elements[5])===0);}
});
