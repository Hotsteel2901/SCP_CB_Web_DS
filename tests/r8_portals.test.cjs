/* Exercise the actual map builder's gameplay collision data with rendering elided. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const THREE=require('../lib/three.min.js'),base=path.join(__dirname,'..');
const scope=vm.createContext({window:{SCP:{game:{}}},THREE,console});
for(const file of ['util','layout','models','character-art','rooms','intake','map','endgame','r6-side-rooms','r6-hall-rooms','r6-maintenance','storage939']){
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
function world(seed,version=6){
 const g={layout:S.genLayout(seed,version),scene:new THREE.Scene(),TEX:new Proxy({},{get:()=>blank}),ICONS:{doc_tex:blank},area:'facility'};
 return [g.layout,S.buildWorld(g)];
}
const observed=[], legacy=[];
const legacyProgress=[];
let totals=0, readers=0;
for(const [seed,version] of [['DEAD-CIRCUIT-06',6],['DOOR-173-R6',5],...Array.from({length:5},(_,i)=>['R5/return/'+i,5]),...Array.from({length:+process.env.SEEDS||32},(_,i)=>['实几何/R8/'+i,6])]){
 const [layout,w]=world(seed,version);
 for(const d of layout.doors)d.amount=1;

 for(const cell of layout.cells.values())for(const side of ['n','e']){
  if(!cell.open[side])continue;
  const {dc,dr}=S.DIRS[side],mx=S.worldX(cell.c)+4*dc,mz=S.worldZ(cell.r)-4*dr;
  const eq=(u,v)=>[mx+u*dc+v*dr,mz-u*dr+v*dc];
  const standing=(...a)=>w.isWalkable(...eq(...a),.362);
  const lanes=[-.75,-.5,-.25,0,.25,.5,.75].filter(v=>Array.from({length:13},(_,i)=>i/4-1.5).every(u=>standing(u,v)));
  if(version===6)totals++;
  if(!lanes.length)(version===6?observed:legacy).push([seed,cell.special?.type||cell.hallType||cell.sideType||'',layout.get(cell.c+dc,cell.r+dr).special?.type||'',side,mx,mz]);
  const door=cell.doors[side];
  if(!door||version!==6)continue;
  const it=w.interact.find(i=>i.door===door);
  assert.ok(it?.readers?.length===2, 'door lacks two readers');
  door.amount=0;
  assert.equal(standing(0,0),door.broken,'an intact closed door blocks passage');
  for(const [u,reader] of [[-1.23,dr>0?it.readers[1]:it.readers[0]],[1.23,dr>0?it.readers[0]:it.readers[1]]]){
    assert.ok(standing(u,0),JSON.stringify({seed,side,mx,mz,u,type:cell.special?.type}));
    const [x,z]=eq(u,0);
    assert.ok(Math.hypot(x-reader.x,z-reader.z)<2.35);
    assert.ok(S.losClear(layout,x,z,reader.x,reader.z,.7));
    readers++;
  }
  door.amount=1;
 }
 if(version===5){
  // Quarter-metre connected-component scan, with unchanged doors and player
  // radius. Report actual access instead of equating straight-lane failures with softlocks.
  const step=.25, origin=w.spawn.chamber, visited=new Set(),seen=new Set();
  const open=[{x:Math.round(origin.x/step),z:Math.round(origin.z/step)}];
  while(open.length){
    const q=open.pop(),k=q.x+','+q.z;
    if(seen.has(k))continue;seen.add(k);
    const x=q.x*step,z=q.z*step;
    if(!w.isWalkable(x,z,.362))continue;
    visited.add(S.key(S.colOf(x),S.rowOf(z)));
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])open.push({x:q.x+dx,z:q.z+dz});
  }
  legacyProgress.push({seed,visited:visited.size,total:layout.cells.size,blocked:Object.entries(w.rooms).filter(([,r])=>!visited.has(S.key(r.cell.c,r.cell.r))).map(([name])=>name)});
 }else{
  const room=w.rooms.room079,pos=room.toWorld(0,-1.35);
  assert.equal(w.isWalkable(pos.x,pos.z,.36),false,'inside new 079 desk');
  const safe=w.nearestSafeFacilityPosition(pos.x,pos.z);
  assert.ok(safe && w.isWalkable(safe.x,safe.z,.36));
  assert.equal(layout.get(S.colOf(safe.x),S.rowOf(safe.z)),room.cell);
 }
}
assert.deepEqual(observed,[]);
console.log(`PASS ${totals} R6 facility portals: player-radius clearance through both mouths; ${readers} reader approaches, closed intact panels block traversal`);
console.log(`Legacy v5: ${legacy.length} portals have less than 3m of straight clear approach, not counted as validated R6 geometry`);

console.log('Legacy v5 quarter-metre flood:',JSON.stringify(legacyProgress));
assert.ok(legacyProgress.every(r=>!r.blocked.length), JSON.stringify(legacyProgress));
