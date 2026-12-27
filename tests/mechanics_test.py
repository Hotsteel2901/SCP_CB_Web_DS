"""Supplemental encounter, controls and bounded rendering test on the actual game page."""
import json, os, pathlib
from playwright.sync_api import sync_playwright
from r6_compare import serve
root=pathlib.Path(os.getenv('SCP_QA','qa-output'));root.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':880,'height':540})
 errors=[]; p.on('pageerror', lambda e: (errors.append(str(e)), print('BROWSER ERROR:',e,flush=True)))
 p.add_init_script("window.requestAnimationFrame=()=>0;")
 p.goto((os.getenv('SCP_URL') or serve(pathlib.Path(__file__).resolve().parent.parent))+'/?seed=MECH-096&diff=euclid')
 p.locator('#qualityInput').select_option('minimal')
 p.locator('#startBtn').click(force=True);p.wait_for_function("SCP.game.state==='play'",timeout=75000,polling=125)
 checks=p.evaluate("""()=>{
    const g=SCP.game,C=SCP,R={};
    g.world.intake.open=true;g.enterChamber();
    g.notarget=true;for(let i=0;i<260;i++)g._tick(.10);
    const n=g.npcs.p173; n.active=true;n.x=g.player.x;n.z=g.player.z-1.9;g.player.yaw=0;g.player.pitch=0;g.blinking=false;g._tick(.005);
    R['173 watched freeze']=g.canSee173();
    g.doBlink(.32);R['173 suppressed visibility during blink']=!g.canSee173();
    n.active=false;g.notarget=false;g.npcs.p106.disabled=true;
    const door=g.layout.get(4,0).doors.n;
    g.setDoor(door,false,true);for(let i=0;i<16;i++)g._tick(.1);
    g.player.x=door.x;g.player.z=door.z+1.0;
    n.x=door.x;n.z=door.z-1.0;g.player.yaw=0;g.blinking=false;g._tick(.005);
    R['173 occluded by closed door']=!g.canSee173()&&!g.canSeePoint(n.x,n.z);
    g.setDoor(door,true,true);for(let i=0;i<16;i++)g._tick(.1);
    R['door aperture restores line of sight']=g.canSeePoint(n.x,n.z);
    const e=g.npcs.extra.p939[0], plan=SCP.storage939Plan;
    const nest=plan.at(3,0),target=plan.at(1,0);
    Object.assign(e,nest,{state:'patrol',target:null});Object.assign(g.player,target);
    g.playerMotion='walk';e.update(.1);
    R['939 never follows player on the surface']=!e.mesh.visible&&e.state==='patrol';
    g.area='storage939';e.update(.1);
    R['939 hears walking through connected geometry']=e.state==='chase';
    g.playerMotion='still';e.update(.1);
    R['939 stops tracking live coordinates when still']=e.state==='investigate'||e.state==='patrol';
    e.lastHeardTTL=.05;g.playerMotion='still';e.update(.2);
    R['939 falls back after sound memory expires']=e.state==='patrol';
    g.area='facility';e.update(.01);
    g.npcs.p106.disabled=false;g.notarget=true;
    const rc=g.world.rooms.chamber106;g.player.x=rc.cx+2.55;g.player.z=rc.cz+2.6;
    g.placeFemur();R['106 refuses inactive sound transmission']=!g.recallBait;
    g.audio106=true;g.placeFemur();g.recall106();R['106 requires detected presence']=!g.contained106;
    for(let i=0;i<360;i++)g.updateRecall(.1);R['106 raised platform spoils the lure']=!g.contained106&&!g.recallBait&&g.npcs.p106.state==='chase';
    g.magnets106=false;g.placeFemur();g.audio106=false;const paused=g.recallTimer;g.updateRecall(5);R['106 broadcast off pauses sequence']=g.recallTimer===paused;g.audio106=true;
    for(let i=0;i<360;i++)g.updateRecall(.1);
    R['106 approaches recall platform']=g.npcs.p106.state==='recall'&&g.recallWindow>0;
    g.magnets106=true;for(let i=0;i<102;i++)g.updateRecall(.1);
    R['106 containment completion sets A2 condition']=g.contained106&&C.progress.branch(g,'A')==='A2';
    g.notarget=false;
    R['Euclid cannot save away from terminal']=!C.progress.canSave(g,false);
    const save=g.world.saveStations[0];g.player.x=save.x;g.player.z=save.z;
    R['Euclid can save beside marked terminal']=C.progress.canSave(g,false)&&C.checkpoint.write(g,false);
    g.difficulty='keter';g.keter=true;
    R['Keter normal save blocked, quit-save permitted']=!C.checkpoint.write(g,false)&&C.checkpoint.write(g,true);
    g.difficulty='euclid';g.keter=false;
    g.inv.add('mask1499');const idx=g.inv.slots.indexOf('mask1499'),pos=[g.player.x,g.player.z];
    const count=g.scene.children.length;
    g.useItemAt(idx);const group1=g.odimMesh, added=g.scene.children.length-count;
    const travel=g.area==='odim';
    g.useItemAt(idx);
    const returnOK=g.area==='facility'&&g.player.x===pos[0]&&g.player.z===pos[1]&&group1.every(o=>!o.visible);
    g.useItemAt(idx);R['1499 returns to exact departure and reuses original models']=travel&&returnOK&&added===4&&g.odimMesh===group1;
    g._tick(.05);g.renderer.render(g.scene,g.camera);
    return R;
 }""")
 p.screenshot(path=str(root/'07-1499.png'),timeout=75000)
 rendered=p.evaluate("""()=>{const g=SCP.game;return {calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,lights:g.scene.children.filter(x=>x.isLight).length,fixtures:g.world.lights.length};}""")
 print(json.dumps({'mechanics':checks,'render_one_frame':rendered},ensure_ascii=False,indent=2),flush=True)
 assert not errors, errors
 assert all(checks.values()),[k for k,v in checks.items() if not v]
 b.close()
