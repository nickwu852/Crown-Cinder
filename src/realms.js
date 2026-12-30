// Layout is in artboard pixels. Display sizes are independent of device pixels.
const realms = [
  { name:'Whispering Wood', rival:'Pip', role:'The Forest Guardian', level:'Gentle',
    effects:['Waterfalls','Falling leaves','Sunbeams','Lanterns'], rank:0,
    feature:'An oak glade overlooking a stream and a red-roofed watermill.',
    stage:[235,553,1420,553], opening:'Italian Game' },
  { name:'Highspire Citadel', rival:'Ser Aldric', role:'The Silver Knight', level:'Balanced',
    effects:['Banners','Clouds & falls','Swallows','Sunlight'], rank:3,
    feature:'Gold-trimmed battlements overlook the snow peaks and a royal palace.',
    stage:[248,550,1420,550], opening:'Queen’s Gambit Declined' },
  { name:'Celestial Observatory', rival:'Lyra', role:'The Astral Queen', level:'Expert',
    effects:['Armillary sphere','Aurora','Meteors','Starlight'], rank:5,
    feature:'A brass armillary sphere floats above a city in the clouds.',
    stage:[259,534,1385,534], opening:'Sicilian Defence' }
];
const heroes=['Apprentice','Squire','Knight','Royal Knight','Paladin','Celestial Knight','Eternal Champion'];
// Atlas number, half-open bounds, horizontal anchor under the boots, on-stage height.
// Each of the sheets remains a separate, transparent, lossless source.
const cast=[
  [0, 62,135,455,692,303,224], [0,555,79,958,692,818,249],
  [0,1033,47,1513,692,1376,273], [0,1586,31,2087,692,1946,288],
  [1,110,39,544,702,367,283], [1,655,36,1170,702,988,303],
  [1,1298,23,1967,702,1825,298],
  [2,254,47,699,705,399,238], [2,817,14,1338,705,972,281],
  [2,1438,0,1990,706,1656,293]
];
function placement(index,x,y) {
  const [sheet,u,v,u1,v1,foot,h]=cast[index], ratio=h/(v1-v);
  // A small offset toward the centre gives capes and plumes room at the outside.
  if(index===6)x+=30;
  if(index===5&&y<540)x+=18;
  if(index===2||index===3||index===5)x+=14;
  if(index===7||index===8)x-=12;
  return {index,sheet,u,v,sw:u1-u,sh:v1-v,x,y,
          left:Math.round(x-(foot-u)*ratio),top:y-h+2,w:Math.round((u1-u)*ratio),h};
}
function pair(scene,rank){
  const [x,y,rx,ry]=realms[scene].stage;
  return [placement(rank,x,y),placement(7+scene,rx,ry)];
}
