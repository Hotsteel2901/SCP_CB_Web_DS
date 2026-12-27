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
    // A seeded paint layer leaves gameplay RNG untouched. The emissive fill
    // keeps the markings legible when a mobile light slot is out of range.
    function paint(w,h,base,draw){
      const canvas=document.createElement('canvas');
      canvas.width=w; canvas.height=h;
      const g=canvas.getContext('2d');
      let salt=2841;
      function rand(){salt=Math.imul(salt,16807)>>>0;return salt/4294967296;}
      g.fillStyle=base;g.fillRect(0,0,w,h);
      draw(g);
      const fade=g.createLinearGradient(0,0,0,h);
      fade.addColorStop(0,'rgba(0,0,0,.55)');fade.addColorStop(.16,'rgba(0,0,0,0)');
      fade.addColorStop(.7,'rgba(0,0,0,.07)');fade.addColorStop(1,'rgba(0,0,0,.55)');
      g.fillStyle=fade;g.fillRect(0,0,w,h);
      for(let i=0;i<500;i++){
        g.fillStyle=i%2?'rgba(26,19,13,.08)':'rgba(229,220,190,.07)';
        g.fillRect(rand()*w,rand()*h,1+rand()*6,rand()*106);
      }
      const data=g.getImageData(0,0,w,h),a=data.data;
      for(let i=0;i<a.length;i+=4){
        const noise=(rand()-.5)*24;
        a[i]+=noise;a[i+1]+=noise;a[i+2]+=noise;
      }
      g.putImageData(data,0,0);
      const map=new THREE.CanvasTexture(canvas);
      map.encoding=THREE.sRGBEncoding;
      return new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:0x252525});
    }
    function stencil(g,str,x0,y0,size,color){
      g.font='900 '+size+'px sans-serif';
      g.fillStyle=color;g.textAlign='center';g.fillText(str,x0,y0);
    }
    function caution(g,y0){
      g.fillStyle='#181c1d';g.fillRect(0,y0,512,38);
      g.fillStyle='#d39435';
      for(let i=-64;i<=512;i+=64){
        g.beginPath();g.moveTo(i,y0);g.lineTo(i+32,y0);
        g.lineTo(i+5,y0+38);g.lineTo(i-27,y0+38);g.fill();
      }
    }
    const wall=paint(512,512,'#b4b4a8',g=>{
      g.fillStyle='#526368';g.fillRect(0,272,512,240);
      g.fillStyle='#94372d';g.fillRect(0,243,512,22);
      g.fillStyle='#dedbd2';g.fillRect(0,265,512,5);
      for(const xx of [0,256]){
        g.fillStyle='#424441';g.fillRect(xx,0,3,512);
        g.fillStyle='#dbd6ca';g.fillRect(xx+3,0,2,265);
        for(const yy of [42,217,468]){
          g.fillStyle='#343737';g.beginPath();g.arc(xx+18,yy,3,0,7);g.fill();
        }
      }
    });
    wall.map.wrapS=wall.map.wrapT=THREE.RepeatWrapping;
    const shutter=paint(512,512,'#7c8a8c',g=>{
      for(const xx of [0,465]){
        g.fillStyle='#3d494b';g.fillRect(xx,0,47,512);
        g.fillStyle='#1e282a';g.fillRect(xx+22,0,5,512);
      }
      g.fillStyle='#293234';g.fillRect(47,224,418,7);
      g.fillStyle='#b9c0ba';g.fillRect(47,231,418,3);
      g.fillStyle='#8d2e22';g.fillRect(47,272,418,110);
      stencil(g,'D-9341',256,349,80,'#f9f1d8');
      stencil(g,'H O L D I N G   /   0 6',256,411,21,'#162024');
      stencil(g,'RESTRICTED',256,98,34,'#182124');
      caution(g,436);
      for(let i=0;i<80;i++){
        g.fillStyle='rgba(27,21,13,.4)';g.fillRect((i*971)%510,470-i%31,2,15+i%32);
      }
    });
    const sector=paint(512,512,'#a69e8f',g=>{
      g.fillStyle='#742c26';g.fillRect(0,70,512,327);
      stencil(g,'D BLOCK',256,142,53,'#f5e9d1');
      stencil(g,'06',256,352,251,'#f5e9d1');
      stencil(g,'ESCORT ONLY',256,451,37,'#222526');
    });
    const iron=S.fx.std({color:0x161d21,roughness:.69});
    const red=S.fx.std({color:0xa12a1a,roughness:.61});
    const nickel=S.fx.std({color:0x9a9d94,roughness:.43,metalness:.31});
    const amber=S.fx.std({color:0xc48631,roughness:.76});
    const lamp=new THREE.MeshBasicMaterial({color:0xff4829});
    function pipe(mat,r,len,ox,y,oz,axis='y'){
      const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),mat);
      if(axis==='z')m.rotation.x=Math.PI/2;
      if(axis==='x')m.rotation.z=Math.PI/2;
      m.position.set(x+ox,y,z+oz);group.add(m);
      return m;
    }
    function plate(mat,w,h,ox,y,oz,ry=0){
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
      mesh.position.set(x+ox,y,z+oz);mesh.rotation.y=ry;group.add(mesh);
      return mesh;
    }
    box(mats.lczFloor,8,.23,22,0,-.115,-5);
    box(mats.dark,8,.16,22,0,3.31,-5);
    for (const side of [-1,1]){
      box(wall,.32,3.3,22,side*4,1.65,-5,true);
      box(steel,.06,.22,22,side*3.81,.27,-5);
      for(let p=0;p<5;p++)box(steel,.16,3.18,.4,side*3.8,1.59,3-p*4);
      box(wall,2.65,3.3,.38,side*2.66,1.65,-1,true);
      box(amber,.095,.01,20,side*1.46,.009,-5.4);
    }
    box(enamel,8,3.3,.32,0,1.65,5.95,true);box(enamel,8,3.3,.32,0,1.65,-15.98,true);
    box(mats.dark,2.55,.36,.38,0,3.13,-1,false);
    const panel=box(mats.metal,2.67,2.95,.33,0,1.49,-1);
    const doorAabb=S.aabb(x,z-1,1.335,.165,0,2.95);
    c.push(doorAabb);
    // Recessed grille and lower armour travel with the sliding gate.
    const face=plate(shutter,2.66,2.94,0,1.49,-.83);
    const moving=[face,box(iron,1.74,.57,.096,0,2.036,-.78),
      box(steel,1.54,.415,.03,0,2.036,-.72),
      box(iron,1.43,.32,.03,0,2.036,-.7)];
    for(let i=-4;i<=4;i++)moving.push(box(nickel,.024,.36,.035,i*.155,2.036,-.67));
    moving.push(box(iron,2.66,.127,.09,0,.088,-.79));
    // Fit static subassemblies in the local space of their owning group.
    function batchInto(owner,fittings){
      const batches=new Map();
      for(const part of fittings){
        part.position.sub(owner.position);
        part.updateMatrix();
        if(!batches.has(part.material))batches.set(part.material,[]);
        batches.get(part.material).push({geo:part.geometry,matrix:part.matrix});
        group.remove(part);
      }
      for(const [material,parts] of batches){
        const mesh=new THREE.Mesh(S.mergeGeos(parts),material);
        mesh.matrixAutoUpdate=false;
        owner.add(mesh);
      }
    }
    batchInto(panel,moving);
    // Counterweight rails and header. Leave the entire collider aperture free.
    for(const side of [-1,1]){
      box(iron,.19,3.14,.42,1.436*side,1.57,-.68);
      box(nickel,.034,2.86,.04,1.412*side,1.43,-.456);
      for(const yy of [.2,.87,1.64,2.4,2.84]){
        box(steel,.2,.145,.08,1.436*side,yy,-.45);
        pipe(nickel,.036,.055,1.436*side,yy,-.393,'z');
      }
    }
    box(iron,3.25,.29,.68,0,3.075,-.73);
    for(const side of [-1,1])box(lamp,.32,.061,.05,side*1.21,3.04,-.37);
    box(pale,1.45,.066,.064,0,3.025,-.37);
    box(iron,1.45,1.5,.09,2.33,1.89,-.766);
    plate(sector,1.36,1.41,2.33,1.89,-.716);
    // Intercom, conduit, steel vent and standpipes with clamps.
    box(iron,.62,1.14,.14,-1.802,1.26,-.747);
    pipe(iron,.04,1.08,-1.77,.54,-.581);
    for(let i=0;i<5;i++)box(iron,.24,.019,.04,-1.69,1.09+i*.052,-.538);
    for(let i=0;i<3;i++){
      const ox=-2.44-i*.288;
      pipe(i===1?red:steel,.098,3.18,ox,1.59,-.5);
      for(const yy of [.23,.96,1.94,2.76])pipe(nickel,.117,.055,ox,yy,-.5);
    }
    box(iron,1.22,.49,.1,2.334,.68,-.744);
    for(let i=0;i<6;i++)box(steel,1.09,.033,.105,2.33,.49+i*.075,-.676).rotation.x=.32;
    box(iron,.54,3.18,.13,3.46,1.59,-.73);
    for(let i=0;i<2;i++){
      pipe(i?red:steel,.089,3.17,3.35+i*.23,1.585,-.531);
      for(const yy of [.25,1.41,2.71])pipe(nickel,.102,.1,3.35+i*.23,yy,-.53);
    }
    for(const side of [-1,1]){
      // Cable trays, longitudinal fire mains and translucent-looking wall lights.
      for(const offset of [1.73,2.08,3.39]){
        pipe(offset===1.73?red:steel,.104,21.46,side*offset,2.957,-5,'z');
        for(let j=0;j<6;j++)pipe(iron,.132,.093,side*offset,2.957,4.8-j*3.83,'z');
      }
      box(iron,.57,.117,21.45,side*2.739,3.08,-5);
      box(nickel,.045,.13,21.45,side*2.483,3.071,-5);
      box(iron,.069,.15,21.43,side*3.74,.106,-5);
      for(let i=0;i<5;i++){
        const zz=2.58-i*4;
        box(steel,.109,.26,1.43,side*3.751,2.355,zz);
        box(i===2?lamp:pale,.07,.116,1.16,side*3.691,2.37,zz);
        box(iron,.32,.25,1.98,side*3.699,3.052,zz);
        box(steel,2.41,.115,.162,side*2.46,2.799,zz-.92);
      }
      // Repeated door bays break up the escort corridor without adding entrances.
      for(let i=0;i<3;i++){
        const zz=-3.38-i*4;
        box(iron,.08,2.54,2.07,side*3.77,1.27,zz);
        box(steel,.07,2.26,1.89,side*3.692,1.13,zz);
        box(iron,.04,.31,1.21,side*3.64,1.69,zz);
        for(let j=-3;j<=3;j++)box(nickel,.045,.34,.026,side*3.609,1.69,zz+j*.148);
        box(red,.045,.198,1.89,side*3.65,1.203,zz);
        box(lamp,.07,.074,.29,side*3.59,2.39,zz);
      }
      for(let i=0;i<19;i++)box(amber,.22,.012,.067,side*1.31,.009,3.21-i);
    }
    // Destination hatch and recessed floor threshold.
    box(iron,3.77,3.12,.11,0,1.56,-15.75);
    box(steel,3.254,2.937,.11,0,1.47,-15.628);
    box(iron,.061,2.945,.112,0,1.47,-15.562);
    for(const side of [-1,1]){
      box(red,1.582,.232,.124,side*.833,1.35,-15.555);
      box(lamp,.066,2.33,.124,side*1.752,1.47,-15.61);
    }
    box(iron,2.66,.019,.364,0,.013,-1);
    for(let i=0;i<4;i++)box(nickel,2.58,.013,.03,0,.025,-.872-i*.08);
    for(let i=0;i<3;i++)for(const side of [-1,1]){
      box(amber,.55,.009,.108,side*.212,.009,-4-i*4).rotation.y=-side*.612;
    }
    box(steel,.42,1,.24,-1.69,1.26,-.67);const lock=box(orange,.27,.13,.08,-1.69,1.48,-.5);
    box(mats.dark,2.02,.44,1.27,2.33,.26,3.7,true);
    box(enamel,1.8,.16,1.1,2.33,.56,3.7);
    box(steel,1.26,.11,.65,-2.8,.91,3.7);
    box(steel,.11,.88,.56,-3.21,.46,3.7);
    // Bedding and the intake notice sit inside the existing furniture footprints.
    box(steel,1.22,.068,1.085,1.986,.661,3.7);
    box(nickel,.057,.073,1.087,2.51,.662,3.7);
    box(enamel,.417,.121,.772,2.947,.69,3.697);
    for(const dz of [-.578,.578]){
      pipe(nickel,.033,1.976,2.327,.495,3.7+dz,'x');
      for(const ox of [1.395,3.267])pipe(steel,.048,.54,ox,.27,3.7+dz);
    }
    for(let i=0;i<9;i++)box(steel,.032,.172,.019,1.54+i*.193,.286,3.056);
    box(steel,.055,.794,.57,-2.241,.462,3.7);
    box(amber,.594,.018,.47,-2.82,.975,3.7);
    box(enamel,.536,.009,.437,-2.82,.99,3.7);
    box(red,.041,.011,.388,-2.604,.998,3.7);
    for(let i=0;i<7;i++)box(iron,.012,.012,.327-(i%3)*.041,-2.691-i*.049,.998,3.64+i%3*.02);
    pipe(iron,.012,.29,-2.445,.98,3.69,'z');
    // Punched steel return grille on the blind end of the holding bay.
    box(iron,1.92,.574,.059,0,.718,5.743);
    for(let i=0;i<8;i++)box(steel,1.862,.035,.084,0,.486+i*.065,5.687).rotation.x=-.31;

    for (let i=0;i<5;i++) {
      const z0=4-i*4;
      box(iron,2.25,.12,.55,0,3.17,z0);
      for(const dz of [-.126,0,.126])pipe(pale,.04,1.93,0,3.062,z0+dz,'x');
      for(const ox of [-.98,-.62,.62,.98])box(steel,.039,.105,.48,ox,3.076,z0);
      ctx.addLight(0xbbe5eb,1.18,11,x,2.93,z+z0);
    }
    // Fixed fittings share material batches. Keep moving doors and indicator
    // lights independent, along with the original solid collision volumes.
    batchInto(group,group.children.filter(part=>part!==panel&&part!==lock));
    label('D–9341','收容部门 / 例行测试',0,2.65,5.74,3.0,.63,Math.PI);
    label('收容间 173','保持视线 / 抵达后待命',0,2.54,-15.474,3.02,.635,0);
    label('人员登记','PRIORITY: ESCORT',-2.368,2.3,-.3,1.43,.38,0);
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
