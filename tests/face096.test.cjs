const {test}=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
global.THREE=THREE;
global.window={SCP:{}};
require('../js/navigation.js');
const {faceVisible}=window.SCP.nav;
function fixture(){
 const camera=new THREE.PerspectiveCamera(69,16/9,.03,80);
 const mesh=new THREE.Group(),head=new THREE.Group();
 mesh.add(head);mesh.userData.head=head;
 head.position.y=1.39;head.rotation.x=.67;
 const n={mesh,x:0,z:0,yaw:Math.PI};
 const g={camera,canSeePoint:()=>true,pointInView(v){
   const a=v.clone().project(camera);
   return Math.abs(a.x)<1&&Math.abs(a.y)<1&&Math.abs(a.z)<1;
 }};
 const see=(x,z,pan=0)=>{
   camera.position.set(x,1.62,z);camera.lookAt(0,1.39,0);camera.rotateY(pan);
   return faceVisible(g,n,x,z);
 };
 return {g,n,see};
}
test('096 uses the rendered head normal even when cached body yaw disagrees',()=>{
 const {n,see}=fixture();
 for(const distance of [1.25,3,8,18]){
   assert.equal(see(0,distance),true);
   assert.equal(see(0,-distance),false);
   assert.equal(see(distance,.15),false);
   assert.equal(see(-distance,0),false);
 }
 n.mesh.rotation.y=Math.PI;
 assert.equal(see(0,3),false);
 assert.equal(see(0,-3),true);
});
test('096 rejects peripheral glimpses, partial occlusion of either eye, blink and hidden mesh',()=>{
 const {g,n,see}=fixture();
 assert.equal(see(0,3,.78),false);
 for(const sign of [-1,1]){
   g.canSeePoint=x=>sign*x<=0;
   assert.equal(see(0,3),false);
 }
 g.canSeePoint=()=>true;g.blinking=true;
 assert.equal(see(0,3),false);
 g.blinking=false;n.mesh.visible=false;
 assert.equal(see(0,3),false);
});
