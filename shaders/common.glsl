#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec3 pos;
in vec4 mat;
in vec4 tone;
flat in int key;
uniform sampler2D plate,field,matte,hero,rivals,board,standard;
uniform vec4 clock4,switches;
out vec4 frag;
const vec2 dims=vec2(1672.,941.);
const float tau=6.28318530718;
#define A clock4.x
#define world int(clock4.y+.5)
#define layer int(clock4.z+.5)
#define strength (layer==2?.56:1.)
#define T clock4.w
#define P pos.xy
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float rev(float a,float b,float x){return 1.-smoothstep(a,b,x);}
float gaussian(vec2 relative,vec2 radius){vec2 q=relative/radius;return exp(-dot(q,q));}
vec3 source(vec2 p){return textureLod(plate,p/dims,0.).rgb;}
vec4 masks(vec2 p){return textureLod(matte,p/dims,0.);}
vec4 noise4(vec2 p){return textureLod(field,p,0.);}
float rnd(vec2 n){
  vec3 r=fract(n.xyx*.1031);r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);
}
bool bbox(vec2 p,vec4 b){return p.x>b.x&&p.y>b.y&&p.x<b.z&&p.y<b.w;}
// The two Eulerian samples fade at zero velocity discontinuities, so a
// nonrepeating patch of cloud or smoke still has a continuous loop seam.
vec4 advect(vec2 uv,vec2 vel,float phase){
  float s=fract(phase),b=fract(phase+.5);
  return mix(noise4(uv-vel*(s-.5)),noise4(uv-vel*(b-.5)),.5+.5*cos(tau*s));
}

bool occluded(vec2 p){
  return layer==2&&bbox(p,vec4(441,77,1231,865));
}
vec3 grade(vec3 c){
  // Lower ambient luminance behind the diagrams while retaining the local hue.
  if(layer==2){
    float edge=length((P-vec2(836.,460.))/vec2(1270.,980.));
    c*=mix(.89,.68,edge);
  }
  return c;
}
