/* Independent Web interpretations of named rooms.ini forms; original assets not included. */
window.SCP=window.SCP||{};
(function(S){
'use strict';
const dirs=['n','e','s','w'], sides={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]};
const openDirs=c=>dirs.filter(d=>c.open[d]);
const straight=k=>k.length===2&&sides[k[0]][0]+sides[k[1]][0]===0&&sides[k[0]][1]+sides[k[1]][1]===0;
const plain=d=>d&&!d.level&&!d.big&&!d.checkpoint&&!d.locked;
const pitIds=new Set(['room2pit','room3pit','room4pit']);
S.r6HallHasPit=c=>pitIds.has(c.hallType);
S.assignR6Halls=function(L){
  if(L.version!==6)return;
  for(const c of L.cells.values()){delete c.hallType;delete c.hallDuck;delete c.hallNarrative;}
  const rng=S.makeRng(L.seed+':R6-hall-forms');
  const service=L.revision>=11?'filterGallery':'room2elevator';
  const list=[...L.cells.values()].filter(c=>!c.bypass&&!c.special&&!c.sideType&&['LCZ','HCZ','EZ'].includes(c.zone));
  for(const c of list){
    const ds=openDirs(c),n=ds.length,t=straight(ds);
    let pool=[];
    if(c.zone==='LCZ'){
      if(n===2&&ds.every(d=>plain(c.doors[d])))pool=[t?'room2doors':'lockroom'];
      else if(t&&L.revision<11)pool=[service,service,null];
    }else if(c.zone==='HCZ'){
      if(n===2&&t)pool=['room2pit','room2pit',null];
      if(n===3)pool=['room3pit','room3tunnel','room3tunnel'];
      if(n===4)pool=['room4pit','room4pit',null];
    }else{
      if(t)pool=['room2servers2',null];
      if(n===3)pool=['room3servers2','room3gw','room3offices','room3offices'];
    }
    if(pool.length)c.hallType=rng.pick(pool)||undefined;
  }
  // Preserve one physical room of the three HCZ branching forms and EZ destinations if geometry permits.
  for(const [zone,id,match] of [
    ['LCZ',service,(c,k)=>straight(k)],
    ['HCZ','room2pit',(c,k)=>straight(k)],['HCZ','room3pit',(c,k)=>k.length===3],
    ['HCZ','room3tunnel',(c,k)=>k.length===3],['HCZ','room4pit',(c,k)=>k.length===4],
    ['EZ','room2servers2',(c,k)=>straight(k)],
    ...['room3servers2','room3gw','room3offices'].map(id=>['EZ',id,(c,k)=>k.length===3])
  ]){
    if(list.some(c=>c.hallType===id))continue;
    const cand=list.filter(c=>c.zone===zone&&match(c,openDirs(c))&&(!c.hallType||list.filter(k=>k.hallType===c.hallType).length>1));
    if(cand.length)rng.pick(cand).hallType=id;
  }
  // No decorative lift doors in new games. Only connected shafts get panels.
  const elevator=list.filter(c=>c.hallType==='room2elevator').sort((a,b)=>b.r-a.r||a.c-b.c)[0];
  if(elevator)elevator.hallNarrative=true;
  const duck=list.find(c=>c.hallType==='room3pit');if(duck)duck.hallDuck=true;
  // Prefer actual extant doors. No new graph edges, IDs, keys, or collision requirements are added.
  const used=new Set();
  for(const c of list)if(c.hallType==='lockroom'||c.hallType==='room2doors'){
    const ds=openDirs(c).map(d=>c.doors[d]);
    if(ds.some(d=>used.has(d)))c.hallType=undefined;
    else ds.forEach(d=>used.add(d));
  }
};
S.decorateR6Halls=function(ctx,c,id){
  const x=S.worldX(c.c),z=S.worldZ(c.r),m=ctx.mats,ds=openDirs(c);
  const box=(mat,w,h,d,dx,y,dz,solid=false)=>ctx.addBox(mat,w,h,d,x+dx,y,z+dz,0,solid,c);
  const along=(dir,mat,lat,dep,h,u,y,v,solid=false)=>{
    const [a,b]=sides[dir];
    return box(mat,a?dep:lat,h,a?lat:dep,-b*u+a*v,y,a*u+b*v,solid);
  };
  const light=(col,i,dx,dz,y=2.6)=>ctx.addLight(col,i,8,x+dx,y,z+dz);
  const sign=(dir,zh,en,col='#879fba')=>{
    const [a,b]=sides[dir];
    ctx.W.hallSignTextures ||= new Map();
    if(!ctx.W.hallSignTextures.has(en))ctx.W.hallSignTextures.set(en,S.makeSignTex(zh,en,{border:col}));
    ctx.addSign(ctx.W.hallSignTextures.get(en),x+a*3.77,2.45,z+b*3.77,
      {n:0,s:Math.PI,e:-Math.PI/2,w:Math.PI/2}[dir],3.0,.57);
  };
  const closed=dirs.filter(d=>!c.open[d]), wall=closed[0];
  if(id==='filterGallery'){
    for(const d of closed){
      along(d,m.dark,6.35,.22,2.6,0,1.4,3.62,true);
      for(const u of [-2.34,-.78,.78,2.34]){
        along(d,m.metal,1.42,.35,2.16,u,1.35,3.44,true);
        for(let row=0;row<9;row++)along(d,m.trim,1.22,.16,.08,u,.61+row*.18,3.21);
        along(d,m.copper,.07,.16,2.25,u+.68,1.38,3.18);
      }
      along(d,m.lightPanel,4.2,.16,.08,0,2.89,3.23);
    }
    light(0xc8e5f0,.65,0,0);
    return true;
  }
  if(pitIds.has(id)){
    // Actual floor replacement: below-deck and rails. Every existing port keeps its own continuous 2.7m deck.
    box(m.dark,8.36,.27,8.36,0,-1.62,0);
    box(m.metal,2.80,.18,2.80,0,-.09,0);
    for(const dir of dirs){
      const [a,b]=sides[dir];
      if(c.open[dir]){
        along(dir,m.metal,2.80,2.82,.18,0,-.09,2.77);
        for(const u of [-1.49,1.49]){
          along(dir,m.orange,.14,2.62,.10,u,.81,2.72);
          along(dir,m.dark,.17,2.62,.95,u,.43,2.72,true);
        }
        along(dir,m.orange,2.68,.19,.035,0,.018,3.65);
        along(dir,m.navy,2.19,1.95,.35,0,-1.1,2.78);
        along(dir,m.lightPanel,.24,.4,.08,0,-.64,2.48);
        light(0xe7ae7c,.31,a*2.6,b*2.6,.15);
      }else{
        along(dir,m.dark,2.78,.18,.96,0,.43,1.46,true);
        along(dir,m.orange,2.78,.18,.12,0,.86,1.46);
      }
    }
    if(c.hallDuck&&ctx.scene){
      const actor=S.models.buildDuck();actor.position.set(x+2.19,-1.48,z+2.19);actor.visible=false;ctx.scene.add(actor);
      (ctx.W.events||=[]).push({type:'hallPitDuck',cell:c,actor,phase:0,timer:0,done:false});
    }
    if(wall)sign(wall,'检修栈道 · 勿跨护栏','SERVICE CATWALK','#bc8856');
    return true;
  }
  if(id==='room2doors'||id==='lockroom'){
    const pair=ds.map(d=>c.doors[d]);
    if(pair.length!==2||!pair.every(plain))return false;
    (ctx.W.r6DoorPairs||=[]).push({pair,first:null});
    for(const dir of ds){
      along(dir,m.metal,3.28,.60,.28,0,2.99,2.89);
      for(const u of [-1.58,1.58])along(dir,m.navy,.22,.62,2.84,u,1.42,2.89,true);
      along(dir,m.lightPanel,1.45,.19,.06,0,2.82,2.84);
      along(dir,m.orange,2.68,.18,.04,0,.021,2.9);
    }
    if(wall)sign(wall,'双门互锁 · 逐门通过','LINKED DOOR INTERLOCK');
    return true;
  }
  if(id==='room2elevator'){
    along(wall,m.metal,2.95,.2,2.64,0,1.34,3.65);
    if(c.hallNarrative){for(const u of [-1.58,1.58])along(wall,m.navy,.38,.28,2.34,u,1.2,3.55,true);}
    else for(const u of [-.94,.94])along(wall,m.navy,1.72,.11,2.34,u,1.2,3.5,true);
    along(wall,m.orange,.22,.2,1.15,2.12,1.24,3.47);
    along(wall,m.lightPanel,.20,.12,.16,2.13,1.54,3.34);
    along(wall,m.metal,3.4,1.15,.14,0,.07,3.20);
    if(c.hallNarrative&&ctx.scene){
      // MapSystem.bb 2904 / UpdateEvents.bb 2700: guard heads into lift, locks, two audio/shake cues.
      const [dx,dz]=sides[wall],ux=-dz,uz=dx;
      const at=(u,v)=>({x:x+ux*u+dx*v,z:z+uz*u+dz*v});
      const guard=S.characters.create('escort',0),panels=[];
      guard.visible=false;ctx.scene.add(guard);
      for(const side of [-1,1]){
        const panel=new THREE.Mesh(new THREE.BoxGeometry(.85,1.95,.12),m.metal);
        panel.rotation.y=dx?Math.PI/2:0;ctx.scene.add(panel);
        const pos=at(side*1.18,3.43);panel.position.set(pos.x,1.10,pos.z);panels.push({side,panel});
      }
      (ctx.W.events||=[]).push({type:'hallElevatorGuard',cell:c,guard,panels,at,phase:0,timer:0,done:false});
      sign(wall,'安保升降机 · 检修中','SECURITY LIFT / MAINTENANCE');
    }else sign(wall,'设备升降机 · 停用','OUT OF SERVICE');
    return true;
  }
  if(id==='room3tunnel'){
    for(const dir of ds){
      for(const u of [-2.08,2.08])along(dir,m.hczWall,.35,2.55,2.43,u,1.21,2.6,true);
      along(dir,m.navy,4.50,2.6,.34,0,2.59,2.64);
      along(dir,m.lightPanel,.18,2.1,.06,-.9,2.38,2.64);
    }
    for(const u of [-1.11,1.11])along(wall,m.copper,.32,2.5,.32,u,1.42,2.72,true);
    along(wall,m.hczWall,3.0,.43,2.66,0,1.33,2.49,true);
    sign(wall,'管路岔口 · 高压维护','HIGH PRESSURE TUNNELS','#ad8060');
    return true;
  }
  if(id==='room3servers2'||id==='room2servers2'){
    const modern=id==='room2servers2';
    for(const u of [-2.55,0,2.55]){
      if(modern&&u===0)continue;
      along(wall,m.server,1.41,1.1,2.95,u,1.48,3.11,true);
      along(wall,m.screen,.48,.07,.11,u,2.42,2.53);
      along(wall,m.metal,1.54,.18,.15,u,.16,2.48);
    }
    if(modern){
      along(wall,m.metal,1.8,.88,.58,0,.29,2.87,true);
      along(wall,m.navy,1.82,.93,.12,0,.65,2.87);
      if(ctx.scene){
        const ev={type:'hallNvgCabinet',cell:c,done:false};(ctx.W.events||=[]).push(ev);
        const [dx,dz]=sides[wall],g=ctx.game;
        ctx.W.interact.push({x:x+dx*2.70,z:z+dz*2.70,y:.83,r:1.62,
          hint:()=>ev.done?'夜视维护柜已空':g.inv.maxKeyLevel()<3?'夜视维护柜：需要三级钥匙卡':'[E] 开启三级门柜 · 领取夜视仪',
          action:()=>{if(ev.done)return;if(g.inv.maxKeyLevel()<3){S.audio.beepDeny();return;}
            if(g.inv.add('nvg')){ev.done=true;S.audio.pickup();g.msg('已领取夜视仪。');}else g.msg('背包已满。');}});
      }
    }else{
      // Main aisle and dead-side inspection workstation remain physically distinct.
      along(wall,m.navy,5.6,.7,.38,0,3.18,3.28);
      along(wall,m.screen,2.8,.52,.05,0,2.99,3.02);
    }
    sign(wall,modern?'夜视维护站':'内网机柜 · 检修区',modern?'NIGHT VISION SERVICE':'INTRANET RACKS','#85a67d');
    return true;
  }
  if(id==='room3gw'){
    // Window wing and offset office alcove, keeping all old ports available.
    for(const u of [-1.55,1.55]){
      along(wall,m.navy,.18,1.96,2.86,u,1.43,2.92,true);
      along(wall,m.ezWall,1.25,.23,.79,u*1.5,.39,3.18,true);
      along(wall,m.lightPanel,1.00,.12,1.14,u*1.48,1.68,3.3);
    }
    along(wall,m.wood,2.78,.80,.19,0,.89,3.32,true);
    light(0xbeecdc,.48,sides[wall][0]*3.22,sides[wall][1]*3.22);
    sign(wall,'观察廊 · 窗口站','GLAZED OBSERVATION WING');
    return true;
  }
  if(id==='room3offices'){
    along(wall,m.wood,2.5,1.05,.94,0,.47,3.08,true);
    along(wall,m.server,.47,.22,.42,.57,1.17,3.04);
    along(wall,m.metal,.62,1.42,2.38,-2.37,1.19,3.06,true);
    along(wall,m.metal,.62,1.42,2.38,2.37,1.19,3.06,true);
    along(wall,m.navy,4.15,2.6,.22,0,2.92,2.53);
    along(wall,m.lightPanel,1.5,.63,.045,0,2.79,2.4);
    ctx.addPickup('doc_ez',x+sides[wall][0]*2.85,1.05,z+sides[wall][1]*2.85);
    sign(wall,'行政服务台 · 分流','ADMIN RECEPTION','#bca47e');
    return true;
  }
  return false;
};
S.tickR6Halls=function(g,dt){
  if(g.area!=='facility')return;
  for(const ev of (g.world.events||[])){
    if(ev.type==='hallPitDuck'){
      if(ev.done){ev.actor.visible=false;continue;}
      const c=ev.cell,inCell=S.colOf(g.player.x)===c.c&&S.rowOf(g.player.z)===c.r;
      if(!inCell&&!ev.phase)continue;
      if(!ev.phase){ev.phase=1;S.audio.quack();}
      ev.timer+=dt; ev.actor.visible=ev.timer<2.8;ev.actor.position.y=-1.45+.9*Math.sin(Math.min(1,ev.timer/2.8)*Math.PI);
      if(ev.timer>=2.8)ev.done=true;
      continue;
    }
    if(ev.type!=='hallElevatorGuard')continue;
    const c=ev.cell,dist=Math.hypot(g.player.x-S.worldX(c.c),g.player.z-S.worldZ(c.r));
    if(ev.done&&ev.phase!==4)ev.phase=4;
    if(!ev.done&&(ev.phase||dist<5)){
      if(!ev.phase){ev.phase=1;g.subtitle('安保员：“别过来，我要关闭升降机！”');}
      ev.timer+=dt;
      const t=ev.timer,pt=ev.at(1.55*(1-Math.min(1,t/1.4)),.77+2.23*Math.min(1,t/1.4)),target=ev.at(0,3.75);
      ev.guard.visible=t<1.65;ev.guard.position.set(pt.x,0,pt.z);
      ev.guard.rotation.y=Math.atan2(target.x-pt.x,target.z-pt.z);
      if(ev.guard.userData.leg){ev.guard.userData.leg.rotation.x=.38*Math.sin(t*15);ev.guard.userData.leg2.rotation.x=-.38*Math.sin(t*15);}
      if(t>1.5&&ev.phase===1){ev.phase=2;S.audio.elevator();g.subtitle('（闸板落下，升降机开始运行。）');}
      if(t>6.7&&ev.phase===2){ev.phase=3;S.audio.rumble(.6,.21);}
      if(t>8.6&&ev.phase===3){ev.phase=4;S.audio.rumble(2,.16);g.subtitle('（井道内传来碰撞，随后静了下来。）');}
      if(t>12.6){ev.done=true;ev.guard.visible=false;}
    }
    const shut=ev.phase>=2?S.clamp((ev.timer-1.5)*2.8,0,1):0;
    for(const {side,panel} of ev.panels){const pos=ev.at(side*(1.18-.78*shut),3.43);panel.position.set(pos.x,1.10,pos.z);}
  }
  for(const p of (g.world.r6DoorPairs||[])){
    const [a,b]=p.pair;
    if(!a.open||!b.open){p.first=a.open?a:b.open?b:null;p.both=0;continue;}
    const close=p.first||a;
    p.both=(p.both||0)+dt;
    if(p.both<.16||Math.hypot(g.player.x-close.x,g.player.z-close.z)<1.02)continue;
    if(!close.broken)g.setDoor(close,false);
    p.first=close===a?b:a;p.both=0;
  }
};
})(window.SCP);
