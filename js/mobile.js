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
    for (const host of document.querySelectorAll('#menu .panel > .options, #pause .row:last-child')) {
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
      #touchUI{--edge:env(safe-area-inset-right,0px);--gap:clamp(5px,1vw,10px);
        --action:clamp(44px,var(--size),min(15vw,21vh));--small:clamp(44px,var(--side),min(15vw,18vh))}
      #touchUI.left{--edge:env(safe-area-inset-left,0px)}
      #touchBtns,#touchSide{opacity:var(--alpha);gap:var(--gap);right:calc(var(--edge) + var(--inset));pointer-events:none}
      #touchUI.left :is(#touchBtns,#touchSide){left:calc(var(--edge) + var(--inset));right:auto;flex-direction:row-reverse}
      #touchBtns{bottom:calc(env(safe-area-inset-bottom,0px) + var(--lift))}
      #touchSide{top:calc(8px + env(safe-area-inset-top,0px));flex-direction:row}
      #touchUI .tbtn{width:var(--action);height:var(--action);pointer-events:auto}
      #touchUI .side{width:var(--small);height:var(--small);color:#d8dde2}
      #touchUI .primary{width:calc(var(--action) * 1.18);height:calc(var(--action) * 1.18)}
      #touchUI .tb-sub{color:#c2cbd1}
      body.touch #minimap{top:calc(78px + env(safe-area-inset-top,0px))}
      body.touch.touch-left :is(#blinkMeter,#stamMeter,#zoneTag,#hpBox){left:auto;right:calc(12px + env(safe-area-inset-right,0px))}
      body.touch.touch-left #minimap{right:auto;left:calc(12px + env(safe-area-inset-left,0px))}
      @media(max-width:560px){
        #touchBtns{display:grid;grid-template-columns:repeat(2,auto);align-items:center;justify-items:center}
        #touchUI.left #touchBtns{direction:rtl}
        body.touch #zoneTag{top:calc(75px + env(safe-area-inset-top,0px))}
        body.touch #hpBox{top:calc(105px + env(safe-area-inset-top,0px))}
        #touchHint{bottom:32%}
      }
      @media(max-height:400px){body.touch #minimap{width:86px;height:86px}}
    `;
    for (const host of document.querySelectorAll('#menu .panel,#pause .panel')) {
      const panel = el('details', 'touch-settings');
      host.insertBefore(panel, host.querySelector('.help'));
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

    const mk = (id, label, sub, cls) => {
      const b = el('button', 'tbtn ' + (cls || ''), btns);
      b.id = id;
      b.innerHTML = '<span class="tb-main">' + label + '</span>' + (sub ? '<span class="tb-sub">' + sub + '</span>' : '');
      b.type = 'button';
      return b;
    };
    mk('tInteract', 'E', t('互动','Use'), 'primary');
    mk('tBlink', '◉', t('眨眼','Blink'));
    mk('tSprint','»',t('冲刺','Run'));
    mk('tCrouch','↓',t('静步','Sneak'));
    const side = el('div', '', root);
    side.id = 'touchSide';
    const mkSide = (id, label) => {
      const b = el('button', 'tbtn side', side);
      b.id = id;
      b.type = 'button';
      b.textContent = label;
      return b;
    };
    mkSide('tInv', t('背包','Bag'));
    mkSide('tMap', t('地图','Map'));
    mkSide('tNvg', t('夜视','NVG'));
    mkSide('tLight', t('手电','Light'));
    mkSide('tPause', t('暂停','Pause'));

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
      els.stick.style.opacity = '0';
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
        els.stick.style.opacity = '1';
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
