window.SCP=window.SCP||{};
(function(S){
  const TINT={LCZ:0xffe3ae,CPA:0xff8c52,HCZ:0x9bbfee,CPB:0xec83fc,EZ:0xc4e7d6,GATE:0xd8e6f5};
  const BUDGET={low:4,medium:6,high:9};
  S.facilityLights=function(g){
    const fixtures=g.world.lights, count=BUDGET[S.fx.quality]||6;
    const slots=Array.from({length:count},()=>new THREE.PointLight(0xffffff,0,12,1.6));
    slots.forEach(l=>g.scene.add(l));
    const selected=[],target=[];
    let age=0;
    return {count, update(dt){
      age-=dt;
      if(age<=0){
        age=0.18; selected.length=0;
        for(const f of fixtures){
          const d=Math.hypot(f.x-g.player.x,f.z-g.player.z);
          if(d<f.dist+1.4) selected.push([d-f.intensity*2,f]);
        }
        selected.sort((a,b)=>a[0]-b[0]);
        for(let i=0;i<count;i++){
          const f=selected[i]?.[1];
          const l=slots[i]; target[i]=0;
          if(!f) continue;
          l.position.set(f.x,f.y,f.z);l.color.setHex(f.color||TINT[f.zone]||0xffffff);
          l.distance=f.dist;
          target[i]=Math.min(1.4,f.intensity)*1.28;
        }
      }
      const interrupted=g.area==='facility'&&g.lightsOut>0;
      const gentle=document.body.classList.contains('reduced-flash');
      const drop=interrupted?(gentle?0.53:0.14+0.015*Math.sin(g.time*16)):1;
      for(let i=0;i<count;i++) slots[i].intensity+=((target[i]||0)*drop-slots[i].intensity)*Math.min(1,dt*8);
    }};
  };
})(window.SCP);
