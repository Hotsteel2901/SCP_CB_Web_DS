"""A/B fixed-viewport Chromium WebGL workload counts (not real-device FPS)."""
import json, os
from playwright.sync_api import sync_playwright
urls=[os.environ['SCP_BASE_URL'],os.environ['SCP_URL']]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for index,url in enumerate(urls):
  p=b.new_page(viewport={'width':880,'height':540})
  p.add_init_script("window.requestAnimationFrame=()=>0;")
  p.goto(url+'/?seed=R4-CHECK')
  p.locator('#startBtn').click(force=True)
  p.wait_for_function("SCP.game.state==='play'",timeout=75000,polling=125)
  data=p.evaluate("""(index)=>{
   const g=SCP.game;
   if(index){g.world.intake.open=true;g.enterChamber();}
   const p=g.world.spawn.chamber;g.player.x=p.x;g.player.z=p.z;g.player.yaw=0;g.player.pitch=0;
   g._tick(.0167);g.renderer.render(g.scene,g.camera);
   const r=g.renderer.info.render;
   return {light_count:g.scene.children.filter(o=>o.isLight).length+1,draw_calls:r.calls,triangles:r.triangles,pixel_ratio:g.renderer.getPixelRatio(),textures:g.renderer.info.memory.textures}
  }""",index)
  print(json.dumps(dict(case=['github-baseline','r4'][index],**data)),flush=True)
  p.close()
 b.close()
