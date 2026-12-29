/* scps.js — 追加收容物：SCP-049 / 049-2 / 939 / 966 / 372 / 1048 / 513-1 / 035 / 066
   以及房间级别的事件（SCP-012、205、895、970、1123、789-J）。 */
window.SCP = window.SCP || {};
(function (S) {
  const A = S.audio;
  const $ = function (id) { return document.getElementById(id); };

  /* -------------------------------------------------- 追加音效（合成） */
  A.spell049 = function () {
    A.tone({ wave: 'sine', f0: 180, f1: 120, vol: 0.12, dur: 0.5 });
    A.tone({ wave: 'triangle', f0: 90, vol: 0.1, dur: 0.7, delay: 0.1 });
  };
  A.roar939 = (x,z) => A.sample('breach',.5,x,z);
  A.whisper939 = (x,z) => A.sample('whistle',.22,x,z);
  A.scream1048 = function () {
    for (let i = 0; i < 4; i++)
      A.tone({ wave: 'square', f0: 2400 + i * 400, f1: 3200, vol: 0.12, dur: 1.2, delay: i * 0.05 });
  };
  A.quack = function () {
    A.tone({ wave: 'sawtooth', f0: 700, f1: 260, vol: 0.1, dur: 0.18 });
    A.tone({ wave: 'square', f0: 420, f1: 200, vol: 0.06, dur: 0.12, delay: 0.14 });
  };
  A.bell = function () {
    A.tone({ wave: 'sine', f0: 520, vol: 0.18, dur: 1.6 });
    A.tone({ wave: 'sine', f0: 780, vol: 0.1, dur: 1.2, delay: 0.02 });
    A.tone({ wave: 'sine', f0: 1240, vol: 0.06, dur: 0.9, delay: 0.04 });
  };
  A.zombie = function () {
    A.burst({ f0: 260, f1: 140, q: 2, vol: 0.16, dur: 0.6, type: 'lowpass' });
  };
  A.sting372 = function () {
    A.tone({ wave: 'square', f0: 1200, f1: 2000, vol: 0.07, dur: 0.07 });
    A.burst({ f0: 2600, f1: 900, q: 3, vol: 0.05, dur: 0.2, type: 'bandpass' });
  };
  A.achievement = function () {
    A.tone({ wave: 'triangle', f0: 660, vol: 0.1, dur: 0.14 });
    A.tone({ wave: 'triangle', f0: 990, vol: 0.1, dur: 0.18, delay: 0.12 });
  };

  /* -------------------------------------------------- 模型 */
  function build049(T) { return S.models.build049(T); }
  function build939(T) { return S.models.build939(T); }
  function build966(T) { return S.models.build966(T); }
  function build513_1() { return S.models.build513_1(); }
  function buildBear(T, ears) { return S.models.buildBear(T, ears); }
  function buildDuck() { return S.models.buildDuck(); }

  /* -------------------------------------------------- 主逻辑 */
  S.attachScps = function (game) {
    const W = game.world, L = game.layout, T = game.TEX, G = game;
    const N = game.npcs;
    const rng = game.rng;
    const EXTRA = { list: [], near: {} };
    N.extra = EXTRA;

    function cellOf(x, z) { return L.get(S.colOf(x), S.rowOf(z)); }
    function dist2(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
    function face(m, x, z, tx, tz) { m.position.set(x, 0, z); m.rotation.y = Math.atan2(tx - x, tz - z); }
    function seenByPlayer(x, z, y) {
      if (G.blinking || G.dead || G.area !== 'facility') return false;
      const dx = x - G.player.x, dz = z - G.player.z;
      const d = Math.hypot(dx, dz);
      if (d > 26) return false;
      if (!G.canSeePoint(x,z,y||1.0)) return false;
      G.camera.updateMatrixWorld();
      const v = new THREE.Vector3(x, y || 1.0, z).project(G.camera);
      return v.z >= -1 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    }
    function spot(x, z, min, max) {
      for (let i = 0; i < 60; i++) {
        const a = rng.range(0, 6.28), r = rng.range(min, max);
        const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
        if (W.isWalkable(tx, tz, 0.5)) return { x: tx, z: tz };
      }
      return null;
    }
    function stepToward(e, tx, tz, spd, dt, radius) {
      const dx = tx - e.x, dz = tz - e.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.001) return 0;
      const move = Math.min(spd * dt, d);
      let nx = e.x + dx / d * move, nz = e.z + dz / d * move;
      const res = S.resolveCircle(nx, nz, radius || 0.34, W.collidersNear(nx, nz, 'facility'));
      nx = res.x; nz = res.z;
      const moved = Math.hypot(nx - e.x, nz - e.z);
      e.x = nx; e.z = nz;
      return moved;
    }
    function walkAnim(e, t, amp) {
      const u = e.mesh.userData;
      if (!u || !u.legL || !u.legR || !u.armL || !u.armR) return;
      const sw = Math.sin(t * 6) * amp;
      u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
      u.armL.rotation.x = sw * 0.6; u.armR.rotation.x = -sw * 0.6;
    }

    /* ---------------------------------------------------- SCP-049 */
    if (W.spawn.p049) {
      const m = build049(T);
      const e = {
        mesh: m, x: W.spawn.p049.x, z: W.spawn.p049.z, speed: 1.45,
        state: L.version===6?'latent':'idle', t: 0, repath: 0, path: null, spoken: 0, touched: 0
      };
      face(m, e.x, e.z, e.x, e.z + 1);
      game.scene.add(m);
      EXTRA.list.push(e);
      e.update = function (dt) {
        const d = dist2(e.x, e.z, G.player.x, G.player.z);
        if (game.state !== 'play' || game.area !== 'facility' || G.notarget) { m.visible = false; return; }
        m.visible = true;
        e.t += dt;
        e.spoken -= dt;
        if(e.state==='latent'){
          m.visible=false;const r=W.rooms.room049,exit=r.toWorld(0,3.55);
          if(!G.generator049||!G.feed049||cellOf(G.player.x,G.player.z)!==r.cell||Math.hypot(exit.x-G.player.x,exit.z-G.player.z)>2.8)return;
          e.state='idle';m.visible=true;G.subtitle('井道门响了一声。有人进入了病区。');
        }
        if (e.state === 'idle' && d < 14 && G.canSeePoint(e.x,e.z)) {
          e.state = 'follow';
          if (e.spoken <= 0) { A.spell049(); e.spoken = 20; G.subtitle('SCP-049：“我能感觉到瘟疫在你体内流动。”'); }
          G.msg('SCP-049 注意到了你', '#c9a13b');
          game.achv('a049');
        }
        if (e.state === 'follow') {
          const sees=d<15&&G.canSeePoint(e.x,e.z);
          if(sees){e.lastHeardX=G.player.x;e.lastHeardZ=G.player.z;e.lastHeardTTL=9;}
          else e.lastHeardTTL=Math.max(0,(e.lastHeardTTL||0)-dt);
          const pass=door=>S.nav.passOpen(door)||(!door.locked&&!door.checkpoint&&door.level===0);
          const waypoint=e.lastHeardTTL>0?S.nav.roomWaypoint(G,e,e.lastHeardX,e.lastHeardZ,dt,pass):null;
          if(waypoint){
            const c=cellOf(e.x,e.z),button=c&&Object.values(c.doors).find(d=>d&&!d.open&&pass(d)&&Math.hypot(d.x-e.x,d.z-e.z)<1.35);
            if(button)G.setDoor(button,true);
            const moved=stepToward(e,waypoint.x,waypoint.z,e.speed*(G.keter?1.15:1),dt,.34);
            walkAnim(e,e.t,moved>.001?.32:0);face(m,e.x,e.z,waypoint.x,waypoint.z);
          }else {walkAnim(e,e.t,0);if(!e.lastHeardTTL)e.state='idle';}
          if(d<.72&&sees&&!G.god){
            if(G.worn.scp714||G.worn.hazmat){
              e.touched+=dt;if(e.touched>2.85){
                const gear=G.worn.hazmat?'hazmat':'scp714';G.worn[gear]=false;e.touched=0;
                if(gear==='hazmat'){const slot=G.inv.slots.indexOf(gear);if(slot>=0)G.inv.remove(slot);}
                G.refreshEquipment();G.msg('SCP-049 移开了你的防护，立即后退！','#c33');
              }
            }else {A.spell049();G.die('d049');}
          }else e.touched=Math.max(0,e.touched-dt*2);
        } else {
          walkAnim(e, e.t, 0);
        }
      };
    }

    /* ---------------------------------------------------- SCP-939 */
    EXTRA.p939 = [];
    if (W.storage939) {
      EXTRA.p939 = S.spawnStorage939(G, T);
    } else if (W.spawn.p939) {
      for (const sp of W.spawn.p939) {
        const m = build939(T);
        const e = {
          mesh: m, x: sp.x, z: sp.z, home: { x: sp.x, z: sp.z }, speed: 3.6,
          state: 'patrol', t: 0, target: null, repath: 0, path: null, warn: 0, cool: 0
        };
        m.position.set(e.x, 0, e.z);
        game.scene.add(m);
        EXTRA.p939.push(e);
        e.update = function (dt) {
          if (game.state !== 'play' || game.area !== 'facility' || G.notarget || !G.breach) { m.visible = false; return; }
          m.visible = true;
          e.t += dt; e.cool -= dt; e.warn -= dt;
          const d = dist2(e.x, e.z, G.player.x, G.player.z);
          // Original room3storage is reached by lift: a voice cannot target surface halls.
          const storage=W.rooms.storage939?.cell,playerCell=cellOf(G.player.x,G.player.z);
          const heard=storage===playerCell?S.nav.soundRange(G.playerMotion):0;
          const lure=W.nearby('pickups',e.x,e.z,'facility',2).find(p=>p.id==='meat'&&!p.taken&&p.area==='facility'&&dist2(e.x,e.z,p.x,p.z)<12&&S.losClear(L,e.x,e.z,p.x,p.z,.7));
          const audible=heard>0&&d<heard&&(e.hearCheck=(e.hearCheck||0)-dt, e.hearCheck<=0?(e.hearCheck=.22,e.audibleRoute=(S.findPath(L,cellOf(e.x,e.z),cellOf(G.player.x,G.player.z),S.nav.passOpen)?.length||99)<=4):e.audibleRoute);
          if(lure){
            e.target={x:lure.x,z:lure.z}; e.lastHeardTTL=4; e.state='investigate';
            if(dist2(e.x,e.z,lure.x,lure.z)<1.1){lure.taken=true;lure.sprite.visible=false;e.target=null;e.lastHeardTTL=0;}
          }else if(audible){
            if(e.state!=='chase'){
              A.roar939(e.x,e.z);
              if(e.warn<=0){e.warn=18;G.subtitle('（黑暗中有什么在模仿你的节奏）');}
            }
            e.state='chase';e.target={x:G.player.x,z:G.player.z};e.lastHeardTTL=4.8;
          }else if(e.target){
            e.lastHeardTTL-=dt;
            if(e.lastHeardTTL<=0 || dist2(e.x,e.z,e.target.x,e.target.z)<0.8){e.target=null;e.state='patrol';}
            else e.state='investigate';
          }
          const target=e.target||e.home;
          const moving=dist2(e.x,e.z,target.x,target.z)>.7;
          const waypoint=moving?S.nav.roomWaypoint(G,e,target.x,target.z,dt,S.nav.passOpen):null;
          const moved=waypoint?stepToward(e,waypoint.x,waypoint.z,e.state==='chase'?e.speed*(G.keter?1.12:1):e.state==='investigate'?2.5:1.3,dt,.39):0;
          S.characters.gait(m,e.t,moved>0.002?.42:0,e.state==='chase');
          face(m,e.x,e.z,target.x,target.z);
          if(playerCell===storage&&d<1.18&&G.canSeePoint(e.x,e.z)&&!G.god&&!G.notarget){A.roar939(e.x,e.z);G.die('d939');}
        };
      }
    }

    /* ---------------------------------------------------- SCP-966 */
    EXTRA.p966 = [];
    if (W.spawn.p966) {
      for (const sp of W.spawn.p966) {
        const m = build966(T);
        const e = {
          mesh: m, x: sp.x, z: sp.z, home: { x: sp.x, z: sp.z },
          speed: 0.95, t: rng.range(0, 6), active: false, atk: 0
        };
        m.position.set(e.x, 0, e.z);
        game.scene.add(m);
        EXTRA.p966.push(e);
        e.update = function (dt) {
          if (game.state !== 'play' || game.area !== 'facility' || G.notarget || !G.breach) { m.visible = false; return; }
          const d = dist2(e.x, e.z, G.player.x, G.player.z);
          m.visible = !!G.worn.nvg;
          if (d > 30) { m.visible = false; return; }
          e.active = d < 18;
          if (!e.active) return;
          e.t += dt;
          // 966 is exposed by goggles, not stopped by looking at it. Exhaustion primes the pack.
          e.fatigue=Math.max(0,(e.fatigue||0)+dt*(G.stamina<.1?1:-.2));
          if(e.fatigue>5)for(const member of EXTRA.p966)member.hunt=true;
          const w=S.nav.roomWaypoint(G,e,G.player.x,G.player.z,dt,S.nav.passOpen);
          if(w)stepToward(e,w.x,w.z,e.speed*(e.hunt?1.8:.85),dt,.32);
          face(m, e.x, e.z, G.player.x, G.player.z);
          e.atk -= dt;
          if(m.visible&&d<8&&seenByPlayer(e.x,e.z,1.15))G.achv('a966');
          if (e.hunt && d < 1.0 && G.canSeePoint(e.x,e.z) && !G.god && e.atk <= 0) {
            e.atk = 1.2;
            G.damage(G.worn.scp148 ? 3 : 9, 'd966');
            A.whisper939();
            if (!G.dead) G.subtitle('（有什么东西贴上了你的后颈）');
          }
        };
      }
    }

    /* ---------------------------------------------------- SCP-372 */
    if (W.spawn.p372) {
      const sp = W.spawn.p372;
      const e = { x: sp.x, z: sp.z, cool: rng.range(20, 45), show: 0 };
      const m = S.characters.create('372');
      m.visible = false;
      game.scene.add(m);
      EXTRA.p372 = e;
      e.update = function (dt) {
        if (game.state !== 'play' || game.area !== 'facility') { m.visible = false; return; }
        if(!e.active){
          if(!S.roomSafety.inRoom(G,W.rooms.roompj)||dist2(G.player.x,G.player.z,sp.x,sp.z)>=2.5)return;
          e.active=true;e.cool=1.35;A.sting372();G.subtitle('头顶的风管里传来一阵窸窣声。');
        }
        e.cool -= dt;
        if (e.show > 0) {
          e.show -= dt;
          if (e.show <= 0) m.visible = false;
        } else if (e.cool <= 0) {
          e.cool = rng.range(35, 80);
          const side = rng.pick([-1, 1]);
          const ang = G.player.yaw + side * rng.range(1.5, 2.2);
          const px = G.player.x - Math.sin(ang) * rng.range(5, 9);
          const pz = G.player.z - Math.cos(ang) * rng.range(5, 9);
          if (W.isWalkable(px, pz, 0.4)&&G.canSeePoint(px,pz,.8)) {
            e.x = px; e.z = pz;
            e.show = rng.range(0.6, 1.3);
            m.visible = true;
            face(m, e.x, e.z, G.player.x, G.player.z);
            A.sting372();
            game.achv('a372');
          }
        }
      };
    }

    /* ---------------------------------------------------- SCP-035 被占有者 */
    if (W.spawn.possessed) {
      const m = S.characters.create('possessed');
      const e = { mesh: m, x: W.spawn.possessed.x, z: W.spawn.possessed.z, t: 0, hit: 0, laugh: 0 };
      m.position.set(e.x, 0, e.z);
      game.scene.add(m);
      EXTRA.list.push(e);
      e.update = function (dt) {
        if (game.state !== 'play' || game.area !== 'facility' || G.notarget || !G.breach) { m.visible = false; return; }
        m.visible = true;
        e.t += dt;
        const d = dist2(e.x, e.z, G.player.x, G.player.z);
        if(G.released035){
          const home=W.rooms.room035;
          const exit=home.toWorld(0,2.7);
          const moved=stepToward(e,exit.x,exit.z,1.4,dt,.34);walkAnim(e,e.t,moved>.003?.25:0);
          if(Math.hypot(e.x-exit.x,e.z-exit.z)<.6){m.visible=false;return;}
        }else if(d<9&&S.roomSafety.inRoom(G,W.rooms.room035)&&G.canSeePoint(e.x,e.z)){
          e.laugh-=dt;if(e.laugh<=0){e.laugh=18;G.subtitle('隔离间内的宿主：“把门打开，我可以告诉你该去哪里。”');}
          face(m,e.x,e.z,G.player.x,G.player.z);G.achv('a035');
        }
        e.hit -= dt;
      };
    }

    /* 1.3.11 UpdateEvents.bb: checkpoint bear and straight-hall 1048-A. */
    const tr=(zh,en)=>S.i18n.t(zh,en);
    const bear={mesh:buildBear(T,false),state:'waiting',on:false,t:0};
    const checkCells=[...L.cells.values()].filter(c=>c.special?.type==='checkpoint');
    sceneAdd(bear);
    EXTRA.bear=bear;
    function sceneAdd(e){e.mesh.visible=false;game.scene.add(e.mesh);}
    function activeFacility(){return G.state==='play'&&G.area==='facility'&&G.breach&&!G.dead;}
    function angleTo(px,pz,tx,tz){return Math.atan2(px-tx,pz-tz);}
    function angleDelta(to,from){return Math.atan2(Math.sin(to-from),Math.cos(to-from));}
    bear.update=function(dt){
      if(!activeFacility()||bear.state==='gone'){bear.on=false;bear.mesh.visible=false;return;}
      const here=cellOf(G.player.x,G.player.z);
      if(bear.state==='waiting'){
        // R6 saves can contain the old randomly positioned bear. Discard that placement.
        bear.on=false;bear.mesh.visible=false;
        if(!checkCells.includes(here))return;
        // One encounter in this adaptation so the new layout always offers it.
        // Use the side of the checkpoint interior, not a doorway/adjacent room.
        const cx=S.worldX(here.c),cz=S.worldZ(here.r);
        const positions=[[1.45,0],[-1.45,0],[0,1.45],[0,-1.45]];
        const p=positions.find(([x,z])=>W.isWalkable(cx+x,cz+z,.32));
        if(!p)return;
        [bear.x,bear.z]=[cx+p[0],cz+p[1]];
        bear.state='greeting';bear.t=0;
      }
      const belongs=here===cellOf(bear.x,bear.z);
      // Backing through the door while still watching is not a look-away.
      // Keep the wave running across the boundary until actual sight loss.
      const watchingExit=!belongs&&bear.state==='wave'&&(G.blinking||seenByPlayer(bear.x,bear.z,.48));
      bear.on=belongs||watchingExit;bear.mesh.visible=bear.on;
      if(!belongs&&bear.state!=='wave')return;
      bear.mesh.position.set(bear.x,0,bear.z);
      bear.mesh.rotation.y=Math.atan2(G.player.x-bear.x,G.player.z-bear.z);
      const yaw=Math.abs(angleDelta(angleTo(G.player.x,G.player.z,bear.x,bear.z),G.player.yaw));
      if(bear.state==='greeting'){
        if(yaw<40*Math.PI/180&&seenByPlayer(bear.x,bear.z,.48))bear.state='wave';
      }
      if(bear.state==='wave'){
        bear.t+=dt;
        const arm=bear.mesh.userData.waveArm;
        if(arm)arm.rotation.z=(1.05+.43*Math.sin(bear.t*13))*Math.max(0,Math.min(1,bear.t*9,(.75-bear.t)*7));
        if(bear.t>.7&&!G.blinking&&!watchingExit&&
            (!belongs||yaw>Math.PI/2||!seenByPlayer(bear.x,bear.z,.48))){
          bear.state='gone';bear.on=false;bear.mesh.visible=false;G.achv('a1048');
        }
      }
    };

    const bearA={mesh:buildBear(T,true),placed:false,state:'idle',t:0,cool:0};
    // Decoration can consume every plain straight tile. Only use the
    // unobstructed centre of a lift corridor as fallback, never an airlock.
    const straight=[...L.cells.values()].filter(c=>c.zone==='LCZ'&&!c.special&&!c.sideType&&
      Object.values(c.open).filter(Boolean).length===2&&((c.open.n&&c.open.s)||(c.open.e&&c.open.w))&&
      W.isWalkable(S.worldX(c.c),S.worldZ(c.r),.4));
    // New layouts mark guaranteed detours. Never force an encounter
    // on a mandatory route. Older seeds retain their original locations.
    const hallRooms=straight.filter(c=>L.revision>=9?c.bypass:!c.hallType);
    if(!(L.revision>=9)&&hallRooms.length<2)hallRooms.push(...straight.filter(c=>c.hallType==='room2elevator'&&!c.hallNarrative));
    if(!(L.revision>=9)&&!hallRooms.length)hallRooms.push(...straight.filter(c=>c.hallType==='room2elevator'));
    function connectedHall(here,c){
      if(!here)return false;
      return Object.keys(S.DIRS).some(side=>{
        const dir=S.DIRS[side];
        return here.open[side]&&c.open[dir.opp]&&here.c+dir.dc===c.c&&here.r+dir.dr===c.r;
      });
    }
    // In an 8 m tile a sprint crosses the whole hall in 1.21 s. The
    // procedural rig has no idle clip to finish before it can cry out.
    const windup=.24, shriek=247/70;
    function startGrowth(){
      if(G.god){bearA.state='gone';bearA.mesh.visible=false;return;}
      bearA.state='growth';bearA.t=0;
      G.msg(tr('有什么东西在你皮肤上生长。','Something is growing on your skin.'),'#c33');
    }
    sceneAdd(bearA);EXTRA.bearA=bearA;
    bearA.update=function(dt){
      // 'exposed' persists in the saved NPC state. Crossing the sound
      // source commits the attack even if the next step leaves the hall.
      if(bearA.state==='growth'||bearA.state==='exposed'){
        bearA.mesh.visible=activeFacility();
        if(G.state!=='play'||G.dead||G.notarget)return;
        bearA.t+=dt;
        if(bearA.state==='exposed'){
          if(bearA.t>=shriek)startGrowth();
          return;
        }
        if(bearA.t-dt<250/70&&bearA.t>=250/70)G.msg(tr('耳朵在你的皮肤上生长。','Ears are growing all over your body.'),'#c33');
        if(bearA.t-dt<600/70&&bearA.t>=600/70)G.msg(tr('你快喘不过气了。','It is becoming difficult to breathe.'),'#c33');
        if(bearA.t>=15&&!G.god){bearA.state='gone';bearA.mesh.visible=false;G.die('d1048');}
        return;
      }
      const here=cellOf(G.player.x,G.player.z);
      // Once safely out of the corridor the alarm must not resume silently
      // when the player returns, even if the exit used a lift or the mask.
      if((bearA.state==='windup'||bearA.state==='shriek')&&
          (G.area!=='facility'||here!==cellOf(bearA.x,bearA.z)))bearA.state='gone';
      if(!activeFacility()||G.notarget||bearA.state==='gone'){bearA.mesh.visible=false;return;}
      if(!bearA.placed){
        bearA.cool=Math.max(0,bearA.cool-dt);
        if(!G.blinking||bearA.cool>0)return;
        const previous=cellOf(bearA.x,bearA.z);
        const candidates=hallRooms.filter(c=>(hallRooms.length===1||c!==previous)&&connectedHall(here,c));
        if(!candidates.length)return;
        // Persist the placement sequence in the existing per-NPC relocation
        // counter. Reloading a save must not start the sequence over.
        const sequence=bearA.reloc||0;
        const hall=S.makeRng(L.seed+':1048-a:'+sequence).pick(candidates);
        bearA.reloc=sequence+1;
        bearA.x=S.worldX(hall.c);bearA.z=S.worldZ(hall.r);bearA.placed=true;bearA.t=0;bearA.cool=0;
      }
      const same=cellOf(bearA.x,bearA.z)===here;
      bearA.mesh.position.set(bearA.x,0,bearA.z);
      bearA.mesh.visible=true;
      bearA.mesh.rotation.y=Math.atan2(G.player.x-bearA.x,G.player.z-bearA.z);
      bearA.t+=dt;
      if(bearA.state==='idle'){
        bearA.cool=same?0:bearA.cool+dt;
        if(bearA.cool>=25){
          bearA.placed=false;bearA.mesh.visible=false;bearA.cool=5;return;
        }
        if(same&&G.canSeePoint(bearA.x,bearA.z,.48)){
          bearA.state='windup';bearA.t=0;
          G.msg(tr('小熊抬起了头。快退回门外！','The bear raises its head. Back out now!'),'#c9a13b');
        }
      }else if(bearA.state==='windup'&&bearA.t>=windup){
        bearA.state='shriek';bearA.t=0;
        A.scream1048();G.subtitle(tr('尖啸回荡在这段走廊里。','A shriek echoes down the hallway.'));
      }
      if(bearA.state==='shriek'){
        // The danger strip spans the corridor. Sidestepping along a wall
        // still crosses it, whereas retreating out of the entry door is safe.
        const axis=here?.open?.n?'z':'x';
        if(bearA.t>=shriek)startGrowth();
        else if(Math.abs(G.player[axis]-bearA[axis])<=.8&&G.canSeePoint(bearA.x,bearA.z,.48)){
          bearA.state='exposed';
          G.msg(tr('耳道深处传来撕裂般的疼痛。','A tearing pain shoots through your ears.'),'#c33');
        }
      }
    };

    /* ---------------------------------------------------- SCP-513-1 */
    EXTRA.stalker = null;
    game.spawnStalker = function () {
      if (EXTRA.stalker) return;
      const m = build513_1();
      m.visible = false;
      game.scene.add(m);
      const e = { mesh: m, t: 0, life: 100, seenT: 0, x: G.player.x, z: G.player.z - 6 };
      // The dedicated stalker slot owns both its update and its save state.
      EXTRA.stalker = e;
      e.update = function (dt) {
        if (game.state !== 'play' || game.area !== 'facility') { m.visible = false; return; }
        // NPCs.bb 513-1: repeated short sightings. It does not inflict contact damage.
        e.t+=dt;e.cool=(e.cool??6)-dt;
        if(!e.on){
          m.visible=false;if(e.cool>0)return;
          const p=spot(G.player.x,G.player.z,6,13);if(!p){e.cool=2;return;}
          e.x=p.x;e.z=p.z;e.on=true;e.life=12;e.seenT=0;
        }
        e.life-=dt;const observed=seenByPlayer(e.x,e.z,1.9);
        e.seenT=observed?e.seenT+dt:e.seenT;
        if(e.life<=0||e.seenT>.45||G.blinking&&e.seenT>0){
          if(e.seenT>0)A.sting372();e.on=false;m.visible=false;e.cool=rng.range(16,34);return;
        }
        m.visible=true;
        face(m, e.x, e.z, G.player.x, G.player.z);
      };
    };

    /* ---------------------------------------------------- SCP-049-2 感染体 */
    EXTRA.zombies = [];
    (function () {
      const spawns = (W.spawn.zombies || []).slice();
      if (W.rooms && W.rooms.medbay2) {
        spawns.push({ x: W.rooms.medbay2.cx + 2.2, z: W.rooms.medbay2.cz + 2.0 });
      }
      if (W.rooms && W.rooms.medbay) {
        spawns.push({ x: W.rooms.medbay.cx - 2.2, z: W.rooms.medbay.cz + 2.0 });
      }
      for (const sp of spawns) {
        const m = S.characters.create(sp.kind==='bio008'?'bio008':'zombie');
        const e = {
          mesh: m, x: sp.x, z: sp.z, home: { x: sp.x, z: sp.z }, t: rng.range(0, 6),
          hit: 0, moan: rng.range(2, 8), wander: null
        };
        m.position.set(e.x, 0, e.z);
        game.scene.add(m);
        EXTRA.zombies.push(e);
        e.update = function (dt) {
          if (game.state !== 'play' || game.area !== 'facility' || G.notarget) { m.visible = false; return; }
          m.visible = true;
          e.t += dt; e.hit -= dt; e.moan -= dt;
          const d = dist2(e.x, e.z, G.player.x, G.player.z);
          if (d > 34) { m.visible = false; return; }
          if (e.moan <= 0) { e.moan = rng.range(5, 13); if (d < 20) A.zombie(); }
          if (d < 13 && G.canSeePoint(e.x,e.z)) {
            const moved = stepToward(e, G.player.x, G.player.z, 0.85 * (game.keter ? 1.2 : 1), dt, 0.32);
            walkAnim(e, e.t, moved > 0.001 ? 0.28 : 0);
            face(m, e.x, e.z, G.player.x, G.player.z);
            if (d < 1.3 && e.hit <= 0 && !G.god) {
              e.hit = 1.6;
              G.damage(11, 'd0492');
              A.zombie();
            }
          } else {
            if (dist2(e.x, e.z, e.home.x, e.home.z) > 1.5) {
              const moved = stepToward(e, e.home.x, e.home.z, 0.5, dt, 0.32);
              walkAnim(e, e.t, moved > 0.001 ? 0.2 : 0);
            } else walkAnim(e, e.t, 0);
            m.position.set(e.x, 0, e.z);
          }
        };
      }
    })();

    /* ---------------------------------------------------- 房间事件 */
    const EV = (W.events || []).slice();
    const flags = {};
    function inRoom(cx, cz, r) { return dist2(G.player.x, G.player.z, cx, cz) < r; }

    const event012=EV.find(ev=>ev.type==='compulsion012');
    function compulsion012(){
      if(!event012||!activeFacility()||G.notarget||G.worn.scp714||G.worn.scp148)return null;
      const p=G.player,ev=event012;
      if(cellOf(p.x,p.z)!==ev.cell||!G.canSeePoint(ev.x,ev.z,1.0))return null;
      const target=W.rooms.room012.toWorld(0,-1.15);
      const distance=dist2(p.x,p.z,target.x,target.z);
      const yaw=angleTo(p.x,p.z,ev.x,ev.z);
      return {target,distance,yaw};
    }
    EXTRA.roomMotion=function(dt){
      const p=G.player,pull=compulsion012();
      let x=0,z=0,shake=0;
      if(pull&&!G.noclip){
        const turn=angleDelta(pull.yaw,p.yaw);
        p.yaw+=turn*Math.min(1,dt*1.45);
        p.pitch+=(-.24-p.pitch)*Math.min(1,dt*.7);
        const step=Math.min(pull.distance,dt*(Math.abs(turn)<.72?2.25:.9));
        if(pull.distance>.01){
          x=(pull.target.x-p.x)/pull.distance*step;z=(pull.target.z-p.z)/pull.distance*step;
        }
      }
      const inCry=bearA.state==='exposed'||(bearA.state==='shriek'&&cellOf(bearA.x,bearA.z)===cellOf(p.x,p.z));
      if(activeFacility()&&!G.notarget&&!G.steadyView&&inCry){
        const t=bearA.t,intensity=Math.min(1,(t+.02)/.12,(shriek-t)/.2);
        shake=Math.max(0,intensity)*(.044*Math.sin(t*37+.5)+.015*Math.sin(t*59));
      }
      return {x,z,shake};
    };

    const event205=EV.find(ev=>ev.type==='lamps205');
    function clearLamps(ev){
      ev.timer=0;ev.count=0;
      for(const shadow of ev.shadows)shadow.visible=false;
    }
    // Scripted placements share the visibility constraints of the roaming
    // actor. Do not pull it out of view or pop it into an observed spot.
    function canStageStatue(point){
      if(!activeFacility()||G.notarget)return false;
      if(dist2(G.player.x,G.player.z,point.x,point.z)<1.25||!W.isWalkable(point.x,point.z,.32))return false;
      return G.blinking||(!G.canSee173()&&!G.canSeeStatueBody(point.x,point.z,true));
    }
    function stageStatue(point){
      const statue=N.p173;
      Object.assign(statue,{x:point.x,z:point.z,hasLastSeen:false,path:null});
      statue.mesh.position.set(point.x,0,point.z);
    }
    EXTRA.roomEvents = function (dt) {
      if(game.state!=='play')return;
      if(game.area!=='facility'){
        if(event012)event012.timer=0;
        if(event205&&event205.timer)clearLamps(event205);
        return;
      }
      for (const ev of EV) {
        if (ev.type === 'testroom173') {
          const room=W.rooms.testroom,wnd=W.testWindow;
          if(ev.done){if(wnd)wnd.glass.visible=ev.phase!==2;continue;}
          if(!S.roomSafety.inRoom(G,room)||!N.p173.active)continue;
          const statue=N.p173,behind=room.toWorld(2.92,0),outside=room.toWorld(1.23,0);
          if(!ev.phase){
            if(!canStageStatue(behind))continue;
            stageStatue(behind);
            ev.phase=1;ev.timer=0;continue;
          }
          // If it walked off while the player was away, the window no longer owns it.
          if(dist2(statue.x,statue.z,behind.x,behind.z)>=.65){ev.done=true;continue;}
          const d=dist2(G.player.x,G.player.z,outside.x,outside.z);
          ev.timer=d<1?Math.max(ev.timer||0,12):(ev.timer||0)+dt;
          if(d<=1.4||ev.timer<=12||!G.blinking||!canStageStatue(outside))continue;
          ev.done=true;ev.phase=2;wnd.glass.visible=false;
          A.doorBreak();G.subtitle('观察窗的玻璃碎了。');
          stageStatue(outside);
        } else if (ev.type === 'closet173') {
          if (ev.done) continue;
          if (inRoom(ev.cx, ev.cz, 3.6) && N.p173.active) {
            const room=W.rooms.closets;
            if(!S.roomSafety.inRoom(G,room)||G.canSee173())continue;
            const position=[[-2.85,0],[2.85,0],[-1.38,-2.8],[1.38,-2.8]]
              .map(([x,z])=>room.toWorld(x,z)).find(canStageStatue);
            if(!position)continue;
            ev.done=true;
            stageStatue(position);
            A.neckSnap();
            G.subtitle('（两声颈椎断裂的脆响，从储藏室里传来）');
          }
        } else if (ev.type === 'compulsion012') {
          const pull=compulsion012();
          if(!pull){ev.timer=0;continue;}
          if(!ev.done){
            ev.done=true;G.achv('a012');A.bell();
            G.subtitle(tr('乐谱……还差一段。向后退，离开收容室。','The score is unfinished. Back away to escape the pull.'));
          }
          if(pull.distance<=.92){
            const previous=ev.timer||0;ev.timer=previous+dt;
            if(ev.timer>=2&&Math.floor(previous)<Math.floor(ev.timer))G.damage(5,'d012');
          }else ev.timer=0;
        } else if (ev.type === 'lamps205') {
          const close=activeFacility()&&!G.notarget&&cellOf(G.player.x,G.player.z)===ev.cell&&inRoom(ev.x,ev.z,2)&&G.canSeePoint(ev.x,ev.z,1.4);
          if(!close){
            clearLamps(ev);
            continue;
          }
          if(!ev.done){ev.done=true;G.achv('a205');}
          const previous=ev.timer||0;ev.timer=previous+dt;
          if(ev.timer>=.35&&ev.count===0){
            ev.count=1;A.sting372();
            G.subtitle(tr('灯下多了一道影子。','A shadow has appeared beneath the lamps.'));
          }
          for(let i=0;i<ev.shadows.length;i++){
            ev.shadows[i].visible=ev.timer>=.35+i*.8;
            ev.shadows[i].rotation.z=Math.sin(G.time*1.3+i)*.16;
          }
          if(ev.timer>5.5&&Math.floor(previous)<Math.floor(ev.timer))G.damage(9,'d205');
        } else if (ev.type === 'skull1123') {
          // Activated only by the skull's use target, not by a proximity sphere.
        } else if (ev.type === 'pipes106') {
          const n=N.p106,r=W.rooms.pipes;
          if(ev.done||!r||G.contained106||n.disabled)continue;
          const entry=r.toWorld(2,-1),mid=r.toWorld(0,-1),exit=r.toWorld(-2,-1);
          if(!ev.phase){
            const playerCell=cellOf(G.player.x,G.player.z);
            if(playerCell!==r.cell||!['off','puddle'].includes(n.state)||G.notarget)continue;
            N.removePuddle106();
            ev.phase=1;ev.timer=0;
            Object.assign(n,{x:entry.x,z:entry.z,y:0,state:'pipes',t:0,unseen:0});
            A.crack106();
            G.subtitle('（管道背后响起了湿重的脚步声。）');
          }else if(n.state!=='pipes'){
            ev.done=true; // Recall or dimension entry displaced the scripted actor.
            continue;
          }
          ev.timer+=dt;
          const t=ev.timer*49; // UpdateEvents.bb advances room2pipes106 at 0.7 per 70 Hz.
          if(t<50){
            n.x=entry.x+(mid.x-entry.x)*t/50;n.z=entry.z+(mid.z-entry.z)*t/50;
            n.mesh.rotation.y=Math.atan2(mid.x-entry.x,mid.z-entry.z);
          }else if(t<200){
            n.x=mid.x;n.z=mid.z;
            const yaw=Math.atan2(exit.x-mid.x,exit.z-mid.z)+(t-50)/150*Math.PI*1.4;
            n.mesh.rotation.y=yaw;
            const dx=G.player.x-n.x,dz=G.player.z-n.z,d=Math.hypot(dx,dz);
            if(d<4&&!G.notarget&&(d<.3||(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/d>.18)&&G.canSeePoint(n.x,n.z,1.35)){
              Object.assign(n,{state:'chase',t:0,chaseLimit:42,unseen:0});
              G.achv('a106');A.crack106();
              G.subtitle('（它在管道中转过脸，发现了你。）');
              ev.done=true;
            }
          }else if(t<250){
            const f=(t-200)/50;
            n.x=mid.x+(exit.x-mid.x)*f;n.z=mid.z+(exit.z-mid.z)*f;
            n.mesh.rotation.y=Math.atan2(exit.x-mid.x,exit.z-mid.z);
          }else{
            ev.done=true;
            N.reset106();
            continue;
          }
          n.mesh.visible=true;n.mesh.position.set(n.x,n.y,n.z);
        } else if (ev.type === 'recursive') {
          S.roomSafety.updateLoop(G,ev);
        } else if (ev.type === 'buttghost') {
          const d = dist2(G.player.x, G.player.z, ev.cx, ev.cz);
          if (d < 2.2 && !flags.butt) {
            flags.butt = 1;
            A.quack();
            $('flash').style.opacity = '0.2';
            setTimeout(function () { $('flash').style.opacity = '0'; }, 140);
            G.subtitle('“把我的屁股还给我！”');
            G.msg('SCP-789-J', '#7fbf6a');
            game.achv('a789');
          }
        } else if (ev.type === 'offices') {
          if (L.version===6 || flags.offices) continue; // R6 awards the individual office at its own door.
          if (inRoom(ev.cx, ev.cz, 6)) {
            flags.offices = 1;
            game.achv('aHarp');
            setTimeout(function () { game.achv('aMaynard'); }, 1500);
          }
        }
      }
      };

    /* 鸭子 */
    if (W.spawn.duck) {
      const m = buildDuck();
      m.position.set(W.spawn.duck.x, 1.15, W.spawn.duck.z);
      game.scene.add(m);
      const e = { mesh: m, cool: rng.range(3, 9), base: 1.15 };
      EXTRA.list.push({
        update: function (dt) {
          if (game.area !== 'facility') return;
          const d = dist2(m.position.x, m.position.z, G.player.x, G.player.z);
          e.cool -= dt;
          if (d < 10 && e.cool <= 0) { e.cool = rng.range(9, 22); A.quack(); }
          m.rotation.y = Math.atan2(G.player.x - m.position.x, G.player.z - m.position.z);
          m.position.y = e.base + Math.sin(G.time * 2) * 0.03;
        }
      });
    }

    if(W.rooms.cafeteria && L.version===6){
      EXTRA.p066=S.create066(G, stepToward);
    }
    /* ---------------------------------------------------- 统一更新入口 */
    N.updateExtras = function (dt) {
      EXTRA.p066?.update(dt);
      for (const e of EXTRA.list) if (e.update) e.update(dt);
      for (const e of EXTRA.p939) e.update(dt);
      for (const e of EXTRA.p966) e.update(dt);
      for (const e of EXTRA.zombies) e.update(dt);
      if (EXTRA.p372) EXTRA.p372.update(dt);
      if (EXTRA.stalker) EXTRA.stalker.update(dt);
      EXTRA.bear.update(dt);
      EXTRA.bearA.update(dt);
      EXTRA.roomEvents(dt);
      if (G.infect && G.infect.t049 > 0) {
        G.infect.t049 -= dt;
        if (G.infect.t049 <= 0 && !G.dead) G.die('d049');
      }
      if (G.infect && G.infect.t008 > 0) {
        G.infect.t008 -= dt;
        if (G.infect.t008 <= 0 && !G.dead) G.die('d008');
      }
    };

    /* ----------------------------------------------- 房间追加交互（106 召回） */
    const c106 = W.rooms && W.rooms.chamber106;
    if(c106&&L.version===6){
      W.interact.push({...c106.toWorld(1.78,1.35),y:1.15,r:2.1,hint:()=>G.contained106?'RP-106-N · 收容已确认':'[E] RP-106-N 收容控制台',action:()=>G.open106Panel()});
    }else if (c106) {
      const cx = c106.cx, cz = c106.cz;
      W.interact.push({
        ...c106.toWorld(-2.6,2.6), y: 0.6, r: 2.0,
        hint: function () { return G.recallBait ? '股骨破坏器已启动' : '[E] 放置股骨破坏器（引诱 SCP-106）'; },
        action: function () { G.placeFemur(); }
      });
      W.interact.push({
        ...c106.toWorld(2.6,2.6), y: 1.2, r: 2.0,
        hint: function () { return G.contained106 ? '收容平台已锁定' : '[E] 启动召回程序 RP-106-N'; },
        action: function () { G.recall106(); }
      });
    }
    const pj = W.rooms && W.rooms.roompj;
    if (pj) {
      W.interact.push({
        ...pj.toWorld(0,-1.6), y: 0.6, r: 2.0,
        hint: function () { return '[E] 读取监控屏上的维护通道密码'; },
        action: function () {
          G.tunnelCode = true;
          G.msg('维护通道密码：4471', '#7fbf6a');
          G.subtitle('屏幕上滚动着一串数字：4471');
        }
      });
    }
    const st = W.rooms && W.rooms.storage939;
    if (st && !W.storage939) {
      const bait=st.toWorld(0,2.8);
      if(L.version===6)W.addPickup('meat',bait.x,.88,bait.z,'facility');
      else W.interact.push({...bait,y:.8,r:2,hint:()=>'[E] 捡起一块诱饵',action:()=>{
        if(!G.baitTaken&&G.inv.add('meat')){G.baitTaken=true;G.msg('已取得诱饵');}
      }});
    }
  };
})(window.SCP);
