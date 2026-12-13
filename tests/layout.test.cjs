const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const scope=vm.createContext({window:{}});
const base=path.resolve(__dirname,'..');
for(const file of ['util','layout','items','content','progression','navigation','checkpoint']){
 vm.runInContext(fs.readFileSync(path.join(base,'js',file+'.js'),'utf8'),scope,{filename:file});
}
const S=scope.window.SCP;
const test=(title,fn)=>{fn();console.log('PASS',title)};
test('Mulberry sequence preserved and replayable',()=>{
 const g=S.makeRng('same'),old=S.mulberry32(S.hashStr('same'));
 for(let i=0;i<255;i++)assert.equal(g.next(),old());
 const n=g.getState(),a=Array.from({length:64},()=>g.next());g.setState(n);
 assert.deepEqual(a,Array.from({length:64},()=>g.next()));
});
test('card parser, including Omni and unrelated items',()=>{
 const i=S.Inventory();
 assert.equal(i.add('undefined-item'),false);
 i.add('keycard_omni');i.add('keycard3');i.add('meat');
 assert.equal(i.maxKeyLevel(),5);
 assert.equal(S.RECIPES('keycard5',4,()=>0),'keycard_omni');
 assert.equal(S.RECIPES('keycard3',4,()=>0),'scrap');
});
test('Vanilla-inspired gate sequence, difficulty and ending truth tables',()=>{
 const g={inv:{maxKeyLevel:()=>5},power:false,remoteDoors:true,gateUnlocked:false,npcs:{p096:{state:'idle'}},state:'play',area:'facility',breach:true,saveStationNear:()=>false};
 assert.ok(S.progress.exitReason(g));g.power=true;assert.ok(S.progress.exitReason(g));
 g.remoteDoors=false;g.gateUnlocked=true;assert.ok(S.progress.exitReason(g));
 g.remoteDoors=true;assert.equal(S.progress.exitReason(g),'');
 g.npcs.p096.state='enrage';assert.ok(S.progress.exitReason(g));
 assert.equal(S.progress.branch(g,'A'),'A1');g.contained106=true;assert.equal(S.progress.branch(g,'A'),'A2');
 g.warheadsOn=g.remoteDet=true;assert.equal(S.progress.branch(g,'B'),'B2');
 g.remoteDet=false;assert.equal(S.progress.branch(g,'B'),'B3');
 g.difficulty='safe';assert.equal(S.progress.canSave(g,false),true);
 g.difficulty='euclid';assert.equal(S.progress.canSave(g,false),false);g.saveStationNear=()=>true;assert.equal(S.progress.canSave(g,false),true);
 g.difficulty='keter';assert.equal(S.progress.canSave(g,false),false);assert.equal(S.progress.canSave(g,true),true);
 g.transition='test';assert.equal(S.progress.canSave(g,true),false);
});
test('1000 seeds: symmetric room links, connected map, tier routes exist',()=>{
 for(let i=0;i<1000;i++){
  const L=S.genLayout('Q/A é 中文 '+i),spawn=L.get(4,0);
  const byType={};
  for(const c of L.cells.values()){
   if(c.special) byType[c.special.type]=c;
   for(const [name,dir] of Object.entries(S.DIRS))if(c.open[name]){
    const n=L.get(c.c+dir.dc,c.r+dir.dr);
    assert.ok(n?.open[dir.opp]);assert.equal(c.doors[name],n.doors[dir.opp]);
   }
  }
  assert.equal(L.cells.size,192);
  for(const [type,level] of [['storage',0],['testroom',1],['server',2],['chamber106',2],['office4',3],['eleccenter',3],['room079',3],['sroom',4],['gateaentrance',5],['gateB',5]]){
   assert.ok(byType[type],type+' missing seed '+i);
   assert.ok(S.findPath(L,spawn,byType[type],d=>d.level<=level),type+' unreachable seed '+i);
  }
 }
});
test('visibility ray and malformed snapshot never throw',()=>{
 const b=S.aabb(0,0,.8,.2);
 assert.ok(S.segmentHitsBox(-2,0,2,0,b)); assert.equal(S.segmentHitsBox(-2,2,2,2,b),false);
 for(const value of ['', 'null', '{}', '[1]','{oops','{"v":1,"seed":"a","diff":"safe"}'])assert.equal(S.checkpoint.parse(value),null);
});
test('every procedural SFX deterministic, bounded, nonzero and tapered',()=>{
 const bank=require('../js/soundbank');
 for(const n of bank.names){
  const a=bank.render(n,8000,1),b=bank.render(n,8000,1);
  assert.deepEqual(a,b);assert.ok(a.some(x=>Math.abs(x)>.1));assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<.82));assert.equal(a[0],0);
  assert.ok(Math.abs(a.at(-1))<.025);
 }
});
