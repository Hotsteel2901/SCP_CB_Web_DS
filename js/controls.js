(function(S) {
  S.controls=function(g) {
    const $=id=>document.getElementById(id), pref=S.fx.prefs;
    const local = pair => S.i18n.t(...pair.split(' / '));
    const names={
      KeyW:'前进 / Forward',KeyS:'后退 / Back',KeyA:'左 / Left',KeyD:'右 / Right',
      ShiftLeft:'跑步 / Sprint',KeyC:'静步 / Sneak',KeyL:'手电 / Light',
      Space:'眨眼 / Blink',KeyE:'互动 / Use',Tab:'背包 / Inventory',
      KeyF:'快捷使用 / Quick use',KeyM:'导航 / Map',KeyV:'夜视 / Night vision'
    };
    const actions=Object.keys(names);
    const allowed=code=>/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|ShiftLeft|Space|Tab)$/.test(code);
    const buttons={};
    let bindings={}, waiting=null;
    try {
      const saved=JSON.parse(pref('keys'));
      // Keep existing custom keys when adding actions. If an old binding
      // uses a new default, put that shortcut on the key it displaced.
      if(saved){
        const used=new Set();
        for(const k of actions){
          if(allowed(saved[k])&&!used.has(saved[k])){
            bindings[k]=saved[k];used.add(saved[k]);
          }
        }
        for(const k of actions.filter(k=>!bindings[k])){
          const free=!used.has(k)?k:actions.find(code=>!used.has(code));
          bindings[k]=free;used.add(free);
        }
      }
    } catch (_) { /* Fall back to built-in controls for malformed preferences. */ }
    function refresh(message='') {
      g.interactKey=(bindings.KeyE||'KeyE').replace(/^Key/,'');
      for(const node of document.querySelectorAll('[data-command]')){
        node.textContent=(bindings[node.dataset.command]||node.dataset.command)
          .replace(/^Key|^Digit/,'').replace('ShiftLeft','Shift').replace('Arrow','');
      }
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
    option('invertMouse',v=>g.invertMouse=v);
    option('mouseActions',v=>g.mouseActions=v,true);
    const toggled=k=>(k==='ShiftLeft'&&g.toggleRun)||(k==='KeyC'&&g.toggleWalk);
    // Selecting items never consumes them. Require explicit confirmation while the
    // strip is visible, and discard stale references after a drop, use or reload.
    const strip=$('quickStrip'), rack=$('quickRack'), selected=$('quickItem');
    const slots=Array.from({length:10},(_,i)=>{
      const node=document.createElement('span'),img=document.createElement('img');
      node.textContent=String((i+1)%10);
      img.alt='';
      node.appendChild(img);rack.appendChild(node);
      return node;
    });
    let current=-1, item=null, timer=0, pendingWheel=0;
    function hideStrip(){
      clearTimeout(timer);
      strip.hidden=true;
      item=null;
      pendingWheel=0;
    }
    function choose(index){
      const id=g.inv.slots[index];
      if(!id){hideStrip();g.msg(local('空物品栏 / Empty slot'));return;}
      current=index;
      item=id;
      slots.forEach((node,i)=>{
        const name=g.inv.slots[i],img=node.firstElementChild;
        node.classList.toggle('selected',i===index);
        img.hidden=!name;
        if(name&&img.dataset.item!==name){
          img.src=g.ICONS[name]||g.ICONS.doc;
          img.dataset.item=name;
        }
      });
      selected.textContent=S.ITEMS[id].name;
      strip.hidden=false;
      clearTimeout(timer);
      timer=setTimeout(hideStrip,5000);
    }
    function cycle(step){
      for(let i=1;i<=slots.length;i++){
        const start=current<0?(step>0?-1:0):current;
        const next=(start+step*i+slots.length)%slots.length;
        if(g.inv.slots[next]){choose(next);return;}
      }
      hideStrip();
      g.msg(local('背包为空 / Inventory empty'));
    }
    const active=()=>g.state==='play'&&!g.uiOpen&&!g.transition&&!g.dead&&!g.consoleOpen;
    const mouseActive=()=>active()&&g.pointerLocked;
    $('c').addEventListener('wheel',e=>{
      if(!mouseActive()||e.ctrlKey||!e.deltaY)return;
      e.preventDefault();
      if(e.deltaMode||Math.abs(e.deltaY)>=40)pendingWheel=Math.sign(e.deltaY)*40;
      else pendingWheel+=e.deltaY;
      if(Math.abs(pendingWheel)>=40){cycle(Math.sign(pendingWheel));pendingWheel=0;}
    },{passive:false});
    $('c').addEventListener('mousedown',e=>{
      if(!mouseActive()||!g.mouseActions||!e.button)return;
      if(e.button===2)g.doBlink();
      else if(e.button===1)g.flashAssist=!g.flashAssist;
      else return;
      e.preventDefault();
    });
    window.addEventListener('blur',hideStrip);
    document.addEventListener('pointerlockchange',hideStrip);
    g.updateInput=function(dt){
      if(!strip.hidden&&(!active()||g.inv.slots[current]!==item))hideStrip();
      if(!active())return;
      const keys=g.keys;
      const turn=(+!!keys.ArrowLeft)-(+!!keys.ArrowRight);
      const tilt=(+!!keys.ArrowUp)-(+!!keys.ArrowDown);
      if(turn)g.player.yaw+=turn*dt*2.25;
      if(tilt)g.player.pitch=S.clamp(g.player.pitch+tilt*dt*1.5,-1.45,1.45);
    };
    function shortcut(key,use){
      if(!active()||!key)return false;
      if(/^Digit[0-9]$/.test(key))choose((Number(key[5])+9)%10);
      else if(key==='KeyF'){
        if(strip.hidden||g.inv.slots[current]!==item)cycle(1);
        else {hideStrip();use(current);}
      }else if(key==='KeyV')g.toggleNvg();
      else if(key==='KeyM')g.toggleSnav();
      else return false;
      return true;
    }
    return {
      shortcut,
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
