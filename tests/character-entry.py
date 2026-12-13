"""Actual map/scene wiring coverage: preserves game models, sets deterministic camera positions."""
import json, os, pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ.get('SCP_QA','entry-output'));out.mkdir(parents=True,exist_ok=True)
actors={'escort':'intake','mtf':'gatea','chaos':'gatea','dclass':'facility','researcher':'facility',
'zombie':'facility','bio008':'facility','possessed':'facility','173':'facility','106':'facility','096':'facility',
'049':'facility','939':'facility','966':'facility','372':'facility','513-1':'facility',
'035-mask':'facility','1048':'facility','1048-A':'facility','duck':'facility','860-3':'forest','1499-1':'odim','1123':'facility'}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':800,'height':465}); errs=[]
 p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script("window.requestAnimationFrame=()=>0;")
 p.goto(os.environ['SCP_URL']+'/?seed=R4-CHECK')
 p.wait_for_timeout(270)
 p.locator('#qualityInput').select_option('low'); p.locator('#startBtn').click(force=True)
 p.wait_for_function("SCP.game.state==='play'",timeout=85000,polling=150)
 p.evaluate("""()=>{const g=SCP.game;g.notarget=true;g.world.intake.open=true;g.enterChamber();
  g.spawnStalker();
  const a=g.world.extraAreas.gatea,gp=g.world.spawn.chamber;
  g.spawnMTF(a.spawn.x-2,a.spawn.z-3,1,'mtf');g.spawnMTF(a.spawn.x+2,a.spawn.z-3,1,'chaos');
  g.enterForest();g.monsterMesh.position.set(g.forest.monster.x,0,g.forest.monster.z);g.exitForest(false);
  g.inv.add('mask1499');g.useItemAt(g.inv.slots.indexOf('mask1499'));
  for(let i=0;i<4;i++)g.odimMesh[i].position.set(g.odim.monsters[i].x,0,g.odim.monsters[i].z);
  g.area='facility';g.setFog('facility');g.player.x=gp.x;g.player.z=gp.z;
  g.npcs.p106.mesh.position.set(g.world.rooms.chamber106.cx,0,g.world.rooms.chamber106.cz+.91);
  g.npcs.extra.p372.mesh?.position.set(g.world.rooms.roompj.cx,0,g.world.rooms.roompj.cz);
 }""")
 fn="""([id,zone])=>{
 const g=SCP.game,W=g.world;
 const list=[];
 g.scene.traverse(o=>{if(o.userData.actorId===id)list.push(o)});
 if(!list.length)throw Error('Missing actual actor '+id);
 let m=list.find(o=>!o.userData.sceneRole)||list[0];
 if(id==='035-mask')m=list.find(o=>o.parent===g.scene)||m;
 if(id==='dclass')m=list.find(o=>!o.userData.sceneRole)||m;
 if(id==='372')m.position.set(W.rooms.roompj.cx,0,W.rooms.roompj.cz);
 if(id==='513-1')m.position.set(W.rooms.room513.cx,0,W.rooms.room513.cz+.4);
 if(id==='1048'||id==='1048-A')m.position.set(W.rooms.lobby.cx,0,W.rooms.lobby.cz+(id==='1048'?1.1:-.6));
 m.visible=true; g.area=zone;
 W.intake.group.visible=zone==='intake';
 g.setFog(zone);
 const dead=String(m.userData.sceneRole||'').startsWith('fallen-');
 const hudIds=['subtitle','achvToast','msgs','hint'];
 hudIds.forEach(k=>{const el=document.getElementById(k);if(el)el.style.visibility='hidden';});
 if(id==='966'){g.worn.nvg='nvg';document.querySelector('#nvgVg').style.opacity='.29';}
 else {g.worn.nvg=null;document.querySelector('#nvgVg').style.opacity='0';}
 const gl=g.renderer.getContext(), c=g.renderer.domElement;
 const size=76,sW=Math.min(c.width,size),sH=Math.min(c.height,size);
 function read(){
   const arr=new Uint8Array(sW*sH*4);
   gl.readPixels(Math.floor((c.width-sW)/2),Math.floor((c.height-sH)/2),sW,sH,gl.RGBA,gl.UNSIGNED_BYTE,arr);
   return arr;
 }
 const original=m.position.clone(), was=m.visible, oldAngle=m.rotation.y;
 let best=null;
 let visible=false;
 for(const nudge of [[0,0],[.38,.62],[-.49,-.71],[.55,-.73]]){
   if(visible)break;
   if(nudge[0]&&m.parent!==g.scene)continue;
   m.position.set(original.x+nudge[0],original.y,original.z+nudge[1]);
   m.updateMatrixWorld(true);
   const at=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
   for(const d of [2.31,1.54,1.12,3.16]){
     if(visible)break;
     for(const angle of [.18,-.73,.82,-1.47,1.46,2.70,-2.22]){
       if(!dead&&id!=='1123'&&id!=='035-mask') m.rotation.y=id==='escort'?oldAngle:angle;
       const x=at.x+Math.sin(angle)*d,z=at.z+Math.cos(angle)*d;
       g.player.x=x;g.player.z=z;
       g.camera.position.set(x,dead?1.45:at.y+(d>1.4?.31:.15),z);
       g.camera.lookAt(at);
       g.plight.position.set(x,Math.max(at.y+.37,1.35),z);
       g.localLights.update(.65);
       const walls=W.collidersNear(x,z,g.area);
       if(walls.some(b=>b.y0<g.camera.position.y&&b.y1>g.camera.position.y&&SCP.segmentHitsBox(x,z,at.x,at.z,b)))continue;
       m.visible=false;g.renderer.render(g.scene,g.camera);const bg=read();
       m.visible=true;g.renderer.render(g.scene,g.camera);const fg=read();
       let diff=0;
       for(let i=0;i<fg.length;i+=4)if(Math.abs(bg[i]-fg[i])+Math.abs(bg[i+1]-fg[i+1])+Math.abs(bg[i+2]-fg[i+2])>19)diff++;
       if(!best||diff>best.diff)best={diff,d,angle,nudge};
       if(diff>340){visible=true;break;}
     }
   }
 }
 if(!visible)throw Error('Actor occluded in forensic view: '+id+' / '+JSON.stringify(best));
 const at=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
 const materials=new Set();m.traverse(o=>{if(o.isMesh&&o.name!=='contact-shadow')materials.add(o.material.name);});
 return {role:id,zone,materials:[...materials],world:[at.x,at.y,at.z],rendered:g.renderer.info.render.calls,changedCenterPixels:best.diff};
 }"""
 stats=[]
 for i,(actor,zone) in enumerate(actors.items(),1):
  r=p.evaluate(fn,[actor,zone]);stats.append(r)
  p.screenshot(path=str(out/(f'{i:02d}-{actor}.png')),timeout=90000)
  print(actor,zone,len(r['materials']),r['rendered'],flush=True)
 assert len(stats)==23 and not errs and all(r['rendered']>0 and len(r['materials'])>=3 and all(n.startswith('R5/') for n in r['materials']) for r in stats),(stats,errs)
 (out/'entry.json').write_text(json.dumps(stats,indent=2),encoding='utf8')
 b.close()
