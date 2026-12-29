"""Renders the actual R10 runtime actor geometries at three angles."""
import json, os, pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(os.environ.get('SCP_QA','gallery-output'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':1094,'height':1100}); errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 stats=[]
 for i in range(6):
  p.goto(os.environ['SCP_URL']+'/tests/character-gallery.html?set='+str(i))
  p.wait_for_function("window.gallery || window.qaError",polling=150,timeout=90000)
  err=p.evaluate('window.qaError'); assert not err,err
  result=p.evaluate('window.gallery');stats.extend(result['rows'])
  p.locator('#sheet').screenshot(path=str(out/('R10-Character-Turnarounds-%02d.png'%(i+1))),timeout=90000)
  print(result['section'],[(r['id'],r['colors']) for r in result['rows']],flush=True)
 assert len(stats)==23 and not errors and all(r['colors']>=3 and not r['unpainted'] and len(r['views'])==3 for r in stats),(stats,errors)
 (out/'turnaround.json').write_text(json.dumps(stats,indent=2),encoding='utf8')
 b.close()
