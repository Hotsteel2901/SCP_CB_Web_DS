"""Standalone before/after atlas driven by the same generators as gameplay."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
scripts='\n'.join((root/'js'/f'{name}.js').read_text() for name in ['util','layout','r6-side-rooms','r6-hall-rooms'])
Path(sys.argv[1]).write_text("""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>R9 · 地图对照</title>
<style>
body{background:#0d1215;color:#e6ebed;font:15px system-ui;margin:3vw auto;width:min(94%,1150px)}
h1{font-size:24px}p{line-height:1.65;color:#b2c4ca}main{display:grid;grid-template-columns:1fr 1fr;gap:2vw}
section{background:#141d22;padding:12px;border-top:2px solid #66988d}input,button{font:inherit;color:inherit;background:#1a282e;padding:8px;border:1px solid #51656d}
button{cursor:pointer}canvas{width:100%;display:block}h2{font-size:16px;margin:0 0 12px}
@media(max-width:680px){main{display:block}section{margin:18px 0}}
</style>
<h1>设施路线对照图</h1>
<form><label>种子 <input value="R9-557" maxlength="128" size="16"></label> <button>生成两版地图</button></form>
<p>从底部的 173 室出发。青绿、赭黄、蓝色依次为轻收容区、重收容区和入口区。红圈标出 1048-A 的候选走廊，虚线框标出毒气和 096 走廊。此图展示完整布局，包含探索剧透。</p>
<main><section><h2></h2><canvas></canvas></section><section><h2></h2><canvas></canvas></section></main>
<p>S 仓库 · T 测试间 · CCTV 监控室 · B1 货梯 · CP 检查点 · PWR 配电 · SEC 安保 · A / B 出口</p>
<script>"""+scripts+"""
const S=window.SCP;
function draw(section,revision){
 const L=S.genLayout(document.querySelector('input').value||'R9-557',revision);
 const cells=[...L.cells.values()],xs=cells.map(c=>c.c),origin=(Math.min(...xs)+Math.max(...xs))/2;
 const loops=cells.reduce((v,c)=>v+Number(c.open.n)+Number(c.open.e),1)-cells.length;
 section.querySelector('h2').textContent=(revision===9?'新版 R9':'旧版 R8')+'　'+cells.length+' 格 · '+loops+' 条独立环路';
 const cv=section.querySelector('canvas');cv.width=1120;cv.height=1680;const ctx=cv.getContext('2d');
 const step=67,x=c=>560+(c.c-origin)*step,y=c=>68+(23-c.r)*step;
 ctx.lineWidth=10;ctx.strokeStyle='#93aab0';
 for(const c of cells)for(const d of ['n','e'])if(c.open[d]){
   ctx.beginPath();ctx.moveTo(x(c),y(c));ctx.lineTo(x(c)+S.DIRS[d].dc*step,y(c)-S.DIRS[d].dr*step);ctx.stroke();
 }
 const labels={storage:'S',testroom:'T',room914:'914',surveillance:'CCTV',gasCorridor:'GAS',storage939:'B1',chamber173:'173',chamber106:'106',corridor096:'096',eleccenter:'PWR',gateaentrance:'A',gateB:'B',sroom:'SEC',checkpoint:'CP',nuke:'⚛'};
 for(const c of cells){
   const size=c.special?50:31,u=x(c),v=y(c),type=c.special?.type;
   ctx.fillStyle=({LCZ:'#266356',HCZ:'#88582b',EZ:'#346084'})[c.zone]||'#676169';
   ctx.fillRect(u-size/2,v-size/2,size,size);
   ctx.fillStyle='#fff';ctx.font='bold 23px monospace';ctx.textAlign='center';ctx.fillText(labels[type]||type?.match(/^room([0-9]+)/)?.[1]||'',u,v+8,46);
   if(c.bypass){ctx.beginPath();ctx.strokeStyle='#ff6e69';ctx.lineWidth=6;ctx.arc(u,v,26,0,7);ctx.stroke()}
   if(c.hazardRoute){ctx.strokeStyle='#ffd295';ctx.lineWidth=4;ctx.setLineDash([7,5]);ctx.strokeRect(u-27,v-27,54,54);ctx.setLineDash([])}
 }
}
function render(){document.querySelectorAll('section').forEach((section,i)=>draw(section,i?9:6))}
document.querySelector('form').onsubmit=e=>{e.preventDefault();render()};render();
</script>""")
