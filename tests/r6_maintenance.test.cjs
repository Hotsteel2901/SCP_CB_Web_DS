'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../js/util.js');
require('../js/r6-maintenance.js');
const d=[[0,-1],[1,0],[0,1],[-1,0]];
const layouts=new Set();
for(let i=0;i<512;i++){
 const seed='维护层☂'+i,p=SCP.planR6Maintenance(seed);
 assert.deepEqual(p,SCP.planR6Maintenance(seed));
 assert.equal(p.cells.length,20);
 assert.equal(p.cells.flatMap(c=>c.open).filter(Boolean).length,42);
 const todo=[p.start],seen=new Set(todo);
 for(let h=0;h<todo.length;h++){
  const c=todo[h];
  c.open.forEach((pass,k)=>{
   if(!pass)return;
   const [dx,dz]=d[k],n=p.cells.find(o=>o.x===c.x+dx&&o.z===c.z+dz);
   assert.ok(n?.open[(k+2)%4]);if(!seen.has(n)){seen.add(n);todo.push(n);}
  });
 }
 assert.equal(seen.size,20);assert.ok(seen.has(p.generator));assert.notEqual(p.generator,p.exit);
 layouts.add(JSON.stringify(p.cells.map(c=>c.open)));
}
assert.ok(layouts.size>470);
const g={breach:true,sealed008:false,tunnelCode:true,power:true, inv:{maxKeyLevel:()=>5}};
assert.match(SCP.r6MaintenanceGate(g,'E'),/SCP-008/);
assert.equal(SCP.r6MaintenanceGate(g,'H'),'');
g.sealed008=true;g.inv.maxKeyLevel=()=>3;assert.match(SCP.r6MaintenanceGate(g,'E'),/四级卡/);
g.inv.maxKeyLevel=()=>4;assert.equal(SCP.r6MaintenanceGate(g,'E'),'');
g.power=false;assert.match(SCP.r6MaintenanceGate(g,'E'),/供电/);
g.power=true;g.tunnelCode=false;assert.match(SCP.r6MaintenanceGate(g,'E'),/密码/);
console.log('512 deterministic, connected 20-room maintenance mazes; '+layouts.size+' distinct; gate denies seal/card/power/code bypass');
