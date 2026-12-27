"""Run with python tests/touch_controls.py [root] [screenshots]. Chromium emulation only."""
import os, pathlib, sys
from playwright.sync_api import sync_playwright
from r6_compare import serve

url = serve(sys.argv[1] if len(sys.argv) > 1 else '.')
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME', '/usr/bin/chromium'),
        args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)
    page.set_default_timeout(120000)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(url + '/?seed=TOUCH')
    page.locator('#openOptions').tap()
    page.locator('#menu .touch-settings summary').tap()
    page.locator('#menu [data-touch=left]').tap()
    page.reload()
    page.locator('#openOptions').tap()
    assert page.locator('#menu [data-touch=left]').is_checked()
    page.locator('#qualityInput').select_option('minimal')
    page.locator('#menuBack').tap()
    page.locator('#startBtn').tap()
    page.wait_for_function("SCP.game.state==='play' && !SCP.game.blinking", polling=100)
    cd = page.context.new_cdp_session(page)

    def touch(kind, *points):
        cd.send('Input.dispatchTouchEvent', {'type': 'touch' + kind,
            'touchPoints': [{'x': x, 'y': y, 'id': i+1} for i, (x,y) in enumerate(points)]})

    def center(selector):
        box = page.locator(selector).bounding_box()
        return box['x'] + box['width']/2, box['y'] + box['height']/2

    assert center('#tBlink')[0] < 422
    yaw, count = page.evaluate('[SCP.game.player.yaw,SCP.game.blinkCount]')
    touch('Start', (700,260), (280,170))
    touch('Move', (700,190), (320,170))
    touch('Start', (700,190), (320,170), center('#tBlink'))
    assert page.evaluate('([y,n])=>SCP.game.touchAxis.y<-.9 && SCP.game.player.yaw<y && SCP.game.blinkCount>n', [yaw,count])
    touch('Cancel')
    assert page.evaluate('SCP.game.touchAxis.y===0 && !document.querySelector(".tbtn.down")')
    page.locator('#tSprint').tap()
    assert page.evaluate('SCP.game.touchSprint')
    page.locator('#tCrouch').tap()
    assert page.evaluate('SCP.game.touchCrouch && !SCP.game.touchSprint')
    page.locator('#tPause').tap()
    assert page.evaluate('SCP.game.uiOpen && !SCP.game.touchCrouch')
    page.locator('#pause .touch-settings summary').tap()
    page.locator('#pause .touch-settings button').tap()
    for key in ['size', 'lift', 'inset']:
        page.locator('#pause [data-touch='+key+']').press('End')
    page.locator('#resumeBtn').tap()
    for w,h in [(320,568), (390,844), (568,320), (844,390), (1024,768)]:
        page.set_viewport_size({'width': w, 'height': h})
        assert page.evaluate('''()=>{
            const boxes = Array.from(document.querySelectorAll('.tbtn,.meter'), b=>b.getBoundingClientRect());
            return boxes.every((a,i)=>a.left>=0 && a.right<=innerWidth && a.top>=0 && a.bottom<=innerHeight &&
                boxes.slice(i+1).every(b=>a.right<=b.left || b.right<=a.left || a.top>=b.bottom || b.top>=a.bottom));
        }'''), (w,h)
        if len(sys.argv) > 2:
            page.screenshot(path=str(pathlib.Path(sys.argv[2])/f'touch-{w}.png'))
    assert not errors, errors
    browser.close()
    print('PASS touch persistence, three simultaneous pointers, cancel, toggles, pause and five viewports')
