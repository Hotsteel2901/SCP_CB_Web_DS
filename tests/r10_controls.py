"""Real input with deterministic stepping and a local inventory fixture.
The screenshots are interface references, not evidence of a campaign run."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from r6_compare import serve

root=serve(sys.argv[1] if len(sys.argv)>1 else '.')
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
if out: out.mkdir(parents=True,exist_ok=True)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for mobile in [False,True]:
        errors=[]
        w,h=(844,390) if mobile else (1280,720)
        p=b.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile)
        p.set_default_timeout(120000)
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.add_init_script('window.requestAnimationFrame=()=>0')
        p.goto(root+'/?seed=R10-INPUT')
        def click(selector):
            button=p.locator(selector)
            button.tap() if mobile else button.click()
        click('#openOptions')
        p.locator('#qualityInput').select_option('minimal')
        if mobile:
            click('#optionsPage .touch-settings summary')
            click('#optionsPage [data-touch=pushRun]')
        click('#menuBack')
        click('#startBtn')
        p.wait_for_function("SCP.game.state==='play'",polling=100)
        p.evaluate("""()=>{
          const g=window.g=SCP.game;g._tick(.02);
          g.world.cullTiles();g.renderer.render(g.scene,g.camera);
        }""")
        if mobile:
            if out:p.screenshot(path=str(out/'mobile.png'))
            cd=p.context.new_cdp_session(p)
            def move(kind,y=None):
                cd.send('Input.dispatchTouchEvent',{'type':'touch'+kind,
                    'touchPoints':[] if y is None else [{'x':108,'y':y,'id':1}]})
            move('Start',298)
            move('Move',230)
            assert p.evaluate("g.touchSprint && g.touchAxis.y < -.95")
            move('End')
            assert p.evaluate("!g.touchSprint && g.touchAxis.y===0")
            click('#tCrouch')
            move('Start',298)
            move('Move',230)
            assert p.evaluate("g.touchCrouch && !g.touchSprint")
            move('End')
            click('#tLight')
            assert p.evaluate("g.flashAssist===tLight.classList.contains('on')")
            print('PASS optional forward sprint, release, sneak and light state',flush=True)
        else:
            p.wait_for_function("g.pointerLocked",polling=100)
            if out:p.screenshot(path=str(out/'desktop.png'))
            start=p.evaluate("g.player.yaw")
            p.keyboard.down('ArrowRight')
            p.evaluate('g._tick(.04)')
            p.keyboard.up('ArrowRight')
            assert p.evaluate('g.player.yaw')<start
            p.mouse.click(500,340,button='right')
            assert p.evaluate('g.blinking')
            light=p.evaluate('g.flashAssist')
            p.mouse.click(500,340,button='middle')
            assert p.evaluate('g.flashAssist')!=light
            p.evaluate("""()=>{
              for(let i=0;i<24;i++)g._tick(1/60);
              g.inv.slots.fill(null);
              for (const id of ['gasmask','snav_ult','nvg','keycard1']) g.inv.add(id);
              g.renderer.render(g.scene,g.camera);
            }""")
            p.keyboard.press('1')
            assert p.evaluate('!quickStrip.hidden && !g.worn.gasmask')
            p.mouse.wheel(0,120)
            p.wait_for_function('quickItem.textContent===SCP.ITEMS.snav_ult.name',polling=50)
            if out:p.screenshot(path=str(out/'quick.png'))
            p.keyboard.press('f')
            assert p.evaluate('quickStrip.hidden && g.worn.snavUlt')
            p.keyboard.press('m')
            assert p.evaluate('!g.worn.snavUlt')
            p.keyboard.press('v')
            assert p.evaluate("g.worn.nvg==='nvg'")
            p.keyboard.press('1')
            p.evaluate("g.inv.slots[0]='eyedrops'")
            p.keyboard.press('f')
            assert p.evaluate("g.inv.has('eyedrops')")
            print('PASS mouse, keyboard look, slot preview/confirm, M/V and stale selection guard',flush=True)
        assert not errors,errors
        p.close()
    b.close()
