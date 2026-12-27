"""Capture the actual menu and initial game at the same seed and touch viewport."""
import pathlib,sys
from r6_compare import serve
from playwright.sync_api import sync_playwright
out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
url=serve(sys.argv[1])+'/?seed=R6-LIVE'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-gpu'] if '--menus' in sys.argv else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,h in [(1366,768),(390,844),(844,390)]:
        p=b.new_page(viewport=dict(width=w,height=h),has_touch=w<1000,is_mobile=w<1000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        p.wait_for_function("getComputedStyle(fade).opacity==='0'",polling=100)
        p.wait_for_timeout(300)
        p.screenshot(path=str(out/f'menu-{w}.png'))
        if p.locator('#openOptions').count():
            for link in ['openOptions','openSession','openGuide']:
                p.locator('#'+link).click()
                p.wait_for_timeout(300)
                assert p.locator('#menuBack').is_visible()
                assert p.evaluate('''() => {
                    const section=document.querySelector('#menuDeck section[aria-hidden=false]');
                    return Math.abs(section.getBoundingClientRect().left)<1 && section.scrollWidth<=section.clientWidth;
                }'''), (w,link)
                p.screenshot(path=str(out/f'{link}-{w}.png'))
                p.locator('#menuBack').click()
                assert p.locator('#startBtn').evaluate('b=>b.getBoundingClientRect().left>=0 && b.getBoundingClientRect().right<=innerWidth')
        if w==844 and '--menus' not in sys.argv:
            p.locator('#qualityInput').select_option('low')
            p.locator('#startBtn').tap()
            p.wait_for_function("SCP.game.state==='play' && SCP.game.time>1 && !SCP.game.blinking",timeout=120000,polling=100)
            p.screenshot(path=str(out/'intake.png'))
        assert not errors,errors
        p.close()
        print('PASS',w,flush=True)
    b.close()
