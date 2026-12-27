"""Normal inventory/gates and survival; production simulation stepped deterministically with input events.
Uses read-only map/position knowledge for navigation; not a blind human or a physical-device run."""
import os,pathlib,sys,base64
from playwright.sync_api import sync_playwright
from r6_compare import serve
base=pathlib.Path(__file__).resolve().parent
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
seed=sys.argv[3] if len(sys.argv)>3 else 'DEAD-CIRCUIT-06'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':640,'height':400});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:print(m.type,m.text,flush=True) if m.type=='error' else print(m.text,flush=True) if m.text.startswith('PILOT ') else None)
 p.add_init_script('window.requestAnimationFrame=()=>0;')
 p.goto(serve(sys.argv[1]))
 if p.locator('#openOptions').count():
  p.locator('#openOptions').click()
 p.locator('#qualityInput').select_option('minimal' if '--no-shots' in sys.argv else 'low')
 if p.locator('#openOptions').count():
  p.locator('#menuBack').click()
  p.locator('#openSession').click()
 p.locator('#seedInput').fill(seed)
 p.locator('#diffInput').select_option('safe')
 p.locator('#newRun' if p.locator('#openSession').count() else '#startBtn').click()
 p.wait_for_function("SCP.game.state==='play'",timeout=120000,polling=80)
 def inject():p.evaluate((base/'r6_pilot.js').read_text())
 def run(js):p.evaluate(js)
 def relock():
  p.wait_for_timeout(140)
  if not p.evaluate('SCP.game.pointerLocked'):
   if p.locator('#pause').is_visible():p.locator('#resumeBtn').click(force=True)
   else:p.locator('#c').click(position={'x':200,'y':180},force=True)
  p.wait_for_function('SCP.game.pointerLocked',timeout=6000,polling=35)
 def shot(name):
  if '--no-shots' in sys.argv:return
  # Read the actual WebGL framebuffer in the render task; no compositor/font rendezvous for ordinary rooms.
  def framebuffer():
   raw=p.evaluate("()=>{const g=SCP.game;g.world.cullTiles();g.renderer.render(g.scene,g.camera);return g.renderer.domElement.toDataURL('image/png').split(',')[1]}")
   (out/name).write_bytes(base64.b64decode(raw))
  if 'ending' in name or '079' in name:
   try:p.screenshot(path=str(out/name),timeout=9000)
   except Exception as ex:
    framebuffer();(out/(name+'.txt')).write_text(p.locator('#ending' if 'ending' in name else '#term').inner_text());print('UI compositor unavailable; retained real framebuffer+DOM: '+name,flush=True)
  else:framebuffer()
 def use_mask():
  p.keyboard.press('Tab')
  p.locator('#invGrid > *').filter(has_text='SCP-1499').click()
  p.locator('#invClose').click()
  relock()
 def contain():
  for op in ['降下磁悬浮','开启声音传输','启动诱导','升起磁悬浮']:
   run("pilot.interact('chamber106','RP-106-N 收容控制台')");p.locator('#termChoices button').filter(has_text=op).click(force=True);relock();run("pilot.log('RP-106-N: "+op+"')")
   if op=='启动诱导':run('pilot.wait(36.1)')
  run("pilot.wait(10.2)");assert p.evaluate('SCP.game.contained106')
 try:
  inject();run('pilot.intake()');shot('run-01-breach.png')
  run("pilot.pickup('storage','keycard1');pilot.pickup('testroom','keycard2');pilot.room('room914');pilot.interact('room914','放入物品')")
  p.locator('#pickList button').filter(has_text='二级钥匙卡').click(force=True)
  relock();run("pilot.interact('room914','旋钮');pilot.interact('room914','拉动');pilot.wait(3.7);pilot.pickup('room914','keycard3');pilot.interact('surveillance','解除轻收容区')")
  p.keyboard.press('F5');assert p.evaluate("SCP.checkpoint.read()?.fields.lockdownLifted===true")
  shot('run-02-surveillance.png');prev=p.evaluate('pilot.now()');p.reload();p.locator('#loadBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'&&SCP.game.lockdownLifted",timeout=120000,polling=100);inject();assert p.evaluate('pilot.now().items')==prev['items'];run("pilot.log('F5/reload/resume');")
  if '--countermeasure' in sys.argv:run("pilot.pickup('roomscps2','mask1499')")
  run("pilot.interact('room049','启动病区发电机');pilot.pickup('room049','keycard4');pilot.interact('room049','接通病区升降机电源');pilot.pickup('chamber106','keycard5');")
  if '--contain-early' in sys.argv:contain()
  run("pilot.pickup('room008','hazmat')")
  p.keyboard.press('Tab')
  btn=p.locator('#invGrid > *').filter(has_text='防化');btn.first.click(force=True) if btn.count() else None
  if p.locator('#inv').is_visible():p.locator('#invClose').click(force=True)
  relock();run("pilot.interact('room008','关闭 SCP-008');pilot.room('eleccenter');for(let i=0;i<4;i++)pilot.interact('eleccenter','推上闸门');pilot.interact('eleccenter','远程门控');")
  shot('run-03-electrical.png');run("pilot.interact('room079','与 SCP-079')");shot('run-04-079.png');p.locator('#termChoices button').filter(has_text='接受交易').click(force=True);p.locator('#termChoices button').filter(has_text='关闭').first.click(force=True)
  relock();run("pilot.interact('eleccenter','远程门控')");p.keyboard.press('F5');assert p.evaluate("SCP.checkpoint.read()?.fields.gateUnlocked&&SCP.checkpoint.read()?.fields.remoteDoors")
  (out/'earned-F5.json').write_text(p.evaluate("localStorage.getItem(SCP.checkpoint.key)"))
  run("pilot.interact('gateaentrance','电梯')");p.wait_for_function("SCP.game.area==='gatea'",timeout=15000,polling=50)
  early='--contain-early' in sys.argv
  if early:run("()=>{const w=SCP.game.world.extraAreas.gatea;pilot.simple(w.ox+3.8,w.oz+5,.5);pilot.simple(w.ox+3.8,w.oz-4,.5);pilot.simple(w.ox-3,w.oz-4,1);pilot.wait(20);pilot.log('surface')}")
  else:run("()=>{const w=SCP.game.world.extraAreas.gatea;pilot.simple(w.ox+4,w.oz+6,.4);pilot.simple(w.ox+4,w.oz-4,.35);pilot.simple(w.ox+9,w.oz-4,.35);pilot.simple(w.pad.x,w.pad.z,1.0);pilot.wait(.1);pilot.log('surface')}")
  p.wait_for_function("id=>SCP.game.lastEnding===id",arg='A2' if early else 'A1',timeout=18000,polling=100);shot('run-ending-A2.png' if early else 'run-ending.png');assert not errors
  print('FULL INPUT RUN',p.evaluate('pilot.now()'),flush=True)
  if '--branches' in sys.argv:
   failed=[]
   for branch in ['B2','B3','A2']:
    try:
     p.reload();p.locator('#loadBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'&&SCP.game.gateUnlocked&&SCP.game.remoteDoors",timeout=120000,polling=100);inject();relock()
     run("pilot.log('legal checkpoint branch: "+branch+"')")
     if branch in ('A2','B3') and '--countermeasure' in sys.argv:
      # Watch for the emergence cue before leaving the electrical center.
      run("()=>{for(let i=0;i<1500&&SCP.game.npcs.p106.state==='off';i++)pilot.wait(.04);pilot.log('observed emergence')}")
      assert p.evaluate("SCP.game.npcs.p106.state==='puddle'")
      use_mask()
      assert p.evaluate("SCP.game.area==='odim'")
      run("pilot.wait(.4);pilot.log('mask equipped')")
      use_mask()
      assert p.evaluate("SCP.game.area==='facility'")
     if branch=='A2':
      contain()
      run("pilot.interact('gateaentrance','电梯')");p.wait_for_function("SCP.game.area==='gatea'",timeout=30000,polling=100);run("()=>{const w=SCP.game.world.extraAreas.gatea;pilot.simple(w.ox+3.8,w.oz+5,.5);pilot.simple(w.ox+3.8,w.oz-4,.5);pilot.simple(w.ox-3,w.oz-4,1);pilot.wait(20)}")
     else:
      if branch=='B3':run("pilot.interact('nuke','取消远程引爆')")
      run("pilot.interact('gateB','启动电梯')");p.wait_for_function("SCP.game.area==='outside'",timeout=30000,polling=100);run("pilot.wait(75.3)")
     p.wait_for_function("id=>SCP.game.lastEnding===id",arg=branch,timeout=30000,polling=100)
     shot('run-ending-'+branch+'.png');assert not errors;print('CHECKPOINT INPUT BRANCH',branch,p.evaluate('pilot.now()'),flush=True)
    except Exception as err:
     failed.append(branch)
     print('BRANCH STOP',branch,str(err),p.evaluate('pilot.now()'),flush=True);shot('run-attempt-'+branch+'.png')
   assert not failed,failed
 except Exception as e:
  print('RUN STOP',str(e),p.evaluate("({state:window.pilot?.now(),launch:document.querySelector('#launchNote')?.textContent,hint:document.querySelector('#hint').textContent,keys:SCP.game.keys,lock:SCP.game.pointerLocked,ui:SCP.game.uiOpen})"),flush=True);
  try:shot('run-last.png')
  except Exception:pass
  raise
 finally:b.close()
