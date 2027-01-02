import atlas from '../../art/magic/atlas.json' with {type:'json'}

// Only load the spell belonging to a visible actor. The native art and
// trajectories remain usable if an optional texture fails to decode.
const spells={6:'pillar',9:'orb',10:'void'}
const images=new Map()
export function loadSpell(id){
  const key=spells[id]
  if(!key)return
  if(!images.has(key)){
    const image=new Image()
    image.src='art/magic/'+key+'.png'
    const entry={}
    entry.ready=image.decode().then(()=>{
      const {w,h,count,columns}=atlas[key]
      if(image.naturalWidth===w*columns&&image.naturalHeight===h*count/columns)entry.image=image
    }).catch(()=>{})
    images.set(key,entry)
  }
  return images.get(key).ready
}

// A spell can hold at a pose, speed up on release or end at an exact hit.
// Pick the cell from its own phase on the shared clock, even after a seek.
export function cell(key,phase){
  if(!(phase>=0&&phase<1))return null
  const {w,h,x,y,columns,count}=atlas[key]
  const i=Math.floor(phase*count)
  return {x,y,w,h,left:i%columns*w,top:Math.floor(i/columns)*h}
}
export function stamp(c,key,phase,x,y,k){
  const img=images.get(key)?.image
  if(!img||c.unlit||k<=0)return false
  const a=cell(key,phase)
  if(!a)return false
  c.save()
  c.imageSmoothingEnabled=false
  c.drawImage(img,a.left,a.top,a.w,a.h,x-k*a.x,y-k*a.y,k*a.w,k*a.h)
  c.restore()
  return true
}
