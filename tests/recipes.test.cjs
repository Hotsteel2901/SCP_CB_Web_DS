const assert=require('node:assert/strict');
global.window={};
for(const file of ['util','items','content'])require('../js/'+file);
const S=window.SCP;
for(const id of Object.keys(S.ITEMS)){
  for(let i=0;i<5;i++){
    for(const value of [0,.339,.34,.999]){
      const out=S.RECIPES(id,i,()=>value);
      assert.ok(Object.hasOwn(S.ITEMS,out),id+' -> '+out);
      if(i===0)assert.equal(out,'scrap');
      if(i===2)assert.equal(out,id);
    }
  }
}
const rng=S.makeRng('save-test'), saved=rng.getState();
const run=()=>Array.from({length:100},()=>S.RECIPES('keycard2',4,rng.next));
const first=run();
assert.equal(new Set(first).size,2);
rng.setState(saved);
assert.deepEqual(run(),first);
assert.equal(S.RECIPES('eyedrops',4),'superdrops');
assert.equal(S.RECIPES('vest',3),'heavyvest');
assert.equal(S.RECIPES('battery',3),'battery18');
assert.throws(()=>S.RECIPES('missing',3),RangeError);
assert.throws(()=>S.RECIPES('firstaid',5),RangeError);
console.log('Passed all five settings for',Object.keys(S.ITEMS).length,'items');
