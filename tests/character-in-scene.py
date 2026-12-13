"""Render R4 and R5 at equal camera / pose / light, and isolate an ACTOR in situ for review."""
import json, math, os, pathlib, sys
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ.get('SCP_QA','actor-qa'));out.mkdir(parents=True,exist_ok=True)
seed=os.getenv('SCP_SEED','R4-CHECK')
opts=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
which=os.getenv('SCP_ART','after')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=opts)
 p=b.new_page(viewport={'width':940,'height':550});errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("window.requestAnimationFrame=()=>0;")
 p.goto(os.environ['SCP_URL']+'/?seed='+seed)
 p.wait_for_timeout(250)
 p.locator('#qualityInput').select_option('low')
 p.locator('#startBtn').click(force=True)
 p.wait_for_function("SCP.game.state==='play'",polling=100,timeout=75000)
 scene_function="""([actor,distance])=>{
 const g=SCP.game, W=g.world;
 const guard=W.intake.group.children.find(n=>n.isGroup&&n.userData.leg&&n.userData.leg2);
 const m=actor==='173'?g.npcs.p173.mesh:guard;
 if(!m)throw Error('actor not wired into real scene');
 if(actor==='escort'){W.intake.open=true;W.intake.panel.position.y=4.96;}
 if(actor==='173'&&g.area==='intake'){W.intake.open=true;g.enterChamber();}
 g.area=actor==='173'?'facility':'intake'; W.intake.group.visible=actor!=='173';
 g.setFog(g.area); g.keys={};
 const z=m.position.z,x=m.position.x;
 m.rotation.y=actor==='173'?0:-.27;
 let nx=actor==='escort'?W.intake.x-.42:x-.16,nz=z+distance;
 g.player.x=nx;g.player.z=nz;
 const cam=g.camera;cam.position.set(nx,1.49,nz);cam.lookAt(x,1.00,z);
 // Fix both scenes to the same transfer, fog, colors, point-light locations and intensity.
 g.scene.fog.color.setHex(0x152127);g.scene.fog.near=4.5;g.scene.fog.far=31;
 g.renderer.setClearColor(0x152127);g.renderer.toneMappingExposure=.94;
 const old=g.scene.userData.qaLights;if(old)old.forEach(l=>g.scene.remove(l));
 const live=[];
 g.scene.traverse(o=>{if(o.isLight)o.intensity=0});
 function point(c,i,d,x,y,z){const l=new THREE.PointLight(c,i,d,1.25);l.position.set(x,y,z);g.scene.add(l);live.push(l);}
 const hemi=new THREE.HemisphereLight(0xb7d6df,0x746657,.58);live.push(hemi);g.scene.add(hemi);
 point(0xe4d6bb,1.4,12,x+1.85,3.05,z+1.28);
 point(0x8db3cb,.70,12,x-1.70,2.78,z-1.30);
 g.scene.userData.qaLights=live;
 g.renderer.render(g.scene,cam);
 const mats=[];m.traverse(n=>{if(n.isMesh&&n.material.color)mats.push({name:n.material.name, rgb:n.material.color.getHex()});});
 return {role:m.userData.actorId||actor,distance,triangles:g.renderer.info.render.triangles,materials:[...new Set(mats.map(m=>m.name+':'+m.rgb.toString(16)))]};
 }"""
 results=[]
 for actor in ['escort','173']:
  for desc,dist in [('near',2.35),('far',5.3)]:
   results.append(p.evaluate(scene_function,[actor,dist]))
   p.screenshot(path=str(out/(which+'-'+actor+'-'+desc+'-low.png')),timeout=90000)
 assert not errors,errors
 (out/(which+'-scene.json')).write_text(json.dumps(results,indent=2),encoding='utf8')
 print(which, [(r['role'],r['distance'],len(r['materials'])) for r in results],flush=True)
 b.close()
