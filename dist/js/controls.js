(function(S) {
  S.controls=function(g) {
    const $=id=>document.getElementById(id), pref=S.fx.prefs;
    const local = pair => S.i18n.t(...pair.split(' / '));
    const names={
      KeyW:'前进 / Forward',KeyS:'后退 / Back',KeyA:'左 / Left',KeyD:'右 / Right',
      ShiftLeft:'跑步 / Sprint',KeyC:'静步 / Sneak',KeyL:'手电 / Light',
      Space:'眨眼 / Blink',KeyE:'互动 / Use',Tab:'背包 / Inventory'
    };
    const actions=Object.keys(names);
    const allowed=code=>/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|ShiftLeft|Space|Tab)$/.test(code);
    const buttons={};
    let bindings={}, waiting=null;
    try {
      const saved=JSON.parse(pref('keys'));
      if(saved && actions.every(k=>allowed(saved[k])) && new Set(actions.map(k=>saved[k])).size===actions.length)
        for(const k of actions) bindings[k]=saved[k];
    } catch (_) { /* Fall back to built-in controls for malformed preferences. */ }
    function refresh(message='') {
      g.interactKey=(bindings.KeyE||'KeyE').replace(/^Key/,'');
      for(const key of actions) buttons[key].textContent=local(names[key])+' · '+(waiting===key?'…':bindings[key]||key);
      $('keyNotice').textContent=message ? local(message) : '';
    }
    function reset(){
      for(const k of actions) bindings[k]=k;
      waiting=null;
      pref('keys',JSON.stringify(bindings));
      refresh();
    }
    for(const key of actions){
      const button=buttons[key]=document.createElement('button');
      button.className='btn';
      button.onclick=()=>{
        waiting=key;
        refresh('按新键，Esc 取消。重复键自动交换。 / Press a key, Esc to cancel. Conflicts swap.');
      };
      button.onblur=()=>{if(waiting===key){waiting=null;refresh();}};
      $('keyList').appendChild(button);
    }
    S.i18n.onChange(() => refresh());
    $('resetKeys').onclick=reset;
    if(!bindings.KeyW) reset(); else refresh();
    window.addEventListener('keydown',e=>{
      if(!waiting || g.state!=='menu') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if(e.repeat) return;
      if(e.code==='Escape'){waiting=null;refresh();return;}
      if(!allowed(e.code)||e.metaKey||e.ctrlKey||e.altKey){
        refresh('支持字母、数字、方向键、左 Shift、空格、Tab / Letters, digits, arrows, left Shift, Space, Tab');
        return;
      }
      const conflict=actions.find(k=>bindings[k]===e.code);
      if(conflict) bindings[conflict]=bindings[waiting];
      bindings[waiting]=e.code;
      waiting=null;
      pref('keys',JSON.stringify(bindings));
      refresh();
    },true);
    function option(id,apply,fallback=false){
      const input=$(id);
      input.checked=pref(id)===null?fallback:pref(id)==='1';
      input.onchange=()=>{pref(id,input.checked?'1':'0');apply(input.checked);};
      apply(input.checked);
    }
    option('contrast',v=>document.body.classList.toggle('contrast',v));
    option('captions',v=>$('subtitle').hidden=!v,true);
    option('largeType',v=>document.body.classList.toggle('large-type',v));
    option('toggleRun',v=>g.toggleRun=v);
    option('toggleWalk',v=>g.toggleWalk=v);
    option('steadyView',v=>g.steadyView=v,matchMedia('(prefers-reduced-motion: reduce)').matches);
    option('metrics',v=>{g.showFps=v;$('fpsHud').style.display=v?'block':'none';});
    const toggled=k=>(k==='ShiftLeft'&&g.toggleRun)||(k==='KeyC'&&g.toggleWalk);
    return {
      resolve(code) {
        if(code==='ShiftRight' && g.toggleRun) return 'ShiftLeft';
        return actions.find(k=>bindings[k]===code) || (actions.includes(code)?null:code);
      },
      down(key) {
        if(!key)return;
        g.keys[key]=!toggled(key)||!g.keys[key];
        if(key==='ShiftLeft'&&g.keys[key]&&g.toggleWalk) g.keys.KeyC=false;
        if(key==='KeyC'&&g.keys[key]&&g.toggleRun) g.keys.ShiftLeft=false;
      },
      up(key) { if(key&&!toggled(key))g.keys[key]=false; }
    };
  };
})(window.SCP);

// Standard Gamepad mapping. Keep axes separate from touch and keyboard state.
(function(S){
  S.gamepad=function(g){
    const pad={x:0,z:0,run:false,sneak:false};
    let previous=0;
    function axis(value) {
      const magnitude=Math.abs(value);
      return magnitude>.18?Math.sign(value)*(Math.min(1,magnitude)-.18)/.82:0;
    }
    pad.poll=function(device,dt,active){
      pad.x=pad.z=0;
      pad.run=pad.sneak=false;
      if(!device||device.mapping!=='standard'){previous=0;return;}
      let buttons=0;
      for(let i=0;i<=9;i++)if(device.buttons[i]?.pressed)buttons|=1<<i;
      const pressed=buttons&~previous;
      previous=buttons;
      if(!active)return;
      if(pressed&512){g.pauseGame();return;}
      if(pressed&8){g.toggleInventory();return;}
      if(pressed&1){g.doInteract();return;}
      if(pressed&4)g.flashAssist=!g.flashAssist;
      if(pressed&32)g.doBlink();
      pad.run=!!(buttons&16);
      pad.sneak=!!(buttons&2);
      pad.x=axis(device.axes[0]);
      pad.z=axis(device.axes[1]);
      g.player.yaw-=axis(device.axes[2])*dt*2.6;
      g.player.pitch=S.clamp(g.player.pitch-axis(device.axes[3])*dt*2,-1.45,1.45);
    };
    return pad;
  };
})(window.SCP);
