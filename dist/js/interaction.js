// Share the actual aiming and priority rules with the physical access tests.
(function(S){
  // Keep dropped keycards on this side of panels and thin partitions.
  // A free endpoint alone does not mean the intervening path is clear.
  S.dropPosition=function(g){
    const p=g.player, x=p.x-1.1*Math.sin(p.yaw), z=p.z-1.1*Math.cos(p.yaw);
    const boxes=g.world.collidersNear(x,z,g.area);
    const blocked=boxes.some(b=>S.circleVsAabb(x,z,.18,b)||
      S.rayBox3(p.x,.5,p.z,x,.5,z,{...b,x0:b.x0-.18,x1:b.x1+.18,z0:b.z0-.18,z1:b.z1+.18,y0:0,y1:1}));
    return blocked||g.area==='facility'&&!S.losClear(g.layout,p.x,p.z,x,z,.7)
      ?{x:p.x,z:p.z}:{x,z};
  };
  S.selectInteraction = function(G){
    let best = null, bestD = 99;
    const p = G.player;
    // Keyboard, pointer and touch can arrive after a look event but before the next
    // simulation tick. Use the current view and never gate interaction on stale HUD state.
    const lx=-Math.sin(p.yaw),lz=-Math.cos(p.yaw);
    function aim(x,z,r,threshold) {
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
      const dot=d>1e-6?(dx*lx+dz*lz)/d:1;
      return d>r||(d>.6&&dot<threshold)?Infinity:d+(1-dot)*.82;
    }
    for (const it of G.world.nearby('interact',p.x,p.z,G.area)) {
      if ((it.area||'facility')!==G.area || it.disabled?.()) continue;
      let score=Infinity;
      if(it.readers){
        const door=it.door, signed=door.horiz?p.z-door.z:p.x-door.x;
        const lateral=door.horiz?p.x-door.x:p.z-door.z;
        // The two physical panels share the same lock. Only the approached face
        // is selectable; the aperture remains a forgiving target on touch.
        const reader=it.readers[signed<0?0:1];
        const normalLook=door.horiz?lz:lx;
        if(Math.abs(lateral)<1.76&&normalLook*signed<0)
          score=aim(it.x,it.z,it.r,.55);
        if (S.losClear(G.layout,p.x,p.z,reader.x,reader.z,.7))
          score=Math.min(score,aim(reader.x,reader.z,2.35,.62));
      }else{
        if(G.area==='facility'&&!S.losClear(G.layout,p.x,p.z,it.x,it.z,.7))continue;
        score=aim(it.x,it.z,it.r||2,.55);
      }
      if(score<bestD){bestD=score;best={type:'obj',it};}
    }
    for (const pk of G.world.nearby('pickups',p.x,p.z,G.area)) {
      if (pk.taken || pk.area !== G.area || S.r6SidePickupBlocked?.(G,pk)) continue;
      const score=aim(pk.x,pk.z,2,.5);
      if(score>=bestD)continue;
      if(G.area==='facility'&&!S.losClear(G.layout,p.x,p.z,pk.x,pk.z,.7))continue;
      bestD=score;best={type:'pickup',pk};
    }
    return best;
  };
})(window.SCP);
