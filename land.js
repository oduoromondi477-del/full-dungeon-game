/* The Vale: the open world above the stair. The first half shapes the island (the same every time);
   the second half, LAND.scene, draws it. Distances here are metres; game.js uses 8 "pixels" to a metre. */
const LAND=(()=>{
const N=176,S=N+1,SIZE=N*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},lerp=(a,b,k)=>a+(b-a)*k;
const hash=(x,y,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s+7,1274126177);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const noise=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),a),lerp(hash(i,j+1,s),hash(i+1,j+1,s),a),b)};
const fbm=(x,y,s=0)=>noise(x,y,s)*.55+noise(x*2.1,y*2.1,s+1)*.28+noise(x*4.3,y*4.3,s+2)*.17;

/* ---------- places ---------- */
const SPOT={village:{x:176,z:270,r:25,h:4.5},view:{x:206,z:288,r:6,h:12},gate:{x:176,z:166,r:24,h:9},l0:{x:118,z:228,r:14,h:7.5},l1:{x:286,z:180,r:15,h:17},l2:{x:176,z:60,r:15,h:35},isle:{x:66,z:172,r:9,h:1.8},cape:{x:262,z:258,r:8,h:10}};
const LAMPS=[{...SPOT.l0,n:'Meadow Lantern'},{...SPOT.l1,n:'Amber Lantern'},{...SPOT.l2,n:'Snow Lantern'}];
// paths are [x, z, height] points; the ground is pressed to meet them, so every main place can be walked to
const PATHS=[[[176,270,4.5],[168,240,5.5],[184,205,7],[176,166,9]],[[168,240,5.5],[142,238,6.5],[118,228,7.5]],[[176,166,9],[212,182,10],[246,166,13.5],[286,180,17]],[[176,166,9],[198,138,13],[226,112,20],[208,84,29],[176,60,35]],[[118,228,7.500],[98,200,4],[84,184,1.400]],[[184,205,7],[224,226,7],[262,258,10]]];
const WAYS=[{x:176,z:256,n:'Lanternrest'},{x:160,z:178,n:'The Stair Gate'},{x:128,z:222,n:'Meadow Rise'},{x:274,z:172,n:'Amber Wood'},{x:188,z:70,n:'Snowhead'},{x:88,z:188,n:'Mirror Lake'},{x:256,z:252,n:'Gull Cape'}];
const WINDS=[{x:198,z:148},{x:262,z:150},{x:216,z:70},{x:104,z:236},{x:276,z:246}];
const HOUSES=[{x:160,z:283,r:.7},{x:193,z:281,r:-.8},{x:157,z:264,r:1.5},{x:196,z:263,r:-1.5,mill:1}];
const seg=(x,z,p,q)=>{const a=q[0]-p[0],b=q[1]-p[1],k=clamp(((x-p[0])*a+(z-p[1])*b)/(a*a+b*b),0,1);return[Math.hypot(x-p[0]-a*k,z-p[1]-b*k),lerp(p[2],q[2],k)]};
const road=(x,z)=>{let d=1e9,h=0;for(const l of PATHS)for(let i=1;i<l.length;i++){const s=seg(x,z,l[i-1],l[i]);if(s[0]<d){d=s[0];h=s[1]}}return[d,h]};
const bell=(x,z,a,b,w,d)=>Math.exp(-((x-a)**2/(2*w*w)+(z-b)**2/(2*d*d)));

function shape(x,z){const d=Math.hypot(x-176,(z-172)*1.02)/(150+noise(x/38,z/38,9)*34),land=sm(1.04,.74,d);
 let h=-8+land*11.5+(fbm(x/44,z/44,3)-.42)*17*land;
 const mt=bell(x,z,182,46,42,36);h+=mt*40*(.7+.6*Math.abs(noise(x/17,z/17,5)*2-1));h+=bell(x,z,292,168,32,46)*13;h-=bell(x,z,66,172,28,32)*13;
 const q=5.5,f=h/q,tr=q*(Math.floor(f)+sm(.55,.86,f-Math.floor(f))),k=clamp(sm(.42,.62,noise(x/52,z/52,12))+mt*.9,0,1);if(h>2)h=lerp(h,tr,k*.92);
 const[pd,ph]=road(x,z);h=lerp(h,ph+(noise(x/6,z/6,2)-.5)*.5,sm(12,3.2,pd));
 for(const k in SPOT){const s=SPOT[k],e=Math.hypot(x-s.x,z-s.z);h=lerp(h,s.h+(noise(x/7,z/7,4)-.5)*.35,sm(s.r+(k==='view'?5:9),s.r-2,e))}
 return h}
const HT=new Float32Array(S*S);for(let j=0;j<S;j++)for(let i=0;i<S;i++)HT[j*S+i]=shape(i*2,j*2);
const hv=(i,j)=>i<0||j<0||i>=S||j>=S?-8:HT[j*S+i];
// exact height on the drawn triangles
function h(x,z){const a=x/2,b=z/2,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,p=hv(i,j),q=hv(i+1,j),r=hv(i,j+1);if(u+v<1)return p+(q-p)*u+(r-p)*v;const s=hv(i+1,j+1);return s+(r-s)*(1-u)+(q-s)*(1-v)}
const nrm=(x,z,o=[0,0,0])=>{const a=h(x-.7,z)-h(x+.7,z),b=h(x,z-.7)-h(x,z+.7),l=Math.hypot(a,1.4,b);o[0]=a/l;o[1]=1.4/l;o[2]=b/l;return o};

/* what a foe can stand on: 1 ground, 0 cliff or trunk, 4 water */
const tiles=new Uint8Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=[hv(i,j),hv(i+1,j),hv(i,j+1),hv(i+1,j+1)],lo=Math.min(...c),hi=Math.max(...c);tiles[j*N+i]=lo<-.5?4:hi-lo>2.3?0:1}
const tileAt=(x,z)=>{const i=x>>1,j=z>>1;return i<0||j<0||i>=N||j>=N?4:tiles[j*N+i]};
const region=(x,z)=>{const y=h(x,z);if(z<112&&y>14)return 2;if(x>228+noise(z/20,1,8)*14&&z<226)return 1;if(x<108)return 3;return 0};
const NAMES=['Lantern Meadows','Amber Wood','Snowhead','Mirror Lake'];
const calmAt=(x,z,m)=>Object.values(SPOT).every(s=>Math.hypot(x-s.x,z-s.z)>s.r+m)&&road(x,z)[0]>3+m*.5;

/* ---------- trees and rocks ---------- */
const obs=new Map(),trees=[],rocks=[];const block=(x,z,r,t=9)=>{const o={x,z,r,t};for(let j=(z-r-1)>>1;j<=(z+r+1)>>1;j++)for(let i=(x-r-1)>>1;i<=(x+r+1)>>1;i++){const k=j*N+i;obs.has(k)?obs.get(k).push(o):obs.set(k,[o])}};
for(let j=4;j<N-4;j+=2)for(let i=4;i<N-4;i+=2){const x=i*2+hash(i,j,21)*3.6,z=j*2+hash(i,j,22)*3.6,y=h(x,z),r=region(x,z),d=noise(x/24,z/24,30),w=hash(i,j,23);if(tileAt(x,z)!==1||y<1.2||!calmAt(x,z,1.5))continue;
 if(w<(r===1?.42:r===2?.34:.4)*sm(.38,.68,d)+(r===1?.08:.012)){const kind=r===2?2:r===1?1:(noise(x/40,z/40,31)>.62||r===3&&w<.1)?3:0;trees.push({x,z,y,k:kind,s:.8+hash(i,j,24)*.6,r:hash(i,j,25)*6.3,c:hash(i,j,26)});tiles[(z>>1)*N+(x>>1)]=0;block(x,z,.55)}
 else if(w>.965){const s=.6+hash(i,j,27)*1.7;rocks.push({x,z,y,s,r:hash(i,j,28)*6,k:r===2?1:0});if(s>.9){tiles[(z>>1)*N+(x>>1)]=0;block(x,z,s*.85,s*1.2)}}}
for(const o of HOUSES){block(o.x,o.z,o.mill?3:4.2);for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)tiles[((o.z>>1)+j)*N+(o.x>>1)+i]=0}
LAMPS.forEach(l=>block(l.x,l.z,1.6));

/* ---------- where foes and treasure go ---------- */
const reach=new Uint8Array(N*N);{const q=[(256>>1)*N+(176>>1)];reach[q[0]]=1;for(let i=0;i<q.length;i++)for(const d of[1,-1,N,-N]){const n=q[i]+d;if(tiles[n]===1&&!reach[n]){reach[n]=1;q.push(n)}}}
function scatter(n,gap,seed,ok,taken=[]){const out=[];for(let i=0;i<9000&&out.length<n;i++){const x=20+hash(i,seed,40)*(SIZE-40),z=20+hash(i,seed,41)*(SIZE-40);if(tileAt(x,z)===1&&ok(x,z)&&[...out,...taken].every(o=>Math.hypot(o.x-x,o.z-z)>gap))out.push({x,z,y:h(x,z)})}return out}
const can=(x,z)=>reach[(z>>1)*N+(x>>1)],open=(x,z)=>{for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(tileAt(x+i*2,z+j*2)!==1)return false;return true};
const camps=[];[6,4,3,3].forEach((n,g)=>camps.push(...scatter(n,g===2?18:26,10+g,(x,z)=>region(x,z)===g&&can(x,z)&&(g===2||open(x,z))&&calmAt(x,z,g===2?3:6),camps).map(c=>({...c,g}))));
const chests=scatter(16,20,2,(x,z)=>calmAt(x,z,4)&&h(x,z)>1.5,camps);
const high=scatter(24,15,3,(x,z)=>{const y=h(x,z);return y>4&&y>h(x+7,z)+1.2&&(y>h(x,z+7)+.6||y>h(x,z-7)+.6)},chests);
const motes=high.map((m,i)=>({...m,y:m.y+(i%3?1.5:4.5)}));

/* ---------- colours, shared by the ground, the grass and the map ---------- */
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255),mixc=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
const PAL={g:[hex('#8fc64f'),hex('#6aae4a')],a:[hex('#dda447'),hex('#c47a3c')],s:[hex('#f4f8ff'),hex('#dbe8f8')],l:[hex('#8fd07a'),hex('#5fb592')],sand:hex('#f2dfae'),road:hex('#d9bd8a'),rock:hex('#a59c9c'),bed:hex('#c9c08c')};
const COL=new Uint8Array(S*S*4);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=i*2,z=j*2,y=HT[j*S+i],n=fbm(x/22,z/22,50),[pd]=road(x,z);let c=mixc(...PAL.g,sm(.3,.7,n)),g=1;
 const wa=sm(222,246,x+(noise(z/14,x/14,51)-.5)*20)*sm(236,216,z),ws=sm(15,21,y+(n-.5)*8)*sm(124,104,z),wl=sm(118,90,x);c=mixc(c,mixc(...PAL.l,sm(.3,.7,n)),wl);c=mixc(c,mixc(...PAL.a,sm(.3,.7,n)),wa);c=mixc(c,mixc(...PAL.s,sm(.3,.7,n)),ws);g*=1-ws*.94;
 const wd=sm(3,1.6,pd+(noise(x/3,z/3,52)-.5)*2);c=mixc(c,PAL.road,wd*(1-ws*.6)*.9);g*=1-wd;
 for(const k of['village','gate','l0','l1','l2']){const s=SPOT[k],e=Math.hypot(x-s.x,z-s.z),w=sm(s.r*.55,s.r*.3,e+(n-.5)*8);c=mixc(c,PAL.road,w*.8);g*=1-w}
 const wsd=sm(1.5,.6,y+(n-.5)*1.2);c=mixc(c,y<-.3?mixc(PAL.sand,PAL.bed,sm(-.3,-3,y)):PAL.sand,wsd);g*=1-wsd;const sl=Math.hypot(hv(i+1,j)-hv(i-1,j),hv(i,j+1)-hv(i,j-1))/4;g*=sm(1,.7,sl);
 const o=(j*S+i)*4;for(let q=0;q<3;q++)COL[o+q]=clamp(c[q]*255,0,255);COL[o+3]=g*255}
// soft shade under the trees
for(const t of trees)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const a=Math.round(t.x/2)+i,b=Math.round(t.z/2)+j,d=Math.hypot(a*2-t.x,b*2-t.z),o=(b*S+a)*4,k=1-.2*sm(4.5,1,d);if(a>0&&b>0&&a<S&&b<S)for(let q=0;q<3;q++)COL[o+q]*=k}

/* ---------- the paper map ---------- */
let mapCv;function map(){if(mapCv)return mapCv;const c=mapCv=document.createElement('canvas');c.width=c.height=S*2;const x=c.getContext('2d'),im=x.createImageData(S*2,S*2);
 for(let j=0;j<S*2;j++)for(let i=0;i<S*2;i++){const a=i,b=j,y=h(a,b),o=((b>>1)*S+(a>>1))*4,p=(j*S*2+i)*4,sh=clamp(1+(h(a-2,b-2)-y)*-.09,.72,1.18),lv=y>0&&Math.floor(y/5.5)!==Math.floor(h(a+1,b+1)/5.5)?.86:1;const w=y<0,d=sm(0,-6,y);
  for(let q=0;q<3;q++)im.data[p+q]=w?lerp([150,216,220][q],[74,140,190][q],d):COL[o+q]*sh*lv;im.data[p+3]=255}
 x.putImageData(im,0,0);x.fillStyle='#2f5a3a66';for(const t of trees){x.fillStyle=['#3f8a4a90','#b0562a90','#5a8a9a90','#e58aa890'][t.k];x.beginPath();x.arc(t.x,t.z,1.7,0,7);x.fill()}return c}

/* ================= drawing ================= */
const GLN=`float hs(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float cloudy(vec2 p,float t){return 1.-.17*smoothstep(.48,.6,vn(p*.016+t*vec2(.03,.012))*.7+vn(p*.05+t*.03)*.3);}
`;
function scene(D,X){const{toon,fuse,geo,part,sph,cone,cyl,box,tor,cap,oct,lathe,tri,tex,mix,grad,GOLD,inkM}=X,C=c=>new D.Color(c),g=new D.Group(),far=[],T={value:0},SUN={value:new D.Vector3(.4,.8,.4)},LIT={value:C('#fff')},PP={value:new D.Vector3()},st=['#e6dccb','#a89c98'];
 const htex=new D.DataTexture(HT,S,S,D.RedFormat,D.FloatType);htex.needsUpdate=true;const ctex=new D.DataTexture(COL,S,S);ctex.magFilter=ctex.minFilter=D.LinearFilter;ctex.needsUpdate=true;
 const FOG={fc:{value:C('#fff')},fn:{value:70},ff:{value:300}};
 const SAMP=`uniform sampler2D ht,ct;float hx(vec2 p){vec2 q=p*.5,i=floor(q),f=fract(q);vec2 e=vec2(1.,0.);
 #define F(o) texelFetch(ht,ivec2(clamp(i+o,0.,${S-1}.)),0).r
 float a=F(e.yy),b=F(e.xy),c=F(e.yx),d=F(e.xx);return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`;
 /* ground */
 {const b=new D.BufferGeometry(),p=new Float32Array(S*S*3),k=new Float32Array(S*S*3),ix=[];for(let j=0;j<S;j++)for(let i=0;i<S;i++){const o=j*S+i;p.set([i*2,HT[o],j*2],o*3);k.set([COL[o*4]/255,COL[o*4+1]/255,COL[o*4+2]/255],o*3);if(i<N&&j<N){const a=o,q=o+1,r=o+S,s=o+S+1;if(Math.max(HT[a],HT[q],HT[r],HT[s])>-7.9)ix.push(a,r,q,q,r,s)}}
  b.setAttribute('position',new D.BufferAttribute(p,3));b.setAttribute('color',new D.BufferAttribute(k,3));b.setIndex(ix);b.computeVertexNormals();
  const m=new D.MeshToonMaterial({vertexColors:true,gradientMap:grad});m.onBeforeCompile=s=>{s.uniforms.uT=T;s.vertexShader='varying vec3 vWp;varying float vNy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;vNy=normal.y;');
   s.fragmentShader='varying vec3 vWp;varying float vNy;uniform float uT;\n'+GLN+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float n1=vn(vWp.xz*1.1),n2=vn(vWp.xz*.17);diffuseColor.rgb*=.95+.07*smoothstep(.45,.55,n1)+.06*n2;float rk=smoothstep(.85,.79,vNy+(n1-.5)*.1);
   float ly=vn(vec2(vWp.y*1.1+vn(vWp.xz*.35)*2.6,dot(vWp.xz,vec2(.13,.09))));vec3 ro=mix(vec3(.66,.6,.64),vec3(.86,.79,.75),smoothstep(.4,.47,ly));ro=mix(ro,vec3(.98,.92,.85),smoothstep(.64,.69,ly));float ck=vn(vec2(dot(vWp.xz,vec2(.7,-.6)),vWp.y*.22)*1.5);ro*=1.-.16*smoothstep(.05,.02,abs(ck-.5));
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(ro,ro*diffuseColor.rgb*1.4,.16),rk);diffuseColor.rgb*=cloudy(vWp.xz,uT);`)};
  const o=new D.Mesh(b,m);o.receiveShadow=true;o.castShadow=true;g.add(o)}
 /* sea */
 const sea=new D.Mesh(new D.PlaneGeometry(1400,1400).rotateX(-Math.PI/2).translate(SIZE/2,0,SIZE/2),new D.ShaderMaterial({transparent:true,uniforms:{ht:{value:htex},ct:{value:ctex},uT:T,L:LIT,sun:SUN,...FOG},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:SAMP+GLN+`varying vec3 w;uniform float uT,fn,ff;uniform vec3 L,fc,sun;void main(){vec2 p=w.xz;float hh=(p.x<0.||p.y<0.||p.x>${SIZE}.||p.y>${SIZE}.)?-8.:hx(p);float d=-hh+sin(uT*.9+p.x*.12+p.y*.09)*.07;if(d<-.02)discard;
  vec3 c=mix(vec3(.50,.93,.88),vec3(.13,.58,.80),smoothstep(.2,3.2,d));c=mix(c,vec3(.09,.38,.70),smoothstep(3.,8.,d));float a=vn(p*.35+uT*.25),b=vn(p*.35-uT*.2+9.);float rp=smoothstep(.035,.0,abs(a-b))*smoothstep(180.,20.,distance(p,cameraPosition.xz));c+=rp*.16;
  float fo=smoothstep(.34,.26,d+(vn(p*1.3+uT*.4)-.5)*.22)+smoothstep(.06,.02,abs(d-.62-.22*sin(uT*.8+vn(p*.2)*6.))+(vn(p*1.6)-.5)*.1)*.7;c=mix(c,vec3(1.),clamp(fo,0.,1.)*.85);
  vec3 v=normalize(cameraPosition-w);vec3 n=normalize(vec3((a-.5)*.5,1.,(b-.5)*.5));float sp=pow(max(dot(reflect(-normalize(sun),n),v),0.),90.);c+=smoothstep(.3,.6,sp)*.7;float fr=pow(1.-max(v.y,0.),4.);c*=L;c=mix(c,fc,fr*.45);
  float f=smoothstep(fn,ff,distance(w,cameraPosition));gl_FragColor=vec4(mix(c,fc,f),mix(.62,.96,smoothstep(0.,2.4,d)));}`}));sea.renderOrder=-1;g.add(sea);
 /* sky */
 const sk={a:{value:C('#2f7fe0')},b:{value:C('#c4ebff')},cl:{value:C('#fff')},cs:{value:C('#a8c8e8')},st:{value:0},sun:SUN,sc:{value:C('#fff4dc')},uT:T};
 const sky=new D.Mesh(new D.SphereGeometry(500,32,20),new D.ShaderMaterial({side:D.BackSide,depthWrite:false,uniforms:sk,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}',
  fragmentShader:GLN+`varying vec3 d;uniform vec3 a,b,cl,cs,sc,sun;uniform float st,uT;float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.4)*.15+vn(p*9.)*.08;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,normalize(sun)),0.);c+=sc*(pow(s,8.)*.16+pow(s,60.)*.3);c=mix(c,vec3(1.,1.,.96),smoothstep(.9975,.9982,s));
  if(st>.01){vec2 q=v.xz/(v.y+.35)*70.;float h=hs(floor(q));vec2 f=fract(q)-.5;c+=st*step(.975,h)*smoothstep(.16,.0,length(f))*(.6+.4*sin(uT*2.+h*90.));}
  if(v.y>.015){float an=atan(v.z,v.x);float a2=an-sign(an)*6.28318,sk=.5*smoothstep(2.3,3.14159,abs(an));vec2 p=vec2(an*2.6+uT*.004,v.y*5.2),p2=vec2(a2*2.6+uT*.004,v.y*5.2);float base=mix(fb(p*1.3+vec2(0.,1.)),fb(p2*1.3+vec2(0.,1.)),sk);float m=smoothstep(.05,.16,v.y)*smoothstep(.62,.2,v.y);float k=smoothstep(.50,.545,base*(.55+.62*m));float up=mix(fb(p*1.3+vec2(.03,1.13)),fb(p2*1.3+vec2(.03,1.13)),sk);float li=smoothstep(-.02,.07,base-up);c=mix(c,mix(cs,cl,li),k*.94);
   vec2 w=v.xz/(v.y+.12)*1.1+uT*.008;float z=smoothstep(.56,.78,fb(w*vec2(1.,2.6)));c=mix(c,cl,z*.32*smoothstep(.25,.6,v.y));}
  gl_FragColor=vec4(c,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-2;g.add(sky);
 /* grass and flowers wrap round the player, so there is always some nearby and never any far away */
 const RAD=38,turf=(n,geoIn,fl)=>{const b=new D.InstancedBufferGeometry();b.index=geoIn.index;for(const k in geoIn.attributes)b.setAttribute(k,geoIn.attributes[k]);const o=new Float32Array(n*4);for(let i=0;i<n*4;i++)o[i]=Math.random();b.setAttribute('o',new D.InstancedBufferAttribute(o,4));b.instanceCount=n;
  const m=new D.Mesh(b,new D.ShaderMaterial({side:D.DoubleSide,uniforms:{ht:{value:htex},ct:{value:ctex},uT:T,L:LIT,P:PP,...FOG},vertexShader:SAMP+GLN+`attribute vec4 o;attribute float k;uniform vec3 P;uniform float uT;varying vec3 vc;varying float vd;
  void main(){vec2 w=mod(o.xy*${2*RAD}.-P.xz+${RAD}.,${2*RAD}.)-${RAD}.+P.xz;vec4 c=textureLod(ct,(w*.5+.5)/${S}.,0.);float di=distance(w,P.xz);float s=smoothstep(.45,.8,c.a)*smoothstep(${RAD}.,${RAD-12}.,di)*(.65+o.z*.7);${fl?'s*=step(.52,vn(w*.09))*step(.5,vn(w*.4+7.));':'s*=.7+.6*vn(w*.12);'}
  float a=o.w*6.283;mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=position*s;q.xz=r*q.xz;float hy=hx(w);vec3 p=vec3(w.x,hy-.04,w.y)+q;
  float gust=vn(w*.07-uT*vec2(.55,.3));float b=position.y*position.y;p.xz+=vec2(.75,.4)*(gust-.35)*b*.9+sin(uT*2.6+w.x*1.3+w.y)*.05*b;vec2 aw=p.xz-P.xz;float pu=smoothstep(1.3,.2,length(aw))*step(abs(P.y-hy),1.2);p.xz+=normalize(aw+.001)*pu*b*.7;p.y-=pu*b*.35;
  float cd=cloudy(w,uT);vec3 base=c.rgb*cd;${fl?'vec3 pe=o.z<.33?vec3(1.,.98,.92):o.z<.6?vec3(1.,.78,.3):o.z<.8?vec3(.98,.6,.72):vec3(.62,.68,1.);vc=k>.5?pe*cd:base*.8;':'vc=base*mix(vec3(.9,.94,.9),vec3(1.2,1.2,1.02)+gust*.16,k);'}
  vec4 e=viewMatrix*vec4(p,1.);vd=length(e.xyz);gl_Position=projectionMatrix*e;if(s<.05)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:'uniform vec3 L,fc;uniform float fn,ff;varying vec3 vc;varying float vd;void main(){gl_FragColor=vec4(mix(vc*L,fc,smoothstep(fn,ff,vd)),1.);}'}));m.frustumCulled=false;g.add(m);return m};
 const mesh=(P,K,I)=>{const b=new D.BufferGeometry();b.setAttribute('position',new D.Float32BufferAttribute(P,3));b.setAttribute('k',new D.Float32BufferAttribute(K,1));b.setIndex(I);return b};
 const blades=(()=>{const P=[],K=[],I=[];for(let b=0;b<6;b++){const a=b*1.05+hash(b,1)*.6,c=Math.cos(a),s=Math.sin(a),q=.16+hash(b,2)*.34,x=Math.cos(b*2.4)*q,z=Math.sin(b*2.4)*q,t=.3+hash(b,3)*.32,w=.045,ln=.12+hash(b,4)*.14,o=P.length/3;for(const[u,y,l]of[[-w,0,0],[w,0,0],[-w*.8,t*.5,ln*.3],[w*.8,t*.5,ln*.3],[0,t,ln]]){P.push(x+c*u-s*l,y,z+s*u+c*l);K.push(y/t)}I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)}return mesh(P,K,I)})();
 const bloom=(()=>{const P=[-.015,0,0,.015,0,0,0,.42,0],K=[0,0,0],I=[0,1,2];for(let i=0;i<5;i++){const a=i*1.257,b=a+.5,c=a-.5,o=P.length/3;P.push(0,.42,0,Math.cos(c)*.1,.46,Math.sin(c)*.1,Math.cos(a)*.15,.45,Math.sin(a)*.15,Math.cos(b)*.1,.46,Math.sin(b)*.1);K.push(1,1,1,1);I.push(o,o+1,o+2,o,o+2,o+3)}return mesh(P,K,I)})();
 const turfs=[turf(15000,blades),turf(2600,bloom,1)];
 /* trees */
 const leafT=tex(128,128,x=>{for(let i=0;i<34;i++){const a=i*2.4,r=Math.sqrt(i/34)*46;x.save();x.translate(64+Math.cos(a)*r,64+Math.sin(a)*r);x.rotate(a+1);const v=205+hash(i,3)*50|0;x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.moveTo(-15,0);x.quadraticCurveTo(0,-11,15,0);x.quadraticCurveTo(0,11,-15,0);x.fill();x.restore()}});
 const sway=s=>{s.uniforms.uT=T;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.3+instanceMatrix[3].z*.2;transformed.xz+=vec2(sin(uT*1.1+ph+position.y),cos(uT*.9+ph+position.x))*.05*max(position.y-1.,0.)*.6;\n#endif')};
 const leafM=new D.MeshToonMaterial({map:leafT,alphaTest:.5,side:D.DoubleSide,vertexColors:true,gradientMap:grad});leafM.onBeforeCompile=s=>{sway(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;if(vViewPosition.z<9.&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)+.5>(vViewPosition.z-5.))discard;')};
 const crown=(balls,n,sz,seed)=>{const P=[],Nn=[],Uv=[],K=[],q=new D.Quaternion(),v=new D.Vector3(),e=new D.Euler();let i=0,lo=1e9,hi=-1e9;for(const b of balls){lo=Math.min(lo,b[1]-b[3]);hi=Math.max(hi,b[1]+b[3])}
  for(const[bx,by,bz,br]of balls)for(let k=0;k<n;k++,i++){const u=hash(i,1,seed)*2-1,a=k*2.4+hash(i,2,seed),r=Math.sqrt(1-u*u),nx=Math.cos(a)*r,ny=u,nz=Math.sin(a)*r,cx=bx+nx*br*.78,cy=by+ny*br*.7,cz=bz+nz*br*.78,s=sz*(.8+hash(i,3,seed)*.5);v.set(nx,ny+.25,nz).normalize();q.setFromUnitVectors(new D.Vector3(0,0,1),v);q.multiply(new D.Quaternion().setFromEuler(e.set((hash(i,4,seed)-.5)*.9,(hash(i,5,seed)-.5)*.9,hash(i,6,seed)*6)));
   const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new D.Vector3(a*s,b*s,0).applyQuaternion(q).add(new D.Vector3(cx,cy,cz)));for(const w of[0,1,2,0,2,3]){const p=c[w];P.push(p.x,p.y,p.z);const m=new D.Vector3(p.x-bx,(p.y-by)*1.1+.25,p.z-bz).normalize();Nn.push(m.x,m.y,m.z);Uv.push(w===1||w===2?1:0,w>1?1:0);const t=.72+.34*clamp((p.y-lo)/(hi-lo),0,1);K.push(t,t,t*.98)}}
  const g=new D.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',Nn,3],['uv',Uv,2],['color',K,3]])g.setAttribute(k,new D.Float32BufferAttribute(a,s));return g};
 const bark=(c,d)=>fuse([[lathe([[.42,-.4],[.27,.3],[.2,1.4],[.15,2.6],[.06,3.4]],8),[c,d]],[cyl(.05,.1,1.4,6),c,[.42,2.3,.1],[0,0,-.9]],[cyl(.05,.09,1.2,6),c,[-.38,2.6,-.1],[.2,0,.8]]]);
 const oak=crown([[0,4.1,0,1.75],[1.25,3.4,.3,1.15],[-1.15,3.5,-.3,1.2],[.1,3.3,-1.2,1.05],[-.2,3.3,1.2,1.05]],17,.72,1),blos=crown([[0,3.9,0,1.5],[1.4,3.5,-.2,1.05],[-1.4,3.6,.3,1.1],[0,3.2,1.3,.95]],17,.62,2);
 const pine=fuse([[cyl(.12,.24,1.6,7),'#7a5648',[0,.6,0]],...[0,1,2,3].flatMap(i=>[[cone(1.5-i*.3,1.7,9),['#4f9a86','#2c6a68'],[0,1.9+i*.95,0],[0,i,0]],[cone(1.24-i*.27,1,9),['#ffffff','#e2f0fc'],[0,2.28+i*.95,0],[0,i,0]]])]);
 const barkM=toon(),TINT=[['#7cc04a','#5aa84a','#96cc52'],['#f08a3a','#e2603a','#f4b544'],['#fff','#f0f6ff','#fff'],['#ffb0c8','#ffc8d8','#f898b8']],o=new D.Object3D();
 const inst=(geoI,mat,list,tint,shadow=true)=>{if(!list.length)return;const m=new D.InstancedMesh(geoI,mat,list.length);list.forEach((t,i)=>{o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.r,0);o.scale.setScalar(t.s);if(t.f)o.scale.y*=t.f;o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,C(tint(t)))});m.castShadow=shadow;m.receiveShadow=false;m.frustumCulled=false;g.add(m);m.cx=list.reduce((s,t)=>s+t.x,0)/list.length;m.cz=list.reduce((s,t)=>s+t.z,0)/list.length;far.push(m)};
 const cells=(list,f)=>{const q={};for(const t of list)(q[(t.x/60|0)+','+(t.z/60|0)]??=[]).push(t);Object.values(q).forEach(f)},br=[bark('#a87858','#6b4a42'),bark('#8a6a5a','#54403e'),0,bark('#7a5a5a','#4a3640')];
 for(const k of[0,1,2,3])cells(trees.filter(t=>t.k===k),l=>{const tn=t=>TINT[k][t.c*3|0];if(k===2)inst(pine,barkM,l,tn);else{inst(br[k],barkM,l,()=>'#fff');inst(k===3?blos:oak,leafM,l,tn)}});
 const rockG=(()=>{const a=new D.IcosahedronGeometry(1,1),p=a.attributes.position;for(let i=0;i<p.count;i++){const v=new D.Vector3().fromBufferAttribute(p,i),k=.78+noise(v.x*2+5,v.y*2+v.z*3+5,7)*.45;p.setXYZ(i,v.x*k,v.y*k*.8+.25,v.z*k)}a.computeVertexNormals();return fuse([[a,['#ffffff','#a8a0a8']]])})();cells(rocks,l=>inst(rockG,barkM,l,t=>t.k?'#dbe6f4':'#c9beb8'));
 /* buildings and ruins */
 const mt=toon(),md=toon({side:D.DoubleSide}),still={},at=(k,f,x,z,r=0,s=1,y)=>{if(!/^(step|sky|gate)/.test(k)){const c=(x/60|0)+','+(z/60|0);(still[c]??=[]).push([geo('L'+k,f),x,y??h(x,z),z,r]);return}const p=part(geo('L'+k,f),mt,g,[x,(y??h(x,z)),z]);p.rotation.y=r;p.scale.setScalar(s);p.cx=x;p.cz=z;far.push(p);return p};
 const roof=(w,d,y,ht,c)=>[-1,1].map(m=>[box(w,.22,Math.hypot(d,ht)+.5),[c,mix(c,'#5b2a3a',.35)],[0,y+ht/2,m*d/2],[m*Math.atan2(ht,d),0,0]]);
 const house=c=>()=>[[box(6,.8,5),st,[0,.1,0]],[box(5.6,3,4.6),['#fff4dc','#e8cfa8'],[0,1.9,0]],...[-2.75,2.75].flatMap(x=>[-2.25,2.25].map(z=>[box(.32,3.1,.32),'#9a6a4a',[x,1.9,z]])),[box(5.8,.26,.3),'#9a6a4a',[0,3.3,2.25]],[box(5.8,.26,.3),'#9a6a4a',[0,3.3,-2.25]],[cone(3.25,2.4,3),'#fff0d0',[0,0,0],[0,0,0],0.001],...roof(7,2.9,3.2,2.5,c),[box(7.1,.3,.35),GOLD,[0,5.85,0]],[box(1.3,2.1,.14),'#8c5a3e',[0,1.5,2.34]],[tor(.65,.1,Math.PI),GOLD,[0,2.5,2.36]],...[-1.9,1.9].flatMap(x=>[[box(1,1,.12),['#bff0ff','#6fb8d8'],[x,2.1,2.32]],[box(1.2,.14,.2),'#9a6a4a',[x,1.55,2.36]],[box(.08,1,.16),'#9a6a4a',[x,2.1,2.34]],...[-.35,0,.35].map((q,i)=>[sph(.16,8,6),['#ff9fb8','#ffd05e','#fff'][i],[x+q,1.68,2.48]])]),...[-1,1].map(m=>[tri(-0,0,-2.4*m,0,0,2.4*m,0,2.3,0),'#fff0d0',[m*2.8,3.3,0]]),[box(.8,1.8,.8),st,[1.8,5.3,-1]]];
 HOUSES.forEach((o,i)=>{if(!o.mill)at('house'+i,house(['#e0705a','#5a9ac0','#e8a04a'][i%3]),o.x,o.z,o.r);else{at('mill',()=>[[cyl(2,2.9,7.5,12),['#fff4dc','#e0c8a4'],[0,3.6,0]],[tor(2.35,.13),'#9a6a4a',[0,3.8,0],[1.57,0,0]],[cone(2.7,2.6,12),['#5a9ac0','#3a6a94'],[0,8.6,0]],[sph(.25),GOLD,[0,10,0]],[box(1.2,2.1,.4),'#8c5a3e',[0,1.4,2.65]],[cyl(.18,.18,1.4,8),'#9a6a4a',[0,7,2.4],[1.57,0,0]]],o.x,o.z,o.r);blade=part(geo('Lsail',()=>[[sph(.35),GOLD],...[0,1,2,3].flatMap(i=>[[box(.16,5,.12),'#9a6a4a',[Math.sin(i*1.571)*2.4,Math.cos(i*1.571)*2.4,0],[0,0,-i*1.571]],[box(1.1,3.8,.05),['#fff','#ffe0b0'],[Math.sin(i*1.571)*2.9+Math.cos(i*1.571)*.55,Math.cos(i*1.571)*2.9-Math.sin(i*1.571)*.55,0],[0,0,-i*1.571]]])]),mt,g,[o.x+Math.sin(o.r)*3.1,h(o.x,o.z)+7,o.z+Math.cos(o.r)*3.1]);blade.rotation.y=o.r}});
 var blade;const lampPost=()=>[[cyl(.07,.1,2.6,8),'#6b4a42',[0,1.3,0]],[box(.7,.08,.08),'#6b4a42',[.25,2.55,0]],[cyl(.17,.2,.4,6),['#fff3c0','#ffc85a'],[.52,2.2,0]],[cone(.27,.2,6),GOLD,[.52,2.5,0]]],posts=[];
 for(const l of PATHS.slice(0,4))for(let i=1;i<l.length;i++){const[a,b]=[l[i-1],l[i]],n=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.floor(n/17);for(let k=0;k<=m;k++){const q=(k+.5)/(m+1),s=k%2?1:-1,x=lerp(a[0],b[0],q)+s*(b[1]-a[1])/n*2.8,z=lerp(a[1],b[1],q)-s*(b[0]-a[0])/n*2.8;if(tileAt(x,z)===1){at('post',lampPost,x,z,hash(i,k)*6);posts.push([x,h(x,z)+2.2,z])}}}
 for(let i=0;i<22;i++){const a=i/22*6.283;if(Math.abs(Math.sin(a/2-.1))<.3||Math.abs(a-3.14)<.35||Math.abs(a-1.57)<.2)continue;const x=176+Math.sin(a)*23,z=270+Math.cos(a)*23;at('fence',()=>[...[-1.4,0,1.4].map(x=>[box(.18,1.1,.18),'#b88a62',[x,.5,0]]),[box(3.2,.14,.1),'#d0a47a',[0,.75,0]],[box(3.2,.14,.1),'#d0a47a',[0,.4,0]]],x,z,a+Math.PI)}
 at('well',()=>[[lathe([[1,0],[1.05,.8],[.85,.85],[.8,.3]],16),st],[box(.14,2.2,.14),'#9a6a4a',[-.9,1.3,0]],[box(.14,2.2,.14),'#9a6a4a',[.9,1.3,0]],[cone(1.6,.9,4),'#e0705a',[0,2.7,0],[0,.785,0]]],167,275);block(167,275,1.2,1);
 // the gate: a great ring, and steps that climb away into the sky
 const GT=SPOT.gate,gy=GT.h;at('gate',()=>[[cyl(8,8.6,.7,40),st,[0,.05,0]],[tor(8.1,.16),GOLD,[0,.4,0],[1.57,0,0]],[tor(6,.7),st,[0,6.2,-3]],[tor(6,.12),GOLD,[0,6.2,-2.25]],[tor(5.1,.1),GOLD,[0,6.2,-3]],[box(4.4,1.2,2.6),st,[0,.6,-3]],...[0,1,2,3,4,5,6,7].map(i=>[oct(.42),['#fff','#8ff5e0'],[Math.sin(i*.785)*6,6.2+Math.cos(i*.785)*6,-2.2],[0,0,0],[1,1.3,.6]]),...[-1,1].flatMap(m=>[[cyl(.8,1,4.2,10),st,[m*7.4,2,2]],[box(2.1,.4,2.1),st,[m*7.4,4.2,2]],[sph(.6),GOLD,[m*7.4,4.9,2]]])],GT.x,GT.z);
 for(let i=0;i<46;i++){const a=i*.36+1,r=13+i*.32;const p=at('step'+i%3,()=>[[box(3.4,.55,1.7),st],[box(3.5,.14,1.8),GOLD,[0,.25,0]],[cone(1.1,1.7,5),'#8c8490',[0,-1,0],[Math.PI,0,0],[1.4,1,.7]]],GT.x+Math.sin(a)*r,GT.z-3+Math.cos(a)*r,a+1.57,1-i*.006,gy+9+i*1.75);p.big=1;p.y0=p.position.y}
 const gateDisc=new D.Mesh(new D.CircleGeometry(5.3,40),new D.ShaderMaterial({transparent:true,side:D.DoubleSide,uniforms:{uT:T,on:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:GLN+'varying vec2 u;uniform float uT,on;void main(){float r=length(u),a=atan(u.y,u.x);float q=a+r*4.-uT*.7;float s=vn(vec2(cos(q),sin(q))*1.6+vec2(r*3.+uT*.4))*.65+vn(vec2(cos(q*2.),sin(q*2.))*1.3+9.)*.35;vec3 c=mix(vec3(.05,.03,.12),mix(vec3(.2,.75,.8),vec3(.85,1.,.95),s),on*smoothstep(.35,.75,s+r*.25));gl_FragColor=vec4(c,.93);}'}));gateDisc.position.set(GT.x,gy+6.2,GT.z-3);g.add(gateDisc);
 // stone lanterns
 const lampG=()=>[[cyl(2.6,3,.6,24),st,[0,.1,0]],[tor(2.6,.1),GOLD,[0,.4,0],[1.57,0,0]],[lathe([[1,.3],[.55,1],[.5,2.6],[1.3,3.1],[1.3,3.4]],12),st],...[0,1,2,3].map(i=>[box(.26,2,.26),st,[Math.cos(i*1.571+.785)*1.05,4.3,Math.sin(i*1.571+.785)*1.05]]),[cone(2.3,1.5,8),['#5a7a94','#34506e'],[0,6,0]],[tor(1.7,.1),GOLD,[0,5.35,0],[1.57,0,0]],[sph(.3),GOLD,[0,6.9,0]]];LAMPS.forEach(l=>at('lamp',lampG,l.x,l.z));
 const pillar=()=>[[cyl(.62,.72,.5,10),st,[0,.2,0]],[cyl(.48,.54,3.2,10),st,[0,1.9,0]],[box(1.4,.35,1.4),st,[0,3.6,0]]],stump=()=>[[cyl(.62,.72,.5,10),st,[0,.2,0]],[cyl(.44,.54,1.3,10),st,[0,1,0],[0,0,.05]]],arch=()=>[...[-2,2].map(x=>[box(.9,4.4,.9),st,[x,2,0]]),[tor(2,.45,Math.PI),st,[0,4.2,0]],[oct(.4),GOLD,[0,6.3,.3]]];
 for(const[s,n]of[[SPOT.isle,7],[SPOT.l0,5],[SPOT.l1,6],[SPOT.l2,6],[SPOT.gate,9],[SPOT.cape,5]])for(let i=0;i<n;i++){const a=i/n*6.283+.5,x=s.x+Math.sin(a)*(s.r-1.5),z=s.z+Math.cos(a)*(s.r-1.5);if(road(x,z)[0]<3)continue;at(hash(i,n)>.5?'pillar':'stump',hash(i,n)>.5?pillar:stump,x,z,a);block(x,z,.6,3)}
 at('arch',arch,170,246,.2);at('arch',arch,214,181,1.2);at('arch',arch,214,98,.8);at('arch',arch,66,178,0);
 camps.forEach((c,i)=>{const a=hash(i,60)*6;at('tent',()=>[[cone(1.9,2.3,5),['#e8b87a','#a8643c'],[0,1.1,0]],[cone(.6,1.4,3),'#5b3a3a',[0,.7,1.25],[-.3,0,0]],[cyl(.05,.05,1,5),'#7a4a35',[0,2.5,0]]],c.x+Math.sin(a)*6,c.z+Math.cos(a)*6,a+Math.PI);at('fire',()=>[...[0,1,2,3,4,5].map(i=>[sph(.2,6,5),'#8c8490',[Math.cos(i*1.05)*.6,.08,Math.sin(i*1.05)*.6]]),...[0,1,2].map(i=>[cyl(.08,.08,1,6),'#7a4a35',[0,.2,0],[1.2,i*1.05,0]])],c.x-3,c.z)});
 for(const l of Object.values(still)){const B={position:[],normal:[],sn:[],color:[]},v=new D.Vector3(),m=new D.Matrix4();let cx=0,cz=0;for(const[q,x,y,z,r]of l){m.makeRotationY(r);cx+=x/l.length;cz+=z/l.length;for(const k in B){const a=q.attributes[k];for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);if(k!=='color')v.applyMatrix4(m);if(k==='position'){v.x+=x;v.y+=y;v.z+=z}B[k].push(v.x,v.y,v.z)}}}const q=new D.BufferGeometry();for(const k in B)q.setAttribute(k,new D.Float32BufferAttribute(B[k],3));const p=part(q,mt,g);p.children[0].receiveShadow=true;p.cx=cx;p.cz=cz;p.wide=1;far.push(p)}
 /* faraway peaks and floating islands, softened by the haze */
 const hz=[0,1].map(l=>{const m=new D.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{a:{value:C('#fff')},b:{value:C('#fff')}},vertexShader:'varying float k;attribute float u;void main(){k=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b;varying float k;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(.0,.9,k)),smoothstep(0.,.16,k)*.9);}'}),P=[],K=[],I=[],n=220,rr=l?345:430;for(let i=0;i<=n;i++){const a=i/n*6.283,c=Math.cos(a)*2.6+9+l*7,q=Math.sin(a)*2.6+9;const y=(l?62:120)*Math.pow(fbm(c*1.25,q*1.25,90),1.7)*sm(.25,.75,Math.abs(a-1.3)/1.2)+(l?0:6);P.push(176+Math.cos(a)*rr,-3,176+Math.sin(a)*rr,176+Math.cos(a)*rr,y,176+Math.sin(a)*rr);K.push(0,1);if(i<n)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const b=new D.BufferGeometry();b.setAttribute('position',new D.Float32BufferAttribute(P,3));b.setAttribute('u',new D.Float32BufferAttribute(K,1));b.setIndex(I);m.side=D.DoubleSide;const o=new D.Mesh(b,m);o.frustumCulled=false;o.renderOrder=-1.5+l*.1;g.add(o);return m});
 const isles=[];for(let i=0;i<7;i++){const a=i*2.1+.4,r=95+i*14,p=at('sky',()=>[[cyl(5,4.4,1.2,9),['#a8d468','#7ab04e']],[cone(4.6,8,8),['#c8b8b0','#7a7088'],[0,-4.4,0],[Math.PI,0,0]],[sph(1.9,9,7),'#ffb8cc',[1,3.8,0]],[sph(1.3,9,7),'#ffc8d8',[-.6,3.3,.6]],[cyl(.2,.3,3,6),'#8a6a5a',[.6,1.8,0]],[box(1.1,2,1.1),st,[-2.6,1.4,-1]]],176+Math.sin(a)*r,166+Math.cos(a)*r,a,1+hash(i,80)*.8,46+hash(i,81)*26);p.big=1;p.y0=p.position.y;isles.push(p)}
 /* time of day */
 const KEY=[[0,'#6f96dc','#ffd8bc','#ffe0c0',.5,'#ffeae0','#9a90b0',.5,'#fff0e4','#e0a8b0',0],[.08,'#3a8ae6','#c8ecff','#fff4dc',.5,'#e6f4ff','#a2b490',.52,'#ffffff','#a4c8ec',0],[.44,'#3a8ae6','#c8ecff','#fff4dc',.5,'#e6f4ff','#a2b490',.52,'#ffffff','#a4c8ec',0],[.52,'#6a62bc','#ffb482','#ffbe86',.52,'#ffdcd4','#8a7aa4',.48,'#ffe0c0','#d07a8c',.1],[.6,'#101c50','#4668ac','#a8c0ff',.32,'#9cb4f0','#40507c',.46,'#8ca4dc','#3c5494',1],[.92,'#101c50','#4668ac','#a8c0ff',.32,'#9cb4f0','#40507c',.46,'#8ca4dc','#3c5494',1],[1,'#6f96dc','#ffd8bc','#ffe0c0',.5,'#ffeae0','#9a90b0',.5,'#fff0e4','#e0a8b0',0]].map(k=>k.map((v,i)=>typeof v==='string'?C(v):v));
 const tmp=C('#fff');
 return{g,gateDisc,h,posts,night:0,update(px,py,pz,t,tod,cam,sun,hem,fog,q){T.value=t;PP.value.set(px,py,pz);let i=1;while(KEY[i][0]<tod)i++;const a=KEY[i-1],b=KEY[i],k=(tod-a[0])/(b[0]-a[0]),c=(n,o)=>o.copy(a[n]).lerp(b[n],k),f=n=>lerp(a[n],b[n],k);
  c(1,sk.a.value);c(2,sk.b.value);c(3,sun.color);sun.intensity=f(4);c(5,hem.color);c(6,hem.groundColor);hem.intensity=f(7);c(8,sk.cl.value);c(9,sk.cs.value);sk.st.value=this.night=f(10);sk.sc.value.copy(sun.color);
  const az=tod*6.283+.6;SUN.value.set(Math.sin(az)*.62,.62,Math.cos(az)*.62).normalize();sun.position.set(px,py,pz).addScaledVector(SUN.value,70);sun.target.position.set(px,py,pz);
  fog.color.copy(sk.b.value);fog.near=70;fog.far=330;FOG.fc.value.copy(sk.b.value);FOG.fn.value=70;FOG.ff.value=330;LIT.value.copy(hem.color).multiplyScalar(hem.intensity).add(tmp.copy(sun.color).multiplyScalar(sun.intensity));hz.forEach((m,l)=>{m.uniforms.b.value.copy(sk.b.value);m.uniforms.a.value.copy(sk.b.value).lerp(sk.a.value,l?.42:.24)});
  if(blade)blade.rotation.z=t*.5;const fx=cam.matrixWorld.elements[8],fz=cam.matrixWorld.elements[10],R=q>1?110:q?150:215;for(const m of far){const x=m.cx-cam.position.x,z=m.cz-cam.position.z,d=Math.hypot(x,z),r=m.isInstancedMesh||m.wide?48:12;m.visible=m.big||(d<R&&(d<r+20||x*fx+z*fz<r))}
  for(const p of g.children)if(p.y0)p.position.y=p.y0+Math.sin(t*.5+p.cx)*.35;turfs[0].geometry.instanceCount=q>1?3500:q?8000:15000;turfs[1].geometry.instanceCount=q?1200:2600}}}
return{N,SIZE,SPOT,LAMPS,PATHS,WAYS,WINDS,HOUSES,NAMES,h,nrm,tiles,tileAt,region,obs,trees,camps,chests,motes,map,scene,reach,road}})();
