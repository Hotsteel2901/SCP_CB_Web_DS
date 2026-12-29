"""Actual page + WebGL, encounter fixtures (not a campaign run)."""
import json
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),
        args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    p=b.new_page(viewport={"width":700,"height":460})
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:print(m.text,flush=True) if m.text.startswith("QA:") else None)
    p.add_init_script("window.requestAnimationFrame=()=>0")
    p.goto(os.getenv("SCP_URL","http://127.0.0.1:8827")+"/?seed=R8-EVENTS&diff=safe")
    p.locator("#openOptions").click()
    p.locator("#qualityInput").select_option("minimal")
    p.locator("#menuBack").click()
    p.locator("#openSession").click()
    p.locator("#seedInput").fill("R8-EVENTS")
    p.locator("#diffInput").select_option("safe")
    p.locator("#newRun").click()
    p.wait_for_function("SCP.game.state==='play'||document.querySelector('#launchNote').textContent.includes('无法进入设施')",timeout=75000,polling=125)
    assert p.evaluate("SCP.game.state==='play'"), p.locator("#launchNote").text_content()
    checks=p.evaluate("""()=>{
        const C=SCP,g=C.game,W=g.world,L=g.layout,E=g.npcs.extra,R={};
        console.log("QA: intake entered");g.world.intake.open=true;g.enterChamber();
        g.breach=true;g.blinking=false;g.npcs.p173.active=false;
        function position(p,look){
          g.player.x=p.x;g.player.z=p.z;g.player.pitch=-.12;
          g.player.yaw=look?Math.atan2(p.x-look.x,p.z-look.z):0;
          g.camera.position.set(p.x,1.62,p.z);
          g.camera.rotation.set(g.player.pitch,g.player.yaw,0,'YXZ');
          g.camera.updateMatrixWorld();
        }
        console.log("QA: 012 start");const comp=W.events.find(e=>e.type==='compulsion012'),room=W.rooms.room012;
        const approach=room.toWorld(0,1.55),target=room.toWorld(0,-1.15);
        position(approach,comp);
        const pull=E.roomMotion(.1);
        R['012 actual pull aligns with score']=Math.hypot(pull.x,pull.z)>.15&&(pull.x*(target.x-approach.x)+pull.z*(target.z-approach.z)>0);
        const hp=g.hp;
        for(let i=0;i<125;i++)g._tick(1/60);
        const real=g.player;
        const d=Math.hypot(real.x-target.x,real.z-target.z);
        R['012 regular simulation walks stationarily held player to the desk']=d<.93&&W.isWalkable(real.x,real.z,.35);
        for(let i=0;i<185;i++)E.roomEvents(1/60);
        R['012 damages only after lingering near desk']=g.hp<hp;
        g.keys.KeyS=true;
        for(let i=0;i<105;i++)g._tick(1/60);
        g.keys.KeyS=false;
        R['012 keyboard backing out overcomes attraction']=Math.hypot(real.x-target.x,real.z-target.z)>d+.7;
        position(approach,comp);g.worn.scp714=true;
        R['012 equipment blocks movement']=E.roomMotion(.1).x===0&&E.roomMotion(.1).z===0;
        g.worn.scp714=false;position(room.toWorld(0,4.08),comp);
        R['012 adjacent cell cannot pull']=E.roomMotion(.1).x===0&&E.roomMotion(.1).z===0;
        position(approach,comp);g.area='maintenance';
        R['012 other floor cannot pull']=E.roomMotion(.1).x===0&&E.roomMotion(.1).z===0;g.area='facility';

        console.log("QA: 205 start");const lamp=W.events.find(e=>e.type==='lamps205'),ch=W.rooms.room205;
        let safe=g.hp;position(ch.toWorld(0,4.15),lamp);
        for(let i=0;i<12;i++)E.roomEvents(1);
        R['205 corridor sees no effect']=g.hp===safe&&!lamp.done;
        position(ch.toWorld(0,3.05),lamp);
        for(let i=0;i<12;i++)E.roomEvents(1);
        R['205 entry perimeter safe']=g.hp===safe&&!lamp.done;
        position(ch.toWorld(0,1.2),lamp);
        E.roomEvents(.4);
        R['205 close reveals actual shadow mesh without immediate damage']=lamp.shadows.some(s=>s.visible)&&g.hp===safe;
        for(let i=0;i<6;i++)E.roomEvents(1);
        R['205 sustained proximity causes injury']=g.hp<safe;
        position(ch.toWorld(0,3.05),lamp);safe=g.hp;E.roomEvents(8);
        R['205 leaving range cancels danger']=g.hp===safe&&lamp.shadows.every(s=>!s.visible);

        console.log("QA: checkpoint start");const cp=[...L.cells.values()].find(c=>c.special?.type==='checkpoint');
        const center={x:C.worldX(cp.c),z:C.worldZ(cp.r)};
        const bear=E.bear;
        Object.assign(bear,{x:approach.x,z:approach.z,on:true});bear.mesh.visible=true;
        position(approach,comp);bear.update(.02);
        R['legacy random bear is hidden outside checkpoint']=!bear.on&&!bear.mesh.visible;
        position(center);
        bear.update(.02);
        R['1048 appears inside checkpoint']=bear.mesh.visible&&C.colOf(bear.x)===cp.c&&C.rowOf(bear.z)===cp.r;
        position(center,bear);
        bear.update(.9);g.blinking=true;g.player.yaw+=Math.PI;bear.update(.1);
        R['1048 blink is not the look-away trigger']=bear.state==='wave'&&bear.mesh.visible;
        g.blinking=false;bear.update(.1);
        R['1048 exits on observed look-away']=bear.state==='gone'&&!bear.mesh.visible&&!!g.achvUnlocked.a1048;

        console.log("QA: 1048-A start");const a=E.bearA, hall=[...L.cells.values()].find(c=>(!(L.revision>=9)||c.bypass)&&c.zone==='LCZ'&&!c.special&&!c.sideType&&!c.hallType&&
             Object.values(c.open).filter(Boolean).length===2&&((c.open.n&&c.open.s)||(c.open.e&&c.open.w)));
        const hx=C.worldX(hall.c),hz=C.worldZ(hall.r);
        const offset=hall.open.n?{x:0,z:1}:{x:1,z:0};
        Object.assign(a,{placed:true,x:hx,z:hz,state:'idle',t:0,cool:0});
        position({x:hx+4.2*offset.x,z:hz+4.2*offset.z},a);
        a.update(2);
        R['1048-A adjacent corridor is safe']=a.state==='idle';
        a.update(24);
        R['1048-A abandons unvisited corridor after 25 game seconds']=!a.placed&&!a.mesh.visible;
        Object.assign(a,{placed:true,x:hx,z:hz,state:'idle',t:0,cool:0});
        position({x:hx+1.6*offset.x,z:hz+1.6*offset.z},a);
        a.update(.1);a.update(7);a.update(2);
        R['1048-A same-hall approach produces timed shriek and camera effect']=a.state==='shriek'&&Math.abs(E.roomMotion(.02).shake)>0;
        position({x:hx+4.2*offset.x,z:hz+4.2*offset.z},a);a.update(2);
        R['1048-A leaving hall before shriek ends avoids growth']=a.state==='gone'&&!g.dead;
        // Open both portals in the fixture. Exercise production movement and the
        // actual camera, including the formerly safe sprint past the source.
        for(const door of Object.values(hall.doors)){
          if(!door)continue;
          g.setDoor(door,true,true);door.amount=1;W.updateDoor(door);
        }
        Object.assign(a,{placed:true,x:hx,z:hz,state:'idle',t:0,cool:0});
        position({x:hx+4.35*offset.x,z:hz+4.35*offset.z},a);
        g._tick(1/60);
        R['1048-A visible through open door does not attack']=a.state==='idle'&&g.canSeePoint(hx,hz,.48);
        g.keys.KeyW=g.keys.ShiftLeft=true;
        let peak=0;
        for(let i=0;i<82;i++){
          g._tick(1/60);
          peak=Math.max(peak,Math.abs(g.camera.rotation.x-g.player.pitch));
        }
        g.keys.KeyW=g.keys.ShiftLeft=false;
        R['1048-A camera visibly shakes during sprint']=peak>.04;
        R['1048-A sprinting through opposite door cannot cancel exposure']=a.state==='exposed'&&a.mesh.visible&&
          (g.player.x-hx)*offset.x+(g.player.z-hz)*offset.z<-4;
        a.update(3);
        R['1048-A exposure develops after sprint exit']=a.state==='growth'&&!g.dead;

        Object.assign(a,{placed:true,x:hx,z:hz,state:'idle',t:0,cool:0});
        position({x:hx+1.6*offset.x,z:hz+1.6*offset.z},a);
        a.update(.1);a.update(7);a.update(4);
        R['1048-A growth delay starts before death']=a.state==='growth'&&!g.dead;
        position({x:hx+4.2*offset.x,z:hz+4.2*offset.z},a);a.update(15.1);
        R['1048-A established growth persists after leaving']=g.dead&&document.querySelector('#deathBody').textContent.includes('1048-A');
        return R;
    }""")
    print(json.dumps({"checks":checks,"page_errors":errors},ensure_ascii=False,indent=2),flush=True)
    assert all(checks.values()) and not errors
    b.close()
