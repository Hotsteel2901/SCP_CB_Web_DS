window.SCP=window.SCP||{};
(function(S){
  const AREA='intake';
  S.buildIntake=function(ctx){
    const {W,mats,scene}=ctx;
    const x=-950,z=0,c=[];
    const steel=S.fx.std({color:0x34444a,roughness:.67,metalness:.37});
    const enamel=S.fx.std({color:0x839da0,roughness:.84,metalness:.09});
    const pale=new THREE.MeshBasicMaterial({color:0xd7eeeb});
    const orange=new THREE.MeshBasicMaterial({color:0xdd9a4e});
    const group=new THREE.Group(); scene.add(group);
    function box(mat,w,h,d,ox,y,oz,solid=false){
      const m=new THREE.Mesh(S.texturedBoxGeo(w,h,d,3),mat);
      m.position.set(x+ox,y,z+oz); group.add(m);
      if(solid)c.push(S.aabb(x+ox,z+oz,w/2,d/2,y-h/2,y+h/2));
      return m;
    }
    function label(a,b,ox,y,oz,w=2.6,h=.55,ry=0){
      const t=S.makeSignTex(a,b,{border:'#bc8d58'});
      t.encoding=THREE.sRGBEncoding;
      const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
      m.position.set(x+ox,y,z+oz);m.rotation.y=ry;group.add(m);
    }
    box(mats.lczFloor,8,.23,22,0,-.115,-5);
    box(mats.dark,8,.16,22,0,3.31,-5);
    for (const side of [-1,1]){
      box(enamel,.32,3.3,22,side*4,1.65,-5,true);
      box(steel,.06,.22,22,side*3.81,.27,-5);
      for(let p=0;p<5;p++)box(steel,.16,3.18,.4,side*3.8,1.59,3-p*4);
      box(mats.dark,2.65,3.3,.38,side*2.66,1.65,-1,true);
      box(orange,.22,.03,14,side*1.46,.026,-7);
    }
    box(enamel,8,3.3,.32,0,1.65,5.95,true);box(enamel,8,3.3,.32,0,1.65,-15.98,true);
    box(mats.dark,2.55,.36,.38,0,3.13,-1,false);
    const panel=box(mats.metal,2.67,2.95,.33,0,1.49,-1);
    const doorAabb=S.aabb(x,z-1,1.335,.165,0,2.95);
    c.push(doorAabb);
    box(steel,.42,1,.24,-1.69,1.26,-.67);const lock=box(orange,.27,.13,.08,-1.69,1.48,-.5);
    box(mats.dark,2.02,.44,1.27,2.33,.26,3.7,true);
    box(enamel,1.8,.16,1.1,2.33,.56,3.7);
    box(steel,1.26,.11,.65,-2.8,.91,3.7);
    box(steel,.11,.88,.56,-3.21,.46,3.7);
    box(orange,.61,.018,.4,-2.82,.975,3.7);
    for (let i=0;i<5;i++) {
      const z0=4-i*4;
      box(steel,2.25,.12,.55,0,3.17,z0);box(pale,1.91,.04,.24,0,3.09,z0);
      ctx.addLight(0xa6dbe1,.87,11,x,2.93,z+z0);
    }
    // Fixed fittings share material batches. Keep moving doors and indicator
    // lights independent, along with the original solid collision volumes.
    const batches=new Map();
    for(const part of group.children.slice()){
      if(part===panel||part===lock)continue;
      part.updateMatrix();
      if(!batches.has(part.material))batches.set(part.material,[]);
      batches.get(part.material).push({geo:part.geometry,matrix:part.matrix});
      group.remove(part);
    }
    for(const [material,parts] of batches){
      const mesh=new THREE.Mesh(S.mergeGeos(parts),material);
      mesh.matrixAutoUpdate=false;
      group.add(mesh);
    }
    label('D–9341','收容部门 / 例行测试',0,2.65,5.74,3.0,.63,Math.PI);
    label('收容间 173','保持视线 / 抵达后待命',0,2.55,-15.74,3.9,.83,0);
    label('人员登记','PRIORITY: ESCORT',-2.1,2.29,-.78,1.8,.48,0);
    const guard=S.characters.create('escort');guard.position.set(x+1.4,0,z-2.45);guard.rotation.y=-.3;group.add(guard);
    const a={x,z,group,panel,doorAabb,c,lock,open:false,brief:false};
    W.intake=a;W.extraColliders[AREA]=c;
    function it(ox,oz,r,hint,action){W.interact.push({x:x+ox,z:z+oz,r,y:1.4,area:AREA,hint,action});}
    it(-2.12,3.64,2,()=> '[E] 阅读人员通知',()=>{
      a.brief=true;
      ctx.game.msg('D-9341：前往 173 收容间协助清洁。入内后，始终保持视线。','#e4bd7f');
      ctx.game.subtitle('收容部门 · 今日例行清洁');
    });
    it(-1.39,-.48,1.7,()=>a.open?'放行许可已验证':'[E] 接收押送许可',()=>{
      if(a.open)return;
      a.open=true;c.splice(c.indexOf(doorAabb),1);
      S.audio.doorMove(true,x,z-1);lock.material=new THREE.MeshBasicMaterial({color:0x6fd8a1});
      ctx.game.subtitle('押送员：“走到尽头。别碰任何东西。”');
    });
    it(0,-14.5,1.9,()=> '[E] 进入 SCP-173 收容间',()=>ctx.game.enterChamber());
  };
})(window.SCP);
