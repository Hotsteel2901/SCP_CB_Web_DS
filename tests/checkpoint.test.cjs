const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function fixture() {
  const data = new Map();
  const localStorage = {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: k => data.delete(k)
  };
  const bodyClasses = new Map();
  const document = {body:{classList:{toggle:(k,on)=>bodyClasses.set(k,on)}}};
  const context = vm.createContext({window:{document}, localStorage});
  for (const name of ['util','layout','items','content','progression','checkpoint']) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../js/'+name+'.js'),'utf8'), context);
  }
  const S = context.window.SCP;
  const makeGame = () => ({
    state:'play', difficulty:'safe', breach:true, area:'facility', hp:72, seed:'save-test',
    player:{x:1,z:2,yaw:0,pitch:0}, inv:S.Inventory(), rng:S.makeRng('save-test'),
    layout:{version:6, cells:new Map([['4,0',{visited:true}]]), get:()=>true,
      doors:[{id:0,amount:0.2,open:true,locked:false,broken:false}]},
    world:{pickups:[],events:[{type:'recursive',done:false,loops:0}],updateDoor(){},
      isWalkable:()=>true,spawn:{chamber:{x:12,z:32}}},
    npcs:{p106:{state:'off'},p096:{state:'idle'},dclass:[{dead:false}],
      extra:{list:[],p939:[{x:90,z:0,target:{x:2,z:3}}]}},
    worn:{vest:null,gasmask:false}, infect:{t049:1}, elec:{up:[false,true,true,false]},
    s914:{item:null,setting:3,pending:'keycard3',busy:2}, events:[{type:'blackout',t:99}],
    setFog(area){assert.equal(area,'facility');}, refreshEquipment(){}
  });
  S.characters={pose096(){}};
  return {S, c:S.checkpoint, data, localStorage, makeGame, bodyClasses};
}

test('R6 round trip keeps event state, equipment, temporary effects and RNG, validating position after side locks', () => {
  const {S,c,makeGame,bodyClasses} = fixture();
  const g = makeGame();
  g.rng.next();
  g.world.events[0].loops=3;
  g.world.events[0].armed=false;
  g.stomach={msg:true,t:13};
  g.sideMaynard=true;
  g.worn.vest='heavyvest';
  g.inv.add('heavyvest');
  g.blinking=true;
  g.blinkTimer=0.1;
  assert.equal(c.write(g,false),true);
  const next=makeGame();
  let open=false;
  S.syncR6Side=state=>{open=state.sideMaynard;};
  next.world.isWalkable=()=>open;
  const snapshot=c.read();
  c.restore(next,snapshot);
  assert.equal(next.player.x,1);
  assert.equal(next.world.events[0].loops,3);
  assert.equal(next.world.events[0].armed,false);
  assert.equal(next.worn.vest,'heavyvest');
  assert.equal(next.stomach.msg,true);
  assert.equal(next.blinkTimer,0.1);
  assert.equal(next.blinking,true);
  assert.equal(bodyClasses.get('blink'),true);
  assert.equal(next.rng.next(),g.rng.next());
  assert.equal(next.s914.pending,'keycard3');
  next.s914.pending=null;
  assert.equal(snapshot.s914.pending,'keycard3');
});

test('R5 snapshots may omit layout version and optional state', () => {
  const {c,makeGame}=fixture();
  assert.equal(c.write(makeGame(),false),true);
  const old=c.read();
  for(const k of ['layoutVersion','extra','timed','effects','roomEvents','equipped'])delete old[k];
  assert.ok(c.parse(JSON.stringify(old)));
  const legacy=makeGame();
  legacy.layout.version=5;
  legacy.hp=100;
  c.restore(legacy,c.parse(JSON.stringify(old)));
  assert.equal(legacy.hp,72);
  assert.equal(legacy.s914.pending,'keycard3');
  old.layoutVersion=5;
  assert.ok(c.parse(JSON.stringify(old)));
});

test('reject malformed nested data and out-of-order doors before applying a snapshot', () => {
  const {c,makeGame}=fixture();
  assert.equal(c.write(makeGame(),false),true);
  for (const mutate of [
    s=>s.doors[0].id=1, s=>s.doors[0].open='false', s=>s.fields.power='no',
    s=>s.infect.t049='never', s=>s.npcs.p096.t='unknown', s=>s.extra.p939[0].target={},
    s=>s.extra.list={}, s=>s.timed.blinkEffect={t:10}, s=>s.s914.busy=-1,
    s=>s.rng=2**32, s=>s.visited.push({}), s=>s.roomEvents[0].armed=1,
    s=>s.equipped.radio=7, s=>s.worn.nvg='unknown'
  ]) {
    const s=c.read();
    mutate(s);
    assert.equal(c.parse(JSON.stringify(s)),null,String(mutate));
  }
});

test('preserve corrupt and future data verbatim, including when quota prevents a backup', () => {
  for(const [raw,expected] of [['{','invalid'],['{"v":1,"layoutVersion":7}','unsupported'],['{"v":2}','unsupported']]){
    const {c,data,makeGame,localStorage}=fixture();
    assert.equal(c.status(),'empty');
    data.set(c.key,raw);
    assert.equal(c.status(),expected);
    const put=localStorage.setItem;
    localStorage.setItem=()=>{throw Error('quota exceeded');};
    assert.equal(c.write(makeGame(),false),false);
    assert.equal(data.get(c.key),raw);
    localStorage.setItem=put;
    assert.equal(c.write(makeGame(),false),true);
    assert.equal(c.status(),'valid');
    assert.equal(c.clear(),true);
    assert.deepEqual([...data.values()],[raw]);
    localStorage.getItem=()=>{throw Error('storage disabled');};
    assert.equal(c.status(),'unavailable');
  }
});

test('dropped items retain their area and legacy pickups default to facility',()=>{
  const {c,makeGame}=fixture(), g=makeGame();
  g.world.pickups=['maintenance','odim','forest','pd','facility'].map(area=>({
    area,id:'keycard2',x:12,y0:.5,z:34,taken:false
  }));
  assert.ok(c.write(g,false));
  const save=c.read(), restored=makeGame(), areas=[];
  delete save.pickups.at(-1).area;
  restored.world.addPickup=(id,x,y,z,area)=>{areas.push(area);return {sprite:{}};};
  c.restore(restored,save);
  assert.deepEqual(areas,g.world.pickups.map(item=>item.area));
  save.pickups[0].area='unknown';
  assert.equal(c.parse(JSON.stringify(save)),null);
});

test('a saved position inside relocated furniture recovers without changing inventory or door progress', () => {
  const {c,makeGame}=fixture(), saved=makeGame();
  saved.inv.add('keycard3');
  saved.lockdownLifted=true;
  assert.ok(c.write(saved,false));
  const next=makeGame();
  next.world.isWalkable=()=>false;
  next.world.nearestSafeFacilityPosition=(x,z)=>{
    assert.equal(x,1);
    assert.equal(z,2);
    return {x:.75,z:2.25};
  };
  c.restore(next,c.read());
  assert.equal(next.player.x,.75);
  assert.equal(next.player.z,2.25);
  assert.equal(next.inv.has('keycard3'),true);
  assert.equal(next.layout.doors[0].open,true);
  assert.equal(next.lockdownLifted,true);
});

test('1048-A committed exposure and growth restore the timer after crossing the doorway',()=>{
  const {c,makeGame}=fixture();
  for(const state of ['exposed','growth']){
    const g=makeGame(),next=makeGame();
    g.npcs.extra.bearA={placed:true,x:8,z:0,reloc:2,state,t:1.35};
    next.npcs.extra.bearA={placed:false,state:'idle',t:0};
    assert.equal(c.write(g,false),true);
    c.restore(next,c.read());
    for(const [key,value] of Object.entries(g.npcs.extra.bearA)){
      assert.equal(next.npcs.extra.bearA[key],value);
    }
  }
});

test('same seed restores the saved generator revision and its door order',()=>{
  const {S,c,makeGame}=fixture(),signatures=new Set();
  for(const revision of [5,6,9,10,11]){
    const g=makeGame();
    g.layout=S.genLayout(g.seed,revision);
    assert.equal(c.write(g,false),true);
    const saved=c.read();
    assert.equal(saved.layoutVersion,revision);
    const next=makeGame();
    next.layout=S.genLayout(saved.seed,saved.layoutVersion);
    const signature=L=>JSON.stringify(L.doors.map(d=>[d.id,d.c,d.r,d.side,d.level]));
    assert.equal(signature(g.layout),signature(next.layout));
    signatures.add(signature(next.layout));
    c.restore(next,saved);
  }
  assert.equal(signatures.size,5);
});

test('legacy duplicate blue keys collapse across slots and pickups; 939 keeps its leg',()=>{
 const {c,makeGame}=fixture(),g=makeGame();
 g.inv.slots[0]=g.inv.slots[1]='key860';
 g.npcs.extra.p939[0].patrolIndex=3;
 g.world.pickups=[{id:'key860',x:1,z:2,y0:1.9,taken:false}];
 assert.ok(c.write(g,false));
 const next=makeGame();
 c.restore(next,c.read());
 assert.equal(next.inv.slots.filter(k=>k==='key860').length,1);
 assert.equal(next.world.pickups.length,0);
 assert.equal(next.npcs.extra.p939[0].patrolIndex,3);
});

test('096 incident, lever positions and per-run achievements survive a checkpoint',()=>{
 const {c,makeGame}=fixture(),g=makeGame(),next=makeGame();
 Object.assign(g.npcs.p096,{stage096:3,incident096:11.01,panel096:2});
 g.achievementRun=new Set(['a096','a714']);
 assert.ok(c.write(g,false));
 next.beginAchievements=ids=>{next.achievementRun=new Set(ids);};
 c.restore(next,c.read());
 assert.deepEqual(next.achievementRun,g.achievementRun);
 for(const field of ['stage096','incident096','panel096'])assert.equal(next.npcs.p096[field],g.npcs.p096[field]);
});
