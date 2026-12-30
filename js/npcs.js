window.SCP = window.SCP || {};
(function (S) {
  const A = S.audio;

  function build173(T) {
    return S.models.build173(T);
  }

  function build106(T) {
    return S.models.build106(T);
  }

  function build096(T) {
    return S.models.build096(T);
  }

  function buildDClass(i) {
    return S.models.dclass(i);
  }

  S.createNpcs = function (game) {
    const T = game.TEX;
    const W = game.world;
    const L = game.layout;
    const N = {};

    N.p173 = {
      mesh: build173(T),
      x: W.spawn.p173.x, z: W.spawn.p173.z,
      active: false, scripted: true, speed: 23,
      path: null, pathT: 0, repath: 0,
      scrape: null, moving: false
    };
    N.p173.mesh.position.set(N.p173.x, 0, N.p173.z);
    game.scene.add(N.p173.mesh);

    N.p106 = {
      mesh: build106(T),
      x: 0, z: 0, y: -3, speed: 2.65,
      state: 'off', t: 0,
      nextPuddle: game.rng.range(170, 270),
      puddle: null, puddleLife: 0,
      chaseLimit: 0, unseen: 0,
      postCooldown: 0, disabled: false, announced: false
    };
    N.p106.mesh.visible = false;
    game.scene.add(N.p106.mesh);

    N.p096 = {
      mesh: build096(T),
      x: W.spawn.p096 ? W.spawn.p096.x : 0,
      z: W.spawn.p096 ? W.spawn.p096.z : 0,
      state: 'idle', t: 0, yaw: game.rng.range(0, 6.28),
      stage096:0,incident096:0,panel096:1,
      path: null, repath: 0, sob: null, scream: null, stun: 0
    };
    if(W.server096)N.p096.yaw=W.server096.yaw;
    N.p096.mesh.position.set(N.p096.x, 0, N.p096.z);
    N.p096.mesh.rotation.y = N.p096.yaw;
    N.p096.sitPose = true;
    S.characters.pose096(N.p096.mesh,true);
    game.scene.add(N.p096.mesh);

    N.dclass = [];
    for (let i = 0; i < 2; i++) {
      const m = buildDClass(i);
      const px = W.spawn.chamber.x + (i === 0 ? -1.2 : 1.2);
      const pz = W.spawn.chamber.z - 0.6;
      m.position.set(px, 0, pz);
      m.rotation.y = Math.PI;
      game.scene.add(m);
      N.dclass.push({ mesh: m, dead: false, x: px, z: pz });
    }

    N.pass173 = function (door) {
      if (door.broken) return true;
      return door.amount >= 0.7;
    };
    N.pass096 = function (door) { return N.pass173(door)||(!door.checkpoint&&!door.locked); };

    function cellOf(x, z) { return L.get(S.colOf(x), S.rowOf(z)); }

    N.update173 = function (dt) {
      const p = N.p173;
      const g = game;
      const event=W.testWindow?.event,room=W.rooms?.testroom;
      // Before it breaks the window, it is on the other side of a solid sill;
      // the scripted release owns its position, not the roaming/contact AI.
      const waitingAtGlass=event?.phase===1&&!event.done&&S.roomSafety.inRoom(g,room)&&
        Math.hypot(p.x-room.toWorld(2.92,0).x,p.z-room.toWorld(2.92,0).z)<.65;
      if (!p.active || g.area !== 'facility' || waitingAtGlass) {
        p.moving = false;
        p.mesh.position.set(p.x, 0, p.z);
        if (p.scrape) p.scrape.set(0, 0.1);
        return;
      }
      const px = g.player.x, pz = g.player.z;
      const d = S.dist2d(p.x, p.z, px, pz);
      // Use the same frustum and range as the player camera, including a
      // remembered destination in the 15–24 m band.
      let observed = g.canSee173();
      const playing = !g.dead && g.state === 'play' && !g.notarget;
      let moved = false;

      // NPCs.bb: enemy coordinates are sampled only on close unobstructed contact.
      // Occlusion is NOT a new destination. No graph route to the live player.
      const pc=cellOf(px,pz),nc=cellOf(p.x,p.z);
      const contact=playing&&d<10&&g.canSeeStatueBody(p.x,p.z);
      if(contact){p.lastSeenX=px;p.lastSeenZ=pz;p.hasLastSeen=true;}
      if(playing&&!observed&&d<=24){
        if(p.hasLastSeen){
          const dx=p.lastSeenX-p.x,dz=p.lastSeenZ-p.z,len=Math.hypot(dx,dz);
          if(len>.08){
            let left=Math.min(p.speed*dt,len);
            while(left>.0001){
              const step=Math.min(left,.14);left-=step;
              const tx=p.x+step*dx/len,tz=p.z+step*dz/len;
              const hit=S.resolveCircle(tx,tz,.32,W.collidersNear(tx,tz,'facility'));
              if(Math.hypot(hit.x-tx,hit.z-tz)>.045){p.hasLastSeen=false;break;}
              p.x=hit.x;p.z=hit.z;moved=true;
              // A step can uncover the statue at a doorway or at the edge
              // of the camera. Stop before the rest of this tick or an attack.
              if(!g.blinking && g.canSee173()){observed=true;break;}
            }
          }else p.hasLastSeen=false;
        }
        // The original can operate a nearby ordinary button. Never break a keyed door or checkpoint.
        if(!observed) p.buttonTimer=(p.buttonTimer??1.8)-dt;
        if(!observed && p.buttonTimer<=0){
          p.buttonTimer=g.rng.range(1.2,3.6);
          const it=W.nearby('interact',p.x,p.z,'facility').find(({door,readers})=>{
            if(!door||!readers||door.open||door.broken||door.locked||door.big||door.checkpoint||door.level!==0)return false;
            const side=door.horiz?p.z-door.z:p.x-door.x;
            const reader=readers[side<0?0:1];
            return Math.hypot(reader.x-p.x,reader.z-p.z)<1.45 &&
              S.losClear(L,p.x,p.z,reader.x,reader.z,.7);
          });
          if(it)g.setDoor(it.door,true);
        }
        // A shoulder visible past a jamb can freeze the statue but is
        // insufficient for a strike through a solid partition.
        if(!observed && !g.introLock173 && Math.hypot(px-p.x,pz-p.z)<.65 &&
           g.canSeePoint(p.x,p.z,1.45)) g.kill173();
      }else if(playing&&!observed&&d>50&&pc&&nc&&pc.zone===nc.zone&&!['gateB','gateaentrance'].includes(pc.special?.type)){
        p.reloc=(p.reloc??7)-dt;
        if(p.reloc<=0){
          p.reloc=g.rng.range(8,18);
          const choices=[];
          for(const c of L.cells.values()){
            const x=S.worldX(c.c),z=S.worldZ(c.r),ax=Math.abs(x-px),az=Math.abs(z-pz);
            if(c.zone!==pc.zone || c.special || ax<=15 || ax>=25 || az<=15 || az>=25) continue;
            if(!W.isWalkable(x,z,.36) || g.canSeePoint(x,z)) continue;
            // A covered centre does not guarantee the entire silhouette is hidden.
            if(!g.canSeeStatueBody(x,z,true)) choices.push({x,z});
          }
          if(choices.length){const spot=g.rng.pick(choices);p.x=spot.x;p.z=spot.z;p.hasLastSeen=false;}
        }
      }
      p.moving = moved;
      if (p.scrape) p.scrape.set(moved ? S.clamp(1.6 - d / 18, 0, 0.5) : 0, 0.08);
      p.mesh.position.set(p.x, 0, p.z);
      if (moved) p.mesh.rotation.y = Math.atan2(px - p.x, pz - p.z);
    };

    N.removePuddle106 = function () {
      const p = N.p106;
      if (p.puddle) { W.removePuddle(p.puddle); p.puddle = null; }
    };

    N.spawnPuddle106 = function (force) {
      const p = N.p106, g = game;
      const {x:px,z:pz}=g.player, pc=cellOf(px,pz);
      // No spawn beneath existing feet, in solid geometry or beyond a closed door.
      // World coordinates can be (0,0); null alone denotes a failed search.
      let spot=null;
      if(force){
        const x=px+g.lookDir.x*4.5,z=pz+g.lookDir.z*4.5;
        if(W.isWalkable(x,z,1.22) && Math.hypot(x-px,z-pz)>2.5 && g.canSeePoint(x,z,.13))spot={x,z};
      }
      const offset=g.rng.range(0,2*Math.PI);
      for(let i=0;!spot&&i<32;i++){
        const a=offset+i*2.399963229728653,r=force?4:g.rng.range(3.2,8.4);
        const x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r,c=cellOf(x,z);
        if(!c || c.zone!==pc?.zone || (!force&&['chamber173','chamber106','gateB','gateaentrance'].includes(c.special?.type)))continue;
        if(W.isWalkable(x,z,1.22) && g.canSeePoint(x,z,.13))spot={x,z};
      }
      if(!spot)return false;
      const {x,z}=spot;
      // Do not erase an existing trap if no new visible surface was found.
      N.removePuddle106();
      p.mesh.visible=false;
      p.puddle = W.addPuddle(x, z, g.rng.range(1.8, 2.5));
      p.x = x; p.z = z;
      p.state = 'puddle';
      p.t = 0;
      p.puddleLife = force ? 9999 : g.rng.range(45, 80);
      return true;
    };

    N.reset106 = function (cooldown) {
      const p = N.p106, g = game;
      N.removePuddle106();
      p.state = 'off';
      p.mesh.visible = false;
      p.y = -3;
      p.t = 0;
      p.unseen = 0;
      p.naturalRise = false; // v1 save compatibility; a restored puddle still requires contact
      p.nextPuddle = cooldown !== undefined
        ? cooldown
        : (p.disabled ? Infinity : (p.postCooldown > 0 ? p.postCooldown : g.rng.range(190, 320)));
      p.postCooldown = 0;
    };

    N.update106 = function (dt) {
      const p = N.p106, g = game;
      const inPlay = g.state === 'play' && !g.dead && !g.notarget;
      const inFacility = g.area === 'facility';
      if(g.contained106&&p.state!=='recall'){if(p.state!=='off')N.reset106();p.disabled=true;p.mesh.visible=false;return;}
      if(p.state==='recall'){p.mesh.visible=inFacility;return;}
      if(p.state==='pipes'){
        if(!inFacility){N.reset106();return;}
        const u=p.mesh.userData,sw=Math.sin(p.t*8)*.3;
        p.t+=dt;
        u.legL.rotation.x=sw;u.legR.rotation.x=-sw;
        p.mesh.visible=true;p.mesh.position.set(p.x,p.y,p.z);
        return;
      }

      if (p.state === 'off') {
        p.mesh.visible = false;
        if (!inPlay || !inFacility || !g.breach || p.disabled) return;
        p.t += dt;
        if (p.t >= p.nextPuddle) {
          if (N.spawnPuddle106(false)) {
            p.t = 0;
          } else {
            p.t = 0;
            p.nextPuddle = g.rng.range(8, 16);
          }
        }
        return;
      }

      if (p.state === 'puddle') {
        if (!inPlay || !inFacility || !g.breach || p.disabled) { N.reset106(); return; }
        p.t += dt;
        const pu = p.puddle;
        if (!pu?.mesh) { N.reset106(); return; }
        pu.t += dt;
        const s = 1 + Math.sin(pu.t * 1.8) * 0.05;
        pu.mesh.scale.set(s, s, 1);
        pu.mesh.rotation.z += dt * 0.05;
        const dp = S.dist2d(g.player.x, g.player.z, p.x, p.z);
        if (dp < 6 && g.rng.chance(dt * 0.6)) A.drip106();
        if (dp < pu.size / 2 + 0.16 && g.canSeePoint(p.x,p.z,.13)) {
          p.y = -2.6;
          p.state = 'rising';
          p.t = 0;
          A.crack106();
          g.subtitle('（脚下的地面渗出一滩黑色黏液…有什么东西正在爬出来）');
          W.addDecal(T.corrosion, p.x + g.rng.range(-0.9, 0.9), p.z + g.rng.range(-0.9, 0.9), g.rng.range(1.2, 2.2));
          if (!p.announced) {
            p.announced = true;
            g.announce('Warning. SCP One-Zero-Six has breached containment.', 'SCP-106 已突破收容。');
          }
          return;
        }
        if (p.t > p.puddleLife) N.reset106();
        return;
      }

      if (p.state === 'rising') {
        if (!inFacility) { N.reset106(); return; }
        const previousTime = p.t;
        p.t += dt;
        // Keep the cue on simulation time so pause, interruption and reload
        // cannot play a stale callback during another encounter.
        if (previousTime < .7 && p.t >= .7) A.laugh106();
        p.y += dt * 1.25;
        const u = p.mesh.userData;
        const sw = Math.sin(p.t * 2.6) * 0.2;
        u.armL.rotation.x = sw; u.armR.rotation.x = -sw;
        if (p.y >= 0) {
          p.y = 0;
          p.state = 'chase';
          p.t = 0;
          p.unseen = 0;
          p.chaseLimit = g.rng.range(30, 44);
        }
      } else if (p.state === 'chase') {
        if (!inFacility) {
          p.state = 'sinking';
          p.t = 0;
          return;
        }
        p.t += dt;
        const px = g.player.x, pz = g.player.z;
        const dx = px - p.x, dz = pz - p.z;
        const d = Math.hypot(dx, dz);
        const spd = p.speed * (g.keter ? 1.12 : 1);
        if (d > 0.01) {
          // His body phases through walls, but solid material slows the pursuit.
          // Check proposed motion so deceleration applies before crossing the first surface.
          const move=Math.min(d,spd*dt);
          const tx=p.x+dx/d*move,tz=p.z+dz/d*move;
          const stride=W.isWalkable(tx,tz,.22)?move:move*.52;
          p.x += dx/d*stride;
          p.z += dz/d*stride;
        }
        p.mesh.rotation.y = Math.atan2(dx, dz);
        const tesla=W.tesla;
        if(tesla?.state==='zap'&&Math.abs(p.x-tesla.x)<1.9&&Math.abs(p.z-tesla.z)<1.2){
          p.state='sinking';p.t=0;p.postCooldown=g.rng.range(280,400);
          g.achv('aTesla');
          g.subtitle('（电弧击中了它。它沉入了地面。）');
          return;
        }
        const contact=g.canSeePoint(p.x,p.z,1.32);
        const seen=contact && g.canSee106();
        if(d<9&&seen)g.achv('a106');
        // Occlusion only earns a break if the player also put space between them.
        // Blinking or turning around while standing next to him does not despawn him.
        if (d>9&&!contact) p.unseen += dt;
        else p.unseen = Math.max(0,p.unseen-dt*1.5);
        if ((p.unseen>8 && d>12) || (p.t>(p.chaseLimit||38) && d>8 && !seen)) {
          p.state = 'sinking';
          p.t = 0;
          return;
        }
        if (Math.hypot(px-p.x,pz-p.z)<.95 && contact && inPlay) {
          p.state = 'sinking';
          p.t = 0;
          p.postCooldown = g.rng.range(280, 400);
          g.toPocketDimension();
          return;
        }
        if (g.rng.chance(dt * 0.08)) W.addDecal(T.corrosion, p.x, p.z, 1.2);
        if (g.rng.chance(dt * 0.05)) A.laugh106();
      } else if (p.state === 'sinking') {
        if (!inFacility) { N.reset106(); return; }
        p.t += dt;
        p.y -= dt * 1.0;
        if (p.y <= -2.6) {
          N.reset106();
          return;
        }
      }

      const bob = Math.sin(p.t * 6) * 0.03;
      p.mesh.visible = true;
      p.mesh.position.set(p.x, p.y + bob, p.z);
      const u = p.mesh.userData;
      const sw = p.state === 'chase' ? Math.sin(p.t * 3.4) * 0.35 : 0;
      u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
      u.armL.rotation.x = sw * 0.5; u.armR.rotation.x = -sw * 0.5;
    };

    // stage 0: waiting, 1: guard encounter, 2: access, 3: inside.
    // Keep the guard's target separate from a player face exposure.
    function serverEvent(p,dt,restore=false){
      const room=W.server096;
      if(!room)return false;
      const {guard,flash,at,local,spawn,yaw}=room;
      const {u,v}=local(game.player),inside=game.area==='facility'&&Math.abs(v)<3.94&&Math.abs(u)<3.94;
      const near=inside&&game.breach&&game.state==='play';
      // An existing pursuit must not be redirected to the scripted victim.
      if(!restore&&p.state!=='idle'){room.setOpen(true);return false;}
      if(!restore&&p.stage096===0){
        if(Math.hypot(p.x-spawn.x,p.z-spawn.z)>3.8)return false;
        if(!near)return true;
      }
      if(!p.stage096&&near&&!restore){
        p.stage096=1;p.incident096=0;
        game.achv('a096');
        game.subtitle('警卫：“退后！别看它的脸！”');
      }
      const previous=p.incident096;
      if(p.stage096===1&&!restore)p.incident096+=dt;
      const t=p.incident096;
      const crossed=time=>previous<time&&t>=time;
      if(crossed(2.4))A.scream096Start();
      if(crossed(5.4))A.neckSnap();
      if(t>=11&&p.stage096===1){
        p.stage096=2;
        if(near)game.subtitle('机房闸门已打开。避开它的正脸。');
      }
      const down=S.clamp((t-5.4)/.48,0,1);
      const spot=at(2.19,1.05+Math.min(1,t/4)*.81);
      guard.position.set(spot.x,.18*down,spot.z);
      guard.rotation.set(down*Math.PI/2,yaw+Math.PI+.05*Math.sin(t*12)*(1-down),0,'YXZ');
      const firing=t>1.05&&t<5.3&&(t<1.64||t>2.06&&t<2.68||t>4.61);
      const shot=firing&&Math.floor(previous*8)!==Math.floor(t*8);
      if(shot)A.sample('gunshot',.53,spot.x,spot.z);
      if(shot)room.flashTime=.052;
      flash.visible=room.flashTime>0;
      room.flashTime=Math.max(0,(room.flashTime||0)-dt);
      guard.userData.armR.rotation.x=down?0:-1.38-(flash.visible?.09:0);
      guard.userData.armL.rotation.x=down?0:-1.32;
      if(p.stage096<=1){
        const rush=S.clamp((t-4.52)/.88,0,1),returning=S.clamp((t-6.65)/2.22,0,1);
        const pos=at(2.15,-.97+2.29*(rush-returning));
        p.x=pos.x;p.z=pos.z;p.yaw=yaw;
        p.mesh.position.set(p.x,0,p.z);
        p.mesh.rotation.y=yaw+(t>6.65&&t<8.87?Math.PI:0);
        const sitting=t<2.4||t>=9;
        S.characters.pose096(p.mesh,sitting);
        if(!sitting){
          const u=p.mesh.userData,step=Math.sin(t*14)*(t>4.52&&t<5.4||t>6.65?.55:.06);
          u.legL.rotation.x=step;u.legR.rotation.x=-step;
          u.armL.rotation.x=-2.2+step;u.armR.rotation.x=-2.2-step;
        }
        if(p.sob)p.sob.set(near&&sitting?.16:0,.1);
        room.setOpen(false,restore);
        return true;
      }
      if(p.stage096===2&&near&&u>1.69&&Math.abs(v)<3.2&&!restore){
        p.stage096=3;
        game.subtitle('机房断电。关主电源，开启燃油泵和发电机。');
      }
      room.setOpen(p.stage096===2||p.panel096===6||p.state!=='idle',restore);
      if(p.state==='idle'&&(p.stage096===2||!inside||u<1.24)){
        if(p.sob)p.sob.set(near?.14:0,.2);
        return true;
      }
      return false;
    }
    N.sync096=()=>serverEvent(N.p096,0,true);
    N.update096 = function (dt) {
      const p = N.p096;
      const g = game;
      if (!W.spawn.p096||serverEvent(p,dt)) return;
      p.t += dt;
      const px = g.player.x, pz = g.player.z;
      const d = S.dist2d(p.x, p.z, px, pz);
      if (p.state === 'idle') {
        if (p.sob) p.sob.set(S.clamp(0.5 - d / 26, 0, 0.35), 0.2);
        if (g.state === 'play' && g.area === 'facility' && !g.blinking && !g.notarget && d < 24) {
          const visible=S.nav.faceVisible(g,p,px,pz);
          if (visible) {
            p.seen=1;
            p.state = 'enrage'; p.t = 0;
            W.server096?.setOpen(true);
            g.achv('a096');
            S.characters.pose096(p.mesh,false);
            S.audio.scream096Start();
            if (p.sob) p.sob.set(0, 0.1);
            g.subtitle('你看到了它的脸。');
            g.msg('SCP-096 已被触发', '#c33');
          } else p.seen = 0;
        } else p.seen = 0;
      } else if (p.state === 'enrage') {
        p.mesh.rotation.y=p.yaw+Math.sin(p.t*(p.t<5.6?3:14))*(p.t<5.6?.035:.08);
        const u = p.mesh.userData;
        u.armL.rotation.x = -2.6 + Math.sin(p.t * 14) * 0.2;
        u.armR.rotation.x = -2.6 - Math.sin(p.t * 14) * 0.2;
        if (p.t > 5.6+4.1+18) {
          p.state = 'chase'; p.t = 0;
          p.scream = S.audio.makeScream();
          p.scream.set(0.32, 0.4);
          g.msg('跑。', '#c33');
        }
      } else if (p.state === 'chase') {
        if(!p.scream) p.scream=A.makeScream();
        if (p.stun > 0) {
          p.stun -= dt;
        } else {
          p.repath -= dt;
          const myCell = cellOf(p.x, p.z);
          const plCell = cellOf(px, pz);
          if (myCell && plCell && g.area === 'facility') {
            const waypoint=S.nav.roomWaypoint(g,p,px,pz,dt,N.pass096);
            const tx=waypoint?.x??p.x,tz=waypoint?.z??p.z;
            const spd = 8.6;
            const dx = tx - p.x, dz = tz - p.z;
            const dd = Math.hypot(dx, dz);
            if (dd > 0.01) {
              const nx=p.x+dx/dd*Math.min(spd*dt,dd),nz=p.z+dz/dd*Math.min(spd*dt,dd);
              const res=S.resolveCircle(nx,nz,.29,W.collidersNear(nx,nz,'facility'));
              p.x=res.x;p.z=res.z;
            }
            p.mesh.rotation.y = Math.atan2(px - p.x, pz - p.z);
            for (const door of L.doors) {
              if (!door.locked && !door.checkpoint && !door.broken && door.amount < 0.9 && Math.abs(door.x - p.x) < 1.6 && Math.abs(door.z - p.z) < 1.6) {
                door.broken = true; door.amount = 1; door.open = true;
                W.updateDoor(door);
                S.audio.doorBreak(door.x,door.z);
              }
            }
            if (W.tesla && Math.abs(p.z - W.tesla.z) < 1 && Math.abs(p.x - W.tesla.x) < 2 && W.tesla.state === 'zap') {
              p.stun = 4;
            }
            const u = p.mesh.userData;
            const sw = Math.sin(p.t * 14) * 0.7;
            u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
            u.armL.rotation.x = -2.4; u.armR.rotation.x = -2.4;
            if (d < 1.15 && !g.dead && !g.notarget && g.canSeePoint(p.x,p.z)) g.kill096();
          }
        }
        if (p.scream) p.scream.set(S.clamp(0.5 - d / 40, 0.05, 0.4), 0.3);
        if (g.rng.chance(dt * 0.5)) S.audio.heartbeat();
      }
      p.mesh.position.set(p.x, 0, p.z);
    };

    N.killDClass = function (i, silent) {
      const dc = N.dclass[i];
      if (!dc || dc.dead) return;
      dc.dead = true;
      dc.mesh.rotation.x = -Math.PI / 2;
      dc.mesh.position.y = 0.25;
      dc.mesh.position.x = dc.x + game.rng.range(-0.5, 0.5);
      dc.mesh.position.z = dc.z + game.rng.range(-0.3, 0.6);
      W.addDecal(T.blood, dc.mesh.position.x, dc.mesh.position.z, 2.4);
      if (!silent) S.audio.neckSnap();
    };

    return N;
  };
})(window.SCP);
