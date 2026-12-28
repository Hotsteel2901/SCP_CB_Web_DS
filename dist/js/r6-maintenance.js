// R6 maintenance layer. Original concepts: MapSystem.bb room2tunnel / UpdateEvents.bb room2tunnel.
window.SCP = window.SCP || {};
(function(S){
  'use strict';
  const A='maintenance', STEP=4, WIDTH=5, HEIGHT=4, X0=-420, Z0=-430;
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]], key=(x,z)=>x+z*WIDTH;
  const spaced=n=>n.map(v=>({x:X0+v.x*STEP,z:Z0+v.z*STEP}));
  function plan(seed){
    const rng=S.makeRng(seed+':R6-maintenance'),cells=Array.from({length:WIDTH*HEIGHT},(_,i)=>({x:i%WIDTH,z:Math.floor(i/WIDTH),open:[false,false,false,false]}));
    const start=cells[0], stack=[start], seen=new Set(stack);
    while(stack.length){
      const c=stack.at(-1), picks=[];
      dirs.forEach(([dx,dz],d)=>{const x=c.x+dx,z=c.z+dz;
        if(x>=0&&z>=0&&x<WIDTH&&z<HEIGHT){const q=cells[key(x,z)];if(!seen.has(q))picks.push([q,d]);}
      });
      if(!picks.length){stack.pop();continue;}
      const [q,d]=rng.pick(picks);c.open[d]=q.open[(d+2)%4]=true;seen.add(q);stack.push(q);
    }
    // Select the far end and a non-route dead end (when available) for the generator.
    const list=[start], prev=new Map([[start,null]]);
    for(let i=0;i<list.length;i++){
      const c=list[i];c.open.forEach((pass,d)=>{if(!pass)return;const [dx,dz]=dirs[d],q=cells[key(c.x+dx,c.z+dz)];
        if(!prev.has(q)){prev.set(q,c);list.push(q);}
      });
    }
    const exit=list.at(-1),main=new Set();
    for(let q=exit;q;q=prev.get(q))main.add(q);
    const generator=list.find(c=>!main.has(c)&&c.open.filter(Boolean).length===1)||list[Math.floor(list.length*.53)];
    // Open two seeded maintenance crosscuts, but preserve the equipment alcoves.
    const cut=[];
    for(const c of cells)for(const d of [1,2]){
      const [dx,dz]=dirs[d],x=c.x+dx,z=c.z+dz;
      if(x>=WIDTH||z>=HEIGHT||c.open[d])continue;
      const next=cells[key(x,z)];
      if(![start,exit,generator].includes(c)&&![start,exit,generator].includes(next))cut.push({c,next,d});
    }
    for(const {c,next,d} of rng.shuffle(cut).slice(0,2))c.open[d]=next.open[(d+2)%4]=true;
    return {cells,start,exit,generator};
  }
  S.planR6Maintenance=plan;
  const hasCard=g=>g.inv.maxKeyLevel()>=4;
  function gate(g,to){
    if(!g.breach)return '收容程序尚未启动';
    if(to==='E'&&(!hasCard(g)||!g.sealed008))return '通往入口区需四级卡并关闭 SCP-008 容器';
    if(!g.power)return '电子中心辅助供电未恢复';
    if(!g.tunnelCode)return '需要从重收容区验证维护通道密码';
    return '';
  }
  S.r6MaintenanceGate=gate;
  S.maintenanceLobbyPanel=room=>room.toWorld(2.95,-.4);
  S.buildR6Maintenance=function(ctx){
    const {W,mats,scene,game:g}=ctx;
    if(g.layout.version!==6||!W.rooms.tunnelgate||!W.rooms.lobby)return;
    const m=plan(g.seed), [start,end,gen]=spaced([m.start,m.exit,m.generator]);
    const section=new THREE.Group();section.visible=false;scene.add(section);
    const solids=W.extraColliders[A]=[], boxes=new Map();
    const box=(mat,w,h,d,x,y,z,solid=false)=>{
      const k=[mat.id,w,h,d].join('/');let batch=boxes.get(k);
      if(!batch){batch={mat,geo:new THREE.BoxGeometry(w,h,d),coords:[]};boxes.set(k,batch);}
      batch.coords.push([x,y,z]);
      if(solid)solids.push(S.aabb(x,z,w/2,d/2,y-h/2,y+h/2));
    };
    const indicator=new THREE.MeshBasicMaterial({color:0xb65b20});
    const sign=(label,en,x,z,yaw=0,w=2)=>{
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.29),new THREE.MeshBasicMaterial({
        map:S.makeSignTex(label,en,{border:'#c9a05b'}),side:THREE.DoubleSide}));
      mesh.position.set(x,2.05,z);mesh.rotation.y=yaw;section.add(mesh);
    };
    for(const c of m.cells){
      const [{x,z}]=spaced([c]);
      box(mats.metal,STEP,.22,STEP,x,-.12,z);
      box(mats.dark,STEP,.2,STEP,x,3.35,z);
      // One wall per boundary; passable segments are wide enough for touch movement.
      for(let d=0;d<4;d++){
        const [dx,dz]=dirs[d];
        if(c.open[d] || (d===0&&c.z>0) || (d===3&&c.x>0))continue;
        box(mats.hczWall,dx?.18:STEP,3.3,dz?.18:STEP,x+dx*STEP/2,1.65,z+dz*STEP/2,true);
      }
      box(indicator,.8,.09,.10,x,3.19,z);
      box(mats.copper,.11,.14,STEP*.80,x+1.45,2.62,z);
    }
    const panel=(title,en,p,c)=>{
      const d=c.open.findIndex(Boolean);
      // A generator may be in a straight cell; leave both routes clear and mount it at a sealed wall if possible.
      const k=c.open.findIndex(v=>!v), [dx,dz]=dirs[k<0?(d+1)%4:k];
      const px=p.x+dx*1.56,pz=p.z+dz*1.56;
      box(mats.dark,dx?.50:1.06,1.12,dz?.50:1.06,px,.56,pz,true);
      sign(title,en,p.x+dx*1.25,p.z+dz*1.25,dx?Math.PI/2:0,1.78);
      return {x:px,z:pz};
    };
    const inside=(id,p,reason,callback)=>{
      const it={...p,area:A,y:1.2,r:1.9,hint:()=>reason()||'[E] '+id,action:()=>{const msg=reason();if(msg){g.msg(msg,'#c9a13b');S.audio.beepDeny();}else callback();}};
      W.interact.push(it);return it;
    };
    const from=W.rooms.tunnelgate,to=W.rooms.lobby,sourceControl=from.toWorld(2.6,2.6);
    const exact=W.interact.find(p=>(p.area||'facility')==='facility'&&Math.hypot(p.x-sourceControl.x,p.z-sourceControl.z)<.03);
    const lobbyControl=S.maintenanceLobbyPanel(to);
    ctx.addSign(S.makeSignTex('维护层电梯','MAINTENANCE / EZ',{border:'#c9a05b'}),
      lobbyControl.x,2,lobbyControl.z,0,1.8,.50);
    const exitReason=()=>g.maintenancePowered?gate(g,'E'):'出口侧电梯断电：寻找维护层发电机';
    function travel(dest,point){
      if(g.transition||g.dead||g.state!=='play')return;
      g.transition='maintenance-lift';
      g.maintenanceRide={dest,point,t:1.2};
      S.audio.elevator();
      const f=document.getElementById('fade');if(f)f.style.opacity='1';
    }
    if(exact){
      exact.hint=()=>gate(g,'H')||'[E] 进入维护层电梯';
      exact.action=()=>{const deny=gate(g,'H');if(deny){g.msg(deny,'#c9a13b');S.audio.beepDeny();return;}travel(A,start);};
    }
    const target={...lobbyControl,y:1.1,r:1.65,area:'facility',hint:()=>exitReason()||'[E] 维护层电梯 → 重收容区',
      action:()=>{const deny=exitReason();if(deny){g.msg(deny,'#c9a13b');S.audio.beepDeny();return;}travel(A,end);}};
    W.interact.push(target);
    const startPanel=panel('重收容区','RETURN / HCZ',start,m.start);
    const endPanel=panel('入口区','EXIT / ENTRANCE',end,m.exit);
    const genPanel=panel('应急发电机','AUXILIARY GENERATOR',gen,m.generator);
    inside('乘电梯返回重收容区',startPanel,()=>'',()=>travel('facility',from.toWorld(0,1.1)));
    inside('乘电梯前往入口区',endPanel,exitReason,()=>travel('facility',to.toWorld(0,.7)));
    inside('启动维护层发电机',genPanel,()=>g.maintenancePowered?'维护层发电机在线':null,()=>{
      g.maintenancePowered=true;indicator.color.setHex(0x86c999);S.audio.beepOk();g.msg('维护层供电正常。入口区电梯已连接。','#90cf96');
    });
    const matrix=new THREE.Matrix4();
    for(const {geo,mat,coords} of boxes.values()){
      const group=new THREE.InstancedMesh(geo,mat,coords.length);
      coords.forEach(([x,y,z],i)=>group.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
      group.instanceMatrix.needsUpdate=true;group.frustumCulled=false;section.add(group);
    }
    g.maintenanceView={section,indicator};
    S.AREA_FOG[A]={fog:0x141015,near:3,far:22,clear:0x141015,hemi:0xb89b89,ground:0x40322b,hi:.62};
  };
  S.tickR6Maintenance=function(g,dt){
    const ride=g.maintenanceRide,view=g.maintenanceView;
    if(!ride||!view||g.dead){if(view)view.section.visible=g.area===A;return;}
    ride.t-=dt;if(ride.t>0)return;
    g.maintenanceRide=null;g.transition=null;g.area=ride.dest;g.lastCellKey='';
    g.player.x=ride.point.x;g.player.z=ride.point.z;g.player.pitch=0;
    view.section.visible=g.area===A;view.indicator.color.setHex(g.maintenancePowered?0x86c999:0xb65b20);
    g.setFog(g.area);
    const f=document.getElementById('fade');if(f)f.style.opacity='0';
    if(g.area===A)g.subtitle('维护层。沿壁灯搜索发电机；重收容区电梯始终可以返回。');
  };
})(window.SCP);
