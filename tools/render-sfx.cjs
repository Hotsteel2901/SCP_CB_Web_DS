const fs=require('node:fs');
const path=require('node:path');
const bank=require('../js/soundbank.js');
const target=process.argv[2]||'audio-render/sfx';
fs.mkdirSync(target,{recursive:true});
for(const name of bank.names) for(let take=0;take<3;take++){
 const rate=32000,a=bank.render(name,rate,take),b=Buffer.alloc(44+a.length*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(a.length*2,40);
 for(let i=0;i<a.length;i++)b.writeInt16LE(Math.round(a[i]*32767),44+i*2);
 fs.writeFileSync(path.join(target,name+'-'+(take+1)+'.wav'),b);
}
