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
      x: 0, z: 0, y: -3, speed: 4.2,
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
      path: null, repath: 0, sob: null, scream: null, stun: 0
    };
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
      if (!p.active || g.area !== 'facility') {
        p.mesh.position.set(p.x, 0, p.z);
        if (p.scrape) p.scrape.set(0, 0.1);
        return;
      }
      const px = g.player.x, pz = g.player.z;
      let d = S.dist2d(p.x, p.z, px, pz);
      const observed = d<15 && g.canSee173();
      const playing = !g.dead && g.state === 'play' && !g.notarget;
      let moved = false;

      // NPCs.bb: enemy coordinates are sampled only on close visual contact.
      // Occlusion is NOT a new destination. No graph route to the live player.
      const pc=cellOf(px,pz),nc=cellOf(p.x,p.z);
      const contact=playing&&d<10&&g.canSeePoint(p.x,p.z);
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
            }
          }else p.hasLastSeen=false;
        }
        // The original can operate a nearby ordinary button. Never break a keyed door or checkpoint.
        p.buttonTimer=(p.buttonTimer??1.8)-dt;
        if(p.buttonTimer<=0){
          p.buttonTimer=g.rng.range(1.2,3.6);
          const d=nc&&Object.values(nc.doors).find(o=>o&&!o.open&&!o.broken&&!o.locked&&!o.big&&!o.checkpoint&&o.level===0&&Math.hypot(o.x-p.x,o.z-p.z)<1.05);
          if(d)g.setDoor(d,true);
        }
        if(contact&&Math.hypot(px-p.x,pz-p.z)<.65&&!g.introLock173&&g.canSeePoint(p.x,p.z))g.kill173();
      }else if(playing&&!observed&&d>50&&pc&&nc&&pc.zone===nc.zone&&!['gateB','gateaentrance'].includes(pc.special?.type)){
        p.reloc=(p.reloc??7)-dt;
        if(p.reloc<=0){
          p.reloc=g.rng.range(8,18);
          const choices=[];
          for(const c of L.cells.values()){
            const x=S.worldX(c.c),z=S.worldZ(c.r),ax=Math.abs(x-px),az=Math.abs(z-pz);
            if(c.zone===pc.zone&&!c.special&&ax>15&&ax<25&&az>15&&az<25&&!g.canSeePoint(x,z)&&W.isWalkable(x,z,.36))choices.push({x,z});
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
      if (p.puddle) N.removePuddle106();
      let x = 0, z = 0;
      if (force) {
        const fx = g.player.x + g.lookDir.x * 4.5;
        const fz = g.player.z + g.lookDir.z * 4.5;
        if (W.isWalkable(fx, fz, 0.55) && S.dist2d(fx, fz, g.player.x, g.player.z) > 2.5) {
          x = fx; z = fz;
        } else {
          for (let i = 0; i < 24; i++) {
            const a = i / 24 * Math.PI * 2;
            const tx = g.player.x + Math.cos(a) * 4;
            const tz = g.player.z + Math.sin(a) * 4;
            if (W.isWalkable(tx, tz, 0.55)) { x = tx; z = tz; break; }
          }
        }
        if (!x && !z) return false;
      } else {
        // Natural emergence follows the timer and starts at the player's former feet.
        // There is no need to walk back onto a randomly seeded trap to activate 106.
        x=g.player.x; z=g.player.z;
      }
      p.puddle = W.addPuddle(x, z, g.rng.range(1.8, 2.5));
      p.x = x; p.z = z;
      p.state = 'puddle';
      p.t = 0;
      p.naturalRise=!force;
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
        if (pu) {
          pu.t += dt;
          const s = 1 + Math.sin(pu.t * 1.8) * 0.05;
          pu.mesh.scale.set(s, s, 1);
          pu.mesh.rotation.z += dt * 0.05;
        }
        const dp = S.dist2d(g.player.x, g.player.z, p.x, p.z);
        if (dp < 6 && g.rng.chance(dt * 0.6)) A.drip106();
        if (p.naturalRise ? p.t>=1.35 : dp < (pu ? pu.size / 2 + 0.35 : 1.2)) {
          p.y = -2.6;
          p.state = 'rising';
          p.t = 0;
          A.crack106();
          setTimeout(() => { if (p.state === 'rising') A.laugh106(); }, 700);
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
        if (!inFacility) return;
        p.t += dt;
        p.y += dt * 1.25;
        const u = p.mesh.userData;
        const sw = Math.sin(p.t * 2.6) * 0.2;
        u.armL.rotation.x = sw; u.armR.rotation.x = -sw;
        if (p.y >= 0) {
          p.y = 0;
          p.state = 'chase';
          p.t = 0;
          p.unseen = 0;
          p.chaseLimit = g.rng.range(35, 50);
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
          p.x += dx / d * spd * dt;
          p.z += dz / d * spd * dt;
        }
        p.mesh.rotation.y = Math.atan2(dx, dz);
        const seen = g.canSee106();
        if (seen) p.unseen = Math.max(0, p.unseen - dt * 0.6);
        else p.unseen += dt;
        if ((p.unseen > p.chaseLimit || p.t > 120) && d > 5) {
          p.state = 'sinking';
          p.t = 0;
        }
        if (d < 1.05 && !g.dead && !g.notarget) {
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

    N.update096 = function (dt) {
      const p = N.p096;
      const g = game;
      if (!W.spawn.p096) return;
      p.t += dt;
      const px = g.player.x, pz = g.player.z;
      const d = S.dist2d(p.x, p.z, px, pz);
      if (p.state === 'idle') {
        if (p.sob) p.sob.set(S.clamp(0.5 - d / 26, 0, 0.35), 0.2);
        if (g.state === 'play' && g.area === 'facility' && !g.blinking && !g.notarget && d < 24) {
          const head=p.mesh.userData.head;
          p.mesh.updateWorldMatrix(true,true);
          const face=head.getWorldPosition(p.faceWorld||(p.faceWorld=new THREE.Vector3()));
          const visible=S.nav.faceVisible(g,p,px,pz) && g.pointInView(face) && g.canSeePoint(face.x,face.z,face.y);
          if (visible) {
            p.seen=1;
            {
              p.state = 'enrage'; p.t = 0;
              S.characters.pose096(p.mesh,false);
              S.audio.scream096Start();
              if (p.sob) p.sob.set(0, 0.1);
              g.subtitle('你看到了它的脸。');
              g.msg('SCP-096 已被触发', '#c33');
            }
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
