// Small surfaceless Mesa runner for recording these same WebGL 2 shaders.
// Images, uniforms and vertex batches are streamed in by render.cjs.
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <vector>
#include <string>
using uint=unsigned;
using Obj=void*;
extern "C" {
 Obj eglGetDisplay(Obj); int eglInitialize(Obj,int*,int*);int eglBindAPI(uint);
 int eglChooseConfig(Obj,const int*,Obj*,int,int*);
 Obj eglCreatePbufferSurface(Obj,Obj,const int*);
 Obj eglCreateContext(Obj,Obj,Obj,const int*);int eglMakeCurrent(Obj,Obj,Obj,Obj);int eglGetError();
 const unsigned char*glGetString(uint);
 uint glCreateShader(uint);void glShaderSource(uint,int,const char*const*,const int*);
 void glCompileShader(uint);void glGetShaderiv(uint,uint,int*);void glGetShaderInfoLog(uint,int,int*,char*);
 uint glCreateProgram();void glAttachShader(uint,uint);void glLinkProgram(uint);void glGetProgramiv(uint,uint,int*);
 void glGetProgramInfoLog(uint,int,int*,char*);void glUseProgram(uint);int glGetUniformLocation(uint,const char*);
 void glUniform4fv(int,int,const float*);void glUniform1i(int,int);void glUniform1f(int,float);
 void glGenTextures(int,uint*);void glBindTexture(uint,uint);void glActiveTexture(uint);
 void glTexImage2D(uint,int,int,int,int,int,uint,uint,const void*);void glTexParameteri(uint,uint,int);
 void glGenBuffers(int,uint*);void glBindBuffer(uint,uint);void glBufferData(uint,long,const void*,uint);
 void glEnableVertexAttribArray(uint);void glVertexAttribPointer(uint,int,uint,unsigned char,int,const void*);
 void glDisable(uint);void glEnable(uint);void glBlendFunc(uint,uint);void glDrawArrays(uint,int,int);
 void glViewport(int,int,int,int);uint glGetError();void glReadPixels(int,int,int,int,uint,uint,void*);
}
void panic(const char*m){fprintf(stderr,"Error in %s (EGL %04x, GL %04x)\n",m,eglGetError(),glGetError());exit(1);}
void get(void*dest,size_t bytes){if(fread(dest,1,bytes,stdin)!=bytes)panic("stream");}
uint word(){uint n;get(&n,4);return n;}
std::vector<char> data;
void block(size_t n){data.resize(n);get(data.data(),n);}
uint shader(uint kind){
 uint n=word(); block(n);int len=n,success=0;const char*s=data.data();
 uint id=glCreateShader(kind);glShaderSource(id,1,&s,&len);glCompileShader(id);glGetShaderiv(id,0x8B81,&success);
 if(!success){char log[4096];glGetShaderInfoLog(id,4096,nullptr,log);fprintf(stderr,"%s\n",log);panic("compiling shader");}
 return id;
}
struct Program{uint id;int clock,fx;};
int main(){
 const int w=word(),h=word();
 if(w<1||h<1||w>4096||h>4096)panic("viewport");
 setenv("EGL_PLATFORM","surfaceless",1);
 Obj display=eglGetDisplay(nullptr);int major,minor,num;
 if(!eglInitialize(display,&major,&minor)||!eglBindAPI(0x30A0))panic("initializing EGL");
 int config[]{0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038};
 Obj cfg=nullptr;
 if(!eglChooseConfig(display,config,&cfg,1,&num)||!num)panic("configuring surface");
 int bounds[]{0x3057,w,0x3056,h,0x3038},attr[]{0x3098,3,0x3038};
 Obj surface=eglCreatePbufferSurface(display,cfg,bounds);Obj ctx=eglCreateContext(display,cfg,nullptr,attr);
 if(!eglMakeCurrent(display,surface,surface,ctx))panic("binding context");
 fprintf(stderr,"%s, %s\n",glGetString(0x1F02),glGetString(0x1F01));
 glViewport(0,0,w,h);glDisable(0x0BD0);glDisable(0x0B71);
 uint vertex=shader(0x8B31);
 std::vector<Program> programs(word());
 for(auto&p:programs){
   auto s=shader(0x8B30);uint id=glCreateProgram();glAttachShader(id,vertex);glAttachShader(id,s);glLinkProgram(id);
   int ok=0;glGetProgramiv(id,0x8B82,&ok);
   if(!ok){char log[4096];glGetProgramInfoLog(id,4096,nullptr,log);fprintf(stderr,"%s\n",log);panic("linking");}
   glUseProgram(id);
   glUniform1i(glGetUniformLocation(id,"plate"),0);glUniform1i(glGetUniformLocation(id,"field"),1);
   glUniform1i(glGetUniformLocation(id,"matte"),2);glUniform1f(glGetUniformLocation(id,"yaxis"),1);
   glUniform1i(glGetUniformLocation(id,"hero"),3);glUniform1i(glGetUniformLocation(id,"rivals"),4);
   glUniform1i(glGetUniformLocation(id,"board"),5);glUniform1i(glGetUniformLocation(id,"standard"),6);
   p={id,glGetUniformLocation(id,"clock4"),glGetUniformLocation(id,"switches")};
 }
 unsigned tex[7];glGenTextures(7,tex);
 for(int unit=0;unit<7;unit++){
   int x=word(),y=word();block(4*x*y);
   glActiveTexture(0x84C0+unit);glBindTexture(0x0DE1,tex[unit]);
   for(int p:{0x2801,0x2800})glTexParameteri(0x0DE1,p,0x2601);
   for(int p:{0x2802,0x2803})glTexParameteri(0x0DE1,p,unit==1?0x2901:0x812F);
   glTexImage2D(0x0DE1,0,0x1908,x,y,0,0x1908,0x1401,data.data());
 }
 uint vbo;glGenBuffers(1,&vbo);glBindBuffer(0x8892,vbo);
 for(int i=0;i<3;i++){
   glEnableVertexAttribArray(i);glVertexAttribPointer(i,4,0x1406,0,48,(const void*)(uintptr_t)(i*16));
 }
 if(glGetError())panic("resources");
 std::vector<uint8_t> pixels(4*w*h);
 for(uint batches;(batches=word());){
   float u[8];get(u,sizeof(u));
   for(uint b=0;b<batches;b++){
     uint index=word(),size=word();block(size);
     auto p=programs.at(index);glUseProgram(p.id);
     glUniform4fv(p.clock,1,u);glUniform4fv(p.fx,1,u+4);
     if(index<3) glDisable(0x0BE2);
     else {glEnable(0x0BE2);if(index==6)glBlendFunc(1,1);else glBlendFunc(0x0302,0x0303);}
     glBufferData(0x8892,size,data.data(),0x88E0);glDrawArrays(4,0,size/48);
   }
   glReadPixels(0,0,w,h,0x1908,0x1401,pixels.data());
   if(glGetError())panic("drawing");
   if(fwrite(pixels.data(),1,pixels.size(),stdout)!=pixels.size())return 1;
   fflush(stdout);
 }
}
