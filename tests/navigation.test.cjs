'use strict';
const assert = require('node:assert/strict');
global.window = {};
for (const name of ['util','layout','navigation']) require('../js/' + name);
const S = window.SCP;

// Two parallel corridors with cross-links at each end.
function fixture() {
  const cells = new Map();
  const get = (c,r) => cells.get(S.key(c,r));
  for (let r=0;r<2;r++) for (let c=4;c<=6;c++) {
    cells.set(S.key(c,r), {c,r,open:{},doors:{}});
  }
  function link(c,r,side,door=null) {
    const dir = S.DIRS[side], a = get(c,r), b = get(c+dir.dc,r+dir.dr);
    a.open[side] = b.open[dir.opp] = true;
    a.doors[side] = b.doors[dir.opp] = door;
  }
  link(4,0,'e',{amount:1});
  link(5,0,'e',{amount:1});
  link(4,1,'e');
  link(5,1,'e');
  link(4,0,'n',{amount:1});
  link(6,0,'n');
  return {cells,get};
}

const layout=fixture(), actor={x:0,z:0};
const waypoint=()=>S.nav.roomWaypoint({layout},actor,16,0,1/120);
const start=layout.get(4,0), end=layout.get(6,0), mid=layout.get(5,0);
assert.deepEqual(waypoint(),{x:8,z:0});
mid.doors.e.amount=0;
assert.deepEqual(waypoint(),{x:0,z:-8},'distant closed door invalidates cached route immediately');
start.doors.n.amount=0;
assert.equal(waypoint(),null);
assert.equal(waypoint(),null);
mid.doors.e.broken=true;
assert.deepEqual(waypoint(),{x:8,z:0},'newly reachable route is used on next tick');
actor.x=16;
assert.deepEqual(waypoint(),{x:16,z:0});
actor.x=0;
assert.deepEqual(waypoint(),{x:8,z:0});
actor.z=2;
assert.deepEqual(waypoint(),{x:0,z:0});
actor.z=0;
mid.open.w=false;
assert.equal(waypoint(),null,'one-sided aperture rejected');
assert.equal(S.findPath(layout,start,end,S.nav.passOpen), null);
assert.equal(S.findPath(layout,{c:-1,r:50},{c:-1,r:50}),null);
mid.open.w=true;
assert.equal(S.findPath(layout,fixture().get(4,0),end,S.nav.passOpen)[0],start);

let rays=0;
function ray(x,z,a,b,expected) {
  for (const coords of [[x,z,a,b],[a,b,x,z]]) {
    assert.equal(S.losClear(layout,...coords,.65),expected,JSON.stringify(coords));
    rays++;
  }
}
ray(0,0,16,0,true);
ray(0,0,0,-8,false);
ray(0,0,8,-8,false);
ray(0,0,4,0,true);
ray(0,1.15,8,1.15,false);
ray(0,1.09,8,1.09,true);
ray(0,-1.9,8,4,false); // Centre of wall fits, outer edge clips the jamb.
ray(0,0,-3.9,0,false);
ray(0,0,-8,0,false);
ray(0,0,NaN,1,false);
ray(0,0,Infinity,0,false);
start.doors.e.amount=.7;
ray(0,.9,8,.9,false);
ray(0,.8,8,.8,true);
start.doors.e.amount=.64;
ray(0,0,8,0,false);
ray(0,0,3.95,0,false);
ray(4,0,8,0,false);
start.doors.e.broken=true;
ray(0,0,8,0,true);
start.doors.n.amount=1;
ray(0,0,0,-8,true);
ray(1.2,0,1.2,-8,false);

// Verify room centres and every shared aperture for generated R5/R6 layouts.
for(const version of [5,6]) {
  const L=S.genLayout('navigation regression',version);
  for(const c of L.cells.values()){
    const x=S.worldX(c.c), z=S.worldZ(c.r);
    assert.ok(S.losClear(L,x,z,x,z));
    for(const [side, dir] of Object.entries(S.DIRS)){
      const x2=x+dir.dc*S.CELL,z2=z-dir.dr*S.CELL;
      assert.equal(S.losClear(L,x,z,x2,z2),c.open[side]&&!c.doors[side]);
      if(c.doors[side]){
        c.doors[side].amount=1;
        assert.ok(S.losClear(L,x,z,x2,z2));
        c.doors[side].amount=0;
      }
    }
  }
}
console.log('PASS cached rerouting, blocked frontiers, R5/R6 door axes and',rays,'directional visibility checks');
