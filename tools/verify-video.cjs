// Verify every encoded frame, including the transition across a loop boundary.
const {execFileSync,spawn}=require('node:child_process');
const fs=require('node:fs');
const assert=require('node:assert/strict');
function probe(f){
 return JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',f])).streams
}
async function check(f,preview=false){
 const streams=probe(f);assert.equal(streams.length,1);
 const v=streams[0];assert.deepEqual([v.width,v.height,v.codec_name,v.r_frame_rate,v.pix_fmt],[1672,940,'h264','30/1','yuv420p']);
 assert.equal(+v.nb_frames,preview?1620:720);
 const proc=spawn('ffmpeg',['-v','error','-nostdin','-filter_threads','1','-threads','2','-i',f,'-vf','scale=836:470:flags=area,format=gray','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit']});
 const closed=new Promise(resolve=>proc.once('close',resolve));
 const n=836*470,first=Buffer.alloc(n);
 let prev=Buffer.alloc(n),frame=Buffer.alloc(n),received=0,j=0,deltas=[];
 function change(a,b){
   let t=0;
   for(let k=0;k<n;k++)t+=Math.abs(a[k]-b[k]);
   return t/n;
 }
 for await(const chunk of proc.stdout){
   let i=0;
   while(i<chunk.length){
     let amount=Math.min(n-received,chunk.length-i);
     chunk.copy(frame,received,i,i+amount);received+=amount;i+=amount;
     if(received===n){
       if(j===0)frame.copy(first);
       else deltas.push(change(frame,prev));
       [prev,frame]=[frame,prev];j++;received=0;
     }
   }
 }
 assert.equal(await closed,0);
 assert.equal(received,0);
 assert.equal(j,+v.nb_frames);
 const last=change(prev,first),a=deltas.sort((x,y)=>x-y);
 const q=x=>a[Math.floor(x*(a.length-1))];
 console.log(f,'frames',j,'change (luma levels) min',q(0).toFixed(4),'median',q(.5).toFixed(4),'99%',q(.99).toFixed(4),'max',q(1).toFixed(4),preview?'':'loop seam '+last.toFixed(4));
 if(!preview){
   assert.ok(q(0)>0);
   assert.ok(last<q(.99)*1.7);
 }
}
(async()=>{
 const args=process.argv.slice(2);
 const files=args.length?args:fs.readdirSync('work/loops').sort().filter(f=>f.endsWith('.mp4')).map(f=>'work/loops/'+f);
 for(let f of files)await check(f,f.endsWith('Three-Realms.mp4'));
})().catch(e=>{console.error(e);process.exitCode=1});
