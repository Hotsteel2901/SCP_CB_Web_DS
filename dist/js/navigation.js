window.SCP=window.SCP||{};
(function(S){
 'use strict';
 const cell=(layout,x,z)=>layout.get(S.colOf(x),S.rowOf(z));
 const passOpen = d => d.broken || d.amount >= .7;
 // Keep failed-search frontiers out of NPC data and save snapshots. Retry an
 // unreachable target immediately if a previously blocked door opens.
 const failures = new WeakMap();
 function validRoute(route, start, pass) {
   if (start < 0 || start + 1 >= route.length) return false;
   for (let j = start; j + 1 < route.length; j++) {
     const a = route[j], b = route[j + 1];
     const side = b.c > a.c ? 'e' : b.c < a.c ? 'w' : b.r > a.r ? 'n' : 's';
     if (!S.canTraverse(a, side, b, pass)) return false;
   }
   return true;
 }
 // The room graph knows which doors an actor may use. Within one room, follow
 // a swept disc around solid furniture; don't steer through the next room's
 // centre, which can itself be inside a table. Never modify physics colliders.
 const localPaths = new WeakMap();
 const step=.125, width=Math.round(S.CELL/step)+1, count=width*width;
 const blocked=new Uint8Array(count), queue=new Uint16Array(count), parent=new Int16Array(count);
 const offsets=[-1,1,-width,width];

 function clear(boxes,skip,x,z,tx,tz,radius){
   const dx=tx-x,dz=tz-z;
   const x0=Math.min(x,tx)-radius, x1=Math.max(x,tx)+radius;
   const z0=Math.min(z,tz)-radius, z1=Math.max(z,tz)+radius;
   for(const b of boxes){
     if(b===skip||b.x1<x0||b.x0>x1||b.z1<z0||b.z0>z1)continue;
     // Test the two side strips and four rounded corners of the inflated box.
     // A small margin lets a disc already resting against a face slide along it.
     const r=radius-.0001;
     let a=0,h=1;
     if(dx){
       const near=(b.x0-x)/dx,far=(b.x1-x)/dx;
       a=Math.max(a,Math.min(near,far));h=Math.min(h,Math.max(near,far));
     } else if(x<b.x0||x>b.x1)a=2;
     if(a<=h&&Math.max(z+a*dz,z+h*dz)>b.z0-r&&Math.min(z+a*dz,z+h*dz)<b.z1+r)return false;
     a=0;h=1;
     if(dz){
       const near=(b.z0-z)/dz,far=(b.z1-z)/dz;
       a=Math.max(a,Math.min(near,far));h=Math.min(h,Math.max(near,far));
     } else if(z<b.z0||z>b.z1)a=2;
     if(a<=h&&Math.max(x+a*dx,x+h*dx)>b.x0-r&&Math.min(x+a*dx,x+h*dx)<b.x1+r)return false;
     const length2=dx*dx+dz*dz;
     for(let i=0;i<4;i++){
       const u=(i&1?b.x0:b.x1)-x, v=(i&2?b.z0:b.z1)-z;
       const t=length2?Math.max(0,Math.min(1,(u*dx+v*dz)/length2)):0;
       if((u-dx*t)**2+(v-dz*t)**2<r*r)return false;
     }
   }
   return true;
 }

 // Bounded, single-room flood. Inflate only during planning; the live mover
 // still handles door opening, collision resolution and movement speed.
 function detour(room,n,goal,boxes,skip,radius){
   const left=S.worldX(room.c)-S.CELL/2, top=S.worldZ(room.r)-S.CELL/2;
   const gx=i=>left+(i%width)*step, gz=i=>top+Math.floor(i/width)*step;
   blocked.fill(0);
   for(const b of boxes){
     if(b===skip)continue;
     const x0=Math.max(0,Math.ceil((b.x0-radius-left)/step));
     const x1=Math.min(width-1,Math.floor((b.x1+radius-left)/step));
     if(x1<x0)continue;
     const z0=Math.max(0,Math.ceil((b.z0-radius-top)/step));
     const z1=Math.min(width-1,Math.floor((b.z1+radius-top)/step));
     for(let z=z0;z<=z1;z++)blocked.fill(1,z*width+x0,z*width+x1+1);
   }
   let size=0;
   for(let i=0;i<count;i++){
     if(blocked[i]||Math.abs(gx(i)-n.x)>.4||Math.abs(gz(i)-n.z)>.4)continue;
     if(!clear(boxes,skip,n.x,n.z,gx(i),gz(i),radius))continue;
     queue[size++]=i;parent[i]=-1;blocked[i]=1;
   }
   for(let head=0;head<size;head++){
     const i=queue[head];
     if(Math.abs(gx(i)-goal.x)<.8&&Math.abs(gz(i)-goal.z)<.8&&
        clear(boxes,skip,gx(i),gz(i),goal.x,goal.z,radius)){
       const path=[];
       for(let k=i;k!==-1;k=parent[k])path.push({x:gx(k),z:gz(k)});
       return path;
     }
     for(const delta of offsets){
       const j=i+delta;
       if(j<0||j>=count||blocked[j]||Math.abs(i%width-j%width)>1)continue;
       queue[size++]=j;parent[j]=i;blocked[j]=1;
     }
   }
   return null;
 }

 function steer(g,n,room,goal,door,dt){
   const boxes=g.world.collidersNear(n.x,n.z,'facility');
   const skip=door?.aabb;
   const extra=g.npcs?.extra;
   // Match the radii passed to resolveCircle by the movement controllers.
   let radius=.34;
   if(n===g.npcs?.p096)radius=.29;
   else if(extra?.p966?.includes(n))radius=.32;
   else if(extra?.p939?.includes(n))radius=.39;
   const visible=p=>clear(boxes,skip,n.x,n.z,p.x,p.z,radius);
   if(visible(goal)){localPaths.delete(n);return goal;}
   // A moving door or a legacy saved position may leave a disc slightly
   // embedded. Ask the regular resolver for a safe direction to separate.
   if(!visible(n)){
     localPaths.delete(n);
     const out=S.resolveCircle(n.x,n.z,radius,boxes);
     if(Math.hypot(out.x-n.x,out.z-n.z)<=radius+.001&&
       !boxes.some(b=>S.circleVsAabb(out.x,out.z,radius-.0001,b)))return out;
     return null;
   }
   let cache=localPaths.get(n);
   if(cache&&cache.room===room&&cache.door===door&&
      Math.hypot(cache.goal.x-goal.x,cache.goal.z-goal.z)<.55&&(cache.ttl-=dt)>0){
     if(!cache.path)return null;
     if(cache.next&&Math.hypot(cache.next.x-n.x,cache.next.z-n.z)>.055){
       if(visible(cache.next))return cache.next;
       cache=null;
     }
   }else cache=null;
   // The path is goal-first. Drop traversed nodes so an obstacle appearing
   // mid-step cannot make the actor turn back toward an old waypoint.
   function advance(path){
     for(let i=0;i<path.length;i++){
       const p=path[i];
       if(Math.hypot(p.x-n.x,p.z-n.z)>.055&&visible(p)){
         path.length=i;
         return p;
       }
     }
     return null;
   }
   if(cache){
     cache.next=advance(cache.path);
     if(cache.next)return cache.next;
   }
   const path=detour(room,n,goal,boxes,skip,radius);
   cache={room,door,goal,ttl:.45,path,next:path&&advance(path)};
   localPaths.set(n,cache);
   return cache.next;
 }
 S.nav=Object.freeze({
   cell,
   roomWaypoint(g,n,x,z,dt,doorPass=passOpen){
     const from=cell(g.layout,n.x,n.z),to=cell(g.layout,x,z);
     if(!from || !to || from===to){
       n.route=null;
       n.routeTime=0;
       failures.delete(n);
       if(!from||!to)return null;
       return g.world?.collidersNear ? steer(g,n,from,{x,z},null,dt) : {x,z};
     }
     const dest=S.key(to.c,to.r);
     n.routeTime=(n.routeTime||0)-dt;
     let i = n.route ? n.route.indexOf(from) : -1;
     if(n.routeTime>0 && n.routeTo===dest && !n.route){
       const failed=failures.get(n);
       if(failed?.from===from && !failed.blocked.some(doorPass)) return null;
     }
     if(n.routeTime<=0 || n.routeTo!==dest || !n.route || !validRoute(n.route,i,doorPass)){
       const blocked=[];
       n.route=S.findPath(g.layout,from,to,d=>{
         if(doorPass(d)) return true;
         blocked.push(d);
         return false;
       });
       n.routeTo=dest;n.routeTime=.48;
       if(!n.route){
         failures.set(n,{from,blocked});
         return null;
       }
       failures.delete(n);
       i=0;
     }
     const next=n.route[i+1];
     const a={x:S.worldX(from.c),z:S.worldZ(from.r)},b={x:S.worldX(next.c),z:S.worldZ(next.r)};
     if(g.world?.collidersNear){
       const side=next.c>from.c?'e':next.c<from.c?'w':next.r>from.r?'n':'s';
       // The pass predicate authorizes approaching this one door only.
       // The actual panel remains solid until its opener has run.
       const portal={x:a.x+(b.x-a.x)*.56,z:a.z+(b.z-a.z)*.56};
       return steer(g,n,from,portal,from.doors[side],dt);
     }
     // Avoid slicing the blocking corner when approaching a doorway at an angle.
     if(Math.abs(a.x-b.x)>1&&Math.abs(n.z-a.z)>.72) return {x:n.x,z:a.z};
     if(Math.abs(a.z-b.z)>1&&Math.abs(n.x-a.x)>.72) return {x:a.x,z:n.z};
     return b;
   },
   faceVisible(g,n,x,z){
     const head=n.mesh.userData.head;
     if(!head||!n.mesh.visible||g.blinking||g.notarget)return false;
     // Sample the actual seated rig. The neck and shoulders are not face targets.
     head.updateWorldMatrix(true,false);
     const point=n.faceWorld||(n.faceWorld=new THREE.Vector3());
     const normal=n.faceNormal||(n.faceNormal=new THREE.Vector3());
     const screen=n.faceScreen||(n.faceScreen=new THREE.Vector3());
     point.set(0,.018,.142).applyMatrix4(head.matrixWorld);
     normal.set(0,0,1).transformDirection(head.matrixWorld);
     const dx=x-point.x,dz=z-point.z,dy=g.camera.position.y-point.y;
     if(dx*normal.x+dz*normal.z<.71*Math.hypot(dx,dz)*Math.hypot(normal.x,normal.z)||
        dx*normal.x+dy*normal.y+dz*normal.z<.46*Math.hypot(dx,dy,dz))return false;
     g.camera.updateMatrixWorld();
     screen.copy(point).project(g.camera);
     if(Math.abs(screen.x)>.50||Math.abs(screen.y)>.58||screen.z< -1||screen.z>1)return false;
     for(let i=-1;i<=1;i++){
       point.set(i*.057,i?.018:-.084,.143).applyMatrix4(head.matrixWorld);
       if(!g.pointInView(point)||!g.canSeePoint(point.x,point.z,point.y))return false;
     }
     return true;
   },
   soundRange(motion) { return motion==='sprint'?26:motion==='walk'?13:motion==='crouch'?5.5:0; },
   passOpen
 });
})(window.SCP);
