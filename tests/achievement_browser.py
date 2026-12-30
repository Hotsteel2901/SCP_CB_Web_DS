"""DOM-only notification fixtures. No simulated campaign or real hardware."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from r6_compare import serve

base = serve(sys.argv[1] if len(sys.argv)>1 else '.')
out = Path(sys.argv[2]) if len(sys.argv)>2 else None
if out:
    out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'), args=['--disable-gpu'])
    for w,h,touch in [(1280,720,False),(844,390,True),(568,320,True),(390,844,True)]:
        page = browser.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch)
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.clock.install()
        page.goto(base)
        page.evaluate("""touch=>{
          const g=SCP.game;
          document.body.classList.toggle('touch',touch);
          document.querySelector('#menu').classList.add('hidden');
          document.querySelector('#fade').style.opacity=0;
          g.beginAchievements();
          g.awardPickup('scp714');
          g.awardPickup('scp714');
          g.achv('a096');
        }""",touch)
        toast=page.locator('#achvToast')
        assert toast.is_visible()
        assert '精神耗竭' in toast.inner_text()
        assert toast.evaluate("e=>getComputedStyle(e).pointerEvents==='none'")
        assert toast.evaluate("""e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<innerHeight&&e.scrollWidth<=e.clientWidth}""")
        if out:
            page.screenshot(path=str(out/f'toast-{w}.png'))
        page.clock.fast_forward(4050)
        page.clock.fast_forward(250)
        assert '别看我的脸' in toast.inner_text()
        page.evaluate("""()=>{
          const g=SCP.game;
          window.earnedAt=g.achvUnlocked.a096;
          g.beginAchievements([...g.achievementRun]);
          g.achv('a096');
        }""")
        assert not toast.is_visible()
        page.evaluate("SCP.game.beginAchievements();SCP.game.achv('a096')")
        assert '本局达成' in toast.inner_text()
        assert page.evaluate('SCP.game.achvUnlocked.a096===earnedAt&&SCP.game.achvCount()===2')
        page.evaluate("SCP.game.beginAchievements();SCP.game.consoleUsed=true;SCP.game.achv('a914')")
        assert not toast.is_visible()
        assert not errors,errors
        print('PASS',w,h,'queue, deduplication, fresh run, restore and debug suppression')
        page.close()
    browser.close()
