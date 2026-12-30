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

  // Each wing has its own junction graph. Subdivide links into real, playable
  // corridor cells, then attach labs only where a single doorway is possible.
  function buildWing(z, rng, get, cells, link, district) {
    const light=z.name==='LCZ', heavy=z.name==='HCZ';
    const width=light?6:heavy?5:4;
    const left=4-2*rng.int(1,width-2);
    const make=(x,y)=>{
      const c=makeCell(x,y);
      cells.set(S.key(x,y),c);
      return c;
    };
    const nodes=[],edges=[],groups=new Map();
    for(let y=z.r0+1;y<z.r1;y+=2)for(let i=0;i<width;i++){
      const x=left+i*2,c=make(x,y);
      nodes.push(c);groups.set(c,c);
      if(i)edges.push([get(x-2,y),c]);
      if(y>z.r0+1)edges.push([get(x,y-2),c]);
    }
    const root=c=>groups.get(c)===c?c:root(groups.get(c));
    const extras=[];
    function join([a,b]){
      const mid=make((a.c+b.c)/2,(a.r+b.r)/2);
      link(a,mid);link(mid,b);
      return mid;
    }
    // Random spanning tree, then independent circuits. Each extra link
    // can be taken out of service without cutting the route to any lab.
    // R11: parallel through aisles linked by a service spine. Each pair of
    // adjacent cross aisles has a different transfer point. The remaining
    // links below become detours, including the optional encounter routes.
    const order=rng.shuffle(edges);
    if(district){
      const columns=rng.shuffle(Array.from({length:width},(_,i)=>left+2*i));
      const spine=([a,b])=>a.r===b.r || a.c===columns[(a.r-z.r0-1)/2];
      order.sort((a,b)=>Number(spine(b))-Number(spine(a)));
    }
    for(const edge of order){
      const [a,b]=edge.map(root);
      if(a===b)extras.push(edge);
      else {groups.set(a,b);join(edge);}
    }
    const loops=rng.int(light||heavy?3:2,light?5:4);
    rng.shuffle(extras).slice(0,loops).forEach((edge,i)=>{
      const mid=join(edge);
      if(light&&i<2)mid.bypass=true;
      if((light&&i===2)||(heavy&&i===0))mid.hazardRoute=true;
    });
    for(const [y,dy] of [[z.r0,1],[z.r1,-1]]){
      const port=make(4,y);
      link(port,get(4,y+dy));
    }
    const degree=c=>Object.values(c.open).filter(Boolean).length;
    let need=(light?18:heavy?14:11)-nodes.filter(c=>degree(c)===1).length;
    // Prefer junctions over splitting a straight hall. Preserve unbroken
    // stretches for the side suites, encounter halls and industrial pits.
    const trunk=[...cells.values()].filter(c=>c.zone===z.name && c.r>z.r0 && c.r<z.r1 && !c.bypass && !c.hazardRoute);
    const sites=[];
    for(const c of trunk)for(const {dc,dr} of Object.values(S.DIRS)){
      const x=c.c+dc,y=c.r+dr;
      if(!get(x,y))sites.push({c,x,y,score:rng.next()+(degree(c)===3?.42:0)});
    }
    sites.sort((a,b)=>b.score-a.score);
    for(const {c,x,y} of sites){
      if(!need)break;
      if(get(x,y)||degree(c)<2)continue;
      link(c,make(x,y));need--;
    }
    if(need)return false;
    const straights=trunk.filter(c=>degree(c)===2&&(c.open.n&&c.open.s||c.open.e&&c.open.w));
    return straights.length>=(light?4:heavy?2:3);
  }

  function genOnce(seedStr, revision) {
    const version=revision>=9?6:revision;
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

    if(revision>=9){
      for(const z of zones)if(!buildWing(z,rng,get,cells,link,revision===11))return null;
    } else if(version===6) {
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
        if (cell.zone !== zone || cell.special || cell.bypass) continue;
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
    // Route distance is measured along passages, including bends. Rank
    // each objective relative to its wing entrance, before random labs.
    const depths=new Map();
    if(revision>=9)for(const z of zones){
      const first=get(4,z.r0),q=[first];
      depths.set(first,0);
      for(const c of q)for(const [side,{dc,dr}] of Object.entries(S.DIRS)){
        if(!c.open[side])continue;
        const next=get(c.c+dc,c.r+dr);
        if(next.zone!==z.name||depths.has(next))continue;
        depths.set(next,depths.get(c)+1);q.push(next);
      }
    }
    const ranks={storage:0,testroom:.17,room914:.46,surveillance:.85,room049:.14,
      room008:.85,room079:.32,eleccenter:.1,sroom:.53,gateaentrance:.92};
    function place(zone, type, doorLevel, fromEnd, minDist) {
      let pool = fromEnd ? endroomsOf(zone) : corridorsOf(zone);
      if(revision>=9){
        if(!fromEnd){
          pool=pool.filter(c=>c.hazardRoute);
        }else if(type in ranks){
          pool.sort((a,b)=>depths.get(a)-depths.get(b));
          const at=Math.round((pool.length-1)*ranks[type]);
          pool=[pool[at]];
        }else if(minDist){
          const far=pool.filter(c=>depths.get(c)>=minDist);
          if(far.length)pool=far;
        }
      }else if (minDist) {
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

    const plan=[
      ['LCZ', 'storage', 0, true, 2],
      ['LCZ', 'room914', version===6?2:1, true, 2],
      ['LCZ', 'office2', 1, true, 2],
      ['LCZ', 'medbay', 0, true, 2],
      ['LCZ', 'gasCorridor', null, false, 3],
      ['LCZ', 'archive', 0, true, 2],
      ['LCZ', 'dcell', 0, true, 3],
      ['LCZ', 'surveillance', version===6?3:1, true, 3],
      ['LCZ', 'testroom', 1, true, 3],
      ['LCZ', 'room012', 1, true, 4],
      ['LCZ', 'room205', 0, true, 4],
      ['LCZ', 'roompj', 1, true, 3],
      ['LCZ', 'room1123', 0, true, 4],
      ['LCZ', 'room1162', 0, true, 4],
      ['LCZ', 'roomscps2', 1, true, 4],
      ['LCZ', 'storage939', 2, true, 5],
      ['LCZ', 'recursive', 0, true, 5],
      ['LCZ', 'closets', 0, true, 3],
      ['LCZ', 'room055', 0, true, 4],
      ['HCZ', 'server', 2, true],
      ['HCZ', 'chamber106', version===6?4:2, true],
      ['HCZ', 'armory', 2, true],
      ['HCZ', 'corridor096', null, false],
      ['HCZ', 'room008', version===6?4:2, true],
      ['HCZ', 'room035', 2, true],
      ['HCZ', 'room049', 2, true],
      ['HCZ', 'room513', 2, true],
      ['HCZ', 'coffin', 2, true],
      ['HCZ', 'room966', 2, true],
      ['HCZ', 'testroom682', 2, true],
      ['HCZ', 'nuke', version===6?5:3, true],
      ['HCZ', 'pipes', 0, true],
      ['HCZ', 'tunnelgate', 2, true],
      ['EZ', 'office4', 3, true],
      ['EZ', 'medbay2', 0, true],
      ['EZ', 'lobby', 0, true],
      [version===6?'HCZ':'EZ', 'room079', version===6?4:3, true],
      ['EZ', 'cafeteria', 0, true],
      ['EZ', 'eleccenter', 3, true],
      ['EZ', 'gateaentrance', 5, true],
      ['EZ', 'offices', 3, true],
      ['EZ', 'sroom', 4, true],
      ['EZ', 'toilets', 0, true],
      ['EZ', 'offices2', 0, true],
      ['EZ', 'servers3', 0, true],
    ];
    // Stable order preserves R5/R6 door IDs. New runs reserve the critical
    // path first, so a low-priority room cannot take the early card slot.
    if(revision>=9)plan.sort((a,b)=>Number(b[1] in ranks)-Number(a[1] in ranks));
    for(const args of plan)place(...args);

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

    return { version, revision, seed: seedStr, cells, doors, get, start: { c: 4, r: 0 } };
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
  // Stretch a cut across each wing after its rooms and readers have been
  // assigned. Shift the outer half only, so the two checkpoints stay aligned.
  function extendWing(L,zone) {
    const wing=[...L.cells.values()].filter(c=>c.zone===zone);
    const cuts=new Map();
    for(const c of wing)if(c.open.e){
      if(!cuts.has(c.c))cuts.set(c.c,[]);
      cuts.get(c.c).push([c,L.get(c.c+1,c.r)]);
    }
    const candidates=[...cuts].filter(([,links])=>links.some(pair=>pair.every(c=>!c.special)));
    const score=links=>links.reduce((s,[a,b])=>s+(
      a.special||b.special ? -1 : a.bypass||b.bypass||a.sideType||b.sideType ? 1 : 3
    ),0);
    const [seam,links]=S.makeRng(L.seed+':span:'+zone).shuffle(candidates)
      .sort((a,b)=>score(b[1])-score(a[1]))[0];
    const width=links.length<=4?3:2;
    const east=seam>=4;
    const moved=wing.filter(c=>east?c.c>seam:c.c<=seam);
    for(const c of moved)L.cells.delete(S.key(c.c,c.r));
    for(const c of moved){
      c.c+=east?width:-width;
      L.cells.set(S.key(c.c,c.r),c);
      for(const d of Object.values(c.doors))if(d&&c.doors[d.side]===d)d.c=c.c;
    }
    for(const [a,b] of links){
      const door=a.doors.e;
      const span=[];
      for(let i=1;i<=width;i++){
        const c=makeCell(a.c+i,a.r);
        c.open.e=c.open.w=true;
        c.span={index:i,length:width};
        L.cells.set(S.key(c.c,c.r),c);
        span.push(c);
      }
      if(door?.side==='e'){
        b.doors.w=null;
        span[0].doors.w=door;
      }else if(door){
        a.doors.e=null;
        span.at(-1).doors.e=door;
      }
    }
  }
  function finishLayout(L,seed){
    L.originalSeed=seed;
    if(L.version===6){S.assignR6Side?.(L);S.assignR6Halls?.(L);}
    // Keep old door IDs intact. A forest vestibule needs a straight EZ
    // passage, never a side compartment, encounter route or transit span.
    const candidates=[...L.cells.values()].filter(c=>c.zone==='EZ'&&!c.special&&!c.sideType&&!c.hazardRoute&&
      Object.values(c.open).filter(Boolean).length===2&&(c.open.n&&c.open.s||c.open.e&&c.open.w));
    const empty=candidates.filter(c=>!c.hallType);
    const choices=empty.length?empty:candidates;
    if(choices.length){
      choices.sort((a,b)=>a.r-b.r||a.c-b.c);
      const vestibule=choices[Math.floor(choices.length*.6)];
      if(L.version===5)vestibule.legacyForest=true;
      else vestibule.hallType='room860';
    }
    return L;
  }
  S.genLayout=function(seed,version=11){
    for(let i=0;i<30;i++){
      const L=genOnce(seed+(i?'#'+i:''),version===10?9:version);
      if(L&&version>=10){
        finishLayout(L,seed);
        if(version===11&&![...L.cells.values()].some(c=>c.hallType==='room860'))continue;
        for(const zone of ['LCZ','HCZ','EZ'])extendWing(L,zone);
        L.revision=version;
        if(S.checkSolvable(L))return L;
        continue;
      }
      if(L&&S.checkSolvable(L)) return finishLayout(L,seed);
    }
    // R6 retries never weaken door tiers. Preserve legacy R5 seed repair.
    if (version >= 6) throw new Error('地图校验失败：检查点或必经房间不可达');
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

  // A link is navigable only when both rooms agree about the aperture
  // and share the same door. Do not follow one-sided or stale connections.
  S.canTraverse = function (from, side, next, pass) {
    const dir = S.DIRS[side];
    if (!next || !dir || !from.open[side] || !next.open[dir.opp] ||
        from.c + dir.dc !== next.c || from.r + dir.dr !== next.r) return false;
    const door = from.doors[side];
    return door === next.doors[dir.opp] && (!door || !pass || pass(door));
  };

  S.findPath = function (L, from, to, passFn) {
    if (!from || !to) return null;
    from = L.get(from.c, from.r);
    to = L.get(to.c, to.r);
    if (!from || !to) return null;
    if (from === to) return [from];
    const prev = new Map([[from, null]]);
    const q = [from];
    for (let head = 0; head < q.length; head++) {
      const cur = q[head];
      for (const side in S.DIRS) {
        if (!cur.open[side]) continue;
        const dir = S.DIRS[side];
        const next = L.get(cur.c + dir.dc, cur.r + dir.dr);
        if (prev.has(next) || !S.canTraverse(cur, side, next, passFn)) continue;
        prev.set(next, cur);
        if (next === to) {
          const path = [];
          for (let p = next; p; p = prev.get(p)) path.push(p);
          return path.reverse();
        }
        q.push(next);
      }
    }
    return null;
  };

  // Match buildWallSide in map.js. Wall segments overlap the 2.6 m opening
  // by half their 0.4 m thickness. Both ends of the clipped ray must fit.
  const wallHalf = .2, gapHalf = 1.3 - wallHalf;
  function fitsOpening(offset, travel, lateral, slide, width, radius) {
    let lo = 0, hi = 1;
    if (travel !== 0) {
      const a = (-width - offset) / travel, b = (width - offset) / travel;
      lo = Math.max(0, Math.min(a, b));
      hi = Math.min(1, Math.max(a, b));
      if (lo > hi) return true;
    } else if (Math.abs(offset) > width) return true;
    return Math.abs(lateral + slide * lo) < radius && Math.abs(lateral + slide * hi) < radius;
  }
  function wallClear(cell, side, offset, travel, lateral, slide, doorMin) {
    if(cell.span&&((side==='e'&&cell.span.index<cell.span.length)||
      (side==='w'&&cell.span.index>1)))return fitsOpening(offset,travel,lateral,slide,wallHalf,1.78);
    if (!cell.open[side] || !fitsOpening(offset, travel, lateral, slide, wallHalf, gapHalf)) return false;
    const door = cell.doors[side];
    if (!door || door.broken) return true;
    // Panel centres and thickness follow W.updateDoor. A partially opened
    // panel can still occlude a ray passing near a jamb.
    const gap = door.amount >= doorMin ? 1.3 * .98 * door.amount - .045 : 0;
    return fitsOpening(offset, travel, lateral, slide, .09, gap);
  }

  S.losClear = function (L, x1, z1, x2, z2, doorMin = .25) {
    const dx = x2 - x1, dz = z2 - z1;
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
    const endC = S.colOf(x2), endR = S.rowOf(z2);
    let cell = L.get(S.colOf(x1), S.rowOf(z1));
    if (!cell || !L.get(endC, endR)) return false;
    const h = S.CELL / 2, inner = h - wallHalf;
    // Grid traversal visits exactly the rooms crossed by the segment.
    let enter = 0;
    for (;;) {
      const ox = x1 - S.worldX(cell.c), oz = z1 - S.worldZ(cell.r);
      const tx = cell.c === endC ? Infinity : ((dx > 0 ? h : -h) - ox) / dx;
      const tz = cell.r === endR ? Infinity : ((dz > 0 ? h : -h) - oz) / dz;
      const exit = Math.min(1, tx, tz);
      const x = ox + enter * dx, z = oz + enter * dz;
      const u = dx * (exit - enter), v = dz * (exit - enter);
      if (Math.max(x, x + u) >= inner && !wallClear(cell, 'e', x - h, u, z, v, doorMin)) return false;
      if (Math.min(x, x + u) <= -inner && !wallClear(cell, 'w', x + h, u, z, v, doorMin)) return false;
      if (Math.max(z, z + v) >= inner && !wallClear(cell, 's', z - h, v, x, u, doorMin)) return false;
      if (Math.min(z, z + v) <= -inner && !wallClear(cell, 'n', z + h, v, x, u, doorMin)) return false;
      if (cell.c === endC && cell.r === endR) return true;
      enter = exit;
      const side = tx < tz ? (dx > 0 ? 'e' : 'w') : (dz > 0 ? 's' : 'n');
      const dir = S.DIRS[side];
      const next = L.get(cell.c + dir.dc, cell.r + dir.dr);
      if (!S.canTraverse(cell, side, next)) return false;
      cell = next;
    }
  };
})(window.SCP);
