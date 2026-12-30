// The assembly step places the gallery geometry in day and the ash/library
// geometry in dusk. Only one WebGL context is kept for all five locations.
// The foreground chessboard and characters are independent of this renderer.
window.createStage = function createStage(root) {
  const canvas=root.querySelector('canvas')
  const names=['whispering-wood','highspire-citadel','celestial-observatory','ash','library','banner']
  const path=i=>'art/'+names[i]+'.png'
  const images=new Map(), textures=new Map(), banks=new Map()
  let gl,vertex,previous=0,elapsed=0,assigned=-1,loaded=-1,fps=0,request=0,failed=false
  const image=i=>{
    if(!images.has(i)){
      const im=new Image()
      im.src=path(i)
      images.set(i,im.decode().then(()=>im))
    }
    return images.get(i)
  }
  function shader(type,source) {
    const sh=gl.createShader(type)
    gl.shaderSource(sh,source)
    gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
    return sh
  }
  function program(source){
    const pr=gl.createProgram()
    const frag=shader(gl.FRAGMENT_SHADER,source)
    gl.attachShader(pr,vertex)
    gl.attachShader(pr,frag)
    gl.linkProgram(pr)
    gl.deleteShader(frag)
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
    gl.useProgram(pr)
    const loc=n=>gl.getUniformLocation(pr,n)
    gl.uniform1f(loc('yaxis'),-1)
    ;['plate','field','matte','standard'].forEach((name,i)=>gl.uniform1i(loc(name),i))
    return {pr,clock:loc('clock4'),fx:loc('switches')}
  }
  function texture(data,w,h,repeat=false){
    const tex=gl.createTexture(),k=gl.TEXTURE_2D
    gl.bindTexture(k,tex)
    gl.texParameteri(k,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(k,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(k,a,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
    if(w)gl.texImage2D(k,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data)
    else gl.texImage2D(k,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data)
    return tex
  }
  function init(){
    gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,
      preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:true,powerPreference:'low-power'})
    if(!gl)throw Error('Using still art')
    vertex=shader(gl.VERTEX_SHADER,vertexSource)
    gl.disable(gl.DITHER)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,16*i)
    }
    gl.viewport(0,0,canvas.width,canvas.height)
  }
  function render(){
    const night=loaded>=3
    const {programs,env}=banks.get(night)
    const data=night?env.frame(elapsed,loaded===3?0:3):env.frame(elapsed,loaded,0)
    for(const [id,triangles] of data.draws){
      const p=programs[id]??=program(env.shaders[id])
      gl.useProgram(p.pr)
      gl.uniform4fv(p.clock,data.uniforms,0,4)
      gl.uniform4fv(p.fx,data.uniforms,4,4)
      if(id<(night?2:3))gl.disable(gl.BLEND)
      else {
        gl.enable(gl.BLEND)
        if(id===(night?4:6))gl.blendFunc(gl.ONE,gl.ONE)
        else gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      }
      gl.bufferData(gl.ARRAY_BUFFER,triangles,gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLES,0,triangles.length/12)
    }
  }
  function fallback(error){
    console.warn('Static scenery',error.message)
    failed=true
    canvas.hidden=true
    cancelAnimationFrame(request)
  }
  function tick(now){
    if(!fps||failed||loaded!==assigned||document.hidden)return
    if(now-previous>=1000/fps-1){
      elapsed+=Math.min(115,now-previous)*.001
      previous=now
      try{render()}catch(e){fallback(e);return}
    }
    request=requestAnimationFrame(tick)
  }
  function run(){
    cancelAnimationFrame(request)
    if(fps&&!failed&&!document.hidden)request=requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange',run)
  canvas.addEventListener('webglcontextlost',fallback)
  return async function show(index,rate){
    if(assigned===index && fps===rate)return
    assigned=index
    fps=rate
    root.style.backgroundImage='url("'+path(index)+'")'
    if(loaded!==index)canvas.hidden=true
    if(failed||(!fps&&!gl))return
    if(loaded===index){run();return}
    try{
      const [im,banner]=await Promise.all([image(index),image(5)])
      if(assigned!==index||failed)return
      if(!gl)init()
      const night=index>=3, env=night?dusk:day
      if(!banks.has(night))banks.set(night,{env,programs:[],
        field:texture(env.fields(),512,512,true),matte:texture(env.mattes(),1672,941)})
      const bank=banks.get(night)
      if(!textures.has(index))textures.set(index,texture(im))
      if(!textures.has(5))textures.set(5,texture(banner))
      ;[textures.get(index),bank.field,bank.matte,textures.get(5)].forEach((tex,i)=>{
        gl.activeTexture(gl.TEXTURE0+i)
        gl.bindTexture(gl.TEXTURE_2D,tex)
      })
      loaded=index
      render()
      if(gl.getError())throw Error('Renderer unavailable')
      canvas.hidden=false
      run()
    }catch(e){fallback(e)}
  }
}
