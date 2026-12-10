import * as THREE from 'three';
export function makeSeabirds(scene){
 const count=18,white=new THREE.MeshBasicMaterial({color:0xe9ece6,side:THREE.DoubleSide});
 const wing=new THREE.BufferGeometry();wing.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.7,0,-.12,1.05,0,-.43,0,0,0,1.05,0,-.43,.25,0,-.26],3));wing.computeVertexNormals();
 const body=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,6,4),white,count),left=new THREE.InstancedMesh(wing,white,count),right=new THREE.InstancedMesh(wing,white,count),all=[body,left,right],o=new THREE.Object3D();
 for(const mesh of all){mesh.frustumCulled=false;mesh.castShadow=false;scene.add(mesh);}
 const birds=Array.from({length:count},(_,i)=>({phase:i*2.399,sea:false,check:0}));
 return function update(dt,t,origin,terrain,inside=false){
  for(const mesh of all)mesh.visible=!inside;if(inside)return;
  for(let i=0;i<count;i++){
   const b=birds[i],a=t*(.035+(i%3)*.008)+b.phase,r=50+(i%6)*22,x=origin.x+Math.sin(a)*r,z=origin.z+Math.cos(a)*r;
   if(t>b.check){b.check=t+2;b.sea=terrain(x,z)<0;}
   const visible=b.sea&&(t+i*6)%105<67,y=19+(i%5)*5+Math.sin(t*.6+i)*2;
   o.position.set(x,y,z);o.rotation.set(0,a+Math.PI/2,0);o.scale.set(visible?1:0,visible?.65:0,visible?2.3:0);o.updateMatrix();body.setMatrixAt(i,o.matrix);
   for(const [mesh,sign] of [[left,1],[right,-1]]){o.scale.set(visible?sign:0,visible?1:0,visible?1:0);o.rotation.set(0,a+Math.PI/2,sign*Math.sin(t*5+i)*.42);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);}
  }
  for(const mesh of all)mesh.instanceMatrix.needsUpdate=true;
 };
}
