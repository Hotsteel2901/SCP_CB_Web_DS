window.SCP = window.SCP || {};
(function (S) {
  S.hashStr = function (str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  S.mulberry32 = function (a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  S.makeRng = function (seedStr) {
    let state = S.hashStr(String(seedStr)) >>> 0;
    const f = () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ state >>> 15, state | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const rng = {
      next: f, getState: () => state, setState: v => { state = v >>> 0; },
      range: (a, b) => a + f() * (b - a),
      int: (a, b) => Math.floor(a + f() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(f() * arr.length)],
      chance: (p) => f() < p,
      shuffle: (arr) => {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(f() * (i + 1));
          const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
        return arr;
      }
    };
    return rng;
  };
  S.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  S.lerp = (a, b, t) => a + (b - a) * t;
  S.dist2d = (x1, z1, x2, z2) => Math.hypot(x2 - x1, z2 - z1);
  S.angleLerp = function (a, b, t) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  };

  S.CELL = 8;
  S.worldX = (c) => (c - 4) * S.CELL;
  S.worldZ = (r) => r === 0 ? 0 : -r * S.CELL;
  S.colOf = (x) => Math.round(x / S.CELL + 4);
  S.rowOf = (z) => Math.round(-z / S.CELL);

  S.texturedBoxGeo = function (w, h, d, uvScale) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    const s = uvScale || 4;
    for (let f = 0; f < 6; f++) {
      for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s);
      }
    }
    return g;
  };

  // Expand indices directly into the final buffers. Templates are shared by
  // hundreds of placements, so never apply transforms to source geometry.
  S.mergeGeos = function (list) {
    let total=0;
    for(const {geo} of list) total+=(geo.index||geo.attributes.position).count;
    const pos=new Float32Array(total*3), nor=new Float32Array(total*3), uv=new Float32Array(total*2);
    const normalMatrix=new THREE.Matrix3(), v=new THREE.Vector3();
    let cursor=0;
    for(const {geo,matrix} of list){
      const a=geo.attributes, count=(geo.index||a.position).count;
      if(matrix)normalMatrix.getNormalMatrix(matrix);
      for(let j=0;j<count;j++,cursor++){
        const i=geo.index?geo.index.getX(j):j;
        v.fromBufferAttribute(a.position,i);
        if(matrix)v.applyMatrix4(matrix);
        v.toArray(pos,cursor*3);
        v.fromBufferAttribute(a.normal,i);
        if(matrix)v.applyNormalMatrix(normalMatrix);
        v.toArray(nor,cursor*3);
        if(a.uv){
          uv[cursor*2]=a.uv.getX(i);
          uv[cursor*2+1]=a.uv.getY(i);
        }
      }
    }
    const out=new THREE.BufferGeometry();
    out.setAttribute('position',new THREE.BufferAttribute(pos,3));
    out.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    return out;
  };

  S.boxAt = function (x, y, z, w, h, d, ry) {
    const m = new THREE.Matrix4();
    if (ry) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0));
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    } else {
      m.makeTranslation(x, y, z);
    }
    return m;
  };

  S.aabb = function (x, z, hw, hd, y0, y1) {
    return { x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y0: y0 === undefined ? 0 : y0, y1: y1 === undefined ? 3 : y1 };
  };
  S.pointInAabb = function (x, y, z, b) {
    return x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0 && y <= b.y1;
  };
  S.segmentHitsBox = function (x,z,a,b,box) {
    let lo=0,hi=1;
    for (const [p,d,min,max] of [[x,a-x,box.x0,box.x1],[z,b-z,box.z0,box.z1]]) {
      if (Math.abs(d)<1e-8) { if (p<min||p>max) return false; continue; }
      const t0=(min-p)/d,t1=(max-p)/d;
      lo=Math.max(lo,Math.min(t0,t1)); hi=Math.min(hi,Math.max(t0,t1));
      if (lo>hi) return false;
    }
    return hi>0.03&&lo<0.97;
  };
  S.rayBox3=function(x,y,z,a,b,c,q){
    let lo=.005,hi=.995;
    for(const [p,d,min,max] of [[x,a-x,q.x0,q.x1],[y,b-y,q.y0,q.y1],[z,c-z,q.z0,q.z1]]){
      if(Math.abs(d)<1e-8){if(p<min||p>max)return false;continue;}
      const t=(min-p)/d,u=(max-p)/d;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>hi)return false;
    }return true;
  };
  S.circleVsAabb = function (px, pz, r, b) {
    const cx = S.clamp(px, b.x0, b.x1);
    const cz = S.clamp(pz, b.z0, b.z1);
    const dx = px - cx, dz = pz - cz;
    return dx * dx + dz * dz < r * r;
  };
  S.resolveCircle = function (px, pz, r, boxes) {
    let x = px, z = pz;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const b of boxes) {
        const cx = S.clamp(x, b.x0, b.x1);
        const cz = S.clamp(z, b.z0, b.z1);
        let dx = x - cx, dz = z - cz;
        let d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 < 1e-9) {
          const l = Math.min(x - b.x0, b.x1 - x);
          const t = Math.min(z - b.z0, b.z1 - z);
          if (l < t) { x = (x - b.x0 < b.x1 - x) ? b.x0 - r : b.x1 + r; }
          else { z = (z - b.z0 < b.z1 - z) ? b.z0 - r : b.z1 + r; }
        } else {
          const d = Math.sqrt(d2);
          x = cx + (dx / d) * r;
          z = cz + (dz / d) * r;
        }
        moved = true;
      }
      if (!moved) break;
    }
    return { x, z };
  };
})(window.SCP);
