"""Chromium regression: real menu, keys and touch; fixture setup for saves and endings.

Use CHROME=/path/to/chromium and SCP_URL base URL. This is not a fresh
campaign walkthrough or a physical-phone run.
"""
import json, os, pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(os.getenv('SCP_QA','qa-output'));root.mkdir(parents=True,exist_ok=True)
url=os.getenv('SCP_URL','http://127.0.0.1:8697')
errors=[]
args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def check(name,v):
    assert v,name
    print('PASS',name,flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=args)
    p=b.new_page(viewport={'width':880,'height':540})
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("window.__qaRAF=window.requestAnimationFrame; window.requestAnimationFrame=()=>0;")
    def shot(page,name,draw=True):
        if draw:
            page.evaluate("()=>{const g=SCP.game;g._tick(.016);g.renderer.render(g.scene,g.camera)}")
        page.screenshot(path=str(root/name),timeout=60000)
    p.on('console',lambda m: print('BROWSER',m.type,m.text,flush=True) if m.type=='error' else None)
    p.goto(url+'/?seed=R4-CHECK')
    p.locator('#openOptions').click()
    p.locator('#qualityInput').select_option('minimal')
    p.locator('#reduceFlash').check()
    p.locator('#menuBack').click()
    p.wait_for_timeout(520)
    shot(p,'00-title.png',False)
    p.locator('#openSession').click()
    p.locator('#diffInput').select_option('safe')
    p.locator('#seedInput').fill('R4-CHECK')
    p.locator('#newRun').click()
    p.wait_for_function("SCP.game.state==='play'",timeout=70000,polling=100)
    check('actual button starts WebGL + audio + desktop pointer lock',p.evaluate("SCP.game.pointerLocked && SCP.audio.ctx.state==='running' && SCP.game.area==='intake'"))
    shot(p,'01-intake.png',True)
    p.keyboard.down('KeyW')
    p.evaluate("()=>{const g=SCP.game;for(let i=0;i<32&&g.player.z>=.85;i++)g._tick(.04)}")
    check('held W drives intake motion',p.evaluate('SCP.game.player.z<1.05'))
    p.keyboard.up('KeyW')
    def aim(x,z,c=None):
        p.evaluate("""([x,z,c])=>{const g=SCP.game;if(c){g.player.x=c[0];g.player.z=c[1];}g.player.yaw=Math.atan2(g.player.x-x,g.player.z-z);g.player.pitch=0;g._tick(.016);}""",[x,z,c])
    x=p.evaluate('SCP.game.world.intake.x')
    aim(x-1.39,-.48,[x-.6,.63]);p.keyboard.press('KeyE')
    check('real E key authorizes and opens intake gate',p.evaluate('SCP.game.world.intake.open'))
    p.evaluate('SCP.game.player.yaw=0')
    p.keyboard.down('KeyW')
    p.evaluate("()=>{const g=SCP.game;for(let i=0;i<132&&g.player.z>=-13.15;i++)g._tick(.04)}")
    check('held W crosses released door and reaches end of intake',p.evaluate('SCP.game.player.z<-13.05'))
    p.keyboard.up('KeyW')
    aim(x,-14.5);p.keyboard.press('KeyE')
    check('walk through intake and enter containment chamber with real keys',p.evaluate("SCP.game.area==='facility'&&SCP.game.time<2"))
    shot(p,'02-chamber-173.png',True)
    # Accelerate the existing elapsed-time simulation, not skip or patch callbacks.
    p.evaluate("""()=>{const g=SCP.game;g.notarget=true;for(let i=0;i<260;i++)g._tick(.10);g.notarget=false;}""")
    check('containment failure script unlocks exit',p.evaluate("SCP.game.breach&&SCP.game.layout.get(4,0).doors.n.open"))
    p.evaluate("""()=>{const g=SCP.game;g.npcs.p173.active=false;g.npcs.p106.disabled=true;}""")
    check('first run has no checkpoint before F5 (Safe)',p.evaluate("SCP.checkpoint.read()===null"))
    p.keyboard.press('F5')
    check('Safe Save persisted after real F5',p.evaluate("SCP.checkpoint.read()?.seed==='R4-CHECK'"))
    p.evaluate("""()=>{const g=SCP.game;g.inv.add('keycard2');g.inv.add('keycard_omni');
      const pk=g.world.pickups.find(q=>q.id==='keycard1');pk.taken=true;pk.sprite.visible=false;
      g.worn.gasmask=true;g.inv.add('gasmask');
      g.s914.item='keycard2';g.s914.setting=3;g.use914('lever');g.hp=78;
      g.useElec(0);g.useElec(1);g.useElec(2);g.useElec(3);g.toggleRemoteDoors();
      g.layout.get(4,1).visited=true; g.saveCheckpoint(false);
    }""")
    snap=p.evaluate("localStorage.getItem(SCP.checkpoint.key)")
    assert json.loads(snap)['s914']['pending']=='keycard3'
    p.reload()
    p.locator('#loadBtn').click()
    p.wait_for_function("SCP.game.state==='play'&&SCP.game.breach",timeout=45000,polling=100)
    check('reload restores spent pickups, card, lives, exploration, puzzle and an in-flight 914 job',p.evaluate("""()=>{
      const g=SCP.game;return g.inv.maxKeyLevel()===5&&g.hp===78&&g.layout.get(4,1).visited&&
        g.power&&!g.remoteDoors&&g.world.pickups.find(p=>p.id==='keycard1').taken&&g.s914.pending==='keycard3'
    }"""))
    p.evaluate("()=>{const g=SCP.game;for(let i=0;i<42;i++)g._tick(.1);}")
    check('914 completes saved transaction exactly once',p.evaluate("""()=>{const g=SCP.game,o=g.world.spawn.m914.output;return !g.s914.pending&&g.world.pickups.filter(x=>x.id==='keycard3'&&x.x===o.x&&x.z===o.z).length===1}"""))
    check('forests have real collision arrays and reduced option sticks',p.evaluate("SCP.game.world.extraColliders.forest.length>10&&document.body.classList.contains('reduced-flash')"))
    p.evaluate("""()=>{const g=SCP.game,r=g.world.rooms.eleccenter;g.player.x=r.cx;g.player.z=r.cz-.8;g._tick(.02);}""")
    shot(p,'03-electrical.png',True)
    p.evaluate("()=>{const g=SCP.game;g.talk079();}")
    p.get_by_role('button',name='接受交易：恢复远程门控').click(force=True)
    p.evaluate("""()=>{const g=SCP.game;g.termClose();g.toggleRemoteDoors();}""")
    check('079 requires remote OFF, then ON to unlock both gates',p.evaluate("SCP.progress.exitReason(SCP.game)==='' && SCP.game.gateUnlocked"))
    p.evaluate("""()=>{const g=SCP.game;g.npcs.p096.state='chase';g.gateA();if(g.state!=='play')throw Error('096');g.npcs.p096.state='idle';g.saveCheckpoint(false);}""")
    check('096 chase prevents gate elevator',True)
    saved=p.evaluate("localStorage.getItem(SCP.checkpoint.key)")
    for i,branch in enumerate(['A1','A2','B2','B3']):
        if i:
            p.evaluate("raw=>localStorage.setItem(SCP.checkpoint.key,raw)",saved)
            p.reload();p.locator('#loadBtn').click()
            p.wait_for_function("SCP.game.state==='play'&&SCP.game.gateUnlocked",timeout=45000,polling=100)
        if branch.startswith('A'):
            p.evaluate("id=>{const g=SCP.game;g.contained106=id==='A2';if(SCP.progress.exitReason(g))throw Error(SCP.progress.exitReason(g));g.gateA();if(g.state!=='elevator')throw Error('gateA:'+g.state);}",branch)
            p.wait_for_function("SCP.game.area==='gatea'",timeout=30000,polling=100)
            if branch=='A1':shot(p,'04-gate-a.png')
            p.evaluate("()=>{const g=SCP.game,o=g.world.extraAreas.gatea.pad;g.player.x=o.x;g.player.z=o.z;for(let i=0;i<1700&&g.state==='play';i++)g._tick(.025)}")
        else:
            p.evaluate("id=>{const g=SCP.game;g.remoteDet=id==='B2';g.startEndingB();}",branch)
            p.wait_for_function("SCP.game.area==='outside'",timeout=30000,polling=100)
            p.evaluate("""()=>{const g=SCP.game,o=g.world.outside.pad;g.player.x=o.x;g.player.z=o.z;g._tick(.016);
              if(g.state!=='play'||g.bEnd.resolved)throw Error('pad incorrectly stole B branch');
              g.bEnd.t=.05;g._tick(.10);}""")
        try:p.wait_for_function("id=>SCP.game.lastEnding===id",arg=branch,timeout=20000,polling=100)
        except Exception:
            print("BRANCH FAILURE",branch,p.evaluate("()=>{const g=SCP.game;return [g.state,g.dead,g.lastEnding,g.bEnd,g.warheadsOn,g.remoteDet,g.area]}"),errors,flush=True);raise
        check(branch+' elevator / zone / branch presentation and deferred outcome',
              p.evaluate("id=>!document.querySelector('#ending').classList.contains('hidden')&&SCP.game.lastEnding===id",branch))
        shot(p,'05-ending-'+branch+'.png',False)
    p.close()
    m=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
    m.add_init_script("window.__qaRAF=window.requestAnimationFrame; window.requestAnimationFrame=()=>0;")
    m.on('pageerror',lambda e:errors.append(str(e)))
    m.goto(url+'/?seed=MOBILE-CASE&diff=euclid')
    m.locator('#openOptions').tap()
    m.locator('#qualityInput').select_option('minimal')
    m.locator('#menuBack').tap()
    m.locator('#openSession').tap()
    m.locator('#seedInput').fill('MOBILE-CASE')
    m.locator('#diffInput').select_option('euclid')
    m.locator('#newRun').tap()
    m.wait_for_function("SCP.game.state==='play'",timeout=45000,polling=100)
    check('mobile sees touch UI with no pointer lock, seed and Euclid',m.evaluate("""()=>SCP.fx.isTouch&&SCP.game.difficulty==='euclid'&&SCP.game.seed==='MOBILE-CASE'&&!!document.getElementById('touchUI')&&!SCP.game.pointerLocked"""))
    shot(m,'06-touch-390x844.png')
    m.locator('#tBlink').tap(force=True)
    check('mobile blink button invokes game mechanic',m.evaluate('SCP.game.blinkCount>0'))
    check('mobile visual viewport has no document X overflow',m.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('no uncaught JS exceptions',not errors)
    b.close()
