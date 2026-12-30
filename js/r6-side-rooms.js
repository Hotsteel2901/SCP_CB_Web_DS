/* Regalis 1.3.11 reference: MapSystem.bb room2scps / room2poffices / room2poffices2.
   The compact Web rooms keep their corridor open; locks exist only on side chambers. */
(function(S){
  'use strict';
  const plan=[['LCZ','room2scps'],['EZ','room2poffices'],['EZ','room2poffices2']];
  const flags=['sideMaynard','sideHarp','sideConference','sideDrL','sideDrLEcho','sideArchiveHint','side714','side1025','side860','side427'];
  S.R6_SIDE_FIELDS=Object.freeze(flags);
  const horizontal=c=>c.open.e&&c.open.w;
  const straight=c=>(horizontal(c)||c.open.n&&c.open.s)&&Object.values(c.open).filter(Boolean).length===2;
  S.assignR6Side=function(L){
    if(L.version!==6||[...L.cells.values()].some(c=>c.sideType))return;
    const rng=S.makeRng(L.seed+':r6:start-side-rooms');
    for(const [zone,id] of plan){
      const cells=[...L.cells.values()].filter(c=>!c.bypass&&!c.special&&!c.sideType&&!c.hallType&&c.zone===zone&&straight(c));
      if(cells.length)rng.pick(cells).sideType=id;
    }
  };

  const el=id=>document.getElementById(id);
  function show(g,title,hint){
    g.termMode='side';el('termTitle').textContent=title;el('termHint').textContent=hint;
    el('termLog').replaceChildren();el('termChoices').replaceChildren();el('termInput').hidden=true;
    if(el('term').classList.contains('hidden'))g.uiOpen++;
    el('term').classList.remove('hidden');g.keys={};document.exitPointerLock?.();
    el('term').onkeydown=null;
  }
  function button(title,fn){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=title;b.onclick=fn;el('termChoices').append(b);return b;}
  function note(g,title,body){show(g,title,'设施归档 · 环境文件');el('termLog').textContent=body;button('关闭',()=>g.termClose());}
  function accessCode(seed){const r=S.makeRng(seed+':maynard-access');return Array.from({length:4},()=>r.int(1,9)).join('');}
  S.r6MaynardCode=accessCode;
  function keypad(g,label,code,unlock){
    show(g,label,'输入四位办公室代码。支持数字键、回车、退格及触屏按键。');
    const status=document.createElement('div');el('termLog').append(status);
    let v='',failed=false;const draw=()=>status.textContent=(failed?'代码不匹配。  ':'')+v.padEnd(4,'·');
    const digit=d=>{if(v.length<4){failed=false;v+=d;draw();}};
    const back=()=>{v=v.slice(0,-1);failed=false;draw();};
    const close=()=>{el('term').onkeydown=null;g.termClose();};
    const enter=()=>{if(v===code){close();unlock();}else{v='';failed=true;S.audio.beepDeny();draw();}};
    const first=button('1',()=>digit('1'));
    for(const d of '234567890')button(d,()=>digit(d));
    button('删除',back);button('确认',enter);button('关闭',close);
    el('term').onkeydown=e=>{if(g.termMode!=='side'||el('term').classList.contains('hidden'))return;
      if(!/^\d$/.test(e.key)&&!['Enter','Escape','Backspace'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      if(e.key==='Enter')enter();else if(e.key==='Escape')close();else if(e.key==='Backspace')back();else digit(e.key);
    };
    draw();first.focus();
  }

  function grid(ctx,c){
    const m=ctx.mats,midX=S.worldX(c.c),midZ=S.worldZ(c.r),turn=horizontal(c),ry=turn?Math.PI/2:0;
    const xy=(x,z)=>turn?{x:midX+z,z:midZ-x}:{x:midX+x,z:midZ+z};
    function box(mat,w,h,d,x,y,z,solid=true,ang=0){const p=xy(x,z);ctx.addBox(mat,w,h,d,p.x,y,p.z,ang+ry,solid,c);}
    function sign(a,b,x,y,z,ang=0){const p=xy(x,z);ctx.addSign(S.makeSignTex(a,b,{border:'#8ebca5'}),p.x,y,p.z,ang+ry,1.60,.38);}
    function item(id,x,y,z){const p=xy(x,z);ctx.addPickup(id,p.x,y,p.z);return {...p,id};}
    function use(x,z,fn,hint,r=1.55,disabled){
      ctx.W.interact.push({...xy(x,z),y:1.3,r,hint,action:fn,disabled});
    }
    function light(color,int,x,z){const p=xy(x,z);ctx.addLight(color,int,6,p.x,3.55,p.z);}
    return {c,m,xy,box,sign,item,use,light,ry};
  }
  function doors(ctx){return ctx.W.r6SideDoors||(ctx.W.r6SideDoors=[]);}
  function seal(ctx,k,x,z,rec){
    const g=ctx.game,p=k.xy(x,z),w=1.4,half=.10;
    const side=Math.sign(x),m=k.m,interactive=!!rec.flag&&!rec.remote;
    const accent=rec.level?m.hazard:rec.code?m.white:m.orange;
    // Permanent raised jambs and headstock sit outside the 1.4 m aperture.
    // The projecting double-sided ID can be read down the length of the aisle.
    const fixed=(mat,depth,height,width,inset,y,offset=0)=>
      k.box(mat,depth,height,width,x-side*inset,y,z+offset,false);
    for(const dir of [-1,1]){
      fixed(m.trim,.17,2.78,.19,.15,1.39,dir*.795);
      fixed(m.white,.055,2.40,.042,.25,1.41,dir*.74);
      fixed(accent,.063,.51,.11,.25,.36,dir*.81);
      fixed(m.lightPanel,.061,.45,.04,.258,2.24,dir*.82);
    }
    fixed(m.trim,.22,.56,1.89,.17,2.92);
    fixed(m.trim,.25,.09,1.40,.11,.05);
    fixed(accent,.085,.018,1.32,.26,.018);
    const mode=rec.level?'LEVEL '+rec.level:rec.code?'PIN':rec.remote?'REMOTE':'SEALED';
    const angle=-side*Math.PI/2;
    k.sign(rec.title,mode,x-side*.294,2.96,z,angle);
    const id=S.makeSignTex(rec.title,'',{bg:'#191f24',border:'#eca74c'});
    if(rec.level){
      fixed(m.trim,.82,.34,.073,.515,2.60);
      for(const dir of [-1,1]){
        const face=k.xy(x-side*.515,z+dir*.039);
        ctx.addSign(id,face.x,2.60,face.z,k.ry+(dir<0?Math.PI:0),.79,.32);
      }
    }
    // Batch the retracting metalwork by finish. Keep only the indicator
    // lenses separate so restored locks can drive their own colour.
    const mesh=new THREE.Group(),parts=new Map(),unit=new THREE.BoxGeometry(1,1,1);
    mesh.position.set(p.x,0,p.z);mesh.rotation.y=k.ry;ctx.scene.add(mesh);
    const piece=(mat,depth,height,width,inset,y,offset=0)=>{
      if(!parts.has(mat))parts.set(mat,[]);
      const matrix=new THREE.Matrix4().makeScale(depth,height,width);
      matrix.setPosition(-side*inset,y,offset);
      parts.get(mat).push({geo:unit,matrix});
    };
    piece(m.trim,.18,2.62,w,0,1.31);
    for(const dir of [-1,1]){
      piece(m.navy,.045,2.44,.64,.099,1.32,dir*.342);
      piece(m.metal,.035,1.03,.50,.118,1.98,dir*.34);
      piece(m.metal,.035,.63,.50,.118,.55,dir*.34);
      piece(m.trim,.041,1.18,.042,.138,1.91,dir*.082);
      piece(accent,.038,.109,.63,.129,1.04,dir*.342);
      for(let i=0;i<3;i++)piece(m.trim,.024,.041,.35,.145,.40+.119*i,dir*.34);
    }
    if(interactive){
      piece(m.trim,.10,.44,.32,.19,1.37);
      piece(m.white,.025,.072,.21,.24,1.29);
      if(rec.code){
        for(const col of [-1,0,1])for(const row of [-1,0,1])
          piece(m.white,.025,.035,.037,.25,1.36+.055*row,col*.06);
      }
    }
    for(const [mat,list] of parts)mesh.add(new THREE.Mesh(S.mergeGeos(list),mat));
    unit.dispose();
    // Retain the number at eye height when a narrow viewport crops the lintel.
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(.94,.255),new THREE.MeshBasicMaterial({map:id}));
    plate.position.set(-side*.17,1.90,0);plate.rotation.y=angle;mesh.add(plate);
    const lamp=new THREE.MeshBasicMaterial({color:interactive?0xffb54d:0xd36046});
    const status=new THREE.Mesh(new THREE.BoxGeometry(.034,.063,1.32),lamp);
    const light=k.xy(x-side*.286,z);
    status.position.set(light.x,2.695,light.z);status.rotation.y=k.ry;ctx.scene.add(status);
    if(interactive){
      const strip=new THREE.Mesh(new THREE.BoxGeometry(.025,.065,.225),lamp);
      strip.position.set(-side*.247,1.497,0);mesh.add(strip);
    }
    const b=S.aabb(p.x,p.z,k.ry?w/2:half,k.ry?half:w/2,0,2.64);
    const list=ctx.W.colliders.get(S.key(k.c.c,k.c.r))||[];
    if(!ctx.W.colliders.has(S.key(k.c.c,k.c.r)))ctx.W.colliders.set(S.key(k.c.c,k.c.r),list);
    list.push(b);
    const sync=()=>{const open=Boolean(rec.flag&&g[rec.flag]);mesh.visible=!open;
      lamp.color.setHex(open?0x61e4a1:interactive?0xffb54d:0xd36046);
      // Physics aggregates cached references. In-place bounds see open/closed immediately.
      const offset=open?32768:0,hw=k.ry?w/2:half;
      b.x0=p.x-hw+offset;b.x1=p.x+hw+offset;
    };
    const unlock=()=>{g[rec.flag]=true;sync();S.audio.beepOk();if(rec.ach)g.achv(rec.ach);};
    k.use(x*.88,z,()=>{
      if(g[rec.flag]||rec.remote)return;
      if(rec.code){keypad(g,rec.label,rec.code,unlock);return;}
      if(!rec.flag||g.inv.maxKeyLevel()<rec.level){d.denied=.66;lamp.color.setHex(0xff3326);S.audio.beepDeny();g.msg(rec.flag?'需要三级或更高级钥匙卡。':'此办公室由管理端封闭。');return;}
      unlock();
    },()=>g[rec.flag]?'舱门已开启':rec.remote?'远控门 · 无本地权限':'[E] '+rec.label+(rec.level?' · 三级权限':''),1.55,()=>!!g[rec.flag]);
    const d={sync,unlock,p,lamp,mesh,denied:0,...rec};doors(ctx).push(d);sync();return d;
  }
  function partition(k,side,centers){
    const x=side*1.25;let z=-3.88;
    for(const cz of centers){
      const left=cz-.70,len=left-z;if(len>.01)k.box(k.m.metal,.20,3.4,len,x,1.7,(z+left)/2);
      k.box(k.m.metal,.20,.78,1.4,x,3.03,cz);z=cz+.70;
      k.box(k.m.dark,.23,.10,1.45,x,.06,cz,false);
    }
    if(3.88-z>.01)k.box(k.m.metal,.20,3.4,3.88-z,x,1.7,(3.88+z)/2);
    if(centers.length===2)k.box(k.m.metal,2.60,3.2,.18,side*2.58,1.60,0);
  }
  function bay(ctx,k,side,z,opt){
    const m=k.m;
    k.box(m.dark,.72,.86,1.22,side*3.31,.43,z);
    k.box(m.white,.74,.09,1.25,side*3.30,.90,z,false);
    k.sign(opt.title,opt.sub,side*3.70,2.62,z,-side*Math.PI/2);
    k.light(opt.color||0xc4e3e1,.55,side*2.78,z);
    const d=seal(ctx,k,side*1.25,z,opt);
    d.loot=(opt.items||[]).map((id,i)=>k.item(id,side*3.20,1.06,z+(i-(opt.items.length-1)/2)*.51));
  }

  S.decorateR6Side=function(ctx,c,id){
    const k=grid(ctx,c),g=ctx.game;
    if(id==='room860'){
      // Independent wood-panelled recess. The through aisle stays clear.
      const board=S.fx.cv(256,512),pen=board.getContext('2d'),grain=S.makeRng('vestibule/oak');
      pen.fillStyle='#724228';pen.fillRect(0,0,256,512);
      for(let i=0;i<520;i++){
        const x=grain.range(-6,262);
        pen.lineWidth=grain.range(.35,2.3);
        pen.strokeStyle=i%3?'rgba(39,16,7,.20)':'rgba(221,153,91,.24)';
        pen.beginPath();
        for(let y=0;y<=512;y+=8){
          const bend=5*Math.sin(.014*y+.04*x)+1.6*Math.cos(.035*y+.07*x);
          pen.lineTo(x+bend+grain.range(-.45,.45),y);
        }
        pen.stroke();
      }
      const map=new THREE.CanvasTexture(board);
      map.colorSpace=THREE.SRGBColorSpace;
      const oak=S.fx.std({map,normalStrength:0,roughness:.89,metalness:0});
      const brass=S.fx.std({color:0xb39860,roughness:.36,metalness:.62});
      const {m,box}=k;
      // A two-faced door separates the two ends of the test enclosure.
      // The adjacent public passage remains an independent walking lane.
      box(m.navy,.17,3.38,4.12,1.18,1.69,0);
      box(m.metal,2.62,.2,4.12,2.47,3.28,0,false);
      box(m.trim,2.62,3.18,.18,2.47,1.59,0);
      const faces=[];
      for(const side of [-1,1]){
        const yaw=side>0?0:Math.PI;
        box(oak,1.55,2.59,.08,2.45,1.295,side*.115,false);
        for(const u of [-1,1]){
          box(m.metal,.14,2.74,.24,2.45+u*.85,1.37,side*.19,false);
          for(const y of [.63,1.91]){
            box(m.dark,.58,1.01,.055,2.45+u*.35,y,side*.17,false);
            box(oak,.50,.93,.065,2.45+u*.35,y,side*.20,false);
          }
          box(m.lightPanel,.075,1.64,.08,2.45+u*1.08,1.52,side*.19,false);
        }
        box(m.trim,1.8,.16,.24,2.45,2.68,side*.19,false);
        box(brass,.12,.33,.13,1.88,1.12,side*.26,false);
        box(brass,.31,.055,.17,1.98,1.20,side*.34,false);
        box(m.dark,.035,.08,.035,1.88,1.05,side*.34,false);
        k.sign('SCP-860-1','FOREST ACCESS',2.45,2.96,side*.20,yaw);
        k.light(0xffd99e,.72,2.42,side*1.39);
        const face={...k.xy(2.25,side*.48),cell:c,approach:k.xy(2.25,side*1.85),
          exit:{...k.xy(2.45,-side*1.64),yaw:yaw+k.ry,pitch:0}};
        faces.push(face);
        face.available=()=>g.layout.get(S.colOf(g.player.x),S.rowOf(g.player.z))===c&&
          (k.ry?g.player.x-S.worldX(c.c):g.player.z-S.worldZ(c.r))*side>0&&
          (k.ry?S.worldZ(c.r)-g.player.z:g.player.x-S.worldX(c.c))>1.25;
        k.use(2.25,side*.48,()=>g.inv.has('key860')?g.enterForest(face):g.msg('需要 SCP-860。'),
          ()=>g.inv.has('key860')?'[E] 用蓝钥匙打开木门':'木门锁住了 · 需要 SCP-860',1.85,()=>!face.available());
      }
      ctx.W.forestDoors=faces;
      ctx.W.forestDoor=faces[1];
      // Recessed observation booth opposite the lock.
      const glass=S.fx.std({color:0x587484,metalness:.15,roughness:.18,transparent:true,opacity:.32});
      box(m.navy,.15,.98,4.76,-2.34,.49,0);
      box(m.trim,.24,.16,4.82,-2.34,1.05,0);
      box(glass,.045,1.47,4.62,-2.34,1.855,0);
      box(m.navy,.22,.66,4.76,-2.34,2.91,0);
      for(const u of [-2.33,0,2.33])box(m.trim,.2,1.55,.09,-2.34,1.85,u,false);
      for(const u of [-2.35,2.35])box(m.navy,1.48,3.23,.12,-3,1.615,u);
      for(const u of [-1.35,1.35]){
        box(m.dark,.29,.65,.94,-3.32,1.34,u,false);
        box(m.screen,.02,.46,.79,-3.16,1.36,u,false);
        box(m.lightPanel,.26,.08,1.3,-3.02,2.62,u,false);
      }
      return;
    }
    if(id==='room2scps'){
      partition(k,-1,[-1.92,1.92]);partition(k,1,[-1.92,1.92]);
      for(const [side,z,flag,title,sub,items] of [
        [-1,-1.92,'side714','SCP-714','玉石戒指 / SAFE',['scp714','d714']],
        [1,-1.92,'side1025','SCP-1025','常见疾病百科 / SAFE',['scp1025']],
        [1,1.92,'side860','SCP-860','蓝色钥匙 / SAFE',['key860']],
        [-1,1.92,'side427','SCP-427','已转移 · 文件留档',[]]
      ]){
        bay(ctx,k,side,z,{title,sub,flag,label:'刷卡 · '+title,level:3,items});
        k.box(k.m.server,.37,.30,.31,side*3.2,2.98,z+.71,false);
        if(flag==='side427')k.use(side*3.22,z,()=>note(g,'SCP-427 转运单','样品已转移，只剩文件。连续佩戴超过安全时间会造成持续异常变化。'),()=> '[E] 查看 SCP-427 转运单');
      }
      return true;
    }
    if(id==='room2poffices'){
      partition(k,-1,[0]);partition(k,1,[-1.94,1.94]);
      bay(ctx,k,-1,0,{title:'GEARS',sub:'办公室 · 封闭',label:'Gears 办公室：管理端封锁'});
      bay(ctx,k,1,1.94,{title:'MAYNARD',sub:'办公室 · 独立门锁',flag:'sideMaynard',label:'Maynard 办公室键盘',code:accessCode(g.seed),ach:'aMaynard',items:['vest']});
      bay(ctx,k,1,-1.94,{title:'HARP',sub:'办公室 · 独立门锁',flag:'sideHarp',label:'Harp 办公室键盘',code:'7816',ach:'aHarp',items:['d106ir','firstaid']});
      k.use(2.88,2.70,()=>note(g,'桌上的便条','“办公室外的键盘没有换掉。柜上的异常转运单不是联络记录；烧焦的联络便笺在记录中消失了。最后的记录只提到了 SCP-106。”'),()=> '[E] 查看 Maynard 的便条',1.05);
      k.use(2.88,-2.67,()=>note(g,'Harp 研究日志','通道损坏的报告与 SCP-106 的突破记录不符。档案记下了同一段时间里两个地点出现的痕迹。'),()=> '[E] 查看 Harp 的日志',1.05);
      return true;
    }
    if(id==='room2poffices2'){
      partition(k,-1,[0]);partition(k,1,[0]);
      bay(ctx,k,-1,0,{title:'DR. L',sub:'办公室 · 远程门控',flag:'sideDrL',label:'Dr. L 办公室',remote:true,color:0xab644a});
      bay(ctx,k,1,0,{title:'会议室',sub:'模块化站点 / L3',flag:'sideConference',label:'刷卡 · 会议室',level:3});
      k.box(k.m.wood,.80,.76,2.50,2.66,.38,-1.58);
      k.use(2.85,.78,()=>note(g,'模块化站点计划','各区主廊与检查点之间维持独立防线；设施故障时，由控制室移交远程门控。'),()=> '[E] 阅读《模块化站点计划》');
      k.use(-3.05,-.80,()=>note(g,'两张烧焦的便笺','纸边已经焦黑；一张提到站点的门控移交，另一张的页角留有 Harp 办公室备用代码：7816。'),()=> '[E] 阅读 Dr. L 的烧焦便笺');
      return true;
    }
    return false;
  };

  S.decorateR6SideClue=function(ctx){
    if(ctx.game.layout.version!==6||!ctx.W.pd)return false;
    const g=ctx.game,c=ctx.W.pd.center,p={x:c.x+.9,z:c.z-2.55};
    ctx.addBox(ctx.mats.dark,.55,.18,.46,p.x,.09,p.z,0,false);
    ctx.addSign(S.makeSignTex('残缺便笺','BURNT NOTE',{border:'#886046'}),p.x,.46,p.z+.10,0,.57,.19);
    ctx.W.interact.push({...p,y:.4,area:'pd',r:1.65,hint:()=> '[E] 阅读烧焦便笺',action:()=>{
      g.sideArchiveHint=true;note(g,'口袋维度：烧焦便笺','Maynard · Access code：'+accessCode(g.seed)+'。数字随种子生成。维护通道使用另一套密码。');
    }});
    return true;
  };
  S.r6SidePickupBlocked=function(g,pk){
    return (g.world.r6SideDoors||[]).some(d=>!g[d.flag]&&d.loot?.some(l=>l.id===pk.id&&Math.abs(pk.x-l.x)<.01&&Math.abs(pk.z-l.z)<.01));
  };

  S.syncR6Side=function(g){for(const d of g.world.r6SideDoors||[])d.sync();};
  S.tickR6Side=function(g,dt){
    if(g.layout.version!==6||g.area!=='facility')return;
    const cell=g.layout.get(S.colOf(g.player.x),S.rowOf(g.player.z));
    for(const door of g.world.r6SideDoors||[])if(door.denied>0){
      door.denied=Math.max(0,door.denied-dt);
      if(!door.denied)door.sync();
    }
    if(cell?.sideType!=='room2poffices2')return;
    const d=g.world.r6SideDoors?.find(v=>v.flag==='sideDrL');if(!d)return;
    const dist=Math.hypot(g.player.x-d.p.x,g.player.z-d.p.z);
    if(!g.sideDrL&&g.remoteDoors&&dist<1.45){d.unlock();S.audio.sting372();g.subtitle('（远控驱动器自行解锁了 Dr. L 的办公室）');}
    if(g.sideDrL&&!g.sideDrLEcho&&dist<2.5&&cell===g.layout.get(S.colOf(d.p.x),S.rowOf(d.p.z))){
      const w=g.player,wc=horizontal(cell),center=wc?S.worldZ(cell.r):S.worldX(cell.c),depth=wc?Math.abs(w.z-center):Math.abs(w.x-center);
      if(depth>2.15&&Math.hypot(w.x-d.p.x,w.z-d.p.z)<1.95){
        g.sideDrLEcho=true;
        S.audio.crack106();S.audio.heartbeat();g.subtitle('（烧焦的气味伴着什么东西在墙里面拖行的声音）');
        const n=g.npcs.p106;
        if(n.state==='off'&&!g.contained106&&!n.disabled)n.nextPuddle=Math.min(n.nextPuddle,Math.max(n.t+12,n.nextPuddle-56));
      }
    }
  };
})(window.SCP);
