/* Dead Circuit R5 character workshop. All maps drawn here; no external fetches.
   Forward +Z. Existing swing pivots and visual heights remain engine-facing. */
window.SCP=window.SCP||{};
(function(S){
'use strict';
const H={}, baseGeo=new Map(), materials=new Map(), tau=Math.PI*2;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// Share procedural variants across actors. Keep animation pivots and materials intact.
const variants=new WeakMap();
function geometry(key,build){
 if(!baseGeo.has(key)){
   const geo=build(0);
   baseGeo.set(key,geo);
   if(build.length)variants.set(geo,{build,levels:[geo]});
 }
 return baseGeo.get(key);
}
function atLevel(geo,level){
 const set=variants.get(geo);
 if(!set)return geo;
 return set.levels[level]||(set.levels[level]=set.build(level));
}
// Preserve vertex sharing inside each tessellated component. The scenery
// merger expands indices for arbitrary source meshes, but every actor part
// here has UVs and normals and can be kept indexed through the batch.
function merge(parts,level){
 const pieces=parts.map(p=>({geo:atLevel(p.geo,level),matrix:p.matrix}));
 let vertices=0,count=0;
 for(const {geo} of pieces){
   vertices+=geo.attributes.position.count;
   count+=(geo.index||geo.attributes.position).count;
 }
 if(vertices>65535)return S.mergeGeos(pieces);
 const index=new Uint16Array(count),positions=new Float32Array(vertices*3);
 const normals=new Float32Array(vertices*3),uvs=new Float32Array(vertices*2);
 const v=V(0,0,0), normal=new THREE.Matrix3();
 let start=0,cursor=0;
 for(const {geo,matrix} of pieces){
   const {position,normal:n,uv}=geo.attributes;
   normal.getNormalMatrix(matrix);
   for(let i=0;i<position.count;i++){
     v.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(positions,(start+i)*3);
     v.fromBufferAttribute(n,i).applyNormalMatrix(normal).toArray(normals,(start+i)*3);
   }
   if(uv)uvs.set(uv.array,start*2);
   const N=(geo.index||position).count;
   for(let i=0;i<N;i++)index[cursor++]=start+(geo.index?geo.index.getX(i):i);
   start+=position.count;
 }
 const result=new THREE.BufferGeometry();
 result.setIndex(new THREE.BufferAttribute(index,1));
 result.setAttribute('position',new THREE.BufferAttribute(positions,3));
 result.setAttribute('normal',new THREE.BufferAttribute(normals,3));
 result.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
 result.computeBoundingSphere();
 return result;
}
function random(seed){let x=5381;for(const c of seed)x=(x*33+c.charCodeAt(0))>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};}
function map(name,kind){
 const c=document.createElement('canvas');c.width=c.height=128;
 const x=c.getContext('2d');if(!x)return null;
 const r=random(name), pix=x.createImageData(128,128);
 for(let y=0;y<128;y++)for(let u=0;u<128;u++){
   const i=(y*128+u)*4, weave=kind==='cloth'?((y%3===0?13:0)+(u%4===0?11:0)):0;
   const n=238-weave-r()*((kind==='stone'||kind==='hide')?49:18)-18*(.5+.5*Math.sin(y*.16+Math.sin(u*.15)*1.5));
   pix.data[i]=n;pix.data[i+1]=n;pix.data[i+2]=n;pix.data[i+3]=255;
 }
 x.putImageData(pix,0,0);
 if(kind==='stone'||kind==='bone'||kind==='hide'||kind==='ceramic'){
   const stone=kind==='stone', seams=stone?19:kind==='hide'?12:kind==='ceramic'?8:11;
   for(let j=0;j<seams;j++){
      let u=r()*128,y=r()*128;
      x.strokeStyle='rgba(32,27,25,'+(stone?.62:.28)+')';x.lineWidth=stone?(1+r()*1.5):.85;x.beginPath();x.moveTo(u,y);
      for(let q=0;q<4;q++){u+=(r()-.5)*15;y+=(r()-.22)*16;x.lineTo(u,y);}
      x.stroke();
      if(stone){
       x.fillStyle='rgba(80,78,72,.37)';x.fillRect(u,y,1+r()*3,1+r()*3);
      }
   }
 }
 if(kind==='cloth'||kind==='gear')for(let j=0;j<40;j++){
   x.fillStyle='rgba(255,255,239,.13)';x.fillRect(r()*128,r()*128,1+r()*5,1+r()*3);
 }
 const t=new THREE.CanvasTexture(c);
 t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=2;
 return t;
}
const config={
 quarantine:[0xb8a358,'cloth',.82,.03], qTape:[0xd6bf82,'gear',.61,.09], respirator:[0x344347,'gear',.49,.19],
 steel:[0x637b80,'gear',.48,.52], liner:[0x26373c,'cloth',.91,.02], sole:[0x201f24,'gear',.77,.08], glove:[0x2c3438,'cloth',.85,.03],
 sec:[0x15283d,'cloth',.89,.035], secPanel:[0x284057,'gear',.64,.19], secVest:[0x17242e,'gear',.78,.12], secSign:[0x4fbbde,'gear',.75,.08],
 mtf:[0x394732,'cloth',.93,.03], mtfPanel:[0x556148,'gear',.69,.12], mtfVest:[0x292e26,'gear',.71,.14], mtfSign:[0xb9cb87,'gear',.76,.04],
 chaos:[0x44313c,'cloth',.91,.02], chaosPanel:[0x634936,'gear',.75,.13], chaosVest:[0x3d3138,'gear',.85,.09], chaosSign:[0xd39d73,'gear',.78,.06],
 det:[0xc56c3b,'cloth',.90,.01], detDark:[0x945039,'cloth',.87,.02], detPanel:[0xec9959,'cloth',.81,.03], detStripe:[0xe3b574,'gear',.73,.02],
 scrub:[0x2e776f,'cloth',.9,.015], lab:[0xc9c2a9,'cloth',.9,.025], labSeam:[0x7c8e85,'cloth',.94,.04], denim:[0x4b5960,'cloth',.92,.02],
 skinA:[0xbe875f,'skin',.77,.01], skinB:[0x94644e,'skin',.77,.01], skinC:[0xcb9b7c,'skin',.76,.01], skinD:[0x775040,'skin',.77,.01],
 lip:[0x783f31,'skin',.68,.015], iris:[0x3c3230,'smooth',.35,.07], sclera:[0xcbc6a9,'smooth',.6,.01], hair:[0x30261f,'cloth',.87,.02], hair2:[0x584337,'cloth',.91,.02],
 lens:[0x315b69,'gear',.31,.29], lensDark:[0x203e46,'gear',.38,.2], brass:[0xbe8552,'gear',.49,.52], warning:[0xc9a050,'cloth',.77,.01],
 concrete:[0xa99e81,'stone',.94,.03], chipped:[0x6d6253,'stone',.98,.03], aggregate:[0xbdb096,'stone',.97,.02], fault:[0x53483e,'stone',.96,.02],
 cold:[0xaaab9e,'bone',.87,.035], sinew:[0x7a6465,'hide',.84,.035], hollow:[0x34282d,'hide',.73,.018], tooth:[0xc7bca0,'bone',.65,.024],
 mire:[0x3d4a3b,'hide',.52,.09], mireLight:[0x656553,'hide',.57,.075], tar:[0x272b26,'hide',.43,.16], lesion:[0x58403f,'hide',.58,.03],
 plague:[0x353b48,'cloth',.86,.016], plagueSeam:[0x586271,'cloth',.81,.025], plagueLeather:[0x524135,'gear',.71,.04], beak:[0xc5b795,'ceramic',.55,.09],
 redhide:[0x803f47,'hide',.72,.045], reddark:[0x4a333e,'hide',.68,.035], redspine:[0xb47367,'hide',.76,.035],
 veil:[0x715988,'hide',.62,.06], violetDark:[0x41334f,'hide',.77,.04], paleVeil:[0x9f8aad,'bone',.62,.055], shadow:[0x30384b,'cloth',.84,.022],
 infected:[0x93906e,'skin',.78,.03], infectedDark:[0x69664e,'hide',.77,.02], stitch:[0xa17b5b,'cloth',.87,.01],
 teddy:[0xae764d,'cloth',.96,.01], teddyDark:[0x77503d,'cloth',.95,.01], teddyPatch:[0xc29b6e,'cloth',.94,.01], ear:[0xbc7971,'hide',.83,.01],
 duck:[0xe3b94e,'gear',.58,.03], duckOrange:[0xd87542,'gear',.59,.03],
 forest:[0x516456,'hide',.92,.025], timber:[0x5b4b3b,'stone',.91,.03], antler:[0x96917a,'bone',.94,.025], amber:[0xe79558,'smooth',.62,.04],
 ash:[0x7d8177,'cloth',.84,.04], ashDark:[0x4e625d,'cloth',.89,.04], ceramic:[0xbab29a,'ceramic',.56,.08]
};
function mat(name){
 if(materials.has(name))return materials.get(name);
 const [color,kind,roughness,metalness]=config[name]||config.liner;
 const opts={name:'R5/'+name,color,roughness,metalness,envMapIntensity:.12};
 if(kind!=='smooth'){const t=map(name,kind);if(t)opts.map=t;}
 const m=S.fx?.quality==='minimal'?new THREE.MeshLambertMaterial({color:opts.color,map:opts.map||null,name:opts.name}):new THREE.MeshStandardMaterial(opts);
 materials.set(name,m);return m;
}
function group(parent,name,x=0,y=0,z=0){const g=new THREE.Group();g.name=name;g.position.set(x,y,z);if(parent)parent.add(g);return g;}
function mesh(g,geo,m,x,y,z,rx=1,ry=1,rz=1){
 const o=new THREE.Mesh(geo,typeof m==='string'?mat(m):m);
 o.position.set(x,y,z);o.scale.set(rx,ry,rz);g.add(o);return o;
}
const sphere=()=>geometry('sphere',i=>new THREE.SphereGeometry(1,[12,9,6][i],[9,6,4][i]));
const faceted=()=>geometry('ico',i=>new THREE.IcosahedronGeometry(1,i===2?0:1));
const cube=()=>geometry('box',()=>new THREE.BoxGeometry(1,1,1));
function ell(g,m,x,y,z,w,h,d,f=false){return mesh(g,f?faceted():sphere(),m,x,y,z,w,h,d);}
function box(g,m,x,y,z,w,h,d){return mesh(g,cube(),m,x,y,z,w,h,d);}
function rod(g,m,a,b,r0,r1=r0,depth=1){
 const x=V(...a),y=V(...b),v=y.clone().sub(x),p=x.addScaledVector(v,.5);
 const q=Math.round(r1/r0*20)/20;
 const o=mesh(g,geometry('rod'+q,i=>new THREE.CylinderGeometry(q,1,1,[10,8,5][i],i?1:2)),m,p.x,p.y,p.z,r0,v.length(),r0*depth);
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o;
}
// A series of local-space centres and radii defines a continuous tapered
// sweep. Sampling the same path sparsely preserves the silhouette at distance.
function sweep(g,m,points){
 const geo=geometry('sweep'+JSON.stringify(points),level=>{
   const rings=Math.max(2,Math.ceil((points.length-1)*[3,1,.6][level]));
   const sides=[8,5,3][level];
   const path=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>V(x,y,z)));
   const tube=new THREE.TubeGeometry(path,rings,1,sides,false);
   const p=tube.attributes.position,n=tube.attributes.normal;
   const v=V(0,0,0),normal=V(0,0,0);
   for(let j=0;j<=rings;j++){
     // TubeGeometry uses equal arc lengths, not uniform curve parameters.
     const t=path.getUtoTmapping(j/rings)*(points.length-1);
     const k=Math.min(points.length-2,Math.floor(t));
     const radius=THREE.MathUtils.lerp(points[k][3],points[k+1][3],t-k);
     for(let i=0;i<=sides;i++){
       const idx=j*(sides+1)+i;
       v.fromBufferAttribute(p,idx).addScaledVector(normal.fromBufferAttribute(n,idx),radius-1);
       p.setXYZ(idx,v.x,v.y,v.z);
     }
   }
   tube.computeVertexNormals();
   return tube;
 });
 return mesh(g,geo,m,0,0,0);
}
// Replace a round limb with a tailored envelope. The pleats sit on the
// actual garment surface and turn into tight compression folds near cuffs.
function pleated(tag,points){
 return geometry('pleat:'+tag,level=>{
   if(level===2)return new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),7);
   const hem=tag==='coat049',torso=tag==='torso', count=level?14:32;
   const rings=[];
   for(let i=0;i<points.length;i++){
     const [r,h]=points[i];
     rings.push(new THREE.Vector2(r,h));
     if(!level&&i+1<points.length&&r>0&&points[i+1][0]>0&&!hem){
       const [r1,h1]=points[i+1];
       rings.push(new THREE.Vector2((r+r1)*.5,(h+h1)*.5));
     }
   }
   const geo=new THREE.LatheGeometry(rings,count),p=geo.attributes.position;
   for(let i=0;i<=count;i++)for(let j=0;j<rings.length;j++){
     const k=i*rings.length+j, a=i*tau/count,h=p.getY(k);
     const pleat=hem?.085*Math.cos(10*a+.9*h)*(1-h):
       (torso?.024:.047)*Math.sin(5*a+6*h)+.036*Math.cos(20*h+3*Math.sin(a));
     const sag=hem?.016*Math.cos(5*a)*(1-h):Math.sin(2*a+17*h)*(torso?.008:.018);
     p.setXYZ(k,p.getX(k)*(1+pleat),h+(rings[j].x?sag:0),p.getZ(k)*(1+pleat));
   }
   geo.computeVertexNormals();
   return geo;
 });
}
function ring(g,m,x,y,z,r,thickness,tilt=0){
 const t=thickness/r;
 const geo=geometry('edging'+t,level=>new THREE.TorusGeometry(1,t,[6,4,3][level],[24,12,7][level]));
 const piece=mesh(g,geo,m,x,y,z,r,r,r);
 piece.rotation.x=tilt;
 return piece;
}

function profile(g,m,tag,points,x,y,z,width=1,height=1,depth=1){
 const geo=['sleeve','trouser','torso','coat','coat049'].includes(tag)?pleated(tag,points):geometry('lathe'+tag,i=>new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),[20,12,7][i]));
 return mesh(g,geo,m,x,y,z,width,height,depth);
}
const torsoProfile=[[0,0],[.17,.015],[.186,.13],[.177,.22],[.215,.38],[.225,.47],[.17,.52],[.086,.56],[0,.565]];
const limbShape=[[0,0],[1,.02],[.96,.13],[.83,.32],[.76,.63],[.67,.86],[.58,.98],[0,1]];
function garment(g,m,tag,a,b,r,d=.85){
 const p=V(...a),q=V(...b),v=q.clone().sub(p);
 const o=profile(g,m,tag,limbShape,p.x,p.y,p.z,r,v.length(),r*d);
 o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o;
}
function badge(g,txt,sub,bg,fg,x,y,z,w,h,rot=0){
 const key='sign:'+txt+sub+bg;
 let m=materials.get(key);
 if(!m){
   const c=document.createElement('canvas');c.width=256;c.height=128;
   const ctx=c.getContext('2d');
   const opts={name:'R5/Patch '+txt,color:0xb29e79,roughness:.91,metalness:.02,envMapIntensity:.05};
   if(ctx){
     ctx.fillStyle=bg;ctx.fillRect(0,0,256,128);ctx.strokeStyle=fg;ctx.lineWidth=7;ctx.strokeRect(10,10,236,108);
     ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.font='bold 47px monospace';ctx.fillText(txt,128,51,219);ctx.font='bold 18px monospace';ctx.fillText(sub,128,92,214);
     opts.map=new THREE.CanvasTexture(c);opts.map.encoding=THREE.sRGBEncoding;opts.color=0xe5e2d4;
   }
   m=S.fx?.quality==='minimal'?new THREE.MeshLambertMaterial({color:opts.color,map:opts.map||null,name:opts.name}):new THREE.MeshStandardMaterial(opts);
   materials.set(key,m);
 }
 const o=mesh(g,geometry('badge',()=>new THREE.PlaneGeometry(1,1)),m,x,y,z,w,h,1);o.rotation.y=rot;return o;
}
function mark(g,m,x,y,z,s=.04){return ell(g,m,x,y,z,s,s,.012,true);}
function actor(id){const g=group(null,'ACTOR:'+id);g.userData.actorId=id;return g;}
function shadow(g,r=.40,a=.66){if(S.fx?.blobShadow){const m=S.fx.blobShadow(r,a);m.name='contact-shadow';g.add(m);}}
function ear(g,m,s,x,y,z,k=1){
 const o=ell(g,m,x,y,z,.033*k,.052*k,.024*k);o.rotation.z=s*-.22;
 ell(g,'lip',x+s*.004,y,z+.015*k,.012*k,.03*k,.008*k);
}
function face(g,sk='skinA',hair='hair',s=1,eye='iris'){
 const f=group(g,'face');
 const p=[[0,-.142],[.060,-.135],[.092,-.088],[.106,-.043],[.107,.017],[.112,.061],[.100,.110],[.068,.147],[0,.163]];
 profile(f,sk,'humanHead',p,0,0,0,s,s,s*.94);
 ell(f,sk,0,-.057,.05,.086*s,.067*s,.061*s);
 ell(f,sk,0,-.025,.111,.025*s,.055*s,.030*s);
 ell(f,sk,0,-.045,.137,.029*s,.019*s,.023*s);
 for(const a of [-1,1]){
   // Brow, eyelids and nasal wings sit on the shaped cranium.
   sweep(f,sk,[[a*.019,.017,.112,.003],[a*.043,.025,.116,.005],[a*.071,.017,.105,.003]]);
   sweep(f,sk,[[a*.017,.046,.104,.008],[a*.05,.055,.101,.014],[a*.086,.039,.079,.009]]);
   ell(f,sk,a*.018,-.045,.129,.018,.013,.017);
   ell(f,'hollow',a*.014,-.054,.143,.006,.004,.007);
   ear(f,sk,a,a*.101*s,-.005,.018,s);
   ell(f,'hollow',a*.044*s,.018,.092,.033*s,.019*s,.019*s);
   ell(f,'sclera',a*.044*s,.014,.102,.023*s,.011*s,.015*s);
   ell(f,eye,a*.041*s,.012,.115,.008*s,.009*s,.004*s);
   rod(f,hair,[a*.020,.042,.112],[a*.077,.044,.089],.009,.006);
   ell(f,sk,a*.074,-.031,.062,.040*s,.029*s,.032*s);
 }
 ell(f,'lip',0,-.082,.113,.042*s,.012*s,.015*s);
 ell(f,sk,0,-.097,.103,.061*s,.026*s,.018*s);
 if(hair!=='none'){
   const hairGeo=geometry('hairCap',i=>new THREE.SphereGeometry(1,[14,10,7][i],[8,6,4][i],0,tau,0,Math.PI*.61));
   mesh(f,hairGeo,hair,0,.037,-.023,.114*s,.129*s,.107*s);
   for(let j=-5;j<=5;j++){
     const x=j*.018;
     sweep(f,hair,[[x,.058-Math.abs(x)*.19,.078-5*x*x,.005],[x-.008,.111,.081-5*x*x,.015],[x+.007,.149-4*x*x,.021,.015],[x+.023,.123-3*x*x,-.082,.008]]);
   }
   for(let i=0;i<4;i++)ell(f,hair,-.054*s+i*.033*s,.092,.073-.010*i,.049,.024,.041).rotation.z=.20;
 }
 return f;
}
const outfits={
 escort:{a:'sec',p:'secPanel',b:'secVest',sign:'secSign',code:'SEC',sub:'SITE - 19',skin:'skinA',w:1.06},
 mtf:{a:'mtf',p:'mtfPanel',b:'mtfVest',sign:'mtfSign',code:'MTF',sub:'EPSILON',skin:'skinD',w:1.11},
 chaos:{a:'chaos',p:'chaosPanel',b:'chaosVest',sign:'chaosSign',code:'CI',sub:'OUTSIDE',skin:'skinB',w:1.03},
 dclass:{a:'det',p:'detDark',b:'detPanel',sign:'detStripe',code:'D CLASS',sub:'INTAKE',skin:'skinB',w:.98},
 researcher:{a:'lab',p:'denim',b:'labSeam',sign:'scrub',code:'LAB',sub:'RESEARCH',skin:'skinC',w:.91},
 bio008:{a:'quarantine',p:'liner',b:'stitch',sign:'qTape',code:'008',sub:'QUARANTINE',skin:'infected',w:1.01},
 zombie:{a:'labSeam',p:'denim',b:'infectedDark',sign:'stitch',code:'LAB',sub:'049 - 2',skin:'infected',w:.94},
 possessed:{a:'chaos',p:'denim',b:'plagueLeather',sign:'brass',code:'ID LOST',sub:'NO SIGNAL',skin:'infectedDark',w:.97}
};
function tailored(o,role,security,torso,head,arms,legs,skin){
 const trouser=security?o.a:o.p;
 for(let n=0;n<2;n++){
   const s=n?1:-1,hand=security?'glove':skin;
   const arm=arms[n],leg=legs[n];
   // Folded fingers, knuckle creases, rear elbow and knee darts.
   for(let j=0;j<4;j++){
     const x=s*(.026+j*.017), len=[.622,.633,.627,.613][j];
     sweep(arm,hand,[[x,-.553,.069,.014],[x,-.591,.076,.012],[x,-len,.061,.010],[x-s*.004,-len+.007,.042,.006]]);
   }
   for(let j=0;j<3;j++){
     const y=-.226-j*.027;
     sweep(arm,o.a,[[s*.078,y-.02,-.018,.002],[s*.093,y,.034,.011],[s*.042,y+.013,.075,.009],[s*.003,y+.024,.058,.003]]);
     const k=-.32-j*.041;
     sweep(leg,trouser,[[-.071,k+.021,.047,.002],[-.032,k,.094,.014],[.032,k+.013,.093,.009],[.072,k+.018,.049,.003]]);
     const b=-.61-j*.057;
     sweep(leg,trouser,[[-.048,b,-.025,.003],[.006,b+.016,-.041,.012],[.056,b+.008,-.024,.005]]);
   }
   for(let j=0;j<4;j++){
     const z=-.041+j*.055;
     box(leg,'sole',0,-.975,z,.164,.012,.027);
   }
   sweep(leg,trouser,[[s*.106,-.044,.007,.004],[s*.088,-.308,.033,.006],[s*.094,-.455,.029,.006],[s*.071,-.56,.008,.005],[s*.066,-.749,-.003,.003]]);
   // Curved collar, pocket bindings and mechanical details follow their
   // respective animation pivots instead of floating over the world.
   if(security){
     sweep(torso,o.b,[[s*.117,1.317,-.143,.025],[s*.146,1.522,-.097,.033],[s*.145,1.575,.016,.031],[s*.141,1.493,.148,.032],[s*.125,1.439,.166,.024]]);
     ring(head,o.b,s*.122,.048,.042,.041,.009).rotation.y=s*.91;
     for(let i=0;i<3;i++)box(head,o.p,s*.127,.13+i*.018,-.018,.016,.012,.108);
     box(torso,o.p,s*.105,1.317,-.176,.052,.248,.025);
     for(let i=0;i<4;i++)box(torso,o.p,s*.096,1.18+i*.038,-.174,.103,.013,.019);
     for(let j=0;j<2;j++)rod(leg,o.b,[0,-.387-j*.124,.026],[0,-.419-j*.124,.026],.096,.096,.96);
   }else{
     sweep(torso,o.b,[[s*.091,1.462,-.115,.012],[s*.105,1.532,-.081,.018],[s*.088,1.566,.014,.021],[s*.052,1.486,.139,.013],[0,1.435,.136,.006]]);
     for(let j=0;j<3;j++){
       const y=1.119+j*.043;
       sweep(torso,o.a,[[s*.171,y+.015,.038,.004],[s*.108,y+.032,.096,.014],[s*.054,y+.011,.119,.011],[s*.016,y,.12,.004]]);
     }
     if(role==='researcher'||role==='zombie'){
       for(let j=0;j<2;j++)rod(torso,j?'steel':'scrub',[s*.138+j*.018,1.085,.138],[s*.138+j*.018,1.189-j*.034,.138],.007,.005);
     }
   }
 }
 if(security){
   // Shell with a rolled lip, a headset lead and separate front fittings.
   profile(head,o.p,'helmet',[[.138,.069],[.142,.084],[.134,.126],[.122,.19],[.095,.221],[.044,.242],[0,.247]],0,0,-.02,1,1,1.12);
   ring(head,o.b,0,.087,-.018,.14,.009,Math.PI/2).scale.y*=1.12;
   sweep(head,'liner',[[-.128,.043,.026,.011],[-.138,-.022,.075,.009],[-.104,-.068,.134,.007],[-.044,-.074,.151,.009]]);
   ell(head,'liner',-.044,-.074,.151,.021,.013,.013);
   if(role==='mtf'){
     ell(head,'liner',0,-.066,.131,.096,.076,.052);
     for(const s of [-1,1]){
       rod(head,'liner',[s*.055,-.083,.141],[s*.075,-.083,.191],.039,.039);
       ring(head,o.p,s*.075,-.083,.191,.037,.005);
       for(let j=-2;j<=2;j++)box(head,o.p,s*.075,-.083+j*.009,.196,.052,.004,.006);
     }
   }
 }else if(role==='researcher'){
   sweep(torso,'scrub',[[-.113,1.441,.132,.007],[-.072,1.251,.141,.008],[-.014,1.217,.15,.009],[.072,1.284,.149,.008],[.117,1.466,.117,.008]]);
   ring(torso,'steel',0,1.206,.15,.034,.007);
   ell(torso,'steel',0,1.206,.15,.031,.031,.009);
 }
}

function human(role,variation=0){
 const o=outfits[role],g=actor(role),security=['escort','mtf','chaos'].includes(role),lab=['researcher','zombie'].includes(role),petr=role==='possessed',w=o.w;
 const torso=group(g,'garment'), head=group(g,'head',0,1.669,.014);
 const skin=role==='dclass'&&variation%2?'skinC':o.skin;
 const hair=variation%2?'hair2':'hair';
 profile(torso,o.a,'torso',torsoProfile,0,1.005,-.004,w,1,.62);
 ell(torso,o.a,0,1.164,.013,.187*w,.197,.117);
 ell(torso,o.p,0,.971,0,.185*w,.124,.111);
 rod(torso,skin,[0,1.513,0],[0,1.603,.008],.056,.059,.88);
 box(torso,o.p,0,1.031,.102,.327*w,.054,.05);
 box(torso,'steel',0,1.031,.134,.061,.04,.014);
 const aL=group(g,'armL',-.219*w,1.477,0),aR=group(g,'armR',.219*w,1.477,0);
 const lL=group(g,'legL',-.097*w,.981,0),lR=group(g,'legR',.097*w,.981,0);
 for(const [side,arm,leg] of [[-1,aL,lL],[1,aR,lR]]){
   const sx=side;
   if(!security)arm.rotation.z=side*.087;
   ell(arm,o.a,sx*.012,-.032,0,.091,.104,.092);
   garment(arm,o.a,'sleeve',[sx*.018,-.019,0],[sx*.036,-.27,.009],.089);
   ell(arm,o.a,sx*.037,-.279,.015,.067,.074,.065);
   garment(arm,o.a,'sleeve',[sx*.040,-.275,.013],[sx*.051,-.493,.054],.071);
   rod(arm,o.p,[sx*.048,-.467,.05],[sx*.052,-.5,.054],.058,.057,.85);
   ell(arm,security?'glove':skin,sx*.053,-.545,.06,.049,.072,.039);
   const thumb=ell(arm,security?'glove':skin,sx*.013,-.535,.081,.016,.039,.019);thumb.rotation.z=side*-.41;
   if(security){
     ell(arm,o.p,sx*.026,-.021,.005,.093,.053,.102).rotation.z=sx*.46;
     box(arm,o.sign,sx*.055,-.125,.07,.081,.056,.022);
     ell(arm,o.b,sx*.042,-.288,-.034,.061,.095,.05);
     rod(arm,'steel',[sx*.044,-.390,.081],[sx*.03,-.463,.082],.011,.011);
   }else{
     rod(arm,o.b,[sx*.064,-.051,.067],[sx*.077,-.448,.07],.009,.008);
     if(role==='dclass')box(arm,o.sign,sx*.061,-.341,.062,.092,.033,.041);
   }
   garment(leg,security?o.a:o.p,'trouser',[0,.012,0],[sx*.007,-.46,.031],.113,.94);
   ell(leg,security?o.a:o.p,sx*.007,-.444,.034,.094,.11,.096);
   garment(leg,security?o.a:o.p,'trouser',[sx*.005,-.452,.028],[sx*.004,-.815,-.008],.091);
   ell(leg,security?'sole':'liner',sx*.004,-.83,.022,.087,.108,.084);
   ell(leg,'sole',sx*.003,-.902,.060,.098,.068,.150);
   box(leg,'sole',sx*.004,-.947,.043,.172,.05,.245);
   for(let i=0;i<3;i++)box(leg,security?o.p:'steel',sx*.003,-.894+i*.027,.152-i*.020,.074,.010,.018);
   if(security){
     ell(leg,o.b,sx*.007,-.448,.092,.088,.113,.045);
     ell(leg,o.p,sx*.006,-.448,.127,.056,.069,.021);
     box(leg,o.b,sx*.063,-.237,.051,.101,.137,.059);box(leg,o.p,sx*.063,-.198,.088,.103,.067,.024);
   }else if(role==='dclass'){
     box(leg,o.b,sx*.028,-.292,.09,.097,.137,.052);
   }
 }
 face(head,skin,hair);
 tailored(o,role,security,torso,head,[aL,aR],[lL,lR],skin);
 if(security){
   const strap=ell(head,'liner',0,.046,-.017,.119,.106,.126);
   ell(head,o.b,0,.136,-.025,.131,.135,.137);
   ell(head,o.p,0,.168,-.023,.126,.105,.136);
   ell(head,o.b,0,.108,.088,.121,.042,.060);
   for(const s of [-1,1]){
     ell(head,o.p,s*.122,.050,-.003,.030,.067,.057);
     rod(head,'liner',[s*.121,.017,.01],[s*.066,-.098,.055],.012,.013);
     ell(head,'lensDark',s*.048,.028,.118,.052,.035,.021);
     ell(head,'lens',s*.048,.029,.133,.038,.023,.010);
     box(head,'steel',s*.048,.037,.144,.049,.005,.005);
   }
   box(head,'liner',0,.025,.138,.130,.013,.020);
   box(head,o.sign,.0,.132,.135,.054,.025,.010);
   profile(torso,o.b,'vest',[[.143,0],[.185,.026],[.196,.096],[.195,.296],[.169,.379],[.151,.401]],0,1.123,.002,w,1,.89);
   box(torso,o.b,0,1.358,.129,.317*w,.299,.099);
   box(torso,o.b,0,1.342,-.123,.298*w,.306,.080);
   if(role==='mtf'){
      box(torso,o.p,0,1.326,-.193,.285,.317,.135);
      box(torso,o.b,0,1.431,-.264,.256,.093,.040);
      rod(torso,o.sign,[-.141,1.476,-.214],[.141,1.476,-.214],.011,.011);
   }
   if(role==='chaos'){
      const scarf=ell(torso,o.p,0,1.524,.016,.139,.120,.131);scarf.rotation.z=.26;
      const strap=box(torso,o.p,-.045,1.333,.193,.055,.420,.033);strap.rotation.z=-.47;
   }
   for(const side of [-1,1]){
     ell(torso,o.p,side*.150*w,1.460,.087,.073,.111,.105);
     box(torso,o.p,side*.142,1.192,.170,.128,.128,.088);
     box(torso,o.b,side*.142,1.232,.216,.135,.042,.034);
     box(torso,'steel',side*.142,1.196,.222,.026,.036,.013);
     for(let j=0;j<3;j++)box(torso,o.p,side*.087,1.238+j*.051,.181,.13,.016,.017);
   }
   badge(torso,o.code,o.sub,'#253137','#d4e3df',0,1.407,.184,.244,.106);
   badge(torso,o.code,'SITE RESPONSE','#232d32','#d9ded1',0,1.408,role==='mtf'?-.288:-.169,.262,.104,Math.PI);
   box(torso,o.b,-.227,1.296,-.038,.083,.160,.064);
   rod(torso,'sole',[-.228,1.359,-.035],[-.245,1.578,-.041],.014,.006);
   box(torso,o.sign,-.215,1.326,.001,.021,.019,.009);
   if(role==='chaos'){ell(head,'chaosPanel',0,-.051,.128,.103,.059,.026);rod(head,'chaosVest',[-.111,-.026,.039],[.110,-.026,.042],.020,.020);}
   void strap;
 }else if(lab){
    const coatBottom=profile(torso,o.a,'coat',[[0,0],[.235,.012],[.211,.24],[.176,.49]],0,.672,0,w,1,.64);
    box(torso,'scrub',0,1.332,.093,.124,.329,.045);
    for(const s of [-1,1]){
      const lapel=box(torso,o.a,s*.078,1.407,.121,.061,.296,.04);lapel.rotation.z=s*.27;
      box(torso,o.b,s*.144,1.092,.121,.09,.080,.031);
    }
    badge(torso,'LAB',o.sub,'#285650','#d8cbb2',.122,1.370,.132,.117,.082);
    if(role==='zombie'){
      coatBottom.rotation.z=.15; ell(head,'infectedDark',-.061,-.052,.085,.063,.054,.026);
      for(let j=0;j<5;j++)rod(torso,'stitch',[.01+j*.020,1.226-j*.032,.146],[.035+j*.020,1.236-j*.032,.146],.007,.006);
    }else{
      for(const s of [-1,1])ell(head,'lensDark',s*.046,.018,.117,.047,.026,.013);
      box(head,'steel',0,.025,.132,.043,.009,.008);
    }
 }else{
   rod(torso,o.b,[0,1.068,.121],[0,1.515,.105],.012,.009);
   for(let i=0;i<7;i++)box(torso,'steel',0,1.109+i*.050,.138,.014,.006,.007);
   for(const s of [-1,1])box(torso,o.p,s*.109,1.346,.121,.098,.101,.026);
   badge(torso,o.code,role==='dclass'?(variation%2?'D - 7810':'D - 8912'):o.sub,'#3d3432','#f4d0a1',-.109,1.386,.141,.153,.092);
   badge(torso,role==='dclass'?'D':role==='bio008'?'008':'035',role==='dclass'?'CLASS D':role==='bio008'?'QUARANTINE':'POSSESSION','#4e4137','#e3b680',0,1.322,-.133,.237,.128,Math.PI);
   if(petr){const m=mask035();m.position.set(0,.012,.109);m.scale.setScalar(.78);head.add(m);}
   if(role==='bio008'){
     ell(head,'respirator',0,-.072,.112,.086,.058,.031);
     ell(head,'liner',-.034,-.11,.137,.033,.034,.020);
     rod(head,'qTape',[-.096,-.027,.026],[.089,-.036,.033],.009,.009);
     box(torso,'qTape',-.118,1.264,.133,.126,.022,.016);
     box(torso,'qTape',.122,1.264,.132,.115,.022,.018);
     box(aL,'qTape',-.044,-.428,.054,.109,.051,.065);
     box(aR,'qTape',.041,-.402,.053,.112,.051,.068);
   }
 }
 g.userData=Object.assign(g.userData,{armL:aL,armR:aR,legL:lL,legR:lR,leg:lL,leg2:lR,head,height:1.90});
 shadow(g);return g;
}
function mask035(){
 const g=actor('035-mask'), rim=profile(g,'ceramic','035mask',[[0,-.148],[.070,-.143],[.106,-.110],[.125,-.023],[.133,.071],[.111,.124],[.057,.153],[0,.155]],0,0,0,1,1,.43);
 rim.rotation.x=.07;
 for(const s of [-1,1]){
   const e=ell(g,'hollow',s*.049,.024,.054,.043,.018,.014);e.rotation.z=s*-.18;
   sweep(g,'ceramic',[[s*.009,.018,.039,.004],[s*.04,.055,.057,.01],[s*.077,.064,.049,.008],[s*.105,.047,.034,.003]]);
   sweep(g,'hollow',[[0,-.078,.063,.017],[s*.047,-.066,.063,.016],[s*.094,-.039,.037,.009],[s*.1,-.019,.032,.002]]);
   sweep(g,'tar',[[s*.07,.018,.059,.006],[s*.076,-.022,.054,.003],[s*.096,-.047,.036,.002]]);
   rod(g,'tar',[s*.045,.018,.064],[s*.053,-.090,.042],.011,.003);
   rod(g,'aggregate',[s*.028,.052,.055],[s*.101,.077,.030],.012,.007);
 }
 ell(g,'ceramic',0,-.017,.069,.018,.050,.030);
 const smile=ell(g,'hollow',0,-.065,.046,.084,.037,.027);smile.rotation.z=.12;
 ell(g,'tooth',.007,-.053,.068,.054,.011,.009);
 return g;
}
function fracture(g,pts,scale=1){
 for(let i=1;i<pts.length;i++)rod(g,'fault',pts[i-1],pts[i],.007*scale,.006*scale,.61);
}
// Off-centre quarry-cut layers and exposed reinforcement on the project's
// original wedge casting. The channels continue around to the back.
function casting(body,head,g){
 for(let j=0;j<4;j++){
   const y=.637+j*.129;
   const x=[.229,.267,.3,.29][j],z=[.158,.202,.224,.207][j];
   sweep(body,'chipped',[[-x,y+.031,-.052,.02],[-x*.87,y+.018,z*.77,.035],[-x*.36,y+.029,z,.039],[.043,y+.003,z+.038,.05],[x*.61,y-.037,z*.96,.032],[x+.04,y-.021,z*.62,.019]]);
 }
 // The casting's split carapace is an asymmetric, riveted form. A recessed
 // channel of reinforcement shows between the two broken shoulders.
 for(const s of [-1,1]){
   for(let j=0;j<5;j++){
     const y=.669+j*.112,x=.277+.027*Math.sin(j),z=-.117;
     sweep(body,'chipped',[[s*.059,y-.042,-.237,.008],[s*.126,y,-.256,.025],[s*.215,y+.029,-.207,.027],[s*x,y+.041,z,.018],[s*.234,y+.014,-.039,.005]]);
     ell(body,'brass',s*.123,y,-.273,.018,.018,.009,true);
   }
   for(let j=0;j<4;j++){
     const y=1.033-j*.063;
     sweep(body,'concrete',[[s*.264,y+.065,.037,.018],[s*.331,y+.051,.092,.038],[s*.383,y+.011,.152,.041],[s*.411,y,.136,.022]]);
   }
   for(let j=0;j<3;j++){
     const y=.109+j*.062;
     sweep(g,'aggregate',[[s*.09,y,-.102,.004],[s*.158,y+.017,-.141,.023],[s*.221,y+.039,-.118,.022],[s*.29,y+.051,-.047,.005]]);
   }
 }
 // Scalloped reveal behind the ridge with brass ties in the spalled section.
 for(let j=0;j<5;j++){
   const x=(j-2)*.051;
   sweep(body,'brass',[[x,.578,-.158,.009],[x-.006,.726,-.243,.012],[x+.015,.94,-.264,.012],[x-.016,1.113,-.212,.008]]);
 }
 for(const s of [-1,1]){
   sweep(head,'chipped',[[s*.085,-.19,.134,.018],[s*.178,-.112,.154,.042],[s*.223,.065,.119,.049],[s*.175,.199,.109,.035],[s*.084,.253,.069,.018]]);
   sweep(head,'fault',[[s*.103,-.11,.195,.004],[s*.144,-.029,.179,.013],[s*.18,.074,.161,.009],[s*.104,.147,.164,.002]]);
   for(let i=0;i<4;i++){
     const y=-.133+i*.065;
     sweep(head,'aggregate',[[s*.18,y+.007,.117,.009],[s*.259-1.6*s*y*y,y,.051,.024],[s*.256-1.6*s*y*y,y-.018,-.046,.019],[s*.174,y-.014,-.138,.008]]);
   }
   for(let j=0;j<3;j++){
     const x=s*(.125+j*.054);
     sweep(g,'chipped',[[x,.18,.124,.022],[x+.011,.135,.241,.04],[x,.085,.293,.037],[x-.004,.034,.27,.019]]);
   }
   const y=s>0?.832:.722;
   for(let i=0;i<3;i++){
     const x=s*(.158+i*.054-(s>0?.044:.015));
     sweep(body,'aggregate',[[x,y+.044,.336,.016],[x,y+.018,.406,.029],[x,y-.063,.412,.023],[x-s*.007,y-.091,.372,.015]]);
   }
 }
 for(let j=0;j<3;j++){
   const y=1.164+j*.062;
   const band=ring(body,j===1?'fault':'chipped',.061,y,-.024,.239-j*.021,.012,Math.PI/2);
   band.scale.y*=.73;
 }
 sweep(head,'fault',[[-.113,.016,.193,.008],[-.055,-.003,.212,.016],[.022,-.029,.214,.018],[.108,-.046,.181,.008]]);
 sweep(head,'aggregate',[[-.147,.043,.183,.011],[-.057,.019,.218,.021],[.017,-.004,.22,.016],[.127,-.025,.184,.007]]);
}
function anatomy(id,p,body,arm,leg,s){
 const {skin,hi,lo,ar,arm:length,leg:height}=p;
 // Tendons track the elbow, forearm and wrist with a static curved thumb.
 for(let i=-1;i<=1;i++){
   const u=i*ar*.25;
   sweep(arm,skin,[[s*.08+u,-length*.5,.042,.004],[s*.084+u,-length*.62,.044+ar*.37,.009],[s*.098+u,-length*.82,.08+ar*.30,.006],[s*.11+u,-length*.948,.10+ar*.35,.002]]);
 }
 sweep(arm,skin,[[s*.11,-length*.93,.097,ar*.25],[s*.074,-length*.96,.118,ar*.21],[s*.059,-length*.995,.147,ar*.14],[s*.065,-length*1.01,.158,.003]]);
 for(let i=0;i<4;i++){
   const x=s*.106+(i-1.5)*(ar*.29+.009),y=-length*.98-ar*(.7+(i%3)*.20);
   sweep(arm,hi,[[x,y+.014,.134,ar*.096],[x,y,.139,ar*.112],[x+.003,y-ar*.29,.13,ar*.081],[x+s*.003,y-ar*.38,.118,.002]]);
 }
 sweep(leg,skin,[[s*ar*.85,-height*.018,.018,ar*.33],[s*ar*.95,-height*.17,.057,ar*.39],[s*ar*.89,-height*.32,.084,ar*.25],[s*.041,-height*.465,.079,.007]]);
 sweep(arm,hi,[[s*.033,-.016,.026,.009],[s*(.051+ar*.54),-length*.13,.017,ar*.39],[s*(.061+ar*.49),-length*.28,.041,ar*.22],[s*.08,-length*.466,.06,.005]]);
 if(id==='049'){
   for(let i=0;i<4;i++){
     const x=s*(.056+i*.036);
     sweep(body,i===3?lo:skin,[[x,.12,.113,.006],[x*1.2,-.118,.112,.025],[x*1.44,-.449,.145,.039],[x*1.67,-.686,.185-i*.024,.028],[x*1.73,-.757,.181-i*.022,.006]]);
   }
   return;
 }
 const k=p.w/.17,d=p.d||.68;
 for(let j=0;j<6;j++){
   const y=.31+j*.055, w=k*[.11,.125,.14,.151,.157,.154][j];
   sweep(body,j%2?skin:hi,[[s*.021,y-.028,d*w/k,.004],[s*w*.57,y+.016,d*w/k,.014],[s*w,y+.012,.046,.013],[s*w*1.1,y-.016,-.013,.012],[s*w*.73,y-.022,-d*w/k,.006]]);
 }
 sweep(body,hi,[[s*.017,.59,d*.16,.009],[s*.094*k,.631,d*.148,.022],[s*.16*k,.657,.042,.018],[s*.19*k,.592,.014,.01]]);
 sweep(body,skin,[[s*.16*k,.604,-.052,.021],[s*.102*k,.566,-.102,.038],[s*.084*k,.474,-.108,.021],[s*.057*k,.374,-.087,.007]]);
}
function faceLines(head,m,deep,light){
 for(const s of [-1,1]){
   sweep(head,m,[[s*.006,.026,.116,.008],[s*.026,.069,.123,.021],[s*.074,.078,.11,.024],[s*.111,.048,.077,.007]]);
   sweep(head,deep,[[s*.016,.009,.123,.003],[s*.051,-.011,.133,.009],[s*.083,-.006,.113,.006],[s*.112,.009,.085,.002]]);
   sweep(head,m,[[s*.092,.001,.089,.022],[s*.088,-.032,.106,.02],[s*.061,-.058,.127,.012],[s*.034,-.109,.115,.004]]);
   ell(head,deep,s*.012,-.022,.146,.008,.014,.007);
   ell(head,light,s*.053,.026,.14,.005,.005,.003);
 }
}
function animalBack(b,o,s,id){
 for(let j=0;j<8;j++){
   const z=(j-4)*o.long*.169, x=o.width*(1-.028*Math.abs(j-4)**2);
   const y=o.center;
   sweep(b,j%2?o.base:o.hi,[[s*x*.21,y+.337,z,.018],[s*x*.78,y+.264,z-.069,.039],[s*x*1.02,y+.135,z-.098,.041],[s*x*1.047,y-.026,z-.093,.029],[s*x*.69,y-.213,z+.032,.012]]);
   if(id==='372'){
     if(j%2===0)sweep(b,'violetDark',[[s*.126,y+.152,z,.046],[s*.291,y+.269,z-.12,.037],[s*.358,y+.222,z-.19,.021],[s*.4,y+.054,z-.249,.009],[s*.418,y-.194,z-.27,.001]]);
     continue;
   }
   if(id==='860-3'){
     sweep(b,'timber',[[s*.183,y+.282,z,.045],[s*.244,y+.283,z-.105,.044],[s*.373,y+.133,z-.234,.027],[s*.408,y-.031,z-.309,.002]]);
     continue;
   }
   const l=.214;
   sweep(b,o.hi,[[s*.032,y+.274,z,.035],[s*.088,y+.32,z-.05,.039],[s*.116,y+.327+l*.47,z-.106,.021],[s*.14,y+.34+l*(.85+.21*Math.sin(j*2)),z-.15,.001]]);
 }
}

function statue(){
 // Original silhouette: low oval casting, two connected concrete legs,
 // narrow wedge face with incised slit, one squared raised arm. No old face livery.
 const g=actor('173'), body=group(g,'concrete-casting');
 ell(body,'chipped',0,.113,.016,.351,.087,.238,true);
 for(const s of [-1,1]){
   ell(g,'concrete',s*.162,.242,.018,.155,.239,.177,true);
   ell(g,s===1?'chipped':'concrete',s*.162,.091,.098,.161,.103,.215,true);
   ell(g,'aggregate',s*.193,.117,.241,.090,.024,.032,true);
 }
 const core=profile(body,'concrete','173core',[[0,0],[.23,.02],[.29,.17],[.35,.35],[.35,.50],[.28,.66],[.22,.74],[.18,.83],[0,.86]],0,.31,-.028,1,1.30,.75);
 core.rotation.z=-.064;
 ell(body,'aggregate',-.08,.927,-.019,.311,.27,.224,true).rotation.z=-.14;
 const head=group(g,'wedge-head',-.107,1.555,.045);
 head.rotation.z=-.17;head.rotation.y=-.09;
 profile(head,'concrete','173head',[[0,-.25],[.096,-.239],[.203,-.182],[.265,-.073],[.275,.063],[.251,.171],[.191,.251],[.103,.287],[0,.294]],0,0,0,1,.96,.76);
 ell(head,'aggregate',-.019,-.10,.098,.173,.128,.122,true);
 const groove=box(head,'fault',.017,-.024,.195,.246,.024,.017);groove.rotation.z=-.21;
 ell(head,'fault',.077,-.111,.205,.031,.049,.013,true);
 ell(head,'chipped',-.165,.134,.132,.090,.073,.051,true).rotation.z=.3;
 ell(head,'aggregate',.183,.156,.096,.058,.068,.054,true);
 garment(body,'concrete','caster',[-.275,1.103,.03],[-.404,.83,.113],.149,.89);
 ell(body,'chipped',-.411,.814,.142,.151,.134,.139,true);
 garment(body,'concrete','caster',[-.404,.822,.123],[-.269,.723,.302],.129);
 ell(body,'aggregate',-.223,.705,.320,.140,.087,.106,true).rotation.z=.19;
 garment(body,'concrete','caster',[.27,1.061,.04],[.396,.914,.13],.141,.89);
 ell(body,'concrete',.395,.903,.138,.153,.125,.141,true);
 garment(body,'concrete','caster',[.393,.912,.127],[.239,.842,.306],.114);
 ell(body,'chipped',.195,.815,.327,.125,.090,.086,true).rotation.z=-.22;
 fracture(body,[[-.18,.91,.241],[-.10,.865,.268],[-.086,.762,.256],[.003,.732,.26]]);
 fracture(body,[[.205,.553,.181],[.215,.474,.184],[.17,.395,.168],[.195,.317,.165]]);
 fracture(head,[[.129,.200,.147],[.09,.137,.185],[.128,.058,.188],[.079,.026,.209]]);
 for(let i=0;i<7;i++){
   const a=-1.05+i*.42;
   const r=rod(body,'brass',[.30*Math.sin(a),1.045,-.218*Math.cos(a)],[.35*Math.sin(a),1.13+Math.sin(i)*.035,-.25*Math.cos(a)],.011,.007);
   r.rotation.z+=.11;
 }
 casting(body,head,g);
 badge(body,'173','CAST - 07','#4c4c3e','#eac88c',.030,.557,.247,.149,.083,-.11);
 shadow(g,.47,.76);g.userData.height=1.92;return g;
}
function longRig(id,p){
 const g=actor(id), body=group(g,'spine',0,p.leg,0);
 const head=group(body,'head',p.hx||0,p.torso+(p.ho||.07),p.hz||0);
 const L=group(g,'legL',-.109,p.leg,0),R=group(g,'legR',.109,p.leg,0);
 const a=group(body,'armL',-p.w*.9,p.torso*.75,0),b=group(body,'armR',p.w*.9,p.torso*.75,0);
 const skin=p.skin,hi=p.hi,lo=p.lo,knees={};
 profile(body,skin,id+'torso',[[0,0],[.12,.025],[.147,.10],[.108,.24],[.145,.38],[.188,.51],[.167,.67],[.102,.79],[.06,.88],[0,.90]],0,-.035,-.008,p.w/.17,p.torso/.80,p.d||.68);
 for(const [s,arm,leg] of [[-1,a,L],[1,b,R]]){
   anatomy(id,p,body,arm,leg,s);
   ell(arm,hi,s*.022,-.041,.008,p.ar*.90,p.ar*1.07,p.ar*.88);
   garment(arm,skin,id+'upper',[s*.04,-.032,0],[s*.08,-p.arm*.49,.026],p.ar,.82);
   ell(arm,lo,s*.085,-p.arm*.49,.025,p.ar*.68,p.ar*.76,p.ar*.65);
   garment(arm,hi,id+'fore',[s*.081,-p.arm*.49,.024],[s*.107,-p.arm*.94,.101],p.ar*.68,.73);
   ell(arm,skin,s*.111,-p.arm*.96,.10,p.ar*.65,p.ar*.83,p.ar*.42);
   for(let i=0;i<4;i++){
    const fx=s*.106+(i-1.5)*p.ar*.29,y=-p.arm*.98;
    rod(arm,hi,[fx,y,.12],[fx+(i-1.5)*.009,y-p.ar*(.7+(i%3)*.20),.139],p.ar*.143,p.ar*.081,.67);
   }
   garment(leg,skin,id+'thigh',[0,.029,0],[s*.031,-p.leg*.49,.060],p.ar*1.29,.89);
   ell(leg,hi,s*.037,-p.leg*.49,.05,p.ar*.91,p.ar*1.07,p.ar*.81);
   const footAt=-p.leg+.045;
   const piv=id==='096'?group(leg,'knee',s*.037,-p.leg*.49,.05):leg;
   const ay=piv===leg?0:piv.position.y, ax=piv===leg?0:piv.position.x, az=piv===leg?0:piv.position.z;
   if(piv!==leg)knees[s<0?'kneeL':'kneeR']=piv;
   garment(piv,skin,id+'shin',[s*.038-ax,-p.leg*.51-ay,.05-az],[s*.056-ax,-p.leg*.92-ay,-.006-az],p.ar*.78,.85);
   ell(piv,lo,s*.060-ax,footAt-ay,.071-az,p.ar*.97,.057,p.ar*1.51);
   for(let i=0;i<3;i++){
    const fy=-p.leg+.035-ay;
    ell(piv,hi,s*.06+(i-1)*p.ar*.42-ax,fy,p.ar*1.60-az,p.ar*.20,.026,p.ar*.49,true);
   }
 }
 g.userData=Object.assign(g.userData,knees,{head,body,legL:L,legR:R,leg:L,leg2:R,armL:a,armR:b,height:p.height});
 shadow(g,p.w+.21,.62);
 return {g,head,body,a,b,L,R};
}
function gaunt(){
 const a=longRig('096',{skin:'cold',hi:'sinew',lo:'hollow',w:.176,leg:1.12,torso:.88,arm:1.11,ar:.072,hz:.044,d:.55,height:2.47});
 const {g,head,body}=a;
 faceLines(head,'cold','hollow','tooth');
 for(const s of [-1,1]){
   sweep(head,'sinew',[[0,-.022,.142,.009],[s*.062,-.06,.137,.013],[s*.066,-.137,.137,.014],[s*.048,-.205,.119,.011],[0,-.219,.125,.007]]);
   for(let j=0;j<4;j++){
     const x=s*(.066+j*.009);
     sweep(head,'cold',[[x,.023,.108,.007],[x,-.063,.114-j*.008,.005],[x*.72,-.203+j*.009,.107,.002]]);
   }
 }
 ell(head,'cold',0,.052,-.014,.141,.224,.116);ell(head,'cold',0,-.086,.053,.101,.165,.076);
 for(const s of [-1,1]){
   ell(head,'sinew',s*.059,.028,.102,.051,.040,.035);
   ell(head,'hollow',s*.057,.018,.125,.033,.023,.017);
   ell(head,'cold',s*.060,.020,.139,.018,.013,.005);
   rod(head,'sinew',[s*.093,-.024,.104],[s*.073,-.203,.075],.014,.008);
   for(let i=0;i<6;i++){
     const y=.26+i*.061;
     rod(body,'sinew',[s*.035,y,.101],[s*(.131+(i%2)*.014),y+.03,.078],.014,.009);
   }
 }
 ell(head,'hollow',0,-.112,.118,.064,.108,.025);
 for(let i=0;i<7;i++){
   const x=(i-3)*.014;
   ell(head,'tooth',x,-.047+Math.abs(x)*.25,.14,.010,.014,.006,true);
   ell(head,'tooth',x,-.175-Math.abs(x)*.20,.13,.008,.013,.006,true);
 }
 return g;
}
function oldMan(){
 const a=longRig('106',{skin:'mire',hi:'mireLight',lo:'tar',w:.204,leg:.99,torso:.79,arm:.86,ar:.085,hx:-.052,hz:.104,ho:.035,height:2.14});
 const {g,head,body}=a;
 body.rotation.z=.069;
 ell(body,'tar',.013,.111,-.019,.199,.135,.136);
 ell(body,'tar',-.114,.465,-.032,.111,.239,.147);
 for(const s of [-1,1])for(let j=0;j<4;j++){
   const y=.275+j*.081;
   ell(body,j%2?'lesion':'mireLight',s*(.056+j*.017),y,.103,.065,.021,.020,true);
 }
 faceLines(head,'mireLight','tar','tooth');
 for(const s of [-1,1]){
   sweep(head,'tar',[[s*.016,-.069,.136,.012],[s*.053,-.064,.127,.019],[s*.08,-.036,.104,.007]]);
   for(let j=0;j<5;j++){
     const x=s*(.008+j*.013);
     rod(head,'mireLight',[x,-.059+j*.002,.146-j*.004],[x,-.079+j*.004,.149-j*.004],.006,.004);
     const z=.09+j*.018;
     sweep(body,'tar',[[s*(.1+j*.02),.57,z*.4,.009],[s*(.104+j*.017),.52,z,.019],[s*(.085+j*.021),.39-j*.024,z*.87,.011],[s*(.074+j*.022),.31-j*.037,z*.8,.003]]);
   }
 }
 ell(head,'mire',.014,.038,-.020,.123,.151,.122);
 ell(head,'mireLight',0,-.054,.044,.100,.105,.095,true);
 ell(head,'mireLight',-.016,-.014,.128,.031,.040,.032,true);
 for(const s of [-1,1]){
   ell(head,'tar',s*.053,.020,.106,.043,.028,.025);
   ell(head,'tooth',s*.057,.015,.128,.012,.009,.006);
   ear(head,'mire',s,s*.105,-.02,.004,.85);
 }
 ell(head,'tar',-.014,-.078,.128,.053,.028,.021);
 rod(head,'lesion',[-.085,.108,.066],[-.045,-.025,.119],.016,.011);
 ell(a.a,'tar',-.04,-.406,.023,.073,.140,.065,true);
 ell(a.R,'lesion',.008,-.414,.073,.079,.065,.036,true);
 return g;
}
function doctor(){
 const a=longRig('049',{skin:'plague',hi:'plagueSeam',lo:'plagueLeather',w:.215,leg:.97,torso:.74,arm:.74,ar:.084,hz:.015,height:2.12});
 const {g,body,head}=a;
 profile(body,'plague','coat049',[[.41,0],[.35,.089],[.28,.31],[.249,.52],[.206,.74],[.188,.91]],0,-.76,-.02,.90,1,.65);
 rod(body,'plagueLeather',[-.16,.59,.149],[.139,-.04,.163],.033,.033,.57);
 rod(body,'plagueSeam',[.077,.36,.178],[.173,-.644,.177],.009,.010,.65);
 rod(body,'plagueSeam',[-.162,.35,.128],[-.279,-.661,.124],.011,.011,.68);
 box(body,'plagueLeather',.174,-.113,.14,.178,.243,.119);
 box(body,'brass',.17,-.057,.212,.061,.039,.018);
 for(const s of [-1,1]){
   ring(head,'brass',s*.062,.019,.165,.042,.006);
   sweep(head,'plague',[[0,.14,.125,.019],[s*.071,.123,.134,.034],[s*.128,.048,.1,.045],[s*.121,-.083,.093,.041],[s*.098,-.145,.031,.026]]);
   for(let j=0;j<5;j++){
     const y=.647-j*.049;
     sweep(body,j%2?'plague':'plagueSeam',[[0,y-.08,.19,.013],[s*.108,y-.04,.17,.025],[s*.219,y,.095,.039],[s*.236,y+.013,-.054,.029],[s*.085,y-.081,-.17,.023],[0,y-.094,-.181,.009]]);
   }
   for(let j=0;j<4;j++)ell(head,'plagueLeather',s*(.071-j*.01),-.055-j*.012,.187+j*.027,.005,.006,.006);
 }
 ell(head,'plague',0,.032,-.043,.149,.220,.138);
 ell(head,'plagueSeam',0,.092,.013,.146,.140,.136);
 ell(head,'beak',0,-.014,.077,.116,.131,.081);
 const beak=ell(head,'beak',0,-.056,.175,.080,.062,.147,true);beak.rotation.x=.3;
 rod(head,'plagueLeather',[0,-.018,.160],[0,-.106,.280],.012,.007);
 for(const s of [-1,1]){
   ell(head,'plagueLeather',s*.063,.019,.142,.051,.051,.023);
   ell(head,'lensDark',s*.062,.019,.161,.039,.039,.013);
   ell(head,'lens',s*.056,.030,.174,.020,.013,.006);
 }
 for(let j=0;j<4;j++)box(body,'brass',-.035,.468-j*.078,.173,.022,.025,.018);
 return g;
}
function quadruped(id,o){
 const g=actor(id),b=group(g,'body'),head=group(g,'head',0,o.headY,o.headZ);
 ell(b,o.base,0,o.center,-.164,o.width,.319,o.long);
 ell(b,o.hi,0,o.center+.148,-.077,o.width*.92,.246,o.long*.91);
 ell(b,o.lo,0,o.center-.169,-.151,o.width*.86,.191,o.long*.78);
 for(let i=0;i<8;i++){
   const z=-o.long*.81+i*(o.long*1.35/7);
   const s=ell(b,o.hi,(i%2?.02:-.015),o.center+.35-Math.abs(z+.11)*.12,z,.115,.100+(i%3)*.023,.061,true);s.rotation.x=.35;
 }
 for(const s of [-1,1])animalBack(b,o,s,id);
 const legs=[];
 for(const s of [-1,1])for(const rear of [false,true]){
   const z=rear?-.589:.429,x=s*(o.width*.73),y=rear?o.center-.03:o.center+.072;
   const l=group(g,'leg'+legs.length,x,y,z);legs.push(l);
   ell(l,o.base,0,-.021,0,.124,.179,.159);
   garment(l,o.base,id+'leg',[s*.019,-.075,-.018],[s*.143,-y*.55,rear?.17:-.095],.122);
   ell(l,o.lo,s*.155,-y*.58,rear?.176:-.090,.084,.080,.084,true);
   rod(l,o.base,[s*.151,-y*.59,rear?.165:-.088],[s*.14,-y+.10,rear?-.012:.12],.086,.045);
   ell(l,o.lo,s*.137,-y+.089,rear?.032:.178,.092,.056,.118,true);
   for(let i=0;i<3;i++)ell(l,o.toe,s*.137+(i-1)*.048,-y+.072,rear?.132:.272,.017,.020,.053,true);
 }
 const tail=group(g,'tail',0,o.center,-o.long+.016);
 rod(tail,o.base,[0,0,0],[.056,-.20,-.37],.12,.092);
 rod(tail,o.lo,[.056,-.20,-.36],[.164,-.348,-.72],.089,.026);
 g.userData=Object.assign(g.userData,{legs,head,tail,height:o.headY+.4,radius:o.long});
 shadow(g,.65,.66);return {g,b,head,tail};
}
function hound(){
 const a=quadruped('939',{base:'redhide',hi:'redspine',lo:'reddark',toe:'tooth',width:.312,long:.90,center:.92,headY:1.015,headZ:.708});
 const {g,head}=a;
 ell(head,'reddark',0,.070,.096,.182,.201,.224);
 ell(head,'redhide',0,.040,.321,.164,.106,.236);
 ell(head,'redspine',0,.081,.356,.114,.075,.215,true);
 for(const s of [-1,1]){
   sweep(head,'reddark',[[s*.15,.08,.13,.031],[s*.17,.014,.257,.022],[s*.144,-.006,.39,.016],[s*.07,-.005,.523,.011],[0,-.006,.552,.006]]);
   for(let j=0;j<5;j++){
     const z=.151+j*.042;
     sweep(head,'redspine',[[s*.161,.041,z,.012],[s*.128,.13,z+.04,.017],[s*.052,.164,z+.086,.011],[0,.16,z+.095,.007]]);
   }
   const flap=ell(head,'reddark',s*.121,.057,.167,.085,.112,.146,true);flap.rotation.z=s*.27;
   for(let i=0;i<4;i++)ell(head,'redspine',s*(.135-i*.008),.044,.257+i*.065,.022,.019,.044,true);
 }
 const jaw=group(head,'jaw',0,-.061,.064);
 ell(jaw,'reddark',0,-.039,.240,.149,.050,.215);
 ell(jaw,'lesion',0,-.009,.226,.087,.033,.174);
 for(const s of [-1,1])for(let i=0;i<7;i++){
   const z=.218+i*.044,x=s*(.092+Math.sin(i*.44)*.054);
   rod(head,'tooth',[x,-.008,z],[x*.94,-.067-(i%3)*.012,z+.006],.018,.003);
   rod(jaw,'tooth',[x*.92,-.013,z-.06],[x*.87,.022+(i%2)*.010,z-.057],.014,.003);
 }
 jaw.rotation.x=.18;g.userData.jaw=jaw;return g;
}
function sleepwalker(){
 const a=longRig('966',{skin:'veil',hi:'paleVeil',lo:'violetDark',w:.155,leg:1.06,torso:.77,arm:1.02,ar:.066,hz:.031,height:2.20});
 const {g,head,body}=a; ell(head,'veil',0,.061,0,.104,.181,.092);
 ell(head,'paleVeil',0,-.046,.050,.087,.129,.087,true);
 ell(head,'violetDark',0,-.064,.125,.030,.074,.018);
 for(const s of [-1,1]){
   for(let j=0;j<4;j++){
     const x=s*(.038+j*.021);
     sweep(head,'veil',[[x,.119,.022,.013],[x*1.16,.067,-.039,.022],[x*1.25,.016,-.121,.014],[x*1.31,-.133,-.15,.009],[x*1.07,-.238,-.171,.002]]);
   }
   for(let j=0;j<5;j++){
     const x=s*(.035+j*.013);
     sweep(head,'paleVeil',[[x,.118,.062,.01],[x,.052,.086,.008],[x*.97,-.016,.102,.006],[x*.65,-.128,.112,.002]]);
   }
   ell(head,'violetDark',s*.053,.019,.100,.029,.013,.011);
   for(let j=0;j<4;j++)rod(body,'paleVeil',[s*.012,.226+j*.083,.102],[s*.116,.248+j*.086,.060],.011,.007);
 }
 return g;
}
function peripheral(){
 const a=quadruped('372',{base:'veil',hi:'paleVeil',lo:'violetDark',toe:'antler',width:.224,long:.67,center:.65,headY:.80,headZ:.54});
 const {g,head}=a;
 ell(head,'violetDark',0,.035,.132,.136,.119,.253,true);
 ell(head,'paleVeil',0,.089,.282,.091,.066,.194,true);
 for(const s of [-1,1]){
  rod(head,'paleVeil',[s*.072,.035,.144],[s*.196,.264,.024],.062,.019);
  rod(head,'violetDark',[s*.195,.266,.025],[s*.229,.364,-.043],.029,.006);
  for(let i=0;i<4;i++)ell(head,'veil',s*.089,.01,.154+i*.064,.021,.024,.042,true);
 }
 return g;
}
function stalker(){
 const a=longRig('513-1',{skin:'shadow',hi:'violetDark',lo:'tar',w:.150,leg:1.27,torso:.84,arm:1.25,ar:.052,hz:.033,height:2.51});
 ell(a.head,'shadow',0,.078,.006,.121,.202,.075,true);
 ell(a.head,'violetDark',0,-.027,.057,.075,.124,.052,true);
 ell(a.body,'shadow',-.077,.49,.015,.171,.224,.12,true);
 for(let i=0;i<5;i++)rod(a.body,'steel',[-.029,.22+i*.046,.11],[.022,.245+i*.047,.117],.007,.005);
 return a.g;
}
function bear(eared){
 const g=actor(eared?'1048-A':'1048');
 const end=eared?'reddark':'teddyDark',tan=eared?'ear':'teddy';
 const body=ell(g,tan,0,.295,.016,.166,.226,.122);
 ell(g,eared?'lesion':'teddyPatch',0,.289,.108,.101,.135,.046);
 ell(g,tan,0,.589,.01,.161,.148,.131);
 ell(g,eared?'lesion':'teddyPatch',0,.541,.110,.092,.069,.055);
 for(const s of [-1,1]){
    ring(g,end,s*.056,.613,.127,.019,.003);
    sweep(g,end,[[0,.545,.163,.004],[s*.009,.529,.166,.003],[s*.038,.526,.158,.004],[s*.051,.538,.154,.002]]);
    sweep(g,end,[[s*.023,.724,.027,.003],[s*.087,.69,.093,.004],[s*.11,.627,.104,.003],[s*.116,.55,.087,.004],[s*.085,.483,.08,.003]]);
    sweep(g,end,[[0,.419,.113,.004],[s*.075,.387,.126,.005],[s*.104,.312,.111,.005],[s*.091,.229,.11,.004],[s*.029,.161,.112,.003]]);
    for(let j=0;j<4;j++)rod(g,'stitch',[s*.092,.247+j*.028,.118],[s*.112,.256+j*.028,.105],.003,.003);
    const p=ell(g,tan,s*.126,.686,.005,.061,.064,.042);p.rotation.z=s*-.44;
    ell(g,eared?'reddark':'teddyPatch',s*.127,.687,.037,.035,.041,.014);
    ell(g,end,s*.056,.613,.119,.019,.022,.016);
    const shoulder=group(g,s===1?'waveArm':'leftArm',s*.145,.388,.02);
    const arm=ell(shoulder,tan,s*.015,-.057,.008,.066,.125,.064);arm.rotation.z=s*.49;
    ell(shoulder,end,s*.024,-.137,.042,.037,.047,.029);
    if(s===1)g.userData.waveArm=shoulder;
    ell(g,tan,s*.088,.124,.029,.086,.10,.084);
    ell(g,end,s*.099,.085,.082,.058,.059,.065);
 }
 ell(g,end,0,.559,.159,.025,.019,.018,true);
 for(let i=0;i<6;i++)rod(g,'stitch',[-.026,.245+i*.032,.150],[-.002,.261+i*.032,.151],.004,.004);
 if(eared)for(let i=0;i<15;i++){
   const a=i*2.395, y=.24+(i%6)*.078, r=i>8?.143:.155;
   const e=group(null,'growth',Math.cos(a)*r,y,Math.sin(a)*r);
   e.rotation.set(.3*Math.cos(a),a+1.57,.68*Math.sin(a*2));
   ell(e,'ear',0,0,.027,.041,.079,.029,true);
   ell(e,'lesion',0,.011,.053,.019,.048,.009);
   sweep(e,'ear',[[.008,-.032,.045,.01],[-.026,-.018,.051,.009],[-.032,.037,.046,.011],[.002,.062,.047,.012],[.023,.051,.048,.01],[.026,.007,.05,.007],[.01,-.014,.061,.005]]);
   sweep(e,'ear',[[0,-.01,.058,.005],[-.012,.011,.06,.007],[0,.032,.059,.005],[.013,.021,.062,.003]]);
   // Pin each ear to the body batch. Only the waving arm needs its pivot.
   e.updateMatrix();
   for(const part of e.children.slice()){
     part.applyMatrix4(e.matrix);
     g.add(part);
   }
 }
 void body;shadow(g,.23,.59);g.userData.height=.78;return g;
}
function duck(){
 const g=actor('duck');
 ell(g,'duck',0,.122,0,.155,.102,.213);
 ell(g,'duck',0,.231,.096,.110,.107,.108);
 ell(g,'duckOrange',0,.212,.190,.069,.027,.064);
 for(const s of [-1,1]){
    for(let i=0;i<3;i++)sweep(g,'duck',[[s*.13,.12+i*.018,.057,.008],[s*.159,.12+i*.015,-.026,.014],[s*.106,.113+i*.02,-.166,.004]]);
    ell(g,'warning',s*.126,.140,-.032,.041,.058,.134);
    ell(g,'iris',s*.052,.253,.172,.011,.015,.008);
 }
 ell(g,'duck',0,.164,-.164,.081,.060,.116,true);
 g.userData.height=.36;return g;
}
function forest(){
 const a=quadruped('860-3',{base:'forest',hi:'timber',lo:'liner',toe:'antler',width:.36,long:1.08,center:1.21,headY:1.44,headZ:.84});
 const {g,head,b}=a;
 ell(head,'timber',0,.065,.118,.196,.194,.247,true);
 ell(head,'forest',0,-.066,.284,.154,.127,.267,true);
 for(const s of [-1,1]){
   ell(head,'hollow',s*.099,.065,.290,.072,.033,.036);
   ell(head,'amber',s*.099,.066,.321,.042,.022,.014,true);
   rod(head,'antler',[s*.101,.173,.067],[s*.250,.470,-.044],.077,.050);
   rod(head,'antler',[s*.247,.467,-.044],[s*.232,.739,-.141],.052,.022);
   rod(head,'antler',[s*.247,.467,-.044],[s*.416,.601,-.118],.037,.015);
   rod(head,'antler',[s*.414,.600,-.117],[s*.453,.696,-.217],.018,.006);
   rod(head,'timber',[s*.095,-.005,.175],[s*.187,.110,.088],.060,.021);
   for(let i=0;i<7;i++)ell(b,'forest',s*(.23+i*.006),1.17+i*.027,-.673+i*.142,.152,.055,.112,true);
 }
 return g;
}
function traveler(){
 const a=longRig('1499-1',{skin:'ash',hi:'ashDark',lo:'liner',w:.213,leg:.94,torso:.67,arm:.76,ar:.093,hz:.038,height:2.02});
 const {g,body,head}=a;
 ell(body,'ashDark',0,.282,-.119,.225,.323,.154,true);
 for(let i=0;i<5;i++)rod(body,'steel',[-.126,.116+i*.085,-.229],[.151,.102+i*.088,-.224],.009,.009);
 ell(head,'ash',0,.052,-.040,.148,.188,.137);
 ell(head,'ashDark',0,-.029,.061,.120,.131,.093);
 ell(head,'liner',0,-.096,.125,.076,.073,.067);
 for(const s of [-1,1]){
   ell(head,'liner',s*.056,.023,.140,.059,.057,.036);
   ell(head,'lens',s*.060,.029,.166,.041,.041,.016);
   ell(head,'steel',s*.047,.044,.181,.021,.012,.006);
   rod(head,'liner',[s*.095,-.066,.131],[s*.181,-.379,.031],.035,.025);
 }
 badge(body,'1499','UNLISTED','#3d4c4b','#c9cfac',0,.442,.159,.128,.062);
 return g;
}
function skull(){
 const g=actor('1123');
 ell(g,'beak',0,.103,-.021,.145,.149,.150,true);
 ell(g,'chipped',0,.011,.054,.111,.081,.121,true);
 for(const s of [-1,1]){
   sweep(g,'beak',[[s*.008,.083,.119,.01],[s*.052,.113,.131,.018],[s*.098,.093,.113,.016],[s*.108,.045,.09,.01],[s*.057,.026,.122,.014],[s*.025,.048,.126,.008]]);
   sweep(g,'beak',[[s*.096,.038,.114,.014],[s*.124,.025,.054,.018],[s*.119,.018,-.014,.012],[s*.079,.004,-.051,.008]]);
   ell(g,'hollow',s*.058,.073,.117,.054,.049,.027);
   ell(g,'aggregate',s*.063,.090,.137,.056,.017,.031,true);
   rod(g,'beak',[s*.101,.031,.052],[s*.079,-.032,.132],.025,.018);
 }
 ell(g,'hollow',0,.013,.143,.033,.042,.019);
 for(let i=0;i<7;i++)ell(g,'tooth',.02*(i-3),-.035,.153-Math.abs(i-3)*.006,.012,.023,.016,true);
 fracture(g,[[.068,.201,.074],[.019,.149,.109],[.033,.100,.136]]);
 g.userData.height=.34;return g;
}
// Batch contiguous visual pieces by material in each independent animation pivot.
const batches=new Map();
function batchNode(node,key){
 const groups=new Map();
 const children=node.children.slice();
 for(let i=0;i<children.length;i++){
   const c=children[i];
   if(c.isGroup){batchNode(c,key+'/'+i+':'+c.name);continue;}
   if(!c.isMesh||c.name==='contact-shadow')continue;
   const m=c.material;
   if(!groups.has(m))groups.set(m,[]);
   groups.get(m).push(c);
 }
 for(const [m,list] of groups){
   if(list.length<2)continue;
   const k=key+'|'+m.name;
   let geo=batches.get(k);
   if(!geo){
     const parts=list.map(o=>{o.updateMatrix();return {geo:o.geometry,matrix:o.matrix.clone()};});
     geo=merge(parts,0);
     if(parts.some(p=>variants.has(p.geo)))variants.set(geo,{build:i=>merge(parts,i),levels:[geo]});
     batches.set(k,geo);
   }
   for(const part of list)node.remove(part);
   const combined=new THREE.Mesh(geo,m);combined.name='paint-kit:'+m.name;node.add(combined);
 }
}
H.pose096=function(g,sitting){
 const u=g.userData;
 if(sitting){
   u.body.position.y=.52;u.body.rotation.x=.22;
   u.legL.position.y=u.legR.position.y=.51;
   u.legL.rotation.set(-1.46,0,-.30);u.legR.rotation.set(-1.46,0,.30);
   u.kneeL.rotation.x=2.03;u.kneeR.rotation.x=2.03;
   u.armL.rotation.set(-1.0,0,.28);u.armR.rotation.set(-1.0,0,-.28);
   u.head.rotation.x=.45;
 }else{
   u.body.position.y=1.12;u.body.rotation.x=0;
   u.legL.position.y=u.legR.position.y=1.12;
   u.legL.rotation.set(0,0,0);u.legR.rotation.set(0,0,0);
   u.kneeL.rotation.x=0;u.kneeR.rotation.x=0;
   u.armL.rotation.set(0,0,0);u.armR.rotation.set(0,0,0);u.head.rotation.x=0;
 }
};
H.gait=function(g,t,amplitude,alert){
 const u=g.userData;
 if(!u.legs)return;
 u.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(t*7+(i===1||i===2?Math.PI:0))*amplitude;});
 u.head.rotation.x=Math.sin(t*3.3)*amplitude*.21;
 u.tail.rotation.y=Math.sin(t*3.1)*(.09+amplitude*.23);
 if(u.jaw)u.jaw.rotation.x=(alert?.36:.14)+Math.sin(t*4.5)*.04;
};
function assemble(id,variation=0){

 if(Object.hasOwn(outfits,id))return human(id,variation);
 switch(id){
 case '173':return statue();
 case '106':return oldMan();
 case '096':return gaunt();
 case '049':return doctor();
 case '939':return hound();
 case '966':return sleepwalker();
 case '372':return peripheral();
 case '513-1':return stalker();
 case '035-mask':return mask035();
 case '1048':return bear(false);
 case '1048-A':return bear(true);
 case 'duck':return duck();
 case '860-3':return forest();
 case '1499-1':return traveler();
 case '1123':return skull();
 default:throw Error('Unknown character '+id);
 }
 }
const actors=new Set(), kits=new WeakMap(), position=V(0,0,0);
H.setDetail=function(actor,level){
 const kit=kits.get(actor);
 if(!kit||kit.level===level)return;
 for(const part of kit.parts)part.mesh.geometry=atLevel(part.geo,level);
 kit.level=level;
};
H.updateDetail=function(camera,quality){
 const near={minimal:3,low:5,medium:7,high:9,ultra:12}[quality]||7;
 for(const actor of actors){
   if(!actor.visible)continue;
   const distance=actor.getWorldPosition(position).distanceTo(camera.position);
   const current=kits.get(actor).level;
   // Hysteresis avoids swapping repeatedly at a boundary.
   const first=near+(current===0?.6:-.6), second=near*2+(current===2?-1:1);
   H.setDetail(actor,distance>second?2:distance>first||quality==='minimal'?1:0);
 }
};
H.create=function(id,variation=0){
 const g=assemble(id,variation);
 batchNode(g,id+':'+(variation%2));
 const parts=[];
 const shadowed=S.fx?.quality==='high'||S.fx?.quality==='ultra';
 g.traverse(mesh=>{
   if(!mesh.isMesh||mesh.name==='contact-shadow')return;
   mesh.castShadow=shadowed&&!mesh.material.transparent;
   if(variants.has(mesh.geometry))parts.push({mesh,geo:mesh.geometry});
 });
 kits.set(g,{parts,level:0});
 g.addEventListener('added',()=>actors.add(g));
 g.addEventListener('removed',()=>actors.delete(g));
 return g;
};
H.ids=Object.freeze([...Object.keys(outfits),'173','106','096','049','939','966','372','513-1','035-mask','1048','1048-A','duck','860-3','1499-1','1123']);
S.characters=Object.freeze(H);
})(window.SCP);
