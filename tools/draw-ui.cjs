// Rebuild the transparent interface and heraldic silk textures with Node + sharp.
// Layout is independent of player rank. The positions are legal examples, White to move.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const shapes = require('./pieces.cjs');
const root = path.resolve(__dirname,'..');
const {realms}=new Function(fs.readFileSync(path.join(root,'src/realms.js'),'utf8')+'\nreturn {realms}')();
const positions = [
  // 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5
  'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R',
  // 1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6
  'rnbq1rk1/p1p1bpp1/1p2pn1p/3p4/2PP3B/2N1PN2/PP3PPP/R2QKB1R',
  // 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e5
  // 7.Nb3 Be6 8.f3 Be7 9.Qd2 O-O 10.O-O-O Nbd7
  'r2q1rk1/1p1nbppp/p2pbn2/4p3/4P3/1NN1BP2/PPPQ2PP/2KR1B1R'
];
const colors=[
  ['#f7e5c3','#86aa90','#0c2f2b','#153c35','#79dfb1'],
  ['#f6e7cb','#849ec2','#101e3b','#162a50','#76c0ff'],
  ['#f9e8d5','#9987b0','#211535','#281b47','#d9a4fe']
];
const defs=`<defs>
<linearGradient id="gold" x1="0" y1="0" x2="0.3" y2="1">
  <stop stop-color="#ffeab4"/><stop offset=".32" stop-color="#be773b"/>
  <stop offset=".58" stop-color="#fff0b2"/><stop offset="1" stop-color="#cd8b4a"/>
</linearGradient>
<linearGradient id="silver" x2="0" y2="1">
  <stop stop-color="#ffffff"/><stop offset=".9" stop-color="#fff8ee"/><stop offset="1" stop-color="#ecd9d0"/>
</linearGradient>
<linearGradient id="ebony" x2=".1" y2="1">
  <stop stop-color="#433e5b"/><stop offset=".65" stop-color="#2a2643"/><stop offset="1" stop-color="#19172e"/>
</linearGradient>
</defs>`;
const cut=(x,y,w,h,k)=>`M${x+k} ${y}h${w-2*k}l${k} ${k}v${h-2*k}l-${k} ${k}h-${w-2*k}l-${k} -${k}v-${h-2*k}Z`;
function jewel(x,y,s,gem){
  return `<g transform="translate(${x} ${y}) scale(${s/12})">
    <path d="M0 -14L4 -6 13 0 4 5 0 14 -4 5 -13 0 -4 -5Z" fill="url(#gold)"/>
    <path d="M0 -8L5 0 0 8 -5 0Z" fill="${gem}" stroke="#3d2440" stroke-width="1.6"/>
    <path d="M0 -6L0 0 -3 0Z" fill="white"/>
  </g>`;
}
function frame(x,y,w,h,ink,face,r) {
  let parts='';
  for(let i=6;i>=1;i--)parts+=`<path d="${cut(x-i*2,y+5-i*2,w+i*4,h+i*4,r+i)}" fill="#030316" fill-opacity=".115"/>`;
  return parts+`<path d="${cut(x,y,w,h,r)}" fill="${ink}" stroke="#090716" stroke-width="6"/>
    <path d="${cut(x,y,w,h,r)}" fill="${face}" stroke="url(#gold)" stroke-width="3.8"/>
    <path d="${cut(x+6,y+6,w-12,h-12,r-3)}" fill="${ink}" stroke="#af8754" stroke-width="1.25"/>`;
}
function label(x,y,name,detail,left,p){
  return frame(x-161,y,322,105,p[2],p[3],15)+`
    <text x="${x}" y="${y+48}" text-anchor="middle" fill="#ffefd0" font-family="DejaVu Serif" font-size="37" font-weight="bold" font-style="italic">${name}</text>
    <g font-family="DejaVu Sans" font-size="15" font-weight="bold" fill="${left?'#ffe3a2':'#f2eaff'}" letter-spacing="2.1" text-anchor="middle">
      <text x="${x+12}" y="${y+81}">${detail}</text>
      <circle cx="${x-5.9*detail.length-6}" cy="${y+75.5}" r="7" fill="${left?'#fff9ed':'#1f1835'}" stroke="${left?'#ffd371':'#ede1fc'}" stroke-width="2"/>
    </g>`+jewel(x-161,y+52,11,p[4])+jewel(x+161,y+52,11,p[4]);
}
function piece(letter,x,y){
  let dark=letter===letter.toLowerCase();
  let s=shapes[letter.toLowerCase()].replaceAll('class="shade"',`fill="${dark?'#161128':'#c5bed0'}" stroke="none"`)
    .replaceAll('class="line"',`fill="none" stroke="${dark?'#d2cced':'#43374e'}" stroke-width="1.55"`)
    .replaceAll('class="feature"',`fill="${dark?'#efe7ff':'#140f2a'}" stroke="none"`)
    .replaceAll('class="light"',`fill="none" stroke="${dark?'#978bad':'#fff'}" stroke-width="2.45"`)
    .replaceAll('class="cross"',`stroke-width="4.2"`);
  return `<g transform="translate(${x+3} ${y+3}) scale(1.40625)" fill="url(#${dark?'ebony':'silver'})" stroke="${dark?'#0d0c20':'#211732'}" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="32" cy="57" rx="21" ry="3.1" fill="#251637" fill-opacity=".27" stroke="none"/>${s}
  </g>`;
}
function diagram(index){
  const p=colors[index],scene=realms[index];
  let out=frame(422,56,828,828,p[2],p[3],18)+
    `<rect x="449" y="83" width="774" height="774" fill="#23182d" stroke="#e3b874" stroke-width="2.5"/>`;
  for(let x of [439,1233])for(let y of [73,867])out+=jewel(x,y,12,p[4]);
  for(let n=0;n<8;n++){
    const coord=(x,y,s)=>`<text text-anchor="middle" x="${x}" y="${y}" font-family="DejaVu Serif" font-size="18" font-weight="bold" fill="#ffe6aa">${s}</text>`;
    for(let y of [78,877])out+=coord(500+n*96,y,"abcdefgh"[n]);
    for(let x of [436.5,1235.5])out+=coord(x,140+n*96,8-n);
  }
  positions[index].split('/').forEach((row,i)=>{
    let letters=row.replace(/[1-8]/g,n=>'.'.repeat(+n));
    if(letters.length!==8)throw Error('Bad row in example');
    [...letters].forEach((letter,j)=>{
      let x=452+j*96,y=86+i*96;
      out+=`<rect x="${x}" y="${y}" width="96" height="96" fill="${p[(i+j)%2]}"/>`;
      if(letter!=='.')out+=piece(letter,x,y);
    });
  });
  out+=label(225,779,'You','WHITE TO MOVE',true,p);
  out+=label(1447,779,scene.rival,'BLACK  ·  '+scene.level.toUpperCase(),false,p);
  return out;
}
function pennant(){
  // Embedded brass rail at the top. The rest is sampled with the cloth UVs.
  let body=`<defs>
    <linearGradient id="blue" x2=".98" y2=".2">
      <stop stop-color="#151446"/><stop offset=".17" stop-color="#2d4fa6"/><stop offset=".36" stop-color="#183b9e"/>
      <stop offset=".65" stop-color="#284bbb"/><stop offset=".83" stop-color="#122e7a"/><stop offset="1" stop-color="#182558"/>
    </linearGradient>
    <linearGradient id="rod" x2="0" y2="1"><stop stop-color="#663926"/><stop offset=".25" stop-color="#ffde82"/>
    <stop offset=".42" stop-color="#fff6bc"/><stop offset=".64" stop-color="#c17b38"/><stop offset="1" stop-color="#503040"/></linearGradient></defs>
    <g stroke="#4d2743" stroke-width="4" fill="url(#rod)">
    <rect x="15" y="39" width="450" height="17" rx="7"/>
    <path d="M68 21L91 48 68 76 46 48Z"/><path d="M412 21L435 48 412 76 390 48Z"/>
    <path d="M0 48l33 -18v36Z"/><path d="M480 48l-33 -18v36Z"/>
    </g>
    <path d="M3 98H477V977L240 1179 3 977Z" fill="url(#gold)" stroke="#471e31" stroke-width="6" />
    <path d="M20 98H460V964L240 1150 20 964Z" fill="url(#blue)"/>
    <path d="M37 102H443V952L240 1123 37 952Z" stroke="#dec481" stroke-width="4" fill="none"/>
    <g stroke="#fff" stroke-opacity=".065" fill="none" stroke-width="4">`;
  for(let i=-6;i<21;i++)body+=`<path d="M42 ${i*52+101}l396 396M438 ${i*52+101}l-396 396"/>`;
  body+=`</g>
    <g fill="url(#gold)" stroke="#64332e" stroke-width="4">
    <path d="M121 332H172V381H214V332H266V381H308V332H359V429L334 457H146L121 429Z"/>
    <path d="M149 467H331V491H149Z"/>
    <path d="M161 502H319L333 644H276V586a36 36 0 0 0-72 0V644H147Z"/>
    <path d="M136 652H344L364 685H116Z"/>
    <path d="M110 693H370V722H110Z"/></g>`;
  for(let i=0;i<2;i++){
    body+=`<g transform="${i?'translate(480 0) scale(-1 1)':''}">
      <path d="M262 917Q76 848 80 590" fill="none" stroke="#f8c970" stroke-width="7"/>`;
    for(let j=0;j<7;j++){
      let t=j/7,x=80+142*t*t,y=615+429*t-152*t*t;
      body+=`<path d="M0 0Q-41 -13 -29 -69Q5 -39 0 0Q-5 -30 27 -54Q31 -13 0 0Z" transform="translate(${x} ${y}) rotate(${-38*t})" fill="url(#gold)"/>`;
    }
    body+='</g>';
  }
  return body+jewel(240,219,56,'#2661c8')+jewel(240,1006,45,'#4778df');
}
function save(file,w,h,svg,mask=''){
  const xml=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${mask}${svg}</svg>`;
  return sharp(Buffer.from(xml)).png().toFile(path.join(root,'assets/ui',file+'.png'));
}
async function main(){
  for(let i=0;i<3;i++)await save('board-'+i,1672,941,diagram(i));
  await save('banner',480,1184,pennant().replace('<g stroke="#fff"','<g clip-path="url(#cloth)" stroke="#fff"'),
    '<defs><clipPath id="cloth"><path d="M37 108H443V952L240 1123 37 952Z"/></clipPath></defs>');
}
main().catch(e=>{console.error(e);process.exitCode=1});
