"""Browser fixture for keyboard inventory access. No progression is asserted."""
import os,sys
from playwright.sync_api import sync_playwright
from r6_compare import serve
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':720,'height':480})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script('window.requestAnimationFrame=()=>0')
    p.goto(serve(sys.argv[1]))
    p.evaluate("localStorage.setItem(SCP.checkpoint.key,'broken')")
    p.reload()
    assert p.locator('#loadBtn').is_hidden() and '备份' in p.locator('#launchNote').inner_text()
    p.locator('#qualityInput').select_option('minimal')
    p.locator('#startBtn').click(force=True)
    p.wait_for_function("SCP.game.state==='play'",polling=100,timeout=120000)
    p.evaluate("SCP.game.inv.add('keycard1');SCP.game.inv.add('gasmask')")
    p.keyboard.press('Tab')
    assert p.locator('.slot').first.evaluate('el=>el===document.activeElement')
    p.keyboard.press('ArrowRight')
    p.keyboard.press('Enter')
    assert p.evaluate("SCP.game.worn.gasmask && document.activeElement===invGrid.children[1]")
    p.keyboard.press('Delete')
    assert p.evaluate("!SCP.game.worn.gasmask && !SCP.game.inv.has('gasmask') && SCP.game.world.pickups.at(-1).area==='intake'")
    p.keyboard.press('Escape')
    assert p.locator('#inv').is_hidden()
    assert not errors,errors
    print('PASS damaged save notice and keyboard inventory focus, equip, drop and close')
    b.close()
