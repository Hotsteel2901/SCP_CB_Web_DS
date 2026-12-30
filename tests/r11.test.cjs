const {test}=require('node:test');
const assert=require('node:assert/strict');
const {S}=require('./world-fixture.cjs');
test('1000 R11 maps separate the LCZ key and EZ wood door, and omit dummy lifts',()=>{
  for(let i=0;i<1000;i++){
    const L=S.genLayout('facilities-'+i),rooms=[...L.cells.values()];
    assert.equal(L.revision,11);
    assert.deepEqual(rooms.filter(c=>c.sideType==='room2scps').map(c=>c.zone),['LCZ']);
    assert.deepEqual(rooms.filter(c=>c.hallType==='room860').map(c=>c.zone),['EZ']);
    assert.ok(rooms.filter(c=>c.hallType==='filterGallery').length<=1);
    assert.ok(!rooms.some(c=>c.hallType==='room2elevator'||c.hallNarrative));
    const door=rooms.find(c=>c.hallType==='room860');
    assert.ok(!door.sideType&&!door.special&&!door.span);
    assert.ok(S.findPath(L,L.get(4,0),door));
  }
});

test('both forest thresholds are walkable, the divider blocks passage and there is only one physical key',()=>{
  const {world}=require('./world-fixture.cjs');
  for(const seed of ['R9-557','DEAD-CIRCUIT-06','R11']){
    const [L,w,g]=world(seed,11);
    const active=id=>w.pickups.filter(p=>p.id===id&&!p.taken);
    const tile=p=>L.get(S.colOf(p.x),S.rowOf(p.z));
    assert.equal(active('key860').length,1);
    assert.equal(tile(active('key860')[0]).sideType,'room2scps');
    assert.equal(tile(active('scp500')[0]).special.type,'room035');
    assert.equal(tile(active('d500')[0]).special.type,'roomscps2');
    const [a,b]=w.forestDoors;
    assert.equal(w.isWalkable((a.x+b.x)/2,(a.z+b.z)/2,.36),false);
    for(const [from,to] of [[a,b],[b,a]]){
      assert.ok(w.isWalkable(from.approach.x,from.approach.z,.36));
      assert.ok(w.isWalkable(from.exit.x,from.exit.z,.36));
      g.player={...from.approach,yaw:Math.atan2(from.approach.x-from.x,from.approach.z-from.z)};
      assert.equal(from.available(),true);
      assert.equal(to.available(),false);
      assert.equal(S.selectInteraction(g)?.it?.x,from.x);
      g.player=from.exit;
      assert.equal(to.available(),true);
    }
  }
});

test('B1 patrol beats complete with the built racks, both lift wells and the shut gate',()=>{
  const {world}=require('./world-fixture.cjs');
  const [,w,g]=world('B1-939-R8',11);
  const m=S.storage939Plan;
  Object.assign(g,{area:'storage939',state:'play',breach:true,notarget:true,player:m.start});
  const model=S.models.build939,move=S.characters.gait,audio=S.audio;
  try{
    S.models.build939=()=>new (require('../lib/three.min.js').Group)();
    S.characters.gait=()=>{};
    S.audio={whisper939(){}};
    const guards=S.spawnStorage939(g);
    const counts=[0,0,0];
    for(let j=0;j<30*48;j++){
      guards.forEach((e,i)=>{
        const prev=e.patrolIndex;
        e.update(1/30);
        if(e.patrolIndex!==prev)counts[i]++;
        assert.ok(!w.storage939.solids.some(b=>S.circleVsAabb(e.x,e.z,.38,b)));
      });
    }
    assert.ok(counts.every(n=>n>=8),counts.join(','));
  }finally{
    S.models.build939=model;S.characters.gait=move;S.audio=audio;
  }
});
