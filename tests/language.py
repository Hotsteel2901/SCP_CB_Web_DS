"""Real menu controls and locale persistence, without initializing a WebGL scene."""
import os,sys, pathlib
from playwright.sync_api import sync_playwright
from r6_compare import serve
base=serve(sys.argv[1])
out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else None
if out:out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--disable-gpu'])
    for w,h,touch in [(1200,760,False),(390,844,True),(844,390,True)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(base)
        assert not errors,errors
        assert p.locator('#menu .help:visible').count()==1
        p.locator('#seedInput').fill('LANG-42')
        p.locator('#menuSlot').select_option('2')
        p.locator('#languageInput').select_option('en')
        p.wait_for_function("menuSlotName.placeholder==='Name on save'")
        assert p.locator('#seedInput').input_value()=='LANG-42'
        assert p.locator('#menuSlot').input_value()=='2'
        assert 'Start game' in p.locator('#startBtn').inner_text()
        assert p.locator('#menu .help:visible').get_attribute('lang')=='en'
        assert p.evaluate("SCP.i18n.display('[E] 需要 4 级钥匙卡')==='[E] Requires level 4 keycard'")
        assert p.evaluate("SCP.SETTING_NAMES[3]==='Fine' && SCP.ITEMS.keycard2.name==='Level 2 keycard'")
        assert p.evaluate("document.querySelector('#menu .panel').scrollWidth<=document.querySelector('#menu .panel').clientWidth")
        assert not p.evaluate(r"Object.keys(SCP.ITEMS).filter(k=>/[\u3400-\u9fff]/.test(SCP.ITEMS[k].name))")
        assert p.evaluate(r"""() => {
            for (const a of SCP.ACHIEVEMENTS) SCP.game.achvUnlocked[a.id] = 1;
            SCP.game.renderAchv();
            const lines = [...document.querySelectorAll('#achv .ad')];
            return lines.length === SCP.ACHIEVEMENTS.length && lines.every(el =>
              el.textContent.length > 7 && !/[\u3400-\u9fff]|undefined/.test(el.textContent));
        }""")
        if touch:assert p.locator('#menu .touch-settings summary').inner_text()=='Touch controls'
        p.reload()
        assert p.locator('#languageInput').input_value()=='en'
        if out:p.screenshot(path=str(out/f'english-{w}.png'))
        p.locator('#languageInput').select_option('zh')
        assert p.evaluate("SCP.SETTING_NAMES[3]==='精制' && SCP.ITEMS.keycard2.name==='二级钥匙卡'")
        assert p.locator('#menu .help:visible').get_attribute('lang')=='zh'
        assert not errors,errors
        p.close()
        print('PASS',w,h,'Chinese and English controls, items, language persistence and slot sync')
    browser.close()
