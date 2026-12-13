/* Facility props and compatibility entry points; characters are authored in character-art.js. */
window.SCP=window.SCP||{};
(function(S){
  const M=S.models={};
  function cyl(rt,rb,h,seg,material,x,y,z){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);m.position.set(x,y,z);return m;
  }
  function box(w,h,d,material,x,y,z){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);return m;
  }
  M.dclass=(variant=0)=>S.characters.create('dclass',variant);
  M.mtf=(role='mtf')=>S.characters.create(role);
  M.build173=()=>S.characters.create('173');
  M.build106=()=>S.characters.create('106');
  M.build096=()=>S.characters.create('096');
  M.build049=()=>S.characters.create('049');
  M.build939=()=>S.characters.create('939');
  M.build966=()=>S.characters.create('966');
  M.build513_1=()=>S.characters.create('513-1');
  M.buildBear=(_T,ears)=>S.characters.create(ears?'1048-A':'1048');
  M.buildDuck=()=>S.characters.create('duck');
  M.makeDesk = function (m, w) {
    const g = new THREE.Group();
    const W = w || 1.6;
    const top = box(W, 0.06, 0.8, m.wood || m.dark, 0, 0.75, 0);
    g.add(top);
    for (const sx of [-W / 2 + 0.08, W / 2 - 0.08]) {
      g.add(box(0.05, 0.72, 0.66, m.dark, sx, 0.37, 0));
    }
    g.add(box(W - 0.2, 0.5, 0.05, m.dark, 0, 0.45, -0.33));
    return g;
  };

  M.makeChair = function (m) {
    const g = new THREE.Group();
    g.add(box(0.44, 0.06, 0.44, m.dark, 0, 0.45, 0));
    g.add(box(0.44, 0.5, 0.05, m.dark, 0, 0.7, -0.2));
    for (const sx of [-0.18, 0.18]) for (const sz of [-0.18, 0.18]) g.add(cyl(0.02, 0.02, 0.45, 5, m.metal, sx, 0.22, sz));
    return g;
  };

  M.makeCrate = function (m, s) {
    const g = new THREE.Group();
    const S = s || 1;
    g.add(box(0.9 * S, 0.8 * S, 0.9 * S, m.wood || m.dark, 0, 0.4 * S, 0));
    for (const y of [0.12, 0.68]) for (const dz of [-1, 1]) g.add(box(0.94 * S, 0.08, 0.04, m.metal, 0, y * S, dz * 0.46 * S));
    return g;
  };

  M.makeBarrel = function (m) {
    const g = new THREE.Group();
    g.add(cyl(0.3, 0.3, 0.9, 12, m.rust || m.metal, 0, 0.45, 0));
    for (const y of [0.18, 0.45, 0.72]) g.add(cyl(0.315, 0.315, 0.04, 12, m.dark, 0, y, 0));
    return g;
  };

  M.makeTerminal = function (m, screenMat) {
    const g = new THREE.Group();
    g.add(box(0.5, 0.08, 0.4, m.dark, 0, 0.78, 0));
    g.add(box(0.5, 0.4, 0.34, m.dark, 0, 1.0, -0.02));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), screenMat || m.screen);
    scr.position.set(0, 1.02, 0.16);
    g.add(scr);
    g.add(box(0.44, 0.06, 0.16, m.dark, 0, 0.82, 0.1));
    g.add(cyl(0.03, 0.05, 0.74, 6, m.dark, 0, 0.38, 0));
    return g;
  };

  M.makeLampFixture = function (m) {
    const g = new THREE.Group();
    g.add(box(0.62, 0.05, 0.28, m.dark, 0, 0, 0));
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.2), m.lightPanel);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.03;
    glow.name = 'lampGlow';
    g.add(glow);
    return g;
  };
})(window.SCP);
