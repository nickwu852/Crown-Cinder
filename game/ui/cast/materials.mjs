import {shape,line,gold,ivory,at,oval,gem} from './effects.mjs'

// Paint solid objects on a fixed grid in their own local space, not on
// the screen. Each cached surface moves as one. Highlights live elsewhere.
const cache=new Map()
function plate(key,w,h,paint){
  if(cache.has(key))return cache.get(key)
  const art=new OffscreenCanvas(w,h)
  const c=art.getContext('2d')
  c.lineCap=c.lineJoin='round'
  paint(c)
  const texture=new OffscreenCanvas(3*w,3*h)
  const stamp=texture.getContext('2d')
  stamp.imageSmoothingEnabled=false
  stamp.drawImage(art,0,0,3*w,3*h)
  cache.set(key,texture)
  return texture
}
const dark='#133249',deep='#095568',teal='#048f94',mint='#68ffdc',ice='#c6fff0'
export function shard(c,i,h,w){
  // Eight different crystalline cuts, with fixed cleavage lines. Each
  // grows by translation through the ground clip, never by scaling Y.
  const tex=plate('shard'+i+'-'+h,43,Math.round(h/2.7)+4,g=>{
    const b=g.canvas.height,L=5+(i%3),R=38-(i%2),x=17+((i*5)%11)
    const y=Math.round(b*(.25+.027*(i%4))),k=Math.floor(b*.51)+i%5
    const m=16+(i*7)%13
    const draw=(points,colour,edge=null,n=1)=>{
      const p=new Path2D()
      for(const [u,v] of points)p.lineTo(Math.round(u),Math.round(v))
      p.closePath();shape(g,p,colour,edge,n)
    }
    const outline=[[2,b],[L,y],[x,2],[R,y+3],[41,b]]
    draw(outline,deep,dark,3)
    draw([[2,b],[L,y],[m,y+8],[m-6,b]],teal)
    draw([[L,y],[x,2],[m,y+8]],i%2?'#7cfaec':'#28d5c1')
    draw([[m,y+8],[x,2],[R,y+3]],'#00b9b0')
    draw([[L,y],[x,2],[x-3,y-5]],'#edffec')
    draw([[x-3,y-5],[x,2],[R-1,y+3]],'#4dffdc')
    draw([[L,y],[m,y+8],[m-7,k]],mint)
    draw([[L,y],[m-7,k],[4,b-3]],i%2?'#168f95':'#0c7379')
    draw([[m,y+8],[R,y+3],[m-7,k]],'#0b6e83')
    draw([[m-7,k],[R,y+3],[R+1,k+11]],'#0db3ad')
    draw([[m-7,k],[R+1,k+11],[m+3,b-9]],i%2?'#38d4c1':'#00a790')
    draw([[m-7,k],[m+3,b-9],[4,b-3]],'#286780')
    draw([[5,k+9],[m-7,k],[10,b-6]],'#28c6ae')
    draw([[m-7,k],[R,k+11],[m+5,k+8]],'#71ffe0')
    // A second fracture and a reflected neighbour cut across the foot.
    const p=b-7-(i%3)*4
    draw([[5,b-1],[m+6,p-8],[20,b]],i%2?'#11848c':'#1a8f96')
    draw([[7,b-2],[m-5,k+7],[m+6,p-8]],i%3===1?'#208d8c':'#1496a2')
    draw([[m+6,p-8],[R,k+11],[35,b]],i%2?'#65d6b7':'#1ab5a4')
    draw([[R,k+11],[34,b],[R+1,b]],'#055771')
    line(g,[[6,b],[m+6,p-8],[R,k+11]],'#81e4d6',.8)
    draw([[4,b],[L,y+1],[L+3,y+9]],'#b9ffed')
    draw([[L+2,y+5],[m-7,k],[L+5,k-10]],'#f8ffdf')
    draw([[R,y+3],[R+2,b-2],[R-4,k+3]],'#109a9a')
    draw([[R+2,b],[R+1,k+11],[m+3,b-9]],deep)
    if(i%2===1)draw([[x+1,6],[x+1,y],[R-2,y-4]],'#2ae4d4')
    for(const [a,b,f] of [[L+4,y+6,2],[R-4,k+4,1],[m,k+10,1],[x,y-4,2]]){
      g.fillStyle=ice;g.fillRect(a,b,f,f)
    }
    line(g,[[L,y],[m,y+8],[R,y+3]],ice,1.1)
    line(g,[[L,y],[x,2],[R,y+3],[40,b]],mint,1.6)
    line(g,[[3,b],[L,y],[x,2]],ivory,1.3)
    line(g,[[m+2,b-6],[m-7,k],[m,y+8],[x,3]],ice,1)
    line(g,[[m-7,k],[R+1,k+11]],ice,.85)
  })
  c.save()
  c.imageSmoothingQuality='high'
  c.drawImage(tex,-w,-h,w*2,h+16)
  c.restore()
}

function silk(alt,knight){
  return plate('silk'+Number(alt),86,168,g=>{
    g.translate(43,3)
    g.scale(.5,.5)
    shape(g,'M-76 0H76V251L0 318 -76 251Z','#95112c','#41122b',10)
    shape(g,'M-74 2H74V251L0 315 -74 251Z','#b41633','#ffe396',5)
    shape(g,'M-63 10H63V244L0 297 -63 244Z',null,'#e9a043',3)
    for(const d of [-1,1])at(g,0,0,0,1,()=>{
      g.scale(d,1)
      shape(g,'M20 7H43L32 258 14 273Z','#e94b45')
      shape(g,'M43 7H57L50 240 32 258Z','#751130')
      shape(g,'M60 18L34 40 59 47ZM60 227L31 245 60 213Z','#ffcb66')
      for(let i=0;i<4;i++){
        at(g,44-i*7,161+i*16,.44*i,1,()=>{
          shape(g,'M-2 12 Q-15 2 -11 -8 Q0 -1 -2 12 M3 13Q1 -1 13 -10 Q14 5 3 13Z',gold)
        })
      }
    })
    shape(g,'M0 62L50 118 0 205 -50 118Z','#871234','#ef942e',3)
    if(alt)g.scale(-1,1)
    knight(g,0,147,2.44)
    gem(g,0,49,11,'#ed3153')
    gem(g,0,256,12,'#f6ac46')
    g.fillStyle='#561335'
    for(const x of [-53,-18,18,53])g.fillRect(x-8,1,15,12)
  })
}
// The hem, piping and heraldry share the same cloth coordinates. Only the
// attachment is still. A bend takes 260 ms to travel down to the point.
export function pennant(c,t,i,alt,rise,knight){
  const art=silk(alt,knight)
  const edge=y=>{
    const v=y/168
    const wave=t*5.1+.6*i-4.24*v
    return v*(16*Math.sin(wave)+7*Math.sin(wave*1.73)-26*rise*v)
  }
  c.save()
  c.imageSmoothingQuality='high'
  for(let j=0;j<168;j+=4){
    const x=edge(j),k=(edge(j+4)-x)/8
    c.save();c.translate(x,2*j-4);c.transform(1,0,k,1,0,0)
    c.drawImage(art,0,3*j,258,12,-86,0,172,8.43)
    c.restore()
  }
  c.restore()
}

export function rook(c){
  const tex=plate('rook',49,65,g=>{
    g.translate(24,30)
    g.scale(.54,.54)
    shape(g,'M0 -50L40 -33 35 9 25 32 0 56 -25 32 -35 9 -40 -33Z','#8490c2','#201339',6)
    shape(g,'M0 -49L39 -32 34 8 24 31 0 54 -24 30 -32 9 -39 -31Z','#c5d6fa')
    shape(g,'M0 -49L39 -32 34 8 24 31 0 54Z','#72689d')
    line(g,[[-33,7],[-37,-31],[0,-47],[35,-31]],'#fffaf0',3.2)
    shape(g,'M0 -41L31 -28 26 9 18 27 0 43 -18 27 -27 9 -31 -28Z','#204cab','#342356',2.9)
    shape(g,'M0 -41L31 -28 26 9 18 27 0 43Z','#142875')
    shape(g,'M-19 -19V-7L-14 -4V11L-19 16V20H-5V11Q0 2 5 11V20H19V16L14 11V-4L19 -7V-19H11V-13H4V-19H-4V-13H-11V-19Z','#f2a032','#341c33',3)
    shape(g,'M-18 -8V-17H-12V-11H-3V-17H3V-11H11V-17H17V-8Z','#ffed93')
    shape(g,'M-12 -5L-2 -4 -3 6 -12 12Z','#fff1a5')
    line(g,[[-17,-7],[16,-7]],'#ffe4a2',2)
    line(g,[[-17,15],[-7,15]],ivory,2)
    for(const d of [-1,1])oval(g,d*24,-24,2.6,2.6,ivory,'#956445')
    gem(g,0,-35,4,'#5deaff')
  })
  c.save();c.imageSmoothingQuality='high';c.drawImage(tex,-44,-55,90,120);c.restore()
}
