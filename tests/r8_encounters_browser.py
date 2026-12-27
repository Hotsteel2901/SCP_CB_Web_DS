"""Browser integration for deterministic encounter boundaries; scripted setup is not a playthrough."""
import json, os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ["CHROME"], args=[
        "--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    p = b.new_page(viewport={"width": 1024, "height": 640})
    faults = []
    p.on("pageerror", lambda exc: faults.append(str(exc)))
    p.add_init_script("window.requestAnimationFrame=()=>0")
    p.goto(os.environ["SCP_URL"]+"/?seed=R8-ENCOUNTERS&diff=safe")
    p.locator("#openOptions").click()
    p.locator("#qualityInput").select_option("minimal")
    p.locator("#menuBack").click()
    p.locator("#startBtn").click()
    p.wait_for_function("SCP.game.state==='play'||document.querySelector('#launchNote').textContent.includes('无法进入设施')",
                        timeout=75000, polling=125)
    assert p.evaluate("SCP.game.state==='play'"), p.locator("#launchNote").text_content()
    result = p.evaluate("""()=>{
      const g=SCP.game, S=SCP, N=g.npcs, W=g.world, R={};
      const view=(x,z,yaw=0)=>{Object.assign(g.player,{x,z,yaw,pitch:0});g.camera.position.set(x,1.62,z);g.camera.rotation.set(0,yaw,0);g.lookDir.x=-Math.sin(yaw);g.lookDir.z=-Math.cos(yaw);};
      const d=g.layout.get(4,0).doors.n;
      const n=N.p173,f=N.p106;g.area='facility';g.breach=true;g.introLock173=false;g.blinking=false;
      view(d.x,d.z+1.8,0);Object.assign(n,{x:d.x,z:d.z-1.5,active:true,hasLastSeen:false,buttonTimer:10});
      Object.assign(d,{amount:0,open:false});W.updateDoor(d);
      N.update173(.1);
      R['173 closed door occludes and prevents target acquisition']=!g.canSee173()&&!n.hasLastSeen&&n.z===d.z-1.5;
      Object.assign(d,{amount:1,open:true});W.updateDoor(d);N.update173(.1);
      R['173 open doorway + sight freezes statue']=g.canSee173()&&n.hasLastSeen&&n.z===d.z-1.5;
      g.blinking=true;N.update173(.04);
      R['173 blink releases freeze']=n.z>d.z-1.5;
      g.blinking=false;view(d.x,d.z+1.8,Math.PI);const before=n.z;N.update173(.04);
      R['173 turning away releases freeze']=n.z>before;
      const doorCtrl=W.interact.find(it=>it.readers&&it.door.level===0&&!it.door.big&&!it.door.checkpoint&&!it.door.locked &&
        it.readers.some(r=>W.isWalkable(r.x,r.z,.12)));
      const reader=doorCtrl.readers.find(r=>W.isWalkable(r.x,r.z,.12)),ordinary=doorCtrl.door;
      const ox=ordinary.horiz?0:reader.side,oz=ordinary.horiz?reader.side:0;
      view(reader.x+1.6*ox,reader.z+1.6*oz,Math.atan2(-ox,-oz));
      Object.assign(ordinary,{amount:0,open:false,locked:false});W.updateDoor(ordinary);
      Object.assign(n,{x:reader.x,z:reader.z,hasLastSeen:false,buttonTimer:0});
      N.update173(.01);
      R['173 uses nearby visible ordinary door button']=ordinary.open;
      Object.assign(ordinary,{amount:0,open:false,locked:true});W.updateDoor(ordinary);
      Object.assign(n,{x:reader.x,z:reader.z,hasLastSeen:false,buttonTimer:0});
      N.update173(.01);
      R['173 never bypasses a locked reader']=!ordinary.open;
      ordinary.locked=false;W.updateDoor(ordinary);
      n.active=false;g.blinking=false;

      // Choose an ordinary walkable room point for terrain-checked spawn and contact.
      const sites=[...g.layout.cells.values()].filter(c=>!c.special&&W.isWalkable(S.worldX(c.c),S.worldZ(c.r),1.1));
      let spawned=false;
      N.reset106(.01);
      for(const c of sites){view(S.worldX(c.c),S.worldZ(c.r));if(N.spawnPuddle106(false)){spawned=true;break;}}
      const spawn={x:f.x,z:f.z};
      R['106 timed opportunity places mud away from existing feet']=spawned&&Math.hypot(f.x-g.player.x,f.z-g.player.z)>2.9;
      for(let i=0;i<100;i++)N.update106(.03);
      R['106 nearby but no contact leaves mud dormant']=f.state==='puddle'&&!f.mesh.visible;
      view(spawn.x,spawn.z);N.update106(.03);
      R['106 touching mud starts rise']=f.state==='rising';
      const y=f.y;N.update106(.04);R['106 has visible rising window']=f.y>y&&f.state==='rising';
      g.enter1499();R['1499 immediately interrupts active emergence']=g.area==='odim'&&f.state==='off'&&!f.mesh.visible&&!f.puddle;

      g.area='facility';view(d.x,d.z+1.9);Object.assign(f,{x:d.x,z:d.z-1.9,y:0,state:'chase',t:0,chaseLimit:38});
      Object.assign(d,{amount:0,open:false});W.updateDoor(d);
      const from=f.z;N.update106(.1);
      R['106 top speed is slower than normal player walk']=f.z-from<=.27&&f.z>from;
      // Chase exits without requiring visual contact; uninterrupted close contact never clears it.
      const c=sites[0],target=sites.find(i=>Math.hypot(i.c-c.c,i.r-c.r)>4);
      view(S.worldX(c.c),S.worldZ(c.r));
      Object.assign(f,{x:S.worldX(target.c),z:S.worldZ(target.r),y:0,state:'chase',t:8,unseen:8,chaseLimit:38});
      N.update106(.03);R['106 broken sight and sustained distance causes sinking']=f.state==='sinking';

      const ts=W.tesla;ts.state='zap';Object.assign(f,{x:ts.x,z:ts.z,y:0,state:'chase',t:0,unseen:0});
      view(ts.x,ts.z+2.55);N.update106(.03);
      R['106 Tesla discharge repels chase']=f.state==='sinking'&&Boolean(g.achvUnlocked.aTesla);

      N.reset106(40);
      const pipe=W.rooms.pipes,e=W.events.find(e=>e.type==='pipes106');
      const start=pipe.toWorld(0,1.4),away=sites[0],mid=pipe.toWorld(0,-1);
      view(S.worldX(away.c),S.worldZ(away.r));N.extra.roomEvents(.02);
      R['106 pipe script does not start outside its room']=!e.phase&&f.state==='off';
      view(start.x,start.z);N.extra.roomEvents(.02);
      R['106 pipe entry gives scripted pass, not instant pursuit']=e.phase===1&&f.state==='pipes';
      view(S.worldX(away.c),S.worldZ(away.r));
      for(let i=0;i<300;i++)N.extra.roomEvents(.02);
      R['106 pipe exit without mutual contact ends quietly']=e.done&&f.state==='off';
      e.done=false;e.phase=0;e.timer=0;
      view(start.x,start.z);N.extra.roomEvents(.02);
      const close=pipe.toWorld(-1.2,-1);
      view(close.x,close.z);e.timer=50/49;N.extra.roomEvents(.02);
      R['106 pipe close contact starts pursuit']=e.done&&f.state==='chase';

      N.reset106(40);const r=W.rooms.chamber106;
      const q=r.toWorld(1.78,2.65), panel=r.toWorld(1.78,1.35);
      view(q.x,q.z,Math.atan2(q.x-panel.x,q.z-panel.z));
      R['106 physical observation rig present']=!!W.recallRig;
      return R;
    }""")
    def reopen_panel():
        # Opening an overlay releases pointer lock, which may resume with a synthetic
        # mouse movement in headless Chrome. Restore only fixture aim, not game state.
        p.evaluate("""()=>{
          const g=SCP.game, panel=g.world.rooms.chamber106.toWorld(1.78,1.35);
          g.player.yaw=Math.atan2(g.player.x-panel.x,g.player.z-panel.z);
          g.player.pitch=0;
        }""")
        p.keyboard.press("e")
        p.locator("#term").wait_for(state="visible",timeout=3000)

    reopen_panel()
    result["106 real E input opens physical recall console"] = p.locator("#term").is_visible()
    result["106 console exposes separate control choices"] = all(p.get_by_role("button", name=x).is_visible()
        for x in ("开启声音传输","降下磁悬浮","启动诱导"))
    p.get_by_role("button", name="开启声音传输").click(force=True)
    reopen_panel()
    p.get_by_role("button", name="降下磁悬浮").click(force=True)
    reopen_panel()
    p.get_by_role("button", name="启动诱导").click(force=True)
    result["106 recall arrives after timed lure"] = p.evaluate("""()=>{
      const g=SCP.game;g.recall106();
      if(g.contained106)return false;
      for(let i=0;i<360;i++)g.updateRecall(.1);
      return g.npcs.p106.state==='recall'&&g.recallWindow>0;
    }""")
    reopen_panel()
    p.get_by_role("button", name="升起磁悬浮").click(force=True)
    result["106 raised magnets complete recall and enable A2"] = p.evaluate("""()=>{
      const g=SCP.game;for(let i=0;i<102;i++)g.updateRecall(.1);
      return g.contained106&&g.npcs.p106.state==='off'&&SCP.progress.branch(g,'A')==='A2';
    }""")
    result["no page JavaScript errors"] = not faults
    b.close()
    print(json.dumps({"checks": result, "faults": faults}, indent=2, ensure_ascii=False))
    assert all(result.values()), [k for k,v in result.items() if not v]
