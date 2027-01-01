/* The heavier graphics: surface textures made from noise, light scattering in the air, clouds with real volume,
   particles that live on the graphics card, grown trees and boulders. view.js owns one of these and land.js borrows it. */
function GFX(D){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},lerp=(a,b,k)=>a+(b-a)*k;
const hash=(x,y,z=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul((z|0)+11,1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},wrap=(i,n)=>((i%n)+n)%n;
const U={sa:{value:new D.Color('#3a8ae6')},sb:{value:new D.Color('#c8ecff')},t:{value:0},low:0};

/* ---------- surfaces: height first, then slope, roughness and hollows from it; every picture tiles ---------- */
const S=256,pn=(x,y,n,s)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),i0=wrap(i,n),i1=wrap(i+1,n),j0=wrap(j,n),j1=wrap(j+1,n);return lerp(lerp(hash(i0,j0,s),hash(i1,j0,s),a),lerp(hash(i0,j1,s),hash(i1,j1,s),a),b)},
 fb=(x,y,n,s,o=4)=>{let v=0,a=.5;for(let i=0;i<o;i++){v+=pn(x*n,y*n,n,s+i)*a;n*=2;a*=.5}return v/(1-a*2)},
 cell=(x,y,n,s)=>{x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y);let a=9,b=9;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const k=wrap(i+p,n),l=wrap(j+q,n),d=Math.hypot(i+p+hash(k,l,s)-x,j+q+hash(k,l,s+1)-y);if(d<a){b=a;a=d}else if(d<b)b=d}return[a,b-a]};
const KIND={
 ground:{k:2.2,h:(x,y)=>{const[c]=cell(x,y,22,3);return fb(x,y,6,1)*.55+(1-c)*.3+pn(x*64,y*64,64,9)*.15},r:h=>.98-h*.16},
 rock:{k:5,h:(x,y)=>{const w=fb(x,y,4,31,3)*.25,[,e]=cell(x+w,y+w,5,21),[,f]=cell(x-w,y+w*.5,13,25);return(1-Math.abs(fb(x,y,4,20)*2-1))*.5+sm(0,.16,e)*.3+sm(0,.14,f)*.1+pn(x*48,y*48,48,27)*.1},r:h=>.9-h*.28},
 wood:{k:3,h:(x,y)=>{return Math.abs(Math.sin((x+fb(x,y,3,41,2)*.18)*6.2832*9))*.4+pn(x*64,y*6,64,43)*.4+pn(x*32,y*32,32,44)*.2},r:h=>.82-h*.2},
 build:{k:2.4,h:(x,y)=>fb(x,y,10,50)*.6+pn(x*80,y*80,80,55)*.25+sm(.02,.1,cell(x,y,4,57)[1])*.15,r:h=>.86-h*.3}};
const made={};function surface(n){if(made[n])return made[n];const{k,h,r}=KIND[n],H=new Float32Array(S*S),o=new Uint8Array(S*S*4);let lo=9,hi=-9;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const v=H[j*S+i]=h(i/S,j/S);lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<H.length;i++)H[i]=(H[i]-lo)/(hi-lo);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=(j*S+i)*4,a=(H[j*S+wrap(i-1,S)]-H[j*S+wrap(i+1,S)])*k,b=(H[wrap(j-1,S)*S+i]-H[wrap(j+1,S)*S+i])*k,l=Math.hypot(a,b,1),v=H[j*S+i];o[q]=(a/l*.5+.5)*255;o[q+1]=(b/l*.5+.5)*255;o[q+2]=clamp(r(v),0,1)*255;o[q+3]=v*255}
 const t=made[n]=new D.DataTexture(o,S,S);t.wrapS=t.wrapT=D.RepeatWrapping;t.magFilter=D.LinearFilter;t.minFilter=D.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// a physically based material. The texture is laid on from three sides, so nothing stretches on a cliff
const TRI=`uniform sampler2D tP,tQ;uniform vec3 sa,sb;varying vec3 vWP,vWN;vec3 wN;float pR,pH,pM;
 vec4 tri3(sampler2D t,float s,inout vec3 n,float k){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 a=texture2D(t,vWP.zy*s),b=texture2D(t,vWP.xz*s),c=texture2D(t,vWP.xy*s);vec3 d=vec3(0.,a.yx*2.-1.)*w.x+vec3(b.x*2.-1.,0.,b.y*2.-1.)*w.y+vec3(c.xy*2.-1.,0.)*w.z;n=normalize(n+d*k);return a*w.x+b*w.y+c*w.z;}`;
function pbr(n,o={}){const{scale=.35,bump=1,color='',sway,second,gain,head,metal,...rest}=o,m=new D.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,...rest});
 m.onBeforeCompile=s=>{const low=U.low;s.uniforms.tP={value:surface(n)};if(second)s.uniforms.tQ={value:surface(second)};s.uniforms.sa=U.sa;s.uniforms.sb=U.sb;s.uniforms.uT=U.t;sway?.(s);
  s.vertexShader='varying vec3 vWP,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec4 q=vec4(position,1.);vec3 r=objectNormal;
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;r=mat3(instanceMatrix)*r;
  #endif
  vWP=(modelMatrix*q).xyz;vWN=normalize(mat3(modelMatrix)*r);}`);
  s.fragmentShader=(low?'#define LOWQ\n':'')+TRI+'\n'+(o.head||'')+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  wN=normalize(vWN)*(gl_FrontFacing?1.:-1.);pM=0.;
  #ifdef LOWQ
  pR=.9;pH=.6;
  #else
  {vec4 q=tri3(tP,${scale.toFixed(3)},wN,${bump.toFixed(2)});pR=q.b;pH=q.a;}
  #endif
  ${color}
  diffuseColor.rgb*=.74+.42*pH;
  ${o.metal?'pM=smoothstep(.09,.03,distance(normalize(vColor.rgb+.001),normalize(vec3(1.,.851,.561))))*step(.8,vColor.r);pR=mix(pR,.34,pM);':''}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(pR,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=pM*.35;')
  .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(wN,0.)).xyz);')
  .replace('#include <output_fragment>',`{vec3 V=normalize(cameraPosition-vWP),r=reflect(-V,wN);float f=.04+.96*pow(1.-max(dot(V,wN),0.),5.),g=1.-pR;vec3 sky=mix(sb,sa,smoothstep(-.1,.75,r.y))*smoothstep(-.35,.15,r.y);outgoingLight+=sky*mix(vec3(f*g*.9),vec3(.42,.3,.12),pM);outgoingLight*=${(o.gain||1.16).toFixed(2)};}
  #include <output_fragment>`)};
 m.customProgramCacheKey=()=>'pbr'+n+scale+bump+color.length+U.low+!!sway+!!o.metal+(o.gain||0);return m}

/* ---------- light scattering in the air (Rayleigh for the blue, Mie for the haze round the sun) ---------- */
const BR=[5.8e-6,13.5e-6,33.1e-6],RE=6.36e6,RA=6.44e6;
const SCAT=`const float RE=6.36e6,RA=6.44e6;const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);const float BM=9e-6;
 float top(float r,float m){return -r*m+sqrt(max(r*r*(m*m-1.)+RA*RA,0.));}
 vec2 depth(vec3 p,vec3 s){float r=length(p),m=dot(p,s)/r,d=top(r,m)/4.;vec2 o=vec2(0.);for(int i=0;i<4;i++){float h=max(length(p+s*d*(float(i)+.5))-RE,0.);o+=exp(-h/vec2(8e3,1.2e3))*d;}return o;}
 vec3 air(vec3 v,vec3 s){vec3 p=vec3(0.,RE+300.,0.);float l=top(p.y,v.y),mu=dot(v,s);vec2 o=vec2(0.);vec3 R=vec3(0.),M=vec3(0.);float a=0.;for(int i=0;i<14;i++){float b=pow((float(i)+1.)/14.,2.)*l,d=b-a;vec3 q=p+v*(a+d*.5);a=b;vec2 e=exp(-max(length(q)-RE,0.)/vec2(8e3,1.2e3))*d;o+=e;float sh=smoothstep(-.1,.02,dot(normalize(q),s));vec2 u=o+depth(q,s);vec3 T=exp(-(BR*u.x+BM*1.1*u.y))*sh;R+=T*e.x;M+=T*e.y;}
  float g=.76;return 20.*(R*BR*.0597*(1.+mu*mu)+M*BM*.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)));}`;
// the same sums on the processor, for the few colours that fog, water and light need
function air(v,s){const top=(r,m)=>-r*m+Math.sqrt(Math.max(r*r*(m*m-1)+RA*RA,0)),p=[0,RE+300,0],l=top(p[1],v[1]),mu=v[0]*s[0]+v[1]*s[1]+v[2]*s[2];let a=0,o0=0,o1=0;const R=[0,0,0],M=[0,0,0];for(let i=0;i<14;i++){const b=((i+1)/14)**2*l,d=b-a,k=a+d/2,q=[v[0]*k,p[1]+v[1]*k,v[2]*k];a=b;const r=Math.hypot(...q),h=Math.max(r-RE,0),e0=Math.exp(-h/8e3)*d,e1=Math.exp(-h/1.2e3)*d;o0+=e0;o1+=e1;const m=(q[0]*s[0]+q[1]*s[1]+q[2]*s[2])/r,sh=sm(-.1,.02,m),L=top(r,m)/4;let u0=o0,u1=o1;for(let j=0;j<4;j++){const w=L*(j+.5),H=Math.max(Math.hypot(q[0]+s[0]*w,q[1]+s[1]*w,q[2]+s[2]*w)-RE,0);u0+=Math.exp(-H/8e3)*L;u1+=Math.exp(-H/1.2e3)*L}for(let c=0;c<3;c++){const T=Math.exp(-(BR[c]*u0+9.9e-6*u1))*sh;R[c]+=T*e0;M[c]+=T*e1}}
 const g=.76,pm=.1194*((1-g*g)*(1+mu*mu))/((2+g*g)*Math.pow(1+g*g-2*g*mu,1.5));return[0,1,2].map(c=>Math.pow(1-Math.exp(-20*(R[c]*BR[c]*.0597*(1+mu*mu)+M[c]*9e-6*pm)*1.9),1/2.2))}
const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',sc=new D.Scene(),oc=new D.OrthographicCamera(-1,1,1,-1,0,1),qd=new D.Mesh(new D.PlaneGeometry(2,2));qd.frustumCulled=false;sc.add(qd);
const full=(f,u)=>new D.ShaderMaterial({vertexShader:vs,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false}),go=(R,m,t)=>{qd.material=m;R.setRenderTarget(t);R.render(sc,oc)};
const SUN={value:new D.Vector3(0,1,0)},LIT={value:new D.Vector3(0,1,0)},lut=new D.WebGLRenderTarget(96,64,{type:D.HalfFloatType,depthBuffer:false}),lutM=full(SCAT+'varying vec2 u;uniform vec3 s;void main(){float el=u.y*u.y*1.5708,az=u.x*3.14159,c=cos(el);vec3 S=normalize(s),h=normalize(vec3(length(S.xz),S.y,0.));gl_FragColor=vec4(air(vec3(c*cos(az),sin(el),c*sin(az)),h),1.);}',{s:SUN});
// colour of the clear sky in a direction, read from the small picture above
const SKY='uniform sampler2D lut;uniform vec3 su;vec3 clear(vec3 v){float el=asin(clamp(v.y,0.,1.));vec2 a=normalize(v.xz+1e-5),b=normalize(su.xz+1e-5);vec3 L=texture2D(lut,vec2(acos(clamp(dot(a,b),-1.,1.))/3.14159,sqrt(el/1.5708))).rgb;vec3 c=pow(1.-exp(-L*1.75),vec3(.4545));return clamp(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.45),0.,1.);}';

/* ---------- clouds: a layer of air marched through step by step, with light marched towards the sun ---------- */
const CN=48;let noise3=null;function noise(){if(noise3)return noise3;const o=new Uint8Array(CN**3),v3=(x,y,z,n,s)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-i),b=f(y-j),c=f(z-k),H=(p,q,r)=>hash(wrap(i+p,n)+wrap(j+q,n)*57,wrap(k+r,n),s);return lerp(lerp(lerp(H(0,0,0),H(1,0,0),a),lerp(H(0,1,0),H(1,1,0),a),b),lerp(lerp(H(0,0,1),H(1,0,1),a),lerp(H(0,1,1),H(1,1,1),a),b),c)};
 const pt=[];const n=6;for(let i=0;i<n**3;i++)pt.push([hash(i,1,70),hash(i,2,70),hash(i,3,70)]);const wor=(x,y,z)=>{x*=n;y*=n;z*=n;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let d=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const p=pt[wrap(i+a,n)+n*(wrap(j+b,n)+n*wrap(k+c,n))],e=(i+a+p[0]-x)**2+(j+b+p[1]-y)**2+(k+c+p[2]-z)**2;if(e<d)d=e}return 1-Math.sqrt(d)};
 for(let k=0;k<CN;k++)for(let j=0;j<CN;j++)for(let i=0;i<CN;i++){const x=i/CN,y=j/CN,z=k/CN,p=v3(x*4,y*4,z*4,4,1)*.55+v3(x*8,y*8,z*8,8,2)*.3+v3(x*16,y*16,z*16,16,3)*.15;o[i+CN*(j+CN*k)]=clamp((p*.55+wor(x,y,z)*.6-.18)*1.15,0,1)*255}
 const t=noise3=new D.Data3DTexture(o,CN,CN,CN);t.format=D.RedFormat;t.minFilter=t.magFilter=D.LinearFilter;t.wrapS=t.wrapT=t.wrapR=D.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
const cu={n3:{value:null},iv:{value:new D.Matrix4()},cp:{value:new D.Vector3()},L:LIT,t:U.t,cl:{value:new D.Color()},cs:{value:new D.Color()},hz:U.sb,cov:{value:.5},steps:{value:28}};
const cloudT=new D.WebGLRenderTarget(4,4,{depthBuffer:false}),cloudM=full(`precision highp sampler3D;varying vec2 u;uniform sampler3D n3;uniform mat4 iv;uniform vec3 cp,L,cl,cs,hz;uniform float t,cov;uniform int steps;
 const float A=150.,B=330.;float den(vec3 p,bool fine){float h=(p.y-A)/(B-A);if(h<0.||h>1.)return 0.;vec3 q=p+vec3(t*3.5,0.,t*1.6);float c=texture(n3,vec3(q.xz*.00052,.37)).r*.65+texture(n3,vec3(q.xz*.0013,.81)).r*.35;c=smoothstep(.60-cov*.38,.78-cov*.26,c);float d=texture(n3,q*vec3(.0034,.0042,.0034)).r;float pr=smoothstep(0.,.07,h)*(1.-smoothstep(.22+c*.5,.4+c*.6,h));d=d*.75+c*.62-1.+pr*.45;if(d<=0.||pr<=0.)return 0.;if(fine)d-=(1.-texture(n3,q*.0165+vec3(0.,t*.006,0.)).r)*.2*(1.-d);return clamp(d*5.5,0.,1.)*pr;}
 void main(){vec4 f=iv*vec4(u*2.-1.,1.,1.);vec3 v=normalize(f.xyz/f.w-cp);if(v.y<.012){gl_FragColor=vec4(0.);return;}float a=(A-cp.y)/v.y,b=min((B-cp.y)/v.y,a+900.);if(a>5200.){gl_FragColor=vec4(0.);return;}
  float ds=(b-a)/float(steps),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),T=1.,mu=dot(v,L);vec3 C=vec3(0.);float ph=mix(.62,1.55,pow(max(mu,0.),6.));
  for(int i=0;i<40;i++){if(i>=steps||T<.03)break;vec3 p=cp+v*(a+ds*(float(i)+j));float d=den(p,true);if(d>.01){float o=0.;for(int k=1;k<5;k++)o+=den(p+L*(float(k*k)*5.),false)*float(k);float li=max(exp(-o*.42),exp(-o*.1)*.55)*(1.-exp(-d*6.)*.2);float h=clamp((p.y-A)/(B-A),0.,1.);vec3 c=mix(cs*(.82+.25*h),cl,clamp(li*ph,0.,1.15));float e=exp(-d*ds*.075);C+=T*(1.-e)*c;T*=e;}}
  float al=1.-T,k=exp(-a/2300.);C=mix(hz*al,C,k);gl_FragColor=vec4(C,al)*smoothstep(.012,.05,v.y)*smoothstep(5200.,3600.,a);}`,cu);
const CLOUD='uniform sampler2D tC;uniform vec2 rs;vec4 cloud(){vec2 p=gl_FragCoord.xy/rs,e=vec2(textureSize(tC,0));e=.75/e;return(texture2D(tC,p+e*vec2(1.,.4))+texture2D(tC,p+e*vec2(-.4,1.))+texture2D(tC,p+e*vec2(-1.,-.4))+texture2D(tC,p+e*vec2(.4,-1.)))*.25;}';
let key='';function before(R,cam,q,w,h){const k=SUN.value.toArray().map(v=>v.toFixed(3)).join();if(k!==key){key=k;go(R,lutM,lut)}if(q<2){const f=q?7:4,a=Math.ceil(w/f),b=Math.ceil(h/f);if(cloudT.width!==a||cloudT.height!==b)cloudT.setSize(a,b);cu.n3.value=noise();cu.iv.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).invert();cu.cp.value.copy(cam.position);cu.steps.value=q?18:30;go(R,cloudM,cloudT)}R.setRenderTarget(null)}

/* ---------- particles: the graphics card works out where each one is ---------- */
const PN=5200,pu={ht:{value:null},flat:{value:0},P:{value:new D.Vector3()},uT:U.t,kind:{value:0},amt:{value:0},nt:{value:0},px:{value:600},L:{value:new D.Color('#fff')},em:{value:new D.Color('#ffb060')}};
function air3(size){const b=new D.BufferGeometry(),s=new Float32Array(PN*4);for(let i=0;i<s.length;i++)s[i]=Math.random();b.setAttribute('position',new D.BufferAttribute(new Float32Array(PN*3),3));b.setAttribute('s',new D.BufferAttribute(s,4));
 const m=new D.Points(b,new D.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:pu,vertexShader:`attribute vec4 s;uniform sampler2D ht;uniform vec3 P,L,em;uniform float flat_,uT,amt,nt,px;uniform int kind;varying vec4 vc;varying vec3 sh;
 float gh(vec2 p){if(flat_>.5)return 0.;vec2 q=clamp(p*.5,vec2(0.),vec2(${size-2}.)),i=floor(q),f=q-i;ivec2 c=ivec2(i);return max(mix(mix(texelFetch(ht,c,0).r,texelFetch(ht,c+ivec2(1,0),0).r,f.x),mix(texelFetch(ht,c+ivec2(0,1),0).r,texelFetch(ht,c+ivec2(1,1),0).r,f.x),f.y),0.);}
 void main(){float B=46.,H=15.,w=s.w,a=s.x*6.283,z;vec3 V=vec3(.9,0.,.45),c=vec3(1.);float sz=.05,al=1.,add=0.,sp=.0,shape=0.;int k=kind;bool fly=nt>.45&&s.w<.3&&(k==0||k==3||k==7||k==4);
  if(k==0){c=mix(vec3(1.,.97,.8),vec3(1.,.9,.55),s.y);sz=.025+.03*w;sp=.12*(w-.4);V*=.7;al=step(.62,s.x)*.6*smoothstep(6.,2.,s.z*15.);add=.6;}
  else if(k==1){c=w<.4?vec3(.95,.5,.2):w<.75?vec3(.85,.3,.16):vec3(.98,.75,.3);sz=.16+.1*s.y;sp=-.95-w*.5;V*=1.7;shape=1.;}
  else if(k==2){c=vec3(1.);sz=.05+.07*w*w;sp=-1.25-w*1.2;V*=2.;al=.9;}
  else if(k==3||k==7){c=k==3?mix(vec3(1.,.72,.82),vec3(1.,.9,.94),s.y):mix(vec3(1.,.95,.8),vec3(1.,.82,.5),s.y);sz=.11+.07*w;sp=-.6-w*.4;V*=1.4;shape=1.;}
  else if(k==4){c=mix(vec3(1.,.75,.25),vec3(1.,.95,.6),s.y);sz=.05+.06*w;sp=.35+.35*w;V*=.25;add=1.;}
  else if(k==5){c=mix(vec3(.3,.75,1.),vec3(.75,1.,1.),s.y);sz=.05+.07*w;sp=.45+.4*w;V*=.2;add=1.;}
  else if(k==6){c=vec3(.78,.84,.95);sz=.5;sp=-17.-w*5.;V=vec3(2.6,0.,1.);shape=2.;al=.3;}
  else{c=em;sz=.035+.05*w;sp=.5+.6*w;V=vec3(.15,0.,-.1);add=1.;H=6.;}
  if(fly){c=vec3(.78,1.,.42);sz=.11;sp=0.;V*=.15;add=1.;shape=0.;}
  vec2 p=mod(s.xy*B-P.xz+V.xz*uT,B)-B*.5;float ed=smoothstep(B*.5,B*.36,length(p));p+=P.xz;float g=gh(p),y=mod(s.z*H+sp*uT,H);if(fly){y=.5+s.z*1.8+sin(uT*.7+a)*.4;al=smoothstep(.1,.8,sin(uT*(1.+w*2.)+a*3.));}
  if(k!=6){p+=vec2(sin(uT*.8+a+y),cos(uT*.7+a*2.+y))*(shape>.5?.55:.3);}
  vec3 q=vec3(p.x,g+y,p.y);vec3 d=q-P-vec3(0.,1.,0.);float l=length(d);q+=d/max(l,.01)*smoothstep(1.7,.3,l)*.9;
  vec4 e=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(sz*px/max(-e.z,.1),64.);al*=ed*amt*smoothstep(.8,2.4,-e.z)*smoothstep(0.,.25,y)*smoothstep(H,H*.85,y);
  vc=vec4(c*(add>.5?vec3(1.):L),al);sh=vec3(shape,add,a+uT*(1.5+w*2.5));if(al<.01)gl_Position=vec4(2.,2.,2.,1.);}`.replace(/flat_/g,'flat1'),
 fragmentShader:`varying vec4 vc;varying vec3 sh;void main(){vec2 p=gl_PointCoord*2.-1.;float a;if(sh.x>1.5){a=smoothstep(.07,.0,abs(p.x+p.y*.14))*smoothstep(1.,.5,abs(p.y));}else if(sh.x>.5){float c=cos(sh.z),s=sin(sh.z);p=mat2(c,-s,s,c)*p;p.y/=.25+.6*abs(cos(sh.z*1.7));a=smoothstep(1.,.85,length(vec2(p.x,p.y*(1.5+p.x*.7))*1.1));}else{float r=length(p);a=sh.y>.5?exp(-r*r*5.)*(1.-r*r)+smoothstep(.34,.1,r):smoothstep(1.,.35,r);a=clamp(a,0.,1.);}a*=vc.a;if(a<.01)discard;gl_FragColor=vec4(vc.rgb*a,a*(1.-sh.y*.85));}`}));
 pu.flat1=pu.flat;m.material.uniforms=pu;m.frustumCulled=false;m.renderOrder=3;return m}
// sparks: a ring of 4096 that are thrown once and then left to the card
const SN=4096,sb={},sg=new D.BufferGeometry();for(const[k,n]of[['position',3],['v',3],['m',4],['c',3]]){sb[k]=new D.BufferAttribute(new Float32Array(SN*n),n);sb[k].setUsage(D.DynamicDrawUsage);sg.setAttribute(k,sb[k])}sb.m.array.fill(-99);let sn=0,lo=SN,hi=0;const col=new D.Color();
const sparks=new D.Points(sg,new D.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{uT:U.t,px:pu.px},vertexShader:`attribute vec3 v,c;attribute vec4 m;uniform float uT,px;varying vec4 vc;void main(){float t=uT-m.x,k=t/m.y;if(t<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 p=position+v*(1.-exp(-3.2*t))/3.2;p.y-=m.w*t*t;p+=vec3(sin(uT*3.+position.x*9.+m.z*80.),0.,cos(uT*2.7+position.z*9.+m.z*60.))*.18*k;vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=min(m.z*(1.-k*k)*px/max(-e.z,.1),64.);vc=vec4(mix(vec3(1.,1.,.92),c,smoothstep(0.,.3,k)),smoothstep(1.,.6,k));}`,fragmentShader:'varying vec4 vc;void main(){float r=length(gl_PointCoord*2.-1.),a=clamp(exp(-r*r*6.)*(1.-r*r)*.8+smoothstep(.42,.15,r),0.,1.)*vc.a;if(a<.01)discard;gl_FragColor=vec4(vc.rgb*a,a*.25);}'}));sparks.frustumCulled=false;sparks.renderOrder=4;
function spark(x,y,z,c,n,v,life=.7){col.set(c);for(let i=0;i<n;i++){const k=sn++%SN,a=Math.random()*6.283,u=Math.random()*1.5-.35,r=Math.sqrt(Math.max(0,1-u*u)),s=v*(.35+Math.random()*.9);sb.position.setXYZ(k,x,y,z);sb.v.setXYZ(k,Math.cos(a)*r*s,u*s+.6,Math.sin(a)*r*s);sb.m.setXYZW(k,U.t.value,life*(.5+Math.random()*.8),.1+Math.random()*.16,1.2+Math.random()*1.8);sb.c.setXYZ(k,col.r,col.g,col.b);lo=Math.min(lo,k);hi=Math.max(hi,k)}}
function flush(){if(hi<lo)return;for(const k in sb){const b=sb[k];b.updateRange.offset=lo*b.itemSize;b.updateRange.count=(hi-lo+1)*b.itemSize;b.needsUpdate=true}lo=SN;hi=0}

/* ---------- things that are grown instead of drawn ---------- */
const V=(x,y,z)=>new D.Vector3(x,y,z);
// a trunk that splits, and splits again; returns the wood and where the leaves go
function grow(seed,o){const P=[],N=[],K=[],I=[],tips=[];let n=0;const r=()=>hash(seed,n++,77),ca=new D.Color(o.bark[0]),cb=new D.Color(o.bark[1]),q=new D.Quaternion();
 const limb=(p,d,len,r0,r1,lv)=>{const seg=lv?3:5,side=lv>1?4:lv?5:8;let base=P.length/3,a=p.clone(),dir=d.clone();const bend=V(r()-.5,lv?.28:.05,r()-.5).multiplyScalar(lv?.55:.28);let ref=Math.abs(dir.y)>.9?V(1,0,0):V(0,1,0);for(let i=0;i<=seg;i++){const u=i/seg,rr=(lv||i?lerp(r0,r1,u):r0*1.75)*(lv?1:1+.1*Math.sin(i*2.1+seed)),x=ref.clone().cross(dir).normalize(),y=dir.clone().cross(x);for(let j=0;j<=side;j++){const t=j/side*6.2832,w=!lv&&i<2?1+.28*Math.max(0,Math.cos(t*3+seed))*(1-i*.6):1,nx=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));P.push(a.x+nx.x*rr*w,a.y+nx.y*rr*w,a.z+nx.z*rr*w);N.push(nx.x,nx.y,nx.z);const c=cb.clone().lerp(ca,clamp(a.y/3.4,0,1)*.8+.2*(j%2));K.push(c.r,c.g,c.b);if(i<seg&&j<side){const A=base+i*(side+1)+j,B=A+side+1;I.push(A,A+1,B,B,A+1,B+1)}}if(i<seg){a.addScaledVector(dir,len/seg);dir.addScaledVector(bend,1/seg).normalize()}}
  if(lv>=o.levels){tips.push([a.x,a.y,a.z]);return}const m=lv?2+(r()>.6):o.split,s0=r()*6.283;for(let i=0;i<m;i++){const t=s0+i*6.283/m+(r()-.5)*.7,sp=o.spread*(.7+r()*.6),x=ref.clone().cross(dir).normalize(),y=dir.clone().cross(x),nd=dir.clone().multiplyScalar(Math.cos(sp)).addScaledVector(x,Math.sin(sp)*Math.cos(t)).addScaledVector(y,Math.sin(sp)*Math.sin(t));nd.y+=o.up||0;limb(a.clone().addScaledVector(dir,-.06-i*.12*(lv?0:1)),nd.normalize(),len*(lv?.7:.56)*(.85+r()*.35),r1*.86,r1*.45,lv+1)}};
 limb(V(0,-.45,0),V((r()-.5)*.22,1,(r()-.5)*.22).normalize(),o.len,o.r,o.r*.55,0);const g=new D.BufferGeometry();for(const[k,a]of[['position',P],['normal',N],['color',K]])g.setAttribute(k,new D.Float32BufferAttribute(a,3));g.setIndex(I);return{g,tips}}
// a boulder: a ball cut by random planes, then roughened
function boulder(seed,detail=5){const n3=(x,y,z,s)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),a=f(x-i),b=f(y-j),c=f(z-k),H=(p,q,r)=>hash(i+p+(j+q)*57,k+r,s);return lerp(lerp(lerp(H(0,0,0),H(1,0,0),a),lerp(H(0,1,0),H(1,1,0),a),b),lerp(lerp(H(0,0,1),H(1,0,1),a),lerp(H(0,1,1),H(1,1,1),a),b),c)};
 const cut=[...Array(11)].map((_,i)=>{const u=hash(seed,i,1)*1.5-.5,a=hash(seed,i,2)*6.283,r=Math.sqrt(Math.max(0,1-u*u));return[V(Math.cos(a)*r,u,Math.sin(a)*r).normalize(),.62+hash(seed,i,3)*.26]});
 const at=d=>{let r=1.08;for(const[n,k]of cut){const c=d.dot(n);if(c>.01)r=Math.min(r,k/c)}r*=.93+(1-Math.abs(n3(d.x*2.6+9,d.y*2.6+9,d.z*2.6+9,seed)*2-1))*.1+n3(d.x*7+9,d.y*7+9,d.z*7+9,seed+1)*.045;return d.clone().multiplyScalar(r).multiply(V(1,.84,1)).add(V(0,.25,0))};
 const g=new D.IcosahedronGeometry(1,detail),p=g.attributes.position,N=[],K=[],d=V(),t=V(),b=V();for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();(Math.abs(d.y)>.9?t.set(0,d.z,-d.y):t.set(-d.z,0,d.x)).normalize();b.crossVectors(d,t).normalize();const c=at(d),e=.07,n=at(t.clone().multiplyScalar(e).add(d).normalize()).sub(c).cross(at(b.clone().multiplyScalar(e).add(d).normalize()).sub(c)).normalize();if(n.dot(d)<0)n.negate();p.setXYZ(i,c.x,c.y,c.z);N.push(n.x,n.y,n.z);const k=.72+.28*sm(-.3,.9,c.y)+.06*(n.y>.5);K.push(k,k*.985,k*.97)}
 g.setAttribute('normal',new D.Float32BufferAttribute(N,3));g.setAttribute('color',new D.Float32BufferAttribute(K,3));g.deleteAttribute('uv');return g}
return{U,SUN,LIT,cu,pu,pbr,surface,air,lut,SKY,CLOUD,cloudT,before,particles:air3,sparks,spark,flush,grow,boulder}}
