/* R4 "Dead Circuit": original deterministic single-sample instrument and effect bank. */
(function(root,factory){
  const bank=factory();
  if(typeof module==='object'&&module.exports) module.exports=bank;
  else root.SCP.soundbank=bank;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const tau=2*Math.PI;
  const specs={
    tile:{d:.30,f:107,decay:17,noise:.55,metal:.12,shape:'impact'},
    grate:{d:.44,f:118,decay:10,noise:.32,metal:.62,shape:'impact'},
    rubber:{d:.28,f:86,decay:16,noise:.38,metal:.03,shape:'impact'},
    bulkhead:{d:1.28,f:62,decay:5.5,noise:.38,metal:.55,shape:'motor'},
    motor:{d:.78,f:52,decay:7,noise:.24,metal:.42,shape:'motor'},
    latch:{d:.45,f:126,decay:12,noise:.25,metal:.7,shape:'impact'},
    swipe:{d:.43,f:698.46,decay:5,noise:.03,metal:.13,shape:'ok'},
    deny:{d:.49,f:171,decay:6,noise:.08,metal:.42,shape:'deny'},
    pickup:{d:.38,f:587.33,decay:7,noise:.13,metal:.14,shape:'ok'},
    circuit:{d:1.13,f:56,decay:7,noise:.51,metal:.33,shape:'circuit'},
    rail:{d:2.22,f:49,decay:5,noise:.56,metal:.53,shape:'motor'},
    static:{d:.76,f:75,decay:6,noise:.91,metal:.02,shape:'circuit'},
    breach:{d:1.6,f:154,decay:3.2,noise:.38,metal:.46,shape:'throat'},
    whistle:{d:1.32,f:260,decay:4.5,noise:.53,metal:.08,shape:'throat'},
    gunshot:{d:.43,f:124,decay:21,noise:1.44,metal:.13,shape:'shot'},
    fracture:{d:.61,f:68,decay:10,noise:.47,metal:.6,shape:'impact'},
    beacon:{d:.82,f:682,decay:4,noise:.04,metal:.19,shape:'deny'},
    scrape:{d:.82,f:117,decay:3,noise:.76,metal:.18,shape:'motor'},
    air:{d:4,f:51,decay:1.2,noise:.48,metal:.08,shape:'air'}
  };
  function render(name,sr=32000,variation=0){
    const q=specs[name]; if(!q) throw Error('Unknown sound: '+name);
    const data=new Float32Array(Math.round(sr*q.d));
    let rng=0x2901173 ^ ((variation+1)*1664525), low=0, high=0, phase=0, peak=0;
    for(let i=0;i<data.length;i++){
      const t=i/sr,u=t/q.d;
      rng=(Math.imul(rng,1664525)+1013904223)|0;
      const w=(rng>>>0)/2147483648-1;
      low+=(w-low)*(.032+q.metal*.08); high+=(w-high)*.56;
      let freq=q.f*(1+(variation-1)*.025), amp=Math.exp(-q.decay*t), motion=1;
      switch(q.shape){
      case 'shot':
        freq*=.61+1.5*Math.exp(-t*56);
        amp+=.095*Math.exp(-Math.abs(t-.087)*49)+.039*Math.exp(-Math.abs(t-.158)*35);
        break;
      case 'impact': freq*=.72+.48*Math.exp(-22*t); motion=.80+.20*Math.sin(100*t)**2; break;
      case 'motor': freq*=.86+(Math.sin(Math.PI*u)**1.4)*.72; amp=.65*Math.sin(Math.PI*u)**.6+.3*Math.exp(-15*t); motion=.55+.45*Math.sin(83*t)**2; break;
      case 'ok': freq*=u>.42?1.498:1; motion=u>.36&&u<.45?.12:1; break;
      case 'deny': freq*=u>.52?.72:1; motion=(u>.41&&u<.54)?.03:1; break;
      case 'circuit': freq*=1+2.2*u; motion=.3+.7*Math.sin((28+22*u)*t)**6; break;
      case 'throat': freq*=.68+ .46*Math.exp(-1.35*t)+.18*Math.sin(29*t); amp=.8*Math.sin(Math.PI*u)**.85; motion=.51+.49*Math.sin(44*t)**2; break;
      case 'air': freq*=.94+.06*Math.sin(t*1.7); amp=.82; motion=.63+.37*Math.sin(2.9*t)**2; break;
      }
      phase+=tau*freq/sr;
      const env=Math.min(1,t/.009)*Math.min(1,(q.d-t)/.039)*amp*motion;
      const ring=Math.sin(phase*1.731)*.53+Math.sin(phase*3.163)*.33+Math.sin(phase*6.03)*.14;
      const n=.63*low+.32*(high-low)+.05*w;
      const sample=env*(Math.sin(phase)*.29 + Math.sin(phase*.503)*.13+q.metal*ring+q.noise*n);
      data[i]=sample; peak=Math.max(peak,Math.abs(sample));
    }
    const trim=.81/Math.max(.001,peak);
    for(let i=0;i<data.length;i++) data[i]*=trim;
    return data;
  }
  return Object.freeze({names:Object.keys(specs),render});
});
