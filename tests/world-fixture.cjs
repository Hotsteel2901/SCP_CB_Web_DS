/* Exercise the actual map builder's gameplay collision data with rendering elided. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const THREE=require('../lib/three.min.js'),base=path.join(__dirname,'..');
const scope=vm.createContext({window:{SCP:{game:{}}},THREE,console});
for(const file of ['util','interaction','layout','models','character-art','rooms','intake','map','endgame','r6-side-rooms','r6-hall-rooms','r6-maintenance','storage939']){
 vm.runInContext(fs.readFileSync(path.join(base,'js',file+'.js'),'utf8'),scope,{filename:file});
}
const S=scope.window.SCP;
const mock=new Proxy({}, {get:()=>()=>mock});
const blank=new THREE.Texture();
scope.document={createElement:()=>({getContext:()=>mock})};
S.fx={std:({normalStrength,...o})=>new THREE.MeshStandardMaterial(o),cv:()=>({getContext:()=>mock})};
S.mergeGeos=()=>new THREE.BoxGeometry(.001,.001,.001);
S.finishFacility=()=>{};S.makeSignTex=()=>blank;
S.destinationPlates=c=>({material:new THREE.MeshBasicMaterial(),geometry:new Map([...c.values()].map(c=>[c,new THREE.PlaneGeometry(1,1)]))});
function world(seed,version=6,difficulty='safe'){
 const g={difficulty,layout:S.genLayout(seed,version),scene:new THREE.Scene(),TEX:new Proxy({},{get:()=>blank}),ICONS:{doc_tex:blank},area:'facility'};
 g.world=S.buildWorld(g); return [g.layout,g.world,g];
}
module.exports={world,S};
