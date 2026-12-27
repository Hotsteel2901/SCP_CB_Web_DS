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
 S.nav=Object.freeze({
   cell,
   roomWaypoint(g,n,x,z,dt,doorPass=passOpen){
     const from=cell(g.layout,n.x,n.z),to=cell(g.layout,x,z);
     if(!from || !to || from===to){
       n.route=null;
       n.routeTime=0;
       failures.delete(n);
       return from && to ? {x,z} : null;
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
     // Avoid slicing the blocking corner when approaching a doorway at an angle.
     if(Math.abs(a.x-b.x)>1&&Math.abs(n.z-a.z)>.72) return {x:n.x,z:a.z};
     if(Math.abs(a.z-b.z)>1&&Math.abs(n.x-a.x)>.72) return {x:a.x,z:n.z};
     return b;
   },
   faceVisible(g,n,x,z){
     const d=Math.hypot(x-n.x,z-n.z);
     if(d<.005) return true;
     return ((x-n.x)*Math.sin(n.yaw)+(z-n.z)*Math.cos(n.yaw))/d > 0;
   },
   soundRange(motion) { return motion==='sprint'?26:motion==='walk'?13:motion==='crouch'?5.5:0; },
   passOpen
 });
})(window.SCP);
