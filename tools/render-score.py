"""Offline-render the built-in WebAudio score to stereo PCM WAV (Chromium + Playwright)."""
import base64, os, pathlib, sys, wave
from playwright.sync_api import sync_playwright
target=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'audio-render/music')
target.mkdir(parents=True,exist_ok=True)
srv=os.getenv('SCP_URL','http://127.0.0.1:8697')
sr=32000
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
    p=b.new_page()
    p.goto(srv)
    clips=p.evaluate("Object.entries(SCP.music.CUES).map(([key,v])=>[key,v.name])")
    for i,(key,title) in enumerate(clips,1):
        size=p.evaluate("""async ([key,rate])=>{
          const out=await SCP.music.renderCue(key,4,rate);
          const buf=new Int16Array(out.length*2),l=out.getChannelData(0),r=out.getChannelData(1);
          for(let i=0;i<out.length;i++){buf[i*2]=Math.round(Math.max(-1,Math.min(1,l[i]))*32767);buf[i*2+1]=Math.round(Math.max(-1,Math.min(1,r[i]))*32767);}
          window.__wav=new Uint8Array(buf.buffer);
          return __wav.length;
        }""",[key,sr])
        label=title.replace('/','-').replace(' ','-')
        filename=target/(f'{i:02d}-{label}.wav')
        with wave.open(str(filename),'wb') as w:
            w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr)
            for start in range(0,size,196608):
                chunk=p.evaluate("""j=>{let s='';for(let i=j;i<Math.min(j+196608,__wav.length);i+=16384)s+=String.fromCharCode(...__wav.subarray(i,Math.min(i+16384,j+196608)));return btoa(s)}""",start)
                w.writeframesraw(base64.b64decode(chunk))
        print(key,filename.name,round(size/4/sr,2),flush=True)
    b.close()
