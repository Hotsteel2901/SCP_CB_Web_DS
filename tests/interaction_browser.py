"""Local interaction fixtures. These placements are not a campaign playthrough."""
import os,sys
from r6_compare import serve
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    p.set_default_timeout(120000)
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
    assert p.evaluate("targetAt('roomscps2',3.08,-1.68)")=='d500'
    assert p.evaluate("targetAt('room035',2.79,-2.1)")=='scp500'
    p.locator('#tInteract').tap()
    assert p.evaluate("SCP.game.inv.has('scp500')")
    p.evaluate("""()=>{
      const g=SCP.game,w=g.world,door=w.forestDoor;
      const keys=w.pickups.filter(i=>i.id==='key860');
      if(keys.length!==1||door.cell.zone!=='EZ')throw Error('invalid key or door placement');
      const key=keys[0],seal=w.r6SideDoors.find(d=>d.flag==='side860');
      if(g.layout.get(SCP.colOf(key.x),SCP.rowOf(key.z)).sideType!=='room2scps')throw Error('wrong key room');
      window.approach=(t,from,d)=>{
        const a=Math.atan2(from.x-t.x,from.z-t.z);
        const x=t.x+d*Math.sin(a),z=t.z+d*Math.cos(a);
        if(!w.isWalkable(x,z,.36))throw Error('unreachable '+[x,z]);
        Object.assign(g.player,{x,z,yaw:a,pitch:0});
      };
      window.faceDoor=()=>approach(door,door.approach,1.44);
      faceDoor();
    }""")
    p.locator('#tInteract').tap()
    assert p.evaluate("SCP.game.area==='facility'")
    p.evaluate("""()=>{
      const g=SCP.game,w=g.world,key=w.pickups.find(i=>i.id==='key860');
      const seal=w.r6SideDoors.find(d=>d.flag==='side860');
      const from={x:2*seal.p.x-key.x,z:2*seal.p.z-key.z};
      g.inv.add('keycard3');approach(seal.p,from,1.14);
    }""")
    p.locator('#tInteract').tap()
    assert p.evaluate("SCP.game.side860")
    p.evaluate("""()=>{
      const w=SCP.game.world;
      approach(w.pickups.find(i=>i.id==='key860'),w.r6SideDoors.find(d=>d.flag==='side860').p,1.05);
    }""")
    p.locator('#tInteract').tap()
    assert p.evaluate("SCP.game.inv.has('key860')")
    print('PASS 500, locked EZ door, L3 side seal, one LCZ key')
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
    p.evaluate("faceDoor()")
    p.locator('#tInteract').tap()
    assert p.evaluate("SCP.game.area==='forest'")
    assert p.evaluate('''()=>{
      const g=SCP.game,d=g.world.forestDoor;
      g.exitForest(true);
      return Math.hypot(g.player.x-d.exit.x,g.player.z-d.exit.z)<.01&&
        g.world.isWalkable(g.player.x,g.player.z,.36)&&g.world.forestDoors[0].available();
    }''')
    print('PASS EZ wooden door opens forest with key and exits on opposite side')
    p.evaluate('''()=>{
      const d=SCP.game.world.forestDoors[0];
      approach(d,d.approach,1.44);
    }''')
    p.locator('#tInteract').tap()
    assert p.evaluate('''()=>{
      const g=SCP.game;
      if(g.area!=='forest')return false;
      g.exitForest(false);
      return g.area==='facility'&&g.world.forestDoors[0].available();
    }''')
    print('PASS reverse entry and return to same threshold')
    assert not errors,errors
    b.close()
