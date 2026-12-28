const assert=require('node:assert/strict');
const test=require('node:test');
const {S,world}=require('./world-fixture.cjs');

test('a thin partition with a clear endpoint still stops dropped cards',()=>{
  const wall=S.aabb(0,-.55,2,.03,0,2);
  const g={area:'storage939',player:{x:0,z:0,yaw:0},world:{collidersNear:()=>[wall]}};
  assert.equal(S.dropPosition(g).z,0);
  g.player.yaw=Math.PI;
  assert.equal(S.dropPosition(g).z,1.1);
});

test('drops cannot put a required key behind either face of a closed door',()=>{
  const [layout,w,g]=world('R8-NORMAL-01');
  const d=layout.get(4,0).doors.n;
  for(const sign of [-1,1]){
    g.player={x:d.x,z:d.z+sign*.69,yaw:sign>0?0:Math.PI};
    d.amount=0;
    assert.equal(S.dropPosition(g).z,g.player.z);
    d.amount=1;
    assert.ok((S.dropPosition(g).z-d.z)*sign<0);
  }
});
