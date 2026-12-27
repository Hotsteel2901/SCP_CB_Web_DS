window.SCP=window.SCP||{};
(function(S){
  const TINT={LCZ:0xffe3ae,CPA:0xff8c52,HCZ:0x9bbfee,CPB:0xec83fc,EZ:0xc4e7d6,GATE:0xd8e6f5};
  const BUDGET={minimal:2,low:4,medium:6,high:9,ultra:12};
  S.facilityLights=function(g){
    const fixtures=g.world.lights, count=BUDGET[S.fx.quality]||6;
    const slots=Array.from({length:count},()=>new THREE.PointLight(0xffffff,0,12,1.6));
    slots.forEach(l=>g.scene.add(l));
    // Index each static fixture into every bin its attenuation radius touches.
    const bins=new Map(), selected=[], target=[];
    for(const f of fixtures){
      const radius=f.dist+1.4;
      for(let x=Math.floor((f.x-radius)/16);x<=Math.floor((f.x+radius)/16);x++){
        for(let z=Math.floor((f.z-radius)/16);z<=Math.floor((f.z+radius)/16);z++){
          const key=x+':'+z;
          if(!bins.has(key))bins.set(key,[]);
          bins.get(key).push({f,score:0});
        }
      }
    }
    let age=0;
    return {count, update(dt){
      age-=dt;
      if(age<=0){
        age=0.18; selected.length=0;
        const bin=Math.floor(g.player.x/16)+':'+Math.floor(g.player.z/16);
        for(const candidate of bins.get(bin)||[]){
          const f=candidate.f;
          const d=Math.hypot(f.x-g.player.x,f.z-g.player.z);
          if(d<f.dist+1.4){
            candidate.score=d-f.intensity*2;
            selected.push(candidate);
          }
        }
        selected.sort((a,b)=>a.score-b.score);
        for(let i=0;i<count;i++){
          const f=selected[i]?.f;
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
