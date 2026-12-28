/* Simulate the production hunter updates against controlled visibility and
   collision boundaries. These fixtures do not assert an end-to-end playthrough. */
const test = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('../lib/three.min.js');
global.window = {SCP:{}};
require('../js/util.js');
const S = window.SCP;

function model() {
  const m = new THREE.Group();
  for (const k of ['armL','armR','legL','legR']) m.userData[k] = new THREE.Group();
  return m;
}
S.models = {build173:model, build106:model, build096:model, dclass:model};
S.characters = {pose096(){}};
S.audio = {crack106(){}, drip106(){}, laugh106(){}};
require('../js/npcs.js');

function fixture() {
  const cell = {zone:'LCZ'};
  const g = {
    area:'facility', state:'play', breach:true, scene:new THREE.Scene(),
    player:{x:0,z:0}, lookDir:{x:0,z:-1}, rng:S.makeRng('hunter-boundaries'),
    layout:{get:()=>cell}, TEX:{}, kills:0, captures:0, awards:[],
    world:{
      spawn:{p173:{x:1,z:0},chamber:{x:0,z:0}},
      collidersNear:()=>[], nearby:()=>[], isWalkable:()=>true,
      addPuddle:(x,z,size)=>({x,z,size,mesh:model(),t:0}),
      removePuddle(p){p.mesh=null;}, addDecal(){}
    },
    kill173(){this.kills++;}, toPocketDimension(){this.captures++;},
    achv(id){this.awards.push(id);}, announce(){}, subtitle(){},
    canSeePoint:()=>true, canSee173:()=>false,
    canSeeStatueBody:()=>true, canSee106:()=>true
  };
  const n = S.createNpcs(g);
  n.p173.active=true;
  return {g,n,p:n.p173,f:n.p106};
}

test('173 stays frozen at visible distances beyond 15 m with an old target', () => {
  const {g,n,p}=fixture();
  Object.assign(p,{x:18,hasLastSeen:true,lastSeenX:12,lastSeenZ:0,buttonTimer:.1});
  g.canSee173=()=>true;
  n.update173(.2);
  assert.equal(p.x,18);
  assert.equal(p.moving,false);
  assert.equal(p.buttonTimer,.1);
});

test('173 freezes on first exposed substep and cannot attack until a blink', () => {
  const {g,n,p}=fixture();
  g.canSee173=()=>!g.blinking && p.x<=.65;
  n.update173(.05);
  assert.ok(p.x>.5 && p.x<=.65);
  const frozen=p.x;
  n.update173(.05);
  assert.equal(p.x,frozen);
  assert.equal(g.kills,0);
  g.blinking=true;
  n.update173(1/60);
  assert.equal(g.kills,1);
});

test('173 cannot strike through cover when only a shoulder sample clears it', () => {
  const {g,n,p}=fixture();
  p.x=.58;
  g.canSeePoint=()=>false;
  g.world.collidersNear=()=>[S.aabb(.24,0,.02,.13,0,2)];
  n.update173(.03);
  assert.ok(p.x>=.58);
  assert.equal(g.kills,0);
  g.canSeePoint=()=>true;
  g.world.collidersNear=()=>[];
  n.update173(.03);
  assert.equal(g.kills,1);
});

test('106 cannot replace a trap across a closed barrier, or rise from an invisible trap', () => {
  const {g,n,f}=fixture();
  assert.ok(n.spawnPuddle106(true));
  const initial=f.puddle;
  g.canSeePoint=()=>false;
  assert.equal(n.spawnPuddle106(true),false);
  assert.equal(f.puddle,initial);
  assert.ok(initial.mesh);
  g.canSeePoint=()=>true;
  g.player.z=f.z;
  n.removePuddle106();
  n.update106(.05);
  assert.equal(f.state,'off');
  assert.equal(f.mesh.visible,false);
});

test('106 cannot award a sighting or capture through furniture and expires when occluded', () => {
  const {g,n,f}=fixture();
  g.canSeePoint=()=>false;
  Object.assign(f,{x:.7,y:0,state:'chase',chaseLimit:30});
  n.update106(.02);
  assert.equal(g.captures,0);
  assert.deepEqual(g.awards,[]);
  Object.assign(f,{x:8.5,t:31});
  n.update106(.02);
  assert.equal(f.state,'sinking');
});

test('106 rising sound follows simulation time and cannot outlive interruption', () => {
  const {g,n,f}=fixture();
  let laughs=0;
  S.audio.laugh106=()=>laughs++;
  assert.ok(n.spawnPuddle106(true));
  g.player.z=f.z;
  n.update106(.02);
  assert.equal(f.state,'rising');
  for(let i=0;i<40;i++)n.update106(1/60);
  assert.equal(laughs,0);
  for(let i=0;i<45;i++)n.update106(1/60);
  assert.equal(laughs,1);
  g.area='odim';
  n.update106(.1);
  assert.equal(f.state,'off');
  assert.equal(f.puddle,null);
});

test('173 cannot relocate into a doorway where its silhouette would be seen', () => {
  const {g,n,p}=fixture();
  g.layout.cells=new Map([['6,2',{c:6,r:2,zone:'LCZ'}]]);
  g.canSeePoint=()=>false;
  g.canSeeStatueBody=(x,z,framed)=>framed && x===16 && z===-16;
  Object.assign(p,{x:55,reloc:0});
  n.update173(.02);
  assert.equal(p.x,55);
  p.reloc=0;
  g.canSeeStatueBody=()=>false;
  n.update173(.02);
  assert.deepEqual([p.x,p.z],[16,-16]);
});
