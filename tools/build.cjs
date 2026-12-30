// The player is one file with no libraries, server, tracking or network calls.
const fs=require('node:fs');
const path=require('node:path');
const {read,text,code,list,vertex,shaders}=require('./assets.cjs');
const data=list.map(name=>'data:image/png;base64,'+read(name).toString('base64'));
const scripts=[
  "'use strict';",
  'const assets='+JSON.stringify(data)+';',
  'const vertexSrc='+JSON.stringify(vertex)+';',
  'const fragSrc='+JSON.stringify(shaders)+';',
  code,text('src/webgl.js'),text('src/gallery.js')
].join('\n');
new Function(scripts); // fail fast on an accidental duplicate global declaration
const out=process.argv[2]||'dist/Crown-and-Cinder-Three-Realms.html';
fs.mkdirSync(path.dirname(out),{recursive:true});
const html=text('src/viewer.html')
  .replace('/*GALLERY_STYLES*/',()=>text('src/gallery.css'))
  .replace('/*GALLERY_BUNDLE*/',()=>scripts);
fs.writeFileSync(out,html);
console.log(out,(fs.statSync(out).size/1048576).toFixed(2)+' MiB');
