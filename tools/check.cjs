// No optional packages required. Verify the artwork contracts, all seven
// placements, batch structure, loop continuity and layer independence.
const assert=require('node:assert/strict');
const {engine,list,read}=require('./assets.cjs');
const {realms,heroes,cast,W,H,LOOP,pair,frame}=engine();
assert.equal(realms.length,3);assert.equal(heroes.length,7);assert.equal(cast.length,10);
for(const [index,file] of list.entries()){
  const buf=read(file);
  assert.equal(buf.subarray(1,4).toString(),'PNG');
  const size=index===9?[480,1184]:index>=3&&index<=5?[2172,724]:[W,H];
  assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],size,file);
  if(index>=3)assert.equal(buf[25],6,'Expected an RGBA texture in '+file);
}
for(let scene=0;scene<3;scene++){
  const off=[0,0,0,0];
  const sample=(t,v,r=realms[scene].rank,fx)=>frame(t,scene,v,r,fx);
  for(let view=0;view<3;view++){
    const first=sample(0,view);
    assert.deepEqual(first,sample(LOOP,view));
    assert.deepEqual(sample(-1.25,view),sample(LOOP-1.25,view));
    assert.equal(first.draws[0][0],scene);
    assert.equal(first.draws.some(([p])=>p===7),view!==0);
    if(view!==0)assert.equal(first.draws.at(-1)[1].length,view===1?288:360);
    for(let [k,tri] of first.draws){
      assert.ok(k>=0&&k<8);
      assert.equal(tri.length%36,0);
      assert.ok(tri.every(Number.isFinite));
    }
    assert.equal(sample(3,view,0,off).draws.length,view===0?1:2);
  }
  for(let rank=0;rank<heroes.length;rank++){
    const [a,b]=pair(scene,rank);
    for(const p of [a,b]){
      assert.ok(p.left>0&&p.top>0&&p.left+p.w<W&&p.top+p.h<H);
      assert.ok(p.u>=0&&p.v>=0&&p.u+p.sw<=2172&&p.v+p.sh<=724);
    }
    assert.ok(a.left+a.w<420&&b.left>1252,'Actors must stay clear of the board');
    const layers=sample(3.25,2,rank),rest=sample(13,2,rank,off);
    assert.deepEqual(layers.draws.at(-1),rest.draws.at(-1));
  }
  console.log(realms[scene].name,'passed');
}
console.log('All positions, UV bounds, frame data and 24-second phase resets passed.');
