'use strict';
const assert=require('node:assert/strict');
global.window={};
require('../js/util');require('../js/layout');require('../js/r6-hall-rooms');
const vm=require('node:vm'),fs=require('node:fs');
vm.runInNewContext(fs.readFileSync(require.resolve('../js/r6-side-rooms'),'utf8'),{window});
const S=window.SCP,seenCounts=new Map();
S.makeSignTex=()=>null;
const rooms=['room2doors','lockroom','room2elevator','room2pit','room3pit','room4pit','room3tunnel','room2servers2','room3servers2','room3gw','room3offices'];
const snap=L=>JSON.stringify([...L.cells.values()].map(c=>[c.c,c.r,c.special,c.open,c.items,Object.values(c.doors).map(d=>d?.id)]));
const mock=()=>{
 const W={solids:[],r6DoorPairs:[]};
 return {W,mats:{},addBox(m,w,h,d,x,y,z,r,solid){if(solid)W.solids.push({w,d,x,z})},addSign(){},addLight(){},addPickup(){}};
};
let paths=0,volumes=0,airlocks=0;
for(let i=0;i<300;i++){
 const seed='hall-r6:'+i,a=S.genLayout(seed,6),b=S.genLayout(seed,6),old=snap(a);
 S.assignR6Halls(a);S.assignR6Halls(b);
 assert.equal(snap(a),old);assert.deepEqual([...a.cells.values()].map(c=>c.hallType),[...b.cells.values()].map(c=>c.hallType));
 const ctx=mock(),types=new Set();
 for(const cell of a.cells.values()){
  if(!cell.hallType)continue;
  const id=cell.hallType;types.add(id);
  const x=S.worldX(cell.c),z=S.worldZ(cell.r),m=mock();
  assert.ok(S.decorateR6Halls(m,cell,id),id);
  const clear=(x,z)=>m.W.solids.every(b=>Math.abs(b.x-x)>b.w/2+.37||Math.abs(b.z-z)>b.d/2+.37);
  for(const [k,dir]of Object.entries(S.DIRS))if(cell.open[k]){
   for(let p=0;p<=4.1;p+=.1)assert.ok(clear(x+dir.dc*p,z-dir.dr*p),seed+' '+id+' '+k+' '+p);
   paths++;
  }
  volumes+=m.W.solids.length;
  S.decorateR6Halls(ctx,cell,id);
 }
 for(const id of types)seenCounts.set(id,(seenCounts.get(id)||0)+1);
 for(const p of ctx.W.r6DoorPairs){
  const [a,b]=p.pair;
  a.x=4;a.z=0;b.x=9;b.z=0;
  const g={area:'facility',world:{r6DoorPairs:[p]},player:{x:4,z:0},setDoor(d,v){d.open=v}};
  a.open=true;b.open=false;
  S.tickR6Halls(g,.2);b.open=true;
  S.tickR6Halls(g,.25);assert.ok(a.open&&b.open,'do not close on player');
  g.player.x=6;S.tickR6Halls(g,.025);assert.ok(!a.open&&b.open,'old leaf closes after new leaf');
  airlocks++;
 }
}
for(const id of rooms)assert.ok(seenCounts.has(id),id+' never generated');
const sidel=S.genLayout('side-pair',6),free=[...sidel.cells.values()].filter(c=>!c.special); for(const c of free.slice(5,16))c.sideType='dummy'; S.assignR6Halls(sidel); assert.ok(free.every(c=>!c.sideType||!c.hallType));
const old=S.genLayout('unchanged',5);S.assignR6Halls(old);assert.ok([...old.cells.values()].every(c=>!c.hallType));
console.log(JSON.stringify({seeds:300,walkablePortAxes:paths,staticColliderVolumes:volumes,interlocks:airlocks,types:Object.fromEntries(seenCounts)}));
