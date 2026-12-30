// Read the standalone download into a fresh browser with networking disabled.
// Check both the GPU viewer and the purely local still fallback.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const file=process.argv[2]||'dist/Crown-and-Cinder-Three-Realms.html';
const target='work/proofs';
fs.mkdirSync(target,{recursive:true});
(async()=>{
  const browser=await chromium.launch({
    ...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),
    headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  });
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true});
    const errors=[],requests=[];
    p.setDefaultTimeout(60000);
    p.on('pageerror',err=>{errors.push(err.message.slice(0,450));console.error(errors.at(-1))});
    p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,380))});
    p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
    await p.context().setOffline(true);
    await p.setContent(fs.readFileSync(file,'utf8'),{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof ready!=='undefined' && ready && (working||!document.getElementById('status').hidden));
    assert.deepEqual(await p.evaluate(()=>[working,playing]),[true,false]);
    const shot=name=>p.screenshot({path:target+'/'+name+'.png',fullPage:true});
    const click=sel=>p.locator(sel).click();
    const fit=async(w,h)=>{
      await p.setViewportSize({width:w,height:h});
      const dim=await p.evaluate(()=>{
        const {width,height}=document.querySelector('#painting').getBoundingClientRect();
        return [innerWidth,document.documentElement.scrollWidth,innerHeight,document.documentElement.scrollHeight,width,height];
      });
      console.log('layout',dim.map(Math.round));
      assert.ok(dim[1]<=w+1);
      assert.ok(Math.abs(dim[4]/dim[5]-1672/941)<.002);
    };
    await fit(1440,900);await shot('desktop');
    for(let r=0;r<3;r++){
      await click('[data-realm="'+r+'"]');
      assert.equal(await p.evaluate(()=>world),r);
      for(let v=0;v<3;v++){
        await click('[data-view="'+v+'"]');
        assert.equal(await p.evaluate(()=>view),v);
        assert.equal(await p.evaluate(()=>gl.getError()),0);
      }
      await click('[data-view="1"]');
      for(let i=0;i<4;i++){
        let sel='[data-fx="'+i+'"]';
        await click(sel);assert.equal(await p.getAttribute(sel,'aria-pressed'),'false');
        await click(sel);assert.equal(await p.getAttribute(sel,'aria-pressed'),'true');
      }
    }
    await p.evaluate(()=>{scrub.value=1.98;scrub.dispatchEvent(new Event('input'))});
    assert.equal(await p.evaluate(()=>phase),1.98);
    await fit(1280,720);await shot('laptop');
    await p.keyboard.press('1');
    for(let i=0;i<7;i++)await p.selectOption('#rank',String(i));
    await p.keyboard.press('3');
    assert.deepEqual(await p.evaluate(()=>[world,chosenRank()]),[2,6]);
    const dl=p.waitForEvent('download');await click('#saveFrame');
    const download=await dl;await download.saveAs(target+'/snapshot.png');
    const png=fs.readFileSync(target+'/snapshot.png');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1672,941]);
    console.log('saved',download.suggestedFilename(),png.length);
    await click('[data-view="2"]');await fit(390,844);await shot('phone');
    await fit(320,640);
    await fit(800,1024);
    await fit(1366,768);
    await p.keyboard.press('2');
    await shot('match');
    await click('#expand');await p.waitForFunction(()=>expanded());
    await click('#return');await p.waitForFunction(()=>!expanded());
    await click('#toggle');
    await p.waitForFunction(()=>phase>2.12);
    await click('#toggle');assert.equal(await p.evaluate(()=>playing),false);
    // Force the same transition a lost GPU context triggers.
    await p.evaluate(()=>still(new Error('Testing a lost context')));
    await click('[data-view="1"]');await p.keyboard.press('3');
    assert.equal(await p.isVisible('#still'),true);
    assert.equal(await p.isEnabled('#saveFrame'),true);
    await shot('no-webgl');
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log('All layers, seven ranks, reduced motion, timeline, fullscreen and offline saving passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
