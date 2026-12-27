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
      if (!G.canSeePoint(x,z)) return false;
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
    if (W.spawn.p939) {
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
        if (dist2(G.player.x, G.player.z, sp.x, sp.z) > 30 && !m.visible) { e.cool = Math.max(e.cool, 8); return; }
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
          if (W.isWalkable(px, pz, 0.4)) {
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
          const moved=stepToward(e,home.cx,home.cz+2.7,1.4,dt,.34);walkAnim(e,e.t,moved>.003?.25:0);
          if(Math.hypot(e.x-home.cx,e.z-home.cz-2.7)<.6){m.visible=false;return;}
        }else if(d<9&&G.canSeePoint(e.x,e.z)){
          e.laugh-=dt;if(e.laugh<=0){e.laugh=18;G.subtitle('隔离间内的宿主：“把门打开，我可以告诉你该去哪里。”');}
          face(m,e.x,e.z,G.player.x,G.player.z);G.achv('a035');
        }
        e.hit -= dt;
      };
    }

    /* ---------------------------------------------------- SCP-1048 / 1048-A */
    const bear = { mesh: buildBear(T, false), t: 0, cool: 12, on: false };
    bear.mesh.visible = false;
    game.scene.add(bear.mesh);
    EXTRA.bear = bear;
    game.achv1048 = function () { game.achv('a1048'); };
    EXTRA.bear.update = function (dt) {
      if (game.state !== 'play' || game.area !== 'facility' || !G.breach) { bear.mesh.visible = false; return; }
      bear.t += dt;
      if (G.time < 100) return;
      if (bear.cool > 0) { bear.cool -= dt; return; }
      bear.cool = rng.range(45, 95);
      const p = spot(G.player.x, G.player.z, 4, 8);
      if (!p) return;
      bear.mesh.position.set(p.x, 0, p.z);
      bear.mesh.visible = true;
      bear.on = true;
      bear.x = p.x; bear.z = p.z;
      bear.life = 30;
      A.quack();
    };
    EXTRA.bear.check = function (dt) {
      if (!bear.on) return;
      bear.life -= dt;
      if (bear.life <= 0) { bear.on = false; bear.mesh.visible = false; return; }
      const m = bear.mesh;
      m.rotation.y = Math.atan2(G.player.x - m.position.x, G.player.z - m.position.z);
      if (dist2(m.position.x, m.position.z, G.player.x, G.player.z) < 3.2 && !seenByPlayer(m.position.x, m.position.z, 0.7)) {
        bear.on = false;
        m.visible = false;
        game.achv('a1048');
      }
      if (dist2(m.position.x, m.position.z, G.player.x, G.player.z) > 26) { bear.on = false; m.visible = false; }
    };

    /* 1048-A：长满耳朵的熊，靠得太近会被尖叫杀死 */
    const bearA={mesh:buildBear(T,true),placed:false,state:'idle',t:0};
    const bearRoom=S.makeRng(L.seed+':1048-a').pick([...L.cells.values()].filter(c=>c.zone==='LCZ'&&!c.special&&!c.sideType&&!c.hallType&&
      Object.values(c.open).filter(Boolean).length===2&&((c.open.n&&c.open.s)||(c.open.e&&c.open.w))));
    bearA.mesh.visible=false;game.scene.add(bearA.mesh);EXTRA.bearA=bearA;
    bearA.update=function(dt){
      if(game.state!=='play'||game.area!=='facility'||G.notarget||!G.breach||bearA.state==='gone'){bearA.mesh.visible=false;return;}
      if(!bearA.placed){
        if(!bearRoom||!G.blinking||cellOf(G.player.x,G.player.z)===bearRoom)return;
        const x=S.worldX(bearRoom.c),z=S.worldZ(bearRoom.r);if(Math.hypot(x-G.player.x,z-G.player.z)>=16)return;
        bearA.x=x;bearA.z=z;bearA.placed=true;
      }
      bearA.mesh.position.set(bearA.x,0,bearA.z);bearA.mesh.visible=true;
      const d=dist2(bearA.x,bearA.z,G.player.x,G.player.z),same=cellOf(bearA.x,bearA.z)===cellOf(G.player.x,G.player.z);
      bearA.mesh.rotation.y=Math.atan2(G.player.x-bearA.x,G.player.z-bearA.z);
      bearA.t+=dt;
      if(bearA.state==='idle'){
        if(d<9&&!bearA.warned){bearA.warned=true;A.whisper939();G.subtitle('走廊里有什么在窸窣作响。');}
        if(d<2.5&&same&&G.canSeePoint(bearA.x,bearA.z)){
          // At 70 animation frames/s, start somewhere in idle frames 2..395.
          const idle=2+(bearA.t*70)%393;bearA.seenT=(400-idle)/70;
          bearA.state='windup';bearA.t=0;G.msg('小熊抬起了头。','#c9a13b');
        }
      }else if(bearA.state==='windup'&&bearA.t>=bearA.seenT){
        bearA.state='shriek';bearA.t=0;A.scream1048();G.subtitle('尖啸回荡在这段走廊里。');
      }else if(bearA.state==='shriek'&&bearA.t>=247/70){
        bearA.state=same?'growth':'gone';bearA.t=0;if(same)G.msg('你的皮肤出现了异样。','#c33');else bearA.mesh.visible=false;
      }else if(bearA.state==='growth'){
        if(bearA.t>=15&&!G.god){bearA.state='gone';G.die('d1048');}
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

    EXTRA.roomEvents = function (dt) {
      if (game.state !== 'play' || game.area !== 'facility') return;
      for (const ev of EV) {
        if (ev.type === 'testroom173') {
          if (ev.done) continue;
          if (inRoom(ev.cx, ev.cz, 3.4) && N.p173.active) {
            ev.done = true;
            A.doorBreak();
            G.subtitle('（玻璃在一声巨响中碎裂——SCP-173 冲进了测试室）');
            N.p173.x = ev.cx + 2.6; N.p173.z = ev.cz;
            N.p173.path = null;
          }
        } else if (ev.type === 'closet173') {
          if (ev.done) continue;
          if (inRoom(ev.cx, ev.cz, 3.6) && N.p173.active) {
            ev.done = true;
            A.neckSnap();
            G.subtitle('（两声颈椎断裂的脆响，从你身后的房间里传来）');
            const sc = spot(ev.cx, ev.cz, 3, 4);
            if (sc) { N.p173.x = sc.x; N.p173.z = sc.z; N.p173.path = null; }
          }
        } else if (ev.type === 'compulsion012') {
          const d = dist2(G.player.x, G.player.z, ev.cx, ev.cz);
          if (d < 5 && !G.worn.scp714 && !G.worn.scp148) {
            G.damage(4.5 * dt, 'd012');
            if (!flags['012']) { flags['012'] = 1; game.achv('a012'); G.subtitle('乐谱……还差一段。你的手腕在发痒。'); }
            $('damageVg').style.opacity = '0.55';
          }
        } else if (ev.type === 'lamps205') {
          const d = dist2(G.player.x, G.player.z, ev.cx, ev.cz);
          if (d < 12) {
            game.achv('a205');
            if (rng.chance(dt * 0.35)) {
              A.sting372();
              $('flash').style.opacity = '0.35';
              setTimeout(function () { $('flash').style.opacity = '0'; }, 120);
              G.damage(5, 'd205');
              G.subtitle('（灯下站着一个不存在的人）');
            }
          }
        } else if (ev.type === 'skull1123') {
          const d = dist2(G.player.x, G.player.z, ev.cx, ev.cz);
          if (d < 4.5) {
            game.achv('a1123');
            if (d < 1.6 && !flags.skull) {
              flags.skull = 1;
              $('flash').style.opacity = '1';
              setTimeout(function () { $('flash').style.opacity = '0'; }, 900);
              G.damage(28, 'd1123');
              G.subtitle('你看见了不属于你的记忆。有人在雪地里数着尸体。');
              A.rumble(2.2, 0.25);
            }
          }
        } else if (ev.type === 'pipes106') {
          if (ev.done) continue;
          if (inRoom(ev.cx, ev.cz, 4) && N.p106.state === 'off' && !N.p106.disabled) {
            ev.done = true;
            const p = W.spawn.pipes106;
            N.p106.x = p.x; N.p106.z = p.z; N.p106.y = 0;
            N.p106.state = 'chase'; N.p106.t = 0; N.p106.unseen = 0;
            N.p106.chaseLimit = 90;
            N.p106.mesh.visible = true;
            A.crack106();
            G.subtitle('（墙壁像皮肤一样裂开，一只手臂伸了出来）');
          }
        } else if (ev.type === 'recursive') {
          const d = dist2(G.player.x, G.player.z, ev.cx, ev.cz);
          if (d < 4.5) {
            game.achv('a970');
            if (ev.armed === undefined) ev.armed = true;
            const goingN = G.lookDir.z < -0.35;
            if (goingN && ev.armed) {
              ev.armed = false;
              ev.loops = (ev.loops || 0) + 1;
              const cell = ev.cell;
              G.player.x = S.worldX(cell.c); G.player.z = S.worldZ(cell.r) + 5.0;
              A.flicker();
              G.subtitle(ev.loops < 3 ? '（走廊……又回到了起点）' : '（第三圈。也许该往回走）');
            } else if (!goingN) {
              ev.armed = true;
            }
          }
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
          if (flags.offices) continue;
          if (inRoom(ev.cx, ev.cz, 6)) {
            flags.offices = 1;
            game.achv('aHarp');
            setTimeout(function () { game.achv('aMaynard'); }, 1500);
          }
        }
      }
      EXTRA.bear.check(dt);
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

    /* ---------------------------------------------------- 统一更新入口 */
    N.updateExtras = function (dt) {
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
          game.achv('a372');
        }
      });
    }
    const st = W.rooms && W.rooms.storage939;
    if (st) {
      const bait=st.toWorld(0,2.8);
      if(L.version===6)W.addPickup('meat',bait.x,.88,bait.z,'facility');
      else W.interact.push({...bait,y:.8,r:2,hint:()=>'[E] 捡起一块诱饵',action:()=>{
        if(!G.baitTaken&&G.inv.add('meat')){G.baitTaken=true;G.msg('已取得诱饵');}
      }});
    }
  };
})(window.SCP);
