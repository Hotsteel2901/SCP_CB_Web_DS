"""Six camera fixtures for reviewing R10 signage and architecture, not a playthrough."""
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from r6_compare import serve

root, out = sys.argv[1:3]
out = Path(out)
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME', '/usr/bin/chromium'), args=[
        '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    p = b.new_page(viewport={'width': 1024, 'height': 620})
    p.set_default_timeout(120000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.add_init_script('window.requestAnimationFrame=()=>0;')
    p.goto(serve(root) + '/?seed=R9-TRANSIT&diff=safe')
    p.locator('#openOptions').click()
    p.locator('#qualityInput').select_option('high')
    p.locator('#menuBack').click()
    p.locator('#startBtn').click()
    p.wait_for_function("SCP.game.state==='play'", timeout=90000, polling=100)
    assert p.evaluate("SCP.game.layout.revision") == 11
    for zone, degree in [('LCZ', 3), ('LCZ', 4), ('HCZ', 2), ('HCZ', 4), ('EZ', 2), ('EZ', 4)]:
        result = p.evaluate("""([zone,num])=>{
          const S=SCP,g=S.game,L=g.layout,w=g.world;
          const candidates=[...L.cells.values()].filter(c=>c.zone===zone&&!c.special&&!c.sideType&&
            !c.hallType&&Object.values(c.open).filter(Boolean).length===num);
          const c=candidates.find(c=>c.open.s)||candidates[0];
          if(!c)return null;
          const dir=c.open.s?'s':Object.keys(c.open).find(s=>c.open[s]),{dc,dr}=S.DIRS[dir];
          g.area='facility';g.notarget=true;g.god=true;g.world.intake.open=true;
          const x=S.worldX(c.c)+dc*3.28,z=S.worldZ(c.r)-dr*3.28,yaw=Math.atan2(dc,-dr)+.28;
          Object.assign(g.player,{x,z,yaw,pitch:.02});
          g._tick(.01);
          g.camera.position.set(x,1.62,z);
          g.camera.rotation.set(.02,yaw,0,'YXZ');
          g.camera.updateMatrixWorld();
          w.cullTiles();
          g.renderer.render(g.scene,g.camera);
          return [c.c,c.r,g.renderer.info.render.triangles];
        }""", [zone, degree])
        assert result and result[2] > 0, (zone, degree, result)
        print(zone, degree, result, flush=True)
        p.screenshot(path=str(out / f'{zone}{degree}.png'))
    assert not errors, errors
    b.close()
