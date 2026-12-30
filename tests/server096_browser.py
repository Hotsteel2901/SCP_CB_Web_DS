"""Fixed-position WebGL regression for the server encounter and actual touch controls."""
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
      w.intake.open=true;g.enterChamber();g.breach=true;g.introSteps=[];g.notarget=false;
      g.beginAchievements();g.blinking=false;
      const r=w.server096,p=g.npcs.p096;
      window.r=r;window.n=p;
      window.look=(u,v,a,b,pitch=0)=>{
        const pos=r.at(u,v),t=r.at(a,b),yaw=Math.atan2(pos.x-t.x,pos.z-t.z);
        Object.assign(g.player,pos,{yaw,pitch});
        g.camera.position.set(pos.x,1.62,pos.z);g.camera.rotation.set(pitch,yaw,0,'YXZ');
        g.camera.updateMatrixWorld();
      };
      window.tick=(frames=1)=>{for(let i=0;i<frames;i++)g.npcs.update096(1/60)};
      window.shot=()=>{
        g.localLights.update(.35);w.cullTiles();g.renderer.render(g.scene,g.camera);
        return g.renderer.domElement.toDataURL('image/png').split(',')[1];
      };
      look(-.98,0,2.1,.1);tick(93);
    }""")
    def grab(name):
        (out/(name+'.png')).write_bytes(base64.b64decode(page.evaluate("shot()")))
    assert page.evaluate("n.stage096===1&&!r.open&&n.state==='idle'&&SCP.game.achievementRun.has('a096')")
    grab('guard')
    page.evaluate('tick(285)')
    assert page.evaluate("Math.abs(r.guard.rotation.x)>1.5&&!r.open&&n.state==='idle'")
    page.evaluate("tick(310)")
    assert page.evaluate("n.stage096===2&&r.open&&n.state==='idle'")
    print('PASS guard sequence and calm release')
    page.evaluate("look(2.15,-2.55,2.15,-.97);tick(30)")
    assert page.evaluate("n.stage096===3&&!r.open&&n.state==='idle'")
    grab('back')
    page.evaluate("look(2.04,0,3.1,0,-.24)")
    grab('controls')
    for v,mask in [(-1.05,0),(0,2),(1.05,6)]:
        page.evaluate("v=>look(2.30,v,3.13,v,-.22)",v)
        page.locator('#tInteract').tap()
        status=page.evaluate('[n.panel096,r.open,n.state]')
        assert status==[mask,mask==6,'idle'],status
    print('PASS rear view and three touch switches')
    page.evaluate("look(2.94,-.97,2.15,-.97);tick(10)")
    assert page.evaluate("n.state==='idle'")
    page.evaluate("look(2.15,1.98,2.15,-.97,1.0);tick(10)")
    assert page.evaluate("n.state==='idle'")
    page.evaluate("look(2.15,1.98,2.15,-.97);SCP.game.blinking=true;tick()")
    assert page.evaluate("n.state==='idle'")
    page.evaluate("SCP.game.blinking=false;tick()")
    assert page.evaluate("n.state==='enrage'&&r.open")
    print('PASS side, vertical miss, blink and frontal view')
    assert not errors,errors
    b.close()
