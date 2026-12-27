/* mobile.js — 触屏输入与移动端 UI
   左侧虚拟摇杆、右侧拖拽视角、右下角动作键；不依赖指针锁定，
   所有交互都走 Pointer Events，因此也能在带触摸屏的笔记本上使用。 */
window.SCP = window.SCP || {};
(function (S) {
  const FX = S.fx;
  const { t, label: translate } = S.i18n;
  const MB = {};
  S.mobile = MB;
  let G = null;
  let enabled = false;
  let els = {};

  const SENS = 0.0036;

  function el(tag, cls, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  // Keep fullscreen opt-in. iPhone browsers without element fullscreen retain the normal layout.
  function addFullscreen() {
    const root = document.documentElement;
    if (!document.fullscreenEnabled || !root.requestFullscreen || !document.exitFullscreen) return;
    const buttons = [];
    function sync() {
      const active = !!document.fullscreenElement;
      for (const button of buttons) {
        button.textContent = active ? t('退出全屏','Exit fullscreen') : t('全屏','Fullscreen');
        button.setAttribute('aria-pressed', String(active));
      }
    }
    for (const host of document.querySelectorAll('#optionsPage > .options, #pause .row:last-child')) {
      const button = el('button', 'btn', host);
      button.type = 'button';
      button.onclick = async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await root.requestFullscreen();
        } catch (err) {
          button.textContent = '全屏不可用 / Fullscreen unavailable';
          console.warn('Fullscreen request failed', err);
        }
      };
      buttons.push(button);
    }
    S.i18n.onChange(sync);
    document.addEventListener('fullscreenchange', sync);
    sync();
  }
  addFullscreen();

  // Numeric settings are bounded even when another tab or a previous release wrote them.
  const options = [
    ['left', '左手操作 · Left-handed', 0],
    ['vibrate', '触感反馈 · Vibration', 1],
    ['sense', '视角灵敏度 · Look', 100, 25, 250],
    ['size', '按钮大小 · Size', 100, 80, 140],
    ['opacity', '按钮不透明度 · Opacity', 95, 30, 100],
    ['inset', '横向内移 · Inset', 12, 0, 48],
    ['lift', '上移动作键 · Lift', 16, 0, 64]
  ];
  const prefs = {};
  const panels = [];

  // Sensor access is session-only and starts with an explicit gesture on supported devices.
  let gyroEnabled = false, lastMotion = null, sensorTimeout;
  function motion(event) {
    const rate = event.rotationRate;
    if (!rate || !Number.isFinite(rate.beta) || !Number.isFinite(rate.gamma)) return;
    if (sensorTimeout) {
      clearTimeout(sensorTimeout);
      sensorTimeout = null;
    }
    if (!playable()) { lastMotion = null; return; }
    const dt = (event.timeStamp - lastMotion) / 1000;
    const first = lastMotion === null;
    lastMotion = event.timeStamp;
    if (first || dt <= 0 || dt > .1) return;
    const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
    const x = Math.cos(angle), y = Math.sin(angle);
    const scale = dt * Math.PI / 180 * prefs.sense / 100;
    const delta = v => Math.abs(v) < 1 ? 0 : S.clamp(v, -360, 360) * scale;
    G.player.yaw += delta(rate.gamma * x - rate.beta * y);
    G.player.pitch = S.clamp(G.player.pitch + delta(rate.beta * x + rate.gamma * y), -1.45, 1.45);
  }

  function setGyro(on, message = '') {
    clearTimeout(sensorTimeout);
    gyroEnabled = on;
    lastMotion = null;
    if (on) {
      window.addEventListener('devicemotion', motion);
      sensorTimeout = setTimeout(() => setGyro(false, '无传感器数据 / No motion data'), 4000);
    } else window.removeEventListener('devicemotion', motion);
    for (const panel of panels) {
      const checkbox = panel.querySelector('.gyro');
      if (!checkbox) continue;
      checkbox.checked = on;
      checkbox.disabled = false;
      checkbox.nextElementSibling.textContent = message;
    }
  }

  function addGyro(panel) {
    if (!window.isSecureContext || !window.DeviceMotionEvent) return;
    const label = el('label', '', panel);
    translate(el('span','',label),'陀螺仪辅助','Gyro');
    const checkbox = el('input', 'gyro', label);
    checkbox.type = 'checkbox';
    el('span', '', label).setAttribute('role', 'status');
    checkbox.onchange = async () => {
      if (gyroEnabled) { setGyro(false); return; }
      checkbox.disabled = true;
      try {
        if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') {
          setGyro(false, '未授权 / Permission denied');
          return;
        }
        setGyro(true);
      } catch (err) {
        setGyro(false, '无法开启 / Unavailable');
        console.warn('Motion sensor request failed', err);
      }
    };
  }

  function applySettings() {
    for (const panel of panels) {
      for (const input of panel.querySelectorAll('[data-touch]')) {
        const key = input.dataset.touch;
        if (input.type === 'checkbox') input.checked = !!prefs[key];
        else {
          input.value = prefs[key];
          input.nextElementSibling.textContent = input.value + (['lift','inset'].includes(key) ? 'px' : '%');
        }
      }
    }
    if (!els.root) return;
    const style = els.root.style;
    style.setProperty('--size', prefs.size * .58 + 'px');
    style.setProperty('--side', prefs.size * .46 + 'px');
    style.setProperty('--alpha', prefs.opacity / 100);
    style.setProperty('--lift', prefs.lift + 'px');
    style.setProperty('--inset', prefs.inset + 'px');
    els.root.classList.toggle('left', !!prefs.left);
    document.body.classList.toggle('touch-left', !!prefs.left);
    els.hint.textContent = prefs.left ? t('右侧移动 · 左侧视角','Move right · Look left') : t('左侧移动 · 右侧视角','Move left · Look right');
  }

  function addSettings() {
    for (const [key,, fallback, min = 0, max = 1] of options) {
      const raw = FX.prefs('touch.' + key);
      const value = raw === null ? fallback : Number(raw);
      prefs[key] = Number.isInteger(value) && value >= min && value <= max ? value : fallback;
    }
    const style = el('style', '', document.head);
    style.textContent = `
      .touch-settings{color:#c8d1d6;font-size:13px;border-block:1px solid #34393d}
      .touch-settings summary{color:var(--amber);cursor:pointer;padding:14px}
      .touch-settings label{display:flex;align-items:center;gap:8px;min-height:44px;flex-wrap:wrap;text-align:left}
      .touch-settings input{accent-color:var(--amber);margin-left:auto}
      .touch-settings input[type=checkbox]{width:24px;height:24px}
      .touch-settings input[type=range]{width:min(35vw,190px);height:36px}
      .touch-settings output{min-width:4em}
      /* The instrument strip and commands occupy opposite edges, also in left-handed mode. */
      body.touch {
        --hud-edge:calc(12px + env(safe-area-inset-left,0px));
        --hud-top:calc(10px + env(safe-area-inset-top,0px));
        --signal:#ffbf58;--paper:#f5f4ec;--plate:rgb(13 17 19 / .78);
        --hud-width:clamp(150px,23vw,212px)
      }
      body.touch.touch-left{--hud-edge:calc(12px + env(safe-area-inset-right,0px))}
      #touchUI{--edge:env(safe-area-inset-right,0px);--gap:clamp(6px,1vw,10px);
        --action:clamp(44px,var(--size),min(16vw,19vh));--small:clamp(44px,var(--side),min(15vw,17vh))}
      #touchUI.left{--edge:env(safe-area-inset-left,0px)}
      #touchBtns,#touchSide{opacity:var(--alpha);gap:var(--gap);right:calc(var(--edge) + var(--inset));pointer-events:none}
      #touchUI.left :is(#touchBtns,#touchSide){left:calc(var(--edge) + var(--inset));right:auto;flex-direction:row-reverse}
      #touchBtns{bottom:calc(env(safe-area-inset-bottom,0px) + max(8px,var(--lift)));display:grid;
        grid-template-areas:"run sneak" "use blink";align-items:center;justify-items:center}
      #touchUI.left #touchBtns{grid-template-areas:"sneak run" "blink use"}
      #touchSide{top:var(--hud-top);flex-direction:row;gap:3px}
      #tInteract{grid-area:use} #tBlink{grid-area:blink} #tSprint{grid-area:run} #tCrouch{grid-area:sneak}
      #touchUI .tbtn{pointer-events:auto;position:relative;isolation:isolate;
        width:var(--action);height:var(--action);color:var(--paper);border:1px solid #e8f2f370;
        background:linear-gradient(150deg,#364147b8,#0c1114d4 70%);
        box-shadow:0 2px 6px #0005,inset 0 0 0 3px #0a10133b;gap:2px}
      #touchUI svg{width:43%;height:43%;pointer-events:none}
      #touchUI .tb-sub{font:600 clamp(10px,1.35vw,12px)/1 system-ui,sans-serif;
        color:inherit;letter-spacing:0;margin:0;pointer-events:none}
      #touchUI .side{width:var(--small);height:var(--small);border:0;border-top:2px solid #d9dcdb78;
        border-radius:2px;background:var(--plate);box-shadow:0 2px 4px #0003}
      #touchUI #tPause{margin-inline-start:5px;border-top-color:var(--signal)}
      #touchUI .primary{width:calc(var(--action) * 1.22);height:calc(var(--action) * 1.22);
        border:2px solid var(--signal);color:#ffd68e;background:radial-gradient(#412d11b0,#15140fdd);
        box-shadow:0 0 0 2px #0e100f8c,inset 0 0 0 3px #0e100f8c,inset 0 0 0 4px #ffc77766}
      #touchUI .tbtn.on,#touchUI .tbtn.down,body:has(#hint:not(.hidden)) #touchUI .primary{
        background:var(--signal);color:#15171a;border-color:#ffe0a6;box-shadow:0 0 0 2px #151516ab}
      #touchUI .tbtn.on::after{content:"";position:absolute;right:6%;top:5%;width:7px;height:7px;
        border-radius:100%;background:#121619;box-shadow:0 0 0 2px var(--signal)}
      #touchUI .tbtn:focus-visible{outline:3px solid white;outline-offset:2px}
      #touchUI #stickBase{
        width:clamp(100px,30vmin,136px);height:clamp(100px,30vmin,136px);
        margin:0;transform:translate(-50%,-50%);backdrop-filter:none;
        border:1px solid #e5ecedf2;box-shadow:0 1px 5px #0005,inset 0 0 0 5px #11181a70;
        background:radial-gradient(circle,#0b101520 35%,#0b10157a 70%);
        left:clamp(72px,14vw,148px);top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + max(14px,var(--lift)));
        transform:translateX(-50%);opacity:calc(var(--alpha) * .72)}
      #touchUI.left #stickBase{left:calc(100% - clamp(72px,14vw,148px))}
      #touchUI #stickBase.tracking{transform:translate(-50%,-50%);bottom:auto;opacity:var(--alpha);border-color:var(--signal)}
      #stickBase::before,#stickBase::after{content:"";position:absolute;inset:8%;border-radius:50%;
        border:1px dashed #f5f4ec99}
      #stickBase::after{inset:4%;border:0;background:repeating-conic-gradient(from -2deg,#fff 0deg 4deg,transparent 4deg 90deg);
        mask-image:radial-gradient(circle,transparent 58%,black 59%);-webkit-mask-image:radial-gradient(circle,transparent 58%,black 59%)}
      #touchUI #stickKnob{width:43%;height:43%;background:radial-gradient(circle,#454e53c4,#111518d9);
        border:2px solid #fcfff9;box-shadow:0 2px 8px #0007,inset 0 0 0 3px #11191b}
      #stickKnob::before{content:"";position:absolute;inset:41%;border-radius:50%;background:var(--paper)}
      #touchUI .tracking #stickKnob{background:var(--signal);border-color:#ffecc9}
      #touchUI .tracking #stickKnob::before{background:#16181b}
      body.touch #touchHint{bottom:calc(10px + env(safe-area-inset-bottom,0px));color:var(--paper);font-size:11px}
      body.touch #crosshair{height:4px;width:4px;margin:-2px;background:#fff;box-shadow:0 0 2px 1px #000b}
      body.touch #crosshair::before{content:"";position:absolute;inset:-8px;border:1px solid #ffffffb0;border-radius:50%;
        clip-path:polygon(0 0,36% 0,36% 100%,0 100%,0 0,64% 0,100% 0,100% 100%,64% 100%,64% 0);
        box-shadow:inset 0 0 1px 1px #0005}
      body.touch #hud :is(.meter,#zoneTag,#hpBox){left:var(--hud-edge);right:auto;bottom:auto}
      body.touch.touch-left #hud :is(.meter,#zoneTag,#hpBox){left:auto;right:var(--hud-edge)}
      body.touch #hud .meter{width:var(--hud-width);height:23px;padding:0 11px 0 31px;
        display:flex;align-items:center;border:0;background:var(--plate)}
      body.touch #blinkMeter{top:calc(var(--hud-top) + 24px);color:var(--paper)}
      body.touch #stamMeter{top:calc(var(--hud-top) + 47px);color:var(--signal)}
      body.touch #hud .meter svg{position:absolute;left:6px;width:18px;height:18px}
      body.touch #hud .meter .lbl{position:absolute;height:1px;width:1px;overflow:hidden;clip-path:inset(50%)}
      body.touch #hud .meter .bar{border:0;background:#edf3f52e;height:7px;flex:1;margin:0;
        --segments:repeating-linear-gradient(90deg,black 0 calc(10% - 2px),transparent calc(10% - 2px) 10%);
        mask-image:var(--segments);-webkit-mask-image:var(--segments)}
      body.touch #hud .meter .fill{background:currentColor}
      body.touch #hud #zoneTag{top:var(--hud-top);background:#13181de0;border-left:3px solid var(--signal);
        width:var(--hud-width);padding:0 7px;font:600 11px/24px system-ui,sans-serif;letter-spacing:.2px;
        white-space:nowrap;text-overflow:ellipsis;overflow:hidden;color:var(--paper)}
      body.touch #hud #hpBox{top:calc(var(--hud-top) + 71px);font:bold 12px/20px monospace;padding:1px 7px;
        background:var(--plate);color:var(--paper);letter-spacing:0}
      body.touch #hud #hpBox::before{content:"+";color:#ff8a75;font:bold 17px/14px monospace;vertical-align:-1px;margin-right:6px}
      body.touch #hud #hpBox:empty,body.touch #zoneTag:empty{display:none}
      body.touch #minimap{top:calc(78px + env(safe-area-inset-top,0px))}
      body.touch.touch-left #minimap{right:auto;left:calc(12px + env(safe-area-inset-left,0px))}
      body.touch #hint{bottom:auto;top:55%;max-width:58vw;width:max-content;text-align:center;
        background:#101417e6;border-bottom:2px solid var(--signal);padding:6px 10px}
      body.touch #subtitle{bottom:auto;top:68%;padding:0 24%;line-height:1.4}
      body.touch #msgs{top:28%;padding:0 18%}
      body.touch.contrast #hud :is(.meter,#zoneTag,#hpBox),body.touch.contrast #touchUI .tbtn:not(.on):not(.down){background:#060908;color:#fff}
      @media(max-width:560px){
        body.touch{--hud-top:calc(82px + env(safe-area-inset-top,0px));--hud-width:clamp(140px,42vw,180px)}
        #touchSide{top:calc(8px + env(safe-area-inset-top,0px))}
        body.touch #touchHint{bottom:30%}
        body.touch #subtitle{padding:0 8%;top:62%}
        body.touch #msgs{top:32%;padding:0 5%}
        body.touch #hint{max-width:90vw}
      }
      @media(max-height:400px){
        body.touch #minimap{width:86px;height:86px}
        body.touch #msgs{top:23%;padding:0 26%}
        body.touch #hint{max-width:46vw}
      }
    `;
    for (const host of document.querySelectorAll('#optionsPage,#pause .panel')) {
      const panel = el('details', 'touch-settings');
      if (host.id === 'optionsPage') host.querySelector('h2').after(panel);
      else host.append(panel);
      panels.push(panel);
      translate(el('summary','',panel),'触屏设置','Touch controls');
      for (const [key, title,, min, max] of options) {
        const label = el('label', '', panel);
        translate(el('span','',label), ...title.split(' · '));
        const input = el('input', '', label);
        input.dataset.touch = key;
        if (max) {
          input.type = 'range';
          input.min = min;
          input.max = max;
          el('output', '', label);
        } else input.type = 'checkbox';
        input.oninput = () => {
          prefs[key] = max ? input.valueAsNumber : Number(input.checked);
          FX.prefs('touch.' + key, prefs[key]);
          applySettings();
        };
      }
      addGyro(panel);
      const reset = el('button', 'btn', panel);
      translate(reset,'恢复默认','Reset');
      reset.onclick = () => {
        setGyro(false);
        for (const [key,, fallback] of options) {
          prefs[key] = fallback;
          FX.prefs('touch.' + key, fallback);
        }
        applySettings();
      };
    }
    applySettings();
  }
  if (FX.isTouch) addSettings();

  function build() {
    if (document.getElementById('touchUI')) return;
    const root = el('div', '', document.body);
    root.id = 'touchUI';

    // 摇杆
    const stick = el('div', '', root);
    stick.id = 'stickBase';
    const knob = el('div', '', stick);
    knob.id = 'stickKnob';

    // 动作键
    const btns = el('div', '', root);
    btns.id = 'touchBtns';

    // One stroke family for the instruments and their matching controls.
    const paths = {
      tInteract: 'M6 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7c-3 0-4-1-6-4l-3-5a1.5 1.5 0 0 1 2-2z',
      tBlink:'M2 12Q12-3 22 12Q12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 11v2',
      tSprint:'M18 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 10l4-4 5 2 3 4h4M14 8l-4 6 5 2v6M10 14l-3 5H2',
      tCrouch:'M18 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 13h-4l-3-5-6 6 7 1 3 6h4M6 14l4 4-6 2H2',
      tInv:'M9 5V3h6v2M4 20V10q0-5 5-5h6q5 0 5 5v10q0 1-1 1H5q-1 0-1-1ZM7 21v-8h10v8M10 9h4M9 16h2',
      tMap:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16',
      tNvg:'M3 10l2-5h14l2 5M10 13h4M10 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0M22 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0M6 13v2M18 13v2',
      tLight:'M3 18l8-8 1-4 6 6-4 1-8 8zM11 10l3 3M16 5l2-3M19 7l3-2M14 3V1',
      tPause:'M6 4h4v16H6zM14 4h4v16h-4z'
    };
    const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="' + paths[id] + '"/></svg>';
    const side = el('div', '', root);
    side.id = 'touchSide';
    function button(id, label, cls = '') {
      const b = el('button', 'tbtn ' + cls, cls === 'side' ? side : btns);
      b.id = id;
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.innerHTML = icon(id);
      el('span','tb-sub',b).textContent = label;
    }
    button('tInteract', t('互动','Use'), 'primary');
    button('tBlink', t('眨眼','Blink'));
    button('tSprint',t('冲刺','Run'));
    button('tCrouch',t('静步','Sneak'));
    button('tInv', t('背包','Bag'), 'side');
    button('tMap', t('地图','Map'), 'side');
    button('tNvg', t('夜视','NVG'), 'side');
    button('tLight', t('手电','Light'), 'side');
    button('tPause', t('暂停','Pause'), 'side');
    document.getElementById('blinkMeter').insertAdjacentHTML('afterbegin', icon('tBlink'));
    document.getElementById('stamMeter').insertAdjacentHTML('afterbegin', icon('tSprint'));
    const hint = el('div', '', root);
    hint.id = 'touchHint';
    setTimeout(() => { hint.style.opacity = '0'; }, 6000);

    els = { root, stick, knob, btns, side, hint };
  }

  function buzz(ms) {
    if (!prefs.vibrate) return;
    try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) { }
  }

  MB.init = function (game) {
    G = game;
    if (!FX.isTouch || enabled) return;
    build();
    applySettings();
    enabled = true;
    document.body.classList.add('touch');
    els.root.classList.remove('hidden');
    bind();
  };

  function playable() {
    return enabled && G.state === 'play' && !G.dead && !G.consoleOpen && !G.uiOpen && !document.hidden;
  }

  function bind() {
    const canvas = document.getElementById('c');
    let joyId = null, joyOX = 0, joyOY = 0;
    let lookId = null, lookX = 0, lookY = 0;

    const resetJoy = () => {
      joyId = null;
      els.stick.classList.remove('tracking');
      els.stick.style.removeProperty('left');
      els.stick.style.removeProperty('top');
      els.knob.style.transform = 'translate(-50%,-50%)';
      if (G) { G.touchAxis.x = 0; G.touchAxis.y = 0; }
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!playable() || e.button !== 0) return;
      const w = innerWidth, h = innerHeight;
      const movement = (prefs.left ? w - e.clientX : e.clientX) < w * 0.46 && e.clientY > h * 0.32;
      if (movement) {
        if (joyId !== null) return;
        joyId = e.pointerId;
        joyOX = e.clientX; joyOY = e.clientY;
        els.stick.style.left = joyOX + 'px';
        els.stick.style.top = joyOY + 'px';
        els.stick.classList.add('tracking');
        canvas.setPointerCapture(e.pointerId);
      } else if (lookId === null) {
        lookId = e.pointerId;
        lookX = e.clientX; lookY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!playable()) return;
      if (e.pointerId === joyId) {
        let dx = e.clientX - joyOX, dy = e.clientY - joyOY;
        const max = 58;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        els.knob.style.transform = 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px))';
        G.touchAxis.x = dx / max;
        G.touchAxis.y = dy / max;
      } else if (e.pointerId === lookId) {
        const dx = e.clientX - lookX, dy = e.clientY - lookY;
        lookX = e.clientX; lookY = e.clientY;
        const sensitivity = SENS * prefs.sense / 100;
        G.player.yaw -= dx * sensitivity;
        G.player.pitch = S.clamp(G.player.pitch - dy * sensitivity, -1.45, 1.45);
      }
    });

    const up = (e) => {
      if (e.pointerId === joyId) resetJoy();
      if (e.pointerId === lookId) lookId = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture',up);
    const pressed = new Map();
    function reset() {
      lastMotion = null;
      resetJoy();
      lookId = null;
      MB.setSprint(false);
      G.touchCrouch = false;
      setToggle('tCrouch', false);
      for (const button of pressed.keys()) button.classList.remove('down');
      pressed.clear();
    }
    MB.reset = reset;
    for (const event of ['resize','blur','pagehide','orientationchange']) window.addEventListener(event, reset);
    document.addEventListener('visibilitychange', reset);
    // An overlay can open from gameplay without a touch event (death, terminal, keyboard).
    const observer = new MutationObserver(() => { if (!playable()) reset(); });
    for (const node of document.querySelectorAll('.overlay,#console')) {
      observer.observe(node, { attributes: true, attributeFilter: ['class'] });
    }

    const tap = (id, fn) => {
      const b = document.getElementById(id);
      b.addEventListener('pointerdown', (e) => {
        if (!playable() || e.button !== 0 || pressed.has(b)) return;
        e.preventDefault();
        e.stopPropagation();
        b.setPointerCapture(e.pointerId);
        pressed.set(b, e.pointerId);
        b.classList.add('down');
        buzz();
        fn();
        if (!playable()) reset();
      });
      const end = (e) => {
        if (pressed.get(b) !== e.pointerId) return;
        pressed.delete(b);
        b.classList.remove('down');
      };
      for (const event of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(event, end);
      // Keyboard and assistive technologies can activate a button without a pointer event.
      b.addEventListener('click', e => { if (!e.detail && playable()) fn(); });
    };

    tap('tInteract', () => G.doInteract());
    tap('tBlink', () => { if (!G.blinking) G.doBlink(0.32); });
    tap('tSprint', () => {
      MB.setSprint(!G.touchSprint);
      if (G.touchSprint) {
        G.touchCrouch = false;
        setToggle('tCrouch', false);
      }
    });
    tap('tCrouch', () => {
      G.touchCrouch = !G.touchCrouch;
      if (G.touchCrouch) MB.setSprint(false);
      setToggle('tCrouch', G.touchCrouch);
    });
    tap('tInv', () => G.toggleInventory());
    tap('tMap', () => G.toggleSnav());
    tap('tNvg', () => G.toggleNvg());
    tap('tLight', () => {
      G.flashAssist = !G.flashAssist;
      setToggle('tLight', G.flashAssist);
    });
    tap('tPause', () => G.pauseGame());
    setToggle('tLight', G.flashAssist);
    reset();
  }

  function setToggle(id, on) {
    const button = document.getElementById(id);
    if (!button) return;
    button.classList.toggle('on', !!on);
    button.setAttribute('aria-pressed', String(!!on));
  }

  MB.setVisible = function (v) {
    if (!els.root) return;
    if (!v) MB.reset();
    els.root.style.display = v ? '' : 'none';
  };

  MB.setSprint = function (v) {
    if (G) G.touchSprint = !!v;
    setToggle('tSprint', v);
  };
})(window.SCP);
