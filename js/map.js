window.SCP = window.SCP || {};
(function (S) {
  const CELL = 8, H = 4, GAP = 2.6, WT = 0.4, INSET = 1.8;

  // Only mark a route when this exit shortens a graph path to the named room.
  // Measure in connected cells, not straight-line distance through partitions.
  S.facilityRoutes = function (L) {
    const names = {
      storage: ['仓库','STORAGE'], testroom: ['测试间','TEST'], room914: ['加工','914'],
      surveillance: ['监控室','CCTV'], storage939: ['货梯','B1'], room049: ['收容','049'],
      room008: ['隔离','008'], chamber106: ['收容','106'], room079: ['机房','079'],
      nuke: ['弹头','WARHEAD'], tunnelgate: ['隧道','TUNNEL'], eleccenter: ['配电','POWER'],
      sroom: ['安保','SECURITY'], gateaentrance: ['出口','GATE A'], gateB: ['出口','GATE B']
    };
    const routes = new Map();
    for (const goal of L.cells.values()) {
      const type = goal.special?.type;
      const name = type === 'checkpoint' ? ['检查点','CP '+goal.special.label] : names[type];
      if (!name) continue;
      const distances = new Map([[goal,0]]);
      // A checkpoint can be approached from either zone, but never mark a
      // path that crosses another checkpoint en route to an interior room.
      for (const [cell,steps] of distances) {
        for (const [side,dir] of Object.entries(S.DIRS)) {
          const from = L.get(cell.c+dir.dc,cell.r+dir.dr);
          if (!S.canTraverse(cell,side,from) || from.special?.type==='checkpoint') continue;
          if (!distances.has(from)) distances.set(from, steps+1);
          if (distances.get(from)!==steps+1 || from.special || from.sideType) continue;
          if (!routes.has(from)) routes.set(from,{});
          const exits=routes.get(from), old=exits[dir.opp];
          if (!old || steps+1<old.steps)
            exits[dir.opp]={goal,steps:steps+1,name};
        }
      }
    }
    return routes;
  };

  S.buildWorld = function (game) {
    const L = game.layout;
    const T = game.TEX;
    S.finishFacility(T);
    const routes = L.revision>=9 ? S.facilityRoutes(L) : null;
    const plates = S.destinationPlates(L.cells,routes);
    const scene = game.scene;
    const rng = S.makeRng(L.seed + ':deco');

    /* 材质：统一升到 PBR（Standard + 程序化法线），金属/混凝土才有真实的粗糙度层次 */
    const std = (map, o) => S.fx.std(Object.assign({ map: map }, o || {}));
    const mats = {
      lczWall: std(T.lczWall, { roughness: 0.92, metalness: 0.04, normalStrength: 1.2 }),
      lczFloor: std(T.lczFloor, { roughness: 0.84, metalness: 0.06, normalStrength: 0.9 }),
      hczWall: std(T.hczWall, { roughness: 0.8, metalness: 0.18, normalStrength: 1.5 }),
      hczFloor: std(T.hczFloor, { roughness: 0.72, metalness: 0.2, normalStrength: 1.2 }),
      ezWall: std(T.ezWall, { roughness: 0.86, metalness: 0.08, normalStrength: 1.1 }),
      ezFloor: std(T.ezFloor, { roughness: 0.62, metalness: 0.16, normalStrength: 0.8 }),
      ceil: std(T.ceil, { roughness: 0.95, metalness: 0.03, normalStrength: 0.7 }),
      dark: std(null, { color: 0x24272c, roughness: 0.68, metalness: 0.35 }),
      metal: std(null, { color: 0x6a727a, roughness: 0.42, metalness: 0.72 }),
      white: std(null, { color: 0xd2d5d8, roughness: 0.72, metalness: 0.05 }),
      wood: std(null, { color: 0x6e5a41, roughness: 0.88, metalness: 0.02 }),
      copper: std(null, { color: 0x8a5e33, roughness: 0.46, metalness: 0.78 }),
      server: std(T.server, { roughness: 0.6, metalness: 0.4, normalStrength: 0.8 }),
      orange: std(null, { color: 0xb85c1e, roughness: 0.82 }),
      navy: std(null, { color: 0x2a3448, roughness: 0.9 }),
      redDark: std(null, { color: 0x30100e, roughness: 0.86 }),
      pdFloor: std(null, { color: 0x1c0806, roughness: 0.55, metalness: 0.1 }),
      lightPanel: new THREE.MeshBasicMaterial({ color: 0xd8e2ea }),
      screen: new THREE.MeshBasicMaterial({ color: 0x9fe0b2 }),
      trim: std(null, { color: 0x15171a, roughness: 0.62, metalness: 0.5 }),
      hazard: std(null, { color: 0xc9a13b, roughness: 0.7, metalness: 0.2 })
    };
    const buckets = new Map();
    function bucket(mat) {
      if (!buckets.has(mat)) buckets.set(mat, []);
      return buckets.get(mat);
    }

    const W = {
      lights: [],
      colliders: new Map(),
      doors: L.doors,
      interact: [],
      pickups: [],
      gasCells: new Set(),
      decalY: 0.02,
      mats,
      dynamic: [],
      tesla: null,
      pd: null,
      outside: null,
      spawn: {}
    };

    function blocksApproach(cell, x, z, hw, hd) {
      if (!cell) return false;
      const cx=S.worldX(cell.c),cz=S.worldZ(cell.r);
      return Object.keys(S.DIRS).some(side=>{
        if (!cell.open[side]) return false;
        const d=S.DIRS[side], normal=d.dc ? x-cx : z-cz, extent=d.dc ? hw : hd;
        const depth=normal*(d.dc||-d.dr);
        const lateral=d.dc ? z-cz : x-cx, width=d.dc ? hd : hw;
        return depth+extent>1.92 && depth-extent<4.41 && Math.abs(lateral)-width<1.30;
      });
    }
    function addClutter(mat,w,h,d,x,y,z,angle,cell){
      const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
      if(!blocksApproach(cell,x,z,(w*c+d*s)/2,(w*s+d*c)/2))
        addBox(mat,w,h,d,x,y,z,angle,true,cell);
    }
    function colList(c, r) {
      const k = S.key(c, r);
      if (!W.colliders.has(k)) W.colliders.set(k, []);
      return W.colliders.get(k);
    }
    const prototypes=new Map();
    function template(w,h,d){const id=w+'|'+h+'|'+d;if(!prototypes.has(id))prototypes.set(id,S.texturedBoxGeo(w,h,d,4));return prototypes.get(id);}
    let legacyAisles=null;
    function addBox(mat, w, h, d, x, y, z, ry, solid, cell) {
      if (solid) {
        const c=Math.abs(Math.cos(ry||0)),q=Math.abs(Math.sin(ry||0));
        const hw=(w*c+d*q)/2,hd=(w*q+d*c)/2;
        const cc = cell || { c: S.colOf(x), r: S.rowOf(z) };
        const box = S.aabb(x, z, hw, hd, y - h / 2, y + h / 2);
        if(legacyAisles && box.y0<1.78 && box.y1>.08){
          let segments=[box], cut=false;
          for(const lane of legacyAisles){
            segments=segments.flatMap(b=>{
              const x0=Math.max(b.x0,lane.x0),x1=Math.min(b.x1,lane.x1);
              const z0=Math.max(b.z0,lane.z0),z1=Math.min(b.z1,lane.z1);
              if(x0>=x1||z0>=z1)return [b];
              cut=true;
              return [
                {...b,x1:x0},{...b,x0:x1},
                {...b,x0,x1,z1:z0},{...b,x0,x1,z0:z1}
              ].filter(q=>q.x1-q.x0>.035&&q.z1-q.z0>.035);
            });
          }
          if(cut){
            // R5 seeds can assign perpendicular ports to a furnishing made for a
            // single approach. Cut a narrow physical aisle in the fixture, not
            // the wall or logical door; visible mesh and collision stay matched.
            for(const b of segments){
              colList(cc.c,cc.r).push(b);
              bucket(mat).push({geo:template(b.x1-b.x0,h,b.z1-b.z0),matrix:S.boxAt((b.x0+b.x1)/2,y,(b.z0+b.z1)/2)});
            }
            return;
          }
        }
        colList(cc.c, cc.r).push(box);
      }
      bucket(mat).push({ geo: template(w,h,d), matrix: S.boxAt(x,y,z,1,1,1,ry) });
    }
    W.addBox = addBox;

    let decalCount = 0;
    const decalGeo=new THREE.PlaneGeometry(1,1), decalMaterials=new Map();
    const transient=[];
    let recycle=0, building=true;
    function addDecal(texture, x, z, size, ry) {
      if(!decalMaterials.has(texture))decalMaterials.set(texture,
        new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
      const material=decalMaterials.get(texture);
      let p;
      if(!building&&transient.length===96){
        p=transient[recycle];
        recycle=(recycle+1)%transient.length;
        p.material=material;
      }else{
        p=new THREE.Mesh(decalGeo,material);
        if(!building)transient.push(p);
        scene.add(p);
      }
      p.scale.set(size,size,1);
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = ry || rng.range(0, 6.28);
      p.position.set(x, 0.02 + (decalCount++ % 40) * 0.0015, z);
      return p;
    }
    W.addDecal = addDecal;

    W.addPuddle = function (x, z, size) {
      const g = new THREE.PlaneGeometry(size, size * 0.92);
      const m = new THREE.MeshBasicMaterial({ map: T.sludge, transparent: true, depthWrite: false });
      const p = new THREE.Mesh(g, m);
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = rng.range(0, 6.28);
      p.position.set(x, W.decalY + 0.004, z);
      scene.add(p);
      return { mesh: p, x, z, size, t: rng.range(0, 6) };
    };
    W.removePuddle = function (p) {
      if (!p) return;
      if (p.mesh) { scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.mesh = null; }
    };
    W.isWalkable = function (x, z, r) {
      const cell = L.get(S.colOf(x), S.rowOf(z));
      if (!cell) return false;
      const boxes = W.collidersNear(x, z, 'facility');
      for (const b of boxes) {
        if (S.circleVsAabb(x, z, r || 0.4, b)) return false;
      }
      return true;
    };

    W.nearestSafeFacilityPosition=function(x,z){
      const cell=L.get(S.colOf(x),S.rowOf(z));
      if(!cell)return null;
      const cx=S.worldX(cell.c),cz=S.worldZ(cell.r);
      let best=null,dist=Infinity;
      const pit=S.r6HallHasPit?.(cell);
      for(let u=-3.5;u<=3.5;u+=.25)for(let v=-3.5;v<=3.5;v+=.25){
        const d=(x-cx-u)**2+(z-cz-v)**2;
        if(d>=dist)continue;
        const deck=(Math.abs(u)<=1.10&&(Math.abs(v)<=1.10||cell.open[v<0?'n':'s']))||
          (Math.abs(v)<=1.10&&cell.open[u<0?'w':'e']);
        if(pit&&!deck)continue;
        if(!W.isWalkable(cx+u,cz+v,.362))continue;
        best={x:cx+u,z:cz+v};dist=d;
      }
      return best;
    };

    function addSign(texture, x, y, z, ry, w, h) {
      const g = new THREE.PlaneGeometry(w || 2.2, h || 0.55);
      const m = new THREE.MeshBasicMaterial({ map: texture });
      const p = new THREE.Mesh(g, m);
      p.position.set(x, y, z);
      p.rotation.y = ry;
      scene.add(p);
      return p;
    }
    W.addSign = addSign;
    // Batch the backplates with each room. Handles reflect game and save state.
    const switches=[];
    const onLamp=new THREE.MeshBasicMaterial({color:0x66f7ac});
    const offLamp=new THREE.MeshBasicMaterial({color:0xff983c});
    const gripGeo=new THREE.BoxGeometry(.22,.078,.12);
    function control(x,y,z,angle,label,state){
      const sx=Math.sin(angle),sz=Math.cos(angle);
      const plate=(mat,w,h,d,v,depth)=>addBox(mat,w,h,d,x+sx*depth,y+v,z+sz*depth,angle);
      plate(mats.metal,.46,.56,.05,0,.03);
      plate(mats.trim,.27,.34,.04,-.04,.07);
      plate(mats.hazard,.33,.028,.02,-.24,.065);
      addSign(S.makeSignTex(label,'',{border:'#dfae5d'}),x+sx*.085,y+.19,z+sz*.085,angle,.42,.14);
      const mount=new THREE.Group(),grip=new THREE.Mesh(gripGeo,offLamp);
      mount.position.set(x+sx*.12,y-.04,z+sz*.12);mount.rotation.y=angle;
      mount.add(grip);scene.add(mount);
      switches.push({grip,state,last:null});
    }
    W.updateControls=(dt=1/60)=>{
      for(const sw of switches){
        const on=!!sw.state();
        if(sw.last===on)continue;
        sw.last=on;sw.grip.material=on?onLamp:offLamp;
        sw.grip.position.y=on?.105:-.105;
      }
      if(W.update914)W.update914(dt,game.s914);
    };

    function addPickup(id, x, y, z, area = game.area) {
      const mat = new THREE.SpriteMaterial({ map: game.ICONS[id + '_tex'] || game.ICONS['doc_tex'], transparent: true });
      const sp = new THREE.Sprite(mat);
      sp.scale.set(0.42, 0.42, 0.42);
      sp.position.set(x, y, z);
      scene.add(sp);
      const pk = { id, area, sprite: sp, x, y0: y, z, taken: false, t: rng.range(0, 6) };
      W.pickups.push(pk);
      return pk;
    }
    W.addPickup = addPickup;

    function addLight(color, intensity, dist, x, y, z) {
      const f={color,intensity,dist,x,y,z,zone:S.zoneOf(S.rowOf(z))};
      W.lights.push(f);
      return f;
    }

    function dynamicLight(color,intensity,dist,x,y,z) {
      const l=new THREE.PointLight(color,intensity,dist);
      l.position.set(x,y,z); scene.add(l); return l;
    }
    function corpse(x, z, mat, ry) {
      const id=mat===mats.navy?'escort':mat===mats.orange?'dclass':'researcher';
      const m=S.characters.create(id,Math.abs(Math.round((ry||0)*10))%2);
      m.userData.sceneRole='fallen-'+id;
      const h=m.userData;
      h.armL.rotation.set(.26,0,-.40);h.armR.rotation.set(-.22,0,.24);
      h.legL.rotation.z=.07;h.legR.rotation.z=-.14;h.head.rotation.z=.17;
      if(m.getObjectByName('contact-shadow'))m.remove(m.getObjectByName('contact-shadow'));
      m.position.set(x-.41*Math.sin(ry||0),.16,z-.41*Math.cos(ry||0));
      m.rotation.order='YXZ';m.rotation.y=ry||0;m.rotation.x=-Math.PI*.5;
      scene.add(m);
      addDecal(T.blood, x, z, rng.range(1.6, 2.6));
    }

    const zoneMats = {
      LCZ: { wall: mats.lczWall, floor: mats.lczFloor },
      CPA: { wall: mats.hczWall, floor: mats.hczFloor },
      HCZ: { wall: mats.hczWall, floor: mats.hczFloor },
      CPB: { wall: mats.hczWall, floor: mats.hczFloor },
      EZ: { wall: mats.ezWall, floor: mats.ezFloor },
      GATE: { wall: mats.ezWall, floor: mats.ezFloor }
    };

    function buildWallSide(cell, d, wallMat) {
      if(cell.span&&d==='e'&&cell.span.index<cell.span.length)return;
      const cx = S.worldX(cell.c), cz = S.worldZ(cell.r);
      const zc = d === 'n' ? cz - CELL / 2 : cz + CELL / 2;
      const xc = d === 'e' ? cx + CELL / 2 : cx - CELL / 2;
      const horiz = (d === 'n' || d === 's');
      if (!cell.open[d]) {
        if (horiz) addBox(wallMat, CELL + WT, H, WT, cx, H / 2, zc, 0, true, cell);
        else addBox(wallMat, WT, H, CELL + WT, xc, H / 2, cz, 0, true, cell);
      } else {
        const segLen = (CELL - GAP) / 2;
        const off = GAP / 2 + segLen / 2;
        if (horiz) {
          addBox(wallMat, segLen + WT, H, WT, cx - off, H / 2, zc, 0, true, cell);
          addBox(wallMat, segLen + WT, H, WT, cx + off, H / 2, zc, 0, true, cell);
          addBox(wallMat, GAP + 0.2, H - 3, WT, cx, 3 + (H - 3) / 2, zc, 0, false, cell);
        } else {
          addBox(wallMat, WT, H, segLen + WT, xc, H / 2, cz - off, 0, true, cell);
          addBox(wallMat, WT, H, segLen + WT, xc, H / 2, cz + off, 0, true, cell);
          addBox(wallMat, WT, H - 3, GAP + 0.2, xc, 3 + (H - 3) / 2, cz, 0, false, cell);
        }
      }
    }

    // R9 transit modules. The clear cross at the centre is shared by every
    // form, including elbows. Full-height corner cores hide the service voids.
    const riser = new THREE.CylinderGeometry(.27,.27,H,12,1,true);
    const cuff = new THREE.CylinderGeometry(.319,.319,.12,12);
    const tunnelBrace = template(.24,1.17,.28);
    const transit = cell => L.revision>=9 && !cell.special && !cell.sideType && !cell.hallType;
    // The long gallery is one continuous aisle. Only its two ends use
    // door geometry. Interior seams are open across the entire walking lane.
    function gallery(cell,zm,x,z) {
      const heavy=cell.zone==='HCZ',office=cell.zone==='EZ';
      const stripe=heavy?mats.hazard:office?mats.navy:mats.orange;
      const {index,length}=cell.span;
      const bay=(mat,w,h,d,u,y,v,solid=false)=>addBox(mat,w,h,d,x+u,y,z+v,0,solid,cell);
      const tubeAt=(geo,mat,u,y,v)=>bucket(mat).push({geo,matrix:S.boxAt(x+u,y,z+v)});
      const end=index===1||index===length;
      const low=['minimal','low'].includes(S.fx.quality);
      for(const sign of [-1,1]){
        bay(zm.wall,8,H,.28,0,2,sign*2.04,true);
        bay(mats.trim,8,.21,.08,0,.105,sign*1.86);
        bay(stripe,8,office?.48:.115,0.04,0,office?.45:1.13,sign*1.87);
        bay(mats.metal,8,.075,.075,0,.81,sign*1.84);
        bay(mats.dark,8,.19,.42,0,3.43,sign*1.49);
        tubeAt(pipe,heavy?mats.metal:mats.trim,0,3.18,sign*1.55);
        if(!low)tubeAt(returnPipe,mats.copper,0,3.1,sign*1.37);
        for(const u of [-2,2]){
          const v=sign*1.84;
          bay(mats.trim,.23,3.16,.12,u,1.58,v);
          bay(mats.metal,.12,3.07,.13,u,1.54,v);
          bay(mats.dark,.21,.19,1.12,u,3.23,sign*.99);
          const matrix=new THREE.Matrix4().makeRotationX(-sign*Math.PI/4);
          matrix.setPosition(x+u,2.97,z+sign*1.42);
          bucket(mats.metal).push({geo:template(.23,.14,1.22),matrix});
          if(!low)tubeAt(collar,stripe,u,3.18,sign*1.55);
          bay(stripe,.17,.014,.32,u,.01,sign*.93);
        }
        bay(heavy?mats.trim:stripe,8,.009,heavy?.25:.045,0,.006,sign*1.1);
        if(office){
          bay(mats.navy,3.5,1.62,.065,0,1.86,sign*1.85);
          for(const u of [-1.13,0,1.13])bay(mats.server,1.07,1.4,.064,u,1.86,sign*1.78);
          for(let j=0;j<7;j++)bay(mats.metal,3.4,.045,.105,0,2.52-j*.108,sign*1.72);
          bay(mats.wood,3.6,.084,.16,0,1.07,sign*1.78);
        }else if(heavy){
          for(const h of [1.46,1.84,2.22])tubeAt(pipe,mats.metal,0,h,sign*1.77);
          for(const u of [-3,0,3])bay(mats.trim,.13,1.04,.28,u,1.86,sign*1.76);
        }else{
          bay(mats.dark,2.84,.57,.05,0,2.49,sign*1.86);
          for(let i=0;i<6;i++)bay(mats.metal,2.72,.035,.067,0,2.29+i*.08,sign*1.81);
          if(sign===1) addSign(S.makeSignTex('轻收容区','LCZ  /  '+String(cell.r+1).padStart(2,'0'),{border:'#db7132'}),x,1.67,z+1.8,Math.PI,1.39,.49);
        }
      }
      for(const u of [-2,2])bay(mats.dark,.23,.14,1.55,u,3.25,0);
      // Lit sections alternate with red inspection bays. Keep the far
      // doorway legible without another dynamic light per fixture.
      const lamp=end?mats.lightPanel:galleryRed;
      bay(mats.trim,2.53,.17,.66,0,3.47,0);
      for(const s of [-1,1])tubeAt(tube,lamp,0,3.34,s*.17);
      for(const u of [-1.02,1.02])bay(mats.metal,.11,.32,.64,u,3.39,0);
      addLight(end?(heavy?0xb7cce9:office?0xffedce:0xdbf3ff):0xff633b,end?1.03:.68,7.8,x,3.18,z);
    }
    const galleryRed=new THREE.MeshBasicMaterial({color:0xff6949});
    function buildTransit(cell,zm,cx,cz,opens) {
      const heavy=cell.zone==='HCZ', admin=cell.zone==='EZ';
      const band=heavy?mats.hazard:admin?mats.navy:mats.orange;
      // Vary the usable floor area with the number of branches. Each profile
      // leaves at least 1.86 m each side for door readers, loot and walking.
      const radius=opens===4?2.36:opens===3?2.08:1.9;
      const width=3.81-radius, mid=radius+width/2;
      for (const sx of [-1,1]) for (const sz of [-1,1]) {
        const x=cx+mid*sx,z=cz+mid*sz;
        addBox(heavy?mats.dark:zm.wall,width,H,width,x,2,z,0,true,cell);
        if (heavy) {
          // Boilers and flanges stand just proud of the ribbed concrete piers.
          const px=cx+radius*sx,pz=cz+radius*sz;
          bucket(mats.metal).push({geo:riser,matrix:S.boxAt(px,2,pz)});
          colList(cell.c,cell.r).push(S.aabb(px,pz,.27,.27,0,H));
          for (const y of [.26,1.34,2.92,3.46])
            bucket(y===1.34?mats.hazard:mats.trim).push({geo:cuff,matrix:S.boxAt(px,y,pz)});
        } else {
          addBox(mats.trim,width+.048,.24,width+.048,x,.12,z);
          if (admin) addBox(band,width+.025,.5,width+.025,x,.47,z);
          addBox(mats.dark,width+.085,.21,width+.085,x,3.05,z);
          if(!admin) addBox(mats.lightPanel,.088,.73,.088,cx+sx*radius,2.21,cz+sz*radius);
        }
      }
      for (const [side,{dc,dr}] of Object.entries(S.DIRS)) {
        const yaw=Math.atan2(-dc,dr);
        const face=(mat,u,y,v,w,h,d,solid=false)=>
          addBox(mat,w,h,d,cx+dr*u+dc*v,y,cz+dc*u-dr*v,yaw,solid,cell);
        if (!cell.open[side]) {
          // A shuttered return in LCZ, an exhaust bank in HCZ or a recessed
          // glazed office in EZ. Keep a deep alcove on the far wall of ends.
          const inset=opens===1||admin?3.71:heavy?2.85:2.34;
          face(zm.wall,0,2,(inset+3.9)/2,radius*2,H,3.9-inset,true);
          face(mats.trim,0,.13,inset-.035,radius*2,.26,.07);
          if (admin) {
            face(mats.navy,0,1.84,3.63,3.6,1.71,.14);
            for(const u of [-1.1,0,1.1]) face(mats.screen,u,1.84,3.53,1.02,1.48,.06);
            for(let i=0;i<6;i++) face(mats.metal,0,2.5-i*.12,3.46,3.35,.052,.10);
            face(mats.wood,0,.95,3.4,3.68,.11,.63);
            face(mats.dark,0,.45,3.48,3.42,.9,.46,true);
          } else {
            face(mats.trim,0,1.87,inset-.045,3.42,2.85,.09);
            for(let i=0;i<10;i++) face(heavy?mats.dark:mats.metal,0,.62+i*.27,inset-.11,3.23,.22,.08);
            for(const u of [-1.22,1.22]) face(band,u,1.89,inset-.17,.085,2.8,.08);
            face(mats.lightPanel,0,3.32,inset-.15,1.46,.055,.18);
          }
          continue;
        }
        if (admin) {
          // Timber ceiling baffles and deep blue skirting mark the office wing.
          for(let i=0;i<5;i++) face(mats.wood,0,3.66,1.56+i*.40,3.04,.68,.12);
          for(const u of [-1.20,1.20]) face(mats.lightPanel,u,3.3,2.36,.073,.08,1.84);
        } else {
          // An overhead compression frame, with angled shoulders. All sloping
          // geometry sits entirely above player and interaction rays.
          const v=radius+.23;
          face(mats.dark,0,3.56,v,radius*2,.86,.32);
          for(const sign of [-1,1]) {
            const u=sign*(radius-.42);
            const matrix=S.boxAt(cx+dr*u+dc*v,2.85,cz+dc*u-dr*v,1,1,1,yaw);
            matrix.multiply(new THREE.Matrix4().makeRotationZ(sign*Math.PI/4));
            bucket(heavy?mats.hazard:mats.white).push({geo:tunnelBrace,matrix});
          }
          face(band,0,3.18,v-.175,1.83,.075,.035);
          if (heavy) {
            face(mats.trim,0,.007,1.55,2.35,.012,.55);
            for(let i=-5;i<=5;i++) face(mats.metal,i*.22,.018,1.55,.126,.014,.55);
          }
        }
        // Lane paint joins each threshold to its corresponding hub edge.
        if (!heavy) for(const u of [-.86,.86]) face(band,u,.012,1.404,.052,.01,1.14);
      }
    }

    const conduit = (radius, length) => new THREE.CylinderGeometry(radius,radius,length,8,1,true).rotateZ(Math.PI/2);
    const tube = conduit(.048,1.94), pipe = conduit(.105,CELL), returnPipe = conduit(.052,CELL);
    const collar = new THREE.CylinderGeometry(.13,.13,.115,8).rotateZ(Math.PI/2);
    for (const cell of L.cells.values()) {
      const zm = zoneMats[cell.zone];
      const cx = S.worldX(cell.c), cz = S.worldZ(cell.r);
      if(!S.r6HallHasPit?.(cell))addBox(zm.floor, CELL + WT, 0.3, CELL + WT, cx, -0.15, cz, 0, false, cell);
      addBox(mats.ceil, CELL + WT, 0.3, CELL + WT, cx, H + 0.15, cz, 0, false, cell);
      if(cell.span){
        gallery(cell,zm,cx,cz);
        buildWallSide(cell,'e',zm.wall);
        buildWallSide(cell,'n',zm.wall);
        if(!L.get(cell.c,cell.r-1))buildWallSide(cell,'s',zm.wall);
        continue;
      }
      const fixtures={LCZ:[0xddedff,.72],CPA:[0xf0ac74,.58],HCZ:[0x9dc8e7,.54],CPB:[0x90b3ed,.51],EZ:[0xdcf4cc,.83],GATE:[0xece8c9,.81]};
      const [cTint,cIntensity]=fixtures[cell.zone]||fixtures.LCZ;
      addLight(cTint,cIntensity,9.5,cx,H-.26,cz);
      // Suspended twin-tube fixture with open guard bars and end caps.
      addBox(mats.dark, 2.12, .15, .62, cx, H-.18, cz);
      for (const side of [-1,1]) {
        addBox(mats.metal, .08,.25,.64, cx + side, H-.22, cz);
        addBox(mats.metal, .045,.16,.36, cx + side*.81, H-.08, cz);
        bucket(mats.lightPanel).push({geo:tube,matrix:S.boxAt(cx,H-.279,cz+side*.14)});
      }
      for (const offset of [-.79,0,.79]) addBox(mats.trim,.024,.026,.61,cx+offset,H-.339,cz);

      for (const d of ['n', 'e']) {
        const dd = S.DIRS[d];
        buildWallSide(cell, d, zm.wall);
        const nb = L.get(cell.c + dd.dc, cell.r + dd.dr);
        if (nb && nb.zone !== cell.zone && cell.open[d]) { }
      }
      for (const d of ['s', 'w']) {
        const dd = S.DIRS[d];
        const nb = L.get(cell.c + dd.dc, cell.r + dd.dr);
        if (!nb) buildWallSide(cell, d, zm.wall);
      }

      let opens = 0;
      for (const d in S.DIRS) if (cell.open[d]) opens++;
      if (transit(cell)) buildTransit(cell,zm,cx,cz,opens);
      else if (!cell.special && !cell.sideType && !cell.hallType && opens >= 2) {
        for (const d in S.DIRS) {
          if (cell.open[d]) continue;
          if (d === 'n') addBox(zm.wall, CELL, H, WT, cx, H / 2, cz - INSET - WT / 2, 0, true, cell);
          if (d === 's') addBox(zm.wall, CELL, H, WT, cx, H / 2, cz + INSET + WT / 2, 0, true, cell);
          if (d === 'e') addBox(zm.wall, WT, H, CELL, cx + INSET + WT / 2, H / 2, cz, 0, true, cell);
          if (d === 'w') addBox(zm.wall, WT, H, CELL, cx - INSET - WT / 2, H / 2, cz, 0, true, cell);
        }
        if (cell.zone === 'HCZ' && rng.chance(0.5))
          addBox(mats.metal, 0.25, 0.25, CELL, cx + rng.range(-1.2, 1.2), H - 0.4, cz, 0, false, cell);
        if (rng.chance(0.12))
          addClutter(mats.dark, 0.9, 0.9, 0.9, cx + rng.range(-1, 1), 0.45, cz + rng.range(-1, 1), rng.range(0, 3), cell);
        if (rng.chance(0.1)) addDecal(T.blood, cx + rng.range(-1.5, 1.5), cz + rng.range(-1.5, 1.5), rng.range(0.8, 1.6));
      } else if (!cell.special && !cell.sideType && !cell.hallType && opens === 1 && rng.chance(0.7)) {
        addClutter(mats.dark, 1.2, 1.0, 0.8, cx + rng.range(-2.4, 2.4), 0.5, cz + rng.range(-2.4, 2.4), rng.range(0, 3), cell);
        if (rng.chance(0.5)) addClutter(mats.dark, 0.8, 0.7, 0.6, cx + rng.range(-2.4, 2.4), 0.35, cz + rng.range(-2.4, 2.4), rng.range(0, 3), cell);
      }
      if (!transit(cell) && !cell.special && !cell.sideType && !cell.hallType && rng.chance(0.1)) {
        const side = rng.pick(['n', 's', 'e', 'w']);
        if (!cell.open[side]) {
          const inn = (opens >= 2) ? INSET : CELL / 2 - 0.25;
          if (side === 'n') addSign(T.poster, cx + rng.range(-2, 2), 2, cz - inn + 0.03, 0, 1.6, 0.8);
          if (side === 's') addSign(T.poster, cx + rng.range(-2, 2), 2, cz + inn - 0.03, Math.PI, 1.6, 0.8);
          if (side === 'e') addSign(T.poster, cx + inn - 0.03, 2, cz + rng.range(-2, 2), -Math.PI / 2, 1.6, 0.8);
          if (side === 'w') addSign(T.poster, cx - inn + 0.03, 2, cz + rng.range(-2, 2), Math.PI / 2, 1.6, 0.8);
        }
      }
    }


    /* ---------------- 建筑细节：踢脚线 / 顶角线 / 管线 / 通风口 / 杂物 ---------------- */
    function trimPiece(cx, cz, alongX, len, y, h, t, mat) {
      const w = alongX ? len : t;
      const d = alongX ? t : len;
      bucket(mat || mats.trim).push({ geo: template(w,h,d), matrix: S.boxAt(cx, y, cz) });
    }
    const inner = CELL / 2 - WT / 2;       // 墙内表面到格心
    const gapHalf = GAP / 2;
    const segLen = (CELL - GAP) / 2;
    for (const cell of L.cells.values()) {
      const cx = S.worldX(cell.c), cz = S.worldZ(cell.r);
      const opens = Object.values(cell.open).filter(Boolean).length;
      const recessed = !transit(cell) && !cell.special && !cell.sideType && !cell.hallType && opens >= 2;
      for (const d of ['n', 's', 'e', 'w']) {
        const dd = S.DIRS[d];
        const nb = L.get(cell.c + dd.dc, cell.r + dd.dr);
        const open = cell.open[d] && nb;
        const horiz = (d === 'n' || d === 's');
        const face = (recessed && !open ? INSET : inner) - 0.035;
        const px = d === 'e' ? cx + face : d === 'w' ? cx - face : cx;
        const pz = d === 'n' ? cz - face : d === 's' ? cz + face : cz;
        if (transit(cell) && !open) continue;
        if(cell.span&&((d==='e'&&cell.span.index<cell.span.length)||(d==='w'&&cell.span.index>1)))continue;
        const spans = open
          ? [[-1, -gapHalf - segLen / 2, segLen], [1, gapHalf + segLen / 2, segLen]]
          : [[0, 0, CELL]];
        for (const sp of spans) {
          const ox = horiz ? sp[1] : 0, oz = horiz ? 0 : sp[1];
          trimPiece(px + ox, pz + oz, horiz, sp[2], 0.09, 0.18, 0.07);
          trimPiece(px + ox, pz + oz, horiz, sp[2], H - 0.09, 0.1, 0.05, mats.dark);
        }
        // 门框：门洞两侧的金属包边
        if (open) {
          for (const sgn of [-1, 1]) {
            const dxx = horiz ? sgn * gapHalf : 0;
            const dzz = horiz ? 0 : sgn * gapHalf;
            bucket(mats.metal).push({
              geo: S.texturedBoxGeo(horiz ? 0.12 : 0.26, 3.1, horiz ? 0.26 : 0.12, 6),
              matrix: S.boxAt(px + dxx, 1.55, pz + dzz)
            });
          }
          const route=routes?.get(cell)?.[d];
          if (!cell.special && !cell.sideType && (route || !cell.hallType)) {
            const axis = horiz ? 0 : Math.PI / 2;
            const outward = d === 'e' || d === 's' ? 1 : -1;
            const head = (mat,u,y,v,w,h,depth) => addBox(mat,w,h,depth,
              px + (horiz ? u : -outward*v), y, pz + (horiz ? -outward*v : u), axis);
            const y=cell.hallType==='room3tunnel' ? 2.15 :
              ['lockroom','room2doors'].includes(cell.hallType) ? 2.54 : routes ? 2.82 : 3.27;
            head(mats.trim,0,y,.17,route?2.34:1.82,.5,.15);
            const facing = {n:0,s:Math.PI,e:-Math.PI/2,w:Math.PI/2}[d];
            bucket(plates.material).push({
              geo:plates.geometry.get(route) || plates.geometry.get(nb),
              matrix:S.boxAt(px-dd.dc*.25,y,pz+dd.dr*.25,1,1,1,facing)
            });
            for (const side of [-1,1]) {
              head(mats.metal,side*1.12,3.2,.16,.35,.23,.12);
              head(mats.lightPanel,side*1.12,3.18,.223,.22,.06,.015);
              if(cell.hallType)continue;
              // Pair of guide lines stop short of every threshold.
              head(mats.hazard,side*.86,.005,.96,.052,.008,1.46);
              head(mats.hazard,side*.75,.005,1.71,.272,.008,.052);
            }
          }
          // 门楣上方的加固梁
          bucket(mats.dark).push({
            geo: S.texturedBoxGeo(horiz ? GAP + 1.1 : 0.3, 0.22, horiz ? 0.3 : GAP + 1.1, 6),
            matrix: S.boxAt(px, 3.18, pz)
          });
        }
        // 墙面通风口
        if (!open && rng.chance(0.12)) {
          const vy = 2.75;
          const vx = horiz ? px + rng.range(-2, 2) : px;
          const vz = horiz ? pz : pz + rng.range(-2, 2);
          bucket(mats.dark).push({
            geo: S.texturedBoxGeo(horiz ? 0.9 : 0.05, 0.5, horiz ? 0.05 : 0.9, 3),
            matrix: S.boxAt(vx, vy, vz)
          });
          for (let i = 0; i < 5; i++) {
            bucket(mats.metal).push({
              geo: S.texturedBoxGeo(horiz ? 0.82 : 0.02, 0.03, horiz ? 0.02 : 0.82, 2),
              matrix: S.boxAt(vx, vy - 0.18 + i * 0.09, vz)
            });
          }
        }
      }

      // Route pipes on the room-facing side of the actual wall, including
      // recessed corridors. Formerly these were hidden behind the inset.
      if (recessed && rng.chance(.55)) {
        const preferred = rng.chance(.5) ? 'n' : 'e';
        const side = !cell.open[preferred] ? preferred : Object.keys(cell.open).find(d=>!cell.open[d]);
        if (side) {
          const dir = S.DIRS[side];
          const alongX = !dir.dc;
          const place = (geo,mat,u,y,depth) => {
            const x = cx + dir.dc*(INSET-depth) + (alongX ? u : 0);
            const z = cz - dir.dr*(INSET-depth) + (alongX ? 0 : u);
            bucket(mat).push({geo,matrix:S.boxAt(x,y,z,1,1,1,alongX ? 0 : Math.PI/2)});
          };
          place(pipe,mats.metal,0,3.31,.24);
          place(returnPipe,mats.copper,0,3.10,.24);
          for (const u of [-3.15,-1.15,1.15,3.15]) {
            place(template(.115,.61,.08),mats.dark,u,3.23,.04);
            place(template(.085,.072,.37),mats.metal,u,2.978,.185);
            place(collar,mats.hazard,u,3.31,.24);
          }
        }
      }
      // 杂物：靠墙摆放，绝不影响通行
      if (recessed) {
        const r = rng.next();
        const sides = ['n', 's', 'e', 'w'].filter((d) => !cell.open[d]);
        const side = sides.length ? sides[Math.floor(rng.next() * sides.length)] : null;
        if (side && r < 0.34) {
          const horiz = side === 'n' || side === 's';
          const sgn = side === 's' || side === 'e' ? 1 : -1;
          const off = inner - 0.55;
          const baseX = cx + (horiz ? rng.range(-2.4, 2.4) : sgn * off);
          const baseZ = cz + (horiz ? sgn * off : rng.range(-2.4, 2.4));
          if (r < 0.12) {
            // 储物柜
            const locker = new THREE.Group();
            locker.add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.0, 0.46), mats.metal));
            for (const yy of [-0.8, -0.55, 0.05, 0.75]) {
              const vent = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.02), mats.dark);
              vent.position.set(0, yy, 0.24);
              locker.add(vent);
            }
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), mats.dark);
            handle.position.set(0.33, 0, 0.26);
            locker.add(handle);
            addModel(locker, baseX, 1.0, baseZ, Math.atan2(cx - baseX, cz - baseZ), 0.9, 0.55);
          } else if (r < 0.22) {
            addModel(S.models.makeBarrel(mats), baseX, 0, baseZ, 0, 0.7);
          } else if (r < 0.3) {
            addModel(S.models.makeCrate(mats, 1), baseX, 0, baseZ, rng.range(0, 3), 0.95);
            if (rng.chance(0.5)) addModel(S.models.makeCrate(mats, 0.7), baseX + 0.2, 0.8, baseZ + 0.1, rng.range(0, 3), 0);
          } else {
            addModel(S.models.makeChair(mats), baseX, 0, baseZ, rng.range(0, 6), 0.45);
          }
        }
        // 墙面灭火器
        if (side && r > 0.34 && r < 0.42) {
          const horiz = side === 'n' || side === 's';
          const sgn = side === 's' || side === 'e' ? 1 : -1;
          const px = cx + (horiz ? rng.range(-2, 2) : sgn * (inner - 0.12));
          const pz = cz + (horiz ? sgn * (inner - 0.12) : rng.range(-2, 2));
          const ext = new THREE.Group();
          ext.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 10), mats.redDark));
          ext.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8), mats.dark));
          ext.children[1].position.y = 0.3;
          addModel(ext, px, 1.15, pz, 0, 0.25);
        }
      }
    }

    /* addModel：把一个临时模型烘焙进静态合并桶（保持低 draw call） */
    function addModel(g, x, y, z, ry, solidR) {
      const cell=L.get(S.colOf(x),S.rowOf(z));
      if(solidR&&blocksApproach(cell,x,z,solidR,solidR))return;
      g.position.set(x, y, z);
      g.rotation.y = ry || 0;
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (!o.isMesh) return;
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        const geo = o.geometry.clone();
        bucket(mat).push({ geo: geo, matrix: o.matrixWorld.clone() });
      });
      if (solidR) W.colliders.get(S.key(S.colOf(x), S.rowOf(z))).push(S.aabb(x, z, solidR, solidR, 0, 3));
    }

    const hazardTex = (function () {
      const c = S.fx.cv(128, 32), x = c.getContext('2d');
      x.fillStyle = '#111';
      x.fillRect(0, 0, 128, 32);
      x.fillStyle = '#c9a13b';
      for (let i = -32; i < 160; i += 32) {
        x.beginPath();
        x.moveTo(i, 32); x.lineTo(i + 16, 32); x.lineTo(i + 32, 0); x.lineTo(i + 16, 0);
        x.closePath(); x.fill();
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    })();

    // Project a continuous steel skin across the pressed ribs and latch rail.
    // The moving faces stay inside the split pocket of the 40 cm wall.
    function pressLeaf(big){
      const list=[];
      function rib(w,h,d,x,y,z){
        list.push({geo:new THREE.BoxGeometry(w,h,d),matrix:S.boxAt(x,y,z)});
      }
      rib(GAP/2,3,.18,0,0,0);
      for(const face of [-1,1]){
        for(const end of [-1,1]){
          rib(.067,2.95,.045,end*.591,0,face*.11);
          rib(1.12,.055,.038,0,end*1.39,face*.109);
          const y=end*.87;
          // Stiffeners and narrow inspection louvers above and below the band.
          for(const sign of [-1,1])
            rib(1,.044,.056,0,y+sign*.36,face*.11);
          if(big){
            for(const sign of [-1,1])rib(.06,.65,.062,sign*.31,y,face*.118);
          }else {
            for(let i=-1;i<=1;i++)rib(.58,.048,.035,0,y+i*.091,face*.105);
          }
        }
        rib(1.19,.5,.042,0,.093,face*.104);
        for(const y of [-.185,.371])rib(1.18,.03,.046,0,y,face*.119);
      }
      const geo=S.mergeGeos(list);
      const {position,uv,normal}=geo.attributes;
      for(let i=0;i<position.count;i++){
        if(Math.abs(normal.getZ(i))>.8)uv.setXY(i,position.getX(i)/(GAP/2)+.5,position.getY(i)/3+.5);
        else uv.setXY(i,.005,.005);
      }
      return geo;
    }
    const leaves=[pressLeaf(false),pressLeaf(true)];
    const finishes=[T.door,T.doorBig].map(map=>std(map,{roughness:.55,metalness:.55,normalStrength:1.2}));
    const bandGeo=new THREE.PlaneGeometry(GAP,.28);
    const bandMat=new THREE.MeshBasicMaterial({map:hazardTex});
    const ledGeo=new THREE.BoxGeometry(.17,.062,.018);
    const pairedLights=S.mergeGeos([-1,1].flatMap(side=>[
      {geo:ledGeo,matrix:S.boxAt(0,0,side*.461)},
      {geo:new THREE.BoxGeometry(.042,.53,.012),matrix:S.boxAt(-.188,-.1,side*.323)}
    ]));
    const accessLabels=new Map();
    function accessPlate(level){
      if(!accessLabels.has(level)){
        const map=S.makeSignTex(level?'L'+level+'  /  CARD':'OPEN','',{border:'#91b2b8'});
        accessLabels.set(level,new THREE.MeshBasicMaterial({map}));
      }
      return accessLabels.get(level);
    }
    const plateGeo=new THREE.PlaneGeometry(.354,.122);
    for (const door of L.doors) {
      const cell = L.get(door.c, door.r);
      const cx = S.worldX(door.c), cz = S.worldZ(door.r);
      const horiz = (door.side === 'n' || door.side === 's');
      const x = horiz ? cx : (door.side === 'e' ? cx + CELL / 2 : cx - CELL / 2);
      const z = horiz ? (door.side === 'n' ? cz - CELL / 2 : cz + CELL / 2) : cz;
      const texMat=finishes[door.big?1:0],panelGeo=leaves[door.big?1:0];
      const p1=new THREE.Mesh(panelGeo,texMat);
      const p2=new THREE.Mesh(panelGeo,texMat);
      p1.castShadow=p2.castShadow=['high','ultra'].includes(S.fx.quality);
      p1.receiveShadow=p2.receiveShadow=p1.castShadow;
      const grp = new THREE.Group();
      grp.add(p1); grp.add(p2);
      grp.position.set(x, 1.5, z);
      if (!horiz) grp.rotation.y = Math.PI / 2;
      scene.add(grp);
      // Batch fixed hardware with the surrounding room. Readers sit on the
      // two exposed faces of the jamb, with a shared per-door LED state.
      const hardware=(mat,u,y,v,w,h,d)=>addBox(mat,w,h,d,
        x+(horiz?u:v),y,z+(horiz?v:u),horiz?0:Math.PI/2,false,cell);
      const jamb=GAP/2+.2;
      for(const side of [-1,1]){
        hardware(mats.dark,side*jamb,H/2,0,.5,H,.6);
        hardware(mats.metal,side*jamb,.18,0,.54,.36,.64);
        hardware(mats.metal,side*jamb,2.91,0,.54,.16,.65);
        hardware(mats.metal,jamb,1.32,side*.35,.34,.54,.105);
        hardware(mats.trim,jamb,1.32,side*.418,.27,.46,.055);
        hardware(mats.dark,jamb,1.22,side*.454,.222,.12,.025);
        if(door.level){
          hardware(mats.metal,jamb,1.226,side*.471,.212,.024,.025);
        }else{
          hardware(mats.hazard,jamb,1.216,side*.48,.138,.097,.043);
        }
        hardware(mats.dark,jamb,1.71,side*.34,.398,.17,.062);
        const facing=(horiz?0:Math.PI/2)+(side<0?Math.PI:0);
        bucket(accessPlate(door.level)).push({
          geo:plateGeo,matrix:S.boxAt(x+(horiz?jamb:side*.379),1.71,z+(horiz?side*.379:jamb),1,1,1,facing)
        });
        hardware(mats.trim,-jamb,1.55,side*.322,.21,2.26,.05);
        for(const y of [.64,1.58,2.32])
          hardware(door.big?mats.orange:mats.metal,-jamb,y,side*.357,.258,.154,.066);
        hardware(mats.trim,0,.009,side*.171,GAP,.016,.078);
      }
      hardware(mats.metal,0,3.08,0,GAP+.9,.16,.34);
      const ledMat=new THREE.MeshBasicMaterial({color:0x4dff88});
      const led=new THREE.Mesh(pairedLights,ledMat);
      led.rotation.y=horiz?0:Math.PI/2;
      led.position.set(x+(horiz?jamb:0),1.43,z+(horiz?0:jamb));
      scene.add(led);
      door.ledMat = ledMat;
      if (door.level > 0) {
        for(const side of [-1,1]) {
          const matrix=S.boxAt(x+(horiz?0:side*.54),.026,z+(horiz?side*.54:0),1,1,1,horiz?0:Math.PI/2);
          matrix.multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2));
          bucket(bandMat).push({geo:bandGeo,matrix});
        }
      }
      door.readerMesh=led;
      door.grp = grp; door.p1 = p1; door.p2 = p2; door.horiz = horiz;
      door.x = x; door.z = z;
      door.aabb = horiz ? S.aabb(x, z, GAP / 2 + 0.2, 0.3, 0, 3) : S.aabb(x, z, 0.3, GAP / 2 + 0.2, 0, 3);
      W.interact.push({
        door,
        x, z, y: 1.4, r: 2.2,
        readers: [-1,1].map(side=>({
          x:x+(horiz?jamb:side*.425), z:z+(horiz?side*.425:jamb), side
        })),
        hint: () => {
          if (door.broken) return '门已损坏 · 通道开放';
          if (door.locked) return '控制失效 · 无法开启';
          const seal=game.checkpointReason(door);if(!door.open&&seal)return seal;
          if (!door.open&&door.level>game.inv.maxKeyLevel()) return '[E] 刷卡 · 需要 ' + door.level + ' 级钥匙卡';
          return door.open ? '[E] 关闭闸门' : door.level ? '[E] 刷卡开启闸门' : '[E] 开启闸门';
        },
        action: () => game.tryDoor(door)
      });
    }
    W.updateDoor = function (door) {
      const slide = (GAP / 2) * door.amount;
      door.p1.position.x = -GAP / 4 - slide * 0.98 + 0.045;
      door.p2.position.x = GAP / 4 + slide * 0.98 - 0.045;
      if (door.ledMat) {
        const unlocked = !door.locked && !door.broken;
        door.ledMat.color.setHex(door.broken ? 0x552211 : unlocked ? (door.open ? 0x4dff88 : door.level ? 0xffad32 : 0x67dbed) : 0xff3b28);
      }
    };
    for (const d of L.doors) W.updateDoor(d);

    const SB = {};
    SB.chamber173 = function (cell, cx, cz) {
      addBox(mats.dark, 1.1, H, 1.1, cx - 3.4, H / 2, cz - 3.4, 0, true, cell);
      addBox(mats.dark, 1.1, H, 1.1, cx + 3.4, H / 2, cz - 3.4, 0, true, cell);
      addBox(mats.dark, 1.1, H, 1.1, cx - 3.4, H / 2, cz + 3.4, 0, true, cell);
      addBox(mats.dark, 1.1, H, 1.1, cx + 3.4, H / 2, cz + 3.4, 0, true, cell);
      const wg = new THREE.PlaneGeometry(3.4, 1.1);
      const wm = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: 0x3c4854 }));
      wm.position.set(cx, 2.9, cz + CELL / 2 - 0.22);
      wm.rotation.y = Math.PI;
      scene.add(wm);
      addSign(S.makeSignTex('SCP-173', '收容间 · EUCLID', { border: '#c33' }), cx - 2.8, 2.5, cz + CELL / 2 - 0.22, Math.PI, 2, 0.5);
      const amber=new THREE.MeshBasicMaterial({color:0xb98e4d});
      const plate=S.fx.std({color:0x3c4a4e,roughness:.59,metalness:.5});
      for(const side of [-1,1]){
        for(let y=.35;y<3.65;y+=.28)addBox(plate,.08,.036,2.5,cx+side*3.69,y,cz-.44,0,false,cell);
        addBox(amber,.040,.030,3.8,cx+side*1.55,.021,cz-.58,0,false,cell);
        addBox(mats.dark,.35,.18,.43,cx+side*.93,3.58,cz-.44,0,false,cell);
        addBox(side===1?amber:mats.screen,.18,.065,.26,cx+side*.93,3.476,cz-.44,0,false,cell);
      }
      for(let i=0;i<9;i++)addBox(amber,.19,.028,.11,cx+(i-4)*.26,.018,cz+1.22,.16,false,cell);
      addSign(S.makeSignTex('双人互视','保持最少一人观察',{border:'#d1a457'}),cx,2.68,cz-3.77,0,1.76,.42);
      addLight(0xfff2dd, 0.9, 11, cx, H - 0.6, cz);
      W.spawn.p173 = { x: cx, z: cz - 1.2 };
      W.spawn.chamber = { x: cx, z: cz + 2.6 };
    };
    SB.checkpoint = function (cell, cx, cz) {
      if(L.revision>=10){
        const box=(mat,x,y,z,w,h,d,solid=false)=>addBox(mat,w,h,d,cx+x,y,cz+z,0,solid,cell);
        for(const side of [-1,1]){
          // Armoured guard booths with narrow illuminated sight lines.
          box(mats.navy,3.1*side,1.88,0,1.32,3.76,4.7,true);
          box(mats.trim,2.40*side,1.7,0,.11,1.12,4.28);
          box(mats.server,2.33*side,1.74,0,.05,.87,4.10);
          for(const j of [-1.9,-.66,.66,1.9])box(mats.metal,2.28*side,1.7,j,.10,1.15,.07);
          box(mats.hazard,2.40*side,1.03,0,.13,.095,4.6);
          for(const v of [-2.6,2.6]){
            box(mats.dark,1.9*side,2.57,v,.96,.31,.94);
            box(mats.screen,1.9*side,2.62,v,.99,.072,.97);
            box(mats.trim,1.9*side,.21,v,.99,.42,.97);
          }
          box(mats.hazard,.95*side,.008,0,.065,.014,5.6);
        }
        for(let i=-5;i<=5;i++)box(mats.metal,i*.16,.012,0,.104,.021,1.22);
      }
      addBox(mats.metal, 0.8, H, 0.8, cx - 1.9, H / 2, cz - 2.6, 0, true, cell);
      addBox(mats.metal, 0.8, H, 0.8, cx + 1.9, H / 2, cz - 2.6, 0, true, cell);
      addBox(mats.metal, 0.8, H, 0.8, cx - 1.9, H / 2, cz + 2.6, 0, true, cell);
      addBox(mats.metal, 0.8, H, 0.8, cx + 1.9, H / 2, cz + 2.6, 0, true, cell);
      addBox(mats.dark, 3.2, 0.18, 0.18, cx, 3.5, cz, 0, false, cell);
      const isB = cell.special.label === 'B';
      const ahead = isB ? '入口区 ENTRANCE ZONE' : '重收容区 HEAVY CONT.';
      addSign(S.makeSignTex('检查点 ' + cell.special.label, '前方 ' + ahead), cx, 3.1, cz, 0, 3, 0.75);
      addSign(S.makeSignTex('检查点 ' + cell.special.label, '前方 ' + ahead), cx, 3.1, cz + 0.02, Math.PI, 3, 0.75);
      addLight(0xffffff, 0.8, 10, cx, H - 0.5, cz);
      if (cell.special.tesla) {
        addBox(mats.dark, 0.9, 3.4, 0.9, cx - 1.75, 1.7, cz, 0, true, cell);
        addBox(mats.dark, 0.9, 3.4, 0.9, cx + 1.75, 1.7, cz, 0, true, cell);
        addBox(mats.dark, 4.4, 0.5, 0.9, cx, 3.6, cz, 0, false, cell);
        const coilMat = new THREE.MeshBasicMaterial({ color: 0x3a4a55 });
        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 8), coilMat);
        c1.position.set(cx - 1.2, 2.6, cz);
        c1.rotation.z = Math.PI / 2;
        const c2 = c1.clone(); c2.position.x = cx + 1.2;
        scene.add(c1); scene.add(c2);
        const sparkMat = new THREE.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0 });
        const sparkGeo = new THREE.BufferGeometry();
        sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3));
        const sparks = new THREE.LineSegments(sparkGeo, sparkMat);
        scene.add(sparks);
        W.tesla = { x: cx, z: cz, coilMat, sparks, sparkMat, state: 'idle', t: 0 };
        addSign(S.makeSignTex('⚠ 特斯拉门', 'TESLA GATE — 高压', { border: '#c33', fg2: '#c33' }), cx - 2.9, 2.4, cz + 1.4, Math.PI, 1.8, 0.45);
      }
    };
    SB.storage = function (cell, cx, cz) {
      for (const sx of [-2.2, 2.2]) {
        if(L.revision>=10){
          for(const side of [-1,1]){
            const x=cx+sx,z=cz+side*2.6;
            colList(cell.c,cell.r).push(S.aabb(x,z,1.3,.35,0,2));
            for(const dx of [-1.24,1.24])for(const dz of [-.31,.31])
              addBox(mats.metal,.092,2,.084,x+dx,1,z+dz);
            for(const y of [.15,.76,1.37,1.96]){
              addBox(mats.dark,2.6,.075,.7,x,y,z);
              addBox(mats.orange,2.6,.05,.026,x,y,z-.36*side);
            }
            for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){
              if(j===1&&k===-side)continue;
              const px=x+k*.76,py=.416+j*.61;
              addBox(j===0?mats.wood:mats.navy,.7,.45,.54,px,py,z);
              addBox(mats.white,.245,.117,.013,px,py+.07,z-.274*side);
              addBox(mats.trim,.71,.045,.56,px,py+.174,z);
            }
          }
        }else{
        addBox(mats.metal, 2.6, 2.0, 0.7, cx + sx, 1.0, cz - 2.6, 0, true, cell);
        addBox(mats.metal, 2.6, 2.0, 0.7, cx + sx, 1.0, cz + 2.6, 0, true, cell);
        }
      }
      addBox(mats.dark, 1.4, 1.1, 0.9, cx, 0.55, cz, 0.4, true, cell);
      addPickup('keycard1', cx - 2.2, 2.25, cz - 2.6);
      addPickup('snav', cx + 2.2, 2.25, cz - 2.6);
      addPickup('gasmask', cx - 2.2, 2.25, cz + 2.6);
      addPickup('battery', cx + 2.2, 2.25, cz + 2.6);
      addPickup('doc173', cx + 0.3, 1.25, cz);
      addSign(S.makeSignTex('仓储间', 'STORAGE'), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2, 0.5);
    };
    SB.room914 = function (cell, cx, cz) {
      addBox(mats.copper, 3.6, 2.8, 1.8, cx, 1.4, cz - 2.6, 0, true, cell);
      addBox(mats.copper, 0.5, H - 2.8, 0.5, cx - 1.2, 2.8 + (H - 2.8) / 2, cz - 2.6, 0, false, cell);
      addBox(mats.copper, 0.5, H - 2.8, 0.5, cx + 1.2, 2.8 + (H - 2.8) / 2, cz - 2.6, 0, false, cell);
      for (const bx of [-2.6, 2.6]) {
        addBox(mats.copper, 1.6, 2.4, 0.2, cx + bx, 1.2, cz - 3.1, 0, true, cell);
        addBox(mats.copper, 0.2, 2.4, 1.2, cx + bx - 0.8, 1.2, cz - 2.5, 0, true, cell);
        addBox(mats.copper, 0.2, 2.4, 1.2, cx + bx + 0.8, 1.2, cz - 2.5, 0, true, cell);
        addBox(mats.copper, 1.6, 0.2, 1.2, cx + bx, 2.5, cz - 2.5, 0, false, cell);
      }
      addBox(mats.dark, 1.2, 1.0, 0.7, cx, 0.5, cz - 1.4, 0, true, cell);
      addSign(S.makeSignTex('SCP-914', '发条装置 · SAFE', { border: '#dba75e' }), cx, 2.465, cz - 1.625, 0, 1.68, .39);
      addLight(0xffe8c8, 0.8, 10, cx, H - 0.8, cz);
      addSign(S.makeSignTex('输入','INPUT'),cx-2.6,2.46,cz-1.805,0,1.5,.34);
      addSign(S.makeSignTex('输出','OUTPUT'),cx+2.6,2.46,cz-1.805,0,1.5,.34);
      // Both bays have a raised transfer bed, a sliding steel shutter and
      // a matching frame. The shutters stay inside the bed's fixed footprint.
      const machine=new THREE.Group();
      machine.position.set(cx,0,cz);scene.add(machine);
      const put=(parent,geo,mat,x,y,z)=>{
        const part=new THREE.Mesh(geo,mat);
        part.position.set(x,y,z);parent.add(part);return part;
      };
      const slab=(parent,mat,x,y,z,w,h,d)=>put(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
      const axle=(parent,mat,x,y,z,r,h)=>{
        const tube=new THREE.CylinderGeometry(r,r,h,36).rotateX(Math.PI/2);
        return put(parent,tube,mat,x,y,z);
      };
      const fixed=(mat,x,y,z,w,h,d,solid=false)=>addBox(mat,w,h,d,cx+x,y,cz+z,0,solid,cell);
      // Riveted pressure casing and air slots beside the control console.
      fixed(mats.trim,0,2.47,-1.68,1.79,.45,.082);
      fixed(mats.dark,0,2.765,-1.68,3.62,.066,.09);
      fixed(mats.trim,-1.38,1.51,-1.674,.562,1.32,.07);
      for(let i=0;i<10;i++)fixed(mats.copper,-1.38,.978+i*.118,-1.61,.506,.059,.087);
      for(const s of [-1,1]){
        fixed(mats.trim,s*1.17,.18,-1.66,1.2,.30,.13);
        fixed(mats.dark,s*1.17,.56,-1.67,1.2,.052,.07);
        for(let j=0;j<4;j++)fixed(mats.trim,s*(1.012+j*.191),2.51,-1.66,.056,.056,.068);
      }
      for(let j=0;j<4;j++)fixed(mats.trim,0,.205+.15*j,-1.044,.92,.071,.026);
      const shutters=[];
      const gate=S.mergeGeos(Array.from({length:10},(_,i)=>({
        geo:new THREE.BoxGeometry(1.36,.128,.064),matrix:S.boxAt(0,-.61+i*.135,0)
      })));
      for(const side of [-1,1]){
        const bx=side*2.6;
        fixed(mats.trim,bx,.442,-2.46,1.42,.884,1.10,true);
        fixed(mats.metal,bx,.896,-2.46,1.45,.05,1.11);
        fixed(mats.trim,bx,1.65,-2.96,1.37,1.45,.04);
        fixed(mats.lightPanel,bx,2.31,-2.51,.89,.047,.25);
        for(const edge of [-1,1]){
          fixed(mats.dark,bx+edge*.741,1.25,-1.9,.118,2.5,.14);
          fixed(mats.hazard,bx+edge*.741,1.57,-1.819,.052,1.26,.026);
        }
        fixed(mats.metal,bx,2.55,-2.11,1.52,.55,.47);
        shutters.push(put(machine,gate,mats.metal,bx,2.97,-1.966));
        for(const h of [2.87,3.61])fixed(mats.dark,1.2*side,h,-2.6,.62,.12,.62);
      }
      // The scale is drawn in the same angular coordinate system as the
      // index. Its label baselines stay horizontal even on the outer stops.
      const plate=S.fx.cv(768,768),pen=plate.getContext('2d');
      pen.translate(384,384);pen.fillStyle='#181817';pen.fillRect(-384,-384,768,768);
      pen.lineWidth=5;pen.strokeStyle='#b49a68';
      pen.beginPath();pen.arc(0,0,371,0,Math.PI*2);pen.stroke();
      pen.beginPath();pen.arc(0,0,234,-Math.PI*.91,-Math.PI*.09);pen.stroke();
      pen.textBaseline='middle';pen.textAlign='center';
      const step=Math.PI/5;
      for(let i=0;i<21;i++){
        const a=(i/5-2)*step,mark=i%5===0;
        pen.save();pen.rotate(a);
        pen.fillStyle=mark?'#ffe8b4':'#947d54';
        pen.fillRect(mark?-5:-2,-235,mark?10:4,mark?39:18);
        pen.restore();
        if(!mark)continue;
        const x=304*Math.sin(a),y=-304*Math.cos(a);
        if(i===10){
          pen.font='bold 46px monospace';
          pen.fillStyle='#ffe8b4';pen.fillText('1:1',x,y,124);
          continue;
        }
        pen.font='bold 38px sans-serif';
        pen.fillStyle='#f8dfaa';
        pen.fillText(['粗制','糙制','1:1','精制','极精制'][i/5],x,y-14,104);
        pen.font='bold 25px monospace';
        pen.fillText(['ROUGH','COARSE','1:1','FINE','VERY FINE'][i/5],x,y+20,110);
      }
      pen.fillStyle='#d9bc82';pen.font='bold 39px monospace';pen.fillText('S C P   9 1 4',0,192);
      pen.font='bold 25px monospace';pen.fillText('REFINEMENT',0,292);
      const dialMap=new THREE.CanvasTexture(plate);
      if(THREE.sRGBEncoding)dialMap.encoding=THREE.sRGBEncoding;
      fixed(mats.trim,-.40,1.53,-1.66,1.22,1.23,.09);
      axle(machine,mats.hazard,-.40,1.53,-1.593,.595,.057);
      axle(machine,mats.trim,-.40,1.53,-1.558,.576,.03);
      put(machine,new THREE.CircleGeometry(.555,64),new THREE.MeshBasicMaterial({map:dialMap}),-.40,1.53,-1.53);
      const dial=new THREE.Group();
      machine.add(dial);dial.position.set(-.40,1.53,-1.524);
      axle(dial,mats.copper,0,0,.05,.173,.09);
      const grip=[];
      for(let i=0;i<22;i++){
        const a=i*Math.PI/11;
        grip.push({geo:new THREE.BoxGeometry(.021,.026,.131),matrix:new THREE.Matrix4().makeRotationZ(a).setPosition(-.151*Math.sin(a),.151*Math.cos(a),.098)});
      }
      put(dial,S.mergeGeos(grip),mats.metal,0,0,0);
      axle(dial,mats.trim,0,0,.129,.144,.104);
      slab(dial,mats.hazard,0,.057,.194,.081,.344,.064);
      slab(dial,offLamp,0,.216,.201,.036,.143,.038);
      axle(dial,mats.copper,0,0,.236,.037,.036);
      // Hinged run handle, power lock and meshed counter-rotating drives.
      fixed(mats.dark,.52,1.48,-1.63,.56,.90,.14);
      fixed(mats.trim,.52,1.37,-1.535,.148,.52,.05);
      addSign(S.makeSignTex('启动','RUN'),cx+.52,1.812,cz-1.54,0,.454,.166);
      const lever=new THREE.Group();machine.add(lever);
      lever.position.set(.52,1.37,-1.46);
      slab(lever,mats.metal,0,0,.164,.046,.046,.33);
      slab(lever,mats.orange,0,0,.323,.294,.091,.112);
      const lamp=slab(machine,offLamp,.52,1.065,-1.55,.283,.06,.061);
      const gears=[];
      const teeth=Array.from({length:16},(_,i)=>{
        const a=i*Math.PI/8;
        return {geo:new THREE.BoxGeometry(.056,.06,.076),matrix:new THREE.Matrix4().makeRotationZ(a).setPosition(-.29*Math.sin(a),.29*Math.cos(a),0)};
      });
      for(let i=0;i<3;i++)teeth.push({geo:new THREE.BoxGeometry(.053,.51,.061),matrix:new THREE.Matrix4().makeRotationZ(i*Math.PI/3)});
      const gear=S.mergeGeos([...teeth,{geo:new THREE.TorusGeometry(.255,.033,6,40)}]);
      fixed(mats.trim,1.293,1.52,-1.68,.753,1.395,.055);
      for(const y of [1.22,1.821]){
        gears.push(put(machine,gear,mats.hazard,1.293,y,-1.575));
        axle(machine,mats.metal,1.293,y,-1.531,.087,.093);
      }
      W.dial914=dial;
      W.update914=(dt,s)=>{
        const target=(2-s.setting)*step;
        dial.rotation.z+=Math.sign(target-dial.rotation.z)*Math.min(Math.abs(target-dial.rotation.z),dt*6.4);
        const stroke=Math.max(0,Math.min(1,s.busy/.38,(3.5-s.busy)/.38));
        lever.rotation.x=1.54*stroke-.77;
        lamp.material=s.busy>0?offLamp:s.item?onLamp:mats.trim;
        for(const part of shutters){
          // The slatted sheet winds into its lintel as the drive releases.
          part.visible=stroke>0;
          part.scale.y=stroke;
          part.position.y=2.267-stroke*.677;
        }
        gears[0].rotation.z=-s.busy*Math.PI*2;
        gears[1].rotation.z=-gears[0].rotation.z+Math.PI/16;
      };
      W.update914(1,game.s914||{setting:2,busy:0});
      W.spawn.m914 = {
        intake: { x: cx - 2.6, z: cz - 2.3 },
        output: { x: cx + 2.6, z: cz - 2.3 },
        knob: { x: cx - 0.4, z: cz - 1.4 },
        lever: { x: cx + 0.4, z: cz - 1.4 }
      };
      W.interact.push({
        x: cx - 2.6, z: cz - 2.3, y: 1.2, r: 1.6,
        hint: () => game.s914.busy ? 'SCP-914 运转中……' : game.s914.item ? ('输入舱：' + S.ITEMS[game.s914.item].name) : '[E] 放入物品',
        action: () => game.use914('intake')
      });
      W.interact.push({
        x: cx - 0.4, z: cz - 1.4, y: 1.53, r: 1.4,
        hint: () => game.s914.busy ? 'SCP-914 运转中……' : '[E] 旋钮：< ' + S.SETTING_NAMES[game.s914.setting] + ' >',
        action: () => game.use914('knob')
      });
      W.interact.push({
        x: cx + 0.4, z: cz - 1.4, y: 1.37, r: 1.4,
        hint: () => game.s914.busy ? 'SCP-914 运转中……' : '[E] 拉动拉杆',
        action: () => game.use914('lever')
      });
    };
    SB.office2 = function (cell, cx, cz) {
      addBox(mats.wood, 2.4, 0.1, 1.2, cx - 1.5, 0.85, cz - 2, 0, true, cell);
      addBox(mats.metal, 0.15, 0.85, 1.1, cx - 2.5, 0.42, cz - 2, 0, false, cell);
      addBox(mats.metal, 0.15, 0.85, 1.1, cx - 0.5, 0.42, cz - 2, 0, false, cell);
      addBox(mats.wood, 2.4, 0.1, 1.2, cx + 1.8, 0.85, cz + 1.6, 0.6, true, cell);
      addBox(mats.dark, 0.6, 1.1, 0.6, cx - 1.2, 0.55, cz - 0.6, 0.3, true, cell);
      addPickup('keycard2', cx - 1.5, 1.1, cz - 2);
      addPickup('doc_brief', cx - 0.8, 1.1, cz - 2);
      addPickup('doc914', cx + 1.8, 1.1, cz + 1.6);
      addSign(T.poster, cx, 2.2, cz - CELL / 2 + 0.28, 0, 2.2, 1.1);
      addSign(S.makeSignTex('区域办公室', 'ZONE OFFICE'), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2, 0.5);
    };
    SB.medbay = function (cell, cx, cz, tag) {
      if(L.revision>=10){
        const box=(mat,x,y,z,w,h,d,solid=false)=>addBox(mat,w,h,d,cx+x,y,cz+z,0,solid,cell);
        for(const side of [-1,1]){
          const x=side*1.8;
          box(mats.metal,x,.23,-2.2,2.28,.13,1.21);
          box(mats.navy,x,.79,-2.2,1.26,.064,1.075);
          box(mats.white,x+side*.79,.85,-2.2,.51,.14,.89);
          for(const v of [-2.68,-1.72])for(const u of [-.94,.94]){
            box(mats.metal,x+u,.19,v,.08,.32,.08);
            box(mats.trim,x+u,.076,v,.14,.152,.13);
            box(mats.metal,x+u,.8,v,.055,.46,.055);
          }
          for(const v of [-2.68,-1.72])box(mats.metal,x,1.02,v,1.93,.047,.047);
          box(mats.dark,x,1.84,-3.64,1.02,.79,.21);
          box(mats.screen,x,1.84,-3.527,.92,.66,.022);
          for(let j=-6;j<=6;j++)box(mats.navy,x+j*.065,1.84,-3.505,.044,j===0?.43:j===1?.22:.045,.023);
          box(mats.trim,side*.11,3.22,-1.41,.052,.061,4.5);
        }
        for(let i=0;i<15;i++)box(i%2?mats.navy:mats.metal,0,2.31,-3.52+i*.092,.07+i%2*.07,1.8,.091);
        box(mats.trim,2.6,1.12,2.27,1.3,1.36,.065);
        for(const u of [2.29,2.91])box(mats.white,u,1.12,2.22,.58,1.29,.064);
        box(mats.redDark,2.6,1.2,2.17,.35,.11,.044);
        box(mats.redDark,2.6,1.2,2.17,.11,.35,.045);
      }
      addBox(mats.white, 2.2, 0.55, 1.1, cx - 1.8, 0.5, cz - 2.2, 0, true, cell);
      addBox(mats.white, 2.2, 0.55, 1.1, cx + 1.8, 0.5, cz - 2.2, 0, true, cell);
      addBox(mats.white, 1.4, 1.9, 0.6, cx + 2.6, 0.95, cz + 2.6, 0, true, cell);
      addPickup('firstaid', cx - 1.8, 1.0, cz - 2.2);
      addPickup(tag === 2 ? 'superdrops' : 'eyedrops', cx + 1.8, 1.0, cz - 2.2);
      addPickup('firstaid', cx + 2.6, 2.1, cz + 2.6);
      addDecal(T.blood, cx - 1, cz + 1, 2.2);
      addSign(S.makeSignTex('医务室', 'MEDICAL BAY', { border: '#c33' }), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2, 0.5);
    };
    SB.medbay2 = function (cell, cx, cz) { SB.medbay(cell, cx, cz, 2); };
    SB.gasCorridor = function (cell, cx, cz) {
      W.gasCells.add(S.key(cell.c, cell.r));
      const vert = cell.open.n;
      for (let i = 0; i < 3; i++) {
        if (vert) addBox(mats.metal, 0.3, 0.3, CELL, cx - 1.5 + i * 0.4, 3.2 - i * 0.35, cz, 0, false, cell);
        else addBox(mats.metal, CELL, 0.3, 0.3, cx, 3.2 - i * 0.35, cz - 1.5 + i * 0.4, 0, false, cell);
      }
      const sm = new THREE.SpriteMaterial({ map: T.gas, transparent: true, opacity: 0.35, depthWrite: false });
      W.gasSprites = W.gasSprites || [];
      for (let i = 0; i < 7; i++) {
        const sp = new THREE.Sprite(sm.clone());
        sp.position.set(cx + rng.range(-2.5, 2.5), rng.range(0.5, 2.6), cz + rng.range(-2.5, 2.5));
        sp.scale.set(3, 3, 3);
        scene.add(sp);
        W.gasSprites.push({ sp, t: rng.range(0, 6) });
      }
      addSign(S.makeSignTex('⚠ 管道泄漏', 'TOXIC — 需要防毒面具', { border: '#c9a13b', fg2: '#c9a13b' }), vert ? cx - INSET + 0.25 : cx, 2.4, vert ? cz : cz - INSET + 0.25, vert ? Math.PI / 2 : 0, 2.4, 0.6);
    };
    SB.server = function (cell, cx, cz) {
      if(L.revision>=10){
        const box=(mat,x,y,z,w,h,d,solid=false)=>addBox(mat,w,h,d,cx+x,y,cz+z,0,solid,cell);
        for(const x of [-2.6,-.9,.9,2.6]){
          for(const z of Math.abs(x)>2?[-2.8,2.8]:[-2.8]){
            const v=z-Math.sign(z)*.43;
            for(const side of [-1,1])box(mats.trim,x+.59*side,1.31,v,.09,2.62,.10);
            for(let j=0;j<9;j++){
              box(mats.metal,x,.15+j*.271,v,1.15,.029,.067);
              box((j+Math.floor(x))%3?mats.screen:mats.hazard,x-.42,.24+j*.271,v,.13,.039,.081);
            }
            box(mats.dark,x,2.66,z,1.41,.14,.93);
            for(let i=0;i<3;i++)box(i===1?mats.copper:mats.dark,x-.19+i*.19,2.94,z,.067,.58,.085);
          }
        }
        for(const u of [-2.6,2.6]){
          box(mats.trim,u,3.27,0,.82,.12,6.14);
          for(let i=-7;i<=7;i++)box(mats.metal,u,3.35,i*.4,.93,.083,.06);
        }
        for(const v of [-2.8,2.8])box(mats.metal,0,3.3,v,5.21,.14,.63);
      }
      for (const sx of [-2.6, -0.9, 0.9, 2.6]) {
        addBox(mats.server, 1.3, 2.6, 0.8, cx + sx, 1.3, cz - 2.8, 0, true, cell);
        if (Math.abs(sx) > 2) addBox(mats.server, 1.3, 2.6, 0.8, cx + sx, 1.3, cz + 2.8, 0, true, cell);
      }
      addBox(mats.dark, 2.0, 0.9, 0.9, cx, 0.45, cz, 0, true, cell);
      addPickup('keycard3', cx, 1.2, cz);
      addPickup('battery', cx - 0.7, 1.2, cz);
      addPickup('doc106', cx + 0.7, 1.2, cz);
      addLight(0x88ffaa, 0.5, 9, cx, H - 1, cz);
      addSign(S.makeSignTex('服务器机房', 'SERVER ROOM'), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2, 0.5);
    };
    SB.chamber106 = function (cell, cx, cz) {
      if(L.revision>=10){
        const box=(mat,x,y,z,w,h,d,solid=false)=>addBox(mat,w,h,d,cx+x,y,cz+z,0,solid,cell);
        const insulator=new THREE.CylinderGeometry(.165,.165,.063,16);
        for(const sx of [-1,1])for(const sz of [-1,1]){
          const x=sx*1.1,z=-1.6+sz*1.03;
          box(mats.metal,x,3.34,z,.15,1.16,.15);
          for(let i=0;i<7;i++)bucket(i===6?mats.hazard:mats.white).push({
            geo:insulator,matrix:S.boxAt(cx+x,2.89+i*.102,cz+z)});
          box(mats.trim,x,3.68,z,.49,.16,.49);
        }
        for(const side of [-1,1]){
          box(mats.dark,1.1*side,3.81,-1.6,.45,.25,3.8);
          box(mats.hazard,1.41*side,.011,-1.6,.075,.018,2.83);
          box(mats.metal,1.78+.47*side,1.18,1.31,.07,.61,.081);
        }
        box(mats.navy,1.78,1.34,1.28,1.43,.53,.13);
        for(let j=0;j<5;j++)box(j===1?mats.hazard:mats.screen,1.4+j*.19,.935,1.41,.091,.063,.09);
      }
      if(L.version===6){
        // Protected observation cage. Keep collider and visible glass at identical bounds.
        const glass=new THREE.MeshStandardMaterial({color:0x779fa3,transparent:true,opacity:.17,depthWrite:false,roughness:.18});
        const metal=new THREE.MeshStandardMaterial({color:0x424b4e,metalness:.56,roughness:.62});
        const lamp=new THREE.MeshBasicMaterial({color:0x9f6033});
        addBox(glass,2.5,2.55,2.4,cx,1.275,cz-1.6,0,true,cell);
        addBox(mats.dark,2.64,.28,2.55,cx,2.68,cz-1.6,0,false,cell);
        addBox(mats.dark,2.64,.22,2.55,cx,.11,cz-1.6,0,false,cell);
        for(const dx of [-1.22,1.22])for(const dz of [-1.18,1.18]){
          addBox(metal,.11,2.55,.11,cx+dx,1.28,cz-1.6+dz,0,false,cell);
        }
        const platform=new THREE.Group();platform.position.set(cx,.26,cz-1.6);scene.add(platform);
        platform.add(new THREE.Mesh(new THREE.BoxGeometry(1.8,.12,1.64),metal));
        const lure=S.models.dclass(0);
        lure.scale.setScalar(.82);lure.position.set(.08,.08,-.18);
        platform.add(lure);
        const signal=new THREE.Mesh(new THREE.BoxGeometry(.44,.13,.11),lamp);
        signal.position.set(cx,2.38,cz-.32);scene.add(signal);
        W.recallRig={platform,lure,status:lamp};
        addSign(S.makeSignTex('RP-106-N','诱导平台 / 仅观察',{border:'#c9a15a'}),cx,2.69,cz-.29,0,1.8,.32);
      }else{
        addBox(mats.redDark,3.2,3.6,3.2,cx,1.8,cz-1.6,.78,true,cell);
        addBox(mats.metal,4.2,.4,4.2,cx,3.8,cz-1.6,.78,false,cell);
      }
      addDecal(T.corrosion, cx, cz + 1.6, 3.4);
      addDecal(T.corrosion, cx - 2.4, cz + 0.4, 2.2);
      if(L.version===6){addBox(mats.metal,.82,.61,.56,cx-.95,.305,cz+1.45,0,true,cell);addPickup('keycard5',cx-.95,.71,cz+1.45);}
      else addPickup('keycard5',cx-2.7,.58,cz+2.45);
      if(L.version===6){
        // One labelled panel, visible and reachable from the approach; keep loose notes off its hit target.
        addBox(mats.metal,1.15,.8,.48,cx+1.78,.4,cz+1.35,0,true,cell);
        addBox(mats.dark,.92,.12,.39,cx+1.78,.86,cz+1.35,0,false,cell);
        addSign(S.makeSignTex('RP-106-N','传输 / 诱导 / 磁悬浮',{border:'#98b8a1'}),cx+1.78,1.36,cz+1.36,0,1.35,.41);
        addPickup('doc_pd',cx+2.85,.55,cz-.78);
      }else addPickup('doc_pd', cx + 2.4, 0.5, cz + 2.4);
      addSign(S.makeSignTex('SCP-106', '收容间 · KETER — 收容失效', { border: '#c33', fg2: '#c33' }), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2.6, 0.65);
      corpse(cx - 2.2, cz + 2.2, mats.navy, 0.8);
    };
    SB.armory = function (cell, cx, cz) {
      for (let i = 0; i < 4; i++)
        addBox(mats.dark, 1.1, 0.9, 1.1, cx - 2.4 + i * 1.6, 0.45, cz - 2.6, 0, true, cell);
      for (const sx of [-2.55,2.55]) addBox(mats.metal, 1.9, 2.0, 0.5, cx + sx, 1.0, cz + 3.2, 0, true, cell);
      addPickup('radio', cx - 2.4, 1.15, cz - 2.6);
      addPickup('firstaid', cx - 0.8, 1.15, cz - 2.6);
      addPickup('battery', cx + 0.8, 1.15, cz - 2.6);
      addPickup('keycard2', cx + 2.4, 1.15, cz - 2.6);
      addPickup('scp148', cx - 2.4, 1.85, cz + 3.0);
      addPickup('nvg', cx - 2.8, 2.08, cz + 3.05);
      addPickup('doc096', cx + 2.55, 2.2, cz + 3.2);
      corpse(cx + 1.8, cz + 1.2, mats.navy, 2.2);
      addSign(S.makeSignTex('安保军械库', 'ARMORY', { border: '#c33' }), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2, 0.5);
    };
    SB.corridor096 = function (cell, cx, cz) {
      // A glazed server bay alongside the public aisle. Its two shutters
      // are independent of the keycard doors at the ends of the aisle.
      const turn=cell.open.e&&cell.open.w, yaw=turn?Math.PI/2:0;
      const at=(u,v)=>turn?{x:cx+v,z:cz-u}:{x:cx+u,z:cz+v};
      const local=p=>turn?{u:cz-p.z,v:p.x-cx}:{u:p.x-cx,v:p.z-cz};
      const box=(m,u,y,v,w,h,d,solid=false)=>{
        const p=at(u,v);addBox(m,w,h,d,p.x,y,p.z,yaw,solid,cell);
      };
      const sign=(a,b,u,y,v,width,h)=>{
        const p=at(u,v);
        addSign(S.makeSignTex(a,b,{border:'#c9aa64'}),p.x,y,p.z,yaw-Math.PI/2,width,h);
      };
      const glass=S.fx.std({color:0x8ebac8,transparent:true,opacity:.19,depthWrite:false,roughness:.25});
      // Keep the full width of the existing portals clear at both ends.
      if(!turn&&!(cell.open.n&&cell.open.s)){
        W.spawn.p096={x:cx,z:cz};
        return;
      }
      for(const side of [-1,1]){
        box(mats.hczWall,2.41,1.75,side*3.35,2.68,3.5,.18,true);
        box(mats.metal,1.1,1.75,side*3.14,.2,3.5,.51,true);
        box(mats.metal,1.1,1.75,side*1.31,.2,3.5,.15,true);
        box(mats.trim,1.1,3.05,side*2.14,.26,.88,1.53);
        box(mats.hazard,1.1,.013,side*2.14,.25,.026,1.52);
        box(mats.lightPanel,2.46,3.38,side*1.78,1.32,.08,.24);
      }
      box(mats.trim,1.1,.43,0,.23,.86,2.6,true);
      box(glass,1.1,1.77,0,.055,1.82,2.55,true);
      box(mats.metal,1.1,3.09,0,.22,.82,2.64);
      sign('服务器机房','SERVER ROOM  /  HCZ',.97,2.97,0,2.25,.44);
      for(let i=-2;i<=2;i++){
        box(mats.server,-3.14,1.46,i*1.28,1.08,2.92,1.21,true);
        box(mats.trim,-2.57,1.48,i*1.28,.08,2.93,.075);
        box(mats.screen,-2.54,2.56,i*1.28+.28,.03,.035,.24);
      }
      const shutters=[];
      const lamp=new THREE.MeshBasicMaterial({color:0xd65834});
      for(const side of [-1,1]){
        const pos=at(1.1,side*2.14);
        const leaf=new THREE.Mesh(new THREE.BoxGeometry(.14,2.63,1.55),mats.navy);
        leaf.rotation.y=yaw;scene.add(leaf);leaf.position.set(pos.x,1.31,pos.z);
        for(const y of [-1.16,.95]){
          const strip=new THREE.Mesh(new THREE.BoxGeometry(.165,.075,1.53),mats.hazard);
          strip.position.y=y;leaf.add(strip);
        }
        const led=new THREE.Mesh(new THREE.BoxGeometry(.172,.065,.7),lamp);
        led.position.y=.37;leaf.add(led);
        const bound=S.aabb(pos.x,pos.z,turn?.78:.08,turn?.08:.78,0,2.64);
        colList(cell.c,cell.r).push(bound);
        shutters.push({leaf,bound,x:bound.x0});
      }
      const guard=S.characters.create('escort');
      scene.add(guard);
      const pistol=new THREE.Mesh(new THREE.BoxGeometry(.094,.105,.33),mats.trim);
      pistol.position.set(.12,1.3,.67);guard.add(pistol);
      const flash=new THREE.Mesh(new THREE.SphereGeometry(.10,7,5),new THREE.MeshBasicMaterial({color:0xffda94}));
      flash.position.z=.21;flash.visible=false;pistol.add(flash);
      const spawn=W.spawn.p096=at(2.15,-.97);
      W.light096=dynamicLight(0xc9ddee,.67,8,cx,3.24,cz);
      const room=W.server096={cell,at,local,guard,flash,yaw,spawn,open:false,
        setOpen(value,silent=false){
          if(room.open===value)return;
          room.open=value;
          lamp.color.setHex(value?0x66df9c:0xd65834);
          for(const {leaf,bound,x} of shutters){
            leaf.visible=!value;
            bound.x0=x+(value?32768:0);bound.x1=bound.x0+(turn?1.56:.16);
          }
          if(!silent)S.audio.doorMove(true,cx,cz);
        }
      };
      const base=at(2.18,1.35);
      guard.position.set(base.x,0,base.z);guard.rotation.y=yaw+Math.PI;
      box(mats.dark,3.58,1.32,0,.34,2.64,3.34,true);
      sign('应急供电','MAIN OFF   /   PUMP ON   /   GEN ON',3.37,2.16,0,2.99,.48);
      const switches=[['主电源','MAIN'],['燃油泵','PUMP'],['发电机','GEN']];
      switches.forEach(([label,en],i)=>{
        const v=(i-1)*1.05,bit=1<<i,face=at(3.39,v);
        const on=()=>!!((game.npcs?.p096?.panel096??1)&bit);
        control(face.x,1.32,face.z,yaw-Math.PI/2,en,on);
        W.interact.push({...at(3.13,v),y:1.32,r:1.42,
          disabled:()=>local(game.player).u<1.48||local(game.player).u>3.43,
          hint:()=> '[E] '+label+' · '+(on()?'ON':'OFF'),
          action:()=>{
            const p=game.npcs.p096;
            if(p.stage096<3)return;
            p.panel096^=bit;
            S.audio.uiClick();
            if(p.panel096===6){
              S.audio.rumble(1.4,.22);game.subtitle('备用电源已接通。两侧闸门解锁。');
            }else game.msg(label+' · '+(on()?'ON':'OFF'));
            game.world.updateControls();
            room.setOpen(p.panel096===6||p.state!=='idle');
          }});
      });
    };
    SB.office4 = function (cell, cx, cz) {
      addBox(mats.wood, 2.6, 0.1, 1.3, cx, 0.85, cz - 2, 0, true, cell);
      addBox(mats.metal, 0.15, 0.85, 1.2, cx - 1.1, 0.42, cz - 2, 0, false, cell);
      addBox(mats.metal, 0.15, 0.85, 1.2, cx + 1.1, 0.42, cz - 2, 0, false, cell);
      addBox(mats.wood, 2.2, 0.1, 1.1, cx - 2.2, 0.85, cz + 2, 1.2, true, cell);
      addBox(mats.dark, 0.6, 1.1, 0.6, cx + 0.4, 0.55, cz - 0.7, 2.6, true, cell);
      addBox(mats.metal, 1.3, 2.1, 0.7, cx + 3.0, 1.05, cz + 2.8, 0, true, cell);
      addPickup('keycard4', cx, 1.1, cz - 2);
      addPickup('doc_ez', cx - 2.2, 1.1, cz + 2);
      addPickup('firstaid', cx + 3.0, 2.3, cz + 2.8);
      addSign(T.poster, cx, 2.3, cz - CELL / 2 + 0.28, 0, 2.4, 1.2);
      addSign(S.makeSignTex('行政办公室', 'ADMIN OFFICE'), cx, 3.25, cz - CELL / 2 + 0.28, 0, 2, 0.5);
    };
    SB.lobby = function (cell, cx, cz) {
      addBox(mats.metal, 2.6, 0.45, 0.8, cx - 2, 0.35, cz + 2.6, 0, true, cell);
      addBox(mats.metal, 2.6, 0.45, 0.8, cx + 2, 0.35, cz + 2.6, 0, true, cell);
      addBox(mats.dark, 1.3, 2.1, 0.8, cx + 3.0, 1.05, cz - 2.8, 0, true, cell);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), mats.screen);
      scr.position.set(cx + 3.0, 1.15, cz - 2.38);
      scene.add(scr);
      addPickup('firstaid', cx - 2, 0.75, cz + 2.6);
      addPickup('doc_ez', cx + 2, 0.75, cz + 2.6);
      addSign(T.poster, cx - 3.2, 2.2, cz, Math.PI / 2, 2.2, 1.1);
      addSign(S.makeSignTex('入口区大厅', 'ENTRANCE LOBBY'), cx, 3.2, cz - CELL / 2 + 0.28, 0, 2.2, 0.55);
    };
    SB.gateB = function (cell, cx, cz) {
      addBox(mats.metal, 3.4, H, 0.4, cx, H / 2, cz - 3.0, 0, true, cell);
      addBox(mats.metal, 0.4, H, 2.8, cx - 1.7, H / 2, cz - 1.8, 0, true, cell);
      addBox(mats.metal, 0.4, H, 2.8, cx + 1.7, H / 2, cz - 1.8, 0, true, cell);
      addLight(0xfff6dd, 1.0, 10, cx, H - 0.6, cz - 1);
      addSign(S.makeSignTex('B 大门', 'GATE B — 电梯平台', { border: '#7fbf6a' }), cx, 3.3, cz - 2.98 + 0.22, 0, 2.6, 0.65);
      W.interact.push({
        x: cx, z: cz - 1.9, y: 1.3, r: 2.0,
        hint: () => '[E] 启动电梯 — 顶层平台',
        action: () => game.startEndingB()
      });
      control(cx,1.4,cz-2.78,0,"GATE B",()=>game.gateUnlocked);
      W.spawn.gate = { x: cx, z: cz - 1.5 };
    };

    const RCTX = {
      W, mats, bucket, addBox, addPickup, addSign, addDecal, addLight, corpse, control,
      scene, game: game, rng, T
    };
    const EXTRA_ROOMS = S.ROOMS || {};
    W.rooms = {};
    for(const c of L.cells.values()){
      if(c.hallType==='room860'||c.legacyForest)S.decorateR6Side?.(RCTX,c,'room860');
      else if(c.sideType)S.decorateR6Side?.(RCTX,c,c.sideType);
      else if(c.hallType)S.decorateR6Halls?.(RCTX,c,c.hallType==='room2elevator'&&!c.hallNarrative?'filterGallery':c.hallType);
    }
    for (const cell of L.cells.values()) {
      if (!cell.special) continue;
      W.rooms[cell.special.type] = { cell: cell, cx: S.worldX(cell.c), cz: S.worldZ(cell.r) };
      const fn = EXTRA_ROOMS[cell.special.type] || SB[cell.special.type];
      if(!fn)continue;
      const r=W.rooms[cell.special.type],open=Object.keys(cell.open).filter(k=>cell.open[k]);
      // End-room interiors are authored with an entrance on the south wall. A random
      // north entrance used to lead straight into the back of desks/tanks.
      const angle=L.version===6&&open.length===1&&!['chamber173','gateB'].includes(cell.special.type)?
        ({s:0,n:Math.PI,e:Math.PI/2,w:-Math.PI/2}[open[0]]||0):0;
      const cos=Math.round(Math.cos(angle)),sin=Math.round(Math.sin(angle));
      r.toWorld=(dx,dz)=>({x:r.cx+dx*cos+dz*sin,z:r.cz-dx*sin+dz*cos});
      if(!angle){
        if(L.version===5&&open.length&&cell.special.type!=='chamber173'){
          legacyAisles=open.map(side=>{
            const {dc,dr}=S.DIRS[side];
            return S.aabb(r.cx+dc*2.20,r.cz-dr*2.20,dc?2.40:.69,dr?2.40:.69);
          });
        }
        try{fn(cell,r.cx,r.cz,RCTX);}finally{legacyAisles=null;}
        continue;
      }
      const startScene=scene.children.length,startBoxes=colList(cell.c,cell.r).length;
      const sizes=new Map([...buckets].map(([m,b])=>[m,b.length]));
      const listKeys=['interact','pickups','lights','events','gasSprites'];
      const sizesW=listKeys.map(k=>W[k]?.length||0),spawns={...W.spawn};
      fn(cell,r.cx,r.cz,RCTX);
      const matrix=new THREE.Matrix4().makeTranslation(r.cx,0,r.cz).multiply(new THREE.Matrix4().makeRotationY(angle)).multiply(new THREE.Matrix4().makeTranslation(-r.cx,0,-r.cz));
      const rot=o=>{if(!o||!Number.isFinite(o.x)||!Number.isFinite(o.z))return;const v=r.toWorld(o.x-r.cx,o.z-r.cz);o.x=v.x;o.z=v.z;};
      for(const [m,bucket] of buckets)for(let i=sizes.get(m)||0;i<bucket.length;i++)bucket[i].matrix.premultiply(matrix);
      for(const o of scene.children.slice(startScene)){o.updateMatrix();o.applyMatrix4(matrix);}
      for(const q of colList(cell.c,cell.r).slice(startBoxes)){
        const a=r.toWorld(q.x0-r.cx,q.z0-r.cz),b=r.toWorld(q.x1-r.cx,q.z1-r.cz);
        q.x0=Math.min(a.x,b.x);q.x1=Math.max(a.x,b.x);q.z0=Math.min(a.z,b.z);q.z1=Math.max(a.z,b.z);
      }
      listKeys.forEach((k,i)=>(W[k]||[]).slice(sizesW[i]).forEach(rot));
      function rotateSpawn(o){if(!o||typeof o!=='object'||o.isObject3D)return;rot(o);for(const v of Object.values(o))if(v&&typeof v==='object')rotateSpawn(v);}
      for(const [k,v] of Object.entries(W.spawn))if(v!==spawns[k])rotateSpawn(v);

    }

    W.saveStations=[];
    for(const type of ['storage','testroom','server','office4','offices','room079','eleccenter','surveillance','lobby']){
      const r=W.rooms[type];if(!r)continue;
      // Prefer a free wall with a clear standing position, away from
      // machines, monitors and collectibles competing for the same input.
      // The maintenance control is installed after static mesh batching.
      // Reserve its face now so the two wall controls cannot compete.
      const controls=[...W.interact,...W.pickups];
      if(type==='lobby'&&L.version===6&&S.maintenanceLobbyPanel)controls.push(S.maintenanceLobbyPanel(r));
      let terminal=null;
      const solids=colList(r.cell.c,r.cell.r).filter(b=>b.y0<1.8&&b.y1>.08);
      for(const [side,{dc,dr}] of Object.entries(S.DIRS)){
        if(r.cell.open[side])continue;
        for(const offset of [0,-1.25,1.25,-2.45,2.45]){
          const at=depth=>({x:r.cx+dc*depth+dr*offset,z:r.cz-dr*depth+dc*offset});
          const panel=at(3.65),station=at(2.60);
          if(solids.some(b=>S.circleVsAabb(station.x,station.z,.41,b)||
            S.rayBox3(station.x,1.62,station.z,panel.x,1.74,panel.z,b)))continue;
          let score=3;
          for(const item of controls){
            score=Math.min(score,Math.hypot(item.x-panel.x,item.z-panel.z));
          }
          if(!terminal||score>terminal.score)terminal={...panel,station,side,score};
        }
      }
      if(!terminal)continue;
      const {x,z,side,station}=terminal;
      const rot={n:0,s:Math.PI,e:-Math.PI/2,w:Math.PI/2}[side];
      const {dc,dr}=S.DIRS[side];
      addBox(mats.trim,1.42,.74,.12,x+dc*.075,1.64,z-dr*.075,rot);
      addBox(mats.screen,.52,.056,.03,x,1.36,z,rot);
      addSign(S.makeSignTex('保存终端','EUCLID / F5',{border:'#6fdfad'}),x,1.74,z,rot,1.3,.43);
      W.saveStations.push(station);
      if(game.difficulty==='euclid'){
        W.interact.push({x,z,y:1.74,r:2.2,station,
          hint:()=>S.i18n.t('[E] 在终端保存游戏','[E] Save at terminal'),
          action:()=>game.saveCheckpoint(false)});
      }
    }

    for (const cell of L.cells.values()) {
      if (!cell.items.length) continue;
      let opens = 0;
      for (const d in S.DIRS) if (cell.open[d]) opens++;
      // Side-suite partitions begin 1.1 m off the centreline.
      const lim = cell.sideType || cell.hallType==='room860' || cell.legacyForest ? .72 : opens >= 2 ? 1.3 : 2.6;
      for (const it of cell.items) {
        const dx = S.clamp(it.dx, -lim, lim);
        const dz = S.clamp(it.dz, -lim, lim);
        addPickup(it.id, S.worldX(cell.c) + dx, 0.42, S.worldZ(cell.r) + dz);
      }
    }

    {
      const PD = { ox: 600, oz: 600 };
      const flo = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 0.4, 32), mats.pdFloor);
      flo.position.set(PD.ox, -0.2, PD.oz);
      scene.add(flo);
      const ceilPd = flo.clone();
      ceilPd.position.y = 5.4;
      scene.add(ceilPd);
      const pdCols = [];
      W.pdColliders = pdCols;
      const exits = [];
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const dx = Math.cos(a), dz = Math.sin(a);
        const px = PD.ox + dx * 13, pz = PD.oz + dz * 13;
        const side = { x: -dz, z: dx };
        for (const s of [-1, 1]) {
          const wx = px + side.x * s * 1.05, wz = pz + side.z * s * 1.05;
          addBox(mats.redDark, 0.6, 4.6, 0.6, wx, 2.3, wz, -a, false);
          pdCols.push(S.aabb(wx, wz, 0.45, 0.45, 0, 4.6));
          for (let seg = 1; seg <= 3; seg++) {
            const sx = px + dx * seg * 1.4 + side.x * s * 1.05;
            const sz = pz + dz * seg * 1.4 + side.z * s * 1.05;
            addBox(mats.redDark, 0.6, 4.6, 0.6, sx, 2.3, sz, -a, false);
            pdCols.push(S.aabb(sx, sz, 0.45, 0.45, 0, 4.6));
          }
        }
        addBox(mats.redDark, 2.9, 0.6, 0.7, px, 4.3, pz, -a, false);
        exits.push({ x: PD.ox + dx * 18.6, z: PD.oz + dz * 18.6, i });
      }
      for (let i = 0; i < 14; i++) {
        const a = rng.range(0, 6.28), rr = rng.range(4, 10);
        const wx = PD.ox + Math.cos(a) * rr, wz = PD.oz + Math.sin(a) * rr;
        addBox(mats.redDark, 0.5, 5.4, 0.5, wx, 2.7, wz, a, false);
        pdCols.push(S.aabb(wx, wz, 0.4, 0.4, 0, 5.4));
      }
      const rim = [];
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * Math.PI * 2;
        const wx = PD.ox + Math.cos(a) * 25, wz = PD.oz + Math.sin(a) * 25;
        rim.push(S.aabb(wx, wz, 1.2, 1.2, 0, 6));
      }
      W.pdRim = rim;
      W.pd = { center: { x: PD.ox, z: PD.oz }, exits };
      if(L.version===6)S.decorateR6SideClue?.(RCTX);
      W.pdLight = dynamicLight(0x661111, 0.9, 30, PD.ox, 4, PD.oz);
    }

    {
      const O = { ox: -600, oz: -600 };
      addBox(mats.hczFloor === undefined ? mats.metal : zoneMats.HCZ.floor, 34, 1, 20, O.ox, -0.5, O.oz, 0, false);
      const outCols = [];
      W.outsideColliders = outCols;
      addBox(mats.metal, 34, 1.0, 0.4, O.ox, 0.5, O.oz + 10, 0, false);
      outCols.push(S.aabb(O.ox, O.oz + 10, 17, 0.3, 0, 1.2));
      addBox(mats.metal,34,1,.4,O.ox,.5,O.oz-10,0,false);
      outCols.push(S.aabb(O.ox,O.oz-10,17,.26,0,1.2));
      addBox(mats.metal, 0.4, 1.0, 20, O.ox - 17, 0.5, O.oz, 0, false);
      outCols.push(S.aabb(O.ox - 17, O.oz, 0.3, 10, 0, 1.2));
      addBox(mats.metal, 0.4, 1.0, 20, O.ox + 17, 0.5, O.oz, 0, false);
      outCols.push(S.aabb(O.ox + 17, O.oz, 0.3, 10, 0, 1.2));
      addBox(mats.dark, 10, 6, 4, O.ox, 3, O.oz + 12.5, 0, false);
      outCols.push(S.aabb(O.ox, O.oz + 12.5, 5, 2, 0, 6));
      for (const px of [-10, 10]) {
        addBox(mats.dark, 0.5, 6.5, 0.5, O.ox + px, 3.25, O.oz - 6, 0, false);
        outCols.push(S.aabb(O.ox + px, O.oz - 6, 0.4, 0.4, 0, 6.5));
        const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: 0xfff2cc }));
        head.position.set(O.ox + px, 6.3, O.oz - 6);
        scene.add(head);
        addLight(0xfff2cc, 1.1, 26, O.ox + px, 6, O.oz - 6);
      }
      const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.8, 40), new THREE.MeshBasicMaterial({ color: 0xc9a13b, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(O.ox, 0.02, O.oz - 4);
      scene.add(ring);
      const hg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ color: 0xc9a13b, transparent: true, opacity: 0.5 }));
      hg.rotation.x = -Math.PI / 2;
      hg.position.set(O.ox, 0.03, O.oz - 4);
      scene.add(hg);
      const starGeo = new THREE.BufferGeometry();
      const sp = new Float32Array(500 * 3);
      for (let i = 0; i < 500; i++) {
        const a = rng.range(0, 6.28), e = rng.range(0.05, 1.4);
        sp[i * 3] = O.ox + Math.cos(a) * Math.cos(e) * 180;
        sp[i * 3 + 1] = Math.sin(e) * 180 + 4;
        sp[i * 3 + 2] = O.oz + Math.sin(a) * Math.cos(e) * 180;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9fb3cc, size: 0.7, sizeAttenuation: false }));
      scene.add(stars);
      W.outside = { x: O.ox, z: O.oz, pad: { x: O.ox, z: O.oz - 4 } };
      addSign(S.makeSignTex('GATE B — 顶层平台', '等待撤离 · LZ-B', { border: '#7fbf6a' }), O.ox, 4.2, O.oz + 12.4 - 2.01, Math.PI, 5, 1.25);
    }

    // Bake soft floor contact under fixed furniture and along walls once.
    // A single 512² alpha atlas is shared by all tiles, even on mobile.
    function floorContact(){
      const size=512, stride=32, pixels=new Uint8Array(size*size*4);
      const texture=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
      texture.magFilter=texture.minFilter=THREE.LinearFilter;
      texture.needsUpdate=true;
      const paint=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
      let tile=0;
      for(const cell of L.cells.values()){
        if(S.r6HallHasPit?.(cell))continue;
        const x=S.worldX(cell.c),z=S.worldZ(cell.r);
        const u=tile%16*stride,v=Math.floor(tile/16)*stride;
        tile++;
        // Wall boxes on the south and west boundaries belong to neighbours.
        for(const owner of [cell,L.get(cell.c-1,cell.r),L.get(cell.c,cell.r-1)]){
          if(!owner)continue;
          for(const b of W.colliders.get(S.key(owner.c,owner.r))||[]){
            if(b.y0>.32||b.y1<.12||b.door)continue;
            const reach=b.y1>1.9?.88:.55;
            const left=Math.max(0,Math.floor((b.x0-x+4-reach)*4));
            const right=Math.min(31,Math.ceil((b.x1-x+4+reach)*4));
            const top=Math.max(0,Math.floor((b.z0-z+4-reach)*4));
            const bottom=Math.min(31,Math.ceil((b.z1-z+4+reach)*4));
            for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
              const px=x-4+(i+.5)*.25,pz=z-4+(j+.5)*.25;
              const dx=Math.max(0,b.x0-px,px-b.x1),dz=Math.max(0,b.z0-pz,pz-b.z1);
              const falloff=Math.max(0,1-Math.sqrt(dx*dx+dz*dz)/reach);
              const k=((v+j)*size+u+i)*4+3;
              pixels[k]=Math.max(pixels[k],142*falloff*falloff);
            }
          }
        }
        const geo=new THREE.PlaneGeometry(8,8).rotateX(-Math.PI/2),uv=geo.attributes.uv;
        for(let i=0;i<4;i++)uv.setXY(i,(u+.5+31*uv.getX(i))/size,(v+.5+31*(1-uv.getY(i)))/size);
        bucket(paint).push({geo,matrix:S.boxAt(x,.004,z)});
      }
    }
    if(L.revision>=10)floorContact();

    // Keep batching, but give the renderer spatial bounds instead of one uncullable map-sized mesh.
    for(const [mat,list] of buckets){
      const groups=new Map();
      for(const entry of list){
        const e=entry.matrix.elements,k=Math.floor(e[12]/24)+':'+Math.floor(e[14]/24);
        if(!groups.has(k))groups.set(k,[]);
        groups.get(k).push(entry);
      }
      for(const group of groups.values()){
        const merged=S.mergeGeos(group); if(!merged)continue;
        merged.computeBoundingSphere();
        const mesh=new THREE.Mesh(merged,mat);
        if(game.renderer?.shadowMap?.enabled&&!mat.transparent&&!mat.isMeshBasicMaterial){
          mesh.receiveShadow=true;
          mesh.castShadow=![mats.lczFloor,mats.hczFloor,mats.ezFloor,mats.ceil].includes(mat);
        }
        mesh.matrixAutoUpdate=false;scene.add(mesh);

      }
    }
    buckets.clear();prototypes.clear();
    // Reject whole static scene tiles beyond opaque facility fog. Dynamic actors, pickups,
    // doors, lights, and manually animated objects keep their own visibility.
    const tiles=new Map();
    for(const o of scene.children.slice()){
      if(!o.isMesh||o.matrixAutoUpdate!==false||!o.geometry?.boundingSphere)continue;
      const sphere=o.geometry.boundingSphere,k=Math.floor(sphere.center.x/24)+':'+Math.floor(sphere.center.z/24);
      let tile=tiles.get(k);if(!tile){tile={group:new THREE.Group(),bounds:new THREE.Box3()};tiles.set(k,tile);scene.add(tile.group);}
      o.geometry.computeBoundingBox();
      tile.bounds.union(o.geometry.boundingBox);
      tile.group.add(o);
    }
    const frustum=new THREE.Frustum(), projection=new THREE.Matrix4();
    // Render only door pairs on the visible side of a closed seal.
    // Crossing a half-open door still needs both rooms. Collision, sound
    // and simulation keep the complete graph regardless of render state.
    const portals=new Map(),seen=new Set();
    for(const c of L.cells.values()){
      const links=[];
      for(const [side,{dc,dr}] of Object.entries(S.DIRS)){
        if(c.open[side])links.push({other:L.get(c.c+dc,c.r+dr),door:c.doors[side]});
      }
      portals.set(c,links);
    }
    const pairs=L.doors.map(d=>{
      const dir=S.DIRS[d.side];
      return {d,a:L.get(d.c,d.r),b:L.get(d.c+dir.dc,d.r+dir.dr)};
    });
    W.cullTiles=()=>{
      const camera=game.camera, far=game.scene.fog.far+3;
      const clip=game.area==='facility'?far:300;
      if(camera.far!==clip){camera.far=clip;camera.updateProjectionMatrix();}
      camera.updateMatrixWorld();
      const {x,z}=camera.position;
      const here=game.area==='facility'&&L.get(S.colOf(x),S.rowOf(z));
      seen.clear();
      if(here&&!game.noclip){
        seen.add(here);
        for(const c of seen)for(const {door,other} of portals.get(c)){
          if(door&&!door.broken&&door.amount<=.001)continue;
          if(!seen.has(other)&&Math.hypot(S.worldX(other.c)-x,S.worldZ(other.r)-z)<far+6)seen.add(other);
        }
      }
      for(const {d,a,b} of pairs){
        const show=(!seen.size||seen.has(a)||seen.has(b))&&Math.hypot(d.x-x,d.z-z)<far+3;
        d.grp.visible=d.readerMesh.visible=show;
      }
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      for(const t of tiles.values()){
        t.group.visible=t.bounds.distanceToPoint(camera.position)<far && frustum.intersectsBox(t.bounds);
      }
    };

    const doorGrid=new Map();
    for(const d of L.doors){
      const k=S.key(S.colOf(d.x),S.rowOf(d.z));
      if(!doorGrid.has(k))doorGrid.set(k,[]);
      doorGrid.get(k).push(d);
    }
    W.extraColliders = {};
    if (S.buildExtraAreas) S.buildExtraAreas(RCTX);
    S.buildR6Maintenance?.(RCTX);
    S.buildStorage939?.(RCTX);
    S.buildIntake(RCTX);
    const indices=new Map();
    W.nearby=function(name,x,z,area,range=1){
      const list=W[name];let ix=indices.get(name);
      if(!ix||ix.len!==list.length||ix.first!==list[0]||ix.last!==list.at(-1)){
        ix={len:list.length,first:list[0],last:list.at(-1),bins:new Map(),cache:new Map()};indices.set(name,ix);
        for(const item of list){const k=(item.area||'facility')+':'+S.key(S.colOf(item.x),S.rowOf(item.z));if(!ix.bins.has(k))ix.bins.set(k,[]);ix.bins.get(k).push(item);}
      }
      const c=S.colOf(x),r=S.rowOf(z),k=area+':'+S.key(c,r)+':'+range;
      if(ix.cache.has(k))return ix.cache.get(k);
      const result=[];for(let i=c-range;i<=c+range;i++)for(let j=r-range;j<=r+range;j++){const bin=ix.bins.get(area+':'+S.key(i,j));if(bin)result.push(...bin);}
      if(ix.cache.size>=128)ix.cache.clear();ix.cache.set(k,result);return result;
    };
    const broadPhase=new Map();
    W.collidersNear = function (x, z, area) {
      if (area === 'pd') return W.pdColliders.concat(W.pdRim);
      if (area === 'outside') return W.outsideColliders;
      if (area !== 'facility' && area !== undefined && area !== null) {
        const list = W.extraColliders[area] || [];
        const out = [];
        for (const b of list) {
          const bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2;
          if (Math.abs(bx - x) < 16 && Math.abs(bz - z) < 16) out.push(b);
        }
        return out;
      }
      const c = S.colOf(x), r = S.rowOf(z);
      const index=S.key(c,r);
      let cached=broadPhase.get(index);
      if(!cached){
        cached={fixed:[],doors:[]};broadPhase.set(index,cached);
        for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++){
          const k=S.key(c+dc,r+dr),li=W.colliders.get(k);if(li)cached.fixed.push(...li.filter(b=>b.y0<1.78&&b.y1>.08));
          const doors=doorGrid.get(k);if(doors)cached.doors.push(...doors);
        }
      }
      let out=cached.fixed;
      for(const d of cached.doors)if(!d.broken&&d.amount<.7&&Math.abs(d.x-x)<6&&Math.abs(d.z-z)<6){
        if(out===cached.fixed)out=out.slice();out.push(d.aabb);
      }
      return out;
    };

    building=false;
    return W;
  };
})(window.SCP);
