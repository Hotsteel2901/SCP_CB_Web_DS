window.SCP = window.SCP || {};
(function (S) {
  'use strict';
  const KEY = 'scpcb.rebuild.checkpoint.v1';
  const nums = ['time','hp','stamina','blink','blinkCount','doorsOpened','blinkTimer','blinkWindow','recallTimer','recallWindow','noDrain','lightsOut','regent','holeCool','healOverTime','blurTime'];
  const flags = ['audio106','magnets106','maintenancePowered','sideMaynard','sideHarp','sideConference','sideDrL','sideDrLEcho','sideArchiveHint','side714','side1025','side860','side427','generator049','feed049','baitTaken','released035','lockdownLifted','sealed008','power','remoteDoors','warheadsOn','remoteDet','contained106','recallBait','tunnelCode','gateUnlocked','blinking'];
  const npcKeys = ['p173','p106','p096','p049','p939','p966','p1048','p513','p035','p0492','dclass'];
  const npcFields = ['placed','warned','seenT','hit','laugh','moan','hasLastSeen','lastSeenX','lastSeenZ','buttonTimer','naturalRise','fatigue','hunt','x','y','z','yaw','state','t','active','scripted','moving','dead','nextPuddle','puddleLife','chaseLimit','unseen','postCooldown','disabled','announced','stun','breakT','breaks','reloc','cool','sitPose','life','atk','on','seen','warn','touched','spoken','lastHeardX','lastHeardZ','lastHeardTTL'];
  const roomFields = ['type','done','count','timer','phase','loops','armed'];
  const npcFlags = new Set(['placed','warned','hasLastSeen','naturalRise','hunt','active','scripted','moving','dead','disabled','announced','sitPose','on']);
  const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const isFlag = x => typeof x === 'boolean';
  const finite = Number.isFinite;
  const label = x => typeof x === 'string' && x.length <= 128;
  const validFields = (o,keys,check) => isRecord(o) && keys.every(k => !Object.hasOwn(o,k) || check(o[k]));
  function validNpc(n) {
    if (!isRecord(n)) return false;
    if (n.target != null && !(coord(n.target.x) && coord(n.target.z))) return false;
    return npcFields.every(k => {
      if (!Object.hasOwn(n,k)) return true;
      if (k === 'state') return label(n[k]);
      if (npcFlags.has(k)) return isFlag(n[k]);
      return ['x','y','z'].includes(k) ? coord(n[k]) : finite(n[k]);
    });
  }
  function validRoster(roster,arrays) {
    return isRecord(roster) && Object.entries(roster).every(([k,n]) =>
      arrays.includes(k) ? Array.isArray(n) && n.length <= 256 && n.every(validNpc) : validNpc(n));
  }
  function validEffects(s) {
    if (s.effects !== undefined && !validFields(s.effects,['gasExposure'],finite)) return false;
    if (s.tesla && (!label(s.tesla.state) || !validFields(s.tesla,['t','cool'],finite))) return false;
    if (s.puddle && (!coord(s.puddle.x) || !coord(s.puddle.z) || !validFields(s.puddle,['size','t'],finite))) return false;
    if (s.timed === undefined) return true;
    return isRecord(s.timed) && Object.entries(s.timed).every(([k,v]) => v === null ||
      (finite(v?.t) && validFields(v,['tick','phase','cd','t2'],finite) && validFields(v,['msg'],isFlag) &&
       (!['stamEffect','blinkEffect'].includes(k) || finite(v.mult))));
  }
  function supported(s) {
    return s?.v === 1 && (s.layoutVersion === undefined || [5,6].includes(s.layoutVersion));
  }
  const pick = (o, fields) => Object.fromEntries(fields.filter(k => ['number','string','boolean'].includes(typeof o[k]) && (typeof o[k] !== 'number' || Number.isFinite(o[k]))).map(k => [k,o[k]]));
  const keyItem = id => id === null || typeof id === 'string' && Object.hasOwn(S.ITEMS,id);
  const pickupAreas=new Set(['facility','maintenance','pd','odim','forest','intake','gatea','outside']);
  const coord = x => Number.isFinite(x) && Math.abs(x) < 10000;
  function parse(raw) {
    if (!raw || raw.length > 1500000) return null;
    try {
      const s = JSON.parse(raw);
      if (!supported(s) || typeof s.seed !== 'string' || !s.seed || s.seed.length > 128 || S.progress.difficulty(s.diff) !== s.diff) return null;
      if (!s.player || !['x','z','yaw','pitch'].every(k => coord(s.player[k]))) return null;
      if (!Array.isArray(s.slots) || s.slots.length !== 10 || !s.slots.every(keyItem)) return null;
      if (!Array.isArray(s.doors) || !s.doors.every((d,i) => d && d.id === i && [d.open,d.locked,d.broken].every(isFlag) && validFields(d,['closeAt'],finite) && Number.isFinite(d.amount) && d.amount >= 0 && d.amount <= 1) || !Array.isArray(s.pickups) || s.pickups.length > 4096) return null;
      if (!s.pickups.every(p => p && (p.area===undefined||pickupAreas.has(p.area)) && p.id !== null && keyItem(p.id) && [p.x,p.y0,p.z].every(coord) && typeof p.taken === 'boolean')) return null;
      if (!s.fields || !Number.isFinite(s.fields.hp) || s.fields.hp <= 0 || s.fields.hp > 100 || !s.worn || !s.elec || !Array.isArray(s.elec.up) || s.elec.up.length !== 4 || !s.elec.up.every(v=> typeof v === 'boolean')) return null;
      if (!s.s914 || !keyItem(s.s914.item) || !keyItem(s.s914.pending) || !Number.isInteger(s.s914.setting) || s.s914.setting < 0 || s.s914.setting > 4 || !Number.isFinite(s.s914.busy)) return null;
      if (!Array.isArray(s.visited) || !Array.isArray(s.events) || !Number.isInteger(s.rng) || !s.npcs || !s.infect) return null;
      if (!validFields(s.fields,nums,finite) || !validFields(s.fields,flags,isFlag) || s.fields.blinkWindow <= 0) return null;
      if (!validFields(s.worn,['gasmask','hazmat','scp714','scp427','scp148','mask1499','snavUlt'],isFlag) ||
          !validFields(s.worn,['nvg','vest'],v=>v===false || keyItem(v))) return null;
      if (s.equipped !== undefined && (!validFields(s.equipped,['snav','gasmask'],isFlag) ||
          !validFields(s.equipped,['radio'],v=>[0,1,2].includes(v)))) return null;
      if (s.s914.busy < 0 || s.s914.item && s.s914.pending || s.rng < 0 || s.rng > 0xffffffff) return null;
      if (!validFields(s.infect,['t049','t008'],finite) || !validEffects(s)) return null;
      if (!s.visited.every(label) || !s.events.every(e=>label(e?.type) && finite(e.t))) return null;
      if (s.roomEvents !== undefined && !(Array.isArray(s.roomEvents) && s.roomEvents.every(e =>
        label(e?.type) && validFields(e,['count','timer','phase','loops'],finite) && validFields(e,['done','armed'],isFlag)))) return null;
      if (!validRoster(s.npcs,['dclass']) || (s.extra !== undefined && !validRoster(s.extra,['list','p939','p966','zombies']))) return null;
      return s;
    } catch (_) { return null; }
  }
  function read() { try { return parse(localStorage.getItem(KEY)); } catch (_) { return null; } }
  function status() {
    let raw;
    try { raw=localStorage.getItem(KEY); } catch (_) { return 'unavailable'; }
    if (raw === null) return 'empty';
    if (parse(raw)) return 'valid';
    if (raw.length <= 1500000) {
      try {
        const s=JSON.parse(raw);
        if (Number.isInteger(s?.v) && !supported(s)) return 'unsupported';
      } catch (_) { /* Malformed JSON is reported as invalid. */ }
    }
    return 'invalid';
  }
  function clear() { try { localStorage.removeItem(KEY); return true; } catch (_) { return false; } }
  function write(g, quitting) {
    if (!S.progress.canSave(g, quitting)) return false;
    const npcs = {};
    for (const k of npcKeys) {
      const n = g.npcs[k]; if (!n) continue;
      npcs[k] = Array.isArray(n) ? n.map(e => pick(e,npcFields)) : pick(n,npcFields);
    }
    const extra={};
    for(const k of ['list','p939','p966','zombies','bear','bearA','stalker','p372']){
      const n=g.npcs.extra?.[k]; if(!n) continue;
      const snap=e=>Object.assign(pick(e,npcFields),{target:e.target&&pick(e.target,['x','z'])});
      extra[k]=Array.isArray(n)?n.map(snap):snap(n);
    }
    const s = {v:1,layoutVersion:g.layout.version,seed:g.seed,diff:g.difficulty,rng:g.rng.getState(),player:pick(g.player,['x','z','yaw','pitch']),
      slots:g.inv.slots, equipped:g.inv.equipped, worn:g.worn, fields:pick(g,[...nums,...flags]),
      s914:{setting:g.s914.setting,item:g.s914.item,pending:g.s914.pending || null,busy:g.s914.busy},
      elec:g.elec, infect:g.infect, effects:pick(g,['gasExposure']), tesla:g.world.tesla ? pick(g.world.tesla,['state','t','cool']) : null,
      timed:Object.fromEntries(['disease','stomach','stamEffect','blinkEffect'].map(k=>[k,g[k]||null])),
      events:g.events.filter(e=>!e.done).map(e=>pick(e,['type','t'])),
      visited:[...g.layout.cells].filter(([,c])=>c.visited).map(([k])=>k),
      doors:g.layout.doors.map(d=>pick(d,['id','open','locked','broken','amount','closeAt'])),
      pickups:g.world.pickups.map(p=>pick(p,['id','x','y0','z','taken','area'])),
      extra, roomEvents:g.world.events?.map(e=>pick(e,roomFields)) || [],
      puddle:g.npcs.p106.puddle ? pick(g.npcs.p106.puddle,['x','z','size','t']) : null,npcs};
    try {
      const raw=JSON.stringify(s);
      if (!parse(raw)) return false;
      const previous=localStorage.getItem(KEY);
      if (previous !== null && !parse(previous)) {
        // Preserve unknown future versions verbatim. A quota failure must leave the original slot intact.
        const backup=KEY+'.recovery.'+Date.now();
        const archived=localStorage.getItem(backup);
        if (archived !== null && archived !== previous) return false;
        if (archived === null) localStorage.setItem(backup,previous);
      }
      localStorage.setItem(KEY,raw);
      return true;
    } catch (_) { return false; }
  }
  function restore(g,s) {
    if (g.layout.doors.length !== s.doors.length) throw new Error('门控快照与地图不匹配');
    g.breach=true; g.introLock173=false; g.introSteps=[];
    Object.assign(g,pick(s.fields,[...nums,...flags])); Object.assign(g.player,pick(s.player,['x','z','yaw','pitch']));
    g.inv.slots=s.slots.slice(); if(s.equipped)Object.assign(g.inv.equipped,pick(s.equipped,['gasmask','snav','radio']));
    Object.assign(g.worn,pick(s.worn,Object.keys(g.worn)));
    g.s914={setting:s.s914.setting,item:s.s914.item,pending:s.s914.pending,busy:s.s914.busy}; g.elec={up:s.elec.up.slice(),count:s.elec.up.filter(Boolean).length};
    g.infect={t049:0,t008:0,...pick(s.infect,['t049','t008'])};
    for(const k of ['disease','stomach','stamEffect','blinkEffect']){
      const v=s.timed?.[k]; if(v&&typeof v==='object')g[k]=pick(v,['name','t','mult','tick','type','phase','cd','t2','msg']);
    }
    if(s.effects)Object.assign(g,pick(s.effects,['gasExposure']));
    if (s.tesla && g.world.tesla) Object.assign(g.world.tesla,pick(s.tesla,['state','t','cool']));
    g.events=s.events.filter(e=>e && ['blackout','radioChatter'].includes(e.type)&&Number.isFinite(e.t)).map(e=>pick(e,['type','t']));
    const visits=new Set(s.visited); for (const [k,c] of g.layout.cells) c.visited=visits.has(k);
    for (const d of g.layout.doors) { const src=s.doors[d.id]; if (!src || src.id!==d.id) throw new Error('门控快照校验失败'); Object.assign(d,pick(src,['open','locked','broken','amount','closeAt'])); g.world.updateDoor(d); }
    S.syncR6Side?.(g); // Unlock side-door colliders before validating a position in the doorway.
    if (!g.layout.get(S.colOf(g.player.x),S.rowOf(g.player.z)) || !g.world.isWalkable(g.player.x,g.player.z,0.27)) {
      const sp=g.world.spawn.chamber; g.player.x=sp.x; g.player.z=sp.z;
    }
    for (const p of g.world.pickups) { g.scene.remove(p.sprite); p.sprite.material.dispose(); }
    g.world.pickups.length=0;
    for (const rec of s.pickups) { const p=g.world.addPickup(rec.id,rec.x,rec.y0,rec.z,rec.area||'facility'); p.taken=rec.taken; p.sprite.visible=!p.taken; }
    for (const k of npcKeys) {
      const np=g.npcs[k], src=s.npcs[k]; if (!np||!src) continue;
      function apply(n,r) {
        if (!r) return;
        if (k==='dclass' && r.dead) g.npcs.killDClass(g.npcs.dclass.indexOf(n),true);
        Object.assign(n,pick(r,npcFields)); n.path=null; n.repath=0;
        if (n.mesh) { n.mesh.position.set(n.x,n.y||0,n.z); if (Number.isFinite(n.yaw)) n.mesh.rotation.y=n.yaw; }
      }
      Array.isArray(np) ? np.forEach((n,i)=>apply(n,src[i])) : apply(np,src);
    }
    if(s.extra){
      if(s.extra.stalker&&g.spawnStalker) g.spawnStalker();
      for(const k of ['list','p939','p966','zombies','bear','bearA','stalker','p372']){
        const n=g.npcs.extra?.[k],r=s.extra[k]; if(!n||!r)continue;
        const apply=(e,v)=>{
          if(!e||!v)return;
          Object.assign(e,pick(v,npcFields)); e.route=null;e.path=null;e.routeTime=0;
          if(v.target&&coord(v.target.x)&&coord(v.target.z))e.target=pick(v.target,['x','z']);
          if(e.mesh&&coord(e.x)&&coord(e.z)){e.mesh.position.set(e.x,0,e.z); if(e.on!==undefined)e.mesh.visible=e.on;}
        };
        if(Array.isArray(n)&&Array.isArray(r))n.forEach((e,i)=>apply(e,r[i]));else apply(n,r);
      }
    }
    if (s.roomEvents) g.world.events?.forEach((e,i)=>{
      const r=s.roomEvents[i];
      if (r && r.type===e.type) Object.assign(e,pick(r,roomFields));
    });
    S.characters.pose096(g.npcs.p096.mesh,g.npcs.p096.state==='idle');
    if(g.npcs.p106.state==='recall')g.npcs.p106.mesh.visible=true;
    if (s.puddle && coord(s.puddle.x) && coord(s.puddle.z)) {
      g.npcs.p106.puddle=g.world.addPuddle(s.puddle.x,s.puddle.z, Math.max(0.5,Math.min(5,s.puddle.size||2)));
      g.npcs.p106.puddle.t=s.puddle.t||0;
    }
    g.rng.setState(s.rng);
    g.setFog('facility');
    g.refreshEquipment();
    window.document?.body.classList.toggle('blink',!!g.blinking);
  }
  S.checkpoint=Object.freeze({key:KEY,parse,read,status,write,restore,clear});
})(window.SCP);
