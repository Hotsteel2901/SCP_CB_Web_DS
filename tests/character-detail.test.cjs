const {test}=require('node:test');
const assert=require('node:assert/strict');
global.THREE=require('../lib/three.min.js');
global.document={createElement:()=>({getContext:()=>null})};
global.window={SCP:{fx:{quality:'high'}}};
require('../js/util.js');
require('../js/character-art.js');
const C=window.SCP.characters;
function inspect(g,level,check=false){
 C.setDetail(g,level);
 let triangles=0,meshes=0;
 g.traverse(o=>{
   if(!o.isMesh||o.name==='contact-shadow')return;
   const geo=o.geometry;
   meshes++;
   triangles+=(geo.index||geo.attributes.position).count/3;
   if(check){
     assert.equal(o.castShadow,true,g.name);
     const n=geo.attributes.position.count;
     for(const attr of Object.values(geo.attributes)){
       assert.equal(attr.count,n);
       assert.ok(attr.array.every(Number.isFinite),g.name);
     }
     if(geo.index)assert.ok(geo.index.array.every(i=>i<n),g.name);
   }
 });
 return {triangles,meshes};
}
test('all procedural kits use valid buffers at three distances and return to their near shape',()=>{
 for(const id of C.ids){
   const g=C.create(id);
   const [a,b,c]=[0,1,2].map(i=>inspect(g,i,true));
   assert.ok(a.triangles>b.triangles&&b.triangles>c.triangles&&c.triangles>0,id);
   assert.deepEqual(inspect(g,0),a,id);
   if(id==='1048-A'){
     assert.ok(a.meshes<=8);
     assert.ok(g.userData.waveArm.parent===g);
   }
 }
});
test('minimal quality uses the middle mesh up close and turns off character shadows',()=>{
 window.SCP.fx.quality='minimal';
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(),g=C.create('escort');
 g.traverse(o=>{if(o.isMesh)assert.equal(o.castShadow,false);});
 const b=inspect(g,1);
 const count=()=>{let n=0;g.traverse(m=>{if(m.isMesh)n+=(m.geometry.index||m.geometry.attributes.position).count/3;});return n;};
 C.setDetail(g,0);
 scene.add(g);
 C.updateDetail(cam,'minimal');
 assert.equal(count(),b.triangles);
 cam.position.z=18;
 C.updateDetail(cam,'minimal');
 assert.ok(count()<b.triangles);
 scene.remove(g);
});
