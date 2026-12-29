'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {S,world}=require('./world-fixture.cjs');

test('914 dial follows all detents at variable frame rates and both lift landings remain clear',()=>{
  const [L,w,g]=world('B1-939-R8',10);
  const r=w.rooms.storage939;
  for(const x of [-2.08,2.08]){
    for(let i=0;i<=22;i++){
      const p=r.toWorld(x,-2.08+i*.1);
      assert.ok(w.isWalkable(p.x,p.z,.362));
    }
  }
  const p=w.spawn.m914.knob,o=w.rooms.room914.toWorld(-.4,-1.4);
  assert.equal(p.x,o.x);assert.equal(p.z,o.z);
  for(const fps of [30,60,120]){
    for(const setting of [0,1,2,3,4,0]){
      const s={setting,busy:0};
      for(let i=0;i<fps/2;i++)w.update914(1/fps,s);
      assert.ok(Math.abs(w.dial914.rotation.z-(2-setting)*Math.PI/5)<1e-6);
    }
  }
  for(const d of L.doors){
    d.amount=1;w.updateDoor(d);
    assert.equal(d.p1.position.x,-d.p2.position.x);
    assert.ok(-d.p1.position.x>1.78);
  }
});
