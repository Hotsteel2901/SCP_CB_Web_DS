const test = require('node:test');
const assert = require('node:assert/strict');
global.window={};
for(const f of ['util','layout','navigation'])require('../js/'+f);
const S=window.SCP;
const box=(x,z,w,h)=>S.aabb(x,z,w/2,h/2,0,2);
function fixture(){
  const door={amount:1,aabb:box(4,0,.5,2.6)};
  const a={c:4,r:0,open:{e:true},doors:{e:door}};
  const b={c:5,r:0,open:{w:true},doors:{w:door}};
  const cells=new Map([['4,0',a],['5,0',b]]);
  const solids=[box(4,2.6,.4,2.8),box(4,-2.6,.4,2.8)];
  const g={npcs:{extra:{p966:[],p939:[]}},layout:{cells,get:(c,r)=>cells.get(S.key(c,r))},
    world:{collidersNear(){return door.amount<.7?[...solids,door.aabb]:solids;}}};
  return {g,solids,door};
}
function pursue(g,n,x,z,speed,radius,pass){
  const trace=[];
  for(let tick=0;tick<1200;tick++){
    const p=S.nav.roomWaypoint(g,n,x,z,1/60,pass);
    assert.ok(p,JSON.stringify({n,x,z}));
    const dx=p.x-n.x,dz=p.z-n.z,d=Math.hypot(dx,dz),scale=Math.min(1,speed/(60*d));
    const boxes=g.world.collidersNear();
    Object.assign(n,S.resolveCircle(n.x+dx*scale,n.z+dz*scale,radius,boxes));
    assert.ok(boxes.every(b=>!S.circleVsAabb(n.x,n.z,radius-.0001,b)));
    trace.push({x:n.x,z:n.z});
    if(Math.hypot(x-n.x,z-n.z)<.05)return trace;
  }
  assert.fail('actor stalled '+JSON.stringify(trace.slice(-5)));
}
test('049 follows around clinic table without cutting corners',()=>{
  const {g,solids}=fixture(),n={x:-2.05,z:-1};
  solids.push(box(0,-1.6,3.4,2));
  const trace=pursue(g,n,2.3,-1,1.45,.34);
  assert.ok(trace.some(p=>p.z>-.27));
});
test('096 clears an offset doorway and avoids the next room’s occupied centre',()=>{
  const {g,solids}=fixture(),n=g.npcs.p096={x:-3,z:2};
  solids.push(box(-1,1.3,1.7,3.6),box(2,0,.65,1.65),box(8,0,2.5,2.5));
  const trace=pursue(g,n,10,0,8.6,.29);
  assert.ok(trace.some(p=>Math.abs(p.x-4)<.1&&Math.abs(p.z)<.9));
});
test('966 detour invalidated when route closes; no diagonal shortcut past solid wall',()=>{
  const {g,solids,door}=fixture(),n={x:-2.5,z:0};
  g.npcs.extra.p966.push(n);
  solids.push(box(.5,0,.45,3));
  assert.ok(S.nav.roomWaypoint(g,n,7,0,1/60));
  door.amount=0;
  assert.equal(S.nav.roomWaypoint(g,n,7,0,1/60),null);
  door.amount=1;
  pursue(g,n,7,0,1.7,.32);
  solids.push(box(8,0,.45,8));
  assert.equal(S.nav.roomWaypoint(g,n,10,0,1/60),null);
});
test('closed doors may be approached for opening but are never bypassed',()=>{
  const {g,door}=fixture(),n={x:-1.5,z:0};
  door.amount=0;
  assert.ok(S.nav.roomWaypoint(g,n,6,0,.016,()=>true).x>3);
  assert.equal(door.amount,0);
  assert.equal(S.nav.roomWaypoint(g,n,6,0,.016),null);
});
test('unexpected block invalidates a detour; separating an overlapping disc uses normal physics',()=>{
  const {g,solids}=fixture(),n={x:-2,z:0};
  solids.push(box(0,0,1,2));
  const first=S.nav.roomWaypoint(g,n,2,0,.016);
  solids.push(box(first.x,first.z,.25,.25));
  const changed=S.nav.roomWaypoint(g,n,2,0,.016);
  assert.notDeepEqual(changed,first);
  pursue(g,n,2,0,1.45,.34);
  const shelf=box(n.x+.42,n.z,.24,1.0);
  solids.push(shelf);
  const correction=S.nav.roomWaypoint(g,n,1,1,.016);
  assert.ok(correction.x<n.x);
  assert.ok(!S.circleVsAabb(correction.x,correction.z,.3399,shelf));
});
test('seeded pursuit makes progress from both sides of a freestanding obstacle',()=>{
  const rng=S.makeRng('wander');
  const sample=()=>({x:rng.range(-3.4,3.4),z:rng.range(-3.4,3.4)});
  let count=0;
  for(let i=0;i<500;i++){
    const n=sample(),target=sample(),{g,solids}=fixture();
    const shelf=S.aabb(0,0,rng.range(.4,2.4),rng.range(.4,2.4));
    if([n,target].some(p=>S.circleVsAabb(p.x,p.z,.36,shelf)))continue;
    solids.push(shelf);
    pursue(g,n,target.x,target.z,1.45,.34);
    count++;
  }
  assert.ok(count>250);
});
test('actual rotated clinic and ward spawns can pursue through the exit after opening',()=>{
  const {world}=require('./world-fixture.cjs');
  for(const seed of ['R8-ENCOUNTERS','DEAD-CIRCUIT-06']){
    const [layout,w,g]=world(seed);
    const doctor={...w.spawn.p049}, pack=w.spawn.p966.map(n=>({...n}));
    g.npcs={extra:{p966:pack}};
    for(const d of layout.doors)d.amount=1;
    for(const n of [doctor,...pack]){
      const r=n===doctor?w.rooms.room049:w.rooms.room966;
      const goal=r.toWorld(0,4.7);
      const trace=pursue(g,n,goal.x,goal.z,n===doctor ? 1.45 : .95,n===doctor ? .34 : .32);
      assert.ok(trace.length>10);
      assert.notEqual(S.nav.cell(layout,n.x,n.z),r.cell);
    }
  }
});
