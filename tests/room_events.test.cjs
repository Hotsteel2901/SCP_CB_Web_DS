'use strict';
// Exercise the production room event handlers with controlled visibility,
// elapsed time and cell connectivity. Rendering is not required.
const assert=require('node:assert/strict');
const test=require('node:test');
global.THREE=require('../lib/three.min.js');
global.window={SCP:{audio:{neckSnap(){},doorBreak(){},tone(){},burst(){}},
  models:{buildBear:()=>new THREE.Group()},i18n:{t:s=>s}}};
for(const name of ['util','layout','room-safety','scps'])require('../js/'+name);
const S=window.SCP;

function fixture(events=[],kind='testroom'){
  const cells=new Map(),get=(x,z)=>cells.get(S.key(x,z));
  const tile=(c,r,special)=>{const cell={c,r,zone:'LCZ',open:{},special};cells.set(S.key(c,r),cell);return cell;};
  const origin=tile(4,0,{type:kind});
  const hall=tile(5,0);hall.open.w=hall.open.e=true;hall.hallType='room2elevator';
  const room={cell:origin,cx:0,cz:0,toWorld:(x,z)=>({x,z})};
  const g={layout:{seed:'boundary',cells,get,version:6},state:'play',area:'facility',
    breach:true,scene:new THREE.Scene(),worn:{},rng:S.makeRng('fixture'),
    npcs:{p173:{mesh:new THREE.Group(),active:true,x:14,z:0,hasLastSeen:true}},
    world:{spawn:{},rooms:{[kind]:room},events,testWindow:{glass:{visible:true}},isWalkable:()=>true},
    player:{x:0,z:0,yaw:0,pitch:0},time:5,canSeePoint:()=>true,canSee173:()=>false,
    camera:new THREE.PerspectiveCamera(75,1,.01,100),
    canSeeStatueBody:()=>false,msg(){},subtitle(){},achievements:[],achv(id){this.achievements.push(id);}};
  S.attachScps(g);
  return {g,E:g.npcs.extra,origin,hall};
}

for(const type of ['testroom173','closet173']){
  test(type+' respects origin, destination and player clearance',()=>{
    const event={type,cx:0,cz:0,done:false,phase:0};
    const {g,E}=fixture([event],type==='testroom173'?'testroom':'closets');
    const actor=g.npcs.p173;
    g.canSee173=()=>true;
    E.roomEvents(.02);
    assert.equal(actor.x,14);
    g.canSee173=()=>false;
    g.canSeeStatueBody=()=>true;
    E.roomEvents(.02);
    assert.equal(actor.x,14);
    assert.equal(event.done,false);
    g.blinking=true;
    E.roomEvents(.02);
    assert.notEqual(actor.x,14);
    assert.equal(actor.hasLastSeen,false);
    assert.equal(actor.mesh.position.x,actor.x);
    assert.ok(Math.hypot(actor.x,actor.z)>=1.25);
    if(type==='testroom173'){
      actor.x-=1;
      E.roomEvents(13);
      assert.equal(actor.x,1.92);
      assert.equal(g.world.testWindow.glass.visible,true);
    }
  });
}

test('1048-A requires a connected hall and can return on a one-hall map',()=>{
  const {g,E,origin}=fixture(),a=E.bearA;
  g.blinking=true;
  a.update(.1);
  assert.equal(a.placed,false);
  origin.open.e=true;
  a.update(.1);
  assert.equal(a.placed,true);
  assert.equal(a.x,8);
  assert.equal(a.reloc,1);
  a.update(25);
  assert.equal(a.placed,false);
  a.update(3);
  assert.equal(a.placed,false);
  a.update(2.1);
  assert.equal(a.placed,true);
  assert.equal(a.reloc,2);
});

test('checkpoint greeting can finish when turning through an exit',()=>{
  const {g,E}=fixture([],'checkpoint');
  const b=E.bear;
  Object.assign(b,{x:1.2,z:0,state:'wave',t:.45});
  g.player.x=5;
  g.player.yaw=-Math.PI/2;
  g.blinking=true;
  b.update(.4);
  assert.equal(b.state,'wave');
  g.blinking=false;
  g.camera.position.set(5,1,0);
  g.camera.lookAt(1.2,.48,0);
  b.update(.02);
  assert.equal(b.state,'wave');
  assert.equal(b.mesh.visible,true);
  g.camera.lookAt(9,1,0);
  b.update(.02);
  assert.equal(b.state,'gone');
  assert.deepEqual(g.achievements,['a1048']);
});

test('switching floors clears both exposure timers, shadow geometry and shake',()=>{
  const score={type:'compulsion012',timer:1.9};
  const lamp={type:'lamps205',timer:5.8,count:1,shadows:[{visible:true}]};
  const {g,E}=fixture([score,lamp]);
  Object.assign(E.bearA,{x:0,z:0,state:'shriek',t:1});
  g.area='odim';
  E.roomEvents(.01);
  assert.equal(score.timer,0);
  assert.equal(lamp.timer,0);
  assert.equal(lamp.count,0);
  assert.equal(lamp.shadows[0].visible,false);
  assert.deepEqual(E.roomMotion(.01),{x:0,z:0,shake:0});
});

test('1048-A cannot resume a silent attack after leaving',()=>{
  for(const state of ['windup','shriek']){
    const {g,E}=fixture();
    const a=E.bearA;
    Object.assign(a,{x:0,z:0,placed:true,t:.4,seenT:.5,state});
    g.area='odim';
    a.update(.1);
    g.area='facility';
    a.update(10);
    assert.equal(a.state,'gone');
    assert.equal(a.mesh.visible,false);
  }
});

test('1000 R6 seeds offer a connected 1048-A corridor after hall decoration',()=>{
  require('../js/r6-side-rooms.js');
  require('../js/r6-hall-rooms.js');
  let noPlain=0;
  for(let seed=0;seed<1000;seed++){
    const L=S.genLayout(String(seed),6);
    const straight=[...L.cells.values()].filter(c=>c.zone==='LCZ'&&!c.special&&!c.sideType&&
      Object.values(c.open).filter(Boolean).length===2&&(c.open.n&&c.open.s||c.open.e&&c.open.w));
    if(!straight.some(c=>!c.hallType))noPlain++;
    const {g}=fixture();
    g.layout=L;
    g.blinking=true;
    S.attachScps(g);
    const a=g.npcs.extra.bearA;
    for(const c of straight){
      const dir=c.open.n?S.DIRS.n:S.DIRS.e;
      g.player.x=S.worldX(c.c+dir.dc);
      g.player.z=S.worldZ(c.r+dir.dr);
      a.update(.01);
      if(a.placed)break;
    }
    assert.ok(a.placed,'no spawn for seed '+seed);
    assert.equal(Math.hypot(g.player.x-a.x,g.player.z-a.z),S.CELL);
    assert.equal(a.state,'idle');
  }
  assert.ok(noPlain>0,'fallback coverage');
  console.log('Seeds requiring a decorated corridor:',noPlain);
});

test('1048-A does not react through obstructions or a doorway, but warns on hall entry',()=>{
  const {g,E,origin}=fixture(),a=E.bearA;
  origin.open.e=true;g.blinking=true;
  a.update(.01);g.blinking=false;
  g.player.x=3.99;
  a.update(1);
  assert.equal(a.state,'idle');
  g.player.x=4.1;
  g.canSeePoint=()=>false;
  a.update(1);
  assert.equal(a.state,'idle');
  g.canSeePoint=()=>true;
  a.update(.01);a.update(.25);
  assert.equal(a.state,'shriek');
  a.update(.1);
  assert.ok(Math.abs(E.roomMotion(.01).shake)>.01);
  g.player.x=3.8;
  a.update(.01);
  assert.equal(a.state,'gone');
  assert.equal(E.roomMotion(.01).shake,0);
});

test('1048-A crossing on foot or sprinting commits the shriek and delayed death across doors',()=>{
  for(const fps of [30,60,120])for(const speed of [3.5,6.6])for(const axis of ['x','z']){
    const {g,E,hall}=fixture(),a=E.bearA;
    if(axis==='z')hall.open={n:true,s:true};
    Object.assign(a,{x:8,z:0,placed:true,t:0});
    Object.assign(g.player,{x:8,z:0});
    const dt=1/fps;
    let peak=0,death,cries=0;
    g.subtitle=()=>{cries++;};
    g.die=id=>{death=id;g.dead=true;};
    for(let offset=-4.1;offset<4.4;offset+=speed*dt){
      g.player[axis]=a[axis]+offset;
      a.update(dt);
      peak=Math.max(peak,Math.abs(E.roomMotion(dt).shake));
    }
    assert.equal(cries,1);
    assert.ok(peak>.04);
    assert.equal(a.state,'exposed');
    assert.equal(a.mesh.visible,true);
    g.steadyView=true;
    assert.equal(E.roomMotion(dt).shake,0);
    for(let i=0;i<fps*3;i++)a.update(dt);
    assert.equal(a.state,'growth');
    assert.equal(death,undefined);
    for(let i=0;i<fps*15;i++)a.update(dt);
    assert.equal(death,'d1048');
  }
});

test('R9 assigns 1048-A only to corridors that can be bypassed',()=>{
  require('../js/r6-side-rooms.js');
  require('../js/r6-hall-rooms.js');
  for(let seed=0;seed<1000;seed++){
    const L=S.genLayout('bear-'+seed,9),cells=[...L.cells.values()];
    const detours=cells.filter(c=>c.bypass);
    assert.equal(detours.length,2);
    const {g}=fixture();
    g.layout=L;g.blinking=true;
    S.attachScps(g);
    const a=g.npcs.extra.bearA;
    for(const c of detours){
      const dir=c.open.n?S.DIRS.n:S.DIRS.e;
      const entry=L.get(c.c+dir.dc,c.r+dir.dr),exit=L.get(c.c-dir.dc,c.r-dir.dr);
      const reachable=new Set([entry]);
      for(const tile of reachable)for(const [side,d] of Object.entries(S.DIRS)){
        if(!tile.open[side])continue;
        const next=L.get(tile.c+d.dc,tile.r+d.dr);
        if(!next.bypass&&next.zone==='LCZ'&&!next.special)reachable.add(next);
      }
      assert.ok(reachable.has(exit),'detour blocked at seed '+seed);
      g.player.x=S.worldX(entry.c);g.player.z=S.worldZ(entry.r);
      Object.assign(a,{placed:false,cool:0,x:undefined,z:undefined});
      a.update(.01);
      assert.ok(a.placed);
      assert.ok(L.get(S.colOf(a.x),S.rowOf(a.z)).bypass);
    }
  }
});
