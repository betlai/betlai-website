/* ──────────────────────────────────────────────────────────────────────────────────────────────
   BETLAI 3D scroll scene: a small WebGL2 renderer (no 3D library) that plays the storyboard film (storyFilm.ts).

   draw(p, idle) paints the whole picture for scroll progress p (0 → 1). Nothing is simulated, so scrolling back
   plays the film backwards, frame for frame. There is no motion blur: every picture is one crisp frame.

   Pipeline: HDR (RGBA16F) 4× MSAA → bloom → soft tone map → canvas.
   Draw order: backdrop (glow, rays, stone) · pouch (3 meshes) · candy (photo plane) · leaves (far → near) · light.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

import { type V3, type M3, clamp, sub, dot, len, m3col, m4TR, m4mul, persp, lookAt } from "./math";
import { buildStoryLeaves, storyFrame, PACK_BASE, CANDY_W, type SLeaf, type LeafFile } from "./storyFilm";

export interface Scene3D {
  /** Sizes the canvas (CSS pixels) and the render buffers. quality 0.5–1 scales the resolution. topInset (CSS px) is the height of a header that covers the top of the canvas: the picture is centred in what stays visible. */
  setSize(cssW: number, cssH: number, dpr: number, quality: number, topInset?: number): void;
  /** Paints scroll progress p (0–1). idle is a free-running clock in seconds that only drives gentle ambient drift. */
  draw(p: number, idle: number): void;
  dispose(): void;
}

export interface SceneOptions {
  /** Resolves a path under /assets/ to a URL. */
  url: (path: string) => string;
  /** Called once the pouch and candy are on the GPU (leaves keep arriving). */
  onReady: () => void;
  onLost: () => void;
}

/* ───────────────────────── shaders ───────────────────────── */
const HDR = "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n";
const FS_TRI = `out vec2 vUV; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUV=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

const PACK_VS = `
layout(location=0) in vec2 aUV;
uniform mat4 uVP; uniform int uPart; uniform float uOpen,uInfl,uFlap; uniform vec4 uSq; uniform vec3 uBase;
out vec3 vW; out vec3 vN; out vec2 vUV;
const float PW=0.645, TOPV=0.9107, SH=0.0893;
vec3 bodyP(vec2 uv,float side){
  float ax=abs(2.0*uv.x-1.0);
  float bu=max(1.0-pow(ax,2.4),0.0);
  float bv=smoothstep(0.0,0.16,uv.y)*(1.0-smoothstep(0.80,1.0,uv.y));
  float bulge=0.078*bu*bv*(1.0+1.3*uInfl);
  float lip=smoothstep(0.55,1.0,uv.y);
  float mw=sqrt(max(1.0-ax*ax,0.0));
  float mouth=uOpen*0.17*lip*mw;
  float x=(uv.x-0.5)*PW*(1.0-0.045*uOpen*lip);
  float y=uv.y*TOPV-0.015*uOpen*lip;
  return vec3(x,y,side*(bulge+mouth));
}
vec3 flapP(vec2 uv){
  float ax=abs(2.0*uv.x-1.0); float mw=sqrt(max(1.0-ax*ax,0.0));
  float x=(uv.x-0.5)*PW*(1.0-0.045*uOpen);
  float y=uv.y*SH;
  float hz=-uOpen*0.17*mw; float hy=TOPV-0.015*uOpen;
  float c=cos(uFlap), s=sin(uFlap);
  return vec3(x,hy+y*c,hz-y*s);
}
vec3 partP(vec2 uv){ if(uPart==0) return bodyP(uv,1.0); if(uPart==1) return bodyP(uv,-1.0); return flapP(uv); }
vec3 xfN(vec3 n){
  float cr=cos(uSq.y), sr=sin(uSq.y); n.xy=vec2(n.x*cr-n.y*sr,n.x*sr+n.y*cr);
  float cy=cos(uSq.z), sy=sin(uSq.z); n.xz=vec2(n.x*cy+n.z*sy,-n.x*sy+n.z*cy); return n; }
vec3 xf(vec3 p){ p.y*=uSq.x; p.xz*=inversesqrt(uSq.x); return xfN(p)+uBase; }
void main(){
  vec3 p=partP(aUV); float e=0.002;
  vec3 tu=partP(aUV+vec2(e,0.))-partP(aUV-vec2(e,0.)); vec3 tv=partP(aUV+vec2(0.,e))-partP(aUV-vec2(0.,e));
  vec3 n=normalize(cross(tu,tv));
  vec3 w=xf(p); vW=w; vN=xfN(n); vUV=aUV; gl_Position=uVP*vec4(w,1.);
}`;
/** The pouch is matte: soft diffuse light only, no reflections and no highlights; the glossy shine baked into the artwork is toned down. */
const PACK_FS = `
uniform sampler2D uTex; uniform vec3 uCam; uniform int uPart; uniform float uLod;
in vec3 vW; in vec3 vN; in vec2 vUV; layout(location=0) out vec4 o;
const float TOPT=0.0893;
void main(){
  vec3 N=normalize(vN); vec3 V=normalize(uCam-vW);
  bool backSide=dot(N,V)<0.; if(backSide) N=-N;
  float t=(uPart==2)?mix(TOPT,0.0,vUV.y):mix(TOPT,1.0,1.0-vUV.y);
  vec4 tx=texture(uTex,vec2(vUV.x,t),uLod);
  vec3 Lk=normalize(vec3(-0.35,0.75,0.55)); float ndl=max(dot(N,Lk),0.);
  float lum=dot(tx.rgb,vec3(.30,.59,.11));
  vec3 alb=tx.rgb*(1.-0.24*smoothstep(0.5,0.95,lum));
  alb=mix(vec3(lum*(1.-0.1)),alb,0.9);
  float face=0.9+0.1*max(dot(N,V),0.);
  vec3 col;
  if(uPart==1){
    float dep=smoothstep(0.45,1.0,vUV.y);
    col=mix(vec3(0.12,0.20,0.08),vec3(0.56,0.64,0.42),dep)*(0.55+0.45*ndl);
  } else if(uPart==2&&backSide){
    col=alb*vec3(0.84,0.92,0.66)*(0.55+0.4*ndl);
  } else {
    col=alb*(0.8+0.24*ndl)*face;
  }
  o=vec4(col,tx.a);
}`;

const LEAF_VS = `
layout(location=0) in vec2 aUV;
uniform mat4 uVP,uModel; uniform vec2 uSize; uniform float uFold,uCurl,uRip,uPh,uTime;
out vec3 vW; out vec3 vN; out vec2 vT;
vec3 lp(vec2 uv){
  float ax=abs(uv.x-0.5)*2.0; float x=(uv.x-0.5)*uSize.x, y=(uv.y-0.5)*uSize.y;
  float z=uFold*(0.6*ax+0.4*ax*ax)*uSize.x*0.5;
  z+=uCurl*uSize.y*pow(uv.y-0.5,2.0)*1.4;
  z+=uRip*uSize.x*0.05*sin(uv.y*7.0+uTime*2.1+uPh)*ax;
  return vec3(x,y,z);
}
void main(){
  vec3 p=lp(aUV); float e=0.01;
  vec3 tu=lp(aUV+vec2(e,0.))-lp(aUV-vec2(e,0.)); vec3 tv=lp(aUV+vec2(0.,e))-lp(aUV-vec2(0.,e));
  vec3 n=normalize(cross(tu,tv)); vec4 w=uModel*vec4(p,1.);
  vW=w.xyz; vN=mat3(uModel)*n; vT=vec2(aUV.x,1.-aUV.y); gl_Position=uVP*w;
}`;
/** What the candy looks like at plane coordinate c (-1..1) while it forms (m: 0 → 1). Shared by the candy plane and by the leaves that are becoming it,
 *  so a leaf that is turning into the candy shows exactly the colour the candy has at that spot on the screen: nothing cross-fades, the leaf simply becomes the candy. */
const CANDY_LOOK = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
vec4 candyLook(sampler2D T, vec2 c, float m, float t, float gain, out float rev, out float ero){
  float r=length(c);
  vec2 uv=vec2(c.x*0.5+0.5,0.5-c.y*0.5);
  vec4 tx=texture(T,clamp(uv,0.001,0.999));
  tx.a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  float n=vn(c*3.2+t*0.25)*0.6+vn(c*7.0-t*0.2)*0.4;
  float front=m*1.5-r*0.95-n*0.25;
  rev=smoothstep(0.,0.2,front);
  ero=smoothstep(0.,0.3,m*3.0-r*0.95-n*0.3);   // a faster wave that wears away what lies outside the candy's outline
  float rim=smoothstep(0.,0.05,front)*(1.-smoothstep(0.05,0.3,front));
  float form=smoothstep(0.35,0.95,m);
  vec3 alb=tx.rgb;
  vec3 leafy=alb*vec3(0.70,1.30,0.50)+vec3(0.02,0.07,0.);
  vec3 col=mix(leafy,alb,form)*gain+vec3(0.45,0.85,0.18)*rim*0.45*(1.-form);
  return vec4(col,tx.a);
}`;
const LEAF_FS = `
uniform sampler2D uTex,uCandy; uniform vec3 uCam,uTint,uCP,uCX,uCY,uCN; uniform vec2 uCS; uniform float uAlpha,uLod,uGlow,uMorph,uTime,uOpaque,uCOn;
in vec3 vW; in vec3 vN; in vec2 vT; layout(location=0) out vec4 o;
${CANDY_LOOK}
void main(){
  vec4 tx=texture(uTex,vT,uLod); float a=tx.a*uAlpha; if(a<0.004) discard;
  vec3 alb=tx.rgb*uTint;
  vec3 N=normalize(vN); vec3 V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N;
  vec3 Lk=normalize(vec3(-0.40,0.80,0.55)); float ndl=dot(N,Lk);
  vec3 H=normalize(Lk+V);
  float lum=dot(alb,vec3(0.3,0.5,0.2));
  vec3 lit=alb*(0.42+1.0*max(ndl,0.))+alb*vec3(0.55,1.0,0.22)*max(-ndl,0.)*0.95;
  lit+=pow(max(dot(N,H),0.),55.)*0.32*(0.4+lum*3.)*vec3(1.,1.,0.92);
  lit+=alb*pow(1.-max(dot(N,V),0.),3.)*0.35;
  lit+=vec3(0.45,1.0,0.18)*uGlow*(0.5+lum*2.);
  // The leaf becomes the candy: where the ripening wave has reached it, the leaf shows the candy's own picture at that spot of the screen,
  // and the part of the leaf that lies outside the candy's outline is worn away by the same wave. The candy plane under it shows the same
  // picture, so when the last leaf lets go nothing changes: no opacity cross-fade, no growing, no pop.
  if(uCOn>0.5 && uMorph>0.001){
    vec3 rd=normalize(vW-uCam); float dn=dot(rd,uCN);
    if(abs(dn)>0.04){
      vec3 d=uCam+rd*(dot(uCP-uCam,uCN)/dn)-uCP;
      vec2 c=vec2(dot(d,uCX)/uCS.x,dot(d,uCY)/uCS.y)*2.;
      float rev,ero; vec4 L=candyLook(uCandy,c,uMorph,uTime,1.18,rev,ero);
      lit=mix(lit,L.rgb,rev*smoothstep(0.,0.5,L.a));
      a*=1.-ero*(1.-L.a);
      if(a<0.004) discard;
    }
  }
  o=uOpaque>0.5?vec4(lit,a):vec4(lit*a,a);
}`;

/** The candy is the supplied photograph, a textured plane standing in the scene. While it forms, the photo is revealed in place from the middle outwards
 *  (candyLook), under the leaves that are turning into it. */
const CANDY_VS = `
layout(location=0) in vec2 aUV;
uniform mat4 uVP,uModel; uniform vec2 uSize; out vec2 vUV; out float vY;
void main(){ vUV=aUV; vec4 w=uModel*vec4((aUV.x-0.5)*uSize.x,(aUV.y-0.5)*uSize.y,0.,1.); vY=w.y; gl_Position=uVP*w; }`;
const CANDY_FS = `
uniform sampler2D uTex; uniform float uForm,uA,uLip,uTime,uGain;
in vec2 vUV; in float vY; layout(location=0) out vec4 o;
${CANDY_LOOK}
void main(){
  float rev,ero; vec4 L=candyLook(uTex,vUV*2.-1.,uForm,uTime,uGain,rev,ero);
  float a=L.a*rev*uA;
  if(a<0.02) discard;
  vec3 col=L.rgb;
  // inside the pouch it is in shade: the part below the lip darkens gradually, so it slips into the bag instead of being cut off
  col*=1.-0.62*smoothstep(uLip+0.03,uLip-0.16,vY);
  o=vec4(col*a,a);
}`;

/** The storyboard's backdrop: a hazy cream glow that turns through sage and olive green to forest green at the edges (colours sampled from the storyboard),
 *  light rays behind the candy, and a pale cracked stone ledge for the last frame. */
const SBG_FS = `
in vec2 vUV; out vec4 o;
uniform vec3 uCam,uRight,uUp,uFwd,uPack; uniform vec2 uGC;
uniform float uTanH,uAsp,uShift,uTime,uGlow,uRays,uDark,uStone;
vec3 S(vec3 c){ return pow(c,vec3(2.2)); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*0.55+vn(p*2.03+7.1)*0.3+vn(p*4.1+3.3)*0.15; }
float crack(vec2 p){
  vec2 i=floor(p),f=fract(p); float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 r=g+h22(i+g)-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; } else if(d<d2){ d2=d; } }
  return sqrt(d2)-sqrt(d1);
}
/* the storyboard's empty frame, sampled ring by ring from the centre outwards (x = distance in half-screen units) */
vec3 ramp(float x){
  float t;
  vec3 c=S(vec3(0.985,0.972,0.846));
  t=clamp(x/0.24,0.,1.);           c=mix(c,S(vec3(0.912,0.912,0.725)),t);
  t=clamp((x-0.24)/0.17,0.,1.);    c=mix(c,S(vec3(0.808,0.827,0.604)),t);
  t=clamp((x-0.41)/0.16,0.,1.);    c=mix(c,S(vec3(0.678,0.733,0.482)),t);
  t=clamp((x-0.57)/0.16,0.,1.);    c=mix(c,S(vec3(0.525,0.627,0.365)),t);
  t=clamp((x-0.73)/0.16,0.,1.);    c=mix(c,S(vec3(0.408,0.529,0.278)),t);
  t=clamp((x-0.89)/0.17,0.,1.);    c=mix(c,S(vec3(0.310,0.447,0.216)),t);
  t=clamp((x-1.06)/0.16,0.,1.);    c=mix(c,S(vec3(0.259,0.380,0.196)),t);
  t=clamp((x-1.22)/0.48,0.,1.);    return mix(c,S(vec3(0.200,0.320,0.165)),t);
}
void main(){
  vec2 ndc=vUV*2.-1.;
  vec2 q=(ndc-uGC)*vec2(mix(1.,uAsp,0.65)/1.12,1.);   // an ellipse, stretched part of the way with the screen (the storyboard frame is 1.2 : 1)
  float n=fbm(ndc*vec2(uAsp,1.)*1.1+vec2(uTime*0.02,0.))-0.5;
  float x=1.07*length(q)/(1.+0.5*(uGlow-0.62))*(1.+0.9*uDark)*(1.+0.06*n);
  vec3 col=ramp(x);
  float ang=atan(q.y,q.x), r=length(q);
  float s1=sin(ang*9.+uTime*0.12+n*3.), s2=sin(ang*17.-uTime*0.09+1.7+n*2.), s3=sin(ang*31.+0.6);
  float ray=pow(clamp(0.5+0.5*(0.5*s1+0.35*s2+0.15*s3),0.,1.),2.2)*exp(-r*1.1)*smoothstep(0.02,0.3,r);
  col+=S(vec3(0.95,0.93,0.70))*ray*uRays*0.30;
  col=mix(vec3(dot(col,vec3(0.299,0.587,0.114))),col,1.12);   // the storyboard's greens are a little more vivid
  if(uStone>0.001){
    vec3 rd=normalize(uFwd+uRight*ndc.x*uTanH*uAsp+uUp*(ndc.y+uShift)*uTanH);
    if(rd.y<-1e-4){
      float t=(uPack.y-uCam.y)/rd.y;
      if(t>0.){
        vec3 P=uCam+rd*t; vec2 d=P.xz-uPack.xz;
        d+=(vec2(fbm(d*2.1+4.),fbm(d*2.1+9.))-0.5)*0.34;
        float e=length(d*vec2(0.72,1.05))+(fbm(d*3.2)-0.5)*0.3;
        float m=smoothstep(1.12,0.8,e);
        float cr=smoothstep(0.,0.09,crack(d*2.7+vec2(3.,7.)));
        float tex=fbm(d*8.)*0.55+fbm(d*26.)*0.45;
        vec3 st=mix(S(vec3(0.76,0.69,0.50)),S(vec3(0.96,0.89,0.66)),tex);
        st*=0.62+0.38*cr;
        st*=0.8+0.3*exp(-dot(d,d)*0.7);
        float sp=exp(-(pow(d.x/0.36,2.)+pow(d.y/0.16,2.)));
        st*=1.-0.7*sp;
        col=mix(col,st,m*uStone);
      }
    }
  }
  o=vec4(col,1.);
}`;

/** Additive light on top of everything: the flash as the leaves become the candy, the golden glow at the mouth, and the short strokes beside the pouch. */
const FX_FS = `
in vec2 vUV; out vec4 o;
uniform float uAsp; uniform vec4 uG0,uG1,uTk; uniform vec3 uC0,uC1,uTc;
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h); }
void main(){
  vec2 ndc=vUV*2.-1.; vec2 q=ndc*vec2(uAsp,1.);
  vec3 c=vec3(0.);
  vec2 d=q-uG0.xy*vec2(uAsp,1.); c+=uC0*uG0.w*exp(-dot(d,d)/(uG0.z*uG0.z));
  d=q-uG1.xy*vec2(uAsp,1.); c+=uC1*uG1.w*exp(-dot(d,d)/(uG1.z*uG1.z));
  if(uTk.w>0.001){
    vec2 ctr=uTk.xy*vec2(uAsp,1.); float u=uTk.z;
    for(int i=0;i<3;i++){
      float a=0.5+0.5*float(i); vec2 dir=vec2(cos(a),sin(a));
      float s0=uTc.x*(0.5+0.55*u), s1=uTc.x*(1.0+1.0*u);
      float dd=sdSeg(q,ctr+dir*s0,ctr+dir*s1);
      c+=vec3(1.0,0.80,0.22)*uTk.w*smoothstep(uTc.y,uTc.y*0.25,dd)*2.6;
    }
  }
  o=vec4(c,0.);
}`;

const DOWN_FS = `
in vec2 vUV; out vec4 o; uniform sampler2D uT; uniform vec2 uTexel; uniform float uThr; uniform int uFirst;
void main(){
  vec3 c=texture(uT,vUV+uTexel*vec2(-1.,-1.)).rgb+texture(uT,vUV+uTexel*vec2(1.,-1.)).rgb+texture(uT,vUV+uTexel*vec2(-1.,1.)).rgb+texture(uT,vUV+uTexel*vec2(1.,1.)).rgb; c*=0.25;
  if(uFirst==1){ float l=max(c.r,max(c.g,c.b)); c*=max(l-uThr,0.)/max(l,1e-4); }
  o=vec4(c,1.);
}`;
const BLUR_FS = `
in vec2 vUV; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){
  vec3 c=texture(uT,vUV).rgb*0.227027+(texture(uT,vUV+uDir*1.3846).rgb+texture(uT,vUV-uDir*1.3846).rgb)*0.316216+(texture(uT,vUV+uDir*3.2308).rgb+texture(uT,vUV-uDir*3.2308).rgb)*0.070270;
  o=vec4(c,1.);
}`;
const COMP_FS = `
in vec2 vUV; out vec4 o; uniform sampler2D uScene,uB0,uB1,uB2,uB3; uniform float uExpo,uBloom,uTime;
vec3 tone(vec3 x){ vec3 hi=max(x-0.72,0.); return min(x,vec3(0.72))+0.28*(1.-exp(-hi/0.28)); }
void main(){
  vec3 c=texture(uScene,vUV).rgb;
  vec3 b=texture(uB0,vUV).rgb*0.30+texture(uB1,vUV).rgb*0.30+texture(uB2,vUV).rgb*0.25+texture(uB3,vUV).rgb*0.25;
  c=c*uExpo+b*uBloom;
  vec2 q=vUV-0.5; c*=1.-0.10*smoothstep(0.4,1.0,length(q*vec2(1.15,1.0)));
  c=tone(c); c=pow(c,vec3(1./2.2));
  float g=fract(sin(dot(gl_FragCoord.xy+uTime*13.1,vec2(12.9898,78.233)))*43758.5453); c+=(g-0.5)*0.014;
  o=vec4(c,1.);
}`;

/* ───────────────────────── renderer ───────────────────────── */
export function createScene3D(canvas: HTMLCanvasElement, opts: SceneOptions): Scene3D | null {
  const ctx = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!ctx) return null;
  const gl: WebGL2RenderingContext = ctx;
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
  const ANI = gl.getExtension("EXT_texture_filter_anisotropic") as { TEXTURE_MAX_ANISOTROPY_EXT: number } | null;
  const samples = Math.min(4, (gl.getParameter(gl.MAX_SAMPLES) as number) || 0);
  let dead = false;

  const onLost = (e: Event) => { e.preventDefault(); dead = true; opts.onLost(); };
  canvas.addEventListener("webglcontextlost", onLost);

  interface Prog { p: WebGLProgram; use(): Prog; f(n: string, v: number): Prog; i(n: string, v: number): Prog; v(n: string, a: ArrayLike<number>): Prog; m4(n: string, m: Float32Array): Prog; m3(n: string, m: M3): Prog }
  const progs: WebGLProgram[] = [];
  function prog(vs: string, fs: string, name: string): Prog {
    const mk = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, HDR + src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`${name} ${type === gl.VERTEX_SHADER ? "VS" : "FS"}: ${gl.getShaderInfoLog(sh)}`);
      return sh;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name} link: ${gl.getProgramInfoLog(p)}`);
    progs.push(p);
    const L: Record<string, WebGLUniformLocation | null> = {};
    const loc = (n: string) => (n in L ? L[n] : (L[n] = gl.getUniformLocation(p, n)));
    const P: Prog = {
      p, use() { gl.useProgram(p); return P; }, f(n, v) { gl.uniform1f(loc(n), v); return P; }, i(n, v) { gl.uniform1i(loc(n), v); return P; },
      v(n, a) { const l = loc(n); if (a.length === 2) gl.uniform2fv(l, a as Float32Array); else if (a.length === 3) gl.uniform3fv(l, a as Float32Array); else gl.uniform4fv(l, a as Float32Array); return P; },
      m4(n, m) { gl.uniformMatrix4fv(loc(n), false, m); return P; }, m3(n, m) { gl.uniformMatrix3fv(loc(n), false, m3col(m)); return P; },
    };
    return P;
  }

  let P_PACK: Prog, P_LEAF: Prog, P_CANDY: Prog, P_DOWN: Prog, P_BLUR: Prog, P_COMP: Prog, P_SBG: Prog, P_FX: Prog;
  try {
    P_PACK = prog(PACK_VS, PACK_FS, "pouch"); P_LEAF = prog(LEAF_VS, LEAF_FS, "leaf"); P_CANDY = prog(CANDY_VS, CANDY_FS, "candy");
    P_SBG = prog(FS_TRI, SBG_FS, "backdrop"); P_FX = prog(FS_TRI, FX_FS, "light");
    P_DOWN = prog(FS_TRI, DOWN_FS, "down"); P_BLUR = prog(FS_TRI, BLUR_FS, "blur"); P_COMP = prog(FS_TRI, COMP_FS, "composite");
  } catch (e) {
    console.error(e);
    return null;
  }

  function grid(nx: number, ny: number) {
    const v: number[] = [], idx: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: idx.length };
  }
  const GRID_PACK = grid(44, 60), GRID_FLAP = grid(28, 6), GRID_LEAF = grid(10, 14), GRID_QUAD = grid(1, 1);
  const VAO_EMPTY = gl.createVertexArray()!;

  /* textures */
  interface Tex { t: WebGLTexture; w: number; h: number }
  async function loadTex(url: string): Promise<Tex> {
    const blob = await (await fetch(url)).blob();
    let bmp: ImageBitmap;
    try { bmp = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); } catch { bmp = await createImageBitmap(blob); }
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const w = bmp.width, h = bmp.height; bmp.close?.();
    return { t, w, h };
  }

  let TPACK: Tex | null = null, TCANDY: Tex | null = null, ready = false;
  let leafFiles: LeafFile[] = [];
  let SLEAVES: SLeaf[] | null = null;
  const LT: Array<Tex | null> = [];

  (async () => {
    try {
      const [pack, candy, meta] = await Promise.all([loadTex(opts.url("scene3d/pack-520.webp")), loadTex(opts.url("scene3d/candy-640.webp")), fetch(opts.url("scene3d/leaves.json")).then((r) => r.json() as Promise<LeafFile[]>)]);
      if (dead) return;
      TPACK = pack; TCANDY = candy; leafFiles = meta; SLEAVES = buildStoryLeaves(meta); meta.forEach(() => LT.push(null));
      // the film is shown only once every leaf it uses is on the GPU, so no leaf ever swaps its picture or pops in mid-film
      // (after a few seconds on a very slow connection it starts anyway; late leaves then borrow one that has arrived)
      const order: number[] = [];
      for (const role of ["ball", "core", "sink", "amb", "rev"]) for (const L of SLEAVES) if (L.role === role && !order.includes(L.tex)) order.push(L.tex);
      let next = 0;
      const worker = async () => {
        while (!dead && next < order.length) {
          const i = order[next++];
          try { LT[i] = await loadTex(opts.url("scene3d/leaves/" + leafFiles[i].f)); } catch { /* a missing leaf is skipped */ }
        }
      };
      const all = Promise.all([worker(), worker(), worker(), worker()]);
      await Promise.race([all, new Promise((res) => setTimeout(res, 4000))]);
      if (dead) return;
      ready = true; opts.onReady();
      await all;
    } catch (e) { console.error(e); }
  })();

  /* render targets */
  let W = 2, H = 2, shift = 0;
  let msFbo: WebGLFramebuffer | null = null, msColor: WebGLRenderbuffer | null = null, msDepth: WebGLRenderbuffer | null = null;
  interface RT { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number }
  const rtex = (w: number, h: number): RT => {
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  let scene: RT | null = null; let BL: RT[] = [], BT: RT[] = [];
  const freeRT = (r: RT) => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); };
  function allocTargets(w: number, h: number) {
    if (msFbo) gl.deleteFramebuffer(msFbo); if (msColor) gl.deleteRenderbuffer(msColor); if (msDepth) gl.deleteRenderbuffer(msDepth);
    if (scene) freeRT(scene); BL.forEach(freeRT); BT.forEach(freeRT);
    msFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msFbo);
    msColor = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msColor); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msColor);
    msDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msDepth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msDepth);
    scene = rtex(w, h);
    BL = []; BT = [];
    for (let i = 0; i < 4; i++) { const bw = Math.max(2, w >> (i + 1)), bh = Math.max(2, h >> (i + 1)); BL.push(rtex(bw, bh)); BT.push(rtex(bw, bh)); }
  }

  interface LeafLike { tex: number; lh: number; fold: number; curl: number; rip: number; p: number[]; tint: V3 }
  interface PoseLike { pos: V3; R: M3; scale: number; alpha: number; glow: number; morph?: number; fold?: number; curl?: number }
  interface CandyLike { pos: V3; R: M3; form: number; a: number }
  /** Draws leaves with depth testing. pass 0: the solid leaves (fully opaque), in any order, writing depth, edges smoothed by alpha-to-coverage, so a leaf is hidden
   *  exactly where another is in front of it and nothing pops when the order of two leaves changes. pass 1: the leaves that are still fading, far to near, premultiplied,
   *  without writing depth. Blur comes from the texture's mip level: the farther from the focus, the softer. */
  function renderLeaves(items: Array<{ L: LeafLike; P: PoseLike }>, pass: 0 | 1, cs: CandyLike, VP: Float32Array, eye: V3, fwd: V3, ti: number, focus: number, lodOff: number, lodK: number, farMax = 4.4) {
    const list: Array<{ L: LeafLike; P: PoseLike; d: number }> = [];
    for (const it of items) {
      const solid = it.P.alpha >= 0.995;
      if (solid !== (pass === 0)) continue;
      const d = dot(sub(it.P.pos, eye), fwd); if (d >= 0.25) list.push({ L: it.L, P: it.P, d });
    }
    if (!list.length) return;
    if (pass === 0) { gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    else { list.sort((a, b) => b.d - a.d); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    const cX: V3 = [cs.R[0], cs.R[3], cs.R[6]], cY: V3 = [cs.R[1], cs.R[4], cs.R[7]], cN: V3 = [cs.R[2], cs.R[5], cs.R[8]];
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TCANDY!.t); gl.activeTexture(gl.TEXTURE0);
    P_LEAF.use().m4("uVP", VP).v("uCam", eye).f("uTime", ti).i("uTex", 0).i("uCandy", 1).f("uOpaque", pass === 0 ? 1 : 0)
      .v("uCP", cs.pos).v("uCX", cX).v("uCY", cY).v("uCN", cN).v("uCS", [CANDY_W, (CANDY_W * TCANDY!.h) / TCANDY!.w]).f("uCOn", cs.a > 0.002 ? 1 : 0);
    gl.bindVertexArray(GRID_LEAF.vao);
    for (const { L, P, d } of list) {
      const tx = LT[L.tex]!;
      const lh = L.lh * P.scale, lw = lh * (tx.w / tx.h);
      gl.bindTexture(gl.TEXTURE_2D, tx.t);
      P_LEAF.m4("uModel", m4TR(P.R, P.pos)).v("uSize", [lw, lh]).f("uFold", P.fold ?? L.fold).f("uCurl", P.curl ?? L.curl).f("uRip", L.rip).f("uPh", L.p[5]).v("uTint", L.tint)
        .f("uAlpha", P.alpha).f("uGlow", P.glow).f("uMorph", P.morph ?? 0).f("uLod", clamp((Math.abs(d - focus) - lodOff) * lodK, 0, d > focus ? farMax : 4.4));
      gl.drawElements(gl.TRIANGLES, GRID_LEAF.n, gl.UNSIGNED_SHORT, 0);
    }
    if (pass === 0) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }

  function project(VP: Float32Array, q: V3): [number, number] {
    const cw = VP[3] * q[0] + VP[7] * q[1] + VP[11] * q[2] + VP[15];
    return [(VP[0] * q[0] + VP[4] * q[1] + VP[8] * q[2] + VP[12]) / cw, (VP[1] * q[0] + VP[5] * q[1] + VP[9] * q[2] + VP[13]) / cw];
  }

  /** One picture of the film at progress p, resolved into `scene`. */
  function drawStory(p: number, ti: number) {
    if (!scene || !TPACK || !TCANDY || !SLEAVES) return;
    const asp = W / H;
    const loadedIdx: number[] = [];
    LT.forEach((t, i) => { if (t) loadedIdx.push(i); });
    if (!loadedIdx.length) return;
    // until a leaf's own cut-out has arrived, it borrows one that has (the textures stream in, the leaves are interchangeable)
    const fr = storyFrame(p, ti, asp, SLEAVES, () => true);
    const leaves = fr.leaves.map(({ L, P }) => (LT[L.tex] ? { L, P } : { L: { ...L, tex: loadedIdx[L.tex % loadedIdx.length] }, P }));
    const cam = fr.cam;
    const la = lookAt(cam.eye, cam.tgt, [0, 1, 0]);
    const proj = persp(cam.fov, asp, 0.05, 60); proj[9] = shift;
    const VP = m4mul(proj, la.view);
    const tanH = Math.tan(cam.fov / 2), focus = len(sub(cam.tgt, cam.eye));
    const cs = fr.candy, ps = fr.pouch;

    gl.bindFramebuffer(gl.FRAMEBUFFER, msFbo); gl.viewport(0, 0, W, H);
    gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(VAO_EMPTY);
    P_SBG.use().v("uCam", cam.eye).v("uRight", la.right).v("uUp", la.up).v("uFwd", la.fwd).v("uPack", PACK_BASE).v("uGC", project(VP, fr.glowAt))
      .f("uTanH", tanH).f("uAsp", asp).f("uShift", shift).f("uTime", ti).f("uGlow", fr.glow).f("uRays", fr.rays).f("uDark", fr.dark).f("uStone", fr.stone);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // the glows (the flash as the leaves become the candy, the golden light at the mouth) sit behind the candy and the pouch, so they light the scene without washing the candy out
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const f0 = project(VP, fr.flash.at), f1 = project(VP, fr.burst.at);
    P_FX.use().f("uAsp", asp).v("uG0", [f0[0], f0[1], 0.34, fr.flash.k * 0.6]).v("uC0", [0.62, 0.95, 0.3]).v("uG1", [f1[0], f1[1], 0.2, fr.burst.k * 0.85]).v("uC1", [1.0, 0.76, 0.26])
      .v("uTk", [0, 0, 0, 0]).v("uTc", [0.12, 0.012, 0]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);

    // the pouch
    if (ps.show) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TPACK.t);
      const dPack = len(sub(ps.base, cam.eye));
      P_PACK.use().m4("uVP", VP).f("uOpen", ps.open).f("uInfl", ps.infl).f("uFlap", ps.flap).v("uSq", [ps.sq, ps.rock, ps.yaw, 0]).v("uBase", ps.base).v("uCam", cam.eye).i("uTex", 0)
        .f("uLod", clamp((Math.abs(dPack - focus) - 0.8) * 0.9, 0, 3.5));
      for (const part of [1, 0, 2]) { P_PACK.i("uPart", part); const g = part === 2 ? GRID_FLAP : GRID_PACK; gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    } else { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); }

    // the solid leaves first (they hide each other correctly), then the candy photo under / behind them, then the leaves that are still fading, in front
    renderLeaves(leaves, 0, cs, VP, cam.eye, la.fwd, ti, focus, 0.3, 2.3, 1.7);

    // the candy (photo)
    if (cs.a > 0.002) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindTexture(gl.TEXTURE_2D, TCANDY.t);
      P_CANDY.use().m4("uVP", VP).m4("uModel", m4TR(cs.R, cs.pos)).v("uSize", [CANDY_W, (CANDY_W * TCANDY.h) / TCANDY.w])
        .f("uForm", cs.form).f("uA", cs.a).f("uLip", ps.mouth).f("uTime", ti).f("uGain", 1.18).i("uTex", 0);
      gl.bindVertexArray(GRID_QUAD.vao); gl.drawElements(gl.TRIANGLES, GRID_QUAD.n, gl.UNSIGNED_SHORT, 0);
    }

    renderLeaves(leaves, 1, cs, VP, cam.eye, la.fwd, ti, focus, 0.3, 2.3, 1.7);

    // the short strokes beside the mouth, on top (the glows are behind everything, see above)
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const tk = project(VP, fr.tick.at);
    P_FX.use().f("uAsp", asp).v("uG0", [0, 0, 1, 0]).v("uC0", [0, 0, 0]).v("uG1", [0, 0, 1, 0]).v("uC1", [0, 0, 0])
      .v("uTk", [tk[0], tk[1], fr.tick.u, fr.tick.k]).v("uTc", [0.12, 0.012, 0]);
    gl.bindVertexArray(VAO_EMPTY); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  function post(src: RT, ti: number, bloom: number) {
    gl.bindVertexArray(VAO_EMPTY); gl.activeTexture(gl.TEXTURE0);
    let prev: RT = src;
    for (let i = 0; i < 4; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, BL[i].f); gl.viewport(0, 0, BL[i].w, BL[i].h); gl.bindTexture(gl.TEXTURE_2D, prev.t);
      P_DOWN.use().i("uT", 0).v("uTexel", [1 / prev.w, 1 / prev.h]).f("uThr", 0.85).i("uFirst", i === 0 ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, BT[i].f); gl.bindTexture(gl.TEXTURE_2D, BL[i].t); P_BLUR.use().i("uT", 0).v("uDir", [1 / BL[i].w, 0]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, BL[i].f); gl.bindTexture(gl.TEXTURE_2D, BT[i].t); P_BLUR.use().i("uT", 0).v("uDir", [0, 1 / BL[i].h]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      prev = BL[i];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    P_COMP.use();
    const bind = (u: string, tex: RT, unit: number) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex.t); P_COMP.i(u, unit); };
    bind("uScene", src, 0); bind("uB0", BL[0], 1); bind("uB1", BL[1], 2); bind("uB2", BL[2], 3); bind("uB3", BL[3], 4);
    P_COMP.f("uExpo", 0.95).f("uBloom", bloom).f("uTime", ti);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  return {
    setSize(cssW, cssH, dpr, quality, topInset = 0) {
      if (dead) return;
      shift = topInset / Math.max(1, cssH);
      const k = Math.min(dpr, 1.5) * clamp(quality, 0.4, 1);
      const w = Math.max(2, Math.round(cssW * k)), h = Math.max(2, Math.round(cssH * k));
      if (w === W && h === H && scene) return;
      W = w; H = h; canvas.width = w; canvas.height = h;
      allocTargets(w, h);
    },
    draw(p, idle) {
      if (dead || !ready || !scene) return;
      drawStory(p, idle);
      post(scene, idle, 0.42);
    },
    dispose() {
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      if (TPACK) { gl.deleteTexture(TPACK.t); TPACK = null; }
      if (TCANDY) { gl.deleteTexture(TCANDY.t); TCANDY = null; }
      LT.forEach((t) => { if (t) gl.deleteTexture(t.t); });
      LT.length = 0;
      if (msFbo) { gl.deleteFramebuffer(msFbo); msFbo = null; }
      if (msColor) { gl.deleteRenderbuffer(msColor); msColor = null; }
      if (msDepth) { gl.deleteRenderbuffer(msDepth); msDepth = null; }
      if (scene) { freeRT(scene); scene = null; }
      BL.forEach(freeRT); BL = [];
      BT.forEach(freeRT); BT = [];
      [GRID_PACK, GRID_FLAP, GRID_LEAF, GRID_QUAD].forEach((g) => {
        gl.deleteVertexArray(g.vao);
        gl.deleteBuffer(g.vbo);
        gl.deleteBuffer(g.ibo);
      });
      gl.deleteVertexArray(VAO_EMPTY);
      progs.forEach((p) => gl.deleteProgram(p));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
