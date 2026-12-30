/* rooms.js — 原作房间扩展（依据 Data/rooms.ini 的房间清单实现）
   每个 builder 接收 (cell, cx, cz, ctx)，ctx 由 map.js 提供。 */
window.SCP = window.SCP || {};
(function (S) {
  const R = {};
  S.ROOMS = R;
  const H = 4;
  const IN = 1.8;

  function screen(ctx, x, y, z, ry, w, h, tex) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 1.4, h || 1.0),
      new THREE.MeshBasicMaterial({ map: tex || ctx.T.monitor }));
    m.position.set(x, y, z);
    m.rotation.y = ry || 0;
    ctx.scene.add(m);
    return m;
  }
  function sprite(ctx, id, x, y, z, sc) {
    const mat = new THREE.SpriteMaterial({
      map: ctx.game.ICONS[id + '_tex'] || ctx.game.ICONS['doc_tex'], transparent: true
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(sc || 0.8, sc || 0.8, 1);
    sp.position.set(x, y, z);
    ctx.scene.add(sp);
    return sp;
  }
  function it(ctx, x, z, y, r, hint, action) {
    ctx.W.interact.push({ x: x, z: z, y: y || 1.2, r: r || 1.8, hint: hint, action: action });
  }
  function sgn(ctx, l1, l2, o, x, y, z, ry, w, h) {
    ctx.addSign(S.makeSignTex(l1, l2, o), x, y, z, ry, w, h);
  }
  function lit(ctx, col, i, d, x, y, z) { return ctx.addLight(col, i, d, x, y, z); }

  // Room-local fixtures. The world builder rotates these batches and their
  // solid footprints together, including in west and east facing branches.
  function workshop(cell, cx, cz, ctx) {
    const m = ctx.mats;
    function box(mat, x, y, z, w, h, d, solid = false, yaw = 0) {
      ctx.addBox(mat, w, h, d, cx+x, y, cz+z, yaw, solid, cell);
    }
    function round(mat, x, y, z, r, h, axis = 'y', top = r) {
      const geo = new THREE.CylinderGeometry(top, r, h, 16);
      if (axis === 'z') geo.rotateX(Math.PI/2);
      if (axis === 'x') geo.rotateZ(-Math.PI/2);
      ctx.bucket(mat).push({geo, matrix:S.boxAt(cx+x, y, cz+z)});
    }
    function stripe(mat, x, z, w, d) {
      box(mat, x, .008, z, w, .008, d);
    }
    return {box, round, stripe};
  }
  const rebuilt = ctx => ctx.game.layout.revision >= 9;

  /* ==================================================================== LCZ */

  R.dcell = function (cell, cx, cz, ctx) {
    const m = ctx.mats, T = ctx.T;
    for (let i = 0; i < 3; i++) {
      const ox = -2.6 + i * 2.6;
      ctx.addBox(m.metal, 0.25, 2.6, 2.6, cx + ox, 1.3, cz - 2.6, 0, true, cell);
      ctx.addBox(m.metal, 2.2, 0.25, 0.25, cx + ox + 0.1, 2.5, cz - 1.4, 0, false, cell);
      for (let b = 0; b < 5; b++)
        ctx.addBox(m.dark, 0.1, 2.4, 0.1, cx + ox - 0.95 + b * 0.48, 1.2, cz - 1.35, 0, false, cell);
      ctx.addBox(m.white, 2.0, 0.35, 0.8, cx + ox, 0.2, cz - 2.6, 0, true, cell);
    }
    ctx.addBox(m.metal, 1.8, 1.0, 0.8, cx - 2.4, 0.5, cz + 3.0, 0, true, cell);
    ctx.addPickup('dori', cx - 2.75, 1.15, cz + 3.0);
    ctx.addPickup('cigarette', cx - 2.05, 1.15, cz + 3.0);
    sgn(ctx, 'D 级人员居住区', 'CLASS-D QUARTERS', { border: '#c9a13b' }, cx, 3.2, cz - 8 * 0.5 + 0.3, 0, 2.6, 0.6);
    lit(ctx, 0xffe0b0, 0.5, 10, cx, H - 0.7, cz);
  };

  R.archive = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    for (let i = 0; i < 4; i++) {
      const oz = -2.9 + i * 1.73;
      for (const x of [-2.15,2.15]) {
        if (rebuilt(ctx)) {
          // Open compact stacks, with a numbered wheel at the end of each track.
          const {box,round,stripe}=workshop(cell,cx,cz,ctx);
          const inner=x-Math.sign(x)*.82;
          stripe(m.metal,x,oz,2.13,.11);
          for (const side of [-1,1]) box(m.dark,x+side*.77,1.12,oz,.075,2.24,.55);
          for (const y of [.2,.69,1.19,1.69,2.12]) box(m.metal,x,y,oz,1.55,.06,.53);
          box(m.navy,x,1.14,oz-.19,1.42,1.84,.1,true);
          for (let j=0;j<6;j++) {
            const dx=x-.62+j*.245, y=.94+.5*((i+j)%2);
            box((i+j)%3 ? m.wood:m.navy,dx,y,oz,.22,.4,.41);
            box(m.white,dx,y+.05,oz+.212,.15,.052,.008);
          }
          box(m.dark,inner,1.05,oz,.12,2.1,.61,true);
          round(m.metal,inner,1.14,oz,.15,.16,'x');
          round(m.hazard,inner-Math.sign(x)*.09,1.14,oz,.064,.08,'x');
          continue;
        }
        ctx.addBox(m.metal, 1.55, 2.2, .5, cx+x, 1.1, cz+oz, 0, true, cell);
        for (const y of [1.6,2]) ctx.addBox(m.wood,1.45,.12,.45,cx+x,y,cz+oz,0,false,cell);
        for (const dx of [-.4,0,.4])
          if (Math.random() < .7) ctx.addBox(m.navy,.25,.28,.3,cx+x+dx,Math.random()<.5?.45:2.05,cz+oz,0,false,cell);
      }
    }
    ctx.addPickup('keycard1', cx - 2.2, 2.15, cz - 3);
    ctx.addPickup('gasmask', cx + 2.2, 2.15, cz - 3);
    ctx.addPickup('snav', cx - 2.2, 2.32, cz - 1.17);
    ctx.addPickup('battery', cx + 2.2, 2.32, cz - 1.17);
    ctx.addPickup('doc173', cx - 2.2, 2.32, cz + .56);
    ctx.addPickup('dsc', cx + 2.2, 2.32, cz + .56);
    ctx.addPickup('firstaid', cx - 2.2, 0.45, cz + 2.29);
    ctx.addPickup('dori', cx + 2.2, 0.45, cz + 2.29);
    ctx.addDecal(ctx.T.blood, cx + 1.4, cz + 3.2, 1.6);
    sgn(ctx, '档案室', 'ARCHIVE', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.0, 0.5);
  };

  R.surveillance = function (cell, cx, cz, ctx) {
    const m = ctx.mats, T = ctx.T;
    if (rebuilt(ctx)) {
      const {box,stripe}=workshop(cell,cx,cz,ctx);
      // Recessed monitor wall, side consoles, cable bridges to the lockdown station.
      box(m.trim,0,1.79,-3.21,5.84,2.28,.48,true);
      box(m.dark,0,.48,-2.68,5.82,.96,1.15,true);
      box(m.metal,0,.975,-2.61,5.94,.05,1.22);
      for(const side of [-1,1]){
        const x=side*2.78;
        box(m.server,x,1.54,-2.7,.38,1.04,.48);
        box(m.metal,x,3.1,-.16,.45,.19,6.29);
        for (const z of [-2,0,2]) box(m.trim,x,3.5,z,.08,.97,.1);
        stripe(m.hazard,side*2.13,-1.78,1.48,.072);
      }
      for(let i=-2;i<=2;i++){
        const x=i*1.03;
        box(m.trim,x,1.04,-2.37,.88,.08,.43);
        for(let j=0;j<3;j++)box(m.metal,x,1.088,-2.48+j*.104,.7,.016,.073);
        screen(ctx,cx+x,1.59,cz-2.952,0,.96,.68);
        if(i!==-1) screen(ctx,cx+x,2.36,cz-2.952,0,.96,.68);
        box(i===-1?m.orange:m.screen,x+.38,1.19,-2.95,.12,.04,.02);
      }
      box(m.trim,2.8,1.51,3.32,1.1,3.02,.5,true);
      box(m.hazard,2.8,2.6,3.03,.89,.065,.05);
      stripe(m.hazard,2.8,2.12,1.4,.08);
    } else {
      ctx.addBox(m.metal, 4.6, 1.0, 1.0, cx, 0.5, cz - 2.6, 0, true, cell);
      for (let i = 0; i < 4; i++) {
        screen(ctx, cx - 1.6 + i * 1.1, 1.9, cz - 2.95, 0, 0.95, 0.7);
        ctx.addBox(m.dark, 0.9, 0.7, 0.12, cx - 1.6 + i * 1.1, 1.9, cz - 3.0, 0, false, cell);
      }
      ctx.addBox(m.white, 1.0, 0.5, 1.0, cx - 2.2, 0.25, cz - 1.6, 0, true, cell);
    }
    const itemY=rebuilt(ctx)?1.16:1, itemZ=cz-(rebuilt(ctx)?2.18:2.6);
    ctx.addPickup('dmtf', cx - 2.6, itemY, itemZ);
    ctx.addPickup('battery', cx + 2.6, itemY, itemZ);
    if(ctx.game.layout.version===6){
      // room2sl has a checkpoint-lock lever, not auxiliary power breakers.
      const x=cx+2.8,z=cz+3.0;
      ctx.addBox(m.dark,.82,.94,.25,x,1.62,z,0,true,cell);
      const pivot=new THREE.Group();
      const arm=new THREE.Mesh(new THREE.BoxGeometry(.11,.45,.11),m.metal);
      arm.position.y=.22;pivot.add(arm);
      const grip=new THREE.Mesh(new THREE.BoxGeometry(.39,.12,.14),m.hazard);
      grip.position.y=.45;pivot.add(grip);
      pivot.position.set(x,1.52,z-.18);ctx.scene.add(pivot);
      const indicator=new THREE.Mesh(new THREE.BoxGeometry(.20,.12,.04),new THREE.MeshBasicMaterial({color:0xba5945}));
      indicator.position.set(x,1.97,z-.15);ctx.scene.add(indicator);
      let last=null;ctx.W.syncCheckpointLever=()=>{
        const open=!!ctx.game.lockdownLifted;if(last===open)return;last=open;
        pivot.rotation.x=open?-2.30:-.48;indicator.material.color.setHex(open?0x73ce9d:0xd66248);
      };ctx.W.syncCheckpointLever();
      sgn(ctx,'轻区检查点封锁','CHECKPOINT LOCKDOWN',{border:'#d99e53'},x,2.31,z-.16,Math.PI,1.35,.36);
      it(ctx,x,z-.36,1.6,1.75,
        ()=>ctx.game.lockdownLifted?'区域封锁已解除':'[E] 解除轻收容区封锁 · 拉下检查点开关',
        ()=>ctx.game.useSurveillance());
      it(ctx,cx,cz-2.20,1.7,1.75,()=>'[E] 查看检查点监视屏',()=>ctx.game.readCheckpointMonitor());
    }else{
      ctx.addBox(m.dark,1.6,1.4,.5,cx+2.8,1.9,cz+3,0,true,cell);
      it(ctx,cx+2.8,cz+3,1.9,2,()=>ctx.game.power?'[E] 监控终端（区域供电正常）':'[E] 监控终端（无供电）',()=>ctx.game.useSurveillance());
    }
    lit(ctx, 0x8ab0d0, 0.7, 10, cx, H - 0.7, cz - 2);
    sgn(ctx, '监控室', 'SURVEILLANCE', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.0, 0.5);
  };

  R.testroom = function (cell, cx, cz, ctx) {
    const m = ctx.mats, T = ctx.T;
    if (rebuilt(ctx)) {
      const {box,stripe}=workshop(cell,cx,cz,ctx);
      // A narrow observation pen with a lit back wall and an instrument rail.
      box(m.trim,3.63,1.75,0,.23,3.5,5.6,true);
      for(let i=-2;i<=2;i++){
        box(m.lczWall,3.46,1.57,i,.15,3.14,.96);
        box(m.lightPanel,3.358,2.64,i,.06,.073,.87);
        box(m.dark,3.36,.38,i,.07,.54,.91);
      }
      for(const z of [-2.4,2.4]){
        box(m.metal,2.77,1.36,z,1.28,2.72,.16,true);
        box(m.hazard,2.77,2.31,z,1.29,.09,.19);
      }
      stripe(m.hazard,1.25,0,.08,4.76);
      box(m.dark,1.92,1.067,0,.68,.075,4.97);
      for(const z of [-2,2]) box(m.orange,1.556,1.07,z,.052,.106,.42);
      box(m.server,-3.26,1.25,-.55,.79,2.5,1.25,true);
      box(m.dark,-2.22,1.48,-3.28,2.74,1.02,.21);
      screen(ctx,cx-2.22,1.48,cz-3.16,0,2.36,.79);
    }
    ctx.addBox(m.metal,.28,1.03,5,cx+2,.515,cz,0,true,cell);
    ctx.addBox(m.metal,.28,.25,5,cx+2,2.74,cz,0,false,cell);
    for(const dz of [-2.45,2.45])ctx.addBox(m.metal,.28,2.75,.16,cx+2,1.375,cz+dz,0,true,cell);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.3),
      new THREE.MeshLambertMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.28, side:THREE.DoubleSide }));
    glass.position.set(cx + 2.0, 2.0, cz);
    glass.rotation.y = Math.PI / 2;
    ctx.scene.add(glass);
    ctx.addBox(m.dark, 2.4, 0.9, 1.0, cx - 2.4, 0.45, cz - 2.6, 0, true, cell);
    ctx.addBox(m.dark, 1.2, 0.9, 0.6, cx - 0.4, 0.45, cz - 2.6, 0, true, cell);
    ctx.addBox(m.metal, 0.4, 2.4, 0.4, cx - 3.4, 1.2, cz + 2.4, 0, true, cell);
    ctx.addPickup('keycard2', cx - 2.4, 1.15, cz - 2.6);
    ctx.addPickup('syringe', cx - 0.4, 1.15, cz - 2.6);
    ctx.addPickup('drand2', cx - 0.4, 0.55, cz + 3.0);
    ctx.addDecal(ctx.T.blood, cx + 1.0, cz + 2.0, 2.2);
    ctx.W.events = ctx.W.events || [];
    const event={type:'testroom173',cell,cx,cz,phase:0,timer:0,done:false};
    ctx.W.testWindow={event,glass};ctx.W.events.push(event);
    sgn(ctx, '测试室 02', 'TESTING ROOM — 观察窗', { border: '#c9a13b' }, cx - 3.0, 3.2, cz - 4 + 0.28, 0, 2.4, 0.55);
  };

  R.room012 = function (cell, cx, cz, ctx) {
    const m = ctx.mats, T = ctx.T;
    ctx.addBox(m.dark, 2.0, 0.9, 1.2, cx, 0.45, cz - 2.4, 0, true, cell);
    if (rebuilt(ctx)) {
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Hoist and folded acoustic baffles around a single illuminated page.
      for(const side of [-1,1]){
        box(m.dark,side*1.74,1.77,-2.39,.29,3.54,1.7,true);
        box(m.redDark,side*1.74,1.75,-1.513,.19,3.4,.065);
        round(m.metal,side*.56,2.48,-2.33,.021,1.74);
        for(let i=0;i<6;i++) box(m.trim,side*3.36,1.75,-2.8+i*.86,.53,3.5,.68,true);
        stripe(m.hazard,side*1.34,-.77,.064,1.21);
      }
      box(m.metal,0,3.43,-2.39,3.49,.29,.83);
      box(m.lightPanel,0,3.27,-2.32,1.26,.048,.36);
      box(m.dark,0,1.33,-2.33,1.42,.82,.11);
      box(m.white,0,1.34,-2.26,1.17,.71,.044);
      for(const y of [1.15,1.36,1.57]) {
        for(let i=0;i<5;i++) box(m.wood,0,y-i*.024,-2.234,1,.007,.004);
        for(let j=0;j<(y===1.15?3:7);j++){
          const x=-.45+j*.141;
          box(m.redDark,x,y-.04+.019*((j*7)%4),-2.228,.03,.071,.009);
        }
      }
      ctx.addDecal(T.blood,cx,cz-1.35,1.5);
    } else {
      ctx.addBox(m.white, 1.2, 0.06, 0.9, cx, 0.93, cz - 2.4, 0.1, false, cell);
      for (let i = 0; i < 6; i++) {
        ctx.addBox(m.white, 0.02, 0.5, 0.8, cx - 2.4 + i * 0.9, 1.35, cz - 2.4, 0, false, cell);
      }
    }
    ctx.addDecal(ctx.T.blood, cx, cz + 1.0, 3.2);
    ctx.addDecal(ctx.T.blood, cx - 2.0, cz + 2.2, 2.0);
    ctx.addPickup('d012', cx + 2.6, 0.5, cz + 2.6);
    lit(ctx, 0xff6060, 0.6, 9, cx, H - 0.6, cz - 2);
    ctx.W.spawn.hazard012 = { x: cx, z: cz };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'compulsion012', cell, x: cx, z: cz - 2.4, done: false });
    sgn(ctx, 'SCP-012', '未完成的乐谱 · EUCLID', { border: '#c33', fg2: '#c33' }, cx, 3.2, cz - 4 + 0.28, 0, 2.4, 0.6);
  };

  R.room205 = function (cell, cx, cz, ctx) {
    const m = ctx.mats, T = ctx.T;
    const shadows=[];
    if(rebuilt(ctx)){
      const {box,round}=workshop(cell,cx,cz,ctx);
      // The projected figures appear on a single roll-down cyclorama.
      box(m.dark,0,1.65,-2.35,6.83,3.3,.25,true);
      box(m.white,0,1.65,-2.19,6.53,2.81,.086);
      round(m.metal,0,3.12,-2.15,.119,6.77,'x');
      for(const side of [-1,1]){
        box(m.navy,side*3.13,1.55,-2, .56,3.1,.24);
        const x=side*2.2;
        box(m.trim,x,.12,.08,.68,.24,.62,true);
        round(m.metal,x,1.04,.08,.054,1.68);
        round(m.dark,x,1.95,.08,.32,.58,'z');
        round(m.metal,x,1.95,-.32,.43,.26,'z',.31);
        round(m.lightPanel,x,1.95,-.46,.38,.04,'z');
        box(m.hazard,x,1.21,.08,.14,.19,.14);
      }
      const boundary=new THREE.RingGeometry(1.96,2,48).rotateX(-Math.PI/2);
      ctx.bucket(m.hazard).push({geo:boundary,matrix:S.boxAt(cx,.012,cz)});
    }
    for (const ox of [-2.2, 2.2]) {
      if (!rebuilt(ctx)) {
        ctx.addBox(m.dark, 0.5, 0.5, 0.5, cx + ox, 0.25, cz, 0, true, cell);
        ctx.addBox(m.metal, 0.15, 2.4, 0.15, cx + ox, 1.2, cz, 0, false, cell);
        const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 12),
          new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
        lamp.position.set(cx + ox, 2.4, cz);
        ctx.scene.add(lamp);
        ctx.addBox(m.white, 0.7, 1.2, 0.1, cx + ox, 1.6, cz + 0.6, 0, false, cell);
      }
      const shadow=new THREE.Group();
      const ink=new THREE.MeshBasicMaterial({color:0x1b1420,side:THREE.DoubleSide});
      const torso=new THREE.Mesh(new THREE.PlaneGeometry(.24,.6),ink);
      const head=new THREE.Mesh(new THREE.CircleGeometry(.11,10),ink);
      head.position.y=.39;torso.rotation.z=.11;
      shadow.add(torso,head);
      if(rebuilt(ctx)){
        shadow.scale.set(1.6,1.86,1);
        shadow.position.set(cx+.46*ox,1.52,cz-2.12);
        for(const side of [-1,1]){
          const arm=new THREE.Mesh(new THREE.PlaneGeometry(.071,.43),ink);
          arm.position.set(side*.16,.052,.002);
          arm.rotation.z=side*.44;
          shadow.add(arm);
        }
      }else shadow.position.set(cx+ox,1.53,cz+.662);
      shadow.visible=false;
      shadows.push(shadow);ctx.scene.add(shadow);
    }
    ctx.corpse(cx + 1.0, cz + 2.6, m.navy, 1.4);
    ctx.addPickup('eyedrops', cx, 0.5, cz + 3.0);
    ctx.addPickup('d012', cx - 1.0, 0.5, cz + 3.0);
    lit(ctx, 0xffeecc, 0.8, 9, cx, 2.6, cz);
    ctx.W.spawn.hazard205 = { x: cx, z: cz };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'lamps205', cell, x: cx, z: cz, done: false, timer: 0, count: 0, shadows });
    sgn(ctx, 'SCP-205', '影灯 · EUCLID', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 2.2, 0.55);
  };

  R.roompj = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 2.6, 0.4, 2.6, cx, 3.6, cz - 1.6, 0, false, cell);
    ctx.addBox(m.metal, 3.4, 0.2, 3.4, cx, 0.1, cz - 1.6, 0, false, cell);
    for (const o of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 0.2], [1.6, 0.2]]) {
      ctx.addBox(m.metal, 0.2, 3.6, 0.2, cx + o[0], 1.8, cz + o[1], 0, true, cell);
    }
    ctx.addBox(m.dark, 1.0, 1.0, 1.0, cx, 0.6, cz - 1.6, 0.4, true, cell);
    ctx.addPickup('dstrange', cx + 2.8, 0.5, cz + 2.8);
    ctx.addPickup('eyedrops', cx - 2.8, 0.5, cz + 2.8);
    ctx.W.spawn.p372 = { x: cx, z: cz };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'pj372', cx: cx, cz: cz, done: false });
    sgn(ctx, 'SCP-372', '周边跳跃者 · SAFE', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.4, 0.6);
  };

  R.room1123 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 1.4, 1.1, 1.4, cx, 0.55, cz - 1.2, 0.5, true, cell);
    ctx.addBox(m.white, 1.0, 0.08, 1.0, cx, 1.12, cz - 1.2, 0.5, false, cell);
    const skull=S.characters.create('1123');
    skull.position.set(cx,1.23,cz-1.2);
    skull.rotation.y=.26;
    ctx.scene.add(skull);
    ctx.addBox(m.dark, 0.7, 1.6, 0.6, cx + 2.8, 0.8, cz + 2.8, 0, true, cell);
    ctx.addPickup('d1123', cx + 2.8, 1.7, cz + 2.8);
    ctx.addPickup('firstaid', cx - 2.8, 0.5, cz + 2.8);
    lit(ctx, 0xd0d8ff, 0.6, 9, cx, H - 0.7, cz);
    ctx.W.spawn.hazard1123 = { x: cx, z: cz - 1.2 };
    ctx.W.events = ctx.W.events || [];
    const event={type:'skull1123',cx,cz:cz-1.2,done:false};
    ctx.W.events.push(event);
    it(ctx,cx,cz-.49,1.37,1.5,()=>event.done?'只剩一块冰冷的骨头':'[E] 触摸 SCP-1123',()=>{
      if(event.done)return;event.done=true;ctx.game.touchSkull1123();
    });
    sgn(ctx, 'SCP-1123', '暴行头骨 · SAFE', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 2.4, 0.6);
  };

  R.room1162 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.dark, 3.6, 2.6, 0.5, cx, 1.3, cz - 3.2, 0, true, cell);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16),
      new THREE.MeshBasicMaterial({ color: 0x050505 }));
    hole.position.set(cx, 1.5, cz - 3.2 + 0.27);
    ctx.scene.add(hole);
    ctx.addBox(m.metal, 1.0, 0.8, 1.0, cx - 2.15, 0.4, cz + 2.6, 0, true, cell);
    ctx.addPickup('d1162', cx - 2.15, 1.0, cz + 2.6);
    lit(ctx, 0xd8d0b0, 0.55, 9, cx, H - 0.7, cz);
    it(ctx, cx, cz - 3.0, 1.5, 1.8,
      function () { return '[E] 把手伸进洞里'; },
      function () { ctx.game.hole1162(); });
  };

  R.roomscps2 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if(ctx.game.layout.revision>=11){
      // Two recessed specimen hoods. Keep the north centre wall visibly
      // continuous, with no suggestion of a third, passable door.
      const bay=(mat,x,y,z,w,h,d,solid=false)=>ctx.addBox(mat,w,h,d,cx+x,y,cz+z,0,solid,cell);
      bay(m.navy,0,1.46,-3.65,7.58,2.92,.18,true);
      for(const side of [-1,1]){
        const x=side*2.6;
        bay(m.metal,x,.86,-2.34,2.17,1.72,1.86,true);
        bay(m.white,x,1.74,-2.34,2.24,.055,1.98);
        for(const u of [-.96,.96])bay(m.trim,x+u,2.24,-2.45,.11,1.04,1.84,true);
        for(let i=0;i<4;i++){
          bay(m.navy,x,.32+i*.37,-1.38,1.95,.32,.065);
          bay(m.trim,x,.39+i*.37,-1.32,.61,.045,.085);
        }
        bay(m.white,x,2.86,-2.42,2.21,.25,2.06);
        bay(m.lightPanel,x,2.72,-2.05,1.52,.04,.32);
        bay(side>0?m.redDark:m.navy,x,2.86,-1.365,1.9,.19,.06);
        sgn(ctx,side>0?'SCP-500':'SCP-1499',side>0?'ARCHIVE':'RESPIRATORY',{},cx+x,2.89,cz-1.31,0,1.54,.31);
      }
      for(const u of [-.78,-.44,.44,.78])bay(m.copper,u,1.52,-3.42,.13,3.04,.13);
      for(const y of [.62,2.18])bay(m.metal,0,y,-3.28,2.42,.16,.22);
    }else for (const ox of [-2.6, 2.6]) {
      ctx.addBox(m.dark, 2.0, 1.6, 2.0, cx + ox, 0.8, cz - 2.2, 0, true, cell);
      ctx.addBox(m.white, 1.6, 0.1, 1.6, cx + ox, 1.65, cz - 2.2, 0, false, cell);
      ctx.addBox(m.metal, 2.0, 1.2, 0.2, cx + ox, 2.2, cz - 3.1, 0, false, cell);
    }
    // Very old maps without the four LCZ bays still need one obtainable key.
    if(![...ctx.game.layout.cells.values()].some(c=>c.sideType==='room2scps'))
      ctx.addPickup('key860',cx+2.12,1.9,cz-1.68);
    ctx.addPickup('mask1499', cx - 2.6, 1.9, cz - 2.2);
    if(ctx.game.layout.revision>=11)ctx.addPickup('d500',cx+3.08,1.9,cz-1.68);
    else ctx.addPickup('scp500',cx+3.08,1.9,cz-1.68);
    ctx.addPickup('d1499', cx - 2.6, 0.5, cz + 2.6);
    if(!(ctx.game.layout.revision>=11))ctx.addPickup('d500',cx+2.6,.5,cz+2.6);
    lit(ctx, 0xbcd8e8, 0.6, 10, cx, H - 0.7, cz);
    sgn(ctx, 'SCP-500 / SCP-1499', '收容间 — SAFE', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 3.2, 0.6);
  };

  R.storage939 = function (cell, cx, cz, ctx) {
    if (ctx.game.layout.version === 6) return; // Furnished after room orientation is resolved.
    const m = ctx.mats;
    ctx.addBox(m.metal, 5.0, 0.2, 5.0, cx, 2.8, cz, 0, false, cell);
    for (let i = 0; i < 6; i++) {
      const ox = -2.6 + (i % 3) * 2.6, oz = -2.6 + Math.floor(i / 3) * 5.2;
      if (!ox) continue;
      ctx.addBox(m.dark, 1.6, 2.2, 1.0, cx + ox, 1.1, cz + oz, 0, true, cell);
      ctx.addBox(m.copper, 1.4, 0.1, 0.8, cx + ox, 2.25, cz + oz, 0, false, cell);
    }
    for (let i = 0; i < 5; i++) {
      const px = cx + ctx.rng.range(-3, 3), pz = cz + ctx.rng.range(-3, 3);
      // 挂在钩子上的肉块：链条 + 钩 + 微微摆动的肉
      const hook = new THREE.Group();
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.1, 6), m.dark);
      chain.position.y = -0.55;
      hook.add(chain);
      const meatMat = new THREE.MeshStandardMaterial({ color: 0x6d1a16, roughness: 0.62, metalness: 0.04 });
      const meat = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.235, 0.80, 9), meatMat);
      meat.scale.set(1, 1, 0.84);
      meat.position.y = -1.35;
      meat.rotation.z = ctx.rng.range(-0.16, 0.16);
      hook.add(meat);
      const fat = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.155, 0.10, 9),
        new THREE.MeshStandardMaterial({ color: 0xb8a382, roughness: 0.85 }));
      fat.position.y = -0.98;
      hook.add(fat);
      hook.position.set(px, 2.70, pz);
      hook.rotation.y = ctx.rng.range(0, 6.28);
      ctx.scene.add(hook);
    }
    ctx.addDecal(ctx.T.blood, cx + 1.5, cz + 1.5, 3.0);
    ctx.addDecal(ctx.T.blood, cx - 2.0, cz - 1.0, 2.4);
    ctx.addPickup('meat', cx + 2.15, .52, cz + 2.45);
    ctx.addPickup('d939', cx - 2.6, 1.0, cz - 2.6);
    ctx.addPickup('firstaid', cx + 2.6, 1.0, cz + 2.6);
    lit(ctx, 0xff8080, 0.5, 10, cx, H - 0.8, cz);
    ctx.addDecal(ctx.T.blood, cx, cz, 2.0);
    ctx.W.spawn.p939 = [
      { x: cx - 2.0, z: cz + 2.0 }, { x: cx + 2.4, z: cz - 2.4 }, { x: cx + 0.4, z: cz + 3.2 }
    ];
    sgn(ctx, 'SCP-939', '多声之物 · EUCLID — 保持安静', { border: '#c33', fg2: '#c33' }, cx, 3.2, cz - 4 + 0.28, 0, 3.4, 0.62);
  };

  R.recursive = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    for (let i = 0; i < 4; i++) {
      ctx.addBox(m.dark, 0.3, H, 0.3, cx - 3.0 + i * 2.0, H / 2, cz - 3.0, 0, false, cell);
      ctx.addBox(m.dark, 0.3, H, 0.3, cx - 3.0 + i * 2.0, H / 2, cz + 3.0, 0, false, cell);
    }
    ctx.addBox(m.dark, 0.6, 1.0, 0.6, cx + 2.6, 0.5, cz + 2.6, 0, true, cell);
    ctx.addPickup('d970', cx + 2.6, 1.15, cz + 2.6);
    ctx.addPickup('dsn', cx - 2.6, 0.5, cz - 2.6);
    lit(ctx, 0x9aa0b0, 0.35, 8, cx, H - 0.8, cz);
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'recursive', cell: cell, cx: cx, cz: cz, done: false, loops: 0 });
    sgn(ctx, '走廊 970', '循环空间现象', { border: '#7f8a95' }, cx, 3.2, cz - 4 + 0.28, 0, 2.4, 0.55);
  };

  R.closets = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    for (let i = 0; i < 3; i++)
      ctx.addBox(m.metal, 0.4, 2.6, 2.4, cx - 2.8 + i * 2.8, 1.3, cz - 3.0, 0, true, cell);
    ctx.addBox(m.metal, 1.2, 0.7, 1.2, cx - 1.6, 0.35, cz + 2.6, 0, true, cell);
    ctx.addBox(m.metal, 1.2, 0.7, 1.2, cx + 1.6, 0.35, cz + 2.6, 0, true, cell);
    ctx.corpse(cx - 0.8, cz + 0.6, m.orange, 1.1);
    ctx.corpse(cx + 1.4, cz - 1.2, m.white, 3.6);
    ctx.addPickup('gasmask', cx + 1.6, 1.0, cz + 2.6);
    ctx.addPickup('battery', cx - 1.6, 1.0, cz + 2.6);
    ctx.addPickup('battery', cx + 2.4, 0.5, cz + 0.4);
    ctx.addPickup('dl1', cx - 2.4, 0.5, cz + 0.4);
    ctx.W.spawn.hazard173closet = { x: cx, z: cz };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'closet173', cx: cx, cz: cz, done: false });
    sgn(ctx, '储藏走廊', 'STORAGE HALL', { border: '#c9a13b' }, cx, 3.15, cz - 4 + 0.28, 0, 2.4, 0.55);
  };

  /* ==================================================================== HCZ */

  R.room055 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 3.6, 0.3, 3.6, cx, 0.15, cz - 1.2, 0, false, cell);
    ctx.addBox(m.white, 1.0, 0.9, 1.0, cx, 0.55, cz - 1.2, 0.3, true, cell);
    ctx.addBox(m.white, 0.6, 0.1, 0.6, cx, 1.05, cz - 1.2, 0.3, false, cell);
    for (let i = 0; i < 4; i++)
      ctx.addBox(m.dark, 0.3, H, 0.3, cx - 3.2 + (i % 2) * 6.4, H / 2, cz - 3.2 + Math.floor(i / 2) * 6.4, 0, true, cell);
    ctx.addPickup('dstrange', cx + 2.8, 0.5, cz + 2.8);
    ctx.addPickup('eyedrops', cx - 2.8, 0.5, cz + 2.8);
    ctx.addLight(0xc8d0d8, 0.5, 10, cx, H - 0.7, cz);
    ctx.W.interact.push({
      x: cx, z: cz - 1.2, y: 1.1, r: 1.8,
      hint: function () { return '[E] 检查展台'; },
      action: function () {
        ctx.game.achv('a055');
        ctx.game.msg('展台上什么都没有。', '#7f8a95');
        ctx.game.subtitle('你确信这个房间里曾经收容过什么东西——但你想不起来是什么，也想不起来为什么想不起来。');
      }
    });
    ctx.addSign(S.makeSignTex('SCP-055', '「反模因」— 收容状态：不清楚', { border: '#7f8a95' }),
      cx, 3.2, cz - 4 + 0.28, 0, 3.0, 0.6);
  };

  R.room008 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if (rebuilt(ctx)) {
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Tank and air shower. Keep the approach to the shutoff unobstructed.
      box(m.trim,0,.21,-1.95,2.4,.42,2.39,true);
      round(m.metal,0,1.27,-1.95,1.07,1.75);
      for(const y of [.51,1.92,2.23]) round(m.trim,0,y,-1.95,1.13,.12);
      round(m.hazard,0,2.32,-1.95,1.01,.13,'y',.7);
      round(m.redDark,0,2.39,-1.95,.61,.04);
      box(m.dark,0,1.22,-.86,.72,.58,.29);
      box(m.hazard,0,1.23,-.68,.53,.16,.11);
      for(const side of [-1,1]){
        round(m.metal,side*.88,1.35,-1.34,.089,1.88);
        box(m.dark,side*1.44,1.55,1.79,.26,3.1,.54,true);
        box(m.lightPanel,side*1.29,1.78,1.79,.05,1.57,.09);
        stripe(m.hazard,side*1.07,1.36,.089,2.24);
      }
      box(m.metal,0,3.06,1.79,3.16,.25,.54);
      for(let i=-3;i<=3;i++) round(m.trim,i*.33,2.91,1.79,.052,.09);
    } else {
      ctx.addBox(m.dark, 2.6, 2.4, 2.6, cx, 1.2, cz - 2.0, 0.6, true, cell);
      for (let i = 0; i < 3; i++)
        ctx.addBox(m.white, 0.2, 2.0, 0.2, cx - 1.0 + i, 1.0, cz - 2.0 + (i % 2) * 1.2, 0, false, cell);
    }
    const lockerZ = cz + (rebuilt(ctx) ? 2.8 : 2.6);
    ctx.addBox(m.metal, 2.0, 1.8, 0.6, cx + 2.8, 0.9, lockerZ, 0, true, cell);
    ctx.addPickup('hazmat', cx + 2.8, 2.0, lockerZ);
    ctx.addPickup('d008', cx - 2.8, 0.5, cz + 2.6);
    ctx.addPickup('syringe', cx - 2.8, 0.5, cz + 1.4);
    ctx.addDecal(ctx.T.blood, cx + 1.0, cz + 0.5, 2.6);
    ctx.addDecal(ctx.T.corrosion, cx - 1.4, cz + 2.0, 2.0);
    lit(ctx, 0x9adf80, 0.6, 10, cx, H - 0.8, cz);
    ctx.W.gasCells.add(S.key(cell.c, cell.r));
    ctx.W.bioCells = ctx.W.bioCells || new Set();
    ctx.W.bioCells.add(S.key(cell.c, cell.r));
    if(ctx.game.layout.version===6){
      const lid=new THREE.Mesh(new THREE.CylinderGeometry(.68,.68,.14,16),m.metal);
      lid.position.set(cx,2.46,cz-1.95);ctx.scene.add(lid);
      it(ctx,cx,cz-.60,1.25,2,()=>ctx.game.sealed008?'SCP-008 已隔离':'[E] 关闭 SCP-008 容器，解除入口区封锁',()=>{
        if(ctx.game.sealed008)return;ctx.game.sealed008=true;S.audio.beepOk();
        ctx.game.msg('SCP-008 已隔离，重收容区检查点恢复通行。','#7fbf6a');
      });
      ctx.W.lid008=lid;
    }
    ctx.W.spawn.zombies = [{ kind:'bio008',x: cx + 2.0, z: cz + 2.0, home: { x: cx + 2.0, z: cz + 2.0 } }];
    sgn(ctx, 'SCP-008', '僵尸瘟疫 · 生化危害', { border: '#c33', fg2: '#c33' }, cx, 3.2, cz - 4 + 0.28, 0, 3.0, 0.62);
  };

  R.room035 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.dark, 2.0, 1.4, 2.0, cx, 0.7, cz - 2.2, 0, true, cell);
    const mask=S.characters.create('035-mask');
    mask.position.set(cx,1.72,cz-2.2);
    mask.scale.setScalar(1.54);
    ctx.scene.add(mask);
    ctx.addBox(m.white, 0.9, 0.1, 0.9, cx, 1.42, cz - 2.2, 0, false, cell);
    if(ctx.game.layout.revision>=11){
      ctx.addBox(m.metal,1.46,1.05,1.02,cx+2.79,.525,cz-2.45,0,true,cell);
      ctx.addBox(m.white,1.56,.07,1.08,cx+2.79,1.085,cz-2.45,0,false,cell);
      ctx.addBox(m.redDark,1.16,.24,.10,cx+2.79,.78,cz-1.91,0,false,cell);
      ctx.addPickup('scp500',cx+2.79,1.24,cz-2.1);
    }
    ctx.addPickup('d035', cx - 2.8, 0.5, cz + 2.8);
    ctx.addPickup('d035a', cx + 2.8, 0.5, cz + 2.8);
    ctx.addPickup('vest', cx + 2.8, 0.5, cz - 0.2);
    ctx.addDecal(ctx.T.blood, cx + 1.0, cz + 1.6, 2.4);
    lit(ctx, 0xffd0d0, 0.5, 9, cx, H - 0.7, cz);
    ctx.W.spawn.possessed = { x: cx + 1.6, z: cz + 2.4 };
    if(ctx.game.layout.version===6){
      ctx.addBox(m.dark,.38,.96,.32,cx-2.35,.48,cz+.28,0,true,cell);
      ctx.addBox(m.hazard,.20,.07,.18,cx-2.35,1.00,cz+.28,0,false,cell);
      sgn(ctx,'隔离门','RELEASE',{border:'#bd8c56'},cx-2.35,1.33,cz+.20,0,.8,.25);
    }
    if(ctx.game.layout.version===6)it(ctx,cx-2.35,cz+.45,1.2,1.6,()=>ctx.game.released035?'隔离门已放行':'[E] 释放隔离间里的宿主',()=>{
      if(ctx.game.released035)return;ctx.game.released035=true;S.audio.doorMove(false,cx,cz);
      ctx.game.subtitle('宿主：“入口区的电气中心可以切断远程门控。你还会需要重收容区的那台老电脑。”');
    });
    ctx.W.spawn.hazard035 = { x: cx, z: cz - 2.2 };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'mask035', cx: cx, cz: cz - 2.2, done: false });
    sgn(ctx, 'SCP-035', '占有面具 · KETER', { border: '#c33', fg2: '#c33' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.6);
  };

  R.room049 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if (rebuilt(ctx)) {
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Suspended operating light, instrument bays and examination table.
      box(m.trim,0,.2,-1.6,2.15,.4,1.08,true);
      box(m.metal,0,.74,-1.6,3.4,.31,2,true);
      round(m.metal,0,3.39,-1.6,.079,1.22);
      round(m.dark,0,2.72,-1.6,.76,.29,'y',.34);
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7;
        round(m.lightPanel,.5*Math.sin(a),2.564,-1.6+.5*Math.cos(a),.145,.048);
      }
      for(const side of [-1,1]){
        box(m.navy,side*3.52,1.58,-1.74,.48,3.16,3.54,true);
        box(m.dark,side*2.85,2.68,.15,.58,2.06,.85);
        for(const y of [1.95,2.27,2.59,2.91])box(m.metal,side*2.54,y,.15,.08,.082,.76);
        stripe(m.hazard,side*2.82,.89,.96,.067);
        box(m.metal,side*1.37,1.04,-1.6,.08,.29,1.61);
      }
    } else {
      ctx.addBox(m.metal, 3.4, 0.9, 2.0, cx, 0.45, cz - 1.6, 0, true, cell);
    }
    ctx.addBox(m.white, 2.0, 0.08, 1.0, cx, 0.95, cz - 1.6, 0, false, cell);
    ctx.addBox(m.dark, 0.6, 2.4, 0.6, cx - 2.4, 1.2, cz - 2.8, 0, true, cell);
    ctx.addBox(m.dark, 0.6, 2.4, 0.6, cx + 2.4, 1.2, cz - 2.8, 0, true, cell);
    ctx.addBox(m.dark, 5.4, 0.4, 0.6, cx, 3.6, cz - 2.8, 0, false, cell);
    if(ctx.game.layout.version===6){
      ctx.addPickup('keycard4',cx+1.15,1.05,cz-1.55);
      for(const [dx,dz,flag,title] of [[-2.85,.15,'generator049','启动病区发电机'],[2.85,.15,'feed049','接通病区升降机电源']]){
        ctx.addBox(m.server,.55,1.65,.85,cx+dx,.825,cz+dz,0,true,cell);
        ctx.control(cx+dx-Math.sign(dx)*.29,1.16,cz+dz,-Math.sign(dx)*Math.PI/2,flag==='feed049'?'LIFT':'GEN',()=>ctx.game[flag]);
        it(ctx,cx+dx,cz+dz,1.2,1.7,()=>ctx.game[flag]?'控制开关已接通':'[E] '+title,()=>{
          if(flag==='feed049'&&!ctx.game.generator049)return ctx.game.msg('备用发电机离线。');
          ctx.game[flag]=true;S.audio.beepOk();ctx.game.msg(flag==='generator049'?'病区照明恢复；储物柜已解锁。':'病区电梯恢复；井道内传来脚步声。');
        });
      }
      sgn(ctx,'备用供电 / 储物柜','GENERATOR   /   LIFT FEED',{border:'#a4b18f'},cx,2.65,cz-3.50,0,3.0,.55);
    }
    ctx.addPickup('d049', cx + 2.8, 0.5, cz + 2.8);
    ctx.addPickup('syringe', cx - 2.8, 0.5, cz + 2.8);
    ctx.addPickup('firstaid', cx - 2.8, 0.5, cz + 1.4);
    ctx.addDecal(ctx.T.blood, cx - 1.2, cz + 1.0, 2.8);
    lit(ctx, 0xd8d0c0, 0.55, 10, cx, H - 0.7, cz);
    ctx.W.spawn.p049 = ctx.game.layout.version===6?{x:cx-2.05,z:cz-1.0}:{x:cx,z:cz+2.4};
    sgn(ctx, 'SCP-049', '瘟疫医生 · EUCLID', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.6);
  };

  R.room513 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.wood, 1.4, 1.0, 1.4, cx, 0.5, cz - 2.0, 0.3, true, cell);
    ctx.addBox(m.copper, 0.5, 0.5, 0.5, cx, 1.25, cz - 2.0, 0.3, false, cell);
    ctx.addBox(m.metal, 0.15, 2.4, 0.15, cx - 1.6, 1.2, cz + 2.8, 0, false, cell);
    ctx.addBox(m.metal, 0.15, 2.4, 0.15, cx + 1.6, 1.2, cz + 2.8, 0, false, cell);
    ctx.addBox(m.dark, 3.4, 0.3, 1.0, cx, 2.4, cz + 2.8, 0, true, cell);
    ctx.addPickup('scp513', cx, 1.75, cz - 2.0);
    ctx.addPickup('d513', cx - 2.6, 0.5, cz + 2.8);
    ctx.addPickup('vest', cx + 2.6, 0.5, cz + 2.8);
    lit(ctx, 0xc8c0a0, 0.5, 9, cx, H - 0.7, cz);
    sgn(ctx, 'SCP-513', '陈旧牛铃 · EUCLID', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.6);
  };

  R.coffin = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 4.4, 0.4, 3.4, cx, 0.2, cz - 1.4, 0, true, cell);
    const cf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 2.2),
      new THREE.MeshLambertMaterial({ map: ctx.T.coffin }));
    cf.position.set(cx, 0.75, cz - 1.4);
    ctx.scene.add(cf);
    ctx.addBox(m.dark, 1.6, 1.6, 0.3, cx + 3.0, 1.6, cz + 2.8, 0, true, cell);
    screen(ctx, cx + 3.0, 1.7, cz + 2.63, Math.PI, 1.3, 1.0);
    ctx.addPickup('d895', cx - 3.0, 0.5, cz + 2.8);
    ctx.addPickup('eyedrops', cx - 3.0, 0.5, cz + 1.4);
    lit(ctx, 0xb0c0d8, 0.45, 9, cx, H - 0.8, cz);
    it(ctx, cx + 2.6, cz + 2.8, 1.7, 2.0,
      function () { return '[E] 查看监控画面'; },
      function () { ctx.game.watchCoffinFeed(); });
    sgn(ctx, 'SCP-895', '陈旧棺材 · EUCLID', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.6);
  };

  R.room966 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 4.6, 0.3, 4.6, cx, 0.15, cz, 0, false, cell);
    for (let i = 0; i < 4; i++) {
      const ox = -2.4 + (i % 2) * 4.8, oz = -2.4 + Math.floor(i / 2) * 4.8;
      ctx.addBox(m.white, 1.6, 0.5, 0.9, cx + ox, 0.35, cz + oz, i * 1.5, true, cell);
      ctx.addBox(m.metal, 0.2, 2.6, 0.2, cx + ox + 1.0, 1.3, cz + oz, 0, true, cell);
    }
    ctx.addPickup('d966', cx + 2.8, 0.5, cz + 2.8);
    ctx.addPickup('nvg', cx - 2.8, 0.5, cz + 2.8);
    ctx.addPickup('syringe', cx - 2.8, 0.5, cz - 2.8);
    ctx.addDecal(ctx.T.blood, cx + 0.6, cz + 0.6, 2.2);
    lit(ctx, 0x8090a8, 0.4, 9, cx, H - 0.8, cz);
    ctx.W.spawn.p966 = [
      { x: cx - 1.35, z: cz - 1.35 }, { x: cx + 1.35, z: cz + 1.35 }
    ];
    sgn(ctx, 'SCP-966', '睡眠杀手 · 需夜视设备', { border: '#c33', fg2: '#c33' }, cx, 3.2, cz - 4 + 0.28, 0, 3.2, 0.62);
  };

  R.testroom682 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 7.0, 0.4, 7.0, cx, 0.2, cz, 0, false, cell);
    for (let i = 0; i < 4; i++) {
      ctx.addBox(m.dark, 0.5, 4.4, 0.5, cx - 3.2 + (i % 2) * 6.4, 2.2, cz - 3.2 + Math.floor(i / 2) * 6.4, 0, true, cell);
    }
    ctx.addBox(m.metal, 5.0, 0.3, 1.2, cx, 3.4, cz - 1.0, 0, false, cell);
    ctx.addBox(m.orange, 1.4, 2.4, 1.4, cx - 3.0, 1.2, cz + 3.0, 0.4, true, cell);
    ctx.addDecal(ctx.T.blood, cx + 1.6, cz + 1.6, 3.6);
    ctx.addDecal(ctx.T.blood, cx - 1.0, cz + 2.6, 2.6);
    ctx.addPickup('d682', cx - 3.0, 2.6, cz + 3.0);
    ctx.addPickup('heavyvest', cx + 3.4, 0.5, cz + 3.4);
    ctx.addPickup('battery18', cx + 3.4, 0.5, cz + 2.0);
    lit(ctx, 0xffe0a0, 0.6, 12, cx, H - 0.7, cz);
    ctx.W.spawn.hazard173test = { x: cx + 2.0, z: cz - 2.0 };
    sgn(ctx, '测试大厅 01', 'TESTING HALL — SCP-682 相关', { border: '#c33', fg2: '#c33' }, cx, 3.3, cz - 4 + 0.28, 0, 3.6, 0.62);
  };

  R.nuke = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if (rebuilt(ctx)) {
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Four recessed wells; the crossed aisles and both controls remain free.
      for(const side of [-1,1]){
        const x=side*2.4;
        stripe(m.hazard,side*1.16,0,.076,6.91);
        for(const z of [-2,2]){
          box(m.trim,x,.19,z,2.18,.38,2.18,true);
          round(m.metal,x,1.49,z,.91,2.26);
          round(m.orange,x,2.92,z,.92,.62,'y',.33);
          round(m.trim,x,3.31,z,.35,.21);
          for(const y of [.52,2.14,2.54])round(m.dark,x,y,z,.975,.115);
          for(const u of [-1,1]) box(m.metal,x+u*.97,1.73,z,.14,2.96,.27);
          box(m.dark,x,1.41,z-Math.sign(z)*.91,1.07,1.09,.067);
          ctx.addSign(ctx.T.warhead,cx+x,1.41,cz+z-Math.sign(z)*.952,z<0?0:Math.PI,1,1);
        }
        box(m.metal,x,3.53,0,.34,.19,7.35);
      }
    } else {
      ctx.addBox(m.dark, 6.0, 0.3, 6.0, cx, 0.15, cz, 0, false, cell);
      for (const oz of [-2.0, 2.0]) {
        ctx.addBox(m.dark, 2.2, 2.6, 2.2, cx - 2.4, 1.3, cz + oz, 0, true, cell);
        ctx.addBox(m.dark, 2.2, 2.6, 2.2, cx + 2.4, 1.3, cz + oz, 0, true, cell);
        const term = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6),
          new THREE.MeshBasicMaterial({ map: ctx.T.warhead }));
        term.position.set(cx - 2.4, 1.1, cz + oz - 1.11);
        term.rotation.y = Math.PI;
        ctx.scene.add(term);
        const term2 = term.clone(); term2.position.x = cx + 2.4; ctx.scene.add(term2);
        ctx.addBox(m.orange, 1.0, 0.2, 1.0, cx - 2.4, 2.7, cz + oz, 0, false, cell);
        ctx.addBox(m.orange, 1.0, 0.2, 1.0, cx + 2.4, 2.7, cz + oz, 0, false, cell);
      }
    }
    // The south wall is the entrance. Keep the whole door free of visual
    // geometry too; both switches are on the far wall, facing the player.
    for(const side of [-1,1]){
      ctx.addBox(m.dark,.82,1.84,.34,cx+side*.64,.92,cz-3.48,0,true,cell);
      ctx.control(cx+side*.64,1.28,cz-3.29,0,side<0?'ALPHA':'REMOTE',
        ()=>side<0?ctx.game.warheadsOn:ctx.game.remoteDet);
    }
    ctx.addPickup('dndp', cx, 0.5, cz - 3.2);
    ctx.addPickup('keycard5', cx, 0.5, cz + 3.0);
    lit(ctx, 0xff9060, 0.5, 10, cx, H - 0.6, cz);
    it(ctx, cx - .64, cz - 3.14, 1.3, 2.0,
      function () { return ctx.game.warheadsOn ? '[E] 拉下闸门：关闭阿尔法核弹头' : '[E] 推上闸门：武装阿尔法核弹头'; },
      function () { ctx.game.toggleWarheads(); });
    it(ctx, cx + .64, cz - 3.14, 1.3, 2.0,
      function () { return ctx.game.remoteDet ? '[E] 取消远程引爆' : '[E] 启动远程引爆'; },
      function () { ctx.game.toggleRemoteDet(); });
    sgn(ctx, '核弹头井', 'WARHEAD SILO — 5 级权限', { border: '#c33', fg2: '#c33' }, cx, 3.3, cz - 4 + 0.28, 0, 3.0, 0.62);
  };

  R.pipes = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if (rebuilt(ctx)) {
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Full-height risers on the side walls, flush drains under the scripted crossing.
      for(const side of [-1,1]){
        const x=side*3.34;
        box(m.trim,x,1.65,0,.79,3.3,4.42,true);
        for(const y of [.57,1.38,2.19,3]){
          round(m.copper,x-side*.33,y,0,.24,4.42,'z');
          for(const z of [-1.52,1.52])round(m.metal,x-side*.33,y,z,.274,.12,'z');
        }
        round(m.metal,side*1.54,3.52,0,.16,7.42,'z');
        stripe(m.dark,side*1.36,0,.33,6.17);
        for(let j=-10;j<=10;j++)box(m.metal,side*1.36,.017,j*.29,.32,.009,.041);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        ctx.addBox(m.copper, 0.3, 0.3, 7.4, cx - 2.8 + i * 1.4, 3.4, cz, 0, false, cell);
        ctx.addBox(m.copper, 0.3, 0.3, 7.4, cx - 2.8 + i * 1.4, 0.35, cz, 0, false, cell);
      }
    }
    ctx.addDecal(ctx.T.corrosion, cx + 1.0, cz - 1.0, 2.8);
    ctx.addDecal(ctx.T.corrosion, cx - 1.6, cz + 1.6, 2.0);
    ctx.addPickup('d106ir', cx - 2.6, 0.5, cz - 2.6);
    ctx.addPickup('battery', cx + 2.6, 0.5, cz + 2.6);
    lit(ctx, 0xa0b0c0, 0.35, 8, cx, H - 0.8, cz);
    ctx.W.spawn.pipes106 = { x: cx + 2.0, z: cz - 1.0 };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'pipes106', cx: cx, cz: cz, done: false });
    sgn(ctx, '管道走廊', 'PIPE CORRIDOR — 注意腐蚀痕迹', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 3.2, 0.6);
  };

  R.tunnelgate = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.metal, 6.0, 3.0, 0.5, cx, 1.5, cz - 3.4, 0, true, cell);
    for (let i = 0; i < 6; i++)
      ctx.addBox(m.dark, 0.5, 3.0, 0.3, cx - 2.5 + i * 1.0, 1.5, cz - 3.1, 0, false, cell);
    ctx.addBox(m.metal, 0.6, 2.0, 0.6, cx - 2.8, 1.0, cz - 2.4, 0, true, cell);
    ctx.addBox(m.metal, 0.6, 2.0, 0.6, cx + 2.8, 1.0, cz - 2.4, 0, true, cell);
    ctx.addBox(m.copper, 2.2, 2.2, 1.2, cx + 2.8, 1.1, cz + 2.6, 0, true, cell);
    ctx.addPickup('dl2', cx - 2.8, 0.5, cz + 2.6);
    ctx.addPickup('firstaid', cx - 2.0, 0.5, cz + 0.4);
    lit(ctx, 0xffb060, 0.5, 10, cx, H - 0.7, cz);
    it(ctx, cx - 2.4, cz - 2.6, 1.2, 1.8,
      function () { return ctx.game.tunnelCode ? '[E] 输入维护通道密码' : '[E] 输入密码（需要密码）'; },
      function () { ctx.game.useTunnelKeypad(); });
    it(ctx, cx + 2.6, cz + 2.6, 1.2, 2.0,
      function () { return ctx.game.tunnelCode ? (ctx.game.power ? '[E] 维护电梯 → 入口区' : '电梯未通电') : '需要密码'; },
      function () { ctx.game.useTunnelElevator(); });
    sgn(ctx, '维护通道', 'MAINTENANCE TUNNEL — 需要密码', { border: '#c9a13b' }, cx, 3.2, cz - 4 + 0.28, 0, 3.0, 0.6);
  };

  /* ==================================================================== EZ */

  R.room079 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if (rebuilt(ctx)) {
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Enclosed mainframe aisle converging on a recessed monochrome CRT.
      for(const side of [-1,1]){
        const x=side*2.76;
        for(let j=0;j<4;j++){
          const z=-2.97+j*1.24;
          box(m.server,x,1.56,z,1.18,3.12,1.1,true);
          box(m.metal,x-side*.61,1.51,z-.51,.077,3,.082);
          box(m.screen,x-side*.61,2.54,z,.034,.046,.27);
        }
        round(m.dark,x,3.38,-.83,.128,5.95,'z');
        stripe(m.metal,side*1.66,-.66,.08,5.32);
      }
      box(m.trim,0,1.64,-3.38,4.28,3.28,.69,true);
      for(let i=-4;i<=4;i++)round(m.copper,i*.4,1.37,-2.97,.07,2.74);
      box(m.dark,0,.5,-1.46,2.22,1,1.42,true);
      box(m.metal,0,1.54,-1.41,1.78,1.09,1.28);
      box(m.trim,-.13,1.54,-.761,1.31,.96,.08);
      screen(ctx,cx-.13,1.55,cz-.709,0,1.22,.82,
        S.makeSignTex('SCP-079','OLD AI',{bg:'#07120e',fg:'#9fe0b2',border:'#548763',fg2:'#7fbf6a'}));
      for(let i=0;i<6;i++)box(m.trim,.71,1.71-i*.064,-.764,.16,.024,.02);
      round(m.dark,.71,1.2,-.745,.078,.09,'z');
    } else {
      for (let i = 0; i < 4; i++)
        ctx.addBox(m.server, 1.2, 2.4, 0.9, cx - 2.6 + i * 1.7, 1.2, cz - 3.0, 0, true, cell);
      ctx.addBox(m.dark, 2.2, 1.4, 1.2, cx, 0.7, cz - 1.35, 0, true, cell);
      const scr = screen(ctx, cx, 1.55, cz - 0.72, 0, 1.8, 1.1,
        S.makeSignTex('SCP-079', 'OLD AI', { border: '#7fbf6a', fg2: '#7fbf6a' }));
      scr.material = new THREE.MeshBasicMaterial({ color: 0x9fe0b2 });
    }
    ctx.addPickup('d079', cx - 2.6, 0.5, cz + 2.8);
    ctx.addPickup('battery18', cx + 2.6, 0.5, cz + 2.8);
    lit(ctx, 0x80ffa0, 0.5, 10, cx, H - 0.7, cz);
    it(ctx, cx, cz - 0.72, 1.5, 2.2,
      function () { return '[E] 操作终端 — 与 SCP-079 对话'; },
      function () { ctx.game.talk079(); });
    sgn(ctx, 'SCP-079', '老旧人工智能 · EUCLID', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.6);
  };

  R.cafeteria = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if(rebuilt(ctx)){
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      // Service window, warming lamps, tray rails and fixed bench seating.
      box(m.wood,0,.5,-3.03,3.29,1,.93,true);
      box(m.metal,0,1.03,-2.83,3.33,.08,1.13);
      box(m.trim,0,1.74,-3.62,3.59,1.48,.22);
      box(m.ezWall,0,2.71,-3.07,3.5,.59,1.24);
      for(const side of [-1,1]){
        round(m.metal,side*1.48,1.73,-2.65,.04,1.38);
        round(m.copper,side*.82,2.16,-2.93,.28,.47,'y',.094);
        round(m.lightPanel,side*.82,1.92,-2.93,.21,.028);
        box(m.wood,side*2.45,.42,2.32,1.97,.17,.46,true);
        for(const leg of [-.73,.73])box(m.dark,side*2.45+leg,.18,2.32,.12,.36,.38);
        stripe(m.metal,side*2.45,2.32,2.23,.31);
      }
    }
    // Two banks leave a 2.1m aisle from the door to the dispenser.
    for (const side of [-1,1]) {
      const x=cx+side*2.26;
      ctx.addBox(m.wood,2.42,.12,1,x,.8,cz+1.4,0,true,cell);
      for(const dx of [-.9,.9])ctx.addBox(m.metal,.12,.8,.9,x+dx,.4,cz+1.4,0,false,cell);
    }
    ctx.addBox(m.dark, 2.0, 2.6, 1.0, cx + 2.8, 1.3, cz - 3.0, 0, true, cell);
    ctx.addBox(m.metal,1.6,2.4,.8,cx-2.6,1.2,cz-3,0,true,cell);
    ctx.addSign(ctx.T.vending294,cx-2.6,1.2,cz-2.59,0,1.6,2.4);
    ctx.addPickup('cup', cx - 2.6, 0.5, cz - 1.6);
    ctx.addPickup('doc_ez', cx + 1.8, 1.0, cz + 1.4);
    ctx.addPickup('drand1', cx - 1.8, 1.0, cz + 1.4);
    lit(ctx, 0xffe8c0, 0.7, 11, cx, H - 0.6, cz);
    it(ctx, cx - 2.6, cz - 2.54, 1.4, 2.2,
      function () { return '[E] 使用 SCP-294（输入饮料名称）'; },
      function () { ctx.game.open294(); });
    sgn(ctx, '员工餐厅', 'CAFETERIA — SCP-294', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 3.0, 0.6);
  };

  R.eleccenter = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if(rebuilt(ctx)){
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      for(const side of [-1,1]){
        const x=side*3.34;
        box(m.trim,x,1.66,-.83,.65,3.32,4.55,true);
        for(let j=-2;j<=2;j++){
          round(m.copper,x-side*.36,1.68,-.74+j*.74,.133,3.24);
          for(const y of [.54,1.17,2.67]) round(m.metal,x-side*.36,y,-.74+j*.74,.173,.124);
        }
        round(m.copper,side*2.27,3.39,-.92,.112,4.96,'z');
        stripe(m.hazard,side*2.52,-.39,.058,2.1);
      }
      stripe(m.hazard,0,-1.47,5.1,.077);
      for(let i=0;i<4;i++){
        const x=-2.1+i*1.4;
        box(m.metal,x,2.43,-2.78,1.25,.22,.23);
        for(const dx of [-.26,0,.26])round(m.copper,x+dx,2.97,-2.8,.061,.89);
      }
    }
    ctx.addBox(m.dark, 5.6, 2.8, 0.6, cx, 1.4, cz - 3.2, 0, true, cell);
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.5),
        new THREE.MeshLambertMaterial({ map: ctx.T.powerbox }));
      box.position.set(cx - 2.1 + i * 1.4, 1.6, cz - 3.2 + 0.45);
      ctx.scene.add(box);
      ctx.control(cx-2.1+i*1.4,1.28,cz-2.48,0,'PWR 0'+(i+1),()=>ctx.game.elec.up[i]);
    }
    ctx.addBox(m.server, 1.4, 2.2, 0.8, cx + 3.0, 1.1, cz + 2.6, 0, true, cell);
    ctx.addPickup('battery18', cx + 3.0, 2.4, cz + 2.6);
    if(rebuilt(ctx)){
      // Mount the log on the conduit bank, clear of the Euclid terminal.
      ctx.addBox(m.dark,.08,.50,.37,cx-2.79,1.29,cz+.77,0,false,cell);
      ctx.addPickup('dl2',cx-2.69,1.29,cz+.77);
    }else ctx.addPickup('dl2', cx - 3.2, 0.5, cz + 2.8);
    lit(ctx, 0xffd080, 0.6, 11, cx, H - 0.6, cz - 1);
    for (let i = 0; i < 4; i++) {
      (function (idx) {
        it(ctx, cx - 2.1 + idx * 1.4, cz - 2.4, 1.1, 1.5,
          function () { return ctx.game.elec.up[idx] ? '闸门已推上 (' + ctx.game.elec.count + '/4)' : '[E] 推上闸门 (' + ctx.game.elec.count + '/4)'; },
          function () { ctx.game.useElec(idx); });
      })(i);
    }
    ctx.control(cx,.84,cz+1.10,Math.PI,'REMOTE',()=>ctx.game.remoteDoors);
    it(ctx,cx,cz+1.1,1.35,1.65,
      () => '[E] 远程门控：'+(ctx.game.remoteDoors?'在线 → 离线':'离线 → 在线'),
      () => ctx.game.toggleRemoteDoors());
    ctx.addBox(m.dark,0.85,1.25,0.65,cx,0.63,cz+1.45,0,true,cell);
    sgn(ctx,'远程门控','REMOTE DOOR CONTROL',{border:'#e79b47'},cx,1.45,cz+1.07,Math.PI,1.28,0.33);
    sgn(ctx, '电子中心', 'ELECTRICAL CENTER — 4 个闸门', { border: '#c9a13b' }, cx, 3.3, cz - 4 + 0.28, 0, 3.2, 0.62);
  };

  R.gateaentrance = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    if(rebuilt(ctx)){
      const {box,round,stripe}=workshop(cell,cx,cz,ctx);
      for(const side of [-1,1]){
        box(m.dark,side*1.76,1.52,-.67,.52,3.04,.54,true);
        box(m.lightPanel,side*1.76,1.73,-.38,.067,1.86,.046);
        box(m.trim,side*1.87,1.52,-1.81,.12,3.04,1.71);
        round(m.metal,side*1.69,1.02,-1.86,.047,1.53,'z');
        box(m.trim,side*1.59,1.43,-2.925,.58,2.86,.043);
        for(let j=0;j<5;j++)box(m.metal,side*1.59,.59+j*.39,-2.891,.53,.28,.049);
      }
      box(m.metal,0,2.97,-.67,3.47,.23,.54);
      box(m.trim,0,2.91,-.38,1.26,.39,.06);
      box(m.screen,0,2.91,-.34,.63,.064,.025);
      stripe(m.hazard,0,-.22,3.28,.095);
      for(let i=0;i<5;i++)stripe(m.metal,0,-.43-i*.078,2.97,.036);
    }
    ctx.addBox(m.metal, 4.4, H, 0.5, cx, H / 2, cz - 3.2, 0, true, cell);
    sgn(ctx, 'A 大门', 'GATE A — 电梯', { border: '#7fbf6a' }, cx, 3.3, cz - 2.9, 0, 2.6, 0.62);
    ctx.addBox(m.metal, 0.5, H, 2.6, cx - 2.2, H / 2, cz - 1.9, 0, true, cell);
    ctx.addBox(m.metal, 0.5, H, 2.6, cx + 2.2, H / 2, cz - 1.9, 0, true, cell);
    ctx.addBox(m.dark, 1.4, 1.2, 0.6, cx + 3.0, 0.6, cz + 2.6, 0, true, cell);
    ctx.addPickup('dmtf', cx + 3.0, 1.35, cz + 2.6);
    ctx.addPickup('firstaid', cx - 3.0, 0.5, cz + 2.8);
    lit(ctx, 0xcfe8d0, 0.7, 11, cx, H - 0.6, cz - 1);
    ctx.control(cx,1.4,cz-2.93,0,'GATE A',()=>ctx.game.gateUnlocked);
    it(ctx, cx, cz - 2.0, 1.4, 2.2,
      function () { return S.progress.exitReason(ctx.game) || '[E] 启动电梯 — A 大门地表'; },
      function () { ctx.game.gateA(); });
  };

  R.offices = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    for (let i = 0; i < 3; i++) {
      const ox = -2.6 + i * 2.6;
      ctx.addBox(m.ezWall, 0.3, H, 3.0, cx + ox - 1.2, H / 2, cz - 1.6, 0, true, cell);
      ctx.addBox(m.wood, 1.4, 0.1, 0.8, cx + ox, 0.8, cz - 2.4, 0, true, cell);
      ctx.addBox(m.white, 0.6, 0.7, 0.5, cx + ox + (i===2?.55:-.52), 0.35, cz - 1.38, 0, true, cell);
      const nm = ['哈普 HARP', '梅纳德 MAYNARD', '吉尔斯 GEARS'][i];
      ctx.addSign(S.makeSignTex(nm, '办公室', { border: '#7fbf6a' }), cx + ox - 0.6, 2.4, cz - 3.02, 0, 1.2, 0.4);
    }
    ctx.addBox(m.server, 1.2, 2.0, 0.8, cx + 3.2, 1.0, cz + 3.0, 0, true, cell);
    ctx.addPickup('keycard4', cx - 2.6, 0.95, cz - 2.4);
    ctx.addPickup('dobj', cx, 0.95, cz - 2.4);
    ctx.addPickup('dsc', cx + 2.6, 0.95, cz - 2.4);
    ctx.addPickup('nvg', cx + 3.2, 2.2, cz + 3.0);
    lit(ctx, 0xfff0d0, 0.75, 12, cx, H - 0.6, cz);
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'offices', cx: cx, cz: cz, done: false });
    sgn(ctx, '行政区办公室', 'ADMINISTRATIVE OFFICES', { border: '#7fbf6a' }, cx, 3.3, cz - 4 + 0.28, 0, 3.2, 0.6);
  };

  R.sroom = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.wood, 2.4, 0.1, 1.2, cx + 1.0, 0.85, cz - 1.6, 0.3, true, cell);
    ctx.addBox(m.dark, 0.7, 1.2, 0.7, cx - 1.6, 0.6, cz - 2.2, 0.4, true, cell);
    ctx.addBox(m.server, 1.0, 1.6, 0.7, cx + 3.2, 0.8, cz + 2.8, 0, true, cell);
    ctx.addPickup('keycard5', cx + 2.25, .61, cz + 2.65);
    ctx.addPickup('joint', cx + 1.0, 1.0, cz - 1.6);
    ctx.addPickup('joint', cx - 1.6, 1.3, cz - 2.2);
    ctx.addPickup('drand1', cx + 3.2, 1.8, cz + 2.8);
    ctx.addPickup('cigarette', cx - 2.8, 0.5, cz + 2.8);
    lit(ctx, 0xd8ffd0, 0.5, 9, cx, H - 0.8, cz);
    sgn(ctx, '办公区 420-J', 'STAFF OFFICE', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.6);
  };

  R.toilets = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    for (let i = 0; i < 3; i++) {
      const ox = -2.6 + i * 2.6;
      ctx.addBox(m.white, 0.25, 2.4, 2.4, cx + ox - 1.1, 1.2, cz - 2.6, 0, true, cell);
      ctx.addBox(m.white, 0.8, 0.6, 1.0, cx + ox - 0.2, 0.3, cz - 2.8, 0, true, cell);
      ctx.addBox(m.white, 0.8, 1.0, 0.25, cx + ox - 0.2, 1.6, cz - 3.3, 0, false, cell);
    }
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.14, 12), m.white);
      b.position.set(cx - 2.6 + i * 2.6, 0.85, cz + 2.4);
      ctx.scene.add(b);
    }
    ctx.addPickup('card', cx - 2.6, 0.9, cz + 2.4);
    ctx.addPickup('dbn', cx + 1.4, 0.5, cz - 1.0);
    ctx.addDecal(ctx.T.blood, cx + 2.6, cz + 0.6, 1.8);
    ctx.corpse(cx + 2.8, cz - 0.4, m.navy, 2.0);
    lit(ctx, 0xe8f0e8, 0.5, 9, cx, H - 0.8, cz);
    ctx.W.spawn.hazard789 = { x: cx - 2.6, z: cz + 2.4 };
    ctx.W.events = ctx.W.events || [];
    ctx.W.events.push({ type: 'buttghost', cx: cx - 2.6, cz: cz + 2.4, done: false });
    sgn(ctx, '洗手间', 'RESTROOM — SCP-789-J', { border: '#7f8a95' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.55);
  };

  R.offices2 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    ctx.addBox(m.wood, 2.8, 0.1, 1.4, cx, 0.85, cz - 1.4, 0, true, cell);
    ctx.addBox(m.metal, 0.15, 0.85, 1.3, cx - 1.2, 0.42, cz - 1.4, 0, false, cell);
    ctx.addBox(m.metal, 0.15, 0.85, 1.3, cx + 1.2, 0.42, cz - 1.4, 0, false, cell);
    ctx.addBox(m.dark, 0.6, 1.1, 0.6, cx + 2.4, 0.55, cz + 1.6, 0.6, true, cell);
    ctx.addBox(m.metal, 0.15, 1.0, 0.15, cx - 2.6, 1.0, cz + 2.8, 0, false, cell);
    ctx.addBox(m.metal, 0.15, 1.0, 0.15, cx - 1.6, 1.0, cz + 2.8, 0, false, cell);
    ctx.addBox(m.white, 1.0, 1.1, 1.0, cx - 2.1, 0.55, cz + 2.8, 0.4, true, cell);
    ctx.addPickup('ddan', cx, 1.1, cz - 1.4);
    ctx.addPickup('eyedrops', cx + 2.4, 1.2, cz + 1.6);
    ctx.addPickup('scrap', cx - 2.1, 1.3, cz + 2.8);
    lit(ctx, 0xfff0d8, 0.6, 10, cx, H - 0.7, cz);
    ctx.W.spawn.duck = { x: cx - 2.1, z: cz + 2.8 };
    sgn(ctx, '办公室 2 层', 'OFFICES — 2F', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.4, 0.55);
  };

  R.servers3 = function (cell, cx, cz, ctx) {
    const m = ctx.mats;
    for (let i = 0; i < 6; i++) {
      const ox = -2.8 + (i % 3) * 2.8, oz = -2.6 + Math.floor(i / 3) * 5.2;
      if (!ox) continue;
      ctx.addBox(m.server, 1.0, 2.6, 1.0, cx + ox, 1.3, cz + oz, 0, true, cell);
    }
    ctx.addBox(m.metal, 0.4, 0.4, 7.0, cx, 2.9, cz, 0, false, cell);
    ctx.addBox(m.metal, 0.4, 0.4, 7.0, cx + 0.6, 3.2, cz, 0, false, cell);
    ctx.addPickup('electronics', cx - 2.8, 0.5, cz + 2.6);
    ctx.addPickup('hand', cx + 2.8, 0.5, cz - 2.6);
    ctx.addPickup('d106_2', cx, 0.5, cz + 3.2);
    lit(ctx, 0x88ffaa, 0.4, 9, cx, H - 0.8, cz);
    ctx.W.spawn.hazard173servers = { x: cx - 2.0, z: cz + 2.0 };
    sgn(ctx, '服务器机房 B', 'SERVER ROOM B', { border: '#7fbf6a' }, cx, 3.2, cz - 4 + 0.28, 0, 2.6, 0.55);
  };
})(window.SCP);
