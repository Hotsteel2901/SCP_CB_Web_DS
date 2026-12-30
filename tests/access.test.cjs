// Test connected player positions inside each room, not just its door threshold.
const {S,world}=require('./world-fixture.cjs');
const assert=require('node:assert/strict');
const issues=[];
let count=0,ports=0;
for(const revision of [6,9,10,11])for(const seed of ['DEAD-CIRCUIT-06','R8-ENCOUNTERS','R8-EVENTS',...Array.from({length:+process.env.EXTRA||0},(_,i)=>'room-access-'+i)]){
 const [L,w,g]=world(seed,revision,'euclid');
 assert.equal(w.saveStations.length,9,seed);
 for(const station of w.saveStations){
   const panel=w.interact.find(it=>it.station===station);
   assert.ok(panel,seed);
   g.player={...station,yaw:Math.atan2(station.x-panel.x,station.z-panel.z),pitch:0};
   const selected=S.selectInteraction(g);
   if(selected?.it!==panel)issues.push([seed,revision,station,selected?.pk?.id||'terminal lost priority']);
 }
 for(const d of L.doors)d.amount=1;
 // A geometry fixture after unlocking each unlockable side room.
 for(const d of w.r6SideDoors||[])if(d.flag){g[d.flag]=true;d.sync();}
 if(w.server096){
   const bay=w.server096;
   for(const side of [-1,1]){
     const door=bay.at(1.1,2.14*side);
     assert.ok(!w.isWalkable(door.x,door.z,.362),'shutters initially sealed');
     bay.setOpen(true,true);
     assert.ok(w.isWalkable(door.x,door.z,.362),'open shutter passable');
     bay.setOpen(false,true);
   }
   bay.setOpen(true,true);
   for(const v of [-1.05,0,1.05]){
     const p=bay.at(2.28,v),target=bay.at(3.13,v);
     g.player={...p,yaw:Math.atan2(p.x-target.x,p.z-target.z)};
     assert.ok(w.isWalkable(p.x,p.z,.362));
     const it=S.selectInteraction(g)?.it;
     assert.ok(it&&Math.hypot(it.x-target.x,it.z-target.z)<.01,'independent server lever');
   }
 }
 for(const cell of L.cells.values()){
   const x=S.worldX(cell.c),z=S.worldZ(cell.r),id=cell.special?.type||cell.sideType||cell.hallType||S.key(cell.c,cell.r);
   const boxes=w.collidersNear(x,z,'facility');
   const seen=new Uint8Array(33*33),q=[];
   function push(a,b){
     const k=(a+16)*33+b+16;
     if(Math.max(Math.abs(a),Math.abs(b))>16||seen[k])return;
     seen[k]=1;
     const px=x+a/4,pz=z+b/4;
     if(boxes.some(r=>S.circleVsAabb(px,pz,.362,r)))return;
     seen[k]=2;q.push([a,b]);
   }
   for(const [side,{dc,dr}] of Object.entries(S.DIRS)){
     if(!cell.open[side])continue;
     ports++;
     if(!q.length){
       push(dc*16,-dr*16);
       for(let i=0;i<q.length;i++){
         const [a,b]=q[i];push(a+1,b);push(a-1,b);push(a,b+1);push(a,b-1);
       }
     }
     if(seen[(dc*16+16)*33-dr*16+16]!==2)issues.push([seed,id,side,'disconnected']);
   }
   for(const t of [...w.interact,...w.pickups]){
     if(t.door||t.disabled?.()||(t.area||'facility')!=='facility'||S.colOf(t.x)!==cell.c||S.rowOf(t.z)!==cell.r)continue;
     count++;
     if(!q.some(([a,b])=>{
       const px=x+a/4,pz=z+b/4,d=Math.hypot(px-t.x,pz-t.z);
       if(d>(t.r||2)||d<.35)return false;
       g.player={x:px,z:pz,yaw:Math.atan2(px-t.x,pz-t.z),pitch:Math.atan2((t.y0??t.y??1.4)-1.62,d)};
       const chosen=S.selectInteraction(g);
       return chosen?.it===t || chosen?.pk===t;
     }))
       issues.push([seed,id,t.id||'panel',t.x-x,t.z-z]);
   }
 }
}
console.log({ports,count,issues:issues.slice(0,16)});
assert.deepEqual(issues,[]);
