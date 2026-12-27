/* Cold storage B1. Gameplay reference: original SCP-CB room3storage. */
window.SCP=window.SCP||{};
(function(S){
  'use strict';
  const area='storage939', span=4, ox=-512, oz=-512;
  // Two guarded rows of storage racks form a continuous route between the lifts.
  // "1"/"2" are safe cabs; x marks a blocked storage rack; H marks patrol nodes.
  const rows=['1..H.','x.xx.','H....','..x.H','.x...','...x2'];
  const directions=[[0,-1],[1,0],[0,1],[-1,0]];
  const marker=(c,r)=>rows[r]?.[c];
  function open(c,r){const m=marker(c,r);return m!==undefined&&m!=='x';}
  const at=(c,r)=>({x:ox+c*span,z:oz+r*span});
  const node=(x,z)=>[Math.round((x-ox)/span),Math.round((z-oz)/span)];
  const id=(c,r)=>r*5+c;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const gatedEdge=(c,r,a,b)=>r===2&&b===2&&Math.min(c,a)===1&&Math.max(c,a)===2;
  function route(c,r,toC,toR,guard=false,gateOpen=false){
    if(!open(c,r)||!open(toC,toR))return null;
    const start={c,r,from:null}, queue=[start], seen=new Set([id(c,r)]);
    for(let i=0;i<queue.length;i++){
      const k=queue[i];
      if(k.c===toC&&k.r===toR){
        const out=[];
        for(let p=k;p;p=p.from)out.push(at(p.c,p.r));
        return out.reverse();
      }
      for(const [dc,dr] of directions){
        const a=k.c+dc,b=k.r+dr,m=marker(a,b),n=id(a,b);
        if(!open(a,b)||seen.has(n)||(!gateOpen&&gatedEdge(k.c,k.r,a,b))||(guard&&(m==='1'||m==='2')))continue;
        seen.add(n);queue.push({c:a,r:b,from:k});
      }
    }
    return null;
  }
  const start=at(0,0), end=at(4,5), patrol=[at(3,0),at(0,2),at(4,3)];
  const loot=[['meat',at(2,2),.52],['d939',at(1,3),.83],['firstaid',at(1,5),.72]];
  const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
  function ride(g,dest,p,aim){
    if(g.transition||g.dead||g.state!=='play'||!g.breach)return;
    g.transition='cold-storage-lift';
    g.world.storage939.ride={dest,p,aim,t:1.15};
    S.audio.elevator();document.getElementById('fade').style.opacity='1';
  }
  S.buildStorage939=function(ctx){
    const {W,scene,mats,game:g}=ctx,room=W.rooms.storage939;
    if(!room||g.layout.version!==6)return;
    const view=new THREE.Group();view.visible=false;scene.add(view);
    const solids=W.extraColliders[area]=[];
    const system=W.storage939={view,ride:null,solids};
    const amber=new THREE.MeshBasicMaterial({color:0xdd9a46});
    const green=new THREE.MeshBasicMaterial({color:0x78c49f});
    const red=new THREE.MeshBasicMaterial({color:0xa63b31});
    function box(parent,mat,x,y,z,w,h,d,solid=false){
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
      m.position.set(x,y,z);parent.add(m);
      if(solid)solids.push(S.aabb(x,z,w/2,d/2,y-h/2,y+h/2));
      return m;
    }
    function sign(parent,label,en,p,y,ry,width){
      const tex=S.makeSignTex(label,en,{border:'#af8047'});
      const m=new THREE.Mesh(new THREE.PlaneGeometry(width,width*.29),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
      m.position.set(p.x,y,p.z);m.rotation.y=ry;parent.add(m);
    }
    function control(zone,p,label,callback){
      const t={...p,area:zone,r:1.7,y:1.18,hint:()=>g.breach?(typeof label==='function'?label():'[E] '+label):'警报演出结束后开放',action:callback};
      W.interact.push(t);
    }
    function panel(parent,p,material){
      box(parent,mats.dark,p.x,1.18,p.z,.29,.37,.14);
      box(parent,material,p.x,1.20,p.z+.085,.13,.11,.04);
    }
    for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){
      if(!open(c,r))continue;
      const p=at(c,r), cab=marker(c,r)==='1'||marker(c,r)==='2';
      box(view,cab?mats.copper:mats.metal,p.x,-.10,p.z,span,.20,span);
      box(view,mats.dark,p.x,3.18,p.z,span,.16,span);
      box(view,cab?green:amber,p.x,3.06,p.z,.71,.07,.18);
      for(const [dc,dr] of directions){
        if(open(c+dc,r+dr))continue;
        box(view,cab?mats.metal:mats.hczWall,p.x+dc*2,1.58,p.z+dr*2,dc?.20:span,3.16,dr?.20:span,true);
      }
      if(!cab){
        for(const s of [-1,1])box(view,mats.copper,p.x+s*1.58,2.67,p.z,.095,.095,3.6);
      }
    }
    for(const [i,lower] of [start,end].entries()){
      const lab=i?'B':'A',topCenter=room.toWorld(i?2.08:-2.08,-3.68),topPanel=room.toWorld(i?2.65:-1.51,-3.30);
      const topSpawn=room.toWorld(i?2.08:-2.08,-2.08),topAim=room.toWorld(0,.65);
      const angle=face(room.toWorld(0,1),room.toWorld(0,0));
      const cab=new THREE.Group();cab.position.set(topCenter.x,0,topCenter.z);cab.rotation.y=angle;scene.add(cab);
      box(cab,mats.dark,0,1.4,0,1.85,2.8,.12);
      box(cab,mats.metal,0,1.37,.074,1.55,2.50,.04);
      box(cab,mats.dark,0,1.37,.104,.045,2.49,.026);
      box(cab,green,0,2.33,.117,.26,.12,.026);
      sign(scene,'电梯 '+lab+' · B1','COLD STORAGE',room.toWorld(i?2.08:-2.08,-3.43),2.95,angle,1.7);
      const tp=new THREE.Group();tp.position.set(topPanel.x,0,topPanel.z);tp.rotation.y=angle;scene.add(tp);
      panel(tp,{x:0,z:0},amber);
      const lp={x:lower.x-.72,z:lower.z-1.42};
      panel(view,lp,green);
      sign(view,'电梯 '+lab+' · 返回','RETURN / LCZ',{x:lower.x,z:lower.z-1.78},2.4,0,2.1);
      control('facility',topPanel,'电梯 '+lab+' → 负一层冷藏储库',()=>ride(g,area,lower,i?at(4,4):at(1,0)));
      control(area,lp,'电梯 '+lab+' → 返回轻收容区',()=>ride(g,'facility',topSpawn,topAim));
    }
    const gateX=at(1,2).x+2,gateZ=at(1,2).z;
    system.gate=box(view,mats.dark,gateX,1.5,gateZ,.20,3,4,true);
    system.gateBox=solids.at(-1);
    for(const side of [-1,1]){
      const p={x:gateX+side*.75,z:gateZ+1.36};
      panel(view,p,amber);
      sign(view,'隔离闸','ISOLATION GATE',{x:p.x,z:p.z-.02},1.9,side*Math.PI/2,1.30);
      control(area,p,()=>system.gateOpen?'隔离闸已打开':'[E] 拉下隔离闸拉杆',()=>{
        if(system.gateOpen)return;
        system.gateOpen=g.storage939Gate=true;
        system.gate.visible=false;solids.splice(solids.indexOf(system.gateBox),1);
        S.audio.beepOk();g.msg('储库隔离闸已打开。','#7fbf6a');
      });
    }
    for(const [item,p,y] of loot)W.addPickup(item,p.x,y,p.z,area);
    const surfaceBait=room.toWorld(0,2.8);
    W.addPickup('meat',surfaceBait.x,.88,surfaceBait.z,'facility');
    S.AREA_FOG[area]={fog:0x171318,near:2,far:17,clear:0x171318,hemi:0xcba995,ground:0x4a282a,hi:.52};
    system.moved=[
      ['meat',room.toWorld(2.15,2.45),.52],['d939',room.toWorld(-2.6,-2.6),1],['firstaid',room.toWorld(2.6,2.6),1]
    ];
  };
  S.tickStorage939=function(g,dt){
    const w=g.world?.storage939;if(!w)return;
    if(g.storage939Gate&&!w.gateOpen){
      w.gateOpen=true;w.gate.visible=false;w.solids.splice(w.solids.indexOf(w.gateBox),1);
    }
    const r=w.ride;
    if(!r||g.dead){w.view.visible=g.area===area;return;}
    r.t-=dt;
    if(r.t>0)return;
    w.ride=null;g.transition=null;g.area=r.dest;g.lastCellKey='';
    Object.assign(g.player,r.p,{yaw:face(r.p,r.aim),pitch:0});
    w.view.visible=g.area===area;
    g.setFog(g.area);document.getElementById('fade').style.opacity='0';
    if(g.area===area){g.achv('a939');g.subtitle('负一层。蹲下减小脚步声，另一部电梯也可以返回。');}
  };
  function visible(boxes,a,b){return !boxes.some(q=>S.segmentHitsBox(a.x,a.z,b.x,b.z,q));}
  S.storage939LineClear=(g,a,b)=>visible(g.world.storage939.solids,a,b);
  function guardTarget(e,p,motion,boxes,gateOpen=false){
    const [pc,pr]=node(p.x,p.z), m=marker(pc,pr);
    if(m==='1'||m==='2')return null;
    const d=dist(e,p);
    const loud=S.nav.soundRange(motion), direct=visible(boxes,e,p);
    // Standing still or noisy motion blocked by racks does not reveal an exact player position.
    if(d<1.65&&direct)return p;
    if(d>=loud)return null;
    const path=route(...node(e.x,e.z),pc,pr,true,gateOpen);
    if(!path)return null;
    return direct || ((path.length-1)*span<=loud+2.1) ? p : null;
  }
  S.spawnStorage939=function(g,T){
    const boxes=g.world.storage939.solids;
    return patrol.map((home,i)=>{
      const mesh=S.models.build939(T),e={mesh,area,x:home.x,z:home.z,home,state:'patrol',t:0,cool:0,lastHeardTTL:0,nextMimic:12+i*4};
      mesh.visible=false;mesh.position.set(e.x,0,e.z);g.scene.add(mesh);
      e.update=dt=>{
        if(g.area!==area||g.state!=='play'||!g.breach){mesh.visible=false;return;}
        mesh.visible=true;e.t+=dt;e.cool=Math.max(0,e.cool-dt);
        const p=g.player, candidate=g.notarget?null:guardTarget(e,p,g.playerMotion,boxes,g.world.storage939.gateOpen);
        if(e.state==='patrol'&&e.t>=e.nextMimic){
          e.nextMimic=e.t+19+i*3;
          if(dist(e,p)<9&&visible(boxes,e,p))S.audio.whisper939(e.x,e.z);
        }
        const lure=g.world.nearby('pickups',e.x,e.z,area,1).find(o=>o.id==='meat'&&Math.abs(o.y0-.50)<.001&&!o.taken&&dist(o,e)<10&&visible(boxes,e,o));
        if(lure){
          e.state='investigate';e.target={x:lure.x,z:lure.z};e.lastHeardTTL=3.5;
          if(dist(e,lure)<1){lure.taken=true;lure.sprite.visible=false;e.target=null;e.lastHeardTTL=0;}
        }else if(candidate){
          if(e.state!=='chase'&&e.cool<=0){S.audio.roar939(e.x,e.z);e.cool=5;g.subtitle('脚步声暴露了你。SCP-939 正追过来。');}
          e.state='chase';e.target={x:p.x,z:p.z};e.lastHeardTTL=4.3;
        }else if(e.target){
          e.lastHeardTTL-=dt;
          if(e.lastHeardTTL<=0||dist(e,e.target)<.62){e.target=null;e.state='patrol';}
          else e.state='investigate';
        }
        const homeTarget=patrol[(Math.floor(e.t/15)+i)%patrol.length], target=e.target||homeTarget;
        const nodes=route(...node(e.x,e.z),...node(target.x,target.z),true,g.world.storage939.gateOpen);
        const clear=(a,b)=>!boxes.some(q=>S.segmentHitsBox(a.x,a.z,b.x,b.z,{x0:q.x0-.38,x1:q.x1+.38,z0:q.z0-.38,z1:q.z1+.38}));
        let waypoint;
        if(nodes&&nodes.length>1){
          // Turn at the current tile center rather than clipping a corner while chasing.
          waypoint=clear(e,nodes[1])?nodes[1]:nodes[0];
        }else if(nodes&&clear(e,target))waypoint=target;
        let moving=false;
        if(waypoint&&dist(e,waypoint)>.13){
          const d=dist(e,waypoint),s=Math.min(d,dt*(e.state==='chase'?(g.keter?4.5:4.1):e.state==='investigate'?2.6:1.28));
          const x=e.x+(waypoint.x-e.x)*s/d,z=e.z+(waypoint.z-e.z)*s/d;
          if(!boxes.some(b=>S.circleVsAabb(x,z,.38,b))){e.x=x;e.z=z;moving=true;mesh.rotation.y=face(waypoint,e);}
        }
        mesh.position.set(e.x,0,e.z);
        S.characters.gait(mesh,e.t,moving?.42:0,e.state==='chase');
        const tile=marker(...node(p.x,p.z));
        if(tile!=='1'&&tile!=='2'&&!g.god&&!g.notarget&&dist(e,p)<.98&&visible(boxes,e,p)){
          if(!e.atk){e.atk=.28;S.audio.roar939(e.x,e.z);}
          else if(e.atk>0){
            e.atk-=dt;
            if(e.atk<=0){e.atk=-1.30;g.damage(57,'d939');}
          }else e.atk=Math.min(0,e.atk+dt);
        }else if(e.atk){
          // Backing away from the swing before contact avoids the hit.
          e.atk=e.atk>0 ? -.54 : Math.min(0,e.atk+dt);
        }
      };
      return e;
    });
  };
  S.syncStorage939NPCs=g=>{
    if(!g.world.storage939)return;
    for(const e of g.npcs.extra?.p939||[]){
      const tile=marker(...node(e.x,e.z));
      // v1 saves from before B1 store these NPCs on the surface.
      if(!tile||tile==='x'||tile==='1'||tile==='2'){
        Object.assign(e,e.home,{t:0,state:'patrol',target:null,lastHeardTTL:0,cool:0});
        e.mesh.position.set(e.x,0,e.z);
      }
      e.mesh.visible=false;
    }
  };
  S.migrateStorage939Pickups=(g,recs)=>{
    const w=g.world.storage939;if(!w)return recs;
    return recs.map(o=>{
      if((o.area||'facility')!=='facility')return o;
      const i=w.moved.findIndex(([id,p,y])=>id===o.id&&dist(p,o)<.03&&Math.abs(y-o.y0)<.02);
      return i<0?o:{...o,...loot[i][1],y0:loot[i][2],area};
    });
  };
  S.storage939Plan={rows,at,start,end,route,guardTarget};
})(window.SCP);
