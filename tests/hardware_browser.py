"""Fixed camera review of machinery. Uses a real dial, lever and elevator cycle."""
import os,sys,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from r6_compare import serve

out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':920,'height':540})
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script("requestAnimationFrame=()=>0;localStorage.setItem('scpcb.r4.settings.quality','medium')")
    p.goto(serve(sys.argv[1])+'/?seed=B1-939-R8')
    p.locator('#startBtn').click()
    p.wait_for_function("SCP.game.state==='play'",polling=100,timeout=120000)
    p.evaluate("""()=>{
      const g=SCP.game,w=g.world;
      w.intake.open=true;g.enterChamber();g.introSteps=[];g.breach=true;g.introLock173=false;
      g.god=g.notarget=true;
      window.advance=t=>{for(let i=0;i<t;i++)g._tick(1/60)};
      window.place=(name,x,z,tx,tz,pitch)=>{
        const r=w.rooms[name],a=r.toWorld(x,z),b=r.toWorld(tx,tz);
        Object.assign(g.player,a,{yaw:Math.atan2(a.x-b.x,a.z-b.z),pitch});
        advance(4);
      };
      window.image=()=>{
        w.cullTiles();g.renderer.render(g.scene,g.camera);
        return g.renderer.domElement.toDataURL('image/png').split(',')[1];
      };
      place('room914',0,2.69,0,-1.65,-.03);
    }""")
    def capture(name):
        (out/(name+'.png')).write_bytes(base64.b64decode(p.evaluate('image()')))
    capture('914')
    p.evaluate("place('room914',-.4,-.3,-.4,-1.45,-.1)")
    for i in range(5):
        p.evaluate("SCP.game.use914('knob');advance(28)")
        assert p.evaluate("()=>{const g=SCP.game;return Math.abs(g.world.dial914.rotation.z-(2-g.s914.setting)*Math.PI/5)<1e-5}")
        if i==0:
            capture('selector')
    p.evaluate("SCP.game.s914.item='keycard2';SCP.game.use914('knob');SCP.game.use914('lever');advance(34);place('room914',0,2.69,0,-1.65,-.03)")
    assert p.evaluate('''()=>{
      const g=SCP.game;
      window.shutters=g.world.dial914.parent.children.filter(o=>Math.abs(o.position.x)===2.6);
      return shutters.length===2&&shutters.every(o=>o.visible&&Math.abs(o.position.y-1.59)<.01);
    }''')
    capture('processing')
    p.evaluate("advance(192)")
    assert p.evaluate("shutters.every(o=>!o.visible)")
    assert p.evaluate("""()=>{const w=SCP.game.world,p=w.spawn.m914.output;return w.pickups.some(k=>k.id==='keycard3'&&k.x===p.x&&k.z===p.z)}""")
    p.evaluate("place('room914',0,.5,0,4,-.03)")
    capture('door')
    p.evaluate("place('storage939',0,2.65,0,-3,-.01)")
    capture('lifts')
    p.evaluate("""()=>{
      place('storage939',-2.08,-2.03,-1.51,-3.30,0);
      const g=SCP.game;
      g.world.interact.find(o=>o.hint().includes('电梯 A → 负一层')).action();
      advance(33);
    }""")
    assert p.evaluate("SCP.game.transition==='cold-storage-lift'")
    capture('ride')
    p.evaluate("advance(40)")
    assert p.evaluate("SCP.game.area==='storage939'")
    capture('arrival')
    assert not errors,errors
    print('Five detents, both shutters, keycard output and B1 arrival passed.')
    b.close()
