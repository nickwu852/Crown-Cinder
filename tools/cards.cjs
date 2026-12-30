// Translucent lower-third text only. Never cover either character platform.
const fs=require('node:fs');
const sharp=require('sharp');
const {realms}=require('./assets.cjs').engine();
fs.mkdirSync('work/titles',{recursive:true});
function diamond(x,y,k,p){
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <path d="M-15 0L-4 -5 0 -16 4 -5 15 0 4 5 0 16 -4 5Z" fill="#fbd496"/>
    <path d="M-4 0L0 -9 4 0 0 9Z" fill="${p}"/></g>`;
}
function card(i){
  const r=realms[i],gem=['#76d4a2','#6799f2','#bd85eb'][i];
  const chroma=['#0a231d','#0a1835','#1a103c'][i];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="940">
   <defs>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1">
     <stop stop-color="${chroma}" stop-opacity="0"/><stop offset=".57" stop-color="#08091b" stop-opacity=".78"/>
     <stop offset="1" stop-color="#060812" stop-opacity=".96"/>
    </linearGradient>
    <linearGradient id="line">
     <stop stop-color="#ffcc80" stop-opacity="0"/><stop offset=".5" stop-color="#ffe0b6"/>
     <stop offset="1" stop-color="#ffcc80" stop-opacity="0"/>
    </linearGradient>
   </defs>
   <path d="M0 566H1672V940H0Z" fill="url(#dark)"/>
   <g text-anchor="middle">
   <text x="836" y="718" fill="#f8d9a6" font-family="DejaVu Sans" font-weight="bold" font-size="16.5" letter-spacing="6">CROWN &amp; CINDER</text>
   <path d="M432 712H684M988 712H1240" stroke="url(#line)" stroke-width="1.7"/>
   ${diamond(678,712,.71,gem)}${diamond(994,712,.71,gem)}
   <text x="836" y="805" fill="#fff5dc" font-family="P052,DejaVu Serif" font-size="77" font-weight="bold">${r.name}</text>
   <text x="836" y="865" fill="#ece7f5" font-family="DejaVu Sans" font-weight="bold" font-size="21" letter-spacing="4.5">${r.rival.toUpperCase()}  ·  ${r.level.toUpperCase()}</text>
   </g></svg>`;
}
Promise.all(realms.map((r,i)=>sharp(Buffer.from(card(i))).png().toFile('work/titles/'+i+'.png')))
 .catch(e=>{console.error(e);process.exitCode=1});
