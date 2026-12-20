"""Production Chromium, explicit test placement fixtures; not a new-game playthrough."""
import os,sys
from playwright.sync_api import sync_playwright
from r6_compare import serve
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':640,'height':420});errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)));p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(serve(sys.argv[1])+'/?seed=SIDE-TEST-PRODUCTION');p.locator('#qualityInput').select_option('low');p.locator('#startBtn').click(force=True)
 p.wait_for_function("SCP.game.state==='play'",timeout=120000,polling=90)
 p.evaluate("""()=>{const g=SCP.game;g.world.intake.open=true;g.enterChamber();g.breach=true;g.introSteps=[];g.notarget=true;g.world.r6SideDoors.length||(()=>{throw Error("R6 side rooms absent")})();}""")
 def aim(flag):
  return p.evaluate("""flag=>{const g=SCP.game,d=g.world.r6SideDoors.find(d=>d.flag===flag),x=d.p.x,z=d.p.z,
   c=g.layout.get(SCP.colOf(x),SCP.rowOf(z)),cx=SCP.worldX(c.c),cz=SCP.worldZ(c.r);
   g.player.x=Math.abs(x-cx)>.5?cx+(x-cx)*.18:x;
   g.player.z=Math.abs(z-cz)>1.24&&Math.abs(x-cx)<.75?cz+(z-cz)*.18:z;
   if(c.open.e){g.player.x=x;g.player.z=cz+(z-cz)*.18;}
   else{g.player.x=cx+(x-cx)*.18;g.player.z=z;}
   g.player.yaw=Math.atan2(g.player.x-x,g.player.z-z);g.player.pitch=0;g._tick(.025);
   return document.getElementById('hint').textContent;
  }""",flag)
 assert 'SCP-714' in aim('side714')
 p.keyboard.press('e');assert p.evaluate('!SCP.game.side714')
 p.evaluate("SCP.game.inv.add('keycard3')")
 p.keyboard.press('e');assert p.evaluate('SCP.game.side714===true')
 print('PASS production third-tier side door denies no card and unlocks on E with keycard3',flush=True)
 assert 'Maynard' in aim('sideMaynard')
 p.keyboard.press('e');p.locator('#term').wait_for();assert p.locator('#termTitle').inner_text().startswith('Maynard')
 p.keyboard.press('0');p.keyboard.press('0');p.keyboard.press('0');p.keyboard.press('0');p.keyboard.press('Enter')
 assert '不匹配' in p.locator('#termLog').inner_text()
 code=p.evaluate('SCP.r6MaynardCode(SCP.game.seed)')
 for d in code:p.locator('#termChoices').get_by_role('button',name=d,exact=True).click()
 p.locator('#termChoices').get_by_role('button',name='确认').click()
 assert p.evaluate('SCP.game.sideMaynard===true')
 print('PASS actual keyboard rejects wrong keypad, UI buttons accept per-seed code',flush=True)
 p.keyboard.press('F5');assert p.evaluate("SCP.checkpoint.read()?.fields.sideMaynard&&SCP.checkpoint.read()?.fields.side714")
 p.reload();p.locator('#loadBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'&&SCP.game.sideMaynard",timeout=120000,polling=100)
 assert p.evaluate("!SCP.r6SidePickupBlocked(SCP.game,SCP.game.world.pickups.find(p=>p.id==='scp714'&&SCP.colOf(p.x)===SCP.colOf(SCP.game.world.r6SideDoors.find(d=>d.flag==='side714').p.x)))")
 print('PASS real F5/reload persists independent doors and loot protection',flush=True)
 assert not errors,errors
 b.close()
