const {test}=require('node:test');
const assert=require('node:assert/strict');
const {world,S}=require('./world-fixture.cjs');

test('R9 signs agree with shortest paths through actual doorways',()=>{
  let count=0;
  for(let i=0;i<12;i++){
    const layout=S.genLayout('transit-'+i,9);
    const routes=S.facilityRoutes(layout);
    const zones=new Set();
    for(const [cell,exits] of routes)for(const [side,{goal,steps,name}] of Object.entries(exits)){
      const {dc,dr}=S.DIRS[side],next=layout.get(cell.c+dc,cell.r+dr);
      assert.ok(S.canTraverse(cell,side,next));
      assert.equal(S.findPath(layout,cell,goal).length,steps+1);
      assert.equal(S.findPath(layout,next,goal).length,steps);
      assert.ok(name.every(Boolean));
      zones.add(cell.zone);
      count++;
    }
    assert.equal(zones.size,3);
  }
  assert.ok(count>0);
});

test('R9 corner cores have collision and the clear cross leads to every portal',()=>{
  const [layout,w]=world('R9-TRANSIT',9);
  for(const door of layout.doors)door.amount=1;
  const zones=new Set();
  for(const c of layout.cells.values()){
    if(c.hallType||c.special||c.sideType)continue;
    const x=S.worldX(c.c),z=S.worldZ(c.r);
    for(const u of [-3,3])for(const v of [-3,3])assert.ok(!w.isWalkable(x+u,z+v,.362));
    for(const [d,{dc,dr}] of Object.entries(S.DIRS)){
      if(!c.open[d])continue;
      for(let i=0;i<=16;i++)assert.ok(w.isWalkable(x+dc*i/4,z-dr*i/4,.362));
    }
    zones.add(c.zone);
  }
  assert.equal(zones.size,3);
});

test('R10 still connects all objectives when both bear halls, gas and 096 are avoided',()=>{
  for(let i=0;i<1000;i++){
    const L=S.genLayout('detours-'+i),cells=[...L.cells.values()];
    const hazards=cells.filter(c=>c.hazardRoute);
    assert.deepEqual(hazards.map(c=>c.special.type).sort(),['corridor096','gasCorridor']);
    const reached=new Set([L.get(4,0)]);
    for(const c of reached)for(const [side,{dc,dr}] of Object.entries(S.DIRS)){
      const next=L.get(c.c+dc,c.r+dr);
      if(S.canTraverse(c,side,next)&&!next.bypass&&!next.hazardRoute)reached.add(next);
    }
    assert.equal(reached.size,cells.length-4,L.seed);
    for(const c of cells){
      if(c.special&&!c.hazardRoute&&c.special.type!=='checkpoint')
        assert.equal(Object.values(c.open).filter(Boolean).length,1,c.special.type);
    }
  }
});
