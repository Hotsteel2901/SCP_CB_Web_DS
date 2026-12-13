window.SCP=window.SCP||{};
(function(S){
 'use strict';
 const cell=(layout,x,z)=>layout.get(S.colOf(x),S.rowOf(z));
 S.nav=Object.freeze({
   cell,
   roomWaypoint(g,n,x,z,dt,doorPass){
     const from=cell(g.layout,n.x,n.z),to=cell(g.layout,x,z);
     if(!from||!to) return null;
     if(from===to){n.route=null;return {x,z};}
     const dest=S.key(to.c,to.r);
     n.routeTime=(n.routeTime||0)-dt;
     if(n.routeTime<=0 || n.routeTo!==dest){
       n.route=S.findPath(g.layout,from,to,doorPass);
       n.routeTo=dest;n.routeTime=.48;
     }
     if(!n.route) return null;
     const i=n.route.indexOf(from);
     if(i<0 || !n.route[i+1]){n.routeTime=0;return null;}
     const next=n.route[i+1], dd=Object.keys(S.DIRS).find(k=>from.c+S.DIRS[k].dc===next.c&&from.r+S.DIRS[k].dr===next.r);
     const door=from.doors[dd];
     if(door&&!doorPass(door)){n.routeTime=0;return null;}
     const a={x:S.worldX(from.c),z:S.worldZ(from.r)},b={x:S.worldX(next.c),z:S.worldZ(next.r)};
     // Avoid slicing the blocking corner when approaching a doorway at an angle.
     if(Math.abs(a.x-b.x)>1&&Math.abs(n.z-a.z)>.72) return {x:n.x,z:a.z};
     if(Math.abs(a.z-b.z)>1&&Math.abs(n.x-a.x)>.72) return {x:a.x,z:n.z};
     return b;
   },
   faceVisible(g,n,x,z){
     const d=Math.hypot(x-n.x,z-n.z);
     if(d<.005) return true;
     return ((x-n.x)*Math.sin(n.yaw)+(z-n.z)*Math.cos(n.yaw))/d > .12;
   },
   soundRange(motion) { return motion==='sprint'?26:motion==='walk'?13:motion==='crouch'?5.5:0; },
   passOpen: d=>d.broken||d.amount>=.7
 });
})(window.SCP);
