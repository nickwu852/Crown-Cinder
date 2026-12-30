#version 300 es
precision highp float;
layout(location=0) in vec4 coord;
layout(location=1) in vec4 params;
layout(location=2) in vec4 tint;
uniform float yaxis;
out vec3 pos;
out vec4 mat;
out vec4 tone;
flat out int key;
void main(){
  pos=coord.xyz;
  mat=params;tone=tint;key=int(coord.w+.5);
  gl_Position=vec4((coord.xy/vec2(836.,470.5)-1.)*vec2(1.,yaxis),0.,1.);
}
