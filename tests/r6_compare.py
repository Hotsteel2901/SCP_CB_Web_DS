"""Production R5/R6, aligned R5 checkpoint; encounter placements ARE fixtures, not a playthrough."""
import argparse,contextlib,json,math,os,pathlib,threading,functools,http.server
from playwright.sync_api import sync_playwright
def serve(folder):
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
 s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(folder)))
 threading.Thread(target=s.serve_forever,daemon=True).start();return 'http://127.0.0.1:'+str(s.server_port)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('base');ap.add_argument('after');ap.add_argument('out');a=ap.parse_args()
 out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True);records=[];coords=None;raw=None
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  for label,path in [('R5',a.base),('R6',a.after)]:
   p=b.new_page(viewport={'width':640,'height':400});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   p.add_init_script("window.requestAnimationFrame=()=>0;")
   p.goto(serve(path)+'/?seed=DOOR-173-R6');p.locator('#qualityInput').select_option('low')
   if raw:
    p.evaluate('s=>localStorage.setItem(SCP.checkpoint.key,s)',raw);p.reload()
   p.locator('#loadBtn' if raw else '#startBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'",timeout=120000,polling=100)
   if not raw:
    raw=p.evaluate("""()=>{const g=SCP.game;g.world.intake.open=true;g.enterChamber();g.notarget=true;for(let i=0;i<265;i++)g._tick(.1);g.notarget=false;g.npcs.p173.active=false;if(!SCP.checkpoint.write(g,false))throw Error('no save');return localStorage.getItem(SCP.checkpoint.key)}""")
   data=p.evaluate("""([label,coords])=>{
    const S=SCP,g=S.game,n=g.npcs.p173,L=g.layout,w=g.world,xy=c=>[S.worldX(c.c),S.worldZ(c.r)];
    g.god=true;g.notarget=false;g.introLock173=false;g.introSteps=[];n.active=true;
    const place=(nx,nz,px,pz,yaw)=>{g.player.x=px;g.player.z=pz;g.player.yaw=yaw;g.player.pitch=0;g.blinking=false;g.blink=1;g.camera.position.set(px,1.62,pz);g.camera.rotation.set(0,yaw,0,'YXZ');g.camera.updateMatrixWorld();n.x=nx;n.z=nz;n.route=null;n.routeTime=0;n.routeTo='';n.hasLastSeen=false;n.reloc=1;n.moving=false;};
    const simulate=(sec)=>{let travel=0;for(let t=0;t<sec;t+=.025){const x=n.x,z=n.z;g.npcs.update173(.025);travel+=Math.hypot(n.x-x,n.z-z);}return travel;};
    const set=(d,on)=>{d.open=on;d.amount=on?1:0;w.updateDoor(d);};
    for(const d of L.doors)set(d,true);
    let report;
    for(const d of L.doors){
      if(coords&&d.id!==coords)continue;
      if(d.level||d.checkpoint||d.locked)continue;set(d,false);
      const c=L.get(d.c,d.r),dir=S.DIRS[d.side],next=L.get(c.c+dir.dc,c.r+dir.dr);
      const alt=S.findPath(L,c,next,o=>o.amount>=.7);
      if(alt&&alt.length>=4&&alt.length<=19){
        const a=xy(c),bb=xy(next);place(...a,...bb,Math.atan2(bb[0]-a[0],bb[1]-a[1])+Math.PI);
        const initialLOS=g.canSeePoint(n.x,n.z),distance=simulate(2.5);
        if(coords||(!initialLOS&&distance>1.2)){report={door:d.id,level:d.level,open:d.open,room:[c.c,c.r],playerRoom:[next.c,next.r],alt:alt.length-1,initialLOS,distance,start:a,end:[n.x,n.z]};break;}
      }set(d,true);
    }
    if(!report)throw Error('no reproducer');
    const door=L.get(4,0).doors.n;set(door,false);place(door.x,door.z+2,door.x,door.z-2,0);
    const closedLOS=g.canSeePoint(n.x,n.z),closedTravel=simulate(.1);
    set(door,true);const openLOS=g.canSeePoint(n.x,n.z),openTravel=simulate(.05);
    place(0,-1,0,2,0);const looked=g.canSee173(),watchTravel=simulate(.1);g.blinking=true;const blinkTravel=simulate(.05);
    place(0,-1,0,2,Math.PI);const awayTravel=simulate(.05);
    const farRoom=w.rooms.lobby;place(0,0,farRoom.cx,farRoom.cz,0);const farStart=[n.x,n.z],farTravel=simulate(90),farEnd=[n.x,n.z];
    // Performance: common legacy layout, exact same low-quality camera and renderer. GL finish includes GPU completion.
    place(0,-1,0,2,0);g.notarget=true;n.active=false;g._tick(.025);
    const gl=g.renderer.getContext(),frames=[];
    for(let i=0;i<18;i++){const t=performance.now();w.cullTiles?.();g.renderer.render(g.scene,g.camera);gl.finish();if(i>=4)frames.push(performance.now()-t);}
    const cost=[];for(let j=0;j<11;j++){const t=performance.now();for(let i=0;i<10000;i++)w.collidersNear((i%11)*.06,(i%7)*.08,'facility');cost.push(performance.now()-t);}
    return {label,seed:g.seed,layout:L.version||5,doorDetour:report,closedLOS,closedTravel,openLOS,openTravel,looked,watchTravel,blinkTravel,awayTravel,farStart,farEnd,farPlayer:[farRoom.cx,farRoom.cz],farTravel,frames,colliderMs10k:cost,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,ratio:g.renderer.getPixelRatio()};
   }""",[label,coords])
   coords=data['doorDetour']['door'];data['errors']=errs;records.append(data);p.screenshot(path=str(out/(label+'-aligned-chamber.png')))
   # Separate player-eye screenshot of the exact shut-door fixture. Caption is QA metadata, not part of the game.
   p.evaluate('''a=>{const g=SCP.game,j=a.doorDetour,n=g.npcs.p173,d=g.layout.doors[j.door],x=SCP.worldX(j.playerRoom[0]),z=SCP.worldZ(j.playerRoom[1]);d.open=false;d.amount=0;g.world.updateDoor(d);n.mesh.position.set(j.end[0],0,j.end[1]);g.player.x=x;g.player.z=z;g.player.yaw=Math.atan2(x-d.x,z-d.z);g.player.pitch=0;g.camera.position.set(x,1.62,z);g.camera.rotation.set(0,g.player.yaw,0,'YXZ');g.camera.updateMatrixWorld();g.world.cullTiles?.();g.renderer.render(g.scene,g.camera);const cap=document.createElement('div');cap.style.cssText='position:fixed;top:6px;left:6px;z-index:9999;background:#101214df;color:#fff;font:12px/1.5 monospace;padding:6px';cap.innerText=a.label+' / '+a.seed+'   door #'+j.door+' CLOSED'+String.fromCharCode(10)+'player '+x+','+z+' | alternate edges '+j.alt+' | initial LOS '+j.initialLOS+String.fromCharCode(10)+'173 path length in 2.5s: '+j.distance.toFixed(3);document.body.append(cap)}''',data)
   p.screenshot(path=str(out/(label+'-door-9.png')));p.close()
   print(json.dumps(data,ensure_ascii=False),flush=True)
  b.close()
 (out/'r6-compare.json').write_text(json.dumps(records,indent=2));v=records[-1]
 assert records[0]['doorDetour']['distance']>1 and v['doorDetour']['distance']<.01
 assert not v['closedLOS'] and v['closedTravel']<.01 and v['openLOS'] and v['openTravel']>.1
 assert v['looked'] and v['watchTravel']<.01 and v['awayTravel']>.1 and v['blinkTravel']>.1 and v['farTravel']<.01
 assert all(not v['errors'] for v in records)
if __name__=='__main__':main()
