"""Production world with controlled room placements. These are encounters, not a run."""
import os,pathlib,json
from playwright.sync_api import sync_playwright
from r6_compare import serve
with sync_playwright() as pw:
    root=pathlib.Path(__file__).resolve().parents[1]
    b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':680,'height':420});errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("window.requestAnimationFrame=()=>0;localStorage.setItem('scpcb.r4.settings.quality','minimal')")
    p.goto(serve(root) + '/?seed=ROOM-SAFETY-8')
    p.locator('#startBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'",timeout=90000,polling=100)
    checks=p.evaluate("""()=>{
      const g=SCP.game,w=g.world,r=w.rooms,E=g.npcs.extra,m=SCP.roomSafety,R={};
      g.world.intake.open=true;g.enterChamber();g.breach=true;
      const go=(r,x,z)=>{Object.assign(g.player,r.toWorld(x,z));g.camera.position.set(g.player.x,1.62,g.player.z);};
      const face=(r,x,z)=>{const t=r.toWorld(x,z),a=Math.atan2(t.x-g.player.x,t.z-g.player.z);g.lookDir.x=Math.sin(a);g.lookDir.z=Math.cos(a);g.player.pitch=0;};
      const windowEvent=w.testWindow.event,statue=g.npcs.p173;
      go(r.testroom,0,0);statue.active=true;E.roomEvents(.02);
      const behind=r.testroom.toWorld(2.92,0),released=r.testroom.toWorld(1.23,0);
      R['173 staged on far side of intact window']=windowEvent.phase===1&&Math.hypot(statue.x-behind.x,statue.z-behind.z)<.05&&w.testWindow.glass.visible;
      go(r.testroom,-1.4,0);g.blinking=true;E.roomEvents(.1);R['173 no premature window break']=!windowEvent.done;
      g.blinking=false;for(let i=0;i<125;i++)E.roomEvents(.1);
      R['173 looking without blink leaves window intact']=!windowEvent.done&&w.testWindow.glass.visible;
      g.blinking=true;E.roomEvents(.1);
      R['173 distant blink releases passed glass']=windowEvent.done&&!w.testWindow.glass.visible&&Math.hypot(statue.x-released.x,statue.z-released.z)<.05;
      go(r.coffin,3,1.1);face(r.coffin,3,2.58);g.blinking=false;
      R['895 front']=m.watchesFeed(g,r.coffin);m.updateFeed(g,1.8);R['895 gradual']=g.coffinExposure===1.8&&!g.dead;
      g.player.pitch=1.2;R['895 pitch away']=!m.watchesFeed(g,r.coffin);g.player.pitch=0;
      go(r.coffin,3,3.52);face(r.coffin,3,2.58);R['895 rear safe']=!m.watchesFeed(g,r.coffin);m.updateFeed(g,1);R['looking away clears dose']=g.coffinExposure===0;
      go(r.coffin,3,1.1);face(r.coffin,3,2.58);g.worn.scp714=true;m.updateFeed(g,5);R['714 protects']=!g.dead&&!g.coffinExposure;g.worn.scp714=false;
      const skull=w.events.find(v=>v.type==='skull1123'),skullUse=w.interact.find(i=>!i.door&&i.hint().includes('触摸 SCP-1123'));go(r.room1123,0,-.27);
      const hp=g.hp;E.roomEvents(.05);R['1123 no approach damage']=g.hp===hp&&!skull.done;skullUse.action();R['1123 contact']=skull.done&&g.hp===hp&&g.blurTime>0;
      const rec=w.events.find(v=>v.type==='recursive');go(r.recursive,0,-2.75);face(r.recursive,0,-3.9);g.playerMotion='still';m.updateLoop(g,rec);R['970 no stationary transfer']=!rec.loops;
      g.playerMotion='walk';m.updateLoop(g,rec);R['970 checked in-room return']=rec.loops===1&&m.local(r.recursive,g.player.x,g.player.z).z>2&&w.isWalkable(g.player.x,g.player.z,.33);
      const le=w.interact.find(i=>!i.door&&i.hint().includes('解除轻收容区封锁'));g.lockdownLifted=false;le.action();w.syncCheckpointLever();R['checkpoint switch']=g.lockdownLifted;
      g.readCheckpointMonitor();R['independent monitor with usable clues']=document.querySelector('#termLog').textContent.includes('4471')&&document.querySelector('#termLog').textContent.includes('封锁解除');
      document.querySelector('#termChoices button').click();
      go(r.cafeteria,-.45,-.75);const e=E.p066;for(let i=0;i<45;i++)e.update(1/60);R['066 approach effect and retreat']=e.hit===1&&e.cool>=0&&['idle','retreat'].includes(e.state);
      go(r.surveillance,0,0);for(let i=0;i<200;i++)e.update(1/60);R['066 no effect elsewhere']=e.hit===1;
      R['save after new NPC state']=SCP.checkpoint.write(g,false)&&SCP.checkpoint.read()?.extra?.p066?.hit===1;
      go(r.coffin,3,1.1);face(r.coffin,3,2.58);for(let i=0;i<250&&!g.dead;i++)m.updateFeed(g,1/60);R['895 sustained gaze can kill']=g.dead;
      return R;
    }""")
    print(json.dumps(checks,ensure_ascii=False,indent=2)); print("Page errors:",errors)
    assert checks and all(checks.values()) and not errors
    b.close()
