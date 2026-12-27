"""Browser interaction fixture: real inputs at both reader faces; not a normal campaign run."""
import os,sys
from playwright.sync_api import sync_playwright
from r6_compare import serve

url=serve(sys.argv[1] if len(sys.argv)>1 else '.')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for touch in (False,True):
        p=b.new_page(viewport={'width':640,'height':432},has_touch=touch,is_mobile=touch)
        p.set_default_timeout(45000)
        p.add_init_script('window.requestAnimationFrame=()=>0;')
        errors=[]
        p.on('pageerror',lambda exc:(errors.append(str(exc)), print(exc,flush=True)))
        p.goto(url+'/?seed=DEAD-CIRCUIT-06')
        p.locator('#qualityInput').select_option('minimal')
        start=p.locator('#startBtn')
        if touch: start.tap()
        else: start.click()
        p.wait_for_function("SCP.game.state==='play'&&!!SCP.game.world",polling=80)
        if not touch: p.wait_for_function('SCP.game.pointerLocked',polling=80)
        p.evaluate('''()=>{
          const g=SCP.game,w=g.world;
          g.area='facility'; g.inv.slots.fill(null);
          window.reader=w.interact.find(v=>v.door?.level===1 && !v.door.checkpoint && !v.door.broken && !v.door.locked &&
            v.readers.every(r=>{
              const x=v.door.horiz?r.x:r.x+r.side*.8,z=v.door.horiz?r.z+r.side*.8:r.z;
              return w.isWalkable(x,z,.362);
            }));
          if(!reader) throw Error('No test reader');
          g.setDoor(reader.door,false,true); reader.door.amount=0;
          window.faceReader=(side,facing=true)=>{
            const r=reader.readers.find(r=>r.side===side);
            const x=reader.door.horiz?r.x:r.x+r.side*.8,z=reader.door.horiz?r.z+r.side*.8:r.z;
            g.player.x=x; g.player.z=z;
            g.player.yaw=Math.atan2(x-r.x,z-r.z)+(facing?0:Math.PI);
          };
        }''')
        # No simulation tick after changing view: this used to discard touch input or target stale yaw.
        def use():
            if touch: p.locator('#tInteract').tap()
            else: p.keyboard.press('e')
        p.evaluate('faceReader(-1)')
        use()
        assert p.evaluate('!reader.door.open&&document.querySelector("#hint").textContent.includes("需要 1 级钥匙卡")'),p.locator('#hint').text_content()
        p.evaluate("SCP.game.inv.add('keycard1')")
        p.evaluate('faceReader(-1,false)');use()
        assert p.evaluate('!reader.door.open')
        p.evaluate('faceReader(-1)');use()
        assert p.evaluate('reader.door.open')
        if not touch:p.mouse.move(320,216)
        p.evaluate('faceReader(1)')
        if touch: use()
        else:
            p.mouse.down()
            p.mouse.up()
        assert p.evaluate('!reader.door.open')
        assert not errors, errors
        print(f'PASS {"touch HUD" if touch else "keyboard/mouse"}: closed without key, no activation looking away, opens one reader and closes the other',flush=True)
        p.close()
