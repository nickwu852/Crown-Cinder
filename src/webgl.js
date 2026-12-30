const clip=(type,src)=>{
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
  return shader;
};
function pipeline(vertex,source){
  const pr=gl.createProgram(),sh=clip(gl.FRAGMENT_SHADER,source);
  gl.attachShader(pr,vertex);gl.attachShader(pr,sh);gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  gl.deleteShader(sh);gl.useProgram(pr);
  const loc=name=>gl.getUniformLocation(pr,name);
  gl.uniform1f(loc('yaxis'),-1);
  ['plate','field','matte','hero','rivals','board','standard'].forEach((name,j)=>gl.uniform1i(loc(name),j));
  return {pr,clock:loc('clock4'),fx:loc('switches')};
}
function texture(unit,w,h,image,wrap=false){
  const handle=gl.createTexture(),k=gl.TEXTURE_2D;
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(k,handle);
  gl.texParameteri(k,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(k,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(let s of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(k,s,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
  if(w!==0)gl.texImage2D(k,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,image);
  else gl.texImage2D(k,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  return handle
}

let gl,programs,textures;
function mount(){
  gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,
    preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL 2 is unavailable');
  if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<2172)throw Error('Limited texture size');
  const vertex=clip(gl.VERTEX_SHADER,vertexSrc);
  programs=fragSrc.map(src=>pipeline(vertex,src));
  gl.deleteShader(vertex);
  gl.disable(gl.DITHER);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  textures=images.map(im=>texture(0,0,0,im));
  texture(1,512,512,fields(),true);texture(2,W,H,mattes());
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,16*i);
  }
  gl.viewport(0,0,W,H);
  draw();
  if(gl.getError())throw Error('Rendering interrupted');
}
function draw(){
  const rank=chosenRank();
  const sample=frame(phase,world,view,rank,effects[world]);
  for(const [unit,index] of [[0,world],[3,3+cast[rank][0]],[4,5],[5,6+world],[6,9]]){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,textures[index]);
  }
  for(let [index,triangles] of sample.draws){
    const p=programs[index];gl.useProgram(p.pr);
    gl.uniform4fv(p.clock,sample.uniforms,0,4);
    gl.uniform4fv(p.fx,sample.uniforms,4,4);
    if(index<3)gl.disable(gl.BLEND);
    else{
      gl.enable(gl.BLEND);
      if(index===6)gl.blendFunc(gl.ONE,gl.ONE);
      else gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.bufferData(gl.ARRAY_BUFFER,triangles,gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES,0,triangles.length/12);
  }
}

// When GPU acceleration is unavailable the still canvas preserves all
// compositions, rank changes and snapshots. No external fallback assets.
function flat(){
  const ctx=fallback.getContext('2d');
  ctx.drawImage(images[world],0,0);
  if(world===1)for(let [x,w,y,,h] of banner){
    ctx.drawImage(images[9],0,98,480,1086,x,y,w,h);
    ctx.drawImage(images[9],0,0,480,94,x-w*.24,y-14,w*1.48,26);
  }
  if(world===2&&view!==2){
    const points=armillary([],phase,1);
    for(let i=0;i<points.length;i+=36){
      const color=Array.from(points.subarray(i+8,i+11),v=>Math.round(v*255));
      ctx.beginPath();ctx.moveTo(points[i],points[i+1]);
      ctx.lineTo(points[i+12],points[i+13]);ctx.lineTo(points[i+24],points[i+25]);ctx.closePath();
      ctx.fillStyle=ctx.strokeStyle='rgb('+color.join(',')+')';ctx.fill();ctx.stroke();
    }
  }
  if(view===2){ctx.fillStyle='rgba(5,5,20,.23)';ctx.fillRect(0,0,W,H)}
  if(view>0){
    for(let s of pair(world,chosenRank())){
      ctx.save();ctx.translate(s.x,s.y);ctx.scale(1,.163);
      const shadow=ctx.createRadialGradient(0,0,7,0,0,0,132);
      shadow.addColorStop(0,'#160719bd');shadow.addColorStop(1,'#16071900');
      ctx.fillStyle=shadow;ctx.fillRect(-132,-132,264,264);ctx.restore();
      ctx.drawImage(images[3+s.sheet],s.u,s.v,s.sw,s.sh,s.left,s.top,s.w,s.h);
    }
  }
  if(view===2)ctx.drawImage(images[6+world],0,0);
}
