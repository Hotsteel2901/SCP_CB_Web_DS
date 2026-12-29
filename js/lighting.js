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
    const owners=Array(count).fill(null);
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
            // Skip spill from unrelated rooms. Retain lamps visible through
            // open doors and favour stable assignments at a cell boundary.
            if(g.area==='facility'&&!S.losClear(g.layout,g.player.x,g.player.z,f.x,f.z,.45))continue;
            candidate.score=d-f.intensity*2-(owners.includes(f)?.7:0);
            selected.push(candidate);
          }
        }
        selected.sort((a,b)=>a.score-b.score);
        selected.length=Math.min(count,selected.length);
        for(let i=0;i<count;i++){
          if(!selected.some(entry=>entry.f===owners[i])){
            owners[i]=null;
            target[i]=0;
          }
        }
        for(const {f} of selected){
          if(owners.includes(f))continue;
          const i=owners.indexOf(null),l=slots[i];
          owners[i]=f;
          l.intensity=0;
          l.position.set(f.x,f.y,f.z);
          l.color.setHex(f.color||TINT[f.zone]||0xffffff);
          l.distance=f.dist;
          target[i]=Math.min(1.4,f.intensity)*1.34;
        }
      }
      const interrupted=g.area==='facility'&&g.lightsOut>0;
      const gentle=document.body.classList.contains('reduced-flash');
      const drop=interrupted?(gentle?0.53:0.14+0.015*Math.sin(g.time*16)):1;
      for(let i=0;i<count;i++) slots[i].intensity+=((target[i]||0)*drop-slots[i].intensity)*Math.min(1,dt*8);
    }};
  };
})(window.SCP);
