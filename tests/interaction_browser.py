"""Local interaction fixtures. These placements are not a campaign playthrough."""
import os,sys
from r6_compare import serve
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("requestAnimationFrame=()=>0;localStorage.setItem('scpcb.r4.settings.quality','minimal')")
    p.goto(serve(sys.argv[1])+'/?seed=DEAD-CIRCUIT-06&diff=euclid')
    p.locator('#startBtn').tap()
    p.wait_for_function("SCP.game.state==='play'",polling=100,timeout=120000)
    p.evaluate("""()=>{
      const g=SCP.game,w=g.world;
      w.intake.open=true;g.enterChamber();g.breach=true;g.introSteps=[];g.introLock173=false;
      window.targetAt=(name,x,z)=>{
        const pos=w.rooms[name].toWorld(x,z);
        const t=w.pickups.find(i=>!i.taken&&Math.hypot(i.x-pos.x,i.z-pos.z)<.01);
        if(!t)throw Error('missing pickup');
        const from=w.rooms[name].toWorld(x,-.55);
        if(!w.isWalkable(from.x,from.z,.36))throw Error('blocked pickup approach');
        Object.assign(g.player,from,{yaw:Math.atan2(from.x-pos.x,from.z-pos.z)});
        return SCP.selectInteraction(g)?.pk?.id;
      };
    }""")
    for x,item in [(3.08,'scp500'),(2.12,'key860')]:
        assert p.evaluate(f"targetAt('roomscps2',{x},-1.68)")==item
        p.locator('#tInteract').tap()
        assert p.evaluate('item=>SCP.game.inv.has(item)',item)
    print('PASS independent touch pickup, 500 before 860')
    p.evaluate("""()=>{
       const g=SCP.game,w=g.world;
       g.s914.busy=2;g.s914.pending='keycard3';g.s914.item=null;
       g.use914('intake');g.use914('knob');
       if(g.uiOpen||g.s914.item||g.s914.setting!==2)throw Error('914 double booking');
       for(const pos of w.saveStations){
         if(!w.isWalkable(pos.x,pos.z,.36))throw Error('blocked station');
         const t=w.interact.find(i=>i.hint().includes('在终端保存')&&Math.hypot(pos.x-i.x,pos.z-i.z)<1.1);
         if(!t)throw Error('missing terminal');
         Object.assign(g.player,pos,{yaw:Math.atan2(pos.x-t.x,pos.z-t.z)});
         if(SCP.selectInteraction(g)?.it!==t)throw Error('terminal lost input priority '+JSON.stringify(pos));
       }
    }""")
    p.locator('#tInteract').tap()
    assert p.evaluate("SCP.checkpoint.read()?.s914.pending==='keycard3'")
    print('PASS all nine Euclid terminals selectable, touch save during locked processing')
    assert not errors,errors
    b.close()
