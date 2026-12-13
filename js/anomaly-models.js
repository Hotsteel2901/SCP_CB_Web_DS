/* Distinct original silhouettes for the two off-site encounters. */
window.SCP=window.SCP||{};
(function(S){
  const fx=S.fx;
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  function rod(group,mat,a,b,r0,r1){
    const av=v(...a),bv=v(...b),delta=bv.clone().sub(av);
    const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,delta.length(),7,1),mat);
    o.position.copy(av).addScaledVector(delta,.5);
    o.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());group.add(o);return o;
  }
  function facet(g,mat,x,y,z,rx,ry,rz,n=0){
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1,n),mat);
    m.position.set(x,y,z);m.scale.set(rx,ry,rz);g.add(m);return m;
  }
  S.offsiteModels={
    forest(){
      const g=new THREE.Group();
      const bark=fx.std({color:0x212927,map:fx.noiseMap(),roughness:.93,metalness:.03});
      const grey=fx.std({color:0x49524e,roughness:.91});
      const light=new THREE.MeshBasicMaterial({color:0xeda46b});
      const trunk=facet(g,bark,0,1.34,-.20,.38,.39,.91,1);
      trunk.rotation.x=.25;
      facet(g,bark,0,1.61,.60,.34,.45,.43,1);
      const skull=facet(g,grey,0,1.62,.88,.24,.22,.33,0);
      skull.rotation.z=.17;
      for(const side of [-1,1]){
        rod(g,bark,[side*.24,1.46,.44],[side*.59,.69,.81],.18,.10);
        rod(g,grey,[side*.59,.69,.81],[side*.71,.21,1.16],.10,.055);
        rod(g,bark,[side*.24,1.16,-.65],[side*.60,.61,-.51],.20,.105);
        rod(g,grey,[side*.60,.61,-.51],[side*.51,.15,-1.09],.10,.05);
        rod(g,grey,[side*.20,1.61,.56],[side*.46,2.09,.44],.095,.025);
        rod(g,grey,[side*.46,2.09,.44],[side*.62,2.34,.25],.035,.014);
        const eye=facet(g,light,side*.13,1.65,1.145,.044,.025,.035);
        eye.rotation.z=side*-.6;
      }
      for(let i=0;i<7;i++)rod(g,grey,[0,1.63,-.88+i*.19],[Math.sin(i)*.19,1.94+i*.045,-.95+i*.18],.075,.019);
      g.add(fx.blobShadow(.76,.66));return g;
    },
    visor(){
      const g=new THREE.Group();
      const shell=fx.std({color:0x73817b,map:fx.noiseMap(),metalness:.13,roughness:.86});
      const linen=fx.std({color:0x414a47,map:fx.noiseMap(),metalness:.02,roughness:.94});
      const black=fx.std({color:0x141a19,metalness:.37,roughness:.45});
      const glass=new THREE.MeshStandardMaterial({color:0x142c31,metalness:.53,roughness:.2,emissive:0x287965,emissiveIntensity:.20});
      facet(g,linen,0,1.14,0,.29,.52,.23,1);
      facet(g,shell,0,1.43,-.01,.42,.30,.26,1);
      facet(g,shell,0,1.89,.025,.208,.31,.25,1);
      facet(g,black,0,1.91,.218,.169,.104,.084,1);
      for(const side of [-1,1]){
        rod(g,linen,[side*.24,1.36,0],[side*.42,.75,.06],.146,.079);
        rod(g,shell,[side*.42,.75,.06],[side*.43,.44,.19],.083,.05);
        rod(g,linen,[side*.14,.99,-.01],[side*.18,.44,.08],.151,.104);
        rod(g,shell,[side*.18,.44,.08],[side*.22,.17,-.02],.108,.087);
        const lens=facet(g,glass,side*.083,1.94,.281,.078,.05,.031,1);
        lens.rotation.z=side*.32;
        rod(g,black,[side*.123,1.78,.168],[side*.23,1.26,.186],.044,.034);
      }
      facet(g,black,0,1.71,.244,.098,.112,.082,1);
      g.add(fx.blobShadow(.47,.74));return g;
    }
  };
})(window.SCP);
