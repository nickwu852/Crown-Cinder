// The approved pixel art lives in the same PNGs as the armour. Register the
// isolated drawings once, at load time. Do not resample the scenery or actors.
const sources={
  1:['07-Squire',1306,588,220,214],
  4:['10-Paladin',1346,525,161,307]
}
const prepared=new Map()
function prepareItem(id){
  if(!sources[id])return
  if(!prepared.has(id))prepared.set(id,readItem(id).catch(()=>null))
  return prepared.get(id)
}
async function readItem(id){
  const [key,x,y,w,h]=sources[id]
  const img=new Image()
  img.src='art/sheets/'+key+'.png'
  await img.decode()
  const canvas=new OffscreenCanvas(w,h)
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.drawImage(img,x,y,w,h,0,0,w,h)
  const art=c.getImageData(0,0,w,h),data=art.data
  // Both props have bright metal edges against a near-black plate. Keep
  // dark wood grain, recesses, and grip intact inside that continuous rim.
  const solid=new Uint8Array(w*h)
  for(let y=0;y<h;y++){
    let first=w,last=-1
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4
      if(Math.max(data[i],data[i+1])>77||data[i+2]>103){
        first=Math.min(x,first);last=x
      }
    }
    for(let x=first;x<=last;x++){
      // The swept crossguard has open spaces under the quillons.
      const i=(y*w+x)*4
      if(id===4&&y>207&&(x<60||x>103)&&data[i+1]<32&&data[i]<42)continue
      solid[y*w+x]=1
    }
  }
  for(let i=0;i<solid.length;i++)if(!solid[i])data[4*i+3]=0
  c.putImageData(art,0,0)
  const scale=id===1?.432:.62
  const ox=id===1?111:82,oy=id===1?105:250
  const cropped=id===1?new OffscreenCanvas(68,66):new OffscreenCanvas(74,143)
  const ctx=cropped.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(canvas,0,0,cropped.width,cropped.height)
  const rgba=ctx.getImageData(0,0,cropped.width,cropped.height)
  // One logical pixel of dark ink. The outline lives inside this texture,
  // so it follows the rotation of the solid instead of swimming in screen space.
  const stride=cropped.width,ink=rgba.data.slice()
  for(let i=0;i<ink.length;i+=4){
    if(ink[i+3]>106){rgba.data[i+3]=255;continue}
    if([i-4,i+4,i-stride*4,i+stride*4].some(j=>ink[j+3]>106))
      rgba.data.set([36,19,49,255],i)
    else rgba.data[i+3]=0
  }
  ctx.putImageData(rgba,0,0)
  // Keep the clusters crisp when enlarged. Downsampling still averages
  // subpixel movement at the screen edge of a rotating item.
  const texture=new OffscreenCanvas(cropped.width*3,cropped.height*3)
  const stamp=texture.getContext('2d')
  stamp.imageSmoothingEnabled=false
  stamp.drawImage(cropped,0,0,texture.width,texture.height)
  return {texture,x:-ox*scale,y:-oy*scale,w:w*scale,h:h*scale}
}

// Downsample only the intermediate high-resolution pixel art. This leaves
// a stable grid at the scale of the armour while preserving subpixel poses.
export function paintItem(c,id){
  const art=items.get(id)
  if(!art)return false
  c.save()
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  c.drawImage(art.texture,art.x,art.y,art.w,art.h)
  c.restore()
  return true
}
const items=new Map()
export async function loadItem(id){
  const art=await prepareItem(id)
  if(art)items.set(id,art)
}
