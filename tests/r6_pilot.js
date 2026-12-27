// Read the simulated world for planning; write only keyboard/mouse/visible menu inputs.
// No position, flag, door, inventory, AI, collision, health, save or ending setters.
(()=>{
const g=SCP.game,S=SCP,w=g.world,P=g.player;
const notes=[],held=new Set();let travelled=0,shyState=g.npcs.p096.state;
const now=()=>({x:+P.x.toFixed(2),z:+P.z.toFixed(2),area:g.area,time:+g.time.toFixed(1),hp:+g.hp.toFixed(1),zone:g.layout.get(S.colOf(P.x),S.rowOf(P.z))?.zone,items:g.inv.slots.filter(Boolean),dead:g.dead,ending:g.lastEnding});
const log=t=>{const rec={step:t,...now(),metres:+travelled.toFixed(1)};notes.push(rec);console.log('PILOT '+JSON.stringify(rec));};
function key(code,down){dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true}));if(down)held.add(code);else held.delete(code);}
function press(k){key(k,true);key(k,false);}
function reset(){for(const k of [...held])key(k,false);}
function step(dt=.04){const x=P.x,z=P.z;g._tick(dt);const d=Math.hypot(P.x-x,P.z-z);if(d<2)travelled+=d;if(g.npcs.p096.state!==shyState){shyState=g.npcs.p096.state;log('096 '+shyState+' pitch '+P.pitch.toFixed(2)+' range '+Math.hypot(P.x-g.npcs.p096.x,P.z-g.npcs.p096.z).toFixed(2));}if(g.dead)throw Error('dead '+document.querySelector('#deathBody').textContent.slice(0,75)+' '+JSON.stringify(now())+' 173='+g.npcs.p173.x+','+g.npcs.p173.z+' last='+notes.at(-1)?.step);}
function wait(t){reset();while(t>1e-6){step(Math.min(.04,t));t-=.04;}}
function aim(x,z,watch=false){const shy=g.npcs.p096;const pitch=!watch&&g.area==='facility'&&Math.hypot(P.x-shy.x,P.z-shy.z)<25?1.44:0;const desired=Math.atan2(P.x-x,P.z-z),d=Math.atan2(Math.sin(P.yaw-desired),Math.cos(P.yaw-desired));dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(d/g.sens),movementY:Math.round((P.pitch-pitch)/g.sens),bubbles:true}));step(.001);}
function statueVisible(n){return g.canSeeStatueBody?.(n.x,n.z)??g.canSeePoint(n.x,n.z);}
function move(x,z,dt=.035){
 const n0=g.npcs.p173;
 // A player can blink deliberately while the statue is distant or physically screened.
 if(g.area==='facility'&&g.breach&&!g.blinking&&g.blink<.69&&
   (Math.hypot(n0.x-P.x,n0.z-P.z)>15||(Math.hypot(n0.x-P.x,n0.z-P.z)>5&&!statueVisible(n0))))press('Space');
 const f=g.npcs.p106;const sprint=g.area==='facility'&&['rising','chase'].includes(f.state)&&Math.hypot(P.x-f.x,P.z-f.z)<13;
 if(held.has('ShiftLeft')!==sprint)key('ShiftLeft',sprint);
 const T=w.tesla;
 if(g.area==='facility'&&T&&Math.abs(P.x-T.x)<1.8&&Math.abs(P.z-T.z)>1.23&&Math.abs(P.z-T.z)<2.35&&T.state==='charge'){
   reset();wait(Math.max(.02,T.t)+.45);
 }
 const n=g.npcs.p173;let watch=g.area==='facility'&&(g.breach||g.time>24)&&n.active&&Math.hypot(n.x-P.x,n.z-P.z)<15&&statueVisible(n);
 if(watch){aim(n.x,n.z,true);let a=Math.atan2(x-P.x,-(z-P.z))+P.yaw;
  const want=new Set();if(Math.cos(a)>.40)want.add('KeyW');if(Math.cos(a)<-.40)want.add('KeyS');if(Math.sin(a)>.40)want.add('KeyD');if(Math.sin(a)<-.40)want.add('KeyA');
  for(const k of ['KeyW','KeyS','KeyA','KeyD'])if(held.has(k)!==want.has(k))key(k,want.has(k));
 }else{aim(x,z);for(const k of ['KeyS','KeyA','KeyD'])if(held.has(k))key(k,false);if(!held.has('KeyW'))key('KeyW',true);}
 step(dt);
}
function simple(x,z,rad){for(let i=0;i<300;i++){if(g.state==='ending'||Math.hypot(P.x-x,P.z-z)<=rad){reset();return;}move(x,z);}throw Error('movement blocked '+JSON.stringify([x,z,now()]));}
function use(x,z){reset();aim(x,z);press('KeyE');}
function roomOf(x,z){return g.layout.get(S.colOf(x),S.rowOf(z));}
function local(x,z,rad=1.3,face=false,q=.32){
 // .32 m eight-neighbour path inside current/next room, with collision-aware diagonal movement.
 const sx=P.x,sz=P.z,goal=(a,b)=>Math.hypot(a-x,b-z)<=rad&&(!face||S.losClear(g.layout,a,b,x,z,.72));
 if(goal(sx,sz))return;
 const nodes=[[0,0,-1]],seen=new Set(['0,0']);let found=-1;
 const minX=Math.min(sx,x)-4.2,maxX=Math.max(sx,x)+4.2,minZ=Math.min(sz,z)-4.2,maxZ=Math.max(sz,z)+4.2;
 for(let head=0;head<nodes.length&&head<(q>.2?6500:28000);head++){
  const [a,b]=nodes[head];
  for(const [i,j] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const n=a+i,m=b+j,k=n+','+m;if(seen.has(k))continue;seen.add(k);
   const px=sx+n*q,pz=sz+m*q;if(px<minX||px>maxX||pz<minZ||pz>maxZ||!w.isWalkable(px,pz,q>.2?.385:.362))continue;
   if(i&&j&&!w.isWalkable(px-i*q*.5,pz-j*q*.5,q>.2?.385:.362))continue;
   const idx=nodes.push([n,m,head])-1;if(goal(px,pz)){found=idx;break;}
  }if(found>=0)break;
 }
 if(found<0&&q>.2)return local(x,z,rad,face,.16);
 if(found<0)throw Error('local route blocked: '+JSON.stringify({sx,sz,x,z,rad,room:roomOf(sx,sz)?.special}));
 const path=[];for(let i=found;i>0;i=nodes[i][2])path.unshift([sx+nodes[i][0]*q,sz+nodes[i][1]*q]);
 // Walk successive waypoints; no jumps, collision bypass, or position writes.
 for(const [tx,tz] of path){let t=0;while(Math.hypot(P.x-tx,P.z-tz)>.15&&t++<46)move(tx,tz,.018);if(t>=46)throw Error('walk blocked '+JSON.stringify({target:[tx,tz],player:[P.x,P.z],transition:g.transition,area:g.area,n106:[g.npcs.p106.state,g.npcs.p106.x,g.npcs.p106.z],tesla:w.tesla?.state,doors:g.layout.doors.filter(d=>Math.hypot(d.x-P.x,d.z-P.z)<4).map(d=>[d.id,d.open,d.amount])}));}
 reset();
}
function room(name){
 const to=w.rooms[name].cell,from=roomOf(P.x,P.z);if(from===to)return;
 const path=S.findPath(g.layout,from,to,d=>d.broken||d.open||(!d.locked&&!g.checkpointReason(d)&&d.level<=g.inv.maxKeyLevel()));
 if(!path)throw Error('room unreachable '+name+' '+JSON.stringify(now()));
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],cx=S.worldX(a.c),cz=S.worldZ(a.r),nx=S.worldX(b.c),nz=S.worldZ(b.r),dir=Object.keys(S.DIRS).find(k=>a.c+S.DIRS[k].dc===b.c&&a.r+S.DIRS[k].dr===b.r),d=a.doors[dir];
  const bx=(cx+nx)/2,bz=(cz+nz)/2;
  local(bx-(nx-cx)/8*1.05,bz-(nz-cz)/8*1.05,.28);
  if(d&&!d.open&&!d.broken){use(d.x,d.z);if(!d.open)throw Error('door access rejected '+d.id+' '+document.querySelector('#hint').textContent);wait(d.big?.84:.48);}
  if(d&&d.open&&d.amount<.72){if(g.npcs.p173.active&&g.canSeePoint(g.npcs.p173.x,g.npcs.p173.z))aim(g.npcs.p173.x,g.npcs.p173.z,true);wait((.74-d.amount)/(d.big?.9:1.7)+.06);}
  // Wait out an actual Tesla discharge from outside the active lane.
  if(w.tesla&&Math.abs(bx-w.tesla.x)<2&&Math.abs(bz-w.tesla.z)<4&&w.tesla.state!=='cool')wait(1.4);
  local(bx+(nx-cx)/8*1.02,bz+(nz-cz)/8*1.02,.30);
  const n=g.npcs.p173;
  if(d&&d.open&&!d.broken&&(a.special?.type==='chamber173'||(n.active&&Math.hypot(n.x-P.x,n.z-P.z)<17&&roomOf(n.x,n.z)!==b))){
   use(d.x,d.z);if(n.active&&Math.hypot(n.x-P.x,n.z-P.z)<15&&statueVisible(n))aim(n.x,n.z,true);
  }
 }
 log('reached '+name);
}
function pickup(name,id){
 room(name);const r=w.rooms[name],n=w.pickups.find(p=>!p.taken&&p.id===id&&roomOf(p.x,p.z)===r.cell);if(!n)throw Error('missing '+id);
 for(const rad of [1.12,.82,1.50,.65]){try{local(n.x,n.z,rad,true);}catch(e){continue;}aim(n.x,n.z,true);if(!document.querySelector('#hint').textContent.includes(S.ITEMS[id].name))continue;press('KeyE');if(n.taken){log('picked '+id);return;}}
 throw Error('could not pick '+id+' hint='+document.querySelector('#hint').textContent);
}
function interact(name,word,index=0){
 room(name);const r=w.rooms[name],it=w.interact.filter(it=>!it.door&&(it.area||'facility')==='facility'&&roomOf(it.x,it.z)===r.cell&&it.hint().includes(word))[index];
 if(!it)throw Error('missing interaction '+word+' in '+name);
 let cause;for(const rad of [.72,1.05,.45,1.28,.58,1.65]){
  try{local(it.x,it.z,rad,true);}catch(e){reset();cause=e.message;continue;}aim(it.x,it.z);if(document.querySelector('#hint:not(.hidden)')?.textContent===it.hint()){press('KeyE');log(it.hint());return;}
 }
 throw Error('could not focus '+word+' at '+JSON.stringify([it.x,it.z])+' hinted '+document.querySelector('#hint').textContent+' path: '+cause);
}
function intake(){const a=w.intake;simple(a.x-.70,a.z+.57,.17);use(a.x-1.39,a.z-.48);if(!a.open)throw Error('permit');simple(a.x,a.z-13.15,.16);use(a.x,a.z-14.5);if(g.area!=='facility')throw Error('entry');log('escort/chamber');local(0,-2.80,.21);aim(w.spawn.chamber.x,w.spawn.chamber.z);wait(Math.max(.02,22-g.time));press('Space');wait(Math.max(.01,25.56-g.time));if(!g.breach)throw Error('breach');log('containment failure');}
window.pilot={notes,now,log,step,wait,press,aim,move,simple,use,room,local,pickup,interact,intake};
})();
