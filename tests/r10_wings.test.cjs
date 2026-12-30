const assert=require('node:assert/strict');
const {test}=require('node:test');
const {S,world}=require('./world-fixture.cjs');

test('R10 extends every wing without moving checkpoint seals or detaching door panels',()=>{
  let runs=0,metres=0;
  for(let i=0;i<1000;i++){
    const L=S.genLayout('gallery-'+i,10);
    assert.equal(L.revision,10);
    for(const d of L.doors){
      const cell=L.get(d.c,d.r);
      assert.equal(cell.doors[d.side],d);
      if(d.checkpoint)assert.equal(d.c,4);
    }
    const zones=new Set();
    for(const c of L.cells.values())if(c.span){
      assert.ok(!c.special&&!c.sideType&&!c.hallType);
      assert.ok(c.open.e&&c.open.w&&!c.open.n&&!c.open.s);
      if(c.span.index!==1)continue;
      zones.add(c.zone);runs++;
      const n=c.span.length;
      assert.ok([2,3].includes(n));
      metres+=S.CELL*n;
      for(let j=0;j<n;j++){
        const mid=L.get(c.c+j,c.r);
        assert.equal(mid.span.index,j+1);
        if(j)assert.ok(!mid.doors.w);
        if(j<n-1)assert.ok(!mid.doors.e);
      }
      for(const dz of [-1.4,0,1.4]){
        const z=S.worldZ(c.r)+dz;
        assert.ok(S.losClear(L,S.worldX(c.c),z,S.worldX(c.c+n-1),z));
      }
    }
    assert.equal(zones.size,3);
  }
  console.log({runs,metres});
});

test('R10 interior seams leave three clear walking lanes with solid flank walls',()=>{
  const [L,w]=world('gallery-COLLISION',10);
  for(const c of L.cells.values())if(c.span){
    const x=S.worldX(c.c),z=S.worldZ(c.r);
    for(let i=-15;i<=15;i++){
      for(const u of [-1.23,0,1.23]){
        if(c.span.index===1&&i< -10||c.span.index===c.span.length&&i>10)continue;
        assert.ok(w.isWalkable(x+i/4,z+u,.36));
      }
      for(const u of [-2,2])assert.ok(!w.isWalkable(x+i/4,z+u,.36));
    }
  }
});
