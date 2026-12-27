"""Inspect production assets and input preferences without advancing a game."""
import os,sys,pathlib,json
from playwright.sync_api import sync_playwright
from r6_compare import serve
root=sys.argv[1] if len(sys.argv)>1 else '.'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--disable-gpu'])
    p=b.new_page(viewport={'width':1280,'height':800})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(serve(root))
    p.locator('#bindings summary').click()
    p.locator('#keyList button').first.click()
    p.keyboard.press('s')
    p.locator('#toggleRun').check()
    p.locator('#contrast').check()
    p.locator('#largeType').check()
    p.locator('#captions').uncheck()
    p.locator('#volInput').press('Home')
    p.reload()
    assert p.locator('#toggleRun').is_checked()
    assert p.evaluate("document.body.matches('.contrast.large-type') && subtitle.hidden")
    assert p.locator('#pause button[aria-pressed]').count()==int(p.evaluate('document.fullscreenEnabled'))
    assert 'KeyS' in p.locator('#keyList button').first.text_content()
    assert 'KeyW' in p.locator('#keyList button').nth(1).text_content()
    assert p.evaluate('SCP.game.volume===0')
    data=p.evaluate("""()=>{
      const C=SCP.characters, result={},scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera();
      const count=g=>{
        let n=0;
        g.traverse(m=>{if(m.isMesh&&m.name!=='contact-shadow'){
          const geo=m.geometry;
          n+=(geo.index||geo.attributes.position).count/3;
          if(!geo.attributes.position.array.every(Number.isFinite))throw Error('invalid vertex');
        }});
        return n;
      };
      for(const id of C.ids){
        const g=C.create(id);
        scene.add(g);
        const numbers=[];
        for(const d of [0,12,30,0]){
          cam.position.z=d;
          C.updateDetail(cam,'high');
          numbers.push(count(g));
        }
        scene.remove(g);
        if(numbers.pop()!==numbers[0])throw Error('failed to restore '+id);
        result[id]=numbers;
      }
      const levels=[];
      for(const option of qualityInput.options){
        let ratio=0;
        SCP.fx.applyQuality({setPixelRatio:v=>ratio=v},null,scene,option.value);
        levels.push(ratio);
      }
      return {actors:result,ratios:levels,items:Object.keys(SCP.ITEMS)};
    }""")
    assert not errors,errors
    assert len(data['actors'])==23
    assert len(set(data['ratios']))==5
    for name,(a,b1,c) in data['actors'].items():
        assert a>b1>c>0,(name,a,b1,c)
    print(json.dumps(data,ensure_ascii=False,indent=2))
    b.close()
