#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec3 pos;
in vec4 mat;
in vec4 tone;
flat in int key;
uniform sampler2D plate,field,matte;
uniform vec4 clock4,switches;
out vec4 frag;
const vec2 dims=vec2(1672.,941.);
const float tau=6.28318530718;
#define A clock4.x
#define view int(clock4.y+.5)
#define strength clock4.z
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
bool covered(vec2 p){
  if(view==2){
    return bbox(p,vec4(412,76,1260,923))||bbox(p,vec4(67,606,381,729))||bbox(p,vec4(1292,606,1603,729));
  }
  if(view==1)return bbox(p,vec4(460,612,1210,873));
  if(view==4)return bbox(p,vec4(43,46,892,895))||bbox(p,vec4(910,565,1629,891));
  return false;
}
// The two Eulerian samples fade at zero velocity discontinuities, so a
// nonrepeating patch of cloud or smoke still has a continuous loop seam.
vec4 advect(vec2 uv,vec2 vel,float phase){
  float s=fract(phase),b=fract(phase+.5);
  return mix(noise4(uv-vel*(s-.5)),noise4(uv-vel*(b-.5)),.5+.5*cos(tau*s));
}
float flicker(float seed){
  return .31*sin(31.*A+seed*1.5)+.32*sin(54.*A+seed+.72*sin(21.*A+seed))+
         .21*sin(78.*A+3.33*seed)+.105*sin(112.*A+3.61*seed)+.075*sin(15.*A+2.6*seed);
}
