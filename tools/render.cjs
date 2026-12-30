// node tools/render.cjs realm view [time] [frames] [fps] [rank] [scale]
// Emits the geometry stream used by tools/offline.cpp on standard output.
const fs=require('node:fs');
const {read,engine,vertex,shaders,list}=require('./assets.cjs');
const {PNG}=require('pngjs');
const {W,H,realms,cast,fields,mattes,frame}=engine();
const [scene=0,view=1,base=0,n=1,fps=30,rank=realms[scene].rank,scale=1]=process.argv.slice(2).map(Number);
const effects=(process.env.EFFECTS||'1111').split('').map(Number);
const hdr=(...a)=>Buffer.from(new Uint32Array(a).buffer);
function write(buf){
  for(let i=0;i<buf.length;)i+=fs.writeSync(1,buf,i,buf.length-i);
}
function sendString(s){const buf=Buffer.from(s,'utf8');write(hdr(buf.length));write(buf)}
function tex(w,h,data){write(hdr(w,h));write(data)}
function asset(i){
  const p=PNG.sync.read(read(list[i]));
  tex(p.width,p.height,p.data);
}
write(hdr(W*scale,H*scale));
sendString(vertex);write(hdr(shaders.length));shaders.forEach(sendString);
asset(scene);tex(512,512,fields());tex(W,H,mattes());
asset(3+cast[rank][0]);asset(5);asset(6+scene);asset(9);
const start=Date.now();
for(let i=0;i<n;i++){
  const sample=frame(base+i/fps,scene,view,rank,effects);
  write(hdr(sample.draws.length));
  write(Buffer.from(new Float32Array(sample.uniforms).buffer));
  for(let [program,triangles] of sample.draws){
    write(hdr(program,triangles.byteLength));
    write(Buffer.from(triangles.buffer,triangles.byteOffset,triangles.byteLength));
  }
  if(i%120===119||i===n-1)console.error('realm',scene,'view',view,'frames',i+1,'of',n,((Date.now()-start)/1000).toFixed(2)+'s');
}
write(hdr(0));
