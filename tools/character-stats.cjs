/* Run from any directory. An optional path loads a previous revision of
   character-art.js, using the same engine, neutral light and no blob shadow. */
const path=require('node:path');
global.THREE=require('../lib/three.min.js');
global.document={createElement:()=>({getContext:()=>null})};
global.window={};
require('../js/util.js');
require(process.argv[2]?path.resolve(process.argv[2]):'../js/character-art.js');
const C=window.SCP.characters;
const kits={},triangles=[0,0,0],bytes=[0,0,0],seen=[new Set(),new Set(),new Set()];
for(const id of C.ids){
 const g=C.create(id);
 const record=kits[id]={triangles:[],meshes:0};
 for(const i of [0,1,2]){
   C.setDetail(g,i);
   let tris=0;
   g.traverse(o=>{
     if(!o.isMesh||o.name==='contact-shadow')return;
     if(!i)record.meshes++;
     const geo=o.geometry;
     tris+=(geo.index||geo.attributes.position).count/3;
     if(seen[i].has(geo))return;
     seen[i].add(geo);
     for(const attr of Object.values(geo.attributes))bytes[i]+=attr.array.byteLength;
     bytes[i]+=geo.index?.array.byteLength||0;
   });
   record.triangles.push(tris);
   triangles[i]+=tris;
 }
}
console.log(JSON.stringify({kits,triangles,bytes},null,2));
