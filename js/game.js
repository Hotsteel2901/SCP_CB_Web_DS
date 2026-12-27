window.SCP = window.SCP || {};
(function (S) {
  const $ = (id) => document.getElementById(id);
  const A = S.audio;

  const DEATHS = {
    d173: { title: '你死了', body: '事件记录 #173-BR-09\n\n回收人员在走廊中发现 D-9341，颈椎完全断裂，死亡时间与最近一次监控盲区吻合。\n\n结论：与 SCP-173 共处时，请保持注视。不要眨眼。' },
    d096: { title: '你死了', body: '事件记录 #096-KL-22\n\n现场残骸无法通过常规手段辨认，DNA 比对确认为 D-9341。\n\n附注：调阅监控确认，对象曾直视 SCP-096 的面部。后续无需继续调查。' },
    dpd: { title: '你消失了', body: '事件记录 #106-PD-\u2588\u2588\n\nD-9341 的生命体征于 \u2588\u2588:\u2588\u2588 从站点内网消失，最后位置无法确定。\n\n口袋维度中没有救援。' },
    dtesla: { title: '你死了', body: '事件记录 #EZ-TG-04\n\n检查点 B 特斯拉门放电记录显示一次 480kV 峰值放电。\n\n医疗报告：心搏骤停，全身三度电灼伤。下次听到充能声时，请退后。' },
    dgas: { title: '你死了', body: '事件记录 #LCZ-VNT-11\n\nD-9341 因吸入高浓度消毒剂蒸汽窒息死亡。\n\n附注：仓储间内明明有一只防毒面具。' },
    d049: { title: '你死了', body: '事件记录 #049-TREAT\n\nSCP-049 对 D-9341 进行了"治疗"。\n\n对象在数分钟后失去意识，随后被记录为新的 SCP-049-2 实例。\n\n结论：项目所说的"瘟疫"可能真的存在——只是它的疗法比疾病更致命。' },
    d008: { title: '你死了', body: '事件记录 #008-INF\n\nD-9341 感染了僵尸瘟疫。\n\n记录显示对象在最后阶段仍试图走向医务室。尸检报告已封存。\n\n附注：防化服可以隔绝气溶胶，但拦不住已经进入血液的东西。' },
    d939: { title: '你死了', body: '事件记录 #939-HUNT\n\nD-9341 的遗体在储藏区被发现，创伤符合 SCP-939 的捕食方式。\n\n调查记录：走廊内的脚步声记录显示，对象在被捕食前曾奔跑约 40 米。\n\n它们看不见你。它们只是听得见你。' },
    d966: { title: '你死了', body: '事件记录 #966-REM\n\nD-9341 在走廊内失去生命体征。体表无外伤，脑活动在死亡前出现长时间的异常波动。\n\n建议：在 966 活动区域内始终保持清醒，并配备夜视设备。' },
    d035: { title: '你死了', body: '事件记录 #035-POS\n\nD-9341 与 SCP-035 发生了物理接触。\n\n对象目前仍在使用 D-9341 的身体活动，并向回收人员微笑。\n\n处理建议：不要回话。' },
    d1048: { title: '你死了', body: '事件记录 #1048-A\n\n回收人员在走廊内发现 D-9341，记录显示，走廊的尖啸停止后，对象出现了异常生长。\n\n现场有一只由耳朵构成的泰迪熊。它没有动。' },
    d513: { title: '你死了', body: '事件记录 #513-1\n\nD-9341 的遗体面朝墙壁，双手捂住耳朵。\n\n调查结论：对象在此前摇响了 SCP-513。\n\n记录到此为止——因为写下这段话的人后来也摇响了它。' },
    d012: { title: '你死了', body: '事件记录 #012\n\n人员在未完成的乐谱旁发现了 D-9341。乐谱上出现了新的笔迹。' },
    d205: { title: '你死了', body: '事件记录 #205-SHADOW\n\nD-9341 被发现在 SCP-205 的灯光下死亡，面部肌肉呈现极度的恐惧。\n\n监控显示，死亡前 20 秒内走廊里没有其他人。' },
    d1123: { title: '你死了', body: '事件记录 #1123-MEM\n\nD-9341 在接触 SCP-1123 后陷入长达 6 分钟的无意识状态，随后死亡。\n\n对象在最后说了一句话，记录为："他们让我数到最后一排。"' },
    d1162: { title: '你死了', body: '事件记录 #1162-GIFT\n\nD-9341 在从墙洞中取出物品后因失血过多死亡。\n\n墙壁内未发现任何可以容纳这些物品的空间。' },
    d1025: { title: '你死了', body: '事件记录 #1025-READ\n\nD-9341 死于未经治疗的急性阑尾炎。\n\n附注：对象在此之前阅读了 SCP-1025 的第 47 页。' },
    d0492: { title: '你死了', body: '事件记录 #049-2\n\nD-9341 在近距离遭到一名 SCP-049-2 实例的攻击。\n\n实例的前身是本站的一名研究人员。它已经不会再回答了。\n\n附注：SCP-500 可以清除感染，但不能让已经站起来的人重新躺下去。' },
    d1499: { title: '你死了', body: '事件记录 #1499-1\n\nD-9341 在摘下面具前被 1499-1 实例追上。\n\n现场只有面具。面具里面的镜片是干净的。' },
    d860: { title: '你死了', body: '事件记录 #860-2\n\nD-9341 在 SCP-860-1 的针叶林中被 860-2 追上。\n\n探索记录：跑向小木屋。它比人快。' },
    d427: { title: '你死了', body: '事件记录 #427-MUT\n\nD-9341 长时间佩戴 SCP-427，身体结构发生不可逆的改变。\n\n挂坠仍挂在它的脖子上。' },
    d895: { title: '你死了', body: '事件记录 #895-CAM\n\nD-9341 在 SCP-895 收容间的监控画面前停留了太久。\n\n现场没有发现外伤。' },
    d294: { title: '你死了', body: '事件记录 #294-SCP\n\nD-9341 从 SCP-294 中取出了一种液体，并在无人阻止的情况下喝下了它。' },
    dconsole: { title: '你死了', body: '[数据删除]' }
  };

  const G = {
    state: 'menu', area: 'facility',
    dead: false, uiOpen: 0, pointerLocked: false,
    keys: {}, sens: 0.0024, volume: 0.8,
    blink: 1, blinking: false, blinkTimer: 0, noDrain: 0, blinkCount: 0,
    stamina: 1, hp: 100,
    player: { x: 0, z: 0, yaw: 0, pitch: 0 },
    lookDir: { x: 0, z: -1 },
    time: 0, breach: false, lightsOut: 0,
    doorsOpened: 0, msgQ: [],
    s914: { setting: 2, item: null, busy: 0 },
    loops: {}, events: [], introSteps: [], introLock173: true,
    pd: null, worn: { gasmask: false, hazmat: false, nvg: null, vest: null, scp714: false, scp427: false, scp148: false, mask1499: false, snavUlt: false },
    consoleOpen: false, god: false, noclip: false, noclipSpeed: 12,
    notarget: false, infStamina: false, superman: false, wire: false,
    showFps: false, debugHud: false, fogOverride: null,
    power: false, remoteDoors: true, difficulty: 'safe', transition: null, elec: { up: [false, false, false, false], count: 0 },
    audio106:false,magnets106:true,generator049:false,feed049:false,warheadsOn: true, remoteDet: true, contained106: false, recallBait: false,
    tunnelCode: false, gateUnlocked: false, holeCool: 0, blurTime: 0,
    disease: null, stomach: null, stamEffect: null, blinkEffect: null,
    regent: 0, bEnd: null, gateAState: null, forest: null, odim: null,
    odimMesh: null, monsterMesh: null, odimHint: false, DEATHS_EXT: {},
    lastEnding: null, touchAxis: { x: 0, y: 0 }, touchSprint: false
  };
  S.game = G;

  function fmtTime(t) {
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  G.msg = function (text, color) {
    const el = document.createElement('div');
    el.className = 'msg';
    if (color) el.style.borderLeftColor = color;
    el.textContent = S.i18n.display(text);
    $('msgs').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .6s'; }, 2600);
    setTimeout(() => el.remove(), 3300);
  };
  let subTimer = null;
  G.subtitle = function (text, dur) {
    $('subtitle').textContent = S.i18n.display(text);
    clearTimeout(subTimer);
    subTimer = setTimeout(() => { $('subtitle').textContent = ''; }, dur || 4500);
  };
  G.announce = function (en, zh) {
    A.alarmPing();
    setTimeout(() => A.speak(en), 300);
    G.subtitle(S.i18n.t('【广播】'+zh,'PA · '+en),6000);
  };

  function setFog(area) {
    const ex = S.AREA_FOG && S.AREA_FOG[area];
    if (ex) {
      G.scene.fog.color.setHex(ex.fog);
      G.scene.fog.near = ex.near; G.scene.fog.far = ex.far;
      G.renderer.setClearColor(ex.clear);
      G.hemi.color.setHex(ex.hemi); G.hemi.groundColor.setHex(ex.ground);
      G.hemi.intensity = ex.hi;
    } else if (area === 'intake') {
      G.scene.fog.color.setHex(0x0c171c); G.scene.fog.near=2;G.scene.fog.far=26;
      G.renderer.setClearColor(0x0c171c);G.hemi.color.setHex(0x9cc6ce);G.hemi.groundColor.setHex(0x262f32);G.hemi.intensity=.41;
    } else if (area === 'pd') {
      G.scene.fog.color.setHex(0x150404);
      G.scene.fog.near = 1; G.scene.fog.far = 19;
      G.renderer.setClearColor(0x150404);
      G.hemi.color.setHex(0x663333); G.hemi.groundColor.setHex(0x140505);
      G.hemi.intensity = 0.5;
    } else if (area === 'outside') {
      G.scene.fog.color.setHex(0x04060c);
      G.scene.fog.near = 10; G.scene.fog.far = 220;
      G.renderer.setClearColor(0x04060c);
      G.hemi.color.setHex(0x223048); G.hemi.groundColor.setHex(0x0a0c10);
      G.hemi.intensity = 0.55;
    } else {
      G.scene.fog.color.setHex(0x000000);
      G.scene.fog.near = 2; G.scene.fog.far = 27;
      G.renderer.setClearColor(0x000000);
      G.hemi.color.setHex(0x9aa5b5); G.hemi.groundColor.setHex(0x20232a);
      G.hemi.intensity = G.lightsOut > 0 ? 0.07 : 0.28;
    }
    if (G.fogOverride) {
      G.scene.fog.near = G.fogOverride[0];
      G.scene.fog.far = G.fogOverride[1];
    }
    updateZoneTag(true);
  }
  G.setFog = setFog;

  G.init = function (seed,skipIntake,mapVersion=6) {
    G.seed = seed;
    G.rng = S.makeRng(seed + ':run');
    const canvas = $('c');
    const touch = S.fx.isTouch;
    G.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !touch && ['high','ultra'].includes(S.fx.quality),
      powerPreference: 'high-performance',
      alpha: false
    });
    G.renderer.setPixelRatio(S.fx.dpr());
    G.renderer.setSize(innerWidth, innerHeight);
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      G.contextLost=true;
      clock.reset();
      A.setPaused(true);
      if(G.state==='play'&&!G.uiOpen&&!G.consoleOpen&&!G.dead) G.pauseGame();
      G.msg('图形上下文断开，等待浏览器恢复。','#ecb27a');
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      G.contextLost=false;
      clock.reset();
      G.msg('图形上下文已恢复。');
    });
    if ('outputEncoding' in G.renderer) G.renderer.outputEncoding = THREE.sRGBEncoding;
    if ('toneMapping' in G.renderer) {
      G.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      G.renderer.toneMappingExposure = S.clamp(Number(S.fx.prefs('exposure')||94)/100,0.65,1.3);
    }
    G.scene = new THREE.Scene();
    G.scene.fog = new THREE.Fog(0x05070a, 2, 30);
    G.camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.06, 300);
    G.camera.rotation.order = 'YXZ';
    G.hemi = new THREE.HemisphereLight(0x8f9aa8, 0x14161a, 0.26);
    G.scene.add(G.hemi);
    G.plight = new THREE.PointLight(0xffe4c4, 1.02, 15, 1.95);
    G.scene.add(G.plight);
    // 停电时的手电筒（挂在相机上，只在黑暗中开启）
    G.flash = new THREE.SpotLight(0xfff0d6, 0, 26, 0.46, 0.55, 1.2);
    G.flash.position.set(0, 0, 0.1);
    G.flash.target.position.set(0, 0, -1);
    G.camera.add(G.flash);
    G.camera.add(G.flash.target);
    G.scene.add(G.camera);
    G.TEX = S.buildTextures();
    // 画布纹理按 sRGB 采样，颜色才不会被色调映射洗白
    if (THREE.sRGBEncoding) {
      for (const k in G.TEX) {
        const t = G.TEX[k];
        if (t && t.isTexture && k.indexOf('normal') < 0) t.encoding = THREE.sRGBEncoding;
      }
    }
    G.ICONS = S.buildIcons();
    S.fx.initEnvironment(G.renderer, G.scene);
    S.fx.initPost();
    S.fx.applyQuality(G.renderer, G.camera, G.scene, S.fx.quality);
    G.storage939Gate = false;
    G.layout = S.genLayout(seed,mapVersion);
    G.blinkWindow=mapVersion===5?9.5:S.progress.blinkWindow(G.seed,G.difficulty,0);
    G.world = S.buildWorld(G);
    G.localLights=S.facilityLights(G);
    G.inv = S.Inventory(G);
    G.npcs = S.createNpcs(G);
    if (S.attachScps) S.attachScps(G);

    const sp = G.world.spawn.chamber;
    G.player.x = sp.x; G.player.z = sp.z;
    G.player.yaw = 0; G.player.pitch = 0;

    A.init();
    A.setVolume(G.volume);
    G.loops.amb = A.makeAmbience();
    G.loops.amb.set(0.1, 1);
    G.loops.bgm = A.makeBgm();
    G.loops.bgm.start();
    G.loops.bgm.set(0.5, 2);
    G.npcs.p173.scrape = A.makeScrape();
    G.npcs.p096.sob = A.makeSob();
    G.loops.gas = A.makeGasHiss();

    setupIntro();
    if (!skipIntake) {
      G.area='intake'; G.player.x=G.world.intake.x; G.player.z=G.world.intake.z+3.8;
      G.subtitle('记录 00 · D-9341 / 到走廊门旁接受押送许可。',8500);
    }
    setFog(G.area);
    G.state = 'play';
    G.time = 0;
    $('hud').classList.remove('hidden');
    $('fade').style.opacity = '0';
    updateZoneTag(true);
    updatePlayer(0);
  };

  G.enterChamber=function(){
    if(G.area!=='intake'||!G.world.intake.open) return;
    G.world.intake.group.visible=false;
    G.area='facility';G.time=0;G.coffinExposure=0;G.blink=1;G.blinking=false;G.stamina=1;
    const sp=G.world.spawn.chamber;G.player.x=sp.x;G.player.z=sp.z;G.player.yaw=0;G.player.pitch=0;
    setFog('facility');G.msg('收容间 173 · 等候指令。','#e3c486');
  };

  function setupIntro() {
    const N = G.npcs, W = G.world;
    const c173 = W.spawn.p173;
    G.introSteps = [
      { t: 1.5, fn: () => G.announce('D-nine-three-four-one. Routine cleaning procedure will begin shortly. Enter the containment chamber and stand by.', 'D-9341，例行清洁程序即将开始，进入收容间待命。') },
      { t: 6.5, fn: () => G.subtitle('D-8912：“……它刚才是不是动了？”') },
      { t: 10, fn: () => { A.flicker(); G.subtitle('（灯光闪烁，门控系统发出刺耳的蜂鸣）'); } },
      { t: 12, fn: () => blackout(1.2, () => { N.p173.x = c173.x; N.p173.z = c173.z + 1.6; }) },
      { t: 15.5, fn: () => G.announce('Warning. Chamber door control failure detected.', '警告：收容间门控系统故障。') },
      { t: 18, fn: () => blackout(1.6, () => { N.p173.x=N.dclass[0].x;N.p173.z=N.dclass[0].z; N.killDClass(0); }) },
      { t: 20.5, fn: () => G.subtitle('D-7810：“天哪——别眨眼！谁都别眨眼！！”') },
      { t: 23, fn: () => blackout(2.0, () => { N.p173.x=N.dclass[1].x;N.p173.z=N.dclass[1].z; N.killDClass(1); }) },
      {
        t: 25.5, fn: () => {
          const door = G.layout.get(4, 0).doors.n;
          door.locked = false;
          G.setDoor(door, true, true);
          G.announce('Attention all personnel. Multiple containment failures in progress. Full site lockdown is now in effect.', '全体人员注意：多个收容单元失效，站点进入全面封锁。');
          G.breach = true;
          G.introLock173 = false;
          G.npcs.p173.active = true;
          G.loops.alarm = A.makeAlarm();
          G.loops.alarm.set(0.1, 0.5);
          setTimeout(() => { if (G.loops.alarm) { G.loops.alarm.stop(); G.loops.alarm = null; } }, 22000);
          G.msg('收容失效。先找低级卡；SCP-914 精加工可升级钥匙卡。', '#ecb27a');
          scheduleAmbientEvents();
        }
      }
    ];
  }

  function scheduleAmbientEvents() {
    G.events.push({ t: G.time + G.rng.range(60, 110), type: 'blackout' });
    G.events.push({ t: G.time + G.rng.range(70, 120), type: 'radioChatter' });
  }
  const CHATTER = [
    ['Security escort teams, report status to central.', '安保护送小队，向中央报告状态。'],
    ['SCP-173 movement reported in Light Containment. Maintain visual contact at all times.', '轻收容区报告 SCP-173 活动，保持视线接触。'],
    ['All surviving personnel, proceed to the nearest evacuation point.', '所有幸存人员前往最近的撤离点。'],
    ['Reminder: checkpoint doors require valid clearance during lockdown.', '提醒：封锁期间检查点大门需要有效权限。'],
    ['Gate B upper platform is designated evacuation zone LZ-B.', 'B 大门顶层平台被指定为撤离区 LZ-B。']
  ];

  function blackout(dur, fn) {
    G.lightsOut = Math.max(G.lightsOut, dur);
    A.flicker();
    G.world.mats.lightPanel.color.setHex(0x14161a);
    G.hemi.intensity = 0.06;
    G.plight.intensity = 0.22;
    if (fn) fn();
  }
  G.blackoutToast = function () {
    blackout(6);
    G.subtitle('（照明熄灭——有什么东西在电网里笑）');
  };

  const _frMat = new THREE.Matrix4();
  const _frustum = new THREE.Frustum();
  const _statuePoint = new THREE.Vector3();
  const statueSamples = [[0,.48],[0,1.0],[0,1.52],[-.2,1.12],[.2,1.12]];
  G.canSeeStatueBody=function(x,z,framed=false){
    const dx=x-G.player.x,dz=z-G.player.z,d=Math.hypot(dx,dz)||1;
    return statueSamples.some(([offset,y])=>{
      const sx=x-dz/d*offset,sz=z+dx/d*offset;
      return (!framed||G.pointInView(_statuePoint.set(sx,y,sz))) && G.canSeePoint(sx,sz,y);
    });
  };
  const _sph106 = new THREE.Sphere(new THREE.Vector3(), 1);
  G.canSee173 = function () {
    const p = G.npcs.p173;
    if (G.dead || G.area !== 'facility') return false;
    if (G.blinking) return false;
    const dx = p.x - G.player.x, dz = p.z - G.player.z;
    const d = Math.hypot(dx, dz);
    return d<=26 && G.canSeeStatueBody(p.x,p.z,true);
  };
  const projected=new THREE.Vector3();
  G.pointInView=function(v){G.camera.updateMatrixWorld();projected.copy(v).project(G.camera);
    return projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<1&&Math.abs(projected.y)<1;};
  G.canSeePoint = function(x,z,y=1.5){
    const p=G.player,py=G.camera.position.y||1.62;
    if(!S.losClear(G.layout,p.x,p.z,x,z,.65))return false;
    const minC=Math.min(S.colOf(p.x),S.colOf(x)), maxC=Math.max(S.colOf(p.x),S.colOf(x)),
      minR=Math.min(S.rowOf(p.z),S.rowOf(z)),maxR=Math.max(S.rowOf(p.z),S.rowOf(z));
    for(let c=minC;c<=maxC;c++)for(let r=minR;r<=maxR;r++){
      for(const box of G.world.colliders.get(S.key(c,r))||[]){
        if(S.rayBox3(p.x,py,p.z,x,y,z,box))return false;
      }
    }return true;
  };
  G.canSee106 = function () {
    const p = G.npcs.p106;
    if (G.dead || G.area !== 'facility') return false;
    if (G.blinking) return false;
    const dx = p.x - G.player.x, dz = p.z - G.player.z;
    const d = Math.hypot(dx, dz);
    if (d > 26) return false;
    if (!S.losClear(G.layout, G.player.x, G.player.z, p.x, p.z, 0.25)) return false;
    G.camera.updateMatrixWorld();
    _frMat.multiplyMatrices(G.camera.projectionMatrix, G.camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_frMat);
    _sph106.center.set(p.x, 1.0, p.z);
    _sph106.radius = 1.0;
    return _frustum.intersectsSphere(_sph106);
  };

  G.setDoor = function (door, open, silent) {
    if (door.broken) return;
    door.open = !!open;
    if (!silent) A.doorMove(door.big,door.x,door.z);
    door.closeAt = door.checkpoint && open ? G.time + 7 : 0;
  };
  G.checkpointReason=d=>G.layout.version===6&&d.checkpoint?(d.r===7&&!G.lockdownLifted?'轻收容区封锁：在监控室解除封锁（三级卡）':d.r===15&&!G.sealed008?'入口区封锁：返回重收容区封闭 SCP-008 容器（四级卡）':''):'';
  G.tryDoor = function (door) {
    if (door.broken) { A.beepDeny(); return; }
    const seal=G.checkpointReason(door);
    if (!door.open && seal) {A.beepDeny();G.msg(seal,'#ecb27a');return;}
    if (door.locked) { A.beepDeny(); G.msg('门控失效'); return; }
    if (door.open && G.area==='facility' && S.circleVsAabb(G.player.x,G.player.z,.39,door.aabb)) {
      A.beepDeny(); G.msg('请离开门洞后再关门','#ecb27a'); return;
    }
    if (!door.open && door.level > 0) {
      const have = G.inv.maxKeyLevel();
      if (have >= door.level) {
        A.beepOk();
        G.setDoor(door, true);
        G.doorsOpened++;
      } else {
        A.beepDeny();
        G.msg('需要 ' + door.level + ' 级钥匙卡', '#c9a13b');
      }
    } else {
      G.setDoor(door, !door.open);
      if (door.open) G.doorsOpened++;
    }
  };

  G.use914 = function (part) {
    const s = G.s914;
    if (part === 'knob') {
      s.setting = (s.setting + 1) % 5;
      A.uiClick();
      G.msg('SCP-914 旋钮：' + S.SETTING_NAMES[s.setting]);
      return;
    }
    if (part === 'intake') {
      if (s.item) {
        if (G.inv.add(s.item)) { G.msg('取回：' + S.ITEMS[s.item].name); s.item = null; A.pickup(); }
        else G.msg('背包已满');
        return;
      }
      openPickModal();
      return;
    }
    if (part === 'lever') {
      if (s.busy > 0) return;
      if (!s.item) { A.doorThud(); G.msg('输入舱是空的'); return; }
      s.busy = 3.5;
      A.rumble(3.2, 0.3);
      A.burst({ f0: 900, f1: 300, q: 3, vol: 0.15, dur: 3.0, type: 'bandpass' });
      s.pending = S.RECIPES(s.item, s.setting, G.rng.next);
      s.item = null;
    }
  };

  function openPickModal() {
    const list = $('pickList');
    list.innerHTML = '';
    let any = false;
    G.inv.slots.forEach((id, idx) => {
      if (!id) return;
      any = true;
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = S.ITEMS[id].name;
      b.onclick = () => {
        G.inv.remove(idx);
        G.s914.item = id;
        closeOverlay('pick');
        G.msg('已放入：' + S.ITEMS[id].name);
        A.pickup();
      };
      list.appendChild(b);
    });
    if (!any) { G.msg('没有可放入的物品'); return; }
    openOverlay('pick');
  }

  function openOverlay(id) {
    if (!$(id).classList.contains('hidden')) return;
    G.keys = {}; G.touchAxis.x = G.touchAxis.y = 0;
    $(id).classList.remove('hidden');
    if(id==='inv'&&!S.fx.isTouch) $('invGrid').firstElementChild?.focus();
    G.uiOpen++;
    document.exitPointerLock && document.exitPointerLock();
  }
  function closeOverlay(id) {
    if ($(id).classList.contains('hidden')) return;
    $(id).classList.add('hidden');
    G.uiOpen = Math.max(0, G.uiOpen - 1);
    if (G.state === 'play' && G.uiOpen === 0) lockPointer();
  }
  function lockPointer() {
    if (S.fx && S.fx.isTouch) return;   // 触屏设备没有指针锁定
    const c = $('c');
    if (c.requestPointerLock) { try { const result=c.requestPointerLock(); if(result?.catch)result.catch(()=>{if(G.state==='play'&&!G.uiOpen&&!G.consoleOpen)G.msg('点击画面继续鼠标控制','#7db4e8');}); } catch (_) {} }
  }

  G.lockPointer=lockPointer;

  function renderInv() {
    const grid = $('invGrid');
    const selected = Array.from(grid.children).indexOf(document.activeElement);
    grid.innerHTML = '';
    G.inv.slots.forEach((id, idx) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.tabIndex=idx===Math.max(0,selected)?0:-1;
      slot.setAttribute('aria-label',(idx+1)+' · '+(id?S.ITEMS[id].name:S.i18n.t('空位','Empty')));
      if(!S.fx.isTouch)slot.setAttribute('role','button');
      if (id) {
        const eq = (id === 'gasmask' && G.worn.gasmask) || (id === 'snav' && G.inv.equipped.snav) || (id === 'radio' && G.inv.equipped.radio > 0);
        if (eq) slot.classList.add('equipped');
        const img = document.createElement('img');
        img.alt='';
        img.src = G.ICONS[id] || G.ICONS['doc'];
        slot.appendChild(img);
        const nm = document.createElement('div');
        nm.className = 'nm';
        nm.textContent = S.ITEMS[id].name + (id === 'radio' && G.inv.equipped.radio ? ' · CH' + G.inv.equipped.radio : '');
        slot.appendChild(nm);
        if (eq) {
          const eqd = document.createElement('div');
          eqd.className = 'eq'; eqd.textContent = '●';
          slot.appendChild(eqd);
        }
        slot.onclick = () => useItem(idx);
        slot.oncontextmenu = (e) => { e.preventDefault(); dropItem(idx); };
        if(S.fx.isTouch){
          const drop=document.createElement('button');drop.type='button';drop.className='mobile-drop';
          drop.textContent=S.i18n.t('丢弃','Drop'); drop.setAttribute('aria-label',S.i18n.t('丢弃 ','Drop ')+S.ITEMS[id].name);
          drop.onclick=e=>{e.stopPropagation();dropItem(idx);};slot.appendChild(drop);
        }
      }
      grid.appendChild(slot);
    });
    if(selected>=0)grid.children[selected]?.focus();
  }

  function useItem(idx) {
    const id = G.inv.slots[idx];
    if (!id) return;
    const def = S.ITEMS[id];
    A.uiClick();
    if (S.useItemExt && S.useItemExt(G, id, idx)) { renderInv(); return; }
    if (def.doc) {
      const doc = S.DOCS[def.doc];
      $('docTitle').textContent = doc ? doc.title : def.name;
      $('docBody').textContent = doc ? doc.body : '（文件内容无法辨认）';
      if (S.readDocHook) S.readDocHook(G, id, def.doc);
      closeOverlay('inv');
      openOverlay('reader');
      return;
    }
    if (id === 'gasmask') {
      G.worn.gasmask = !G.worn.gasmask;
      $('maskVg').style.opacity = G.worn.gasmask ? '1' : '0';
      G.msg(G.worn.gasmask ? '已戴上防毒面具' : '已摘下防毒面具');
    } else if (id === 'snav') {
      G.inv.equipped.snav = !G.inv.equipped.snav;
      $('minimap').classList.toggle('hidden', !G.inv.equipped.snav);
      G.msg(G.inv.equipped.snav ? 'S-NAV 已开启' : 'S-NAV 已关闭');
    } else if (id === 'radio') {
      G.inv.equipped.radio = (G.inv.equipped.radio + 1) % 3;
      if (G.loops.radio) { G.loops.radio.stop(); G.loops.radio = null; }
      if (G.inv.equipped.radio === 1) { G.loops.radio = A.makeRadioMusic(); G.loops.radio.set(0.18, 0.5); G.msg('收音机：频道1 · 音乐'); }
      else if (G.inv.equipped.radio === 2) { G.loops.radio = A.makeStatic(); G.loops.radio.set(0.1, 0.5); G.msg('收音机：频道2 · 静噪'); }
      else G.msg('收音机：关闭');
      if (G.loops.bgm) G.loops.bgm.set(G.inv.equipped.radio ? 0.2 : 0.5, 1);
    } else if (id === 'firstaid') {
      G.healOverTime = 55;
      G.inv.remove(idx);
      G.msg('使用急救包……', '#7fbf6a');
    } else if (id === 'eyedrops') {
      G.noDrain = 14;
      G.blink = 1;
      G.inv.remove(idx);
      G.msg('使用滴眼液：14秒内无需眨眼', '#7db4e8');
    } else if (id === 'superdrops') {
      G.noDrain = 35;
      G.blink = 1;
      G.inv.remove(idx);
      G.msg('浓缩滴眼液：35秒内无需眨眼', '#e87db4');
    } else if (id.startsWith('keycard')) {
      G.msg(def.name + '：接近门禁自动验证');
    } else {
      G.msg(def.name);
    }
    renderInv();
  }
  function dropItem(idx) {
    if (G.area==='odim' && G.inv.slots[idx]==='mask1499') {G.msg('先摘下面具，再丢弃。');return;}
    const id = G.inv.remove(idx);
    if (!id) return;
    const p = G.player;
    let x = p.x + G.lookDir.x * 1.1, z = p.z + G.lookDir.z * 1.1;
    if (G.world.collidersNear(x,z,G.area).some(b => S.circleVsAabb(x,z,0.17,b))) { x=p.x; z=p.z; }
    G.world.addPickup(id,x,0.5,z); G.refreshEquipment();
    A.doorThud();
    renderInv();
  }
  G.refreshEquipment = function () {
    const ids={gasmask:['gasmask'],hazmat:['hazmat'],nvg:['nvg','finenvg'],vest:['vest','heavyvest'],scp714:['scp714'],scp427:['scp427'],scp148:['scp148'],snavUlt:['snav_ult']};
    for (const [k,items] of Object.entries(ids)) if (G.worn[k] && !items.some(i => G.inv.has(i))) G.worn[k]=false;
    if (!G.inv.has('snav') && !G.worn.snavUlt) G.inv.equipped.snav=false;
    $('maskVg').style.opacity=G.worn.gasmask||G.worn.hazmat ? '1':'0';
    $('nvgVg').style.opacity=G.worn.nvg?'1':'0';
    $('minimap').classList.toggle('hidden',!G.inv.equipped.snav && !G.worn.snavUlt);
  };
  G.renderInv = renderInv;
  G.useItemAt = useItem;
  G.dropItemAt = dropItem;

  /* ---------- 触屏 / 移动端对外接口（供 js/mobile.js 调用） ---------- */
  G.doInteract = doInteract;
  G.doBlink = function (d) { if (!G.blinking) doBlink(d || 0.32); };
  G.toggleInventory = function () {
    if (G.state !== 'play' || G.dead) return;
    if (!$('inv').classList.contains('hidden')) { closeOverlay('inv'); return; }
    if (G.uiOpen === 0) { renderInv(); openOverlay('inv'); }
  };
  G.toggleSnav = function () {
    if (G.state !== 'play' || G.dead) return;
    if (G.worn.snavUlt) {
      G.worn.snavUlt = false; G.inv.equipped.snav = false;
      $('minimap').classList.add('hidden');
      G.msg('S-NAV 已关闭');
      return;
    }
    const has = G.inv.slots.indexOf('snav') >= 0;
    if (!has) { G.msg('没有 S-NAV 导航仪'); return; }
    G.inv.equipped.snav = !G.inv.equipped.snav;
    $('minimap').classList.toggle('hidden', !G.inv.equipped.snav);
    G.msg(G.inv.equipped.snav ? 'S-NAV 已开启' : 'S-NAV 已关闭');
  };
  G.toggleNvg = function () {
    if (G.state !== 'play' || G.dead) return;
    if (G.worn.nvg) {
      G.worn.nvg = null;
      $('nvgVg').style.opacity = '0';
      G.msg('夜视仪已关闭');
      return;
    }
    let idx = G.inv.slots.indexOf('finenvg');
    if (idx < 0) idx = G.inv.slots.indexOf('nvg');
    if (idx < 0) { G.msg('没有夜视仪'); return; }
    useItem(idx);
  };
  G.saveStationNear=function(){
    return G.world.saveStations?.some(r=>Math.hypot(G.player.x-r.x,G.player.z-r.z)<2.25)||false;
  };
  G.pauseGame = function () {
    if (G.state !== 'play' || G.dead) return;
    if (!$('pause').classList.contains('hidden')) { closeOverlay('pause'); return; }
    $('pauseSeed').textContent = '种子：' + G.seed + (G.keter ? ' · KETER' : '') + ' · 已存活 ' + fmtTime(G.time);
    openOverlay('pause');
  };

  G.damage = function (v, cause) {
    if (G.dead || G.god) return;
    if (v > 0 && G.worn.vest) v *= (G.worn.vest === 'heavyvest' ? 0.55 : 0.72);
    G.hp -= v;
    $('damageVg').style.opacity = String(S.clamp(1 - G.hp / 130, 0.15, 0.95));
    setTimeout(() => { if (!G.dead) $('damageVg').style.opacity = String(S.clamp(0.85 - G.hp / 130, 0, 0.8)); }, 300);
    if (G.hp <= 0) G.die(cause || 'dgas');
  };
  G.kill173 = function () {
    if (G.god || G.notarget) return;
    A.neckSnap();
    G.die('d173');
  };
  G.kill096 = function () {
    if (G.god || G.notarget) return;
    A.doorBreak();
    G.die('d096');
  };
  G.die = function (cause) {
    if (G.dead) return;
    G.dead = true;
    G.transition = null;
    G.state = 'dead';

    stopAllLoops();
    A.stopSpeak();
    A.sting();
    const d = (G.DEATHS_EXT && G.DEATHS_EXT[cause]) || DEATHS[cause] || DEATHS.d173;
    document.querySelector('.deathTitle').textContent = d.title;
    $('deathBody').textContent = d.body + '\n\n存活时间 ' + fmtTime(G.time) + ' · 眨眼 ' + G.blinkCount + ' 次 · 种子 ' + G.seed;
    document.exitPointerLock && document.exitPointerLock();
    setTimeout(() => $('death').classList.remove('hidden'), 700);
    $('fade').style.opacity = '0.35';
  };
  function stopAllLoops() {
    for (const k in G.loops) {
      if (G.loops[k]) { G.loops[k].stop(); G.loops[k] = null; }
    }
    const n = G.npcs;
    if (n) {
      if (n.p173.scrape) { n.p173.scrape.stop(); n.p173.scrape = null; }
      if (n.p096.sob) { n.p096.sob.stop(); n.p096.sob = null; }
      if (n.p096.scream) { n.p096.scream.stop(); n.p096.scream = null; }
    }
  }
  G.stopAllLoops = stopAllLoops;

  G.toPocketDimension = function () {
    if (G.god || G.dead || G.transition || G.area !== 'facility') return;
    G.transition = 'pd-entry';
    A.pdMoan();
    $('fade').style.opacity = '1';
    G.subtitle('冰冷的手抓住了你。世界向下塌陷——');
    setTimeout(() => {
      if (G.dead || G.transition !== 'pd-entry') return;
      G.transition = null;
      G.area = 'pd';
      G.pd = { correct: Math.floor(G.rng.next() * 8), wrong: 0 };
      const c = G.world.pd.center;
      G.player.x = c.x; G.player.z = c.z;
      G.player.yaw = G.rng.range(0, 6.28);
      setFog('pd');
      G.loops.pdDrone = A.makePdDrone();
      G.loops.pdDrone.set(0.3, 1);
      G.damage(10, 'dpd');
      $('fade').style.opacity = '0';
      G.msg('口袋维度 — 找到正确的出口', '#c33');
    }, 900);
  };
  function exitPocketDimension() {
    if (G.transition) return;
    G.transition='pd-exit';
    $('fade').style.opacity = '1';
    if (G.loops.pdDrone) { G.loops.pdDrone.stop(); G.loops.pdDrone = null; }
    setTimeout(() => {
      if (G.dead || G.transition !== 'pd-exit') return;
      G.transition=null;
      G.area = 'facility';
      const visited = [];
      for (const cell of G.layout.cells.values())
        if (cell.visited && !cell.special && cell.zone !== 'CPA' && cell.zone !== 'CPB') visited.push(cell);
      const cell = visited.length ? visited[Math.floor(G.rng.next() * visited.length)] : G.layout.get(4, 1);
      G.player.x = S.worldX(cell.c);
      G.player.z = S.worldZ(cell.r);
      setFog('facility');
      $('fade').style.opacity = '0';
      G.subtitle('你从黑暗中跌了出来，浑身沾满腐蚀性的黏液。');
      G.msg('逃出了口袋维度', '#7fbf6a');
    }, 900);
  }

  G.setEndingMusic = function (id) {
    G.lastEnding = id;
    if (!S.music) return;
    const bad = ['B2','B3','294'].includes(id);
    S.music.start();
    S.music.setTension(bad ? 0.86 : 0.12);
    S.music.setScene(bad ? 'endingBad' : 'endingGood', true);
  };

  function doBlink(dur) {
    if (G.blinking) return;
    G.blinking = true;
    G.blinkCount++;
    document.body.classList.add('blink');
    G.blinkTimer = dur;
  }

  function updateBlink(dt) {
    if (G.blinking) {
      G.blinkTimer -= dt;
      if (G.blinkTimer <= 0) {
        G.blinking = false;
        document.body.classList.remove('blink');
        G.blink = 1;
        G.blinkWindow=G.layout.version===6?S.progress.blinkWindow(G.seed,G.difficulty,G.blinkCount):9.5;
      }
      return;
    }
    if (G.noDrain > 0) {
      G.noDrain -= dt;
      G.blink = 1;
    } else {
      let rate = 1;
      if (G.worn.scp714) rate *= 1.45;
      if (G.blinkEffect) rate *= G.blinkEffect.mult;
      G.blink -= dt / (G.layout.version===6?(G.blinkWindow||S.progress.blinkWindow(G.seed,G.difficulty,0)):9.5) * rate;
      if (G.blink <= 0) doBlink(G.layout.version===6?20/70:.4);
    }
  }

  function updatePlayer(dt) {
    const p = G.player;
    let mx = 0, mz = 0;
    if (G.keys['KeyW']) mz -= 1;
    if (G.keys['KeyS']) mz += 1;
    if (G.keys['KeyA']) mx -= 1;
    if (G.keys['KeyD']) mx += 1;
    // 触屏虚拟摇杆（analog）：与键盘叠加，摇杆量级直接作为速度系数
    let analog = 1;
    if (!mx && !mz && (pad.x || pad.z)) {
      mx=pad.x; mz=pad.z;
      analog=Math.min(1,Math.hypot(mx,mz));
    } else if (G.touchAxis.x || G.touchAxis.y) {
      const ax = G.touchAxis.x, az = G.touchAxis.y;
      const al = Math.hypot(ax, az);
      if (al > 0.08) {
        mx += ax; mz += az;
        analog = Math.min(1, al);
      }
    }
    const moving = (mx || mz);
    let sprint = false;
    const stamMult = G.stamEffect ? G.stamEffect.mult : 1;
    if ((G.keys['ShiftLeft'] || G.keys['ShiftRight'] || G.touchSprint || pad.run) && moving && G.stamina > 0.02) {
      sprint = true;
      G.stamina = Math.max(0, G.stamina - dt / 7 * stamMult);
    } else {
      G.stamina = Math.min(1, G.stamina + dt / 11 * (stamMult > 1 ? 0.6 : 1));
    }
    G.playerMotion=moving?(sprint?'sprint':G.keys.KeyC||G.touchCrouch||pad.sneak?'crouch':'walk'):'still';
    if (G.infStamina || G.superman) G.stamina = 1;
    const crouch=!!(G.keys.KeyC||G.touchCrouch||pad.sneak)&&!sprint;
    let spd=(sprint?6.6:crouch?1.45:3.5)*analog;
    if (G.superman) spd *= 4;
    if (G.noclip) spd = G.noclipSpeed * (sprint ? 2 : 1);
    const force=G.npcs.extra?.roomMotion?.(dt);
    let dx=force?.x||0,dz=force?.z||0;
    if (moving) {
      const len = Math.hypot(mx, mz);
      mx /= len; mz /= len;
      const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
      const wx = mx * cos + mz * sin;
      const wz = mz * cos - mx * sin;
      dx+=wx*spd*dt;dz+=wz*spd*dt;
      G.stepT = (G.stepT || 0) - spd * dt;
      if (G.stepT <= 0) {
        G.stepT = 2.4;
        const cell = G.layout.get(S.colOf(p.x), S.rowOf(p.z));
        A.footstep(sprint,cell?cell.zone:'LCZ',crouch);
      }
      G.bobT = (G.bobT || 0) + dt * (sprint ? 11 : 7);
    }
    if(dx||dz){
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));
      for(let i=0;i<steps;i++){
        const nx=p.x+dx/steps,nz=p.z+dz/steps;
        const res=G.noclip?{x:nx,z:nz}:S.resolveCircle(nx,nz,.36,G.world.collidersNear(nx,nz,G.area));
        p.x=res.x;p.z=res.z;
      }
    }
    G.lookDir.x = -Math.sin(p.yaw);
    G.lookDir.z = -Math.cos(p.yaw);
    const bobY = Math.sin(G.bobT || 0) * (moving && !G.steadyView ? 0.045 : 0);
    G.eyeHeight=(G.eyeHeight||1.62)+((crouch?1.16:1.62)-(G.eyeHeight||1.62))*Math.min(1,dt*12);
    G.camera.position.set(p.x,G.eyeHeight+bobY,p.z);
    G.camera.rotation.y = p.yaw;
    G.camera.rotation.x = p.pitch+(force?.shake||0);
    G.plight.position.set(p.x, 1.88, p.z);

    if (G.area === 'facility') {
      const ck = S.key(S.colOf(p.x), S.rowOf(p.z));
      if (G.lastCellKey !== ck) {
        G.lastCellKey = ck;
        const cell = G.layout.get(S.colOf(p.x), S.rowOf(p.z));
        if (cell) {
          cell.visited = true;G.loops.amb?.zone?.(cell.zone,cell.special?.type);
          updateZoneTag();
        }
      }
    }
  }

  function updateZoneTag(force) {
    if (G.area !== 'facility') {
      const lbl = {
        intake: '收容前接待区 — D–9341',
        maintenance: '维修隧道 — MAINTENANCE',
        storage939: '负一层 · 冷藏储库 — B1 STORAGE',
        pd: '口袋维度 — POCKET DIMENSION',
        outside: 'B 大门 · 顶层平台 — LZ-B',
        forest: 'SCP-860-1 — 针叶林',
        odim: 'SCP-1499 — 异界',
        gatea: 'A 大门 · 地表 — GATE A'
      }[G.area];
      if (lbl && (force || G.lastZone !== G.area)) {
        G.lastZone = G.area;
        $('zoneTag').textContent = lbl;
      }
      return;
    }
    const cell = G.layout.get(S.colOf(G.player.x), S.rowOf(G.player.z));
    if (!cell) return;
    if (force || G.lastZone !== cell.zone) {
      G.lastZone = cell.zone;
      $('zoneTag').textContent = S.zoneLabel[cell.zone] || '';
    }
  }

  function cabinet049(pk){
    if(G.layout.version!==6||G.generator049||pk.id!=='keycard4')return false;
    const p=G.world.rooms.room049?.toWorld(1.15,-1.55);
    return p&&Math.hypot(pk.x-p.x,pk.z-p.z)<.1;
  }
  let hintTarget = null;
  function updateInteract() {
    hintTarget = null;
    let best = null, bestD = 99;
    const p = G.player;
    // Keyboard, pointer and touch can arrive after a look event but before the next
    // simulation tick. Use the current view and never gate interaction on stale HUD state.
    const lx=-Math.sin(p.yaw),lz=-Math.cos(p.yaw);
    function aim(x,z,r,threshold) {
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      const dot=d>1e-6?(dx*lx+dz*lz)/d:1;
      return d>r||(d>.6&&dot<threshold)?Infinity:d+(1-dot)*.82;
    }
    for (const it of G.world.nearby('interact',p.x,p.z,G.area)) {
      if ((it.area||'facility')!==G.area) continue;
      let score=Infinity;
      if(it.readers){
        const door=it.door, signed=door.horiz?p.z-door.z:p.x-door.x;
        const lateral=door.horiz?p.x-door.x:p.z-door.z;
        // The two physical panels share the same lock. Only the approached face
        // is selectable; the aperture remains a forgiving target on touch.
        const reader=it.readers[signed<0?0:1];
        const normalLook=door.horiz?lz:lx;
        if(Math.abs(lateral)<1.76&&normalLook*signed<0)
          score=aim(it.x,it.z,it.r,.55);
        if (S.losClear(G.layout,p.x,p.z,reader.x,reader.z,.7))
          score=Math.min(score,aim(reader.x,reader.z,2.35,.62));
      }else{
        if(G.area==='facility'&&!S.losClear(G.layout,p.x,p.z,it.x,it.z,.7))continue;
        score=aim(it.x,it.z,it.r||2,.55);
      }
      if(score<bestD){bestD=score;best={type:'obj',it};}
    }
    for (const pk of G.world.nearby('pickups',p.x,p.z,G.area)) {
      if (pk.taken || pk.area !== G.area || S.r6SidePickupBlocked?.(G,pk)) continue;
      const score=aim(pk.x,pk.z,2,.5);
      if(score>=bestD)continue;
      if(G.area==='facility'&&!S.losClear(G.layout,p.x,p.z,pk.x,pk.z,.7))continue;
      bestD=score;best={type:'pickup',pk};
    }
    if (best) {
      hintTarget = best;
      $('hint').classList.remove('hidden');
      let txt = best.type === 'pickup' ? (cabinet049(best.pk)?'储物柜断电：先开启病区发电机':'[E] 拾取 ' + S.ITEMS[best.pk.id].name) : best.it.hint();
      txt=S.i18n.display(txt);
      // 触屏没有 E 键，提示语里去掉按键前缀
      if (S.fx.isTouch) txt = txt.replace(/\[E\]\s*/g, '').replace(/\[F\]\s*/g, '');
      else if(G.interactKey!=='E') txt=txt.replace('[E]','['+G.interactKey+']');
      if($('hint').textContent!==txt) $('hint').textContent=txt;
    } else {
      $('hint').classList.add('hidden');
      if($('hint').textContent) $('hint').textContent='';
    }
  }
  function doInteract() {
    if (G.state !== 'play' || G.dead || G.uiOpen || G.transition || G.consoleOpen) return;
    updateInteract();
    if (!hintTarget) return;
    if (hintTarget.type === 'pickup') {
      const pk = hintTarget.pk;
      if(cabinet049(pk)||S.r6SidePickupBlocked?.(G,pk)){A.beepDeny();return;}
      if (G.inv.add(pk.id)) {
        pk.taken = true;
        pk.sprite.visible = false;
        A.pickup();
        G.msg('拾取：' + S.ITEMS[pk.id].name);
        if (pk.id === 'snav') { G.inv.equipped.snav = true; $('minimap').classList.remove('hidden'); }
      } else {
        G.msg('背包已满', '#c9a13b');
      }
    } else {
      hintTarget.it.action();
    }
  }

  function updateDoors(dt) {
    for (const door of G.layout.doors) {
      if (door.open && door.closeAt && G.time >= door.closeAt) {
        if (G.area === 'facility' && S.circleVsAabb(G.player.x,G.player.z,0.5,door.aabb)) door.closeAt=G.time+0.3;
        else G.setDoor(door,false);
      }
      const target = (door.open || door.broken) ? 1 : 0;
      if (Math.abs(door.amount - target) < 0.001) continue;
      const spd = door.big ? 0.9 : 1.7;
      door.amount = target > door.amount ? Math.min(target,door.amount+spd*dt) : Math.max(target,door.amount-spd*dt);
      G.world.updateDoor(door);
    }
  }

  function updateTesla(dt) {
    const T = G.world.tesla;
    if (!T || G.area !== 'facility') return;
    T.t -= dt;
    const p = G.player;
    const inLane = Math.abs(p.x - T.x) < 1.9;
    const nearZ = Math.abs(p.z - T.z);
    if (T.state === 'idle') {
      const oldMan=G.npcs.p106;
      const chasingAcross=oldMan.state==='chase'&&Math.abs(oldMan.x-T.x)<1.9&&Math.abs(oldMan.z-T.z)<1.45;
      if ((inLane && nearZ < 2.4)||chasingAcross) {
        T.state = 'charge'; T.t = 0.42;
        A.teslaCharge();
      }
    } else if (T.state === 'charge') {
      if (T.t <= 0) {
        T.state = 'zap'; T.t = 0.4;
        T.hit = false;
        A.zap();
        T.sparkMat.opacity = 1;
        const pos = T.sparks.geometry.attributes.position;
        for (let i = 0; i < 30; i++) {
          const x1 = T.x - 1.2 + Math.random() * 2.4;
          const y1 = 0.2 + Math.random() * 3.2;
          pos.setXYZ(i * 2, x1, y1, T.z + (Math.random() - 0.5) * 0.5);
          pos.setXYZ(i * 2 + 1, x1 + (Math.random() - 0.5) * 0.8, y1 + (Math.random() - 0.5) * 1.2, T.z + (Math.random() - 0.5) * 0.5);
        }
        pos.needsUpdate = true;
        $('flash').style.opacity = '0.5';
        setTimeout(() => $('flash').style.opacity = '0', 120);
      }
    } else if (T.state === 'zap') {
      if (inLane && nearZ < 1.1 && !G.dead && !T.hit) {
        T.hit = true;
        G.damage(70, 'dtesla');
        if (!G.dead) G.msg('特斯拉门放电！', '#c33');
      }
      if (T.t <= 0) {
        T.state = 'cool'; T.t = 1.4;
        T.sparkMat.opacity = 0;
      }
    } else if (T.state === 'cool') {
      if (T.t <= 0) T.state = 'idle';
    }
  }

  function updateGas(dt) {
    if (G.area !== 'facility') { $('gasVg').style.opacity = '0'; if (G.loops.gas) G.loops.gas.set(0, 0.3); return; }
    const cellK = S.key(S.colOf(G.player.x), S.rowOf(G.player.z));
    let nearGas = 99;
    for (const k of G.world.gasCells) {
      if(G.sealed008 && G.world.bioCells?.has(k))continue;
      const [c, r] = k.split(',').map(Number);
      const d = S.dist2d(G.player.x, G.player.z, S.worldX(c), S.worldZ(r));
      nearGas = Math.min(nearGas, d);
    }
    if (G.loops.gas) G.loops.gas.set(S.clamp(0.4 - nearGas / 30, 0, 0.25), 0.3);
    const bio=G.world.bioCells?.has(cellK), room=G.world.rooms.room008;
    const source=bio&&room?.toWorld(0,-2);
    const inGas=G.world.gasCells.has(cellK)&&(!bio||!G.sealed008&&(G.layout.version===5||Math.hypot(G.player.x-source.x,G.player.z-source.z)<2.55));
    if(inGas&&bio&&!G.worn.hazmat&&G.infect008)G.infect008();
    if (inGas && !G.worn.gasmask && !G.worn.hazmat) {
      G.damage(6.5 * dt, 'dgas');
      $('gasVg').style.opacity = '1';

    } else {
      $('gasVg').style.opacity = '0';
    }
    if (G.world.gasSprites) {
      for (const gs of G.world.gasSprites) {
        gs.t += dt;
        gs.sp.position.y = 1.4 + Math.sin(gs.t * 0.7) * 0.8;
        gs.sp.material.opacity = 0.22 + Math.sin(gs.t * 1.3) * 0.12;
      }
    }
  }

  function updatePd() {
    if (G.area !== 'pd' || !G.pd) return;
    const exits = G.world.pd.exits;
    for (const ex of exits) {
      if (S.dist2d(G.player.x, G.player.z, ex.x, ex.z) < 1.4) {
        if (ex.i === G.pd.correct) {
          exitPocketDimension();
          G.pd = null;
          return;
        } else {
          G.pd.wrong++;
          G.pd.correct = Math.floor(G.rng.next() * 8);
          A.pdMoan();
          $('flash').style.opacity = '0.25';
          setTimeout(() => $('flash').style.opacity = '0', 150);
          G.damage(14, 'dpd');
          const c = G.world.pd.center;
          G.player.x = c.x; G.player.z = c.z;
          G.player.yaw = G.rng.range(0, 6.28);
          if (!G.dead) G.subtitle('错误的门。墙壁发出湿润的笑声。');
          return;
        }
      }
    }
  }

  function updateEvents(dt) {
    if (G.lightsOut > 0) {
      G.lightsOut -= dt;
      if (G.lightsOut <= 0) {
        G.world.mats.lightPanel.color.setHex(0xd8e2ea);
        if (G.area === 'facility') G.hemi.intensity = 0.28;
        G.plight.intensity = 1.02;
        A.flicker();
      }
    }
    for (const step of (G.area==='intake'?[]:G.introSteps)) {
      if (!step.done && G.time >= step.t) {
        step.done = true;
        step.fn();
      }
    }
    for (const ev of G.events) {
      if (ev.done || G.time < ev.t) continue;
      ev.done = true;
      if (ev.type === 'blackout' && G.area === 'facility') {
        blackout(G.rng.range(4, 8));
        G.subtitle('（区域供电中断）');
        G.events.push({ t: G.time + G.rng.range(75, 140), type: 'blackout' });
      } else if (ev.type === 'blackout') {
        G.events.push({ t: G.time + 30, type: 'blackout' });
      }
      if (ev.type === 'radioChatter') {
        const line = CHATTER[Math.floor(G.rng.next() * CHATTER.length)];
        G.announce(line[0], line[1]);
        G.events.push({ t: G.time + G.rng.range(90, 150), type: 'radioChatter' });
      }
    }
    if (G.s914.busy > 0) G.s914.busy = Math.max(0,G.s914.busy-dt);
    if (G.s914.busy === 0 && G.s914.pending) {
      const result=G.s914.pending, out=G.world.spawn.m914.output;
      G.s914.pending=null;
      G.world.addPickup(result,out.x,1.15,out.z,'facility');
      A.beepOk(); G.msg('SCP-914 输出：'+S.ITEMS[result].name,'#7fbf6a');
    }
    if (G.events.length > 16) G.events=G.events.filter(e=>!e.done);
    if (G.healOverTime && G.healOverTime > 0) {
      const heal = Math.min(G.healOverTime, 12 * dt);
      G.hp = Math.min(100, G.hp + heal);
      G.healOverTime -= heal;
      $('damageVg').style.opacity = String(S.clamp(0.85 - G.hp / 130, 0, 0.8));
    }
  }

  function updatePickups(dt) {
    for (const pk of G.world.nearby('pickups',G.player.x,G.player.z,G.area,2)) {
      if (pk.taken) continue;
      pk.t += dt;
      pk.sprite.position.y = pk.y0 + Math.sin(pk.t * 2.2) * 0.06;
    }
  }

  function updateBgmDanger() {
    if (!S.music) return;
    const n = G.npcs;
    let d = 0;
    if (G.area === 'pd' || G.area === 'odim' || G.area === 'forest') d = 0.55;
    if (['chase','rising','pipes'].includes(n.p106.state)) d = Math.max(d, 1);
    else if (n.p096.state === 'chase' || n.p096.state === 'enrage') d = Math.max(d, 0.92);
    else if (n.p173.active && S.dist2d(n.p173.x, n.p173.z, G.player.x, G.player.z) < 14) d = Math.max(d, 0.38);
    if (n.extra) {
      for (const e of (n.extra.p939 || [])) {
        if ((e.area || 'facility') === G.area && e.state === 'chase' && S.dist2d(e.x, e.z, G.player.x, G.player.z) < 18) d = Math.max(d, 0.62);
      }
    }
    let scene = G.area==='intake'?'menu':'lcz';
    if (G.area === 'pd'||G.area==='odim'||G.area==='forest') scene = 'pocket';
    else if (G.area === 'storage939') scene = 'hcz';
    else if (G.area === 'outside' || G.area === 'gatea') scene = 'ez';
    else {
      const cell = G.layout.get(S.colOf(G.player.x), S.rowOf(G.player.z));
      if (cell) scene = cell.zone === 'HCZ' || cell.zone === 'CPA' ? 'hcz' : cell.zone === 'EZ' || cell.zone === 'CPB' || cell.zone === 'GATE' ? 'ez' : 'lcz';
    }
    if (G.state === 'ending') scene = G.lastEnding === 'B2' ? 'endingBad' : 'endingGood';
    if (d > 0.68) scene = 'chase';
    S.music.setScene(scene);
    S.music.setTension(d);
  }

  function updateHud() {
    $('blinkFill').style.width = (G.blink * 100).toFixed(1) + '%';
    $('stamFill').style.width = (G.stamina * 100).toFixed(1) + '%';
    const health=S.i18n.t('生命 ','HP ') + Math.max(0, Math.ceil(G.hp)) + '%';
    if($('hpBox').textContent!==health)$('hpBox').textContent=health;
  }

  const ZONE_COLORS = { LCZ: '#7d7660', HCZ: '#3d444d', EZ: '#4d5a68', CPA: '#666', CPB: '#666', GATE: '#3f7d4a' };
  function drawMinimap() {
    if (!G.inv.equipped.snav || G.area !== 'facility') return;
    const cv = $('minimap');
    const x = cv.getContext('2d');
    x.fillStyle = 'rgba(4,8,5,.95)';
    x.fillRect(0, 0, 168, 168);
    const pc = S.colOf(G.player.x), pr = S.rowOf(G.player.z);
    const sz = 13;
    for (const cell of G.layout.cells.values()) {
      if (!cell.visited) continue;
      const dx = cell.c - pc, dr = cell.r - pr;
      const mx = 84 + dx * sz - sz / 2;
      const my = 84 + dr * sz - sz / 2;
      if (mx < -sz || my < -sz || mx > 168 || my > 168) continue;
      x.fillStyle = ZONE_COLORS[cell.zone] || '#555';
      x.fillRect(mx + 1, my + 1, sz - 2, sz - 2);
      for (const d in S.DIRS) {
        if (!cell.open[d]) continue;
        x.fillStyle = '#2a2f28';
        if (d === 'n') x.fillRect(mx + 4, my - 1, sz - 8, 2);
        if (d === 's') x.fillRect(mx + 4, my + sz - 1, sz - 8, 2);
        if (d === 'e') x.fillRect(mx + sz - 1, my + 4, 2, sz - 8);
        if (d === 'w') x.fillRect(mx - 1, my + 4, 2, sz - 8);
      }
      if (cell.special) {
        x.fillStyle = '#c9de9a';
        x.font = '9px monospace';
        const mark = { chamber173: '173', room914: '914', storage: 'S', office2: 'O', medbay: '+', gasCorridor: '☣', server: 'SV', chamber106: '106', armory: 'A', corridor096: '!', office4: 'O4', medbay2: '+', lobby: 'L', checkpoint: 'CP', gateB: 'B' }[cell.special.type] || '';
        x.fillText(mark, mx + 2, my + 9);
      }
    }
    x.save();
    x.translate(84, 84);
    x.rotate(-G.player.yaw);
    x.fillStyle = '#ffd98a';
    x.beginPath();
    x.moveTo(0, -5); x.lineTo(4, 4); x.lineTo(-4, 4);
    x.closePath(); x.fill();
    x.restore();
    if (G.worn.snavUlt) {
      const marks = [
        ['#e05a5a', G.npcs.p173.x, G.npcs.p173.z],
        ['#b04ae0', G.npcs.p106.x, G.npcs.p106.z],
        ['#e0d05a', G.npcs.p096.x, G.npcs.p096.z]
      ];
      if (G.npcs.extra) {
        for (const e of (G.npcs.extra.p939 || [])) marks.push(['#e07a3a', e.x, e.z]);
        for (const e of (G.npcs.extra.p966 || [])) marks.push(['#7ad0e0', e.x, e.z]);
      }
      for (const mk of marks) {
        const mx = 84 + (S.colOf(mk[1]) - pc) * sz;
        const my = 84 + (S.rowOf(mk[2]) - pr) * sz;
        if (mx < 2 || my < 2 || mx > 166 || my > 166) continue;
        x.fillStyle = mk[0];
        x.fillRect(mx - 2, my - 2, 4, 4);
      }
    }
    x.strokeStyle = '#333';
    x.strokeRect(0, 0, 168, 168);
    x.fillStyle = '#7f8a95';
    x.font = '10px monospace';
    x.fillText('S-NAV', 6, 160);
  }

  const pad=S.gamepad(G);
  let gamepadIndex=null, device=null;
  addEventListener('gamepadconnected',e=>{
    if(e.gamepad.mapping==='standard') gamepadIndex=e.gamepad.index;
  });
  addEventListener('gamepaddisconnected',e=>{
    if(e.gamepad.index===gamepadIndex) gamepadIndex=null;
  });
  const clock = S.createClock();
  G.frameStats = S.frameStats();
  let mapTick = 0, lastRender = -1;
  function tick(dt) {
    G.time += dt;
    updateBlink(dt);
    if (G.state === 'play' && !G.transition) {
      updatePlayer(dt);
      if(G.world.lid008)G.world.lid008.rotation.x=G.sealed008?0:1.18;
      updateInteract();
      updateDoors(dt);
      if(G.area==='intake' && G.world.intake.open) G.world.intake.panel.position.y=Math.min(4.8,G.world.intake.panel.position.y+dt*3.1);
      updateEvents(dt);
      updateTesla(dt);
      updateGas(dt);
      updatePd();
      updatePickups(dt);
      G.npcs.update173(dt);
      G.npcs.update106(dt);
      G.npcs.update096(dt);
      if (G.npcs.updateExtras) G.npcs.updateExtras(dt);
      if (G.updateEndgame) G.updateEndgame(dt);
      if(G.layout.version===6){S.tickR6Halls?.(G,dt);S.tickR6Side?.(G,dt);}
      updateBgmDanger();
    }
    if(G.layout.version===6)S.tickR6Maintenance?.(G,dt);
    S.tickStorage939?.(G,dt);
    // 手电 / 环境光：停电时给一束可依赖的锥光
    if (G.flash) {
      const darkNow = G.lightsOut > 0 || G.area === 'pd';
      G.flash.intensity += (((darkNow || G.flashAssist) && !G.worn.nvg ? (darkNow ? 2.5 : 1.8) : 0) - G.flash.intensity) * Math.min(1, dt * 6);
      G.localLights.update(dt);
    }
    updateHud();
    mapTick -= dt;
    if (mapTick <= 0) { mapTick = 0.3; drawMinimap(); }
  }
  G._tick = function (dt) { if (G.state !== 'menu' && !G.dead) tick(dt || 0.0167); };
  function simulate(dt) {
    pad.poll(device,dt,G.state==='play'&&!G.transition);
    if(G.uiOpen||G.consoleOpen)return false;
    tick(dt);
    return !G.dead && !G.uiOpen && !G.consoleOpen && (G.state==='play'||G.state==='elevator');
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (G.state === 'menu' || G.contextLost) return;
    const paused = G.consoleOpen || G.uiOpen > 0 || (!S.fx.isTouch && !G.pointerLocked && G.state === 'play' && G.time > 1);
    const inactive = paused || document.hidden;
    device=gamepadIndex===null?null:navigator.getGamepads?.()[gamepadIndex];
    if(inactive)pad.poll(device,0,false);
    A.setPaused(document.hidden || (paused && G.state !== 'ending' && !G.dead));
    if ((G.state === 'play' || G.state === 'elevator') && !inactive && !G.dead) {
      const elapsed = clock.advance(now, simulate);
      if (elapsed > 0) {
        G.frameStats.add(elapsed);
        S.fx.tune(G.renderer, elapsed, G.camera);
        updateFpsHud(elapsed);
      }
    } else clock.reset();
    if (G.renderer && !document.hidden && (!inactive || now-lastRender>240)) {
      S.characters.updateDetail(G.camera,S.fx.quality);
      G.world?.cullTiles();
      G.renderer.render(G.scene,G.camera);
      lastRender=now;
    }
  }

  function updateFpsHud(dt) {
    if (!G.showFps && !G.debugHud) return;
    G._fpsN = (G._fpsN || 0) + 1;
    G._fpsA = (G._fpsA || 0) + dt;
    if (G._fpsA >= 0.25) {
      G._fps = Math.round(G._fpsN / G._fpsA);
      G._fpsN = 0; G._fpsA = 0;
      const stats=G.frameStats.read();
      let s = 'FPS: ' + G._fps + '  P99: ' + stats.p99.toFixed(1) + ' ms';
      if(stats.count>=100) s+='  1% low: '+stats.low.toFixed(1);
      if (G.debugHud) {
        const p = G.player;
        s += '\nPOS: ' + p.x.toFixed(2) + ', ' + p.z.toFixed(2) +
          '\nCELL: ' + S.colOf(p.x) + ', ' + S.rowOf(p.z) + '  AREA: ' + G.area +
          '\nSTATE: ' + G.state + '  TIME: ' + G.time.toFixed(1);
        const n = G.npcs;
        if (n) {
          s += '\n173: ' + n.p173.x.toFixed(1) + ', ' + n.p173.z.toFixed(1) +
            ' d=' + S.dist2d(n.p173.x, n.p173.z, p.x, p.z).toFixed(1) +
            ' active=' + n.p173.active +
            '\n106: ' + n.p106.state + '  096: ' + n.p096.state;
        }
        s += '\nGOD=' + (G.god ? 1 : 0) + ' NOCLIP=' + (G.noclip ? 1 : 0) +
          ' NOTARGET=' + (G.notarget ? 1 : 0) + ' WIRE=' + (G.wire ? 1 : 0);
      }
      $('fpsHud').textContent = s;
    }
  }

  function bindInput() {
    const controls=S.controls(G);
    addEventListener('keydown', (e) => {
      const code=controls.resolve(e.code);
      if (G.state === 'menu' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (code === 'F5' && G.state === 'play') { if (!e.repeat) G.saveCheckpoint(false); e.preventDefault(); return; }
      if (code === 'KeyL' && G.state === 'play' && G.uiOpen === 0 && !e.repeat) { G.flashAssist=!G.flashAssist; return; }
      if (code === 'F3') { e.preventDefault(); if(!e.repeat) G.toggleConsole(); return; }
      if (G.consoleOpen) {
        if (code === 'Escape') G.toggleConsole();
        return;
      }
      if (!$('inv').classList.contains('hidden') && !e.target?.matches?.('button')) {
        const grid=$('invGrid');
        const slots=grid.children;
        const index=Math.max(0,Array.from(slots).indexOf(document.activeElement));
        if(e.code.startsWith('Arrow')){
          e.preventDefault();
          const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
          const offset={ArrowLeft:-1,ArrowRight:1,ArrowDown:columns,ArrowUp:-columns}[e.code];
          const next=(index+offset+slots.length)%slots.length;
          slots[index].tabIndex=-1;slots[next].tabIndex=0;
          slots[next].focus();
          return;
        }
        if(['Enter','Space','Delete'].includes(e.code)){
          e.preventDefault();
          if(!e.repeat&&G.inv.slots[index]){
            if(e.code==='Delete')dropItem(index);else useItem(index);
          }
          return;
        }
      }
      if(code==='Escape'&&!$('inv').classList.contains('hidden')){closeOverlay('inv');return;}
      if(code==='Escape'&&!$('reader').classList.contains('hidden')){closeOverlay('reader');return;}
      if (!G.uiOpen && !e.repeat) controls.down(code);
      if (e.repeat && ['Tab','Space','KeyE','Escape'].includes(code)) return;
      if (code === 'Tab') {
        e.preventDefault();
        if (!$('inv').classList.contains('hidden')) closeOverlay('inv');
        else if (G.uiOpen === 0 && G.state === 'play' && !G.dead) { renderInv(); openOverlay('inv'); }
      }
      if (code === 'Space' && G.state === 'play' && G.uiOpen === 0 && !G.dead) {
        e.preventDefault();
        if (!G.blinking) doBlink(0.32);
      }
      if (code === 'KeyE' && G.state === 'play' && G.uiOpen === 0 && !G.dead) doInteract();
      if (code === 'Escape') {
        if (G.state !== 'play' || G.dead) return;
        if (!$('pause').classList.contains('hidden')) { closeOverlay('pause'); return; }
        if (G.uiOpen > 0) return;
        G.pauseGame();
      }
    });
    addEventListener('keyup', (e) => { controls.up(controls.resolve(e.code)); });
    const clearInput=()=>{ clock.reset(); G.keys={}; G.touchAxis.x=G.touchAxis.y=0; G.touchSprint=false; G.touchCrouch=false; };
    addEventListener('blur',clearInput);
    document.addEventListener('visibilitychange',()=>{
      clearInput();
      if(document.hidden) A.setPaused(true);
      else A.resume();
    });
    addEventListener('mousemove', (e) => {
      if (!G.pointerLocked || G.state !== 'play' || G.uiOpen > 0) return;
      G.player.yaw -= e.movementX * G.sens;
      G.player.pitch = S.clamp(G.player.pitch - e.movementY * G.sens, -1.45, 1.45);
    });
    document.addEventListener('pointerlockchange', () => {
      G.pointerLocked = (document.pointerLockElement === $('c'));
      if (!G.pointerLocked && G.state === 'play' && G.uiOpen === 0 && !G.dead && !G.consoleOpen && G.time > 1 && !S.fx.isTouch) {
        $('pauseSeed').textContent = '种子：' + G.seed + (G.keter ? ' · KETER' : '') + ' · 已存活 ' + fmtTime(G.time);
        $('pause').classList.remove('hidden');
        G.uiOpen++;
      }
      A.resume();
    });
    $('c').addEventListener('click', (e) => {
      if (G.state !== 'play' || G.uiOpen || G.consoleOpen || G.dead || S.fx.isTouch || e.button !== 0) return;
      if (G.pointerLocked) doInteract();
      else lockPointer();
    });
    addEventListener('resize', () => {
      if (!G.renderer) return;
      G.renderer.setPixelRatio(S.fx.dpr() * S.fx.scale);
      G.renderer.setSize(innerWidth, innerHeight);
      G.camera.aspect = innerWidth / innerHeight;
      G.camera.updateProjectionMatrix();
    });
    addEventListener('contextmenu', (e) => {
      if (G.state !== 'menu') e.preventDefault();
    });
  }

  const CON = { hist: [], hi: -1 };
  const C_HELP = '#00ffff', C_WARN = '#ff9600', C_ERR = '#ff3232', C_OK = '#00ff00', C_CMD = '#e8e850';

  function conMsg(txt, color) {
    const log = $('conLog');
    const div = document.createElement('div');
    div.textContent = txt;
    if (color) div.style.color = color;
    log.appendChild(div);
    while (log.childElementCount > 1000) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  }

  G.toggleConsole = function () {
    if (G.state === 'menu') return;
    G.consoleOpen = !G.consoleOpen;
    $('console').classList.toggle('hidden', !G.consoleOpen);
    if (G.consoleOpen) {
      G.keys={};G.touchAxis.x=G.touchAxis.y=0;G.touchSprint=G.touchCrouch=false;
      document.exitPointerLock && document.exitPointerLock();
      setTimeout(() => $('conInput').focus(), 30);
    } else {
      $('conInput').blur();
      if (G.state === 'play' && G.uiOpen === 0 && !G.dead) lockPointer();
    }
  };

  function parseToggle(arg, cur) {
    if (arg === 'on' || arg === '1' || arg === 'true') return true;
    if (arg === 'off' || arg === '0' || arg === 'false') return false;
    return !cur;
  }

  function applyWireframe() {
    G.scene.traverse((o) => {
      const m = o.material;
      if (!m) return;
      (Array.isArray(m) ? m : [m]).forEach((mm) => { if ('wireframe' in mm) mm.wireframe = G.wire; });
    });
  }

  const ROOM_ALIASES = {
    '173': 'chamber173', 'start': 'chamber173', 'chamber': 'chamber173', 'scp-173': 'chamber173',
    '914': 'room914', 'scp-914': 'room914', 'room914': 'room914',
    '106': 'chamber106', 'scp-106': 'chamber106', 'coffin': 'coffin', '895': 'coffin', 'scp-895': 'coffin',
    '096': 'corridor096', 'scp-096': 'corridor096',
    'gateb': 'gateB', 'exit1': 'gateB', 'exit': 'gateB',
    'storage': 'storage', 'office': 'office2', 'offices': 'office2', 'office2': 'office2',
    'office4': 'office4', 'medbay': 'medbay', 'medbay2': 'medbay2',
    'server': 'server', 'servers': 'server', 'armory': 'armory',
    'gas': 'gasCorridor', 'gascorridor': 'gasCorridor', 'lobby': 'lobby',
    'checkpointa': 'cpA', 'cpa': 'cpA', 'checkpointb': 'cpB', 'cpb': 'cpB'
  };

  function conTeleport(arg) {
    if (G.area !== 'facility') { conMsg('Teleporting is only possible inside the facility.', C_WARN); return; }
    const key = String(arg || '').toLowerCase();
    const t = ROOM_ALIASES[key];
    let target = null;
    if (t) {
      for (const cell of G.layout.cells.values()) {
        if (!cell.special) continue;
        if (t === 'cpA' && cell.special.type === 'checkpoint' && cell.special.label === 'A') target = cell;
        else if (t === 'cpB' && cell.special.type === 'checkpoint' && cell.special.label === 'B') target = cell;
        else if (cell.special.type === t) target = cell;
        if (target) break;
      }
    } else {
      for (const cell of G.layout.cells.values()) {
        if (cell.special && String(cell.special.type).toLowerCase() === key) { target = cell; break; }
      }
    }
    if (!target) { conMsg('Room not found.', C_WARN); return; }
    G.player.x = S.worldX(target.c);
    G.player.z = S.worldZ(target.r);
    target.visited = true;
    conMsg('Teleported to ' + arg + ' (' + target.c + ', ' + target.r + ').');
  }

  function conSpawnItem(arg) {
    let id = null;
    if (Object.hasOwn(S.ITEMS,arg)) id = arg;
    else {
      for (const k in S.ITEMS) {
        if (S.ITEMS[k].name.toLowerCase().includes(arg)) { id = k; break; }
      }
    }
    if (!id) { conMsg('Item not found.', C_WARN); return; }
    if (G.inv.add(id)) {
      renderInv();
      conMsg(S.ITEMS[id].name + ' (' + id + ') spawned.');
    } else conMsg('Inventory is full.', C_WARN);
  }

  // Source of truth for accepted commands, aliases, arguments, completion and fair-play classification.
  const commands=Object.create(null),entries=[];
  function command(names,args,info,mode='read'){const namesList=names.split(' ');const entry={name:namesList[0],aliases:namesList,args,info,mode};entries.push(entry);for(const name of namesList)commands[name]=entry;}
  command('help','[命令或页码]','命令帮助');command('status','','当前位置 / 状态');command('seed','','地图种子');
  for(const n of ['173','106','096'])command(n+'state','','查看 SCP-'+n+' 的状态');
  command('showfps','','显示帧率');command('gamma','<亮度>','调整亮度');command('clear','','清空输出');
  command('debug','on','进入调试，本局将不能存档或解锁成就');
  command('godmode god','[on/off]','无敌','edit');command('noclip fly','[on/off]','穿墙','edit');command('notarget','[on/off]','忽略玩家','edit');
  command('wireframe','[on/off]','线框','edit');command('infinitestamina infstam','[on/off]','无限耐力','edit');command('debughud','[on/off]','坐标与异常追踪','edit');
  command('teleport','<房间>','移动到指定房间','edit');command('tele','<x> <z>','移动到设施坐标','edit');
  command('spawnitem','<物品>','将物品放入背包','edit');command('spawn','<173/106/096>','移动指定异常','edit');
  command('noclipspeed','<速度>','设置穿墙速度','edit');command('173speed','<速度>','雕像移动速度','edit');command('106speed','<速度>','106 移动速度','edit');
  command('camerafog','<近> <远>','雾效范围','edit');command('injure','<0–5>','设置伤势','edit');
  for(const [n,d] of Object.entries({heal:'恢复生命',revive:'复活',kill:'结束本局',ending:'测试 B 大门',unlockexits:'解锁 B 区门禁',reset096:'复位 096',disable173:'停用 173',enable173:'启用 173',disable106:'停用 106',enable106:'启用 106',teleport173:'移动 173',teleport106:'移动 106',sanic:'高速移动',asd:'调试组合 1',asd2:'调试组合 2'}))command(({revive:'revive undead resurrect',kill:'kill suicide'})[n]||n,'',d,'edit');
  command('stopsound stfu','','停止播报及警报');
  for(const n of ['jorge','spawnpumpkin pumpkin','weed 420 scp-420-j','omgwtfbbq'])command(n,'','原 Web 彩蛋');
  function conHelp(arg){
    if(arg && !/^\d+$/.test(arg)){
      const c=commands[arg];if(!c){conMsg('没有这个命令：'+arg,C_WARN);return;}
      conMsg(c.aliases.join(' / ')+' '+c.args+' · '+c.info+(c.mode==='edit'?' [需 debug on]':''),C_HELP);return;
    }
    const n=Number(arg||1),pages=Math.ceil(entries.length/12);
    if(n<1||n>pages){conMsg('页码范围 1–'+pages,C_WARN);return;}
    conMsg('命令 '+n+'/'+pages+' · help <命令> 查看说明',C_HELP);
    for(const c of entries.slice((n-1)*12,n*12))conMsg(c.name+' '+c.args+' : '+c.info+(c.mode==='edit'?' *':''),C_HELP);
  }
  function suggestions(line){
    const parts=line.trimStart().toLowerCase().split(/\s+/),prefix=parts.pop();
    const pool=parts.length===0?Object.keys(commands):parts.length>1?[]:parts[0]==='help'?Object.keys(commands):
      parts[0]==='teleport'?[...Object.keys(ROOM_ALIASES),...Object.keys(G.world.rooms).map(x=>x.toLowerCase())]:
      parts[0]==='spawnitem'?Object.keys(S.ITEMS):parts[0]==='spawn'?['173','106','096']:commands[parts[0]]?.args==='[on/off]'?['on','off']:[];
    return [...new Set(pool)].filter(x=>x.startsWith(prefix)).sort().map(x=>[...parts,x].join(' '));
  }

  function conStatus() {
    const p = G.player, N = G.npcs;
    conMsg('******************************', C_OK);
    conMsg('Status:', C_OK);
    conMsg('Coordinates: ' + p.x.toFixed(2) + ', ' + p.z.toFixed(2), C_OK);
    conMsg('Cell: ' + S.colOf(p.x) + ', ' + S.rowOf(p.z) + '  Area: ' + G.area, C_OK);
    conMsg('Rotation: yaw ' + (p.yaw * 180 / Math.PI).toFixed(1) + ', pitch ' + (p.pitch * 180 / Math.PI).toFixed(1), C_OK);
    conMsg('HP: ' + Math.ceil(G.hp) + '  Stamina: ' + (G.stamina * 100).toFixed(0) + '%  Blink: ' + (G.blink * 100).toFixed(0) + '%', C_OK);
    conMsg('Seed: ' + G.seed + '  Difficulty: ' + G.difficulty.toUpperCase(), C_OK);
    conMsg('Survived: ' + fmtTime(G.time) + '  Blinks: ' + G.blinkCount + '  Doors opened: ' + G.doorsOpened, C_OK);
    conMsg('Godmode: ' + G.god + '  Noclip: ' + G.noclip + '  Notarget: ' + G.notarget + '  InfStamina: ' + G.infStamina, C_OK);
    conMsg('173 dist: ' + S.dist2d(p.x, p.z, N.p173.x, N.p173.z).toFixed(1) + '  106: ' + N.p106.state + '  096: ' + N.p096.state, C_OK);
    conMsg('******************************', C_OK);
  }

  function conRevive() {
    if (!G.dead) { conMsg('You are not dead.', C_WARN); return; }
    $('death').classList.add('hidden');
    G.dead = false;
    G.state = 'play';
    G.hp = 100;
    G.god = false;
    G.noclip = false;
    G.blink = 1;
    $('fade').style.opacity = '0';
    $('damageVg').style.opacity = '0';
    if (!G.loops.amb) { G.loops.amb = A.makeAmbience(); G.loops.amb.set(0.1, 1); }
    if (G.loops.bgm) { G.loops.bgm.start(); G.loops.bgm.set(0.5, 1); }
    if (!G.npcs.p173.scrape) G.npcs.p173.scrape = A.makeScrape();
    if (!G.npcs.p096.sob) G.npcs.p096.sob = A.makeSob();
    if (!G.loops.gas) G.loops.gas = A.makeGasHiss();
    conMsg('Revived.');
  }

  function execCmd(raw) {
    conMsg('> ' + raw, C_CMD);
    const parts = raw.trim().split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').toLowerCase();
    const N = G.npcs;
    const entry=commands[cmd];
    if(!entry){conMsg('未知命令：'+cmd+'。输入 help 或按 Tab 补全。',C_ERR);return;}
    if(cmd==='clear'){$('conLog').replaceChildren();return;}
    if(cmd==='debug'){if(arg!=='on'){conMsg('用法：debug on（本局放弃存档和成就，已有存档不变）',C_WARN);return;}G.consoleUsed=true;conMsg('调试已启用，本局不再保存或解锁成就。',C_WARN);return;}
    if(entry.mode==='edit'&&!G.consoleUsed){conMsg('此命令会改变游戏，请先输入 debug on；正常存档不受影响。',C_WARN);return;}
    const okNum=v=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)&&Number.isFinite(Number(v));
    if((!entry.args&&arg)||(entry.args.startsWith('<')&&!arg)||(entry.args==='[on/off]'&&arg&&!['on','off','0','1','true','false'].includes(arg))||
      (['gamma','injure','noclipspeed','173speed','106speed'].includes(cmd)&&!okNum(arg))||
      (cmd==='injure'&&(Number(arg)<0||Number(arg)>5))||
      (['tele','camerafog'].includes(cmd)&&(parts.length!==3||!parts.slice(1).every(okNum)))){
      conMsg('用法：'+entry.name+' '+entry.args,C_WARN);return;
    }
    switch (cmd) {
      case 'help': conHelp(arg); break;
      case 'asd':
        G.god = true; G.noclip = true;
        G.wire = true; applyWireframe();
        G.fogOverride = [20, 30];
        G.scene.fog.near = 20; G.scene.fog.far = 30;
        conMsg('GODMODE ON'); conMsg('NOCLIP ON'); conMsg('WIREFRAME ON');
        break;
      case 'asd2':
        G.god = true; G.infStamina = true;
        N.p173.active = false; N.p173.mesh.visible = false;
        N.p106.disabled = true; N.reset106(Infinity);
        conMsg('GODMODE ON'); conMsg('INFINITE STAMINA ON');
        conMsg('SCP-173 disabled.'); conMsg('SCP-106 disabled.');
        break;
      case 'status': conStatus(); break;
      case 'godmode': case 'god':
        G.god = parseToggle(arg, G.god);
        conMsg(G.god ? 'GODMODE ON' : 'GODMODE OFF');
        break;
      case 'noclip': case 'fly':
        G.noclip = parseToggle(arg, G.noclip);
        conMsg(G.noclip ? 'NOCLIP ON' : 'NOCLIP OFF');
        break;
      case 'noclipspeed': {
        const v = parseFloat(arg);
        if (isNaN(v) || v <= 0) conMsg('Invalid value.', C_WARN);
        else { G.noclipSpeed = S.clamp(v, 0.5, 60); conMsg('Noclip speed set to ' + G.noclipSpeed); }
        break;
      }
      case 'wireframe':
        G.wire = parseToggle(arg, G.wire);
        applyWireframe();
        conMsg(G.wire ? 'WIREFRAME ON' : 'WIREFRAME OFF');
        break;
      case 'notarget':
        G.notarget = parseToggle(arg, G.notarget);
        conMsg(G.notarget ? 'NOTARGET ON' : 'NOTARGET OFF');
        break;
      case 'infinitestamina': case 'infstam':
        G.infStamina = parseToggle(arg, G.infStamina);
        conMsg(G.infStamina ? 'INFINITE STAMINA ON' : 'INFINITE STAMINA OFF');
        break;
      case 'sanic':
        G.superman = !G.superman;
        conMsg(G.superman ? 'GOTTA GO FAST' : 'WHOA SLOW DOWN');
        break;
      case 'showfps':
        G.showFps = !G.showFps;
        $('fpsHud').style.display = (G.showFps || G.debugHud) ? 'block' : 'none';
        conMsg('ShowFPS: ' + (G.showFps ? '1' : '0'));
        break;
      case 'debughud':
        G.debugHud = parseToggle(arg, G.debugHud);
        $('fpsHud').style.display = (G.showFps || G.debugHud) ? 'block' : 'none';
        conMsg(G.debugHud ? 'Debug Mode On' : 'Debug Mode Off');
        break;
      case 'camerafog': {
        const a = parseFloat(parts[1]), b = parseFloat(parts[2]);
        if (isNaN(a) || isNaN(b) || b <= a) { conMsg('Usage: camerafog [near] [far]', C_WARN); break; }
        G.fogOverride = [a, b];
        G.scene.fog.near = a; G.scene.fog.far = b;
        conMsg('Near set to: ' + a + ', far set to: ' + b);
        break;
      }
      case 'gamma': {
        const v = parseFloat(arg);
        if (isNaN(v)) { conMsg('Invalid value.', C_WARN); break; }
        const g = S.clamp(v, 0.2, 3);
        $('c').style.filter = (g === 1) ? '' : 'brightness(' + g + ')';
        conMsg('Gamma set to ' + g);
        break;
      }
      case 'heal':
        G.hp = 100;
        $('damageVg').style.opacity = '0';
        conMsg('Healed.');
        break;
      case 'injure': {
        const v = parseFloat(arg);
        if (isNaN(v)) { conMsg('Invalid value.', C_WARN); break; }
        G.hp = S.clamp(100 - v * 20, 1, 100);
        $('damageVg').style.opacity = String(S.clamp(1 - G.hp / 130, 0, 0.95));
        conMsg('Injuries set to ' + v);
        break;
      }
      case 'teleport': conTeleport(arg); break;
      case 'tele': {
        const x = parseFloat(parts[1]), z = parseFloat(parts[2]);
        if (isNaN(x) || isNaN(z)) { conMsg('Usage: tele [x] [z]', C_WARN); break; }
        G.player.x = x; G.player.z = z;
        conMsg('Teleported to coordinates (X|Z): ' + x + '|' + z);
        break;
      }
      case 'spawnitem': conSpawnItem(arg); break;
      case 'spawn':
        if (arg === '173') {
          N.p173.x = G.player.x + G.lookDir.x * 3;
          N.p173.z = G.player.z + G.lookDir.z * 3;
          N.p173.active = true; N.p173.mesh.visible = true; N.p173.path = null;
          G.introLock173 = false;
          conMsg('SCP-173 spawned.');
        } else if (arg === '106') {
          N.p106.disabled = false;
          if (N.p106.state === 'chase' || N.p106.state === 'rising') {
            const a = G.rng.range(0, 6.28);
            N.p106.x = G.player.x + Math.cos(a) * 3.5;
            N.p106.z = G.player.z + Math.sin(a) * 3.5;
            conMsg('SCP-106 moved closer.');
          } else if (N.spawnPuddle106(true)) {
            conMsg('SCP-106 puddle spawned.');
          } else {
            conMsg('No walkable spot nearby.', C_WARN);
          }
        } else if (arg === '096') {
          N.p096.x = G.player.x + G.lookDir.x * 5;
          N.p096.z = G.player.z + G.lookDir.z * 5;
          conMsg('SCP-096 spawned.');
        } else conMsg('Invalid NPC type. (173 / 106 / 096)', C_WARN);
        break;
      case 'teleport173':
        N.p173.x = G.player.x + G.lookDir.x * 2;
        N.p173.z = G.player.z + G.lookDir.z * 2;
        N.p173.path = null;
        conMsg('SCP-173 teleported to the player.');
        break;
      case 'teleport106':
        N.p106.disabled = false;
        if (N.p106.state === 'chase' || N.p106.state === 'rising') {
          const a = G.rng.range(0, 6.28);
          N.p106.x = G.player.x + Math.cos(a) * 3.5;
          N.p106.z = G.player.z + Math.sin(a) * 3.5;
          conMsg('SCP-106 moved closer.');
        } else if (N.spawnPuddle106(true)) {
          conMsg('SCP-106 puddle spawned.');
        } else {
          conMsg('No walkable spot nearby.', C_WARN);
        }
        break;
      case 'disable173':
        N.p173.active = false; N.p173.mesh.visible = false;
        conMsg('SCP-173 disabled.');
        break;
      case 'enable173':
        N.p173.active = true; N.p173.mesh.visible = true;
        G.introLock173 = false;
        conMsg('SCP-173 enabled.');
        break;
      case 'disable106':
        N.p106.disabled = true; N.reset106(Infinity);
        conMsg('SCP-106 disabled.');
        break;
      case 'enable106':
        N.p106.disabled = false; N.reset106(G.rng.range(5, 15));
        conMsg('SCP-106 enabled.');
        break;
      case 'reset096':
        N.p096.state = 'idle'; N.p096.t = 0; N.p096.stun = 0; N.p096.seen = 0; N.p096.path = null;
        if (N.p096.scream) { N.p096.scream.stop(); N.p096.scream = null; }
        S.characters.pose096(N.p096.mesh,true);
        conMsg('SCP-096 reset.');
        break;
      case '173speed': {
        const v = parseFloat(arg);
        if (isNaN(v)) { conMsg('Invalid value.', C_WARN); break; }
        N.p173.speed = S.clamp(v, 0, 100);
        conMsg("173's speed set to " + N.p173.speed);
        break;
      }
      case '106speed': {
        const v = parseFloat(arg);
        if (isNaN(v)) { conMsg('Invalid value.', C_WARN); break; }
        N.p106.speed = S.clamp(v, 0, 100);
        conMsg("106's speed set to " + N.p106.speed);
        break;
      }
      case '173state':
        conMsg('SCP-173', C_OK);
        conMsg('Position: ' + N.p173.x.toFixed(2) + ', ' + N.p173.z.toFixed(2), C_OK);
        conMsg('Active: ' + N.p173.active + '  Speed: ' + N.p173.speed + '  Moving: ' + !!N.p173.moving, C_OK);
        conMsg('Distance to player: ' + S.dist2d(N.p173.x, N.p173.z, G.player.x, G.player.z).toFixed(2), C_OK);
        break;
      case '106state':
        conMsg('SCP-106', C_OK);
        conMsg('Position: ' + N.p106.x.toFixed(2) + ', ' + N.p106.z.toFixed(2), C_OK);
        conMsg('State: ' + N.p106.state, C_OK);
        conMsg('Next puddle: ' + (isFinite(N.p106.nextPuddle) ? Math.max(0, N.p106.nextPuddle - N.p106.t).toFixed(0) + 's' : 'never'), C_OK);
        break;
      case '096state':
        conMsg('SCP-096', C_OK);
        conMsg('Position: ' + N.p096.x.toFixed(2) + ', ' + N.p096.z.toFixed(2), C_OK);
        conMsg('State: ' + N.p096.state, C_OK);
        break;
      case 'revive': case 'undead': case 'resurrect': conRevive(); break;
      case 'kill': case 'suicide': {
        if (G.dead) { conMsg('You are already dead.', C_WARN); break; }
        const bodies = [
          '[数据删除]',
          'EXCP_ACCESS_VIOLATION',
          '事件记录 #\u2588\u2588\u2588\u2588\n\nD-9341 被发现死于 [已编辑] 区域。尸体无任何外伤，死因不明。\n\n尸体已送检。'
        ];
        DEATHS.dconsole.body = bodies[Math.floor(Math.random() * bodies.length)];
        G.die('dconsole');
        break;
      }
      case 'ending':
        if (G.state === 'play') { G.toggleConsole(); G.startEndingB(); }
        else conMsg('Not available now.', C_WARN);
        break;
      case 'unlockexits': {
        const gate = G.layout.get(4, 23);
        const door = gate && gate.doors.s;
        if (door) {
          door.locked = false; door.level = 0;
          conMsg('Gate B is now unlocked.');
        } else conMsg('Gate B door not found.', C_ERR);
        break;
      }
      case 'stopsound': case 'stfu':
        A.stopSpeak();
        if (G.loops.alarm) { G.loops.alarm.stop(); G.loops.alarm = null; }
        conMsg('Stopped all sounds.');
        break;
      case 'seed':
        conMsg('Seed: ' + G.seed + (G.keter ? ' (KETER)' : ''));
        break;
      case 'jorge':
        conMsg('JORGE HAS BEEN EXPECTING YOU.');
        break;
      case 'spawnpumpkin': case 'pumpkin':
        conMsg('What pumpkin?');
        break;
      case 'weed': case '420': case 'scp-420-j':
        conMsg('Generates dank memes.');
        break;
      case 'omgwtfbbq':
        conMsg('BBQ MODE NOT IMPLEMENTED.', C_WARN);
        break;
      default:
        conMsg('Command not found.', C_ERR);
    }
  }

  function bindConsole() {
    const input = $('conInput');
    let cycle=null;
    const complete=back=>{if(!cycle){const list=suggestions(input.value);if(!list.length){conMsg('没有匹配的命令或参数。',C_WARN);return;}cycle={list,i:back?0:-1};if(list.length>1)conMsg(list.slice(0,12).join(' · '),C_HELP);}
      cycle.i=(cycle.i+(back?-1:1)+cycle.list.length)%cycle.list.length;input.value=cycle.list[cycle.i]+(cycle.list.length===1?' ':'');};
    input.addEventListener('input',()=>{cycle=null;CON.hi=-1;});
    $('conComplete').onclick=()=>{complete(false);input.focus();};
    $('conClose').onclick=e=>{e.stopPropagation();G.toggleConsole();};
    $('conSend').onclick=e=>{e.stopPropagation();input.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',key:'Enter',bubbles:true}));input.focus();};
    $('pauseConsole').onclick=()=>G.toggleConsole();
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if(e.isComposing)return;if(e.code!=='Tab')cycle=null;
      if (e.key==='Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        const v = input.value.trim();
        input.value = '';
        if (v) {
          CON.hist.unshift(v);
          if (CON.hist.length > 100) CON.hist.pop();
          CON.hi = -1;
          execCmd(v);
        }
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        if (CON.hist.length) {
          if(CON.hi<0)CON.draft=input.value;CON.hi = Math.min(CON.hi + 1, CON.hist.length - 1);
          input.value = CON.hist[CON.hi];
        }
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        if (CON.hi > 0) { CON.hi--; input.value = CON.hist[CON.hi]; }
        else { CON.hi = -1; input.value = CON.draft||''; }
      } else if (e.code === 'F3' || e.code === 'Escape') {
        e.preventDefault();
        G.toggleConsole();
      } else if (e.code === 'Tab') {
        e.preventDefault();complete(e.shiftKey);
      }
    });
    input.addEventListener('keyup', (e) => e.stopPropagation());
    $('console').addEventListener('click', () => {
      if (G.consoleOpen && !String(getSelection())) input.focus();
    });
    conMsg('SCP - Containment Breach WEB Console', C_HELP);
    conMsg('只读控制台 · help 帮助 / Tab 补全 / ↑↓ 历史 / Esc 关闭 · debug on 将禁用本局保存及成就。', C_HELP);
    G.execCmd = execCmd;
  }

  function bindUi() {
    const urlParams = new URLSearchParams(location.search);
    const seedFromUrl = urlParams.get('seed');
    if (seedFromUrl) $('seedInput').value = seedFromUrl;
    $('diffInput').value=S.progress.difficulty(urlParams.get('diff'));
    S.checkpoint.bindSlots();
    let starting=false;
    function start(snapshot) {
      if(starting) return;
      starting=true;
      const seed=snapshot?.seed || $('seedInput').value.trim().slice(0,128) || Math.random().toString(36).slice(2,8).toUpperCase();
      G.difficulty=snapshot?.diff || S.progress.difficulty($('diffInput').value);
      G.keter=G.difficulty==='keter';
      $('menu').classList.add('hidden'); $('loading').classList.remove('hidden');
      try { A.init(); A.resume(); } catch (_) {}
      // Pointer lock requires the real button click, not the deferred map generation callback.
      lockPointer();
      setTimeout(() => {
        try {
          G.init(seed,!!snapshot,snapshot?(snapshot.layoutVersion||5):6);
          if (snapshot) S.checkpoint.restore(G,snapshot);
          if (S.mobile) S.mobile.init(G);
          $('loading').classList.add('hidden');
          if (snapshot?.diff==='keter' && !S.checkpoint.clear(snapshot)) G.msg('本地存储限制：无法消费 Keter 存档。','#c33');
          if (!S.fx.isTouch && !G.pointerLocked) G.msg('点击游戏画面启用鼠标控制','#7db4e8');
        } catch (e) {
          starting=false; G.state='menu'; $('loading').classList.add('hidden'); $('menu').classList.remove('hidden');
          $('launchNote').textContent='无法进入设施：'+e.message;
          document.exitPointerLock?.(); console.error(e);
        }
      },60);
    }
    $('startBtn').onclick=()=>start(null);
    $('loadBtn').onclick=()=>{
      const data=S.checkpoint.read();
      if(data) start(data);
      else $('launchNote').textContent='无法读取存档。请重新加载页面检查存档状态。';
    };
    function saveFeedback(q) {
      const ok=S.checkpoint.write(G,q);
      const text=ok?'存档成功：'+G.seed :
        !G.breach?'收容失效开始后才能存档。':G.area!=='facility'?'本存档只记录设施内部。':
        G.consoleUsed?'使用调试控制台后不能保存正常进度。':G.difficulty==='keter'&&!q?'Keter 只允许保存并退出。':
        G.difficulty==='euclid'&&!G.saveStationNear()?'Euclid：靠近亮起的保存终端再试。':'无法保存：浏览器存储不可用，或者当前正在转换区域。';
      $('saveNote').textContent=text;
      if (!$('pause').classList.contains('hidden')) return ok;
      G.msg(text,ok?'#7fbf6a':'#c9a13b'); return ok;
    }
    $('saveBtn').onclick=()=>saveFeedback(false);
    $('saveQuitBtn').onclick=()=>{ if(saveFeedback(true)) location.search='?diff='+G.difficulty; };
    G.saveCheckpoint=saveFeedback;
    const pref=S.fx.prefs;
    $('qualityInput').value=S.fx.quality;
    $('qualityInput').onchange=e=>{S.fx.quality=e.target.value; pref('quality',e.target.value);};
    $('exposureInput').value=pref('exposure')||'94';
    $('exposureInput').oninput=e=>pref('exposure',e.target.value);
    $('reduceFlash').checked=pref('flash')==='1'||(!pref('flash')&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    document.body.classList.toggle('reduced-flash',$('reduceFlash').checked);
    $('reduceFlash').onchange=e=>{pref('flash',e.target.checked?'1':'0');document.body.classList.toggle('reduced-flash',e.target.checked);};
    $('muteInput').checked=pref('mute')==='1'; A.setMuted($('muteInput').checked);
    $('muteInput').onchange=e=>{pref('mute',e.target.checked?'1':'0'); A.setMuted(e.target.checked);};
    const syncSens = (v) => { pref("sensitivity",v); G.sens = v * 0.0003; $('sensInput').value = v; $('sensInput2').value = v; };
    const syncVol = (v) => { pref("volume",v); G.volume = v / 100; A.setVolume(G.volume); $('volInput').value = v; $('volInput2').value = v; };
    $('sensInput').oninput = (e) => syncSens(+e.target.value);
    $('sensInput2').oninput = (e) => syncSens(+e.target.value);
    $('volInput').oninput = (e) => syncVol(+e.target.value);
    $('volInput2').oninput = (e) => syncVol(+e.target.value);
    $('sensInput').value=pref('sensitivity')||8;
    $('volInput').value=pref('volume')||80;
    syncSens(+$('sensInput').value);
    syncVol(+$('volInput').value);
    $('resumeBtn').onclick = () => closeOverlay('pause');
    const sameMapUrl = () => { location.search = '?seed=' + encodeURIComponent(G.seed) + '&diff=' + G.difficulty; };
    $('restartBtn').onclick = sameMapUrl;
    $('newMapBtn').onclick = () => { location.search = '?diff='+G.difficulty; };
    $('retryBtn').onclick = sameMapUrl;
    $('retryNewBtn').onclick = () => { location.search = '?diff='+G.difficulty; };
    $('endMenuBtn').onclick = () => { location.search = '?diff='+G.difficulty; };
    $('docClose').onclick = () => closeOverlay('reader');
    $('pickCancel').onclick = () => closeOverlay('pick');
    $('invClose').onclick = () => closeOverlay('inv');
    if (window.speechSynthesis) speechSynthesis.getVoices();
  }

  addEventListener('DOMContentLoaded', () => {
    bindUi();
    bindInput();
    bindConsole();
    requestAnimationFrame(frame);
    setTimeout(() => { if (G.state === 'menu') $('fade').style.opacity = '0'; }, 120);
  });
})(window.SCP);
