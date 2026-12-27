"""Unmodified production RAF for real keyboard, console and touch. Separate motion-controlled encounter fixtures."""
import os,pathlib,sys,json
from r6_compare import serve
from playwright.sync_api import sync_playwright
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True);u=serve(sys.argv[1]);results={};errors=[]
def start(page, seed, touch=False):
 page.goto(u+'/?seed='+seed)
 action='tap' if touch else 'click'
 getattr(page.locator('#openOptions'),action)(force=True)
 page.locator('#qualityInput').select_option('minimal')
 getattr(page.locator('#menuBack'),action)(force=True)
 getattr(page.locator('#startBtn'),action)(force=True)
 page.wait_for_function("SCP.game.state==='play'||document.querySelector('#launchNote').textContent.includes('无法进入设施')",timeout=120000,polling=100)
 assert page.evaluate("SCP.game.state==='play'"),page.locator('#launchNote').text_content()
def check(name,val):
 print(name, val,flush=True);results[name]=val;assert val,name
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':700,'height':430});p.on('pageerror',lambda e:errors.append(str(e)));start(p,'R6-CTRL')
 if not p.evaluate('SCP.game.pointerLocked'):
  p.locator('#c').click(force=True,position={'x':180,'y':140})
 p.wait_for_function('SCP.game.pointerLocked',timeout=20000,polling=100);p.wait_for_timeout(200);p.keyboard.down('w');p.wait_for_function('SCP.game.player.z<2.7',timeout=45000,polling=100);p.keyboard.up('w')
 check('production RAF + pointer lock + held W',p.evaluate('SCP.game.pointerLocked && SCP.game.player.z<2.7'));p.keyboard.press('F3');p.locator('#conInput').wait_for();p.wait_for_timeout(200)
 check('focus & pause',p.evaluate("document.activeElement.id==='conInput'&&SCP.game.consoleOpen"));t=p.evaluate('SCP.game.time');p.wait_for_timeout(650);check('console freezes simulation',p.evaluate('SCP.game.time')==t)
 f=p.locator('#conInput');f.fill('173s');p.keyboard.press('Tab');check('command Tab completion',f.input_value().strip() in ['173state','173speed']);f.fill('spawnitem keycard_om');p.keyboard.press('Tab');check('argument Tab completion',f.input_value().strip()=='spawnitem keycard_omni')
 for cmd in ['help 173state','seed','godmode on','badthing']:f.fill(cmd);p.keyboard.press('Enter')
 f.fill('draft');p.keyboard.press('ArrowUp');check('up recalls last command',f.input_value()=='badthing');p.keyboard.press('ArrowDown');check('down restores unfinished draft',f.input_value()=='draft')
 check('unknown command and mutation guard',p.evaluate("!SCP.game.god&&!SCP.game.consoleUsed&&conLog.textContent.includes('未知命令')&&conLog.textContent.includes('请先输入 debug on')"))
 p.screenshot(path=str(out/'console-keyboard.png'));p.keyboard.press('Escape');check('Esc closes console',p.evaluate('!SCP.game.consoleOpen'))
 p.keyboard.press('F3');f.wait_for();p.wait_for_timeout(60)
 for cmd in ['debug on','godmode nonsense','godmode on']:f.fill(cmd);p.keyboard.press('Enter')
 check('deliberate debug sandbox; no normal saves',p.evaluate("SCP.game.god&&SCP.game.consoleUsed&&conLog.textContent.includes('用法：godmode')&&!SCP.game.saveCheckpoint(false)"))
 p.close()
 m=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);m.on('pageerror',lambda e:errors.append(str(e)));start(m,'R6-TOUCH',touch=True)
 cd=m.context.new_cdp_session(m);x,z=m.evaluate('[SCP.game.player.x,SCP.game.player.z]')
 cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':77,'y':550,'id':1}]});cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':77,'y':478,'id':1}]})
 m.wait_for_function('z=>SCP.game.player.z<z-.1',arg=z,timeout=15000,polling=100);cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});m.locator('#tBlink').tap()
 check('mobile joystick/release and blink',m.evaluate("SCP.game.touchAxis.y===0&&SCP.game.blinkCount>0"))
 m.locator('#tPause').tap(force=True);m.locator('#pauseConsole').tap(force=True);mf=m.locator('#conInput');mf.fill('see');m.locator('#conComplete').tap(force=True);m.locator('#conSend').tap(force=True);check('touch command/complete/submit',m.evaluate("conLog.textContent.includes('Seed: R6-TOUCH')&&!SCP.game.consoleUsed"));m.screenshot(path=str(out/'console-touch.png'))
 m.locator('#conClose').tap(force=True);check('return to pause, no horizontal overflow',m.locator('#pause').is_visible() and m.evaluate('document.documentElement.scrollWidth<=innerWidth'))
 cd.send('Emulation.setDeviceMetricsOverride',{'width':844,'height':390,'deviceScaleFactor':1,'mobile':True,'screenWidth':844,'screenHeight':390,'screenOrientation':{'type':'landscapePrimary','angle':90}});m.locator('#pauseConsole').tap(force=True);m.locator('#conInput').fill('seed');m.locator('#conSend').tap(force=True);check('landscape touch console visible and submit works',m.evaluate("conLog.textContent.includes('Seed: R6-TOUCH')&&conSend.getBoundingClientRect().bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth"));m.screenshot(path=str(out/'console-touch-landscape.png'));m.close()
 p=b.new_page(viewport={'width':640,'height':420});p.on('pageerror',lambda e:errors.append(str(e)));p.add_init_script('window.requestAnimationFrame=()=>0;');start(p,'R6-ENCOUNTER')
 checks=p.evaluate("""()=>{
  const g=SCP.game,N=g.npcs,p=N.p096,R={};g.world.intake.open=true;g.enterChamber();g.breach=true;g.introSteps=[];g.god=true;g.notarget=false;
  const setView=(x,z,yaw,pitch=0)=>{Object.assign(g.player,{x,z,yaw,pitch});g.camera.position.set(x,1.62,z);g.camera.rotation.set(pitch,yaw,0,'YXZ');g.camera.updateMatrixWorld();g.lookDir.x=-Math.sin(yaw);g.lookDir.z=-Math.cos(yaw);};
  const pose=(x,z,yaw)=>{p.x=x;p.z=z;p.yaw=yaw;p.mesh.position.set(x,0,z);p.mesh.rotation.y=yaw;p.state='idle';p.t=0;SCP.characters.pose096(p.mesh,true);};
  pose(0,-1,0);setView(0,-2.8,Math.PI);N.update096(.025);R['096 back is safe']=p.state==='idle';
  pose(0,-1,0);setView(0,2.8,0,1.42);N.update096(.025);R['096 face outside vertical view safe']=p.state==='idle';
  setView(0,2.8,0);g.blinking=true;N.update096(.025);R['096 blink safe']=p.state==='idle';g.blinking=false;
  const door=g.layout.get(4,0).doors.n;door.open=false;door.amount=0;g.world.updateDoor(door);pose(0,door.z-2,0);setView(0,door.z+2,0);N.update096(.025);R['096 closed door safe']=p.state==='idle';
  door.open=true;door.amount=1;g.world.updateDoor(door);N.update096(.025);R['096 single visible front frame triggers']=p.state==='enrage';for(let i=0;i<480;i++)N.update096(.025);R['096 still distressed after 12 seconds']=p.state==='enrage';for(let i=0;i<700;i++)N.update096(.025);R['096 distress resolves to pursuit']=p.state==='chase';
  const f=N.p106,C=SCP;f.disabled=false;
  let pad;for(const c of g.layout.cells.values()){
    if(c.special||!g.world.isWalkable(C.worldX(c.c),C.worldZ(c.r),1.1))continue;
    pad=[C.worldX(c.c),C.worldZ(c.r)];setView(...pad,0);N.reset106(.1);N.update106(.11);
    if(f.state==='puddle')break;
  }
  const spawn=[f.x,f.z];for(let i=0;i<130;i++)N.update106(.025);
  R['106 puddle does not rise without contact']=f.state==='puddle'&&Math.hypot(spawn[0]-pad[0],spawn[1]-pad[1])>2.5;
  setView(...spawn,0);N.update106(.025);R['106 puddle rises on contact']=f.state==='rising';
  g.contained106=true;N.update106(.025);R['contained 106 remains off']=f.state==='off'&&!f.mesh.visible;
  const st=N.extra.stalker;g.spawnStalker();const h=g.hp;for(let i=0;i<4000;i++)N.extra.stalker.update(.025);R['513-1 persists without damaging the player']=!!N.extra.stalker&&g.hp===h;
  const r=g.world.rooms.room049,exit=r.toWorld(0,3.15),doc=N.extra.list.find(e=>e.state==='latent');setView(exit.x,exit.z,0);doc.update(.025);R['049 absent before clinic generator and feed']=doc.state==='latent'&&!doc.mesh.visible;g.generator049=true;doc.update(.025);R['generator alone does not release 049']=doc.state==='latent';g.feed049=true;doc.update(.025);R['live clinic exit triggers 049 after both circuits']=doc.state!=='latent'&&doc.mesh.visible;
  const pack=N.extra.p966,e=pack[0];e.x=0;e.z=0;setView(0,2.8,0);g.worn.nvg=true;const before=e.z;e.update(.1);R['966 NVG reveals without freezing']=e.mesh.visible&&Math.abs(before-e.z)>.01;g.worn.nvg=false;g.stamina=0;for(let i=0;i<250;i++)e.update(.025);R['966 fatigued hunter pack / hidden without NVG']=pack.every(v=>v.hunt)&&!e.mesh.visible;
  const bear=N.extra.bearA;Object.assign(bear,{x:0,z:0,placed:true,state:'idle',t:3});setView(0,1.2,0);bear.update(.025);R['1048-A close encounter winds up, not instant death']=bear.state==='windup'&&!g.dead;setView(0,8,0);for(let i=0;i<450;i++)bear.update(.025);R['1048-A escape room before scream ends']=bear.state==='gone'&&!g.dead;g.god=false;g.hp=100;Object.assign(bear,{state:'shriek',t:3.51});setView(0,1.3,0);bear.update(.07);R['1048-A staying enters delayed growth']=bear.state==='growth'&&!g.dead;
  return R;
 }""")
 for k,v in checks.items():check(k,v)
 b.close();check('no uncaught page errors',not errors)
(out/'controls.json').write_text(json.dumps(results,indent=2))
