const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const S={audio:{beepOk(){},beepDeny(){},sting372(){},crack106(){},heartbeat(){}}};
const mock=vm.createContext({window:{SCP:S},THREE:{
  Mesh:class{constructor(){this.position={set(){}};this.rotation={};this.visible=true;}},
  BoxGeometry:class{}
}});
for(const f of ['util','layout','r6-side-rooms'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),mock);
S.makeSignTex=()=>null;
const kinds=['room2scps','room2poffices','room2poffices2'];
const sig=L=>JSON.stringify([L.doors.map(d=>[d.id,d.c,d.r,d.side,d.level]),[...L.cells.values()].map(c=>[c.c,c.r,c.zone,c.open,c.special,c.items])]);
for(let j=0;j<200;j++){
  const L=S.genLayout('SIDE-QA-'+j),before=sig(L);
  S.assignR6Side(L);assert.equal(sig(L),before,'side rooms may not mutate topology');
  const active=[...L.cells.values()].filter(c=>c.sideType);
  assert.equal(active.length,3);
  for(const c of active){
    assert.ok(!c.special&&kinds.includes(c.sideType));
    assert.equal(c.zone,c.sideType==='room2scps'?'LCZ':'EZ');
    assert.equal(Object.values(c.open).filter(Boolean).length,2);
    assert.ok((c.open.n&&c.open.s)||(c.open.e&&c.open.w));
  }
}
{const old=S.genLayout('SIDE-LEGACY',5);S.assignR6Side(old);assert.ok([...old.cells.values()].every(c=>!c.sideType));}
const L=S.genLayout('SIDE-GEOMETRY-2');S.assignR6Side(L);
const W={colliders:new Map(),pickups:[],interact:[]}, messages=[];
const g={seed:L.seed,layout:L,world:W,inv:{maxKeyLevel:()=>2},npcs:{p106:{state:'off',t:40,nextPuddle:120}},msg:s=>messages.push(s),subtitle(){},achv(){},player:{},remoteDoors:false,area:'facility'};
const mats=new Proxy({},{get:(_,k)=>k});
const ctx={game:g,W,mats,scene:{add(){}},addSign(){},addLight(){},
 addBox(m,w,h,d,x,y,z,ry,solid,c){
   if(!solid)return;const s=Math.abs(Math.sin(ry||0)),q=Math.abs(Math.cos(ry||0)),key=S.key(c.c,c.r);
   const list=W.colliders.get(key)||[];W.colliders.set(key,list);
   list.push(S.aabb(x,z,(w*q+d*s)/2,(w*s+d*q)/2,y-h/2,y+h/2));
 },
 addPickup(id,x,y0,z){W.pickups.push({id,x,y0,z});}
};
for(const c of L.cells.values())if(c.sideType)assert.equal(S.decorateR6Side(ctx,c,c.sideType),true);
for(const c of L.cells.values())if(c.sideType){
  const x=S.worldX(c.c),z=S.worldZ(c.r),east=c.open.e;
  const cbs=W.colliders.get(S.key(c.c,c.r));
  for(let s=-3.85;s<=3.85;s+=.05)assert.ok(!cbs.some(b=>b.y0<1.70&&b.y1>.08&&S.circleVsAabb(x+(east?s:0),z+(east?0:s),.38,b)),'main hall blocked: '+c.sideType);
}
assert.equal(W.r6SideDoors.length,9);
const ring=W.r6SideDoors.find(d=>d.flag==='side714');
const item=W.pickups.find(p=>p.id==='scp714');
const use=W.interact.find(i=>i.hint().includes('刷卡 · SCP-714'));
assert.ok(use&&item);
assert.equal(S.r6SidePickupBlocked(g,item),true);
use.action();assert.equal(g.side714,undefined);assert.match(messages.at(-1),/三级/);
g.inv.maxKeyLevel=()=>3;use.action();assert.equal(g.side714,true);assert.equal(S.r6SidePickupBlocked(g,item),false);
g.side714=false;S.syncR6Side(g);
assert.ok([...W.colliders.values()].flat().some(b=>S.circleVsAabb(ring.p.x,ring.p.z,.15,b)));
assert.equal(S.r6SidePickupBlocked(g,item),true);
const d=W.r6SideDoors.find(o=>o.flag==='sideDrL'),c=L.get(S.colOf(d.p.x),S.rowOf(d.p.z));
g.player={...d.p};S.tickR6Side(g,.025);assert.notEqual(g.sideDrL,true);
g.remoteDoors=true;S.tickR6Side(g,.025);assert.equal(g.sideDrL,true);
const x=S.worldX(c.c),z=S.worldZ(c.r);
if(c.open.e)g.player.z=z+Math.sign(d.p.z-z)*2.46;else g.player.x=x+Math.sign(d.p.x-x)*2.46;
S.tickR6Side(g,.025);assert.equal(g.sideDrLEcho,true);assert.equal(g.npcs.p106.nextPuddle,64);
S.tickR6Side(g,.025);assert.equal(g.npcs.p106.nextPuddle,64,'one shot');
assert.equal(W.r6SideDoors.find(o=>o.flag==='sideHarp').code,'7816');
assert.match(S.r6MaynardCode(L.seed),/^[1-9]{4}$/);
assert.equal(W.r6SideDoors.find(o=>o.flag==='sideMaynard').code,S.r6MaynardCode(L.seed));
console.log('PASS 200 seeds: R5 unchanged, 3 correctly shaped R6 rooms, topology/doors unchanged');
console.log('PASS physical open corridor, separated L3 blocker and pickup guard, distinct keypad codes and one-shot Dr. L remote event');
