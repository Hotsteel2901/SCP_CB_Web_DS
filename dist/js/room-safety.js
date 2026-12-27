// Room-local tests shared by the player events. Coordinates are transformed by
// the room's authored entrance, including on north/east/west-facing seeds.
window.SCP = window.SCP || {};
(function(S){
  'use strict';
  const local=(room,x,z)=>{
    const u=room.toWorld(1,0),v=room.toWorld(0,1),dx=x-room.cx,dz=z-room.cz;
    return {x:dx*(u.x-room.cx)+dz*(u.z-room.cz),z:dx*(v.x-room.cx)+dz*(v.z-room.cz)};
  };
  function inRoom(g,r){
    return g.area==='facility' && r && g.layout.get(S.colOf(g.player.x),S.rowOf(g.player.z))===r.cell;
  }
  // The display is on the front of the cabinet; looking at its rear panel
  // or seeing it through a wall is not watching a contaminated video feed.
  function watchesFeed(g,r){
    if(!inRoom(g,r)||g.dead||g.blinking)return false;
    const p=local(r,g.player.x,g.player.z);if(p.z>2.58)return false;
    const q=r.toWorld(3,2.58),dx=q.x-g.player.x,dz=q.z-g.player.z,dy=1.7-(g.camera.position.y||1.62);
    const d=Math.hypot(dx,dy,dz);if(d<.02||d>3.8)return false;
    const dir=g.lookDir;
    const pitch=g.player.pitch||0;
    return ((dir.x*dx+dir.z*dz)*Math.cos(pitch)+Math.sin(pitch)*dy)/d>.958 && g.canSeePoint(q.x,q.z,1.7);
  }
  function updateFeed(g,dt){
    const before=g.coffinExposure||0;
    const watching=watchesFeed(g,g.world.rooms.coffin);
    const protectedEyes=g.worn.scp714 || g.worn.scp148;
    const next=watching&&!protectedEyes?before+dt:Math.max(0,before-2.5*dt);
    g.coffinExposure=next;
    if(before<.65&&next>=.65){g.achv('a895');g.subtitle('监控画面里多出了一张脸。移开视线！');}
    if(before<2.1&&next>=2.1){S.audio.sting372();g.msg('SCP-895：别再看屏幕','#d97d6c');}
    if(next>=4&&!g.god)g.die('d895');
  }
  // Teleport only between checked positions within the same corridor. Turning
  // a camera at the doorway must not activate a loop or strand the player.
  function updateLoop(g,ev){
    const r=g.world.rooms.recursive;
    if(!inRoom(g,r)){ev.armed=true;return;}
    const p=local(r,g.player.x,g.player.z);
    if(p.z>-.7){ev.armed=true;return;}
    if(ev.armed===false||p.z>-2.65||Math.abs(p.x)>1.45||!['walk','sprint','crouch'].includes(g.playerMotion))return;
    const zAxis=r.toWorld(0,1),dir=g.lookDir;
    if(dir.x*(zAxis.x-r.cx)+dir.z*(zAxis.z-r.cz)>-.45)return;
    for(const x of [p.x,0,-.75,.75]){
      const target=r.toWorld(x,2.2);
      if(!g.world.isWalkable(target.x,target.z,.33))continue;
      Object.assign(g.player,target);ev.armed=false;ev.loops=(ev.loops||0)+1;
      g.achv('a970');S.audio.flicker();g.subtitle(ev.loops<3?'走廊尽头又变回了入口。':'第三圈了。转身，入口就在身后。');return;
    }
  }
  // Original, low-cost cafeteria actor: the eyes track the observer while
  // the yarn rotates independently. It is NOT the decorative rubber duck.
  S.create066=function(g,move){
    const root=new THREE.Group(),yarn=new THREE.Group(),gaze=new THREE.Group();
    const red=new THREE.MeshLambertMaterial({color:0x952f29}),dark=new THREE.MeshLambertMaterial({color:0x51221f});
    root.add(yarn,gaze);
    const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.31,1),dark);
    ball.scale.set(1.08,.90,1);yarn.add(ball);
    const strand=new THREE.TorusGeometry(.303,.029,5,15);
    for(let i=0;i<8;i++){
      const loop=new THREE.Mesh(strand,i%3?red:dark);
      loop.rotation.set(i*.77,i*1.91,i*.4);yarn.add(loop);
    }
    const ivory=new THREE.MeshLambertMaterial({color:0xe9ddc8}),pupil=new THREE.MeshBasicMaterial({color:0x251813});
    const eyeGeo=new THREE.SphereGeometry(.077,8,5),dotGeo=new THREE.SphereGeometry(.029,6,4);
    for(const [x,y,z] of [[-.11,.08,.245],[.092,.13,.245],[.19,-.018,.205]]){
      const eye=new THREE.Mesh(eyeGeo,ivory),dot=new THREE.Mesh(dotGeo,pupil);
      eye.position.set(x,y,z);dot.position.set(x,y,z+.061);gaze.add(eye,dot);
    }
    const r=g.world.rooms.cafeteria,pos=r.toWorld(.35,-.15);
    const e={mesh:root,x:pos.x,z:pos.z,state:'idle',cool:0,t:0,hit:0};
    root.position.set(e.x,.34,e.z);g.scene.add(root);
    e.update=function(dt){
      const d=Math.hypot(g.player.x-e.x,g.player.z-e.z);
      root.visible=g.area==='facility'&&g.state==='play'&&g.breach&&d<22;
      if(!root.visible)return;
      e.cool=Math.max(0,e.cool-dt);e.t+=dt;
      const sees=d<8&&g.canSeePoint(e.x,e.z,.42);
      if(sees)gaze.rotation.y=Math.atan2(g.player.x-e.x,g.player.z-e.z);
      if(e.state==='idle'&&sees&&d<3.1&&e.cool===0){
        e.state='roll';e.t=0;e.target={x:g.player.x,z:g.player.z};
      }
      if(e.state==='roll'){
        if(!e.target)e.target={x:g.player.x,z:g.player.z};
        const moved=move(e,e.target.x,e.target.z,1.45,dt,.24);yarn.rotation.x+=moved*3;
        if(e.t>.52&&d<2.5&&sees){
          e.hit++;e.t=0;e.state='retreat';
          if(e.hit%3===1){S.audio.sample('breach',.16,e.x,e.z);g.subtitle('脚下的线团忽然发出刺耳的响声。');}
          else if(e.hit%3===2){
            const door=Object.values(r.cell.doors).find(q=>q&&!q.broken&&!q.locked&&!q.checkpoint&&!q.level&&!q.open);
            if(door)g.setDoor(door,true);S.audio.sample('whistle',.13,e.x,e.z);g.subtitle('门边响起一声咔哒，线团从桌底滚走。');
          }else{S.audio.flicker();g.subtitle('灯管闪了两下。那几只眼睛还在看你。');}
        }else if(e.t>2||!sees){e.state='retreat';e.t=0;}
      }
      if(e.state==='retreat'){
        const home=r.toWorld(.35,-.15);const moved=move(e,home.x,home.z,1.65,dt,.24);yarn.rotation.x-=moved*3;
        if(Math.hypot(e.x-home.x,e.z-home.z)<.15||e.t>3){e.state='idle';e.cool=12;e.t=0;e.target=null;}
      }
      root.position.set(e.x,.34,e.z);
    };
    return e;
  };
  S.roomSafety=Object.freeze({local,inRoom,watchesFeed,updateFeed,updateLoop});
})(window.SCP);
