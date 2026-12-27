"""Check slot UI with real browser storage, no WebGL or simulated game walkthrough."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text().split('<script src=')[0] + '</body></html>'
errors = []


def load(page):
    page.goto('http://checkpoint.test/')
    for name in ['util', 'layout', 'items', 'content', 'progression', 'checkpoint']:
        page.add_script_tag(path=root / 'js' / f'{name}.js')
    page.evaluate("""() => {
      window.cp=SCP.checkpoint;
      window.g={seed:'<img src=x onerror=alert(1)>',difficulty:'safe',state:'play',area:'facility',
        breach:true,hp:77,time:721,layout:{version:6,cells:new Map(),doors:[]},
        inv:SCP.Inventory(),rng:SCP.makeRng('123'),world:{pickups:[]},npcs:{p106:{}},
        player:{x:0,z:1,pitch:0,yaw:0},s914:{setting:2,item:null,busy:0},
        elec:{up:[false,false,false,false]},infect:{},events:[],worn:{}};
      cp.bindSlots();
    }""")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
    context = browser.new_context(viewport={'width':360,'height':740})
    context.route('**/*', lambda r:r.fulfill(content_type='text/html',body=html) if r.request.resource_type=='document' else r.abort())
    page = context.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    load(page)
    assert page.locator('#loadBtn').is_hidden()
    assert page.evaluate("cp.key==='scpcb.rebuild.checkpoint.v1' && cp.write(g,false)")
    original = page.evaluate("localStorage.getItem(cp.key)")
    assert '12:01' in page.locator('#menuSlotInfo').inner_text()
    assert page.locator('#menuSlotInfo img').count()==0
    assert page.locator('#loadBtn').is_visible()
    assert not page.evaluate('cp.chooseSlot(-1)||cp.chooseSlot(4)||cp.chooseSlot("3")')
    page.locator('#menuSlot').select_option('1')
    assert page.locator('#loadBtn').is_hidden()
    page.locator('#menuSlotName').fill('备用档')
    assert page.locator('#pauseSlotName').input_value()=='备用档'
    assert page.evaluate("g.difficulty='keter'; !cp.write(g,false) && cp.write(g,true)")
    assert page.evaluate("cp.read().slotName==='备用档' && cp.read().savedAt>0")
    assert '消耗' in page.locator('#menuSlotInfo').inner_text()
    load(page)
    assert page.locator('#menuSlot').input_value()=='1'
    assert page.locator('#menuSlotName').input_value()=='备用档'
    page.evaluate("document.documentElement.lang='en'")
    assert page.get_by_role('combobox',name='Save slot').count()==1
    assert 'Consumed on load' in page.locator('#menuSlotInfo').inner_text()
    assert page.locator('#menuSlotInfo').evaluate('e=>e.scrollWidth<=e.clientWidth')
    assert page.evaluate("window.loaded=cp.read(); loaded.diff==='keter'")
    other=context.new_page()
    load(other)
    assert other.evaluate("cp.key==='scpcb.rebuild.checkpoint.v1'")
    assert other.evaluate("g.seed='replacement'; cp.chooseSlot(1) && cp.write(g,false)")
    page.wait_for_function("document.querySelector('#menuSlotInfo').textContent.includes('replacement')")
    assert page.evaluate("!cp.clear(loaded) && cp.read().seed==='replacement'")
    assert page.evaluate("g.difficulty='keter'; cp.write(g,true) && cp.clear(cp.read()) && cp.status()==='empty'")
    assert page.locator('#loadBtn').is_hidden()
    page.evaluate("document.querySelector('#menu').classList.add('hidden'); document.querySelector('#pause').classList.remove('hidden')")
    page.locator('#pauseSlot').select_option('0')
    assert page.locator('#menuSlot').input_value()=='0'
    assert page.evaluate('localStorage.getItem(cp.key)')==original
    assert not errors,errors
    browser.close()
    print('PASS slot selection, literal preview, language, session reload, Keter consumption and stale-tab protection')
