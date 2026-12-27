"""Native browser RAF, mobile CDP touch and desktop keyboard/canvas interaction.

Read current position to navigate. Never set gameplay state or call a game
update function. Chromium mobile emulation is not an Android device test.
"""
import math
import os
import sys

from playwright.sync_api import sync_playwright, TimeoutError as BrowserTimeout
from r6_compare import serve

WIDTH, HEIGHT = 844, 480


def play_entry(browser, url, mobile):
    page = browser.new_page(viewport={'width': WIDTH, 'height': HEIGHT}, has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(url)
    button = lambda selector: page.locator(selector).tap() if mobile else page.locator(selector).click()
    button('#openOptions')
    page.locator('#qualityInput').select_option('minimal')
    button('#menuBack')
    button('#openSession')
    page.locator('#seedInput').fill('NATIVE-CONTROLS')
    page.locator('#diffInput').select_option('safe')
    button('#newRun')
    page.wait_for_function("SCP.game.state==='play' && SCP.game.area==='intake'", timeout=60000, polling=30)
    cd = page.context.new_cdp_session(page)
    if not mobile:
        page.wait_for_function('SCP.game.pointerLocked', timeout=10000, polling=30)

    def read():
        return page.evaluate("()=>{const {x,z,yaw}=SCP.game.player;const a=SCP.game.world.intake;return [x,z,yaw,a.x,a.z,SCP.game.sens]}")

    def touch(kind, *points):
        cd.send('Input.dispatchTouchEvent', {'type': 'touch' + kind,
            'touchPoints': [{'x': round(x), 'y': round(y), 'id': 1} for x,y in points]})

    def aim(tx,tz):
        x,z,yaw,_,_,sens = read()
        diff = math.remainder(yaw-math.atan2(x-tx,z-tz), math.tau)
        if mobile:
            pixels = round(diff/.0036)
            while pixels:
                n = max(-325,min(325,pixels))
                touch('Start',(422,148))
                touch('Move',(422+n,148))
                touch('End')
                pixels -= n
        else:
            # The headless CDP mouse has no relative-pointer movement option.
            # Only look uses DOM mousemove; movement and click below are native.
            page.evaluate("dx=>dispatchEvent(new MouseEvent('mousemove',{movementX:dx,bubbles:true}))",round(diff/sens))

    def walk(tx,tz, radius=.26):
        for _ in range(32):
            x,z,yaw,*_ = read()
            distance = math.hypot(tx-x,tz-z)
            if distance <= radius:
                return
            if mobile:
                theta = math.atan2(tx-x,-(tz-z))+yaw
                touch('Start',(130,300))
                travel=max(14,min(55,distance*36))
                touch('Move',(130+travel*math.sin(theta),300-travel*math.cos(theta)))
            else:
                aim(tx,tz)
                page.keyboard.down('w')
            try:
                page.wait_for_function(
                    "([x,z,r])=>Math.hypot(x-SCP.game.player.x,z-SCP.game.player.z)<=r",
                    arg=[tx,tz,radius],timeout=1200,polling=20)
            except BrowserTimeout:
                # Slow software-rendered frames can cross the small target disk
                # between polls; release and re-aim using the observed position.
                pass
            finally:
                if mobile:
                    touch('End')
                else:
                    page.keyboard.up('w')
        raise AssertionError(('walk failed', tx, tz, read()))

    x,z,yaw,ax,az,_ = read()
    walk(ax-.70,az+.57)
    aim(ax-1.39,az-.48)
    page.wait_for_function("document.querySelector('#hint').textContent.includes('接收押送许可')",polling=25)
    if mobile:
        button('#tInteract')
    else:
        page.mouse.click(WIDTH//2, HEIGHT//2)
    page.wait_for_function('SCP.game.world.intake.open',polling=25)
    walk(ax,az-13.15)
    aim(ax,az-14.5)
    page.wait_for_function("document.querySelector('#hint').textContent.includes('进入 SCP-173')",polling=25)
    if mobile:
        button('#tInteract')
    else:
        page.keyboard.press('e')
    page.wait_for_function("SCP.game.area==='facility'",polling=25)
    walk(0,-2.8)
    statue = page.evaluate("()=>[SCP.game.world.spawn.chamber.x,SCP.game.world.spawn.chamber.z]")
    aim(*statue)
    page.wait_for_function("SCP.game.time>=22",timeout=90000,polling=50)
    if mobile:
        button('#tBlink')
    else:
        page.keyboard.press('Space')
    page.wait_for_function("SCP.game.breach&&!SCP.game.dead",timeout=30000,polling=50)
    if mobile:
        button('#tPause')
        button('#saveBtn')
    else:
        page.keyboard.press('F5')
    page.wait_for_function("SCP.checkpoint.read()?.seed==='NATIVE-CONTROLS'",polling=50)
    before=page.evaluate("()=>SCP.checkpoint.read().player")
    page.reload()
    button('#loadBtn')
    page.wait_for_function("SCP.game.state==='play'&&SCP.game.area==='facility'&&SCP.game.breach&&!SCP.game.dead",timeout=90000,polling=50)
    actual=read()[:2]
    assert math.hypot(actual[0]-before['x'],actual[1]-before['z'])<.35,(before,actual)
    assert not errors, errors
    print('PASS native RAF', 'emulated touch: drag/look/HUD use' if mobile else 'desktop: keyboard movement/E/left-click', 'menu → intake → 173 breach → save → reload', flush=True)
    page.close()


if __name__ == '__main__':
    url = serve(sys.argv[1] if len(sys.argv) > 1 else '.')
    with sync_playwright() as pw:
        for mobile in ([sys.argv[2]=='touch'] if len(sys.argv)>2 else [True,False]):
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),
                args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            play_entry(browser,url,mobile=mobile)
            browser.close()
