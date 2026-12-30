"""Chromium fixture for the projected bay IDs and denied/open reader states."""
import base64
import pathlib
import os
import sys
from playwright.sync_api import sync_playwright
from r6_compare import serve

out = pathlib.Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = b.new_page(viewport={'width':844,'height':390}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.set_default_timeout(120000)
    page.add_init_script("requestAnimationFrame=()=>0;localStorage.setItem('scpcb.r4.settings.quality','minimal')")
    page.goto(serve(sys.argv[1])+'/?seed=R9-557')
    page.locator('#startBtn').tap()
    page.wait_for_function("SCP.game.state==='play'", polling=100)
    page.evaluate("""()=>{
      const S=SCP,g=S.game,w=g.world;
      w.intake.open=true;g.enterChamber();g.breach=true;g.introSteps=[];g.notarget=true;
      window.bay=w.r6SideDoors.find(d=>d.flag==='side714');
      const c=g.layout.get(S.colOf(bay.p.x),S.rowOf(bay.p.z)),x=S.worldX(c.c),z=S.worldZ(c.r);
      window.shot=(along)=>{
        const pos=c.open.e?{x:x+along,z:z-.31}:{x:x+.31,z:z+along};
        const yaw=Math.atan2(pos.x-bay.p.x,pos.z-bay.p.z);
        Object.assign(g.player,pos,{yaw,pitch:.06});g._tick(.02);
        g.camera.position.set(pos.x,1.62,pos.z);g.camera.rotation.set(.06,yaw,0,'YXZ');
        g.localLights.update(.35);w.cullTiles();g.renderer.render(g.scene,g.camera);
        return g.renderer.domElement.toDataURL('image/png').split(',')[1];
      };
    }""")
    for name,along in [('aisle',3.45),('reader',-1.36),('denied',-1.36),('opened',-1.36)]:
        if name in ('denied','opened'):
            if name=='opened':
                page.evaluate("SCP.game.inv.add('keycard3')")
            page.locator('#tInteract').tap()
        image=page.evaluate('d=>shot(d)',along)
        (out/(name+'.png')).write_bytes(base64.b64decode(image))
        color,visible=page.evaluate('[bay.lamp.color.getHex(),bay.mesh.visible]')
        assert color=={'opened':0x61e4a1,'denied':0xff3326}.get(name,0xffb54d), (name,color)
        assert visible==(name!='opened')
        print(name,hex(color),visible,flush=True)
    assert not errors,errors
    b.close()
