const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const cx={window:{}};vm.createContext(cx);
for(const n of ['util','navigation','storage939'])vm.runInContext(fs.readFileSync('js/'+n+'.js','utf8'),cx);
const plan=cx.window.SCP.storage939Plan,at=plan.at;
const safeRoute=plan.route(0,0,4,5);
assert.ok(safeRoute.length>6,'a closed gate never locks either lift out');
assert.equal(plan.route(1,2,2,2,false,true).length,2);
assert.ok(plan.route(1,2,2,2,false,false).length>2);
assert.equal(plan.route(3,0,0,0,true),null,'939 cannot enter lift A');
assert.equal(plan.route(3,0,4,5,true),null,'939 cannot enter lift B');
assert.equal(plan.guardTarget(at(1,0),at(0,0),'sprint',[]),null,'lift landing does not expose player');
assert.equal(plan.guardTarget(at(3,0),at(1,0),'crouch',[]),null,'quiet motion is not heard at running range');
assert.equal(plan.guardTarget(at(3,0),at(1,0),'walk',[]).x,at(1,0).x);
assert.equal(plan.guardTarget(at(3,0),at(1,0),'still',[]),null);
assert.ok(plan.guardTarget(at(1,0),{...at(1,0),x:at(1,0).x+1.4},'still',[]));
assert.equal(plan.guardTarget(at(1,0),{...at(1,0),x:at(1,0).x+1.4},'still',[cx.window.SCP.aabb(at(1,0).x+.7,at(1,0).z,.1,1)]),null,'wall blocks an otherwise close-range trigger');

// Exercise the live state machine, including an interrupted patrol leg.
const S=cx.window.SCP;
S.models={build939:()=>({position:{set(){}},rotation:{}})};
S.characters={gait(){}};
S.audio={whisper939(){},roar939(){}};
for(const hz of [30,60,120]){
 const g={area:'storage939',breach:true,state:'play',world:{storage939:{solids:[]},nearby:()=>[]},
   scene:{add(){}},player:at(0,0),notarget:true,subtitle(){},god:true};
 const guards=S.spawnStorage939(g);
 assert.equal(guards.length,3);
 for(const [i,e] of guards.entries()){
  const visited=[];
  for(let frame=0;frame<hz*50;frame++){
   const cursor=e.patrolIndex,goal=plan.beats[i][cursor];e.update(1/hz);
   if(e.patrolIndex!==cursor){
    assert.ok(Math.hypot(e.x-goal.x,e.z-goal.z)<.25);
    visited.push(cursor);
   }
  }
  assert.deepEqual(visited.slice(0,8),[1,2,3,0,1,2,3,0]);
  const resume=e.patrolIndex;
  g.notarget=false;g.player={x:e.x+.5,z:e.z};e.update(1/hz);
  assert.equal(e.state,'chase');assert.equal(e.patrolIndex,resume);
  g.notarget=true;g.player=at(0,0);
  for(let j=0;j<hz*16&&resume===e.patrolIndex;j++)e.update(1/hz);
  assert.equal(e.state,'patrol');assert.equal(e.patrolIndex,(resume+1)%4);
 }
}
