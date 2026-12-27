const assert = require('node:assert/strict');
const {createClock,frameStats}=require('../js/runtime.js');
for(const hz of [30,60,90,120,144,240]){
  const clock=createClock();
  let ticks=0;
  const step=dt=>{assert.equal(dt,1/60);ticks++;};
  for(let i=0;i<=hz*60;i++)clock.advance(1000*i/hz,step);
  assert.equal(ticks,3600);
  clock.advance(90000,step);
  assert.equal(ticks,3608);
  clock.reset();
  clock.advance(120000,step);
  assert.equal(ticks,3608);
  clock.advance(121000,()=>{ticks++;return false;});
  assert.equal(ticks,3609);
}
const stats=frameStats();
assert.equal(stats.read(),null);
stats.add(1);
for(let i=0;i<297;i++)stats.add(.01);
for(let i=0;i<3;i++)stats.add(.1);
assert.equal(stats.read().count,300);
assert.equal(stats.read().p99,10);
assert.ok(Math.abs(stats.read().low-10)<1e-8);
console.log('Clock and rolling frame metrics passed');
