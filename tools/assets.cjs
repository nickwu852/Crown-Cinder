const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name));
const text=name=>read(name).toString('utf8');
const code=['fields','realms','silk','life','glow','armillary','layers']
  .map(name=>text('src/'+name+'.js')).join('\n');
function engine(){
  return new Function(code+'\nreturn {W,H,LOOP,realms,heroes,cast,pair,fields,mattes,frame}')();
}
const list=['realms/whispering-wood','realms/highspire-citadel','realms/celestial-observatory',
            'cast/knights','cast/champions','cast/rivals','ui/board-0','ui/board-1','ui/board-2','ui/banner']
            .map(name=>'assets/'+name+'.png');
const shaders=['wood','citadel','observatory','water','silk','facets','sparks','body']
  .map(name=>text('shaders/common.glsl')+text('shaders/'+name+'.glsl'));
module.exports={read,text,code,list,shaders,engine,vertex:text('shaders/vertex.glsl')};
