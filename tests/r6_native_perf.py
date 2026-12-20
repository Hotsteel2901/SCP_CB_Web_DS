"""Cold native layouts for the same seed on separate fresh browser contexts. These are instrumented camera fixtures."""
import json,os,pathlib,sys,statistics,time
from playwright.sync_api import sync_playwright
from r6_compare import serve
old,new,out=sys.argv[1:4];out=pathlib.Path(out);out.mkdir(exist_ok=True,parents=True);D=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for label,path in [('R5',old),('R6',new)]:
  p=b.new_page(viewport={'width':640,'height':400});errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.add_init_script('requestAnimationFrame=()=>0;')
  p.goto(serve(path)+'/?seed=DEAD-CIRCUIT-06');p.locator('#qualityInput').select_option('low');t=time.perf_counter();p.locator('#startBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'",timeout=120000,polling=80);startup=time.perf_counter()-t
  d=p.evaluate("""()=>{const g=SCP.game,L=g.layout,w=g.world,S=SCP,gl=g.renderer.getContext(),result={};g.world.intake.open=true;g.enterChamber();g.introSteps=[];g.notarget=true;
  for(const id of ['chamber173','room008','eleccenter']){
    const r=w.rooms[id];g.player.x=r.cx;g.player.z=r.cz+1;g.player.yaw=0;g.player.pitch=0;g._tick(.025);const frames=[];for(let i=0;i<20;i++){
      const start=performance.now();w.cullTiles?.();g.renderer.render(g.scene,g.camera);gl.finish();if(i>=5)frames.push(performance.now()-start);}
    result[id]={calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,frames};
  }return {seed:g.seed,cells:L.cells.size,quality:S.fx.quality,ratio:g.renderer.getPixelRatio(),rooms:result,meshes:g.renderer.info.memory.geometries,textures:g.renderer.info.memory.textures};}""")
  d.update(label=label,startupSeconds=startup,errors=errs);D.append(d);assert not errs
  print(label,'cold seconds',round(startup,2),'cells',d['cells'],[(n,a['calls'],round(statistics.median(a['frames']),2)) for n,a in d['rooms'].items()],flush=True);p.close()
 b.close()
(out/'native-perf.json').write_text(json.dumps(D,indent=2))
