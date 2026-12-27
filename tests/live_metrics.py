"""Real RAF smoke benchmark. No teleport, time stepping or console commands."""
import json, os, pathlib, sys, time
from playwright.sync_api import sync_playwright
from r6_compare import serve
out = pathlib.Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info'])
    page=browser.new_page(viewport={'width':640,'height':400})
    page.set_default_timeout(120000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(serve(sys.argv[1])+'/?seed=R6-LIVE')
    page.locator('#qualityInput').select_option('minimal')
    page.locator('#bindings summary').click()
    page.locator('#keyList button').first.click()
    page.keyboard.press('ArrowUp')
    page.locator('#toggleRun').check()
    page.locator('#bindings summary').click()
    start=time.monotonic()
    page.locator('#startBtn').click()
    page.wait_for_function("SCP.game.state==='play'&&SCP.game.pointerLocked",polling=100)
    startup=time.monotonic()-start
    page.wait_for_function("SCP.game.frameStats.read()?.count>=10",polling=120)
    read="""()=>{const g=SCP.game,r=g.renderer,gl=r.getContext();
      return {time:g.time,stats:g.frameStats.read(),memory:performance.memory?.usedJSHeapSize,
        gl:r.info.memory,draws:r.info.render.calls,triangles:r.info.render.triangles,
        width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
        z:g.player.z,area:g.area,audio:SCP.audio.ctx.state};}"""
    before=page.evaluate(read)
    page.keyboard.press('Shift')
    page.keyboard.down('ArrowUp')
    page.wait_for_function('z=>SCP.game.player.z<z-.4',arg=before['z'],polling=100)
    page.keyboard.up('ArrowUp')
    page.keyboard.press('Shift')
    page.wait_for_function('SCP.game.frameStats.read().count>=120',polling=200,timeout=240000)
    after=page.evaluate(read)
    page.wait_for_function('SCP.game.frameStats.read().count===300 && SCP.game.time>34',
        polling=250,timeout=240000)
    warm=page.evaluate(read)
    scene=page.evaluate("""()=>{
        const g=SCP.game, geometries=new Set(), materials=new Set();
        let instances=0;
        g.scene.traverse(o=>{
          if(!o.isMesh)return;
          instances++;
          geometries.add(o.geometry);
          materials.add(o.material);
        });
        const doors=g.layout.doors;
        return {seed:g.seed, meshes:instances,geometryObjects:geometries.size,
                materialObjects:materials.size,doorCount:doors.length,
                doorGeometries:new Set(doors.map(d=>d.p1.geometry)).size,
                doorMaterials:new Set(doors.map(d=>d.p1.material)).size};
    }""")
    assert scene['doorGeometries']==1 and scene['doorMaterials']<=2
    page.keyboard.press('Escape')
    page.wait_for_function('SCP.audio.isPaused()',polling=100)
    frozen=page.evaluate('SCP.game.time')
    page.wait_for_timeout(500)
    assert page.evaluate('SCP.game.time')==frozen
    result=dict(browser=browser.version, startupSeconds=startup,before=before,after=after,warm=warm,scene=scene,errors=errors)
    print(json.dumps(result,indent=2),flush=True)
    (out/'metrics.json').write_text(json.dumps(result,indent=2))
    assert not errors and after['audio']=='running'
    browser.close()
