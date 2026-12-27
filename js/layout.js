window.SCP = window.SCP || {};
(function (S) {
  S.DIRS = {
    n: { dc: 0, dr: 1, opp: 's' },
    s: { dc: 0, dr: -1, opp: 'n' },
    e: { dc: 1, dr: 0, opp: 'w' },
    w: { dc: -1, dr: 0, opp: 'e' }
  };
  S.key = (c, r) => c + ',' + r;
  S.zoneOf = function (r) {
    if (r <= 6) return 'LCZ';
    if (r === 7) return 'CPA';
    if (r <= 14) return 'HCZ';
    if (r === 15) return 'CPB';
    if (r <= 22) return 'EZ';
    return 'GATE';
  };
  S.zoneLabel = {
    LCZ: '轻收容区 LIGHT CONTAINMENT',
    CPA: '检查点 A — CHECKPOINT',
    HCZ: '重收容区 HEAVY CONTAINMENT',
    CPB: '检查点 B — CHECKPOINT',
    EZ: '入口区 ENTRANCE ZONE',
    GATE: 'B 大门 GATE B'
  };

  function makeCell(c, r) {
    return {
      c, r, zone: S.zoneOf(r),
      open: { n: false, s: false, e: false, w: false },
      doors: { n: null, s: null, e: null, w: null },
      special: null, visited: false, items: []
    };
  }

  function genOnce(seedStr, version) {
    const rng = S.makeRng(seedStr);
    const cells = new Map();
    const get = (c, r) => cells.get(S.key(c, r));
    const zones = [
      { name: 'LCZ', r0: 0, r1: 6, entry: [4, 1] },
      { name: 'HCZ', r0: 8, r1: 14, entry: [4, 8] },
      { name: 'EZ', r0: 16, r1: 22, entry: [4, 16] }
    ];
    if(version===5) for (const z of zones)
      for (let r = z.r0; r <= z.r1; r++)
        for (let c = 0; c < 9; c++)
          cells.set(S.key(c, r), makeCell(c, r));
    cells.set(S.key(4, 7), makeCell(4, 7));
    cells.set(S.key(4, 15), makeCell(4, 15));
    cells.set(S.key(4, 23), makeCell(4, 23));

    function link(a, b) {
      for (const d in S.DIRS) {
        const dd = S.DIRS[d];
        if (a.c + dd.dc === b.c && a.r + dd.dr === b.r) {
          a.open[d] = true; b.open[dd.opp] = true;
          return;
        }
      }
    }
    function unlink(a, b) {
      for (const d in S.DIRS) {
        const dd = S.DIRS[d];
        if (a.c + dd.dc === b.c && a.r + dd.dr === b.r) {
          a.open[d] = false; b.open[dd.opp] = false;
          return;
        }
      }
    }

    if(version===6) {
      // Alternate long halls and side rooms. Main routes never pass through a locked laboratory.
      const ensure=(x,r)=>{let c=get(x,r);if(!c){c=makeCell(x,r);cells.set(S.key(x,r),c);}return c;};
      for(const z of zones){
        const spines=[];
        for(let i=1;i<=5;i+=2){
          const y=z.r0+i,lo=rng.int(-1,1),hi=rng.int(7,9);
          for(let x=lo;x<=hi;x++){const c=ensure(x,y);if(x>lo)link(get(x-1,y),c);}
          spines.push({y,lo,hi});
        }
        const seedLeaf=(x,y,sy)=>link(ensure(x,y),get(x,sy));
        for(const [i,y] of [z.r0,z.r0+2,z.r0+4,z.r1].entries()){
          const before=spines[i-1],after=spines[i],ports=new Set();
          if(before&&after){
            const lo=Math.max(before.lo,after.lo),hi=Math.min(before.hi,after.hi);
            for(const x of [rng.int(lo,3),rng.int(5,hi)]){
              ports.add(x);seedLeaf(x,y,before.y);seedLeaf(x,y,after.y);
            }
          }else{ports.add(4);seedLeaf(4,y,(before||after).y);}
          const choices=[];
          for(let x=Math.min(before?.lo??10,after?.lo??10);x<=Math.max(before?.hi??-5,after?.hi??-5);x++){
            if(ports.has(x))continue;
            const halls=[before,after].filter(h=>h&&x>=h.lo&&x<=h.hi);
            if(halls.length)choices.push([x,rng.pick(halls).y]);
          }
          // Reserve enough cul-de-sacs for every keyed side room. Leave voids instead of filling every tile.
          for(const [x,sy] of rng.shuffle(choices).slice(0,z.name==='LCZ'?6:z.name==='HCZ'?5:4))seedLeaf(x,y,sy);
        }
      }
    } else for (const z of zones) {
      const inZone = (c, r) => c >= 0 && c < 9 && r >= z.r0 && r <= z.r1 && !(z.name === 'LCZ' && c === 4 && r === 0);
      const start = get(z.entry[0], z.entry[1]);
      const stack = [start];
      const seen = new Set([S.key(start.c, start.r)]);
      while (stack.length) {
        const cur = stack[stack.length - 1];
        const opts = [];
        for (const d in S.DIRS) {
          const dd = S.DIRS[d];
          const nc = cur.c + dd.dc, nr = cur.r + dd.dr;
          if (inZone(nc, nr) && !seen.has(S.key(nc, nr))) opts.push(get(nc, nr));
        }
        if (!opts.length) { stack.pop(); continue; }
        const nxt = rng.pick(opts);
        link(cur, nxt);
        seen.add(S.key(nxt.c, nxt.r));
        stack.push(nxt);
      }
      const extra = Math.floor(seen.size * 0.16);
      let tries = 0, added = 0;
      while (added < extra && tries < 400) {
        tries++;
        const c = rng.int(0, 8), r = rng.int(z.r0, z.r1);
        if (!inZone(c, r)) continue;
        const a = get(c, r);
        const d = rng.pick(['n', 's', 'e', 'w']);
        const dd = S.DIRS[d];
        if (!inZone(c + dd.dc, r + dd.dr)) continue;
        if (a.open[d]) continue;
        link(a, get(c + dd.dc, r + dd.dr));
        added++;
      }
    }

    link(get(4, 0), get(4, 1));
    link(get(4, 6), get(4, 7)); link(get(4, 7), get(4, 8));
    link(get(4, 14), get(4, 15)); link(get(4, 15), get(4, 16));
    link(get(4, 22), get(4, 23));

    const doors = [];
    let doorId = 0;
    function addDoor(cell, side, opts) {
      const dd = S.DIRS[side];
      const other = get(cell.c + dd.dc, cell.r + dd.dr);
      if (!other || cell.doors[side]) return null;
      const door = Object.assign({
        id: doorId++, c: cell.c, r: cell.r, side,
        level: 0, checkpoint: false, big: false, locked: false,
        open: false, amount: 0, broken: false
      }, opts || {});
      doors.push(door);
      cell.doors[side] = door;
      other.doors[dd.opp] = door;
      return door;
    }

    get(4, 0).special = { type: 'chamber173' };
    addDoor(get(4, 0), 'n', { big: true, locked: true, level: 0 });
    addDoor(get(4, 7), 's', { big: true, checkpoint: true, level: 2 });
    addDoor(get(4, 7), 'n', { big: true, checkpoint: true, level: 0 });
    addDoor(get(4, 15), 's', { big: true, checkpoint: true, level: 3 });
    addDoor(get(4, 15), 'n', { big: true, checkpoint: true, level: 0 });
    addDoor(get(4, 23), 's', { big: true, checkpoint: true, level: 5 });
    get(4, 7).special = { type: 'checkpoint', label: 'A' };
    get(4, 15).special = { type: 'checkpoint', label: 'B', tesla: true };
    get(4, 23).special = { type: 'gateB' };

    function opensCount(cell) {
      let n = 0;
      for (const d in S.DIRS) if (cell.open[d]) n++;
      return n;
    }
    function endroomsOf(zone) {
      const out = [];
      for (const cell of cells.values())
        if (cell.zone === zone && !cell.special && opensCount(cell) === 1) out.push(cell);
      return rng.shuffle(out);
    }
    function corridorsOf(zone) {
      const out = [];
      for (const cell of cells.values()) {
        if (cell.zone !== zone || cell.special) continue;
        if (cell.open.n && cell.open.s && !cell.open.e && !cell.open.w) out.push(cell);
        else if (cell.open.e && cell.open.w && !cell.open.n && !cell.open.s) out.push(cell);
      }
      return rng.shuffle(out);
    }
    function anyFree(zone) {
      const out = [];
      for (const cell of cells.values())
        if (cell.zone === zone && !cell.special) out.push(cell);
      return rng.shuffle(out);
    }
    function place(zone, type, doorLevel, fromEnd, minDist) {
      let pool = fromEnd ? endroomsOf(zone) : corridorsOf(zone);
      if (minDist) {
        const far = pool.filter((c) => Math.abs(c.c - 4) + Math.abs(c.r - 0) >= minDist);
        if (far.length) pool = far;
        else {
          const alt = anyFree(zone).filter((c) => Math.abs(c.c - 4) + Math.abs(c.r - 0) >= minDist);
          if (alt.length) pool = alt;
        }
      }
      if (!pool.length) pool = anyFree(zone);
      const cell = pool[0];
      if (!cell) return null;
      cell.special = { type };
      if (fromEnd && doorLevel !== null) {
        for (const d in S.DIRS) {
          if (cell.open[d] && !cell.doors[d]) {
            addDoor(cell, d, { level: doorLevel });
            break;
          }
        }
      }
      return cell;
    }

    place('LCZ', 'storage', 0, true, 2);
    place('LCZ', 'room914', version===6?2:1, true, 2);
    place('LCZ', 'office2', 1, true, 2);
    place('LCZ', 'medbay', 0, true, 2);
    place('LCZ', 'gasCorridor', null, false, 3);
    place('LCZ', 'archive', 0, true, 2);
    place('LCZ', 'dcell', 0, true, 3);
    place('LCZ', 'surveillance', version===6?3:1, true, 3);
    place('LCZ', 'testroom', 1, true, 3);
    place('LCZ', 'room012', 1, true, 4);
    place('LCZ', 'room205', 0, true, 4);
    place('LCZ', 'roompj', 1, true, 3);
    place('LCZ', 'room1123', 0, true, 4);
    place('LCZ', 'room1162', 0, true, 4);
    place('LCZ', 'roomscps2', 1, true, 4);
    place('LCZ', 'storage939', 2, true, 5);
    place('LCZ', 'recursive', 0, true, 5);
    place('LCZ', 'closets', 0, true, 3);
    place('LCZ', 'room055', 0, true, 4);
    place('HCZ', 'server', 2, true);
    place('HCZ', 'chamber106', version===6?4:2, true);
    place('HCZ', 'armory', 2, true);
    place('HCZ', 'corridor096', null, false);
    place('HCZ', 'room008', version===6?4:2, true);
    place('HCZ', 'room035', 2, true);
    place('HCZ', 'room049', 2, true);
    place('HCZ', 'room513', 2, true);
    place('HCZ', 'coffin', 2, true);
    place('HCZ', 'room966', 2, true);
    place('HCZ', 'testroom682', 2, true);
    place('HCZ', 'nuke', version===6?5:3, true);
    place('HCZ', 'pipes', 0, true);
    place('HCZ', 'tunnelgate', 2, true);
    place('EZ', 'office4', 3, true);
    place('EZ', 'medbay2', 0, true);
    place('EZ', 'lobby', 0, true);
    place(version===6?'HCZ':'EZ', 'room079', version===6?4:3, true);
    place('EZ', 'cafeteria', 0, true);
    place('EZ', 'eleccenter', 3, true);
    place('EZ', 'gateaentrance', 5, true);
    place('EZ', 'offices', 3, true);
    place('EZ', 'sroom', 4, true);
    place('EZ', 'toilets', 0, true);
    place('EZ', 'offices2', 0, true);
    place('EZ', 'servers3', 0, true);

    for (const cell of cells.values()) {
      if (cell.special || cell.zone === 'CPA' || cell.zone === 'CPB' || cell.zone === 'GATE') continue;
      for (const d of ['n', 'e']) {
        if (!cell.open[d] || cell.doors[d]) continue;
        const dd = S.DIRS[d];
        const other = get(cell.c + dd.dc, cell.r + dd.dr);
        if (!other || other.special) continue;
        if (rng.chance(0.38)) addDoor(cell, d, { level: 0 });
      }
    }

    const scatterTable = {
      LCZ: [['battery', 0.10], ['doc_brief', 0.05], ['eyedrops', 0.07], ['firstaid', 0.05],
        ['doc173', 0.04], ['card', 0.03], ['electronics', 0.03], ['dori', 0.03], ['cigarette', 0.02]],
      HCZ: [['battery', 0.08], ['firstaid', 0.07], ['eyedrops', 0.06], ['doc106', 0.04],
        ['keycard2', 0.03], ['syringe', 0.04], ['vest', 0.03], ['dl1', 0.03], ['d106_2', 0.02]],
      EZ: [['firstaid', 0.07], ['eyedrops', 0.05], ['doc_ez', 0.05], ['battery', 0.06],
        ['keycard3', 0.03], ['joint', 0.02], ['hand', 0.02], ['dsn', 0.03], ['drand1', 0.02]]
    };
    for (const cell of cells.values()) {
      if (cell.special) continue;
      const table = scatterTable[cell.zone];
      if (!table) continue;
      for (const [id, p] of table) {
        if (rng.chance(p)) {
          cell.items.push({ id, dx: rng.range(-2.2, 2.2), dz: rng.range(-2.2, 2.2) });
          break;
        }
      }
    }

    return { version, seed: seedStr, cells, doors, get, start: { c: 4, r: 0 } };
  }

  // These stages are backed by actual guaranteed pickups and both exit rooms.
  const PROGRESSION_ROOMS = [
    ['storage',0],['testroom',1],['server',2],['chamber106',2],
    ['office4',3],['eleccenter',3],['room079',3],['sroom',4],['gateaentrance',5],['gateB',5]
  ];
  S.PROGRESSION_ROOMS=Object.freeze(PROGRESSION_ROOMS.map(Object.freeze));
  // Validate the post-breach facility graph. A high card alone cannot lift
  // either lockdown. Each stage must be reachable before its reward is used.
  // The final stage covers both exits and both optional branch controls.
  const r6Stages = [
    [0, 0, ['storage']],
    [1, 0, ['testroom']],
    [2, 0, ['room914']],
    [3, 0, ['surveillance']],
    [3, 1, ['room049']],
    [4, 1, ['chamber106', 'room008', 'room079']],
    [4, 2, ['eleccenter', 'sroom']],
    [5, 2, ['nuke', 'gateaentrance', 'gateB']]
  ];
  function validateR6(L, rooms) {
    const start = L.get(4, 0);
    if (!start || start !== rooms.get('chamber173')) return false;
    const graph = new Map();
    for (const cell of L.cells.values()) {
      const edges = [];
      graph.set(cell, edges);
      for (const side in S.DIRS) {
        const door = cell.doors[side];
        if (!cell.open[side]) {
          if (door) return false;
          continue;
        }
        const {dc, dr, opp} = S.DIRS[side];
        const next = L.get(cell.c + dc, cell.r + dr);
        if (!next?.open[opp] || next.doors[opp] !== door) return false;
        // The scripted opening releases only the spawn door.
        if (door?.broken || (door?.locked && cell !== start && next !== start)) continue;
        const seal = door?.checkpoint ? (door.r === 7 ? 1 : door.r === 15 ? 2 : 0) : 0;
        edges.push({next, level: door?.level ?? 0, seal});
      }
    }
    function reach(card, cleared) {
      const seen = new Set([start]);
      for (const cell of seen) {
        for (const edge of graph.get(cell)) {
          if (edge.level <= card && edge.seal <= cleared) seen.add(edge.next);
        }
      }
      return seen;
    }
    for (const [card, cleared, targets] of r6Stages) {
      const seen = reach(card, cleared);
      if (!targets.every(type => seen.has(rooms.get(type)))) return false;
      if (card === 5 && seen.size !== graph.size) return false;
    }
    // Even an early level-five upgrade must respect both lockdowns.
    for (const cell of reach(5, 0)) if (cell.r >= 7) return false;
    for (const cell of reach(5, 1)) if (cell.r >= 15) return false;
    return true;
  }
  S.checkSolvable=function(L){
    const rooms=new Map(Array.from(L.cells.values()).filter(c=>c.special).map(c=>[c.special.type,c]));
    if (L.version === 6) return validateR6(L, rooms);
    return PROGRESSION_ROOMS.every(([name,key])=>S.findPath(L,L.get(4,0),rooms.get(name),d=>d.level<=key));
  };
  function finishLayout(L,seed){
    L.originalSeed=seed;
    if(L.version===6){S.assignR6Side?.(L);S.assignR6Halls?.(L);}
    return L;
  }
  S.genLayout=function(seed,version=6){
    for(let i=0;i<30;i++){
      const L=genOnce(seed+(i?'#'+i:''),version);
      if(S.checkSolvable(L)) return finishLayout(L,seed);
    }
    // R6 retries never weaken door tiers. Preserve legacy R5 seed repair.
    if (version === 6) throw new Error('地图校验失败：检查点或必经房间不可达');
    // Repair only non-checkpoint route blockers; never reduce the zone or B-gate tier.
    const L=genOnce(seed+'#fallback',version);
    const rooms=new Map(Array.from(L.cells.values()).filter(c=>c.special).map(c=>[c.special.type,c]));
    for(const [name,key] of PROGRESSION_ROOMS){
      const path=S.findPath(L,L.get(4,0),rooms.get(name),d=>!d.checkpoint||d.level<=key);
      if(!path) throw new Error('地图无有效必经路线：'+name);
      for(let i=1;i<path.length;i++){
        const p=path[i-1],c=path[i];
        const dir=Object.keys(S.DIRS).find(k=>p.c+S.DIRS[k].dc===c.c&&p.r+S.DIRS[k].dr===c.r);
        const d=p.doors[dir];if(d&&!d.checkpoint&&d.level>key)d.level=key;
      }
    }
    if(!S.checkSolvable(L)) throw new Error('地图校验失败');
    return finishLayout(L,seed);
  };

  S.findPath = function (L, from, to, passFn) {
    if (!from||!to) return null;
    const startK = S.key(from.c, from.r);
    const goalK = S.key(to.c, to.r);
    if (startK === goalK) return [from];
    const prev = new Map();
    const q = [from];
    prev.set(startK, null);
    for(let head=0;head<q.length;head++) {
      const cur = q[head];
      for (const d in S.DIRS) {
        if (!cur.open[d]) continue;
        const door = cur.doors[d];
        if (door && passFn && !passFn(door)) continue;
        const dd = S.DIRS[d];
        const nxt = L.get(cur.c + dd.dc, cur.r + dd.dr);
        if (!nxt) continue;
        const k = S.key(nxt.c, nxt.r);
        if (prev.has(k)) continue;
        prev.set(k, cur);
        if (k === goalK) {
          const path = [nxt];
          let p = cur;
          while (p) { path.unshift(p); p = prev.get(S.key(p.c, p.r)); }
          return path;
        }
        q.push(nxt);
      }
    }
    return null;
  };

  S.losClear = function (L, x1, z1, x2, z2, doorMin) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.ceil(dist / 0.4));
    let pc = S.colOf(x1), pr = S.rowOf(z1);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + (x2 - x1) * t;
      const z = z1 + (z2 - z1) * t;
      const c = S.colOf(x), r = S.rowOf(z);
      if (c !== pc || r !== pr) {
        const a = L.get(pc, pr);
        if (!a) return false;
        let moved = false;
        for (const d in S.DIRS) {
          const dd = S.DIRS[d];
          if (pc + dd.dc === c && pr + dd.dr === r) {
            if (!a.open[d]) return false;
            const door = a.doors[d];
            if (door && door.amount < (doorMin === undefined ? 0.25 : doorMin)) return false;
            moved = true;
            break;
          }
        }
        if (!moved) return false;
        pc = c; pr = r;
      }
      const cell = L.get(pc, pr);
      if (!cell) return false;
      const lx = x - S.worldX(pc), lz = z - S.worldZ(pr);
      const H = S.CELL / 2;
      if (Math.abs(lx) > H - 0.25 || Math.abs(lz) > H - 0.25) {
        let nearOpening = false;
        if (Math.abs(lz) > H - 0.25) {
          const d = lz < 0 ? 'n' : 's';
          if (cell.open[d] && Math.abs(lx) < 1.6) nearOpening = true;
        }
        if (Math.abs(lx) > H - 0.25) {
          const d = lx > 0 ? 'e' : 'w';
          if (cell.open[d] && Math.abs(lz) < 1.6) nearOpening = true;
        }
        if (!nearOpening) return false;
      }
    }
    return true;
  };
})(window.SCP);
