"""WebGL visual fixtures. This camera inspection is separate from input playthroughs."""
import os, sys, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from r6_compare import serve
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':960,'height':576})
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:print(m.text[:500],flush=True) if m.type=='error' else None)
    p.add_init_script('window.requestAnimationFrame=()=>0;')
    p.goto(serve(sys.argv[1])+'/?seed=R9-557&diff=safe')
    p.locator('#openOptions').click()
    p.locator('#qualityInput').select_option('high')
    p.locator('#menuBack').click()
    p.locator('#startBtn').click()
    p.wait_for_function("SCP.game.state==='play'||document.querySelector('#launchNote').textContent.includes('无法进入设施')",timeout=120000,polling=150)
    assert p.evaluate("SCP.game.layout.revision===11 && SCP.game.state==='play'"),errors
    for target in ['room860','filterGallery','roomscps2','B1','HCZ','LCZ','EZ','storage','medbay','checkpoint','server','chamber106','gateB','room914']:
        info=p.evaluate("""name=>{
          const S=SCP,g=S.game,L=g.layout,w=g.world;
          const hall=[...L.cells.values()].find(c=>c.zone===name&&c.span?.index===1);
          const room=w.rooms[name],c=hall||room?.cell||[...L.cells.values()].find(c=>c.hallType===name)||L.get(4,7);
          const x=S.worldX(c.c),z=S.worldZ(c.r);
          const pos=hall?{x:x-3.2,z:z+.32}:room?room.toWorld(.24,3.16):{x:x+.21,z:z+3.35};
          let yaw=hall?-Math.PI/2+.04:Math.atan2(pos.x-x,pos.z-z);
          g.area='facility';g.setFog('facility');g.notarget=true;g.god=true;g.world.intake.open=true;
          if(name==='room860'){
            const d=w.forestDoor;
            Object.assign(pos,{x:d.x+2.15*(d.approach.x-d.x),z:d.z+2.15*(d.approach.z-d.z)});
            yaw=Math.atan2(pos.x-d.x,pos.z-d.z);
          }
          if(name==='filterGallery'&&c.open.e){Object.assign(pos,{x:x-3.28,z});yaw=-Math.PI/2+.18;}
          if(name==='B1'){
            g.area='storage939';g.setFog(g.area);g.breach=true;
            Object.assign(pos,S.storage939Plan.at(1,0));yaw=-Math.PI/2;
          }
          Object.assign(g.player,pos,{yaw,pitch:-.05});
          g._tick(.01);g.localLights.update(.27);
          g.camera.position.set(pos.x,1.62,pos.z);g.camera.rotation.set(-.05,yaw,0,'YXZ');
          g.flash.intensity=1.1;g.renderer.shadowMap.needsUpdate=true;
          S.characters.updateDetail(g.camera,S.fx.quality);w.cullTiles();g.renderer.render(g.scene,g.camera);
          return {image:g.renderer.domElement.toDataURL('image/png').split(',')[1],
            shadows:!!g.flash.shadow.map,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};
        }""",target)
        (out/(target+'.png')).write_bytes(base64.b64decode(info.pop('image')))
        print(target,info,flush=True)
        assert info['shadows'] and info['triangles']>0 and not errors,errors
    b.close()
