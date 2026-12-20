"""Production browser, instrumented HCZ readiness fixture then ordinary input in maintenance."""
import base64,json,os,pathlib,sys
from playwright.sync_api import sync_playwright
from r6_compare import serve
dist,out=sys.argv[1:3]
out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':760,'height':475});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("window.requestAnimationFrame=()=>0;");p.goto(serve(dist)+'/?seed=R6-MAINT-PLAY')
 p.locator('#qualityInput').select_option('low');p.locator('#startBtn').click(force=True)
 p.wait_for_function("SCP.game.state==='play'",timeout=120000,polling=100)
 p.evaluate("""()=>{const g=SCP.game;g.world.intake.open=true;g.enterChamber();g.introSteps=[];g.breach=true;g.tunnelCode=true;g.power=true;g.sealed008=true;g.inv.add('keycard4');g.notarget=true;
   const r=g.world.rooms.tunnelgate;Object.assign(g.player,r.toWorld(1.5,2.6));g._tick(.025);}""")
 p.evaluate(pathlib.Path(__file__).with_name('r6_pilot.js').read_text())
 frame=p.evaluate("""()=>{const g=SCP.game,enter=g.world.interact.find(q=>q.hint().includes('进入维护层'));pilot.use(enter.x,enter.z);pilot.wait(1.25);
   if(g.area!=='maintenance')throw Error('entry failed: '+g.area);
   const loc=SCP.planR6Maintenance(g.seed).start,i=loc.open.findIndex(Boolean),[dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][i];
   pilot.aim(g.player.x+dx*4,g.player.z+dz*4);
   g._tick(.03);g.world.cullTiles();g.renderer.render(g.scene,g.camera);return g.renderer.domElement.toDataURL('image/png');
 }""")
 (out/'maintenance-entry.png').write_bytes(base64.b64decode(frame.split(',',1)[1]))
 result=p.evaluate("""()=>{
   const g=SCP.game,S=SCP,dirs=[[0,-1],[1,0],[0,1],[-1,0]],p=g.player;
   const checks={};
   checks.enter=g.area==='maintenance'&&g.maintenanceView.section.visible;
   const plan=S.planR6Maintenance(g.seed), xy=c=>({x:-420+c.x*4,z:-430+c.z*4}), d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
   const route=(a,z)=>{const queue=[a],prev=new Map([[a,null]]);
     for(let i=0;i<queue.length;i++)queue[i].open.forEach((ok,j)=>{
       if(!ok)return;const c=queue[i],q=plan.cells.find(t=>t.x===c.x+dirs[j][0]&&t.z===c.z+dirs[j][1]);
       if(!prev.has(q)){prev.set(q,c);queue.push(q);}
     });
     const res=[];for(let k=z;k&&k!==a;k=prev.get(k))res.unshift(k);
     for(const c of res){const q=xy(c);pilot.simple(q.x,q.z,.12);}
   };
   const useAt=(c,id)=>{const loc=xy(c),it=g.world.interact.find(o=>o.area==='maintenance'&&d(o,loc)<2&&o.hint().includes(id));if(!it)throw Error('panel '+id);pilot.use(it.x,it.z)};
   const blocked=plan.start.open.findIndex(v=>!v),[dx,dz]=dirs[blocked],zero=xy(plan.start);
   for(let i=0;i<45;i++)pilot.move(zero.x+dx*3,zero.z+dz*3,.035);
   pilot.wait(.02);checks.solid=Math.abs(p.x-zero.x)<1.76&&Math.abs(p.z-zero.z)<1.76;pilot.simple(zero.x,zero.z,.16);
   route(plan.start,plan.exit);useAt(plan.exit,'出口侧电梯断电');checks.unpowered=!g.transition&&g.area==='maintenance';
   route(plan.exit,plan.generator);useAt(plan.generator,'启动维护层发电机');checks.generator=g.maintenancePowered;
   route(plan.generator,plan.exit);useAt(plan.exit,'前往入口区');pilot.wait(1.25);checks.entranceExit=g.area==='facility'&&d(g.world.rooms.lobby.toWorld(0,.7),p)<.2&&!g.maintenanceView.section.visible;
   const ez=g.world.interact.find(q=>q.hint().includes('维护层电梯 → 重收容区'));pilot.use(ez.x,ez.z);
   if(!g.transition){pilot.local(ez.x,ez.z,1.05);pilot.use(ez.x,ez.z);}
   pilot.wait(1.25);checks.reverse=g.area==='maintenance';route(plan.exit,plan.start);useAt(plan.start,'返回重收容区');pilot.wait(1.25);
   checks.heavyExit=g.area==='facility'&&d(g.world.rooms.tunnelgate.toWorld(0,1.1),p)<.2;
   return checks;
 }""")
 print(json.dumps(result,ensure_ascii=False),flush=True)
 assert all(result.values()) and not errors,(result,errors)
 b.close()
