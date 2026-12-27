"""Chromium B1 interactions. Surface placement/initial breach are an explicit fixture."""
import json
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright
from r6_compare import serve

url = serve(sys.argv[1] if len(sys.argv) > 1 else '.') + '/?seed=B1-939-R8'
fixture = """()=>{
 const g=SCP.game,r=g.world.rooms.storage939;
 g.world.intake.open=true;g.enterChamber();g.introSteps=[];g.breach=true;g.introLock173=false;
 // Start near the lift from a valid walkable cell, not by invoking the lift.
 const p=r.toWorld(-2.08,-2.03),control=r.toWorld(-1.51,-3.30);
 Object.assign(g.player,p,{yaw:Math.atan2(p.x-control.x,p.z-control.z),pitch:0});g._tick(.04);
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/chromium'),
        args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for mobile in (False, True):
        page = b.new_page(viewport={'width':844,'height':475}, has_touch=mobile, is_mobile=mobile)
        page.set_default_timeout(120000)
        errors = []
        page.on('pageerror', lambda e: (errors.append(str(e)), print('BROWSER ERROR:',e,flush=True)))
        page.add_init_script("window.requestAnimationFrame=()=>0;")
        page.goto(url)
        if mobile:
            page.locator('#openOptions').tap()
            page.locator('#qualityInput').select_option('minimal')
            page.locator('#menuBack').tap()
        else:
            page.locator('#openOptions').click()
            page.locator('#qualityInput').select_option('minimal')
            page.locator('#menuBack').click()
        page.locator('#startBtn').tap() if mobile else page.locator('#startBtn').click(force=True)
        page.wait_for_function("SCP.game.state==='play'",polling=100)
        page.evaluate(fixture)
        page.evaluate(pathlib.Path(__file__).with_name('r6_pilot.js').read_text())
        page.evaluate("""()=>{
          const g=SCP.game, panel=g.world.interact.find(o=>o.hint().includes('电梯 A → 负一层'));
          pilot.aim(panel.x,panel.z);
          if(g.area!=='facility'||g.npcs.extra.p939.some(n=>n.mesh.visible))throw Error('939 leaked to the surface');
          if(g.world.pickups.some(p=>p.id==='d939'&&p.area==='facility'))throw Error('document available upstairs');
        }""")
        assert '电梯 A' in page.locator('#hint').inner_text()
        if mobile:
            page.locator('#tInteract').tap()
        else:
            page.keyboard.press('e')
        page.evaluate('pilot.wait(1.23)')
        assert page.evaluate("""()=>{
          const g=SCP.game;
          return g.area==='storage939'&&g.world.storage939.view.visible&&g.achvUnlocked.a939&&
            g.npcs.extra.p939.every(n=>n.mesh.visible)&&!SCP.checkpoint.write(g,false);
        }""")
        if mobile:
            # Use real touch look input, followed by the on-screen action button.
            cdp=page.context.new_cdp_session(page)
            pos=page.evaluate("""()=>{
              const g=SCP.game,p=g.player,t=g.world.interact.find(o=>o.area==='storage939'&&o.hint().includes('电梯 A → 返回'));
              const a=p.yaw-Math.atan2(p.x-t.x,p.z-t.z);
              return Math.atan2(Math.sin(a),Math.cos(a));
            }""")
            while abs(pos)>0.012:
                dx=max(-230,min(230,round(pos/.0036)))
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':550,'y':95}]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':550+dx,'y':95}]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                pos-=dx*.0036
            page.evaluate('pilot.wait(.07)')
            assert '电梯 A' in page.locator('#hint').inner_text()
            page.locator('#tInteract').tap()
            page.evaluate('pilot.wait(1.24)')
            result={'touchAReturn':page.evaluate("SCP.game.area==='facility'")}
            assert result['touchAReturn']
        else:
            result=page.evaluate("""()=>{
              const g=SCP.game,S=SCP, p=g.player,m=S.storage939Plan,checks={};
              g.renderer.render(g.scene,g.camera);
              const start=m.start,end=m.end;
              // Attempt to walk through the B1 west wall with actual movement inputs.
              for(let i=0;i<40;i++)pilot.move(start.x-3,start.z,.034);
              checks.wall=Math.abs(p.x-start.x)<1.65;
              pilot.simple(start.x,start.z,.12);
              const guard=g.npcs.extra.p939[0];
              checks.safeLanding=g.npcs.extra.p939.every(n=>n.state!=='chase')&&g.hp===100;
              if(!checks.safeLanding)throw Error('lift arrival unsafe');
              // Walk to test real sprint hearing, then retreat to refuge; no invulnerability or NPC placement.
              pilot.aim(m.at(1,0).x,m.at(1,0).z);
              dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft',bubbles:true}));
              dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));
              for(let i=0;i<14;i++)pilot.step(.035);
              dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));
              dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftLeft',bubbles:true}));
              checks.chase=g.npcs.extra.p939.some(n=>n.state==='chase');
              pilot.simple(start.x,start.z,.12);
              pilot.wait(4.6);
              checks.detached=g.npcs.extra.p939.every(n=>n.state==='patrol')&&g.hp===100;
              return checks;
            }""")
            assert all(result.values()), result
            # A normal tour from A to B. Suspend injury only for this topology test; pursuit remains active.
            info=page.evaluate("""()=>{
              const g=SCP.game,m=SCP.storage939Plan,results={};
              g.god=true;
              for(const point of m.route(0,0,1,2))pilot.simple(point.x,point.z,.13);
              const gates=g.world.interact.filter(o=>o.area==='storage939'&&o.hint().includes('隔离闸拉杆'));
              const near=gates[0];
              pilot.simple(near.x-.55,near.z,.12);pilot.use(near.x,near.z);pilot.wait(.12);
              results.gateOpened=g.storage939Gate&&g.world.storage939.gateOpen&&!g.world.storage939.gate.visible;
              pilot.simple(m.at(1,2).x,m.at(1,2).z,.13);
              for(const point of m.route(1,2,4,5,false,true))pilot.simple(point.x,point.z,.13);
              const t=g.world.interact.find(o=>o.area==='storage939'&&o.hint().includes('电梯 B → 返回'));
              pilot.use(t.x,t.z);pilot.wait(1.22);
              results.Breturns=g.area==='facility'&&g.npcs.extra.p939.every(n=>!n.mesh.visible);
              const top=g.world.interact.find(o=>(o.area==='facility')&&o.hint().includes('电梯 B → 负一层'));
              pilot.use(top.x,top.z);pilot.wait(1.22);
              results.Bdescends=g.area==='storage939'&&Math.hypot(g.player.x-m.end.x,g.player.z-m.end.z)<.1;
              for(const point of m.route(4,5,0,0))pilot.simple(point.x,point.z,.13);
              const a=g.world.interact.find(o=>o.area==='storage939'&&o.hint().includes('电梯 A → 返回'));
              pilot.use(a.x,a.z);pilot.wait(1.22);
              results.Areturns=g.area==='facility';
              return results;
            }""")
            assert all(info.values()), info
            result.update(info)
            page.keyboard.press('F5')
            assert page.evaluate('localStorage.getItem(SCP.checkpoint.key)?.includes("storage939")')
            page.reload()
            page.locator('#loadBtn').click(force=True)
            page.wait_for_function("SCP.game.state==='play'",polling=100)
            result['saveReload']=page.evaluate("""()=>{
              const g=SCP.game;
              g._tick(.05);
              return g.area==='facility'&&g.storage939Gate&&g.world.storage939.gateOpen&&
                g.world.pickups.some(p=>p.id==='d939'&&p.area==='storage939')&&g.npcs.extra.p939.every(n=>!n.mesh.visible);
            }""")
            assert result['saveReload']
        assert not errors, errors
        print(json.dumps({'mobileChromiumEmulation':mobile,'surfaceFixture':True,**result}))
        page.close()
    b.close()
