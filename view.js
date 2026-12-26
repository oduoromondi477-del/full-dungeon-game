/* The Hungry Stair: the 3D side. Builds models, levels and effects from the state that game.js keeps.
   Rules run on a flat plane in "pixels" (16 to a tile); here 8 of those are 1 metre. */
const V=(()=>{
const D=window.THREE;if(!D)return null;
const TAU=Math.PI*2,U=1/8,WH=2.8,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,INK='#2a0a1a',GOLD='#ffd98f';
const C=c=>new D.Color(c),v3=(x=0,y=0,z=0)=>new D.Vector3(x,y,z),mix=(a,b,k)=>'#'+C(a).lerp(C(b),k).getHexString(),rnd=(a,b)=>a+Math.random()*(b-a);
let R,scene,cam,sun,hem,lamps=[],W=1,H=1,q=0,level=null,lobby=null,yaw=0,aimPt=v3(),models=new Map(),dying=[],ray=null,hl;
const grad=new D.DataTexture(new Uint8Array([105,105,115,255,180,176,186,255,255,255,255,255,255,255,255,255]),4,1);grad.magFilter=grad.minFilter=D.NearestFilter;grad.needsUpdate=true;

/* ---------- materials ---------- */
const hole={value:v3(0,0,0)},res={value:new D.Vector2(1,1)};
function toon(o={}){const m=new D.MeshToonMaterial({vertexColors:true,gradientMap:grad,...o});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <output_fragment>','float rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*smoothstep(.4,.6,rim)*.35;\n#include <output_fragment>')};return m}
// walls between the camera and the hero open up in a circle
function wallMat(o){const m=new D.MeshToonMaterial({vertexColors:true,gradientMap:grad,...o});m.onBeforeCompile=s=>{s.uniforms.hole=hole;s.uniforms.res=res;s.fragmentShader='uniform vec3 hole;uniform vec2 res;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','{vec2 p=gl_FragCoord.xy/res*2.-1.-hole.xy;p.x*=res.x/res.y;float d=length(p);if(vViewPosition.z<hole.z-.9&&(d<.34||(d<.42&&mod(floor(gl_FragCoord.x/2.)+floor(gl_FragCoord.y/2.),2.)<1.)))discard;}\n#include <clipping_planes_fragment>')};return m}
const inkM=new D.ShaderMaterial({side:D.BackSide,uniforms:{c:{value:C(INK)}},vertexShader:'attribute vec3 sn;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*sn);p.xyz+=n*clamp(-p.z*.0026,.012,.06);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});

/* ---------- geometry ---------- */
const sph=(r,a=18,b=13,...x)=>new D.SphereGeometry(r,a,b,...x),cone=(r,h,n=8)=>new D.ConeGeometry(r,h,n),cyl=(a,b,h,n=14,o=false,s=0,l=TAU)=>new D.CylinderGeometry(a,b,h,n,1,o,s,l),box=(x,y,z)=>new D.BoxGeometry(x,y,z),tor=(r,t,a=TAU)=>new D.TorusGeometry(r,t,7,24,a),cap=(r,l)=>new D.CapsuleGeometry(r,l,4,10),oct=r=>new D.OctahedronGeometry(r),lathe=(p,n=20)=>new D.LatheGeometry(p.map(a=>new D.Vector2(...a)),n);
const tri=(...p)=>{const g=new D.BufferGeometry();g.setAttribute('position',new D.Float32BufferAttribute(p,3));g.computeVertexNormals();return g};
// fuse a list of [geometry, colour or [top,bottom], position, rotation, scale] into one mesh with smooth outline normals
function fuse(items){const P=[],N=[],K=[],S=[],m=new D.Matrix4(),nm=new D.Matrix3(),qt=new D.Quaternion(),p=v3(),n=v3();
 for(const[g0,col,o=[0,0,0],r=[0,0,0],s=1]of items){const g=g0.index?g0.toNonIndexed():g0,a=g.attributes.position,b=g.attributes.normal;qt.setFromEuler(new D.Euler(r[0],r[1],r[2],'YXZ'));m.compose(v3(...o),qt,Array.isArray(s)?v3(...s):v3(s,s,s));nm.getNormalMatrix(m);
  const two=Array.isArray(col),c=C(two?col[0]:col),d=two?C(col[1]):c;g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=g.boundingBox.max.y-y0||1,sum=new Map(),keys=[];
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m);n.fromBufferAttribute(b,i).applyMatrix3(nm).normalize();P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);const u=two?1-(a.getY(i)-y0)/yh:0;K.push(c.r+(d.r-c.r)*u,c.g+(d.g-c.g)*u,c.b+(d.b-c.b)*u);
   const k=Math.round(p.x*500)+','+Math.round(p.y*500)+','+Math.round(p.z*500);keys.push(k);const t=sum.get(k)||[0,0,0];t[0]+=n.x;t[1]+=n.y;t[2]+=n.z;sum.set(k,t)}
  for(const k of keys){const t=sum.get(k),l=Math.hypot(...t)||1;S.push(t[0]/l,t[1]/l,t[2]/l)}}
 const g=new D.BufferGeometry();for(const[k,a]of[['position',P],['normal',N],['color',K],['sn',S]])g.setAttribute(k,new D.Float32BufferAttribute(a,3));g.computeBoundingSphere();return g}
const store={},geo=(k,f)=>store[k]||(store[k]=fuse(f()));
function part(g,mat,parent,pos,ink=true){const o=new D.Group(),m=new D.Mesh(g,mat);m.castShadow=true;o.add(m);if(ink)o.add(new D.Mesh(g,inkM));if(pos)o.position.set(...pos);parent.add(o);return o}

/* ---------- faces, painted and wrapped on the head ---------- */
const faces={};
function face(c,blink){const k=c.id+blink;if(faces[k])return faces[k];const cv=document.createElement('canvas');cv.width=512;cv.height=384;const x=cv.getContext('2d');x.lineCap=x.lineJoin='round';const line=(s,w,f)=>{x.strokeStyle=s;x.lineWidth=w;x.beginPath();f();x.stroke()},fill=(s,f)=>{x.fillStyle=s;x.beginPath();f();x.fill()};
 if(c.skull){for(const m of[-1,1]){fill(INK,()=>x.ellipse(256+m*92,165,52,blink?14:58,m*.15,0,TAU));if(!blink){fill(c.eye,()=>x.arc(256+m*90,170,22,0,TAU));fill('#fff',()=>x.arc(250+m*90,162,8,0,TAU))}}fill(INK,()=>{x.moveTo(256,216);x.lineTo(240,246);x.lineTo(272,246)});line(INK,7,()=>{x.moveTo(170,278);x.quadraticCurveTo(256,322,342,278)});for(let i=-3;i<4;i++)line(INK,5,()=>{x.moveTo(256+i*23,286-i*i*1.6);x.lineTo(256+i*23,312-i*i*1.6)})}
 else if(c.demon){for(const m of[-1,1]){x.save();x.translate(256+m*96,170);x.scale(m,1);fill(INK,()=>{x.moveTo(-54,8);x.lineTo(56,-44);x.quadraticCurveTo(66,30,10,42);x.quadraticCurveTo(-40,42,-54,8)});if(!blink){fill(c.eye,()=>{x.moveTo(-40,10);x.lineTo(46,-28);x.quadraticCurveTo(50,22,8,30);x.quadraticCurveTo(-28,32,-40,10)});fill(INK,()=>x.ellipse(8,4,7,22,0,0,TAU))}x.restore()}
  fill(INK,()=>{x.moveTo(150,250);x.quadraticCurveTo(256,290,362,250);x.quadraticCurveTo(330,345,256,345);x.quadraticCurveTo(182,345,150,250)});for(let i=-3;i<4;i++)fill('#fff1df',()=>{const X=256+i*28,Y=270-i*i*1.7;x.moveTo(X-12,Y);x.lineTo(X+12,Y);x.lineTo(X,Y+28)})}
 else{for(const m of[-1,1]){x.save();x.translate(256+m*98,172);if(c.sharp){x.rotate(-m*.12);x.scale(1,.86)}if(c.sleepy){x.translate(0,8);x.scale(1,.68)}
   if(blink)line(INK,11,()=>{x.moveTo(-42,10);x.quadraticCurveTo(0,34,42,10)});else{const e=()=>{x.moveTo(-42,-10);x.bezierCurveTo(-32,-70,32,-70,42,-10);x.bezierCurveTo(36,58,-36,58,-42,-10)};fill('#fff',e);x.save();x.beginPath();e();x.clip();const g=x.createLinearGradient(0,-55,0,50);g.addColorStop(0,INK);g.addColorStop(.45,c.eye);g.addColorStop(1,'#fff3d0');fill(g,()=>x.ellipse(0,-4,31,50,0,0,TAU));fill(INK,()=>x.ellipse(0,-4,12,23,0,0,TAU));fill('#fff',()=>x.ellipse(-12,-26,11,14,0,0,TAU));fill('#fff',()=>x.ellipse(13,20,6,7,0,0,TAU));x.restore();line(INK,13,()=>{x.moveTo(-46,-8);x.bezierCurveTo(-32,-76,34,-76,47,-10)})}
   line(mix(c.hair,INK,.4),9,()=>{x.moveTo(-m*32,-82);x.quadraticCurveTo(0,-98,m*40,c.sharp?-98:-84)});fill('#ff6f5a50',()=>x.ellipse(m*32,76,28,13,0,0,TAU));x.restore()}
  line('#7a1f2e',7,()=>{x.moveTo(230,274);x.quadraticCurveTo(256,292,284,270)})}
 const t=new D.CanvasTexture(cv);t.anisotropy=4;return faces[k]=t}
const faceG=new D.SphereGeometry(.478,24,14,Math.PI/2-.95,1.9,.95,1.45);

/* ---------- people: heroes, skeletons, imps, the merchant and two bosses ---------- */
const WEAPONS={
 sword:[[cyl(.035,.035,.32,8),'#7a3a2a',[0,0,0],[1.57,0,0]],[sph(.06),GOLD,[0,0,-.18]],[box(.44,.08,.09),GOLD,[0,0,.18]],[oct(.07),'#f4633a',[0,.05,.18]],[box(.15,.045,1.05),['#ffffff','#b9c8d8'],[0,0,.74]],[cone(.106,.26,4),'#e8f0f6',[0,0,1.39],[1.57,0,0],[1,1,.42]],[box(.03,.06,.9),'#8fa3b8',[0,0,.7]]],
 blade:[[cyl(.03,.03,.3,6),'#5b3a30',[0,0,0],[1.57,0,0]],[box(.3,.07,.07),'#8c6a52',[0,0,.16]],[box(.12,.04,.8),['#c9d0cf','#8a9494'],[0,0,.58]],[cone(.085,.2,4),'#c9d0cf',[0,0,1.07],[1.57,0,0],[1,1,.4]]],
 bow:[[tor(.62,.04,2.3),'#a8643c',[0,0,-.36],[Math.PI/2,1.57,.42]],[box(.012,1.13,.012),'#fff1df',[0,0,-.11]],[cyl(.05,.05,.2,8),'#4b1f38',[0,0,.25]],[oct(.06),'#8ff5d2',[0,.22,.24]]],
 staff:[[cyl(.035,.045,1.9,8),'#6b3a4a',[0,.15,0]],[tor(.2,.035,4.4),GOLD,[0,1.25,0],[0,0,-.65]],[oct(.16),['#ffffff','#7fe8f5'],[0,1.27,0],[0,0,0],[1,1.4,1]],[tor(.07,.02),GOLD,[0,1.02,0],[1.57,0,0]],[tor(.07,.02),GOLD,[0,-.6,0],[1.57,0,0]]],
 scythe:[[cyl(.05,.05,2,8),'#4b2a3e',[0,.1,0]],[tor(.75,.09,1.7),['#fff','#b9a8d8'],[-.12,.55,0],[0,-1.57,.25],[1,1,.4]],[sph(.12),GOLD,[0,1.1,0]]],
 club:[[cyl(.2,.07,1.2,8),'#8c5a3a',[0,0,.55],[1.57,0,0]],...[0,1,2,3,4].map(i=>[cone(.05,.18,5),'#fff1df',[Math.cos(i*1.26)*.19,Math.sin(i*1.26)*.19,.75+(i%2)*.25],[0,0,i*1.26-1.57]])],
 hammer:[[cyl(.04,.04,.9,8),'#7a4a35',[0,0,.3],[1.57,0,0]],[box(.34,.4,.5),'#a9b8c8',[0,0,.82]],[box(.38,.44,.09),GOLD,[0,0,.68]],[box(.38,.44,.09),GOLD,[0,0,.96]]],
 axe:[[cyl(.05,.05,1.7,8),'#3b1a22',[0,0,.5],[1.57,0,0]],[cyl(.5,.5,.09,18,false,.3,2.55),['#ffb04a','#e2453a'],[.05,0,1.15],[0,0,0]],[cyl(.5,.5,.09,18,false,3.45,2.55),['#ffb04a','#e2453a'],[-.05,0,1.15]],[sph(.12),GOLD,[0,0,1.2]]]};
const LOOK={
 knight:{hair:'#d9563a',eye:'#3f9a9a',skin:'#ffd9bd',coat:'#c23a45',cs:'#7e1f38',boot:'#8fa0b4',trim:GOLD,arm:'sword',cape:'#e2453a',metal:1,style:'pony',sharp:1,size:1},
 ranger:{hair:'#f2c75e',eye:'#3f9a5d',skin:'#f2c39b',coat:'#3f8a6a',cs:'#285c50',boot:'#7a4a35',trim:'#fff1df',arm:'bow',cape:'#2f6d5c',scarf:'#f4633a',style:'bob',size:.97,left:1},
 mage:{hair:'#eadcf5',eye:'#9a55c8',skin:'#ffe6d2',coat:'#6d45a0',cs:'#432a72',boot:'#3b2245',trim:'#8ff5d2',arm:'staff',robe:1,hat:1,style:'long',size:.95},
 skeleton:{skull:1,eye:'#ff6a4a',skin:'#f7ead2',coat:'#7a5a6a',cs:'#55394c',boot:'#f7ead2',trim:'#b9a08f',arm:'blade',size:.86},
 archer:{skull:1,eye:'#ffd05e',skin:'#f0dcc0',coat:'#9c3148',cs:'#651d38',boot:'#f0dcc0',trim:GOLD,arm:'bow',hood:'#9c3148',size:.86,left:1},
 imp:{demon:1,eye:'#ffe36a',skin:'#ec5a3c',coat:'#5b2030',cs:'#3b1422',boot:'#5b2030',trim:'#ffb04a',horns:'#fff1df',tail:1,size:.74},
 king:{skull:1,eye:'#8ff5d2',skin:'#fff1df',coat:'#4b2a5e',cs:'#2e173f',boot:'#e8d8bf',trim:GOLD,arm:'scythe',robe:1,cape:'#8a2444',crown:1,metal:1,size:2.05},
 tyrant:{demon:1,eye:'#ffe36a',skin:'#d93a35',coat:'#4a1826',cs:'#2c0d18',boot:'#4a1826',trim:'#ffb04a',arm:'axe',horns:'#fff1df',big:1,tail:1,wings:1,metal:1,size:2.15},
 pip:{hair:'#a8653f',eye:'#3f8fd0',skin:'#ffd9bd',coat:'#4f9ac0',cs:'#2f5f8c',boot:'#7a4a35',trim:'#fff1df',arm:'hammer',metal:1,style:'wild',size:.8},
 bramble:{hair:'#d8e0c0',eye:'#3f9a5d',skin:'#b97a4e',coat:'#7a9a4a',cs:'#4a6636',boot:'#5b3527',trim:'#ffd98f',arm:'staff',robe:1,style:'bun',acc:'flower',size:.86,sleepy:1},
 fenn:{hair:'#e2753a',eye:'#d99a1c',skin:'#f2c39b',coat:'#f2dcc0',cs:'#b08a6a',boot:'#5b2a2a',trim:'#e2753a',arm:'bow',scarf:'#34508f',style:'braid',acc:'ears',size:.88,left:1,sharp:1},
 cinder:{demon:1,eye:'#8ff5d2',skin:'#f59a62',coat:'#2f7d88',cs:'#1d4f5c',boot:'#2f7d88',trim:'#8ff5d2',horns:'#fff1df',tail:1,scarf:'#ffd98f',size:.72},
 merchant:{hair:'#7a4a35',eye:'#d99a1c',skin:'#f2c39b',coat:'#c98a3e',cs:'#86542c',boot:'#5b3527',trim:'#fff1df',robe:1,hood:'#8c5230',pack:1,style:'bob',size:.95}};
for(const k in LOOK)LOOK[k].id=k;
const BASE={...LOOK};let looks=0;
function setLook(k,o){const old=LOOK[k].id;if(lobby?.hero){drop(lobby.hero);lobby.hero=null;if(lobby.k===k)lobby.soft=true;lobby.k=''}for(const t of[store,faces])for(const n in t)if(n.includes(old)&&old!==k){t[n].dispose();delete t[n]}LOOK[k]={...BASE[k],...o,id:k+'~'+(++looks)+'~'}}
// a rounded strand: tucked into the crown at the top, pointed at the bottom
const strand=lathe([[.001,-.5],[.45,-.12],[.85,.2],[1,.38],[.8,.5],[.001,.56]],9);
const lock=(f,y,l,w,c,out=0)=>{const up=y>.5;return[strand,c,[Math.sin(f)*(up?.38:.45+out),y+(up?.06:0),Math.cos(f)*(up?.38:.45+out)],[up?-.62:-.06,f,0],[w,l,up?.13:.11]]};
function hairOf(c){if(!c.style||c.hood)return c.style?[-.7,-.35,0,.35,.7].map((f,i)=>lock(f,.74,.3,.15,i%2?c.hair:mix(c.hair,INK,.15))):[];const h=c.hair,s=mix(h,'#6b2a4a',.22),l=mix(h,'#fff4e0',.35),a=[[sph(.53,24,14,Math.PI/2+.98,TAU-1.96,0,['pony','twin','bun','braid','wild'].includes(c.style)?2.32:2.35),[h,s],[0,.45,-.03]],[sph(.535,24,10,0,TAU,0,.95),l,[0,.455,-.01]]];
 [-1.02,-.66,-.32,.04,.4,.74,1.06].forEach((f,i)=>a.push(lock(f,.72-(Math.abs(f)>.9?.16:0)+(i%2)*.04,.42+(Math.abs(f)>.9?.3:0),.17,i%2?h:s,.03)));
 if(c.style==='bob')for(const f of[-2.6,-2.1,-1.6,1.6,2.1,2.6])a.push(lock(f,.12,.5,.24,Math.abs(f)>2?s:h,.02));
 if(c.style==='long')for(const f of[-2.9,-2.4,-1.9,-1.45,1.45,1.9,2.4,2.9])a.push(lock(f,-.22,1.15,.24,Math.abs(f)%1>.5?s:h,.03));
 if(c.style==='pony')a.push([sph(.13),c.trim,[0,.8,-.5]]);
 if(c.style==='twin')for(const m of[-1,1])a.push([sph(.12),c.trim,[m*.54,.68,-.12]]);if(c.style==='braid')a.push([sph(.12),c.trim,[0,.3,-.52]]);
 if(c.style==='bun'&&!c.hat)a.push([sph(.26),[h,s],[0,1.05,-.2]],[tor(.2,.045),c.trim,[0,.94,-.15],[1.35,0,0]]);
 if(c.style==='wild')for(let i=0;i<12;i++){const p=i*2.4,q=.3+i*.1;a.push([cone(.16,.46,6),i%2?h:s,[Math.sin(p)*Math.sin(q)*.56,.45+Math.cos(q)*.58,-Math.abs(Math.cos(p)*Math.sin(q)*.56)],[-.5-q*.5,0,-Math.sin(p)*q]])}
 return a}
function extras(c){const a=[],t=c.trim,x=c.acc;
 if(x==='glasses'){for(const m of[-1,1])a.push([tor(.14,.022),INK,[m*.19,.46,.49],[0,m*.36,0]],[cyl(.012,.012,.45,5),INK,[m*.42,.5,.27],[1.57,m*.3,0]]);a.push([cyl(.014,.014,.12,5),INK,[0,.48,.53],[0,0,1.57]])}
 if(x==='ears')for(const m of[-1,1])a.push([cone(.2,.42,4),c.hair,[m*.32,1.06,.02],[0,.78,-m*.25]],[cone(.11,.28,4),'#f7a8b0',[m*.32,1.03,.1],[.1,.78,-m*.25]]);
 if(x==='bow'){for(const m of[-1,1])a.push([cone(.2,.42,4),t,[m*.22,1.07,-.05],[0,0,m*1.57],[1,1,.45]]);a.push([sph(.1),GOLD,[0,1.07,-.03]])}
 if(x==='flower'){for(let i=0;i<5;i++)a.push([sph(.09),'#ffc3d0',[-.45+Math.cos(i*1.257)*.11,.84+Math.sin(i*1.257)*.11,.3],[0,-.8,0],[1,1,.5]]);a.push([sph(.06),GOLD,[-.48,.84,.35]])}
 if(x==='phones'){a.push([tor(.6,.05,Math.PI),INK,[0,.48,0]]);for(const m of[-1,1])a.push([cyl(.2,.2,.14,16),t,[m*.6,.45,0],[0,0,1.57]],[cyl(.12,.12,.17,16),GOLD,[m*.62,.45,0],[0,0,1.57]])}
 if(x==='halo')a.push([tor(.36,.045),GOLD,[0,1.42,-.05],[1.35,0,0]]);return a}
function person(id){const c=LOOK[id],root=new D.Group(),body=new D.Group(),mt=toon(),md=toon({side:D.DoubleSide}),bone=c.skull,met='#dce6ee',G=c.trim,b=c.big?1.45:1;root.add(body);root.scale.setScalar(c.size);
 const legs=[-1,1].map(m=>{const t=part(geo('th'+c.id,()=>[[cap(bone?.055:.11*b,.2),bone?c.skin:c.cs,[0,-.16,0]]]),mt,body,[m*.15*b,.8,0]),s=part(geo('sh'+c.id,()=>[[cap(bone?.05:.1*b,.2),bone?c.skin:c.boot,[0,-.16,0]],[cap(.1*b,.14),c.boot,[0,-.34,.06],[1.57,0,0],[1,1,.8]],...(bone?[]:[[tor(.12*b,.025),G,[0,-.04,0],[1.57,0,0]]])]),mt,t,[0,-.34,0]);return[t,s]});
 const hips=new D.Group();body.add(hips);
 part(geo('bd'+c.id,()=>{const a=[];
  if(bone&&!c.robe)a.push([cyl(.05,.05,.7,8),c.skin,[0,1.05,0]],...[1.02,1.14,1.26].map((y,i)=>[tor(.17+i*.02,.03),c.skin,[0,y,0],[1.57,0,0],[1,.8,1]]),[sph(.17),c.skin,[0,.84,0],[0,0,0],[1.1,.6,.8]],[lathe([[.27,.55],[.21,.9]]),[c.coat,c.cs]]);
  else a.push([lathe(c.robe?[[.55,.1],[.46,.4],[.33,.8],[.24,1],[.28,1.22],[.16,1.38],[.02,1.4]]:[[.36,.6],[.3,.78],[.23,.96],[.28,1.2],[.16,1.38],[.02,1.4]]),[c.coat,c.cs],[0,0,0],[0,0,0],[b,1,.86*b]],[tor(c.robe?.54:.35,.035),G,[0,c.robe?.12:.62,0],[1.57,0,0],[b,.86*b,1]],[cyl(.25,.25,.1),mix(c.boot,INK,.3),[0,.94,0],[0,0,0],[b,1,.88*b]],[box(.13,.11,.05),GOLD,[0,.94,.22*b]],[oct(.06),c.eye,[0,1.2,.24*b],[0,0,0],[1,1.3,.7]]);
  if(c.metal)a.push([sph(.27),[met,'#a9b8c8'],[0,1.16,.04*b],[0,0,0],[b,.75,.85*b]],...[-1,1].flatMap(m=>[[sph(.19),met,[m*.36*b,1.29,0],[0,0,m*.2],[1.15,.8,1.1]],[tor(.17,.028),GOLD,[m*.38*b,1.23,0],[1.57,0,0]]]));
  if(c.scarf)a.push([tor(.19,.09),c.scarf,[0,1.38,0],[1.5,0,0]],[box(.14,.4,.05),c.scarf,[.12,1.15,.26],[-.1,.1,.1]],[cyl(.11,.09,.6,10),'#7a4a35',[-.12,1.15,-.27],[0,0,.4]],...[0,1,2].map(i=>[cone(.05,.16,4),'#fff1df',[-.28+i*.05,1.5,-.27+i*.03],[0,0,.4]]));
  if(c.pack)a.push([sph(.4),['#a8643c','#6b3a2a'],[0,1.05,-.42],[0,0,0],[1,1.1,.8]],[cyl(.13,.13,.7),c.cape||'#f4633a',[0,1.5,-.42],[0,0,1.57]],[cyl(.06,.06,.6,6),'#fff1df',[.35,1.2,-.42],[0,0,.3]]);
  if(!bone)a.push([cyl(.08,.09,.16),c.skin,[0,1.42,0]]);return a}),mt,hips);
 const arm=(m,w)=>{const u=part(geo('ua'+c.id,()=>[[cap(bone?.045:.085*b,.16),bone?c.skin:c.coat,[0,-.12,0]],...(bone?[]:[[sph(.12*b),c.coat]])]),mt,hips,[m*.31*b,1.27,0]),f=part(geo('fa'+c.id,()=>[[cap(bone?.04:.08*b,.14),bone?c.skin:c.demon?c.skin:c.coat,[0,-.12,0]],[sph(.085*b),c.metal?met:c.skin,[0,-.29,0]],...(bone?[]:[[tor(.09*b,.022),G,[0,-.2,0],[1.57,0,0]]])]),mt,u,[0,-.26,0]);
  let g=null;if(w){g=part(geo('w'+w,()=>WEAPONS[w]),mt,f,[0,-.3,.04]);if(w==='bow')g.rotation.x=1.3;else if(w!=='staff'&&w!=='scythe')g.rotation.x=.25}return[u,f,g]};
 const aL=arm(-1,c.left?c.arm:0),aR=arm(1,c.left?0:c.arm);
 const head=new D.Group();head.position.y=1.42;head.scale.setScalar(c.big?.9:.98);hips.add(head);
 part(geo('hd'+c.id,()=>[[sph(.46,24,18),c.skin,[0,.45,0]],...(bone?[[box(.4,.18,.3),c.skin,[0,.05,.16]]]:[-1,1].map(m=>c.demon?[cone(.1,.34,5),c.skin,[m*.55,.5,-.02],[0,0,-m*1.2],[1,1,.5]]:[sph(.09),c.skin,[m*.46,.42,0],[0,0,0],[.5,1,.8]])),...hairOf(c),...extras(c),
  ...(c.hood?[[sph(.57,22,14,Math.PI/2+1.05,TAU-2.1,.1,2.2),c.hood,[0,.45,-.05]],[cone(.3,.5,10),c.hood,[0,.92,-.3],[-1,0,0]],[tor(.5,.05,4.1),mix(c.hood,'#fff',.25),[0,.5,.24],[0,0,-.48]]]:[]),
  ...(c.hat?[[cyl(.86,.9,.05,24),[c.coat,c.cs],[0,.82,-.04],[-.12,0,0]],[cone(.5,.72,16),c.coat,[0,1.16,-.1],[-.2,0,0]],[cone(.26,.6,12),c.coat,[.1,1.56,-.25],[-.6,0,-.45]],[tor(.48,.06),c.trim,[0,.89,-.05],[1.45,0,0]],[oct(.1),GOLD,[0,.95,.45],[0,0,0],[1,1.2,.6]]]:[]),
  ...(c.crown?[[cyl(.36,.33,.18,18),GOLD,[0,.98,0]],...[0,1,2,3,4,5].flatMap(i=>[[cone(.085,.28,4),GOLD,[Math.sin(i*1.047)*.33,1.17,Math.cos(i*1.047)*.33]],[sph(.045),'#f4633a',[Math.sin(i*1.047)*.36,1.0,Math.cos(i*1.047)*.36]]])]:[]),
  ...(c.horns?[-1,1].flatMap(m=>[[cone(.13,.42,8),c.horns,[m*.33,.93,.1],[.1,0,-m*.7]],[cone(.085,.4,8),mix(c.horns,'#ffb04a',.3),[m*.43,1.24,.1],[0,0,m*.22]]]):[])]),mt,head);
 const fm=new D.MeshBasicMaterial({map:face(c,0),transparent:true,depthWrite:false}),fc=new D.Mesh(faceG,fm);fc.position.y=.45;fc.renderOrder=1;head.add(fc);
 const tail=[],cape=[],wing=[];const chain=(x,y,z,n,w,tag)=>{let p=head;for(let i=0;i<n;i++){const s=part(geo(tag+c.id+i,()=>[[i<n-1?sph(w-i*.012,12,9):cone(w*.75,.34,7),[mix(c.hair,'#fff4e0',i*.07),i%2?mix(c.hair,INK,.12):c.hair],[0,-.1,0],i<n-1?[0,0,0]:[Math.PI,0,0],[1,1.15,.9]],...(i===n-2?[[tor(w*.6,.03),c.trim,[0,-.22,0],[1.57,0,0]]]:[])]),mt,p,i?[0,-.2,0]:[x,y,z]);s.k=i;tail.push(s);p=s}};
 if(c.style==='twin')for(const m of[-1,1])chain(m*.6,.62,-.14,7,.16,'tw');if(c.style==='braid')chain(0,.3,-.54,7,.16,'br');
 if(c.style==='pony'){let p=head;for(let i=0;i<5;i++){const s=part(geo('pt'+c.id+i,()=>[[i<4?sph(.19-i*.02,12,9):cone(.14,.36,7),[mix(c.hair,'#fff4e0',i*.08),c.hair],[0,-.1,0],i<4?[0,0,0]:[Math.PI,0,0],[1,1.2,.9]]]),mt,p,i?[0,-.2,0]:[0,.8,-.58]);tail.push(s);p=s}}
 if(c.tail){let p=hips;for(let i=0;i<5;i++){const s=part(geo('tl'+c.id+i,()=>[[i<4?cap(.06*b-i*.007,.16):cone(.13,.26,4),i<4?c.skin:c.trim,[0,-.1,0],i<4?[0,0,0]:[Math.PI,0,0],i<4?1:[1,1,.4]]]),mt,p,i?[0,-.22,0]:[0,.8,-.22*b]);tail.push(s);p=s}}
 if(c.cape){let p=hips;for(let i=0;i<4;i++){const a0=.25+i*.07,s=part(geo('cp'+c.id+i,()=>[[cyl(a0,a0+.07,.31,14,true,Math.PI*.6,Math.PI*.8),[mix(c.cape,INK,i*.1),mix(c.cape,INK,i*.1+.1)],[0,-.14,0]]]),md,p,i?[0,-.29,0]:[0,1.32,-.04]);cape.push(s);p=s}}
 if(c.wings)for(const m of[-1,1])wing.push(part(geo('wg'+m,()=>[[tri(0,0,0,m*.9,.8,-.2,m*1,-.2,-.2),'#8c1f35'],[tri(m*.9,.8,-.2,m*1.7,.3,-.3,m*1,-.2,-.2),'#a82a3a'],[cap(.045,1.15),'#4a1826',[m*.45,.4,-.1],[0,0,-m*.85]],[cone(.07,.25,5),'#fff1df',[m*.93,.95,-.2]]]),md,hips,[m*.2,1.25,-.3]));
 const D0=id==='king'||id==='tyrant';
 return{root,mats:[mt,md],h:2.35*c.size,upd(s){const t=calm?0:s.t,r=s.run?1:0,f=t*(D0?7:12),w=Math.sin(f)*r,k=s.atk||0,cs=s.cast||0,lift=calm?0:r?Math.abs(Math.cos(f))*.08:Math.sin(t*2.2)*.015;
  legs.forEach(([a,z],i)=>{const m=i?-1:1;a.rotation.x=m*w*.95;z.rotation.x=r*(.3+Math.max(0,m*Math.cos(f))*1.1)});body.position.y=lift;hips.rotation.x=r*.16+cs*-.1;hips.rotation.y=k*-.9+(s.spin||0);head.rotation.x=-r*.1+Math.sin(t*2.2)*.02;head.rotation.y=k*.5;
  const A=c.left?aL:aR,B=c.left?aR:aL,m=c.left?-1:1;B[0].rotation.set(-w*.9*m-cs*1.4,0,-m*(.16+cs*.2));B[1].rotation.x=-.35-r*.9;
  if(c.arm==='bow'){const d=s.draw||k?1:0;A[0].rotation.set(d?-1.5:-w*.6-.2,0,m*.15);A[1].rotation.x=d?-.05:-.5;if(d){B[0].rotation.set(-1.4,-m*.5,0);B[1].rotation.x=-1.3+k}}
  else if(c.arm==='staff'||c.arm==='scythe'){A[0].rotation.set(-.55-k*1.1-cs*1.7+w*.3,0,m*(.25+cs*.2));A[1].rotation.x=-.55+k*.4;A[2].rotation.x=1.1+k*.7+cs*2.2-w*.3}
  else if(s.spin){A[0].rotation.set(-1.5,0,m*1.1);A[1].rotation.x=0}
  else{A[0].rotation.set(k?-2.3+(1-k)*2.6:w*.8-.15-cs*2.2,0,m*(k?.5:.22));A[1].rotation.x=k?-.2:-.55-r*.4}
  tail.forEach((o,n)=>{const i=o.k??n;o.rotation.x=(i?.05:c.tail?.7:.15)+r*(i?.12:.4)+Math.sin(t*(r?9:2)-i*.6)*.07;o.rotation.z=Math.sin(t*1.8-i*.6)*.1});cape.forEach((o,i)=>o.rotation.x=(i?.01:.07)+r*(i?.12:.42)+Math.sin(t*(r?8:2)-i*.8)*.05);wing.forEach((o,i)=>o.rotation.y=(i?1:-1)*(Math.sin(t*3)*.25+.1));
  fm.map=face(c,!calm&&t%3.9<.13?1:0)}}}

/* ---------- beasts ---------- */
const eyes=(x,y,z,r,c='#fff')=>[-1,1].flatMap(m=>[[sph(r,12,9),c,[m*x,y,z]],[sph(r*.55,9,7),INK,[m*x,y,z+r*.62]]]);
function beast(k,items,o={}){return()=>{const root=new D.Group(),mt=toon({side:o.two?D.DoubleSide:D.FrontSide}),b=part(geo('b'+k,items),mt,root),x=o.parts?o.parts(mt,b):[];return{root,mats:[mt],h:o.h||1.5,upd(s){o.upd&&o.upd(b,{...s,t:calm?0:s.t},x)}}}}
const MAKE={
 slime:beast('slime',()=>[[sph(.72,20,14),['#6fe0c8','#1f8a90'],[0,.55,0],[0,0,0],[1,.82,1]],[sph(.14),'#e8fffb',[-.3,.95,.3],[0,0,0],[1.2,.7,1]],...eyes(.25,.62,.58,.13),[tor(.13,.03,Math.PI),INK,[0,.4,.68],[0,0,Math.PI]]],{upd(b,s){const j=s.hop||0,k=j?.18:Math.sin(s.t*4)*.05;b.scale.set(1-k*.5,1+k,1-k*.5)}}),
 bat:beast('bat',()=>[[sph(.42),['#b07ad8','#6b3f9a'],[0,0,0]],...[-1,1].map(m=>[cone(.14,.4,5),'#9a62c4',[m*.24,.42,0],[0,0,-m*.25]]),...eyes(.17,.08,.33,.12,'#ffe36a'),...[-1,1].map(m=>[cone(.05,.16,4),'#fff',[m*.09,-.2,.36],[Math.PI,0,0]])],{two:1,h:1.9,parts:(mt,b)=>[-1,1].map(m=>part(geo('bw'+m,()=>[[tri(0,.1,0,m*.7,.45,0,m*.55,-.25,0),'#7a4aa8'],[tri(m*.7,.45,0,m*1.25,.05,0,m*.55,-.25,0),'#5d3283'],[cap(.03,.66),'#4a2570',[m*.35,.28,0],[0,0,-m*1.1]]]),mt,b,[m*.3,.05,0])),upd(b,s,w){b.position.y=1.35+Math.sin(s.t*5)*.12;const f=Math.sin(s.t*16)*.8;w[0].rotation.y=-f;w[1].rotation.y=f}}),
 spider:beast('spider',()=>[[sph(.5),['#c0603a','#6b2a2a'],[0,.75,-.45],[0,0,0],[1,.9,1.1]],[sph(.32),'#8c3a30',[0,.62,.2]],...[-.5,0,.5].map(z=>[box(.5-Math.abs(z)*.4,.05,.1),GOLD,[0,1.18-Math.abs(z)*.12,-.45+z*.5]]),...eyes(.14,.72,.44,.1,'#8ff5d2'),...eyes(.28,.8,.32,.06,'#8ff5d2'),...[-1,1].map(m=>[cone(.05,.22,5),'#fff1df',[m*.1,.44,.46],[2.9,0,0]])],{parts:(mt,b)=>[0,1,2,3,4,5,6,7].map(i=>{const m=i%2?1:-1,g=part(geo('sl'+m,()=>[[cap(.045,.6),'#5b2028',[m*.32,.22,0],[0,0,-m*1]],[cap(.035,.8),'#8c3a30',[m*.85,-.08,0],[0,0,m*.6]]]),mt,b,[m*.15,.6,.1-(i>>1)*.1]);g.r0=(1.5-(i>>1))*-m*.45;return g}),upd(b,s,l){l.forEach((g,i)=>{const w=s.run?Math.sin(s.t*20+i*2.2):0;g.rotation.y=g.r0+w*.25;g.rotation.z=w*.12})}}),
 ghost:beast('ghost',()=>[[lathe([[.62,.25],[.52,.6],[.5,1.1],[.42,1.5],[.22,1.75],[.01,1.8]]),['#ffffff','#8fc9e8']],...[0,1,2,3,4,5].map(i=>[cone(.2,.4,7),'#9fd0ea',[Math.cos(i*1.05)*.45,.12,Math.sin(i*1.05)*.45],[Math.PI,0,0]]),...[-1,1].flatMap(m=>[[sph(.12),INK,[m*.19,1.28,.4],[0,0,0],[.8,1.4,.6]],[sph(.04),'#8ff5d2',[m*.18,1.32,.5]],[cap(.09,.25),'#d8f0fa',[m*.55,.98,.25],[1.1,0,m*.4]]]),[sph(.1),INK,[0,1,.47],[0,0,0],[1,1.4,.5]]],{h:2.1,upd(b,s){b.position.y=.4+Math.sin(s.t*2.6)*.16;b.rotation.x=s.run?.2:0;b.rotation.z=Math.sin(s.t*1.8)*.08}}),
 gloop:beast('gloop',()=>[[sph(.62,20,14),['#ffc0e0','#d9609a'],[0,.5,0],[0,0,0],[1,.84,1]],...eyes(.22,.56,.5,.12),[tor(.1,.028,Math.PI),INK,[0,.38,.59],[0,0,Math.PI]],[sph(.07),'#ff7a9a',[-.36,.42,.44]],[sph(.07),'#ff7a9a',[.36,.42,.44]],[cyl(.24,.32,.26,12),'#4f9ac0',[0,1.08,0]],[cyl(.36,.36,.05,14),GOLD,[0,.97,0]],[sph(.09),'#fff1df',[0,1.25,0]]],{h:1.35,upd(b,s){const j=s.hop||0,k=j?.18:Math.sin(s.t*4)*.06;b.scale.set(1-k*.5,1+k,1-k*.5)}}),
 wisp:beast('wisp',()=>[[lathe([[.42,.2],[.4,.5],[.42,.85],[.3,1.15],[.01,1.28]]),['#ffffff','#b8a8f0']],...[0,1,2,3,4].map(i=>[cone(.15,.3,7),'#c8b8f5',[Math.cos(i*1.257)*.29,.1,Math.sin(i*1.257)*.29],[Math.PI,0,0]]),...eyes(.16,.86,.33,.1),[sph(.06),'#ff9fb0',[-.27,.72,.3]],[sph(.06),'#ff9fb0',[.27,.72,.3]],[tor(.36,.09),'#f4633a',[0,.5,0],[1.57,0,0]],[box(.14,.34,.05),'#f4633a',[.18,.34,.4],[-.1,.3,0]]],{h:1.9,upd(b,s){b.position.y=.5+Math.sin(s.t*2.8)*.13;b.rotation.x=s.run?.22:0;b.rotation.z=Math.sin(s.t*1.7)*.09}}),
 brute:beast('brute',()=>[[sph(.85),['#b8b866','#7a7a42'],[0,1.15,0],[0,0,0],[1,1,.85]],[sph(.62),'#d8cf96',[0,.98,.32],[0,0,0],[1,1,.8]],[lathe([[.72,.35],[.8,.75]]),['#8c4a35','#5b2a25']],[tor(.79,.07),GOLD,[0,.76,0],[1.57,0,0],[1,.88,1]],[sph(.45),'#a8a858',[0,2,.2]],...[-1,1].flatMap(m=>[[cone(.12,.4,5),'#a8a858',[m*.52,2.08,.12],[0,0,-m*1.2]],[cone(.07,.26,5),'#fff1df',[m*.2,1.86,.58],[-.2,0,0]],[cap(.2,.2),'#8a8a48',[m*.36,.25,0]],[sph(.24),'#5b2a25',[m*.36,.12,.12],[0,0,0],[1,.6,1.3]]]),...eyes(.17,2.08,.53,.09,'#ffd05e'),[box(.55,.08,.12),'#6b6b38',[0,2.2,.56],[.2,0,0]],[box(.36,.07,.08),INK,[0,1.82,.6]]],{h:2.7,parts:(mt,b)=>[-1,1].map(m=>part(geo('ba'+m,()=>[[cap(.2,.5),'#a8a858',[0,-.35,0]],[sph(.26),'#8a8a48',[0,-.8,0]],...(m>0?WEAPONS.club.map(([g,c,p,r])=>[g,c,[p[0],p[1]-.8,p[2]],r]):[])]),mt,b,[m*.92,1.55,.05])),upd(b,s,a){const w=s.run?Math.sin(s.t*7):0;b.rotation.z=w*.09;a[0].rotation.x=w*.6;a[1].rotation.x=s.tele?-2.5:-w*.6-.3;b.rotation.x=s.dash?.4:s.tele?-.2:0}}),
 eye:beast('eye',()=>[[sph(1.55,30,22),['#5fd8d0','#1d6a80'],[0,0,0]],[sph(1.36,28,20),'#fff6ea',[0,0,.36]],[sph(.82,24,16),'#f4633a',[0,0,1.22],[0,0,0],[1,1,.8]],[sph(.5,20,14),INK,[0,0,1.62],[0,0,0],[.6,1,.7]],[sph(.15),'#fff',[-.25,.36,1.86]],[sph(1.64,28,10,0,TAU,0,1),'#2f8a96',[0,.02,.1],[.35,0,0]],...[0,1,2,3,4].map(i=>[cone(.17,.65,6),['#fff','#ff9f7a'],[Math.sin(i*.6-1.2)*1.4,Math.cos(i*.6-1.2)*1.5,-.2],[0,0,-(i*.6-1.2)]])],{h:4.6,parts(mt,b){const o=[];for(let i=0;i<7;i++){let p=b;const a=i/7*TAU,ch=[];for(let j=0;j<4;j++){p=part(geo('et'+j,()=>[[cap(.24-j*.05,.4),j%2?'#2f8a96':'#5fd8d0',[0,-.3,0]],[sph(.09),'#ff9f7a',[0,-.3,.2-j*.04]]]),mt,p,j?[0,-.55,0]:[Math.sin(a)*.85,-1.05,Math.cos(a)*.85]);ch.push(p)}ch[0].rotation.y=a;o.push(ch)}return o},upd(b,s,t){b.position.y=2.9+Math.sin(s.t*1.6)*.2;b.rotation.x=-.5;t.forEach((c,i)=>c.forEach((g,j)=>{g.rotation.x=(j?.22:-.05)+Math.sin(s.t*2.4+i-j*.7)*.2}))}}),
};
const make=k=>MAKE[k]?MAKE[k]():person(k);

/* ---------- things on the floor ---------- */
const stone=['#e8c8c0','#9a7088'];
const THING={
 chest:()=>[[box(1.3,.6,.85),['#c47a44','#8c4a30'],[0,.32,0]],...[-.6,.6].map(x=>[box(.14,.66,.92),GOLD,[x,.33,0]]),[box(1.36,.1,.92),GOLD,[0,.62,0]]],
 chestLid:()=>[[cyl(.45,.45,1.3,14,false,0,Math.PI),'#d68a4e',[0,0,.43],[0,0,1.57]],...[-.6,.6].map(x=>[cyl(.48,.48,.14,14,false,0,Math.PI),GOLD,[x,0,.43],[0,0,1.57]]),[box(.24,.3,.1),GOLD,[0,-.03,.92]],[sph(.05),INK,[0,-.02,.98]]],
 vault:()=>[[box(1.4,.65,.95),['#ffe08a','#d98a3a'],[0,.34,0]],...[-.62,0,.62].map(x=>[box(.12,.7,1.02),'#c23a45',[x,.35,0]])],
 vaultLid:()=>[[cyl(.5,.5,1.4,14,false,0,Math.PI),'#ffe08a',[0,0,.48],[0,0,1.57]],...[-.62,.62].map(x=>[cyl(.53,.53,.12,14,false,0,Math.PI),'#c23a45',[x,0,.48],[0,0,1.57]]),[box(.32,.38,.12),'#8c2444',[0,-.03,1.02]],[oct(.09),'#8ff5d2',[0,0,1.12]]],
 urn:()=>[[lathe([[.18,0],[.42,.25],[.46,.5],[.28,.82],[.24,.92],[.34,1.02],[.26,1.02]]),['#e8a06a','#a8543c']],[tor(.45,.035),GOLD,[0,.48,0],[1.57,0,0]],[tor(.36,.025),'#fff1df',[0,.68,0],[1.57,0,0]]],
 fountain:()=>[[lathe([[1.25,0],[1.3,.45],[1.12,.5],[1.05,.35]],26),stone],[cyl(.2,.3,1,12),stone,[0,.5,0]],[lathe([[.16,.95],[.62,1.2],[.55,1.22],[.1,1.08]],20),stone],[oct(.2),['#fff','#8ff5d2'],[0,1.65,0],[0,0,0],[1,1.5,1]]],
 cage:()=>[[cyl(1,1.08,.18,22),stone,[0,.09,0]],[tor(.92,.09),GOLD,[0,2.35,0],[1.57,0,0]],...[0,1,2,3,4,5,6,7,8,9].map(i=>[cyl(.035,.035,2.2,6),'#c9a8c4',[Math.cos(i*.628)*.9,1.25,Math.sin(i*.628)*.9]]),[box(.3,.34,.14),GOLD,[0,1.1,.95]],[sph(.05),INK,[0,1.1,1.03]]],
 water:()=>[[cyl(1.08,1.08,.04,26),'#8ff5e8',[0,.4,0]],[cyl(.53,.53,.03,20),'#c8fff5',[0,1.2,0]]],
 altar:()=>[[box(1.7,.3,1.1),stone,[0,.15,0]],[box(1.3,.65,.8),['#8c4a62','#5b2a45'],[0,.6,0]],[box(1.6,.16,1),stone,[0,1,0]],[lathe([[.1,1.08],[.3,1.35],[.24,1.35]]),GOLD],[cyl(.25,.25,.03),'#e2303a',[0,1.31,0]],...[-.6,.6].map(x=>[cyl(.07,.08,.3,8),'#fff1df',[x,1.22,0]])],
 table:()=>[[box(1.5,.14,1.1),'#c98a50',[0,.72,0]],[box(1.6,.06,1.2),'#c23a45',[0,.81,0]],...[[-.6,.4],[.6,.4],[-.6,-.4],[.6,-.4]].map(p=>[box(.13,.7,.13),'#8c5230',[p[0],.35,p[1]]]),...[-.6,-.2,.2,.6].map(x=>[cone(.2,.25,3),GOLD,[x,.68,.6],[Math.PI,0,0],[1,1,.2]])],
 stairs:()=>{const a=[];for(const[x,z,w,d]of[[0,-1.35,3,.3],[-1.35,0,.3,2.6],[1.35,0,.3,2.6]])a.push([box(w,.55,d),stone,[x,.27,z]]);for(let i=0;i<5;i++)a.push([box(2.4,.42-i*.085,.5),mix('#c89aa8','#250817',i*.2),[0,(.42-i*.085)/2,1.1-i*.5]]);for(const x of[-1.35,1.35])a.push([cyl(.2,.26,1.3,10),stone,[x,.65,1.35]],[sph(.24),GOLD,[x,1.45,1.35]]);return a},
 coin:()=>[[cyl(.2,.2,.07,16),'#ffc94a',[0,0,0],[1.57,0,0]],[cyl(.12,.12,.1,12),'#fff1b8',[0,0,0],[1.57,0,0]]],
 heart:()=>[[sph(.17),'#ff5a5a',[-.12,.06,0]],[sph(.17),'#ff5a5a',[.12,.06,0]],[cone(.25,.34,14),'#e8433f',[0,-.13,0],[Math.PI,0,0],[1,1,.68]]],
 potion:()=>[[sph(.25),['#ff8a8a','#d9303f'],[0,-.05,0]],[cyl(.08,.1,.2),'#fff1df',[0,.24,0]],[cyl(.09,.08,.1),'#a8643c',[0,.38,0]],[tor(.1,.025),GOLD,[0,.2,0],[1.57,0,0]]],
 key:()=>[[tor(.18,.055),GOLD,[-.3,0,0]],[cyl(.05,.05,.6,8),GOLD,[.12,0,0],[0,0,1.57]],[box(.07,.18,.06),GOLD,[.32,-.1,0]],[box(.07,.14,.06),GOLD,[.2,-.08,0]],[oct(.07),'#f4633a',[-.3,0,0]]],
 armour:()=>[[sph(.36),['#e8f0f6','#9fb0c4'],[0,0,0],[0,0,0],[1,1.05,.7]],[sph(.18),'#dce6ee',[-.38,.2,0]],[sph(.18),'#dce6ee',[.38,.2,0]],[box(.07,.5,.06),GOLD,[0,0,.25]],[tor(.3,.04),GOLD,[0,-.3,0],[1.57,0,0],[1,.7,1]]],
 ring:()=>[[tor(.24,.055),GOLD],[oct(.14),['#fff','#ff7a9a'],[0,.33,0]]]};
for(const w of['sword','bow','staff'])THING[w]=()=>WEAPONS[w];
function thing(k){const root=new D.Group(),mt=toon(),b=part(geo('t'+k,THING[k]),mt,root);return{root,b,mats:[mt]}}

/* ---------- instanced effects ---------- */
const inst={},tmp=new D.Object3D(),col=new D.Color();
function pool(k,g,m,n){const o=new D.InstancedMesh(g,m,n);o.instanceMatrix.setUsage(D.DynamicDrawUsage);o.setColorAt(0,col.set('#fff'));o.frustumCulled=false;o.n=0;o.max=n;scene.add(o);inst[k]=o}
function put(k,x,y,z,s,c='#fff',f){const o=inst[k];if(o.n>=o.max)return;tmp.position.set(x,y,z);tmp.rotation.set(0,0,0);Array.isArray(s)?tmp.scale.set(...s):tmp.scale.setScalar(s);if(k==='glow')tmp.quaternion.copy(cam.quaternion);if(f)f(tmp);tmp.updateMatrix();o.setMatrixAt(o.n,tmp.matrix);o.setColorAt(o.n++,col.set(c))}
const glow=(x,y,z,s,c,k=1)=>put('glow',x,y,z,s,mix('#000000',c,k));
const tex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new D.CanvasTexture(c);t.anisotropy=8;if(rep)t.wrapS=t.wrapT=D.RepeatWrapping;return t};

/* ---------- levels ---------- */
const SKIN=[
 {fog:'#4b2148',floor:'#c78fa0',floor2:'#b27c92',wall:'#d99a9a',wall2:'#8a4a72',top:'#5a2a54',hem:'#ffd9e8',hem2:'#7a3f78',lamp:'#ffb35a',sun:'#fff0dc',deco:['#8ff5d2','#e8a0ff'],banner:'#c23a45'},
 {fog:'#123f55',floor:'#7fc0b8',floor2:'#6cacaa',wall:'#8fd0c8',wall2:'#2f6f88',top:'#1d4a66',hem:'#d8fff5',hem2:'#2f6f88',lamp:'#8ff5e0',sun:'#f0fff5',deco:['#ff8f8a','#ffd98f'],banner:'#e8705a',liq:['#2fa8c4','#a8fff5']},
 {fog:'#521826',floor:'#c98068',floor2:'#b56c5a',wall:'#d98a62',wall2:'#7a2f3a',top:'#4b1a2a',hem:'#ffe0b8',hem2:'#8c3038',lamp:'#ff8a3d',sun:'#ffeccc',deco:['#ffb04a','#ff6a4a'],banner:'#ffb04a',liq:['#f4582a','#ffe36a']}];
const floorT=(()=>{let t;return()=>t||(t=tex(512,512,x=>{x.fillStyle='#fff';x.fillRect(0,0,512,512);for(const[a,b,w,h]of[[0,0,256,256],[256,0,256,128],[256,128,128,128],[384,128,128,128],[0,256,128,256],[128,256,384,128],[128,384,192,128],[320,384,192,128]]){const g=Math.random()*26;x.fillStyle=`rgb(${242-g},${238-g},${246-g})`;x.fillRect(a,b,w,h);x.fillStyle='#ffffff60';x.fillRect(a+6,b+6,w-12,7);x.strokeStyle='#6b3f60';x.lineWidth=6;x.strokeRect(a+1,b+1,w-2,h-2);if(Math.random()<.5){x.lineWidth=3;x.beginPath();let X=a+w*.3,Y=b+h*.3;x.moveTo(X,Y);for(let i=0;i<4;i++)x.lineTo(X+=rnd(5,22),Y+=rnd(-4,20));x.stroke()}}},1))})();
const wallT=(()=>{let t;return()=>t||(t=tex(256,384,x=>{x.fillStyle='#7a5a74';x.fillRect(0,0,256,384);for(let j=0;j<7;j++)for(let i=-1;i<3;i++){const g=Math.random()*34,a=i*128+(j%2)*64,b=j*55;x.fillStyle=`rgb(${255-g},${250-g},${252-g})`;x.beginPath();x.roundRect(a+4,b+4,120,47,9);x.fill();x.fillStyle='#ffffff70';x.fillRect(a+12,b+8,96,6);x.fillStyle='#5b2a5522';x.fillRect(a+6,b+40,116,10)}},1))})();
function setLevel(G,W0,H0){clear();const B=SKIN[G.b],at=(x,y)=>x<0||y<0||x>=W0||y>=H0?0:G.m[y*W0+x],g=new D.Group();level={g,B,G,liq:null,spk:[],fl:[]};scene.add(g);
 const mk=()=>({p:[],n:[],u:[],c:[]}),quad=(o,a,b,c,d,n,uv,k0,k1)=>{for(const[q,i]of[[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]){o.p.push(...q);o.n.push(...n);o.u.push(...uv[i]);const k=i<2?k0:k1;o.c.push(k.r,k.g,k.b)}},mesh=(o,mat)=>{const b=new D.BufferGeometry();for(const[k,a,s]of[['position',o.p,3],['normal',o.n,3],['uv',o.u,2],['color',o.c,3]])b.setAttribute(k,new D.Float32BufferAttribute(a,s));const m=new D.Mesh(b,mat);m.receiveShadow=true;g.add(m);return m};
 const F=mk(),WL=mk(),TP=mk(),LQ=mk(),f1=C(B.floor),f2=C(B.floor2),hi=C(B.wall),lo=C(B.wall2),tp=C(B.top),wh=C('#fff'),deco=[];
 for(let y=0;y<H0;y++)for(let x=0;x<W0;x++){const m=at(x,y),X=x*2,Z=y*2;
  if(m){const o=m===2?LQ:F,h=m===2?-.12:0,k=m===2?wh:(x+y)%2?f1:f2,s=(q,w)=>[q/2,-w/2];quad(o,[X,h,Z+2],[X+2,h,Z+2],[X+2,h,Z],[X,h,Z],[0,1,0],[s(x,y+1),s(x+1,y+1),s(x+1,y),s(x,y)],k,k);if(m===3)level.spk.push([X,Z]);
   const wall=[[0,-1,X,Z,X+2,Z,0,1],[0,1,X+2,Z+2,X,Z+2,0,-1],[-1,0,X,Z+2,X,Z,1,0],[1,0,X+2,Z,X+2,Z+2,-1,0]];
   for(const[i,j,a,b,c,d,nx,nz]of wall)if(!at(x+i,y+j)){quad(WL,[a,-.2,b],[c,-.2,d],[c,WH,d],[a,WH,b],[nx,0,nz],[[0,0],[1,0],[1,1.1],[0,1.1]],lo,hi);
    const mx=(a+c)/2,mz=(b+d)/2,ry=Math.atan2(nx,nz),r=Math.random();deco.push([box(2.04,.22,.2),mix(B.wall,'#fff',.35),[mx,WH-.06,mz],[0,ry,0]],[box(2.04,.3,.16),B.wall2,[mx,.13,mz],[0,ry,0]]);
    if(r<.07&&m===1)deco.push([box(.9,1.5,.06),[B.banner,mix(B.banner,INK,.35)],[mx+nx*.08,1.9,mz+nz*.08],[0,ry,0]],[cone(.45,.4,3),mix(B.banner,INK,.35),[mx+nx*.08,.98,mz+nz*.08],[0,ry,Math.PI],[1,1,.1]],[box(1.1,.1,.12),GOLD,[mx+nx*.1,2.68,mz+nz*.1],[0,ry,0]],[oct(.2),GOLD,[mx+nx*.12,2,mz+nz*.12],[0,ry,0],[1,1.4,.3]]);
    else if(r<.15&&m===1)for(let i=0;i<3;i++){const h=rnd(.4,1);deco.push([cone(.16,h,5),['#fff',B.deco[i%2]],[mx+nx*.3+rnd(-.35,.35),h/2,mz+nz*.3+rnd(-.2,.2)],[rnd(-.3,.3),0,rnd(-.3,.3)]])}
    else if(r<.2&&m===1)for(let i=0;i<3;i++){const px=mx+nx*.3+(i-1)*.25,pz=mz+nz*.3+(i%2)*.15,h=.2+i*.12;deco.push([cyl(.07,.08,h,8),'#fff1df',[px,h/2,pz]]);level.fl.push([px,h+.1,pz,.45])}}}
  else{let e=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)e=e||at(x+i,y+j);if(e)quad(TP,[X,WH,Z+2],[X+2,WH,Z+2],[X+2,WH,Z],[X,WH,Z],[0,1,0],[[0,0],[1,0],[1,1],[0,1]],tp,tp)}}
 for(const t of G.torch){const X=t.x*U,Z=(t.y+9)*U;deco.push([box(.3,.4,.12),'#6b3a4a',[X,1.7,Z+.06]],[cyl(.05,.05,.5,6),'#6b3a4a',[X,1.75,Z+.25],[.6,0,0]],[lathe([[.08,0],[.24,.25],[.2,.27]]),GOLD,[X,1.9,Z+.4]]);t.X=X;t.Z=Z+.42}
 mesh(F,new D.MeshToonMaterial({map:floorT(),vertexColors:true,gradientMap:grad}));const wm=mesh(WL,wallMat({map:wallT()}));wm.castShadow=false;mesh(TP,wallMat({}));
 if(deco.length){const m=new D.Mesh(fuse(deco),wallMat({}));m.receiveShadow=true;g.add(m)}
 if(LQ.p.length){const[a,b]=B.liq,t=tex(256,256,x=>{x.fillStyle=a;x.fillRect(0,0,256,256);x.strokeStyle=b;x.lineWidth=7;for(let i=0;i<9;i++){x.beginPath();x.arc(rnd(20,236),rnd(20,236),rnd(12,34),rnd(0,3),rnd(3.5,6));x.stroke()}},1);level.liq=mesh(LQ,new D.MeshBasicMaterial({map:t,vertexColors:true}))}
 scene.fog.color.set(B.fog);scene.background.set(B.fog);hem.color.set(B.hem);hem.groundColor.set(B.hem2);sun.color.set(B.sun);lamps.forEach(l=>l.color.set(B.lamp))}
function drop(m){m.root.removeFromParent();m.mats.forEach(x=>x.dispose())}
function clear(){if(level){scene.remove(level.g);level.g.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}});level=null}for(const m of models.values())drop(m);models.clear();dying.forEach(drop);dying=[]}

/* ---------- the hall behind the title ---------- */
function hall(){const g=new D.Group(),a=[],W1='#a8567a',W2='#5b2450';
 a.push([cyl(2.1,2.3,.3,40),['#ffe8d0','#c98a9a'],[0,-.15,0]],[tor(2.1,.09),'#f4633a',[0,0,0],[1.57,0,0]],[tor(1.6,.03),GOLD,[0,.01,0],[1.57,0,0]],[cyl(2.7,2.9,.3,40),['#d99aa8','#8c4a72'],[0,-.42,0]]);
 a.push([box(40,.1,34),'#8c4a72',[0,-.6,-6]]);for(let i=-4;i<5;i++)a.push([box(.08,.02,34),W2,[i*3,-.54,-6]]);for(let i=0;i<10;i++)a.push([box(40,.02,.08),W2,[0,-.54,5-i*3]]);
 for(const m of[-1,1]){a.push([box(13,14,1),[W1,W2],[m*10.2,6,-10]]);for(const z of[-7,-1.5]){a.push([cyl(.7,.8,11,16),['#e8a0a0','#7a3a68'],[m*7.4,4.9,z]],[cyl(1.1,.9,.6,16),GOLD,[m*7.4,-.2,z]])}a.push([box(1.6,.5,1.6),['#c98a9a',W2],[m*3.9,-.35,-4.6]],[lathe([[.2,0],[.7,.7],[.6,.75]]),GOLD,[m*3.9,-.1,-4.6]])}
 a.push([box(9,5,1),W1,[0,10.6,-10]],[tor(3.75,.45,Math.PI),['#ffd9c0','#c97a8a'],[0,4.6,-9.7]]);for(const m of[-1,1])a.push([box(.9,5.4,1.3),['#ffd9c0','#a85a78'],[m*3.75,1.9,-9.7]]);
 for(let i=0;i<6;i++)a.push([box(7,.3,1),mix('#d99aa8','#4a1838',i*.13),[0,-.45+(i<2?i*.3:.3-(i-1)*.3),-7.2-i]]);
 const m=new D.Mesh(fuse(a),toon());m.receiveShadow=true;g.add(m,new D.Mesh(m.geometry,inkM));const t=person('tyrant');t.root.position.set(0,-1.6,-13);t.root.scale.setScalar(2.9);g.add(t.root);
 const bk=new D.Mesh(new D.PlaneGeometry(12,14),new D.MeshBasicMaterial({color:'#f0563a'}));bk.position.set(0,4,-16);g.add(bk);scene.add(g);return{g,boss:t,hero:null,k:'',t:0}}

/* ---------- set-up ---------- */
function init(cv){try{R=new D.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch{return false}
 R.shadowMap.enabled=true;R.shadowMap.type=D.PCFSoftShadowMap;scene=new D.Scene();scene.background=C('#4b2148');scene.fog=new D.Fog('#4b2148',20,46);cam=new D.PerspectiveCamera(42,1,.3,120);
 hem=new D.HemisphereLight('#fff','#777',.62);sun=new D.DirectionalLight('#fff',.55);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:1,far:60});sun.shadow.bias=-.002;sun.shadow.normalBias=.03;scene.add(hem,sun,sun.target);
 for(let i=0;i<4;i++){const l=new D.PointLight('#ffb35a',0,11,1.6);scene.add(l);lamps.push(l)}hl=new D.PointLight('#fff0d8',.35,12,1.4);scene.add(hl);
 const gt=tex(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff90');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,128,128)}),bm=o=>new D.MeshBasicMaterial(o);
 pool('glow',new D.PlaneGeometry(1,1),bm({map:gt,transparent:true,blending:D.AdditiveBlending,depthWrite:false,fog:false}),420);pool('ball',sph(1,12,9),bm({}),260);pool('rim',sph(1,12,9),bm({side:D.BackSide}),260);pool('bit',oct(1),bm({}),380);pool('flame',lathe([[.01,-.5],[.42,-.2],[.3,.2],[.01,1]],8),bm({}),160);
 pool('spike',cone(.16,1,5),new D.MeshToonMaterial({gradientMap:grad}),500);pool('arrow',fuse([[cyl(.03,.03,1,6),'#c98a50',[0,0,0],[1.57,0,0]],[cone(.1,.28,4),'#fff',[0,0,.6],[1.57,0,0]],[box(.22,.02,.22),'#f4633a',[0,0,-.45]],[box(.02,.22,.22),'#f4633a',[0,0,-.45]]]),new D.MeshToonMaterial({vertexColors:true,gradientMap:grad}),120);
 const flat=new D.CircleGeometry(1,40);flat.rotateX(-Math.PI/2);const ring=new D.RingGeometry(.9,1,44);ring.rotateX(-Math.PI/2);const o={transparent:true,depthWrite:false};pool('disc',flat,bm({...o,opacity:.38}),70);pool('ring',ring,bm({...o,opacity:.95}),70);const strip=new D.PlaneGeometry(1,1);strip.rotateX(-Math.PI/2);strip.translate(0,0,.5);pool('strip',strip,bm({...o,opacity:.4}),20);
 const beam=cyl(1,1.15,1,24,true);pool('beam',beam,bm({...o,opacity:.2,side:D.DoubleSide,blending:D.AdditiveBlending,fog:false}),6);
 slash=new D.Mesh(new D.BufferGeometry(),bm({color:'#fff6e0',transparent:true,depthWrite:false,side:D.DoubleSide}));slash.visible=false;slash.frustumCulled=false;scene.add(slash);return true}
let turnBy=0,slash,sk='';const off={x:0,z:0};
function size(w,h){W=w;H=h;R.setPixelRatio(Math.min([1.75,1.2,.8][q],devicePixelRatio||1));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();R.getDrawingBufferSize(res.value)}
function quality(n){q=n;size(W,H);R.shadowMap.enabled=sun.castShadow=n<2;scene.traverse(o=>{if(o.material?.isMeshToonMaterial)o.material.needsUpdate=true})}
const angle=a=>Math.PI/2-a,turn=(o,a,k)=>{const d=Math.atan2(Math.sin(a-o.rotation.y),Math.cos(a-o.rotation.y));o.rotation.y+=d*k};
function get(o,mk){let m=models.get(o);if(!m){m=mk();models.set(o,m);scene.add(m.root)}m.seen=true;return m}
function lookFrom(x,y,z,yw,pitch,d,sx=0,sy=0){cam.position.set(x+Math.sin(yw)*Math.cos(pitch)*d+sx,y+Math.sin(pitch)*d+sy,z+Math.cos(yw)*Math.cos(pitch)*d);cam.lookAt(x+sx,y+sy,z)}
const RARE=['#fff1df','#6fc8ff','#ffd05e','#ff6f9f'];

/* ---------- one frame ---------- */
function frame(S,dt){for(const k in inst)inst[k].n=0;const t=S.time;slash.visible=false;
 if(!S.G){lobbyFrame(S,t);finish();return}
 if(lobby)lobby.g.visible=false;const{P,G}=S;if(!level||level.G!==G)setLevel(G,S.W,S.H);
 const px=P.x*U,pz=P.y*U,tall=H>W,sh=S.shake*.05,bs=G.boss&&G.boss.awake&&G.boss.hp>0?G.boss:null,cx=S.cam.x*U,cz=S.cam.y*U;
 {const fx=bs?bs.x*U-cx:0,fz=bs?bs.y*U-cz:0,l=Math.hypot(fx,fz)||1,m=Math.min(l*.5,6),k=Math.min(1,dt*3);off.x+=(fx/l*m-off.x)*k;off.z+=(fz/l*m-off.z)*k}const wx=cx+off.x,wz=cz+off.z;cam.fov=tall?54:42;cam.updateProjectionMatrix();lookFrom(wx,tall?.2:1,wz,yaw,.86,(tall?14.5:14)+(G.boss?.awake&&!G.done?5:0),rnd(-sh,sh),rnd(-sh,sh)-(tall?1.2:0));cam.updateMatrixWorld();
 sun.position.set(px+7,20,pz+9);sun.target.position.set(px,0,pz);sun.intensity=.5;hem.intensity=.5;hl.position.set(px,3.2,pz);hl.intensity=.22;scene.fog.near=20;scene.fog.far=44;
 const pv=v3(px,1.1,pz),vz=-pv.clone().applyMatrix4(cam.matrixWorldInverse).z;pv.project(cam);hole.value.set(pv.x,pv.y,vz);
 const nearT=G.torch.map(o=>[o,Math.hypot(o.X-px,o.Z-pz)]).filter(o=>o[1]<30).sort((a,b)=>a[1]-b[1]);lamps.forEach((l,i)=>{const o=nearT[i];l.intensity=o?.5+(calm?0:Math.sin(t*9+i*2)*.08):0;if(o)l.position.set(o[0].X,2.6,o[0].Z+.7)});
 const fire=(x,y,z,s,c=level.B.lamp)=>{const k=calm?1:1+Math.sin(t*13+x*3+z)*.14;put('flame',x,y,z,[s,s*k,s],c);put('flame',x,y-.06*s,z,[s*.55,s*.6*k,s*.55],'#fffbe0');glow(x,y+.1,z,s*4.6,c,.55)};
 for(const[o]of nearT)fire(o.X,2.4,o.Z,.42);for(const[x,y,z,s]of level.fl)if(Math.hypot(x-px,z-pz)<26)fire(x,y,z,s*.3);
 if(level.liq){level.liq.material.map.offset.set(calm?0:Math.sin(t*.25)*.2,t*.03%1)}
 {const p=t%2.4,h=p<.7?1:p>1.9?.35:.08;for(const[x,z]of level.spk)if(Math.hypot(x-px,z-pz)<26)for(const[i,j]of[[.5,.5],[1.5,.5],[.5,1.5],[1.5,1.5],[1,1]])put('spike',x+i,h*.45,z+j,[1,h*.95,1],p>1.9?'#ffb0a0':'#dfe6ee')}
 // hero
 for(const m of models.values())m.seen=false;const A=get(P,()=>{const m=make(P.k);m.root.rotation.y=angle(P.aim);return m});A.root.position.set(px,0,pz);const act=P.swing>0||P.spin>0||P.casting>0;turn(A.root,angle(P.dash>0?P.da:P.aim),Math.min(1,dt*(act?30:14)));
 A.upd({t:t,run:P.mv>0||P.dash>0,atk:P.k==='knight'?P.swing/.18:Math.max(0,P.atk/P.atkm-.45)*1.8||0,spin:P.k==='knight'&&P.spin>0?P.spin*28:0,cast:P.casting>0?Math.min(1,P.casting*3):0,draw:P.atk>0});A.root.visible=!(P.iv>0&&!G.done&&t*14%2<.7&&P.hp>0);A.mats.forEach(m=>m.emissive.setScalar(P.iv>.55?.5:0));
 if(P.hp<=0){A.root.visible=true;A.root.rotation.x=-1.45;A.root.position.y=.3}else A.root.rotation.x=P.dash>0?.35:0;put('ring',px,.05,pz,.85,'#8ff5d2');
 if(P.k==='knight'&&(P.swing>0||P.spin>0)){const spin=P.spin>0,r=spin?50*U*(1.1-P.spin):P.reach*U,arc=spin?Math.PI:P.arc,k=r.toFixed(1)+arc.toFixed(1);if(k!==sk||spin){sk=k;slash.geometry.dispose();slash.geometry=new D.RingGeometry(r*.55,r,40,1,-arc,arc*2);slash.geometry.rotateX(-Math.PI/2)}slash.visible=true;slash.position.set(px,.95,pz);slash.rotation.y=-P.aim;slash.material.opacity=spin?P.spin*1.8:P.swing*4.2}
 for(const a of G.allies){const X=a.x*U,Z=a.y*U,m=get(a,()=>make(a.k));m.root.position.set(X,a.down>0?.25:(a.hop||0)*U,Z);turn(m.root,angle(a.aim),Math.min(1,dt*11));m.root.rotation.x=a.down>0?-1.4:0;m.root.visible=!(a.iv>0&&a.iv<.8&&t*14%2<.6);m.mats.forEach(x=>x.emissive.setScalar(a.iv>.65&&a.iv<.81?.4:0));
  m.upd({t:a.down>0?0:t+a.ph*.1,run:a.moved&&!a.down,atk:a.d.melee?Math.min(1,a.at/.3):0,cast:!a.d.melee&&!a.d.arrow?Math.min(1,a.at/.3)*.6:0,draw:a.d.arrow&&a.at>0,hop:a.hop});put('ring',X,.05,Z,.6,a.down>0?'#ffd05e':'#ff9fd0');if(a.k==='cinder')glow(X,1,Z,2.4,'#ff8a3d',.3)}
 // foes
 for(const e of G.foes){const X=e.x*U,Z=e.y*U,d=Math.hypot(X-px,Z-pz);if(d>27){const m=models.get(e);if(m){m.seen=true;m.root.visible=false}continue}const boss=e.d.ai==='boss',m=get(e,()=>{const m=make(e.k);m.s0=m.root.scale.x*(e.elite?1.35:1);m.root.scale.setScalar(m.s0);return m});m.root.visible=true;
  const mv=e.awake&&Math.hypot(e.x-(m.lx??e.x),e.y-(m.ly??e.y))>dt*8;m.lx=e.x;m.ly=e.y;m.root.position.set(X,(e.hop||0)*U,Z);if(e.awake)turn(m.root,angle(e.s===2||(e.s==='rush')?e.a:Math.atan2((e.tgt||P).y-e.y,(e.tgt||P).x-e.x)),Math.min(1,dt*9));const near=d<e.r*U+1.5;
  m.upd({t:e.frz>0?0:t+(e.max%7),run:mv,atk:boss?(e.s==='rush'?.8:0):near&&e.awake?Math.max(0,Math.sin(t*9)):0,cast:boss&&e.s&&e.s!=='rush'?1:e.d.ai==='shoot'&&e.s>0?1:0,draw:e.awake,hop:e.hop,tele:e.s===1,dash:e.s===2});
  m.mats.forEach(x=>e.fl>0?x.emissive.set('#8c8078'):e.frz>0?x.emissive.set('#2a6a90'):e.burn>0?x.emissive.set('#5b2000'):x.emissive.setScalar(0));if(e.k==='ghost')m.mats[0].emissive.set(e.fl>0?'#fff':'#2a4a60');
  if(e.elite)glow(X,1.2,Z,4,'#ffb04a',.35);if((e.k==='brute'&&e.s===1)||(boss&&e.s==='rush'&&!e.q))put('strip',X,.07,Z,[e.r*2*U,1,15],'#ff4a3a',o=>o.rotation.y=angle(e.a))}
 // props
 for(const p of G.props){const X=p.x*U,Z=p.y*U;if(Math.hypot(X-px,Z-pz)>30){const m=models.get(p);if(m){m.seen=true;m.root.visible=false}continue}drawProp(p,X,Z,t)}
 for(const l of G.loot){const m=get(l,()=>thing(l.k));m.root.position.set(l.x*U,.55+Math.abs(Math.sin(l.t*4))*.25,l.y*U);m.root.rotation.y=t*3;m.root.scale.setScalar(l.k==='coin'?.85:1.15);if(l.k!=='coin')glow(l.x*U,.6,l.y*U,2,l.k==='heart'?'#ff6a6a':'#ffd98f',.5)}
 for(const s of G.shots){const X=s.x*U,Z=s.y*U;if(s.arrow){put('arrow',X,1,Z,1.1,'#fff',o=>o.rotation.y=Math.atan2(s.vx,s.vy));if(!s.mine)glow(X,1,Z,1.1,'#ff6a4a',.5)}else{const r=s.r*U*.8;put('rim',X,1,Z,r*1.28,INK);put('ball',X,1,Z,r,s.c);put('ball',X,1+r*.3,Z,r*.55,'#fff');glow(X,1,Z,r*6,s.c,.7);put('ball',X-s.vx*U*.05,1,Z-s.vy*U*.05,r*.6,s.c)}}
 for(const z of G.zones){const k=1-z.t/z.m,X=z.x*U,Z=z.y*U,r=z.r*U;if(z.ice){const q=r*Math.min(1,k*1.6);put('disc',X,.08,Z,q,'#bff5ff');put('ring',X,.1,Z,q,'#fff');for(let i=0;i<14;i++){const a=i/14*TAU;put('bit',X+Math.cos(a)*q*.85,.35,Z+Math.sin(a)*q*.85,[.14,.6*(1-k*.6),.14],'#c8f8ff')}}else{put('disc',X,.06,Z,r,'#ff5a3a');put('disc',X,.08,Z,r*k,'#ffd05e');put('ring',X,.09,Z,r,'#ffe08a');const h=z.t*16;put('ball',X,h,Z,.5,'#ff8a3d');glow(X,h,Z,3.4,'#ff8a3d',.8)}}
 for(const f of G.fx)put('bit',f.x*U,Math.max(.08,f.h||.6),f.y*U,.045+f.s*.045*Math.min(1,f.t*4),f.c,o=>o.rotation.set(f.t*9,f.t*7,0));
 if(!calm)for(let i=0;i<22;i++){const a=i*2.4,X=px+Math.sin(a+t*.1)*(3+i*.45),Z=pz+Math.cos(a*1.3+t*.08)*(3+i*.45);glow(X,.6+((t*.3+i*.37)%3),Z,.22,level.B.deco[i%2],.8)}
 for(const[o,m]of models)if(!m.seen){models.delete(o);if(o.d&&o.hp<=0){m.dt=.3;dying.push(m)}else drop(m)}
 dying=dying.filter(m=>{m.dt-=dt;const k=Math.max(0,m.dt/.3);m.root.scale.set(m.s0*(1.5-k*.5)*k,m.s0*k*k,m.s0*(1.5-k*.5)*k);m.mats.forEach(x=>x.emissive.set('#8c8078'));if(m.dt<=0)drop(m);return m.dt>0});finish()}
function drawProp(p,X,Z,t){const bob=calm?0:Math.sin(t*2.4+p.x)*.09;let m;
 if(p.k==='item'||p.k==='ware'){const i=p.item,k=p.pot?'potion':i.slot==='weapon'?weaponOf:i.slot;m=models.get(p);if(m&&m.k!==k+(i?.n||'')){models.delete(p);drop(m);m=null}m=get(p,()=>{const m=thing(k);m.k=k+(i?.n||'');if(k==='sword'||k==='bow'||k==='staff'){m.b.scale.setScalar(.7);if(k==='sword'){m.b.rotation.x=-1.2;m.b.position.y=-.5}if(k==='staff')m.b.position.y=.1}if(p.k==='ware'){m.t=part(geo('ttable',THING.table),m.mats[0],scene,[X,0,Z]);const r=m.root;m.root=new D.Group();scene.remove(r);m.root.add(r,m.t);m.in=r}return m});m.root.visible=true;const o=m.in||m.root;o.position.set(X,(p.k==='ware'?1.55:.85)+bob,Z);o.rotation.y=calm?0:t*1.1;const c=RARE[i?.rar||0];glow(X,o.position.y,Z,2.6,c,.35+(i?.rar||0)*.15);if(p.k==='item')put('ring',X,.05,Z,.55,c);if(i?.rar>1&&p.k==='item')put('beam',X,1.8,Z,[.22,3.6,.22],c);return}
 const kind={open:p.gold?'vault':'chest',dry:'fountain',spent:'altar'}[p.k]||p.k;
 m=get(p,()=>{if(kind==='merchant')return person('merchant');if(kind==='cage'){const m=thing('cage'),o=make(p.f);m.root.add(o.root);o.root.scale.multiplyScalar(.85);o.root.position.y=.18;m.mats.push(...o.mats);m.pal=o;return m}const m=thing(kind);if(kind==='chest'||kind==='vault')m.lid=part(geo('t'+kind+'Lid',THING[kind+'Lid']),m.mats[0],m.root,[0,.64,-.45]);if(kind==='fountain')m.w=part(geo('twater',THING.water),m.mats[0],m.root,null,false);if(kind==='urn')m.root.rotation.y=p.x;return m});
 m.root.visible=true;m.root.position.set(X,0,Z);if(m.lid){const o=p.k==='open';m.lid.rotation.x+=((o?-1.9:0)-m.lid.rotation.x)*.15;if(!o)glow(X,.9,Z,3,kind==='vault'?'#ffd05e':'#ffb04a',.3+bob)}
 if(m.pal){m.pal.upd({t,run:0});glow(X,1.2,Z,4,'#ff9fd0',.15);put('beam',X,3,Z,[.95,6,.95],'#5a2446')}
 if(kind==='merchant'){m.upd({t,run:0});glow(X,1.4,Z,5,'#ffd98f',.3)}if(m.w){m.w.visible=p.k!=='dry';if(p.k!=='dry')glow(X,1.6,Z,3.4,'#8ff5d2',.5)}if(kind==='altar'&&p.k!=='spent')glow(X,1.5,Z,3.2,'#ff4a4a',.5+bob);if(kind==='stairs'){put('beam',X,3,Z,[1.1,6,1.1],'#2f9a80');glow(X,.8,Z,4.5,'#4fd0a8',.3)}}
let weaponOf='sword';
function finish(){for(const k in inst){const o=inst[k];o.count=o.n;if(o.n){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}}R.render(scene,cam)}
function lobbyFrame(S,t){if(level)clear();if(!lobby)lobby=hall();lobby.g.visible=true;scene.background.set('#4b1a3c');scene.fog.color.set('#6b2448');scene.fog.near=16;scene.fog.far=60;hem.color.set('#ffe0d8');hem.groundColor.set('#8c4a78');hem.intensity=.5;sun.color.set('#fff0dc');sun.intensity=.42;sun.position.set(5,12,10);sun.target.position.set(0,0,-2);hl.position.set(1.5,3,3);hl.intensity=.15;hole.value.set(9,9,0);
 if(lobby.k!==S.hero){if(lobby.hero)drop(lobby.hero);lobby.hero=person(S.hero);lobby.g.add(lobby.hero.root);lobby.k=S.hero;if(!lobby.soft)lobby.t=t;lobby.soft=false}const h=lobby.hero,k=Math.min(1,(t-lobby.t)*3);h.root.rotation.y=S.maker?turnBy+.2:(calm?.25:.25+Math.sin(t*.5)*.25)+(1-k)*3;h.root.position.y=0;h.root.scale.setScalar(LOOK[S.hero].size*(.6+.4*k));h.upd({t,draw:0});lobby.boss.upd({t:t*.6,cast:0});
 const tk=S.team.join();if(lobby.tk!==tk){(lobby.pals||[]).forEach(drop);lobby.pals=S.team.map(k=>{const m=make(k);lobby.g.add(m.root);return m});lobby.tk=tk}lobby.pals.forEach((m,i)=>{m.root.visible=!S.maker;m.root.position.set(i?1.35:-1.3,0,i?.1:-.35);m.root.rotation.y=i?-.35:.4;m.upd({t:t+i*1.3,run:0})});
 lamps.forEach((l,i)=>{l.color.set('#ff9a4a');l.intensity=i<2?.6+(calm?0:Math.sin(t*9+i)*.08):0;l.position.set(i?3.9:-3.9,1.6,-3.8)});for(const x of[-3.9,3.9]){const f=calm?1:1+Math.sin(t*12+x)*.12;put('flame',x,1.1,-4.6,[1,1*f,1],'#ff8a3d');put('flame',x,.95,-4.6,[.55,.6*f,.55],'#fff3b0');glow(x,1.3,-4.6,5,'#ff8a3d',.6)}
 if(!calm)for(let i=0;i<34;i++)glow(Math.sin(i*2.4+t*.1)*(2+i*.2),((t*.4+i*.41)%6)-.3,-6+i%9,.16+i%3*.05,i%3?'#ffb04a':'#8ff5d2',.9);
 const tall=H>W;cam.fov=tall?46:38;cam.updateProjectionMatrix();if(S.maker){if(tall){cam.position.set(0,1.5,8);cam.lookAt(0,-.55,0)}else{const o=-940/H;cam.position.set(o,1.5,6.2);cam.lookAt(o,1.3,0)}}else if(tall){cam.position.set(0,1.6,12);cam.lookAt(0,-1.55,0)}else{const o=-Math.min(2.3,W/H*1.25);cam.position.set(o*.75,1.8,8.2);cam.lookAt(o,1.35,0)}cam.updateMatrixWorld()}
function portrait(k,n=132){const s=new D.Scene(),m=make(k),c=new D.PerspectiveCamera(24,1,.1,30),L=LOOK[k]||{},h=L.size||0;s.background=C({knight:'#f4a08a',ranger:'#a8dcb8',mage:'#c8a8e8',pip:'#a8d8f0',bramble:'#d8e8a0',fenn:'#f8c890',gloop:'#c8a0e0',cinder:'#8fd0d0',wisp:'#7a6ab8'}[k]);s.add(new D.HemisphereLight('#fff','#c8a0b0',.8));const l=new D.DirectionalLight('#fff',.5);l.position.set(3,5,6);s.add(l,m.root);m.root.rotation.y=.3;m.upd({t:1,run:0});const y=h?(L.hat?2.05:1.88)*h:k==='wisp'?1.25:.72;c.position.set(0,y,L.hat?4.9:h?3.7:4);c.lookAt(0,y,0);
 const pr=R.getPixelRatio();R.setPixelRatio(1);R.setSize(n,n,false);R.render(s,c);const o=document.createElement('canvas');o.width=o.height=n;o.getContext('2d').drawImage(R.domElement,0,0,n,n);m.mats.forEach(x=>x.dispose());R.setPixelRatio(pr);size(W,H);return o}
/* screen <-> floor */
const pv=v3();function project(x,y,h){pv.set(x*U,h,y*U).project(cam);return{x:(pv.x+1)/2*W,y:(1-pv.y)/2*H,ok:pv.z<1}}
function ground(sx,sy){ray=ray||new D.Raycaster();ray.setFromCamera({x:sx/W*2-1,y:1-sy/H*2},cam);const o=ray.ray,k=(.9-o.origin.y)/o.direction.y;return k>0?{x:(o.origin.x+o.direction.x*k)/U,y:(o.origin.z+o.direction.z*k)/U}:null}
return{setLook,BASE,get turn(){return turnBy},set turn(v){turnBy=v},init,size,frame,portrait,project,ground,quality,get q(){return q},get yaw(){return yaw},set yaw(v){yaw=v},set weapon(v){weaponOf=v},height:e=>(models.get(e)?.h||1.6)*(e.elite?1.35:1),info:()=>R.info.render}
})();
