"""Production entry, explicit placement/inventory fixtures. Inputs test actual feature behavior.
Usage: CHROME=/working/chrome python3 tests/r6_expansion_browser.py dist evidence/expansion
"""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright
from r6_compare import serve

out = pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
results = {}
errors = []
url = serve(sys.argv[1])
JS = """
() => {
 const S=SCP,g=S.game,w=g.world, cell=()=>g.layout.get(S.colOf(g.player.x),S.rowOf(g.player.z));
 const pos=()=>[g.player.x,g.player.z];
 const tick=(t)=>{for(let i=0;i<Math.ceil(t/.025);i++)g._tick(.025);};
 const place=(x,z,yaw)=>{g.player.x=x;g.player.z=z;g.player.yaw=yaw;g.player.pitch=0;tick(.025);};
 const face=(x,z)=>{const desired=Math.atan2(g.player.x-x,g.player.z-z), d=(g.player.yaw-desired);
   dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(d/g.sens),bubbles:true}));tick(.025);};
 const key=(k,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:k,key:k,bubbles:true}));
 const walk=(x,z)=>{for(let i=0;i<120;i++){
   if(Math.hypot(g.player.x-x,g.player.z-z)<.11){key('KeyW',false);return true;}
   face(x,z);key('KeyW',true);tick(.025);
 }key('KeyW',false);return false;};
 const near=(x,z,s)=>w.interact.find(it=>(it.area||'facility')===g.area&&Math.hypot(it.x-x,it.z-z)<s);
 const enter=()=>{key('KeyE',true);key('KeyE',false);tick(.025);};
 window.q={S,g,w,cell,pos,tick,place,face,key,walk,near,enter,
   aimAt:(it)=>{face(it.x,it.z);return document.getElementById('hint').textContent;},
   use:(it)=>{const hint=q.aimAt(it);enter();return hint;},
   render:()=>{w.cullTiles();g.renderer.render(g.scene,g.camera);}
 };
 g.world.intake.open=true;g.enterChamber();g.breach=true;g.introSteps=[];g.introLock173=false;
 g.notarget=true;g.god=true;
}
"""

def main():
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=b.new_page(viewport={'width':640,'height':400})
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script('window.requestAnimationFrame=()=>0')
  p.goto(url+'/?seed=DEAD-CIRCUIT-06')
  p.locator('#qualityInput').select_option('low')
  p.locator('#startBtn').click(force=True)
  p.wait_for_function("SCP.game.state==='play'",timeout=45000,polling=100)
  p.evaluate(JS)
  print('FIXTURE: fresh production build; room placement and prerequisites are written, all actions use game keyboard/mouse events or visible UI.',flush=True)
  def ev(code):return p.evaluate('()=>{'+code+'}')
  def shot(name):
   p.evaluate("q.render()")
   p.screenshot(path=str(out/(name+'.png')),timeout=30000)
  def case(name, fn):
   try: results[name]={'passed':True,'detail':fn()}; print('PASS',name,results[name]['detail'],flush=True)
   except Exception as e:results[name]={'passed':False,'detail':str(e)}; print('FAIL',name,str(e),flush=True)
  def catwalk():
   a=ev("""
    const {S,g,w,place,walk,cell,face,key,tick}=q;
    const c=[...g.layout.cells.values()].find(c=>c.hallType==='room2pit');
    if(!c)throw Error('no straight catwalk');
    const dir=Object.keys(c.open).find(k=>c.open[k]),d=S.DIRS[dir],x=S.worldX(c.c),z=S.worldZ(c.r),adj=g.layout.get(c.c+d.dc,c.r+d.dr);
    const dx=d.dc,dz=-d.dr;
    // Set only entry fixture aperture if the generated port has a door; cross the portal using gameplay movement.
    const door=c.doors[dir];if(door){door.open=true;door.amount=1;w.updateDoor(door);}
    place(x+dx*4.75,z+dz*4.75,0);if(cell()!==adj)throw Error('not in neighbor');
    if(!walk(x+dx*2.45,z+dz*2.45)||cell()!==c)throw Error('bridge entry failed');
    const before=q.pos();const tx=x+dx*2.45-dz*3,tz=z+dz*2.45+dx*3;
    face(tx,tz);key('KeyW',true);tick(1.25);key('KeyW',false);
    if(Math.abs((g.player.x-x)*-dz+(g.player.z-z)*dx)>1.32)throw Error('passed bridge guardrail: '+q.pos());
    if(Math.hypot(g.player.x-before[0],g.player.z-before[1])<.2)throw Error('did not reach rail');
    const rail=q.pos();if(!walk(x,z)||cell()!==c)throw Error('deck center blocked');
    face(x-dx*3,z-dz*3);
    return {room:c.hallType,cell:[c.c,c.r],from:[adj.c,adj.r],before,rail,deck:q.pos()};
   """)
   shot('01-catwalk-deck')
   return a
  case('HCZ pit entry walk and real side rail collision',catwalk)
  def ring():
   a=ev("""
    const {g,w,place,walk,face,key,tick}=q,d=w.r6SideDoors.find(d=>d.flag==='side714');
    if(!d)throw Error('no SCP-714 door');
    const c=g.layout.get(q.S.colOf(d.p.x),q.S.rowOf(d.p.z)),cx=q.S.worldX(c.c),cz=q.S.worldZ(c.r);
    let ix=(cx-d.p.x),iz=(cz-d.p.z);
    const horizontal=!!c.open.e;
    if(horizontal)ix=0;else iz=0;
    const n=Math.hypot(ix,iz);ix/=n;iz/=n;
    const slot=[d.p.x+.83*ix,d.p.z+.83*iz];
    const it=w.interact.find(it=>it.hint().includes('刷卡 · SCP-714'));
    const loot=d.loot.find(l=>l.id==='scp714'),read=()=>w.pickups.find(p=>p.id===loot.id&&Math.abs(p.x-loot.x)<.01&&Math.abs(p.z-loot.z)<.01);
    g.inv.slots.fill(null);place(...slot,0);const denied=q.use(it);
    if(g.side714)throw Error('unkeyed access unexpectedly opened');
    face(loot.x,loot.z);key('KeyW',true);tick(.8);key('KeyW',false);q.enter();
    if(read().taken||g.inv.slots.includes('scp714'))throw Error('unkeyed loot accessible');
    const blocked=q.pos();
    g.inv.add('keycard3');place(...slot,0);const allow=q.use(it);
    if(!g.side714)throw Error('keycard aperture failed: '+allow);
    if(!walk(loot.x+.63*ix,loot.z+.63*iz))throw Error('opened aperture physical path failed');
    face(loot.x,loot.z);q.enter();
    if(!read().taken||!g.inv.slots.includes('scp714'))throw Error('could not obtain item: '+document.getElementById('hint').textContent);
    return {room:[c.c,c.r],denied,allow,blocked,inside:q.pos(),item:'scp714',card:3};
   """)
   shot('02-item-chamber-l3')
   return a
  case('LCZ no-card door denial, collision, L3 authorization and actual pickup',ring)
  def maintenance():
   a=ev("""
    const {S,g,w,place,walk,tick}=q;
    const f=w.rooms.tunnelgate,pt=f.toWorld(2.6,2.6);
    const it=w.interact.find(i=>(i.area||'facility')==='facility'&&Math.hypot(i.x-pt.x,i.z-pt.z)<.03);
    if(!it)throw Error('missing physical HCZ elevator');
    g.inv.slots.fill(null);g.inv.add('keycard4');g.tunnelCode=true;g.power=true;g.sealed008=false;
    const near=f.toWorld(2.6,1.4);
    place(near.x,near.z,0);const src=q.use(it);tick(1.5);
    if(g.area!=='maintenance'||g.transition)throw Error('entry did not work '+src+' '+g.transition);
    const m=S.planR6Maintenance(g.seed),way=(target)=>{
      const [x,z]=q.pos(), start=m.cells.find(c=>c.x===Math.round((x+420)/4)&&c.z===Math.round((z+430)/4));
      const list=[start],p=new Map([[start,null]]);
      for(let i=0;i<list.length;i++){const c=list[i];
       [[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dz],d)=>{if(c.open[d]){
        const next=m.cells.find(v=>v.x===c.x+dx&&v.z===c.z+dz);
        if(!p.has(next)){p.set(next,c);list.push(next);}
       }});
      }
      const path=[];for(let e=target;e;e=p.get(e))path.unshift(e);
      for(let c of path)if(!walk(-420+c.x*4,-430+c.z*4))throw Error('maze movement blocked at '+[c.x,c.z]);
      return path.length;
    };
    const inside=(prefix)=>w.interact.find(i=>i.area==='maintenance'&&i.hint().includes(prefix));
    const cellsToGenerator=way(m.generator), gen=inside('启动维护层发电机');
    if(!gen)throw Error('generator not installed');
    q.use(gen);if(!g.maintenancePowered)throw Error('generator input failed');
    const cellsToExit=way(m.exit), deny=inside('关闭 SCP-008');
    if(!deny)throw Error('exit has no 008 lock hint');
    q.use(deny);tick(1.5);if(g.area!=='maintenance'||g.transition)throw Error('008 interlock bypassed');
    const cellsToReturn=way(m.start),back=inside('返回重收容区');
    if(!back)throw Error('no HCZ return inside');
    q.use(back);tick(1.5);if(g.area!=='facility'||q.cell()!==f.cell)throw Error('walked return to HCZ failed');
    return {src,cellsToGenerator,cellsToExit,cellsToReturn,deny:deny.hint(),back:back.hint(),end:q.pos()};
   """)
   shot('03-back-from-maintenance')
   return a
  case('Maintenance real lift, maze walk, generator, 008 lock and HCZ return',maintenance)
  def touch_keypad():
   m=b.new_page(viewport={'width':640,'height':400},is_mobile=True,has_touch=True)
   m.on('pageerror',lambda e:errors.append(str(e)))
   m.add_init_script('window.requestAnimationFrame=()=>0')
   m.goto(url+'/?seed=DEAD-CIRCUIT-06');m.locator('#qualityInput').select_option('low');m.locator('#startBtn').tap(force=True)
   m.wait_for_function("SCP.game.state==='play'",timeout=45000,polling=100);m.evaluate(JS)
   m.evaluate("""()=>{
    const {g,w,place,S}=q,d=w.r6SideDoors.find(d=>d.flag==='sideHarp'),it=w.interact.find(i=>i.hint().includes('Harp 办公室键盘'));
    if(!d||!it)throw Error('Harp not generated');
    const c=g.layout.get(S.colOf(d.p.x),S.rowOf(d.p.z)),horizontal=c.open.e&&c.open.w;
    const cx=S.worldX(c.c),cz=S.worldZ(c.r),dx=horizontal?0:Math.sign(d.p.x-cx),dz=horizontal?Math.sign(d.p.z-cz):0;
    const x=it.x-dx*.86,z=it.z-dz*.86;place(x,z,Math.atan2(x-it.x,z-it.z));
   }""")
   m.locator('#tInteract').tap(force=True);m.locator('#termTitle').wait_for()
   def typecode(code):
    for digit in code:m.get_by_role('button',name=digit,exact=True).tap(force=True)
    m.get_by_role('button',name='确认',exact=True).tap(force=True)
   typecode('0000')
   assert m.evaluate("!q.g.sideHarp && termLog.textContent.includes('代码不匹配')")
   m.evaluate('q.render()');m.screenshot(path=str(out/'04-touch-harp-wrong-code.png'))
   typecode('7816')
   assert m.evaluate("q.g.sideHarp && term.classList.contains('hidden')")
   m.evaluate('q.render()');m.screenshot(path=str(out/'05-touch-harp-open.png'))
   m.close();return {'device':'simulated touch 640×400','wrong':'denied visibly','correct':'unlocked through visible buttons'}
  case('Harp wrong/correct office codes through real touch controls',touch_keypad)
  assert not errors,errors
  b.close()
 (out/'expansion-results.json').write_text(json.dumps({'fixture':True,'results':results,'pageErrors':errors},ensure_ascii=False,indent=2))
 assert all(r['passed'] for r in results.values()),'one or more expansion failures'

if __name__=='__main__': main()
