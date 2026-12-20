"""Production browser scene/geometry fixtures, not gameplay progression."""
import base64,json,os,pathlib,sys
from playwright.sync_api import sync_playwright
from r6_compare import serve
out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'], args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':760,'height':475});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('requestAnimationFrame=()=>0')
 p.goto(serve(sys.argv[1])+'/?seed=hall-r6%3A29');p.locator('#qualityInput').select_option('low');p.locator('#startBtn').click(force=True)
 p.wait_for_function("SCP.game.state==='play'",timeout=120000,polling=100)
 data=p.evaluate('''() => {
  const S=SCP,g=S.game,w=g.world,cells=[...g.layout.cells.values()].filter(c=>c.hallType);
  const passable=[], names={};
  for(const c of cells){
   names[c.hallType]=(names[c.hallType]||0)+1;
   const checks=[];
   for(const [name,d] of Object.entries(S.DIRS)) if(c.open[name]){
    const door=c.doors[name], old=door?.amount;
    if(door)door.amount=1;
    const cx=S.worldX(c.c),cz=S.worldZ(c.r);
    checks.push([name,[0,1,2,3,3.9].every(t=>w.isWalkable(cx+d.dc*t,cz-d.dr*t,.36))]);
    if(door)door.amount=old;
   }
   passable.push([c.hallType,c.c,c.r,checks]);
  }
  window.hallShot=id=>{
   const c=cells.find(c=>c.hallType===id); if(!c)return false;
   const dir=Object.entries(S.DIRS).find(([name])=>c.open[name])[1];
   const x=S.worldX(c.c)+dir.dc*2.7,z=S.worldZ(c.r)-dir.dr*2.7,yaw=Math.atan2(dir.dc,-dir.dr);
   g.area='facility';g.world.cullTiles?.();
   g.camera.position.set(x,1.64,z);g.camera.rotation.set(-.23,yaw,0,'YXZ');g.camera.updateMatrixWorld();
   if(g.plight)g.plight.position.set(x,2,z);
   g.world.cullTiles?.();g.renderer.render(g.scene,g.camera);
   return g.renderer.domElement.toDataURL('image/png').split(',')[1];
  };
  const bits={};
  const stage=w.events.find(e=>e.type==='hallElevatorGuard'),duck=w.events.find(e=>e.type==='hallPitDuck');
  if(stage&&duck){
   g.area='facility';g.player.x=S.worldX(stage.cell.c);g.player.z=S.worldZ(stage.cell.r);
   S.tickR6Halls(g,.25);bits.elevatorApproach=stage.phase===1&&stage.guard.visible;
   for(let j=0;j<508;j++)S.tickR6Halls(g,.025);
   bits.elevatorSealedAndDone=stage.done&&stage.phase===4&&!stage.guard.visible;
   g.player.x=S.worldX(duck.cell.c);g.player.z=S.worldZ(duck.cell.r);
   S.tickR6Halls(g,.25);bits.pitDuckApproach=duck.phase===1&&duck.actor.visible;
   for(let j=0;j<120;j++)S.tickR6Halls(g,.025);
   bits.pitDuckLeaves=duck.done&&!duck.actor.visible;
  }
  const cabinet=w.interact.find(v=>v.hint().includes('夜视维护柜'));
  if(cabinet){
   cabinet.action();bits.card3Needed=!g.inv.slots.includes('nvg');
   g.inv.add('keycard3');cabinet.action();cabinet.action();
   bits.cabinetSinglePickup=g.inv.slots.filter(x=>x==='nvg').length===1;
  }
  return {names,passable,bits,interlocks:w.r6DoorPairs?.length||0};
 }''')
 bad=[[id,c,r,o] for id,c,r,o in data['passable'] if not all(x[1] for x in o)]
 print(json.dumps({'counts':data['names'],'passages':sum(len(x[-1]) for x in data['passable']),'interlocks':data['interlocks'],'blocked':bad,'fixtures':data['bits']},ensure_ascii=False),flush=True)
 for n in ['lockroom','room2elevator','room3pit','room3tunnel','room3offices']:
  frame=p.evaluate('id=>window.hallShot(id)',n)
  if frame:(out/('hall-'+n+'.png')).write_bytes(base64.b64decode(frame))
 assert len(data['names'])>=9 and not bad and not errors and len(data['bits'])==6 and all(data['bits'].values())
 b.close()
