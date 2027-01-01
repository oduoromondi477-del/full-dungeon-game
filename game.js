const $=i=>document.getElementById(i),cv=$('cv'),ov=$('ov'),cx=ov.getContext('2d'),TAU=Math.PI*2,T=16;let W=54,H=46;
const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),pick=a=>a[Math.floor(R(a.length))];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=RI(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- data ---------- */
const BIOMES=[{n:'The Catacombs'},{n:'The Drowned Vault'},{n:'The Ember Forge'}];
const DIFF=[{n:'Gentle',d:.6,h:.85},{n:'Normal',d:1,h:1},{n:'Brutal',d:1.5,h:1.25}];
const HEROES={
 knight:{n:'Knight',wpn:'sword',hp:125,dmg:23,rate:.42,spd:76,skill:'Whirlwind',cd:5,about:'Tough and close-up. Wide sword swings, and a whirlwind that hits everything around you.'},
 ranger:{n:'Ranger',wpn:'bow',hp:90,dmg:16,rate:.36,spd:86,skill:'Volley',cd:5,about:'Quick on their feet. Fast arrows from a distance, and a volley of nine at once.'},
 mage:{n:'Mage',wpn:'staff',hp:78,dmg:21,rate:.55,spd:78,skill:'Frost nova',cd:6.5,about:'Fragile and explosive. Seeking bolts that burst, and a nova that freezes the room.'}};
// elements: a hit leaves its element on a foe, and a second, different one sets off a reaction
const EL={ember:{n:'Ember',c:'#ff8a4a'},tide:{n:'Tide',c:'#5ac0ff'},frost:{n:'Frost',c:'#b0f2ff'},storm:{n:'Storm',c:'#c8a4ff'},bloom:{n:'Bloom',c:'#98e86c'}};
const RX={'ember+tide':['Steam',1.7],'ember+frost':['Thaw',1.9],'ember+storm':['Blast',1,'area'],'bloom+ember':['Wildfire',1.2,'burn'],'frost+tide':['Freeze',1,'hold'],'storm+tide':['Surge',1,'chain'],'bloom+tide':['Overgrowth',1.15,'heal'],'frost+storm':['Shatter',1.3,'area'],'bloom+storm':['Thornspark',1.1,'chain'],'bloom+frost':['Brittle',1.4,'slow']};
const HEL={knight:'ember',ranger:'storm',mage:'frost'},ULT={knight:'Sunflare',ranger:'Thunderfall',mage:'Winter Crown'};
const FOES={
 mossling:{n:'Mossling',hp:38,dmg:10,spd:46,r:5,xp:10,ai:'chase',f:99},
 boar:{n:'Tuskling',hp:56,dmg:14,spd:40,r:7,xp:14,ai:'charge',f:99},
 slime:{n:'Slime',hp:32,dmg:9,spd:36,r:6,xp:8,ai:'hop',f:1,el:'tide'},
 bat:{n:'Bat',hp:17,dmg:7,spd:66,r:5,xp:7,ai:'bat',f:1,fly:1},
 skeleton:{n:'Skeleton',hp:44,dmg:12,spd:42,r:5,xp:12,ai:'chase',f:1},
 archer:{n:'Bone archer',hp:30,dmg:11,spd:36,r:5,xp:14,ai:'shoot',f:2,col:'#fff1df',ps:125,cd:2},
 spider:{n:'Spider',hp:27,dmg:9,spd:60,r:6,xp:11,ai:'leap',f:3},
 ghost:{n:'Ghost',hp:36,dmg:13,spd:33,r:6,xp:14,ai:'ghost',f:4,fly:1},
 brute:{n:'Brute',hp:115,dmg:20,spd:32,r:8,xp:28,ai:'charge',f:4},
 imp:{n:'Imp',hp:38,dmg:13,spd:46,r:5,xp:17,ai:'shoot',f:6,col:'#f08a34',ps:105,cd:1.7,n3:1,el:'ember'}};
const BOSSES=[
 {k:'king',n:'The Bone King',hp:900,dmg:24,spd:34,r:15,xp:120,add:'skeleton'},
 {k:'eye',n:'The Drowned Eye',hp:2100,dmg:36,spd:26,r:16,xp:200,add:'bat',fly:1},
 {k:'tyrant',n:'The Ember Tyrant',hp:4000,dmg:50,spd:40,r:15,xp:320,add:'imp'}];
// friends: hp and dmg are shares of the hero's own, so they keep up as you grow
const FRIENDS={
 pip:{el:'storm',n:'Pip',role:'Shield squire',about:'Stands in front and draws foes away from you.',move:'Ground slam: stuns nearby foes',hp:1.25,dmg:.45,rate:.8,rng:20,melee:1,pull:45,hi:'I\'ll go first!',up:'Still standing!'},
 bramble:{el:'bloom',n:'Bramble',role:'Hedge healer',about:'Heals you when you\'re hurt and throws thorns.',move:'Bloom: heals everyone and wakes the fallen',hp:.75,dmg:.28,rate:1,rng:95,col:'#a8e07a',hi:'Mind your knees, dear.',up:'Up we get.'},
 fenn:{el:'storm',n:'Fenn',role:'Fox archer',about:'Quick arrows from a safe distance.',move:'Arrow rain: a shot at every foe in sight',hp:.7,dmg:.38,rate:.65,rng:115,arrow:1,hi:'Race you to the stairs.',up:'That didn\'t count.'},
 gloop:{el:'tide',n:'Gloop',role:'Friendly slime',about:'Bounces on foes and gathers loot for you.',move:'Big bounce: flattens foes and pulls in all loot',hp:1,dmg:.5,rate:.95,rng:22,melee:1,hop:1,hi:'Bloop!',up:'Bloop?'},
 cinder:{el:'ember',n:'Cinder',role:'Runaway imp',about:'Fireballs that burst and set foes alight.',move:'Fireburst: three great fireballs',hp:.7,dmg:.42,rate:1.15,rng:105,col:'#ff8a3d',burn:1,splash:18,hi:'I never liked that boss anyway.',up:'Ow. Hot.'},
 wisp:{el:'frost',n:'Wisp',role:'Small ghost',about:'Chilling bolts that slow foes down.',move:'Hush: freezes every foe nearby',hp:.65,dmg:.3,rate:.8,rng:100,col:'#bfeef0',cold:1,fly:1,hi:'You can see me?',up:'Boo. I\'m back.'}};
const PERKS={
 edge:['Sharp edge','15% more damage'],blood:['Thick blood','25 more max health, and heal 25'],hands:['Quick hands','Attack 12% faster'],
 feet:['Fleet feet','Move 8% faster'],eye:['Keen eye','8% more critical hits'],leech:['Leech','Heal 3% of damage dealt'],
 ember:['Ember touch','Hits set foes on fire'],frost:['Cold iron','Hits slow foes'],multi:['Many arms','An extra shot, or a wider and longer swing'],
 thorn:['Thorns','Foes that hit you take 20 damage'],focus:['Focus','Skill recharges 15% faster'],magpie:['Magpie','30% more gold, and it flies to you'],
 brew:['Brewer','Potions heal more, and you get 2 now'],wind:['Second wind','Cheat death once'],skin:['Stone skin','4 more defence']};
const ONCE=['ember','frost','wind'];
const AFF={crit:['critical hits',.05,1],rate:['attack speed',.07,1],leech:['life steal',.02,1],hp:['max health',12],move:['move speed',.05,1],cdr:['skill recharge',.07,1],gold:['gold found',.2,1]};
const RAR=['Common','Fine','Rare','Relic'],PRE=[['Worn','Plain','Old'],['Honed','Sturdy','Bright'],['Gilded','Grim','Vaunted'],['Star-eaten','Saintless','Undying']];
const WN={sword:['Sword','Falchion','Longsword','Greatblade'],bow:['Bow','Recurve','Longbow','Warbow'],staff:['Rod','Staff','Sceptre','Crook']};

/* ---------- sound ---------- */
let ac,mute=false;
const store={get(k){try{return JSON.parse(localStorage.getItem('stair.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('stair.'+k,JSON.stringify(v))}catch{}}};
mute=!!store.get('mute');
const wake=()=>{try{ac=ac||new AudioContext();ac.resume().catch(()=>{})}catch{}};
function tone(f,d=.1,type='square',v=.05,to=f,at=0){if(!ac||mute)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
const SFX={swing:()=>tone(300,.09,'triangle',.06,120),shoot:()=>tone(620,.08,'triangle',.05,300),bolt:()=>tone(420,.14,'sine',.07,820),hit:()=>tone(170,.08,'square',.04,80),
 kill:()=>{tone(220,.18,'sawtooth',.04,50)},hurt:()=>tone(130,.22,'sawtooth',.08,50),coin:()=>{tone(980,.05,'square',.025);tone(1320,.09,'square',.025,1320,.05)},
 heal:()=>[440,554,660].forEach((f,i)=>tone(f,.15,'sine',.06,f,i*.07)),level:()=>[392,523,659,784].forEach((f,i)=>tone(f,.2,'square',.035,f,i*.09)),
 boom:()=>tone(110,.35,'sawtooth',.08,28),dash:()=>tone(240,.12,'sine',.07,560),chest:()=>[330,440,587].forEach((f,i)=>tone(f,.14,'triangle',.07,f,i*.08)),no:()=>tone(150,.12,'square',.04,110)};
// soft plucked notes over slow chords; quicker and lower near a fight
let mt=0,mi=0,echo=null;const hz=n=>220*2**(n/12);
function note(f,d,v,type='triangle',at=0){if(!ac||mute)return;if(!echo){const l=ac.createDelay(1),g=ac.createGain();l.delayTime.value=.33;g.gain.value=.34;l.connect(g).connect(l);l.connect(ac.destination);echo=l}const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);g.connect(echo);o.start(t);o.stop(t+d+.05)}
function music(dt){if(mode!=='play')return;mt-=dt;if(mt>0)return;const boss=G.boss&&G.boss.awake&&G.boss.hp>0,fight=boss||G.foes.some(e=>e.awake&&dist(e,P)<160);
 if(G.vale){const night=G.tod>.55&&G.tod<.95,ch=[[0,4,7,11],[-5,2,7,11],[-3,0,4,9],[-7,0,5,9]],mn=[[-3,0,4,7],[-7,-3,0,5],[0,4,7,11],[-5,-1,2,7]],c=(night||G.reg===2?mn:ch)[(mi>>3)%4],b=mi%8;mt=fight?.21:night?.42:.33;
  if(b===0){note(hz(c[0]-12),2.6,.05,'sine');c.forEach((n,i)=>note(hz(n),2.8,.011,'sine',i*.03))}if(fight){note(hz(c[0]-12),.18,b%2?.02:.045,'square');if(b%3===0)note(hz(c[(mi*3)%4]+12),.3,.03)}else if(b%2===0||R()<.35)note(hz(c[[0,2,1,3,2,1,3,2][b]]+12+(R()<.18?12:0)),1.5,.034);if(!fight&&(mi>>5)%2&&b%4===2)note(hz([12,14,16,19,21,24][RI(0,5)]),2,.024,'sine')}
 else{mt=boss?.2:fight?.26:.5;const s=[[0,3,7,12,10,7,3,7],[0,5,8,12,8,5,3,5],[0,1,7,8,13,8,7,1]][G.b],n=s[mi%8]+(mi%32>15?-2:0)-12;if(fight||R()<.72)note(hz(n),boss?.22:.9,boss?.02:.032,boss?'square':'triangle');if(mi%8===0)note(hz(n-12),1.8,.06,'sine')}mi++}

/* ---------- state ---------- */
let mode='title',P=null,G=null,hero='knight',diff=1,time=0,shake=0,stop=0,cam={x:0,y:0},near=null,saved=null,choices=null;
const keys={},mouse={x:0,y:0,on:false,l:false,r:false},joy={x:0,y:0,id:null,ox:0,oy:0},look={id:null,x:0,t:0},tb={atk:false};let draft=null,have=['pip','bramble'],team=['pip','bramble'];
const saveFriends=()=>store.set('friends',{have,team}),realFriends=(l,from)=>[...new Set(Array.isArray(l)?l:[])].filter(k=>Object.hasOwn(FRIENDS,k)&&(!from||from.includes(k)));
let coarse=matchMedia('(pointer:coarse)').matches;

const newHero=k=>({k,diff,team:[...team],fhp:{},tcd:0,x:0,y:0,r:5,lvl:1,xp:0,gold:0,keys:0,pots:2,hp:HEROES[k].hp,perks:{},gear:{},kills:0,floor:1,t:0,wind:0,
 ink:0,aim:0,atk:0,cd:0,dash:0,dcd:0,iv:0,swing:0,face:1,mv:0});
const need=()=>35+(P.lvl-1)*30,perk=k=>P.perks[k]||0;
const aff=k=>['weapon','armour','ring'].reduce((s,g)=>s+(P.gear[g]?.a[k]||0),0);
const st={
 hp:()=>Math.round(HEROES[P.k].hp+(P.lvl-1)*7+perk('blood')*25+aff('hp')),
 dmg:()=>(HEROES[P.k].dmg+(P.gear.weapon?.v||0))*(1+.15*perk('edge')+.05*(P.lvl-1)),
 def:()=>(P.gear.armour?.v||0)+4*perk('skin'),
 rate:()=>HEROES[P.k].rate/(1+.12*perk('hands')+aff('rate')),
 spd:()=>HEROES[P.k].spd*(1+.08*perk('feet')+aff('move')),
 crit:()=>.05+.08*perk('eye')+aff('crit'),leech:()=>.03*perk('leech')+aff('leech'),
 cd:()=>HEROES[P.k].cd*Math.max(.35,.85**perk('focus')-aff('cdr')),gold:()=>1+.3*perk('magpie')+aff('gold')};

function mkItem(f,luck=0,slot){
 slot=slot||pick(['weapon','weapon','armour','ring']);const q=R()+luck,rar=q>1.12?3:q>.82?2:q>.45?1:0,a={};
 shuffle(Object.keys(AFF)).slice(0,rar+(slot==='ring'?1:0)).forEach(k=>a[k]=+(AFF[k][1]*(1+f*.06)*R(.8,1.3)).toFixed(k==='hp'?0:2));
 const v=slot==='weapon'?Math.round((2+f*2.1)*(1+rar*.28)*R(.85,1.15)):slot==='armour'?Math.round((2+f*1.15)*(1+rar*.28)*R(.85,1.15)):0;
 const base=slot==='weapon'?WN[HEROES[P.k].wpn][rar]:slot==='armour'?pick(['Mail','Cuirass','Harness']):pick(['Ring','Signet','Band']);
 return{slot,rar,v,a,n:pick(PRE[rar])+' '+base,cost:Math.round((22+f*9)*(1+rar*.7))}}
const itemText=i=>[i.slot==='weapon'?`+${i.v} damage`:i.slot==='armour'?`+${i.v} defence`:'',...Object.entries(i.a).map(([k,v])=>`+${AFF[k][2]?Math.round(v*100)+'%':v} ${AFF[k][0]}`)].filter(Boolean).join(', ');

/* ---------- level building ---------- */
const at=(x,y)=>x<0||y<0||x>=W||y>=H?0:G.m[y*W+x],solid=(x,y)=>{const t=at(Math.floor(x/T),Math.floor(y/T));return t===0||t===4};
function field(x,y,out=new Int16Array(W*H)){out.fill(-1);const q=[y*W+x];out[q[0]]=0;for(let i=0;i<q.length;i++){const c=q[i];for(const d of[1,-1,W,-W]){const n=c+d;if(G.m[n]&&out[n]<0){out[n]=out[c]+1;q.push(n)}}}return out}
function build(f){W=54;H=46;P.alt=P.vy=0;P.air=P.glide=P.climb=P.swim=P.sprint=false;
 const b=Math.floor((f-1)/3)%3,boss=f%3===0;
 G={f,b,m:new Uint8Array(W*H),seen:new Uint8Array(W*H),rooms:[],foes:[],shots:[],fx:[],txt:[],allies:[],later:[],loot:[],props:[],zones:[],torch:[],flow:null,ft:0,boss:null,done:false};
 const carve=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>1&&j>1&&i<W-2&&j<H-2)G.m[j*W+i]=G.m[j*W+i]||1};
 const mid=r=>({x:r.x+(r.w>>1),y:r.y+(r.h>>1)});
 const link=(a,c)=>{a=mid(a);c=mid(c);const hx=R()<.5;carve(Math.min(a.x,c.x),hx?a.y:c.y,Math.abs(a.x-c.x)+2,2);carve(hx?c.x:a.x,Math.min(a.y,c.y),2,Math.abs(a.y-c.y)+2)};
 if(boss){G.rooms=[{x:5,y:19,w:9,h:8},{x:24,y:14,w:23,h:17}]}
 else for(let n=0;n<400&&G.rooms.length<Math.min(8+f,13);n++){const w=RI(7,12),h=RI(6,10),r={x:RI(3,W-w-4),y:RI(4,H-h-4),w,h};
  if(G.rooms.every(o=>r.x>o.x+o.w+2||o.x>r.x+r.w+2||r.y>o.y+o.h+3||o.y>r.y+r.h+3))G.rooms.push(r)}
 G.rooms.forEach(r=>carve(r.x,r.y,r.w,r.h));
 G.rooms.forEach((r,i)=>{if(i){const o=G.rooms.slice(0,i).sort((p,q)=>dist(mid(p),mid(r))-dist(mid(q),mid(r)))[0];link(o,r)}});
 if(!boss)for(let i=0;i<2;i++)link(pick(G.rooms),pick(G.rooms));
 const s=mid(G.rooms[0]);P.x=s.x*T+8;P.y=s.y*T+8;
 const px=(r,m=1)=>({x:(RI(r.x+m,r.x+r.w-1-m)+.5)*T,y:(RI(r.y+m,r.y+r.h-1-m)+.5)*T});
 const free=(r,m)=>{for(let i=0;i<40;i++){const p=px(r,m);if(!solid(p.x,p.y)&&G.props.every(o=>dist(o,p)>20)&&dist(P,p)>30&&at(p.x/T|0,p.y/T|0)===1)return p}return px(r,m)};
 const prop=(k,p,o={})=>{G.props.push({k,...p,...o});return p};
 const urns=r=>{const cs=[[r.x,r.y],[r.x+r.w-1,r.y],[r.x,r.y+r.h-1],[r.x+r.w-1,r.y+r.h-1]];cs.forEach(c=>{if(R()<.45&&at(...c)===1)prop('urn',{x:c[0]*T+8,y:c[1]*T+8})})};
 if(boss){const a=G.rooms[1];[[4,4],[18,4],[4,12],[18,12]].forEach(([i,j])=>G.m[(a.y+j)*W+a.x+i]=0);
  const B=BOSSES[b],lap=1+Math.floor((f-1)/9)*.9;const m=mid(a);G.boss=foe(B.k,m.x*T+8,m.y*T+8,{...B,hp:B.hp*lap,dmg:B.dmg*lap,ai:'boss'});prop('fountain',{x:(G.rooms[0].x+2)*T,y:(G.rooms[0].y+2)*T})}
 else{
  const d=field(s.x,s.y),rest=G.rooms.slice(1).sort((p,q)=>d[mid(q).y*W+mid(q).x]-d[mid(p).y*W+mid(p).x]),end=rest.shift(),e=mid(end);
  prop('stairs',{x:e.x*T+8,y:e.y*T+8});shuffle(rest);
  const shop=rest.pop(),holy=rest.pop();let c=mid(shop);
  prop('merchant',{x:c.x*T+8,y:c.y*T-10});[-26,0,26].forEach((o,i)=>prop('ware',{x:c.x*T+8+o,y:c.y*T+14},i===0?{pot:1,cost:18+f*3}:{item:mkItem(f+1,.2)}));
  c=mid(holy);prop(f%2?'fountain':'altar',{x:c.x*T+8,y:c.y*T+8});prop('chest',free(holy));
  const fight=[...rest,end],kinds=Object.keys(FOES).filter(k=>FOES[k].f<=f);
  fight.forEach((r,ri)=>{
   if(r.w>8&&r.h>7&&r!==end&&R()<.6)[[2,2],[r.w-3,2],[2,r.h-3],[r.w-3,r.h-3]].forEach(([i,j])=>G.m[(r.y+j)*W+r.x+i]=0);
   else if(r!==end&&R()<.65){const q=px(r,2),hz=b&&R()<.65;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const X=(q.x/T|0)+i,Y=(q.y/T|0)+j;if(X>r.x&&X<r.x+r.w-1&&Y>r.y&&Y<r.y+r.h-1&&(hz?i*i+j*j<R(3,7):R()<.25))G.m[Y*W+X]=hz?2:3}}
   const n=RI(2,4)+Math.floor(f/3),k=pick(kinds);for(let i=0;i<n;i++){const p=free(r);foe(R()<.5?k:pick(kinds),p.x,p.y)}
   if(ri===0||R()<.12){const p=free(r);foe(pick(kinds),p.x,p.y,null,true)}
   if(R()<.3)prop('chest',free(r))});
  prop('vault',free(pick(rest.length?rest:[end])));
  const held=Object.keys(FRIENDS).find(k=>!have.includes(k));if(f>1&&held)prop('cage',free(pick(rest.length?rest:[end])),{f:held})}
 G.rooms.forEach(urns);
 // wall torches sit above floor tiles
 G.rooms.forEach(r=>{for(let i=r.x+1;i<r.x+r.w-1;i+=4)if(!at(i,r.y-1)&&at(i,r.y))G.torch.push({x:i*T+8,y:r.y*T-9})});
 G.flow=field(P.x/T|0,P.y/T|0);P.fhp={};P.team.forEach(join);cam.x=P.x;cam.y=P.y;P.floor=f;if(P.adv&&boss)G.exit=1}
function foe(k,x,y,def,elite){const d=def||FOES[k],s=def?1:1.2+.31*(G.f-1),e={k,d,x,y,r:d.r,hp:d.hp*s*(elite?2.6:1)*DIFF[P.diff].h*(1+.2*P.team.length),dmg:d.dmg*DIFF[P.diff].d*(def?1:1.15+.24*(G.f-1))*(elite?1.25:1),spd:d.spd*R(.9,1.1),
  elite:!!elite,awake:false,t:R(1,2),s:0,vx:0,vy:0,kx:0,ky:0,fl:0,burn:0,slow:0,frz:0,face:1,ph:0,n:0,a:0};e.max=e.hp;e.el=d.el||null;e.elT=d.el?1e9:0;e.hx=x;e.hy=y;G.foes.push(e);return e}

/* ---------- helpers ---------- */
function move(e,dx,dy,fly){fly=fly||(G.vale&&e.ally);const r=e.r*.8,hit=(x,y)=>fly?x<T*2||y<T*2||x>W*T-T*2||y>H*T-T*2:solid(x-r,y-r)||solid(x+r,y-r)||solid(x-r,y+r)||solid(x+r,y+r);let h=false;if(!fly&&hit(e.x,e.y)){e.x+=clamp((Math.floor(e.x/T)+.5)*T-e.x,-2,2);e.y+=clamp((Math.floor(e.y/T)+.5)*T-e.y,-2,2)}
 if(!hit(e.x+dx,e.y))e.x+=dx;else h=true;if(!hit(e.x,e.y+dy))e.y+=dy;else h=true;return h}
function los(a,b){if(G.vale){const n=Math.ceil(dist(a,b)/16),p=LAND.h(a.x/8,a.y/8)+1.6,q=LAND.h(b.x/8,b.y/8)+1.6;for(let i=1;i<n;i++)if(LAND.h((a.x+(b.x-a.x)*i/n)/8,(a.y+(b.y-a.y)*i/n)/8)>p+(q-p)*i/n+.4)return false;return true}const n=Math.ceil(dist(a,b)/6);for(let i=1;i<n;i++)if(solid(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true}
function puff(x,y,c,n=8,s=60){if(calm)n=Math.min(n,3);V.spark(x,y,.9,c,Math.round(n*2.4),s)}
const say=(x,y,s,c='#fff1df',z=8)=>G.txt.push({x:x+R(-4,4),y0:y+8,y,s,c,z,t:.8});
let tt;function toast(s){const e=$('toast');e.textContent=s;e.style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>e.style.opacity=0,2200)}
const quake=n=>{if(!calm)shake=Math.max(shake,n)};
const drop=(k,x,y,n=1)=>{for(let i=0;i<n;i++)G.loot.push({k,x,y,vx:R(-55,55),vy:R(-55,55),t:0})};
const dropItem=(x,y,item)=>{let X=x+R(-3,3),Y=y+R(4,8);if(solid(X,Y)){X=x;Y=y}if(solid(X,Y)){X=P.x;Y=P.y}G.props.push({k:'item',x:X,y:Y,item})};
function shot(x,y,a,v,dmg,o={}){G.shots.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,dmg,r:3,t:2.4,mine:false,c:'#fff1df',hit:[],...o})}

/* ---------- combat ---------- */
function react(e,d,el){if(!e.el||e.elT<=0||e.el===el){e.el=el;e.elT=7;return d}
 const[n,k,fx]=RX[[e.el,el].sort().join('+')],c=EL[el].c,boss=e.d.ai==='boss';e.el=null;e.elT=0;G.txt.push({x:e.x,y0:e.y-6,y:e.y,s:n,c,z:10.5,t:1.1});puff(e.x,e.y,c,14,120);G.zones.push({x:e.x,y:e.y,r:fx==='area'?40:20,t:.3,m:.3,ice:1,c});P.en=Math.min(100,(P.en||0)+4);P.rx=(P.rx||0)+1;
 const by=(m,f,lim=9)=>G.foes.filter(o=>o!==e&&o.hp>0&&dist(o,e)<m+o.r).slice(0,lim).forEach(f);
 if(fx==='area'){SFX.boom();by(40,o=>hurt(o,d*.7,ang(e,o),120,'pal'))}if(fx==='chain')by(70,o=>{G.zones.push({x:o.x,y:o.y,r:9,t:.25,m:.25,ice:1,c,bolt:1});hurt(o,d*.6,0,10,'pal')},3);
 if(fx==='burn')e.burn=4.5;if(fx==='hold')e.frz=boss?.6:2.2;if(fx==='slow')e.slow=4;if(fx==='heal')heal(st.hp()*.04,true);return d*k}
function hurt(e,d,a,kb=60,quiet,el){const pal=quiet==='pal';if(e.hp<=0)return;if(el)d=react(e,d,el);if(quiet!==true)P.en=Math.min(100,(P.en||0)+(pal?.6:2.2));let c=!quiet&&R()<st.crit();d*=quiet?1:R(.9,1.1)*(c?2:1);e.hp-=d;e.fl=.1;wakeFoe(e);
 if(pal){const k=kb*(e.d.ai==='boss'?.05:e.k==='brute'?.4:1);e.kx+=Math.cos(a)*k;e.ky+=Math.sin(a)*k;puff(e.x,e.y,'#8ff5d2',2,60)}
 if(!quiet){const k=kb*(e.d.ai==='boss'?.05:e.k==='brute'?.4:1);e.kx+=Math.cos(a)*k;e.ky+=Math.sin(a)*k;
  const l=st.leech();if(l)heal(d*l,true);if(perk('ember'))e.burn=2.5;if(perk('frost'))e.slow=1.5;SFX.hit();puff(e.x,e.y,'#fff1df',3,70)}
 say(e.x,e.y-10,Math.round(d)+(c?'!':''),el?EL[el].c:pal?'#8ff5d2':quiet?'#f08a34':c?'#ffd05e':'#fff1df',c?11:8);if(e.hp<=0)die(e)}
const wakeFoe=e=>{if(!e.awake){e.awake=true;G.foes.forEach(o=>{if(!o.awake&&o.d.ai!=='boss'&&dist(o,e)<55)o.awake=true})}};
function die(e){P.kills++;P.en=Math.min(100,(P.en||0)+5);SFX.kill();puff(e.x,e.y,{slime:'#35a79c',bat:'#9355b8',ghost:'#bfeef0',imp:'#d93a3a'}[e.k]||'#fff1df',16,100);
 gainXp(Math.round(e.d.xp*(e.elite?2.5:1)*(1+.07*(G.f-1))));
 if(G.vale&&valeDeath(e))return;
 if(e.d.ai==='boss'){quake(9);SFX.boom();stop=.25;G.foes.forEach(o=>{if(o!==e)o.hp=0});G.shots=[];G.zones=[];G.done=true;puff(e.x,e.y,'#ffd05e',60,180);
  drop('coin',e.x,e.y,22);drop('heart',e.x,e.y,4);const m=G.rooms[1],x=(m.x+m.w/2)*T,y=(m.y+m.h/2)*T;dropItem(x-28,y,mkItem(G.f+1,.6,'weapon'));dropItem(x,y+30,mkItem(G.f+1,.6,'armour'));dropItem(x+28,y,mkItem(G.f+1,.6,'ring'));
  G.props.push({k:'stairs',x,y});toast(e.d.n+' has fallen');if(P.adv){if(G.f===ADV.stage*3+3&&ADV.stage<3)ADV.stage++;saveVale()}else if(G.f===9)win=1.6;return}
 if(e.elite){drop('key',e.x,e.y);dropItem(e.x,e.y,mkItem(G.f,.3));quake(4)}
 drop('coin',e.x,e.y,RI(1,3)+(e.elite?6:0));if(R()<.12)drop('heart',e.x,e.y);if(R()<.045)drop('potion',e.x,e.y)}
let win=0;
function gainXp(n){P.xp+=n;while(P.xp>=need()){P.xp-=need();P.lvl++;P.ink++;P.hp=Math.min(st.hp(),P.hp+st.hp()*.25);SFX.level();puff(P.x,P.y,'#5fd0c5',24,110)}}
function heal(n,q){const o=P.hp;P.hp=Math.min(st.hp(),P.hp+n);if(!q){say(P.x,P.y-12,'+'+Math.round(P.hp-o),'#5fd0c5',10);SFX.heal();puff(P.x,P.y,'#5fd0c5',12)}}
function bite(d,src){if(P.iv>0||P.dash>0||mode!=='play'||G.done||above()>1.3)return;d=Math.max(1,Math.round(d*22/(22+st.def())));P.hp-=d;P.iv=.65;stop=.05;quake(4);SFX.hurt();say(P.x,P.y-12,'-'+d,'#ff7a70',11);puff(P.x,P.y,'#d93a3a',10,90);
 if(src&&perk('thorn'))hurt(src,20*perk('thorn'),0,0,true);
 if(P.hp<=0){if(perk('wind')&&!P.wind){P.wind=1;P.hp=st.hp()*.5;P.iv=2;toast('Second wind');SFX.level();return}P.hp=0;gameOver()}}
const rank=p=>dist(p,P)+(p.k==='item'?30:p.k==='vault'&&!P.keys?60:0);
const target=m=>G.foes.filter(e=>e.hp>0&&dist(e,P)<m&&los(P,e)).sort((a,b)=>dist(a,P)-dist(b,P))[0];
function aimNow(){if(mouse.on&&!coarse&&!G.vale){const g=V.ground(mouse.x,mouse.y);if(g&&dist(g,P)>3)P.aim=ang(P,g);return}const e=target(P.k==='knight'?55:170);if(e)P.aim=ang(P,e);else if(G.vale&&P.k!=='knight'&&mouse.on&&!coarse)P.aim=-Math.PI/2-V.yaw}
function smash(x,y,r){G.props=G.props.filter(p=>{if(p.k!=='urn'||Math.hypot(p.x-x,p.y-y)>r+6)return true;puff(p.x,p.y,'#97613f',10,80);SFX.hit();if(R()<.5)drop('coin',p.x,p.y,RI(1,3));else if(R()<.2)drop('heart',p.x,p.y);return false})}
function attack(){if(P.atk>0)return;aimNow();P.atk=P.atkm=st.rate();P.swing=.18;P.combo=time-(P.ct||0)<1.1?((P.combo||0)+1)%3:0;P.ct=time;const fin=P.combo===2,d=st.dmg()*(fin?1.45:1),m=perk('multi');
 if(P.k==='knight'){SFX.swing();const reach=29+m*5+(fin?7:0),arc=1.05+m*.25+(fin?.5:0);if(fin)quake(1.5);P.reach=reach;P.arc=arc;
  G.foes.forEach(e=>{if(dist(e,P)<reach+e.r){const a=ang(P,e),q=Math.abs(Math.atan2(Math.sin(a-P.aim),Math.cos(a-P.aim)));if(q<arc||dist(e,P)<e.r+6)hurt(e,d,a,fin?170:90,0,fin?'ember':0)}});smash(P.x+Math.cos(P.aim)*15,P.y+Math.sin(P.aim)*15,12)}
 else for(let i=0;i<=m;i++){const a=P.aim+(i-m/2)*.17;if(P.k==='ranger'){if(!i)SFX.shoot();shot(P.x,P.y-1,a,240,d,{mine:true,arrow:1,t:.95,el:fin?'storm':0,pierce:fin?1:0})}else{if(!i)SFX.bolt();shot(P.x,P.y-1,a,165,d,{mine:true,c:'#bfeef0',splash:22,seek:1,r:fin?5.5:4,t:1.3,el:fin?'frost':0})}}}
function skill(){if(P.cd>0||mode!=='play')return;aimNow();P.cd=st.cd();P.casting=.35;const d=st.dmg();
 if(P.k==='knight'){P.spin=.45;SFX.boom();quake(3);G.foes.forEach(e=>{if(dist(e,P)<52+e.r&&los(P,e))hurt(e,d*2,ang(P,e),190,0,'ember')});smash(P.x,P.y,50);G.shots=G.shots.filter(s=>s.mine||dist(s,P)>52)}
 else if(P.k==='ranger'){SFX.shoot();SFX.swing();for(let i=-4;i<=4;i++)shot(P.x,P.y-1,P.aim+i*.11,250,d*1.1,{mine:true,arrow:1,t:1,pierce:3,el:'storm'})}
 else{SFX.boom();G.zones.push({x:P.x,y:P.y,r:74,t:.35,m:.35,ice:1});G.foes.forEach(e=>{if(dist(e,P)<74+e.r&&los(P,e)){hurt(e,d*1.5,ang(P,e),70,0,'frost');e.frz=e.d.ai==='boss'?.6:2.4}});smash(P.x,P.y,70)}}
// the ultimate: charged by hitting things
function burst(){if(mode!=='play')return;if((P.en||0)<100){SFX.no();return}aimNow();P.en=0;P.ult=1;P.casting=.6;P.iv=Math.max(P.iv,1.3);SFX.level();SFX.boom();quake(6);stop=.12;toast(ULT[P.k]);const d=st.dmg(),el=HEL[P.k],c=EL[el].c,later=(t,f)=>G.later.push({t,f});
 const wave=(r,k,q)=>{G.zones.push({x:P.x,y:P.y,r,t:.4,m:.4,ice:1,c});puff(P.x,P.y,c,30,200);SFX.boom();quake(4);G.foes.forEach(e=>{if(e.hp>0&&dist(e,P)<r+e.r&&los(P,e)){hurt(e,d*k,ang(P,e),150,0,el);if(q)e.frz=e.d.ai==='boss'?.8:q}});smash(P.x,P.y,r)};
 if(P.k==='knight'){P.spin=.45;wave(56,2.4);later(.3,()=>{P.spin=.45;wave(84,2.4)});later(.6,()=>{P.spin=.45;wave(112,2.8)})}
 else if(P.k==='mage'){wave(104,2.2,3);for(let i=1;i<5;i++)later(i*.4,()=>wave(104,1.1))}
 else for(let i=0;i<14;i++)later(i*.09,()=>{const l=G.foes.filter(e=>e.hp>0&&dist(e,P)<180&&los(P,e)),e=l.length&&pick(l),x=e?e.x:P.x+R(-90,90),y=e?e.y:P.y+R(-90,90);G.zones.push({x,y,r:20,t:.3,m:.3,ice:1,c,bolt:1});puff(x,y,c,10,130);if(!(i%2))SFX.boom();quake(2);G.foes.forEach(o=>{if(o.hp>0&&Math.hypot(o.x-x,o.y-y)<20+o.r)hurt(o,d*1.7,0,30,0,el)})})}
const floorY=()=>G.vale?Math.max(LAND.h(P.x/8,P.y/8),SEA):0,above=()=>(P.alt||0)-floorY(),SEA=-1.05;
function jump(){if(mode!=='play')return;if(P.boat){leaveBoat();return}if(P.climb){P.climb=false;P.air=true;P.vy=6;P.hang=.35;const a=P.aim;P.jx=-Math.cos(a)*40;P.jy=-Math.sin(a)*40;return}if(!P.air){if(P.swim)return;P.air=true;P.vy=9.4;SFX.dash()}else if(P.glide)P.glide=false;else if(G.vale&&above()>1.4&&P.sta>4){P.glide=true;P.vy=Math.max(P.vy,-1);SFX.dash()}}
function dash(){if(P.dcd>0||mode!=='play'||P.climb||P.glide)return;const v=input();P.da=v.x||v.y?Math.atan2(v.y,v.x):P.aim;P.dash=.17;P.dcd=1.1;SFX.dash();puff(P.x,P.y+4,'#d0adb2',8)}
function drink(){if(mode!=='play')return;if(!P.pots||P.hp>=st.hp()){SFX.no();toast(P.pots?'Already at full health':'No potions left');return}P.pots--;heal(st.hp()*(.4+.15*perk('brew')))}
function input(){let x=joy.x,y=joy.y;if(keys.a)x--;if(keys.d)x++;if(keys.w||keys.arrowup)y--;if(keys.s||keys.arrowdown)y++;const l=Math.max(1,Math.hypot(x,y)),c=Math.cos(V.yaw),s=Math.sin(V.yaw);x/=l;y/=l;return{x:c*x+s*y,y:c*y-s*x}}

/* ---------- things you can use ---------- */
const VLABEL={way:p=>p.on?'Rest and travel':'Touch the waystone',npc:p=>'Talk to '+p.n,burl:()=>'Trade with Burl',boat:()=>'Sail the boat',bell:()=>G.trial?'The bell is still ringing':'Ring the iron bell',
 lamp:p=>p.lit?'The lantern is burning':!ADV.met?'A cold stone lantern':p.next?(G.trial?'Defend the lantern':'Wake the '+LAND.LAMPS[p.i].n):'It will not wake yet',
 gate:()=>G.gate?(ADV.stage>2?'Go below, floor 10 and on':`Go down, floors ${ADV.stage*3+1} to ${ADV.stage*3+3}`):'The Stair is shut. Light the next lantern'};
const label={...VLABEL,stairs:()=>P.adv&&G.exit?'Return to the Vale':G.f===9&&!P.endless?'Climb into the last dark':'Go down to floor '+(G.f+1),chest:()=>'Open the chest',vault:()=>P.keys?'Unlock the golden chest':'Golden chest. An elite foe carries the key',
 cage:p=>'Free '+FRIENDS[p.f].n+', the '+FRIENDS[p.f].role.toLowerCase(),
 fountain:()=>'Drink from the fountain',altar:()=>'Give a third of your health for a boon'};
function use(){const p=near;if(!p||mode!=='play')return;const gone=()=>{G.props.splice(G.props.indexOf(p),1);near=null};if(G.vale&&valeUse(p))return;
 if(p.k==='stairs'){if(G.boss&&!G.done)return;if(P.adv&&G.exit)leaveStair();else descend(G.f+1)}
 else if(p.k==='chest'||p.k==='vault'){if(p.k==='vault'){if(!P.keys){SFX.no();return}P.keys--}p.gold=p.k==='vault';p.k='open';SFX.chest();puff(p.x,p.y,'#ffd05e',16,90);drop('coin',p.x,p.y,p.gold?12:RI(4,8));dropItem(p.x,p.y+10,mkItem(G.f,p.gold?.6:.12));if(R()<.4)drop('potion',p.x,p.y)}
 else if(p.k==='cage'){const k=p.f,full=P.team.length>1;gone();free1(k);toast(full?FRIENDS[k].n+' is free. Swap friends from the pause menu':FRIENDS[k].n+' joins you')}
 else if(p.k==='fountain'){heal(st.hp());p.k='dry'}
 else if(p.k==='altar'){P.hp=Math.max(1,P.hp-st.hp()/3);SFX.hurt();p.k='spent';P.ink++}
 else if(p.k==='item'){const o=P.gear[p.item.slot];equip(p.item);if(o)p.item=o;else gone()}
 else if(p.k==='ware'){const c=p.cost||p.item.cost;if(P.gold<c){SFX.no();toast('Not enough gold');return}P.gold-=c;SFX.coin();if(p.pot){P.pots++;p.cost=Math.round(p.cost*1.35)}else{const o=P.gear[p.item.slot];equip(p.item);gone();if(o)dropItem(p.x,p.y+12,o)}}
 tipFor=undefined}
function equip(i){P.gear[i.slot]=i;P.hp=Math.min(P.hp,st.hp());SFX.chest();toast(i.n)}
function descend(f){SFX.dash();build(f);save();toast(f%3===0?'Floor '+f+'. Something large is breathing':'Floor '+f+', '+BIOMES[G.b].n)}
function save(){if(P.adv)return saveVale();saved=JSON.parse(JSON.stringify(P));store.set('run',saved)}

/* ---------- update ---------- */
function step(dt){time+=dt;P.t+=dt;if(keys.arrowleft||keys.z)V.yaw+=2.2*dt;if(keys.arrowright||keys.x)V.yaw-=2.2*dt;if(G.later.length){const l=G.later.filter(o=>(o.t-=dt)<=0);G.later=G.later.filter(o=>o.t>0);l.forEach(o=>o.f())}
 if(win>0&&(win-=dt)<=0){win=0;victory();return}
 if(P.ink>0&&!win){levelUp();return}
 for(const k of['atk','cd','dcd','iv','swing','spin','casting','tcd','vac','ult'])P[k]=Math.max(0,(P[k]||0)-dt);
 const v=input();let sp=st.spd(),tile=at(P.x/T|0,P.y/T|0);if(tile===2&&G.b===1&&P.dash<=0)sp*=.6;
 if(G.vale)roam(v,sp,dt);else if(P.air){P.vy-=24*dt;P.alt+=P.vy*dt;move(P,v.x*sp*dt,v.y*sp*dt);if(P.alt<=0){P.alt=0;P.air=false}}
 else if(P.dash>0){P.dash-=dt;move(P,Math.cos(P.da)*270*dt,Math.sin(P.da)*270*dt);if(!calm)G.fx.push({x:P.x,y:P.y,vx:0,vy:0,t:.25,c:'#8ff5d2',s:3,h:R(.4,1.6),vh:0})}
 else move(P,v.x*sp*dt,v.y*sp*dt);
 P.mv=v.x||v.y?P.mv+dt*10:0;if(coarse&&(v.x||v.y)&&time-look.t>1.4){const d=Math.atan2(-v.x,-v.y)-V.yaw,k=Math.sin(d);if(Math.cos(d)>-.7)V.yaw+=k*dt*.7}if((v.x||v.y)&&P.swing<=0&&P.atk<=0&&(G.vale||!(mouse.on&&!coarse)))P.aim=Math.atan2(v.y,v.x);if(mouse.on&&!coarse&&!G.vale)aimNow();P.face=Math.cos(P.aim)<-.05?-1:Math.cos(P.aim)>.05?1:P.face;
 if(G.vale){if(mode!=='play')return;valeStep(dt);if(mode!=='play')return}if(tile===2&&G.b===2)bite(9+G.f);if(tile===3&&time%2.4<.7)bite(8+G.f*1.5);
 if((mouse.l||keys.j||tb.atk)&&!P.climb&&!P.glide&&!P.swim&&!P.boat)attack();
 if(!G.vale&&(G.ft-=dt)<0){G.ft=.25;G.flow=field(P.x/T|0,P.y/T|0,G.flow);sight()}
 for(const a of G.allies)aid(a,dt);for(const e of G.foes)if(e.hp>0&&(!G.vale||dist(e,P)<420))think(e,dt);G.foes=G.foes.filter(e=>e.hp>0);if(mode!=='play')return;
 // shots
 for(const s of G.shots){s.t-=dt;if(s.seek){const e=target(90);if(e){const a=ang(s,e),c=Math.atan2(s.vy,s.vx),d=Math.atan2(Math.sin(a-c),Math.cos(a-c)),n=c+clamp(d,-3*dt,3*dt),q=Math.hypot(s.vx,s.vy);s.vx=Math.cos(n)*q;s.vy=Math.sin(n)*q}}
  s.x+=s.vx*dt;s.y+=s.vy*dt;let end=(G.vale?LAND.h(s.x/8,s.y/8)>(s.al??=LAND.h(s.x/8,s.y/8))+2.2:solid(s.x,s.y))||s.t<=0;if(G.vale&&!end)s.al=Math.max(s.al-dt*6,LAND.h(s.x/8,s.y/8));
  if(s.mine){for(const e of G.foes)if(e.hp>0&&!s.hit.includes(e)&&dist(e,s)<e.r+s.r+1){s.hit.push(e);if(!s.splash){hurt(e,s.dmg,Math.atan2(s.vy,s.vx),s.pal?30:50,s.pal,s.el);if(s.cold)e.slow=1.6}if(!(s.pierce-->0)){end=true;break}}
   if(G.props.some(p=>p.k==='urn'&&dist(p,s)<8)){smash(s.x,s.y,4);end=true}
   if(end&&s.splash){puff(s.x,s.y,s.c,12,110);G.foes.forEach(e=>{if(dist(e,s)<s.splash+e.r){hurt(e,s.dmg,ang(s,e),s.pal?25:50,s.pal,s.el);if(s.burn)e.burn=2}})}}
  else if(dist(s,P)<P.r+s.r-1&&P.dash<=0){bite(s.dmg);end=true}
  else{const a=G.allies.find(a=>!a.down&&dist(s,a)<a.r+s.r-1);if(a){harm(a,s.dmg);end=true}}
  if(end){s.t=0;puff(s.x,s.y,s.c,3,40)}}
 G.shots=G.shots.filter(s=>s.t>0);
 for(const z of G.zones){z.t-=dt;if(z.t<=0&&!z.ice){puff(z.x,z.y,'#f08a34',22,130);SFX.boom();quake(3);if(dist(z,P)<z.r+2)bite(z.dmg);G.allies.forEach(a=>{if(dist(z,a)<z.r)harm(a,z.dmg*.6)})}}G.zones=G.zones.filter(z=>z.t>0);
 // loot
 for(const l of G.loot){l.t+=dt;const d=dist(l,P);if(l.t>.4&&d<(P.vac>0?999:perk('magpie')||G.done?160:42)){const a=ang(l,P);l.x+=Math.cos(a)*190*dt;l.y+=Math.sin(a)*190*dt}else{move({...l,r:3,set x(v){l.x=v},get x(){return l.x},set y(v){l.y=v},get y(){return l.y}},l.vx*dt,l.vy*dt);l.vx*=1-5*dt;l.vy*=1-5*dt}
  if(d<9&&l.t>.3){l.got=1;if(l.k==='coin'){P.gold+=Math.max(1,Math.round((1+G.f*.35)*st.gold()*R(.8,1.4)));SFX.coin()}else if(l.k==='heart')heal(st.hp()*.14);else if(l.k==='potion'){P.pots++;SFX.chest();toast('Potion')}else{P.keys++;SFX.chest();toast('Golden key')}}}
 G.loot=G.loot.filter(l=>!l.got);
 for(const f of G.fx){f.t-=dt;f.h+=f.vh*dt;f.vh-=14*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=1-3*dt;f.vy*=1-3*dt}G.fx=G.fx.filter(f=>f.t>0);
 for(const f of G.txt){f.t-=dt;f.y-=22*dt}G.txt=G.txt.filter(f=>f.t>0);
 near=G.props.filter(p=>(label[p.k]||p.k==='item'||p.k==='ware')&&dist(p,P)<(p.reach||21)&&above()<2.5&&!p.off&&!P.boat&&!(G.trial&&(p.k==='lamp'||p.k==='bell'))).sort((a,b)=>rank(a)-rank(b))[0]||null;
 cam.x+=(P.x-cam.x)*Math.min(1,dt*9);cam.y+=(P.y-cam.y)*Math.min(1,dt*9);shake=Math.max(0,shake-dt*22);music(dt)}
function sight(){const X=P.x/T|0,Y=P.y/T|0;for(let y=Y-7;y<=Y+7;y++)for(let x=X-8;x<=X+8;x++)if(x>=0&&y>=0&&x<W&&y<H&&!G.seen[y*W+x]&&at(x,y)&&los(P,{x:x*T+8,y:y*T+8}))G.seen[y*W+x]=1}
/* ---------- friends ---------- */
function join(k){const d=FRIENDS[k],i=G.allies.length,a={k,d,ally:1,x:P.x,y:P.y,r:5,hp:0,max:st.hp()*d.hp,t:R(.3,1),at:0,iv:.6,down:0,heal:4,aim:P.aim,mv:0,ph:i*2,hop:0,big:0,say:'',st:0,side:i%2?1:-1};move(a,a.side*14,8);const h=P.fhp[k];a.hp=a.max*(h??1);if(a.hp<=0)a.down=8;G.allies.push(a);return a}
const chat=(a,s)=>{a.say=s;a.st=2.6};
// the nearest one in sight, with squires counting as closer than they are
function prey(e,dt){if(!e.awake)return P;if(e.tgt&&(e.tgt.down>0||(e.tgt!==P&&!G.allies.includes(e.tgt))))e.tgt=null;e.rt=(e.rt||0)-dt;if(!e.tgt||e.rt<=0){e.rt=R(.7,1.2);let b=P,m=dist(e,P);for(const a of G.allies)if(!a.down){const q=dist(e,a)-(a.d.pull||0)+12;if(q<m&&los(e,a)){m=q;b=a}}e.tgt=b}return e.tgt}
function harm(a,d){if(a.iv>0||a.down>0||G.done||mode!=='play')return;d=Math.max(1,Math.round(d*1.35*22/(22+st.def())));a.hp-=d;a.iv=.8;say(a.x,a.y,'-'+d,'#ffb0a0',8);puff(a.x,a.y,'#8ff5d2',5,70);if(a.hp<=0){a.hp=0;a.down=14;SFX.hurt();toast(a.d.n+' is down. Stand close to help them up')}}
function mend(a,n){if(a.down>0)return;a.hp=Math.min(a.max,a.hp+n)}
function wake2(a,k){a.down=0;a.hp=a.max*k;a.iv=1.5;SFX.heal();puff(a.x,a.y,'#8ff5d2',14,90);chat(a,a.d.up)}
function strike(a,e,k=1){const d=a.d,dm=st.dmg()*d.dmg*k,g=ang(a,e);a.aim=g;a.at=.3;if(d.melee){hurt(e,dm,g,90,'pal',d.el);SFX.swing()}else{SFX.shoot();shot(a.x,a.y,g,d.arrow?220:150,dm,{mine:true,pal:'pal',arrow:d.arrow,c:d.col||'#fff1df',r:3,t:1.2,splash:d.splash,burn:d.burn,cold:d.cold,el:d.el})}}
function go(a,g,v,dt){a.mv+=dt*10;a.moved=true;return move(a,Math.cos(g)*v*dt,Math.sin(g)*v*dt)}
function toHero(a){if(G.vale||(dist(a,P)<90&&los(a,P)))return ang(a,P);const X=a.x/T|0,Y=a.y/T|0;let best=G.flow[Y*W+X],bx=0,by=0;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const q=G.flow[(Y+j)*W+X+i];if(q>=0&&(best<0||q<best)){best=q;bx=i;by=j}}return bx||by?Math.atan2((Y+by)*T+8-a.y,(X+bx)*T+8-a.x):ang(a,P)}
function aid(a,dt){const d=a.d,D=dist(a,P),was=a.moved;a.moved=false;a.max=st.hp()*d.hp;for(const k of['iv','at','st','t','big','heal'])a[k]=Math.max(0,a[k]-dt);P.fhp[a.k]=a.hp/a.max;
 if(a.down>0){a.down-=dt*(D<26?5:1);if(a.down<=0)wake2(a,.5);return}
 if(D>230){a.x=P.x;a.y=P.y;puff(a.x,a.y,'#8ff5d2',10);return}
 const near=G.foes.filter(e=>e.hp>0&&e.awake&&dist(e,P)<150&&los(a,e)).sort((x,y)=>dist(x,a)-dist(y,a)),e=near[0],v=st.spd()*(D>70?1.35:1);
 if(!G.foes.some(e=>e.awake&&dist(e,P)<200))mend(a,a.max*.04*dt);
 if(a.k==='bramble'&&a.heal<=0&&P.hp<st.hp()*.8){a.heal=7;a.at=.4;heal(st.hp()*.08);chat(a,'There, there.')}
 if(e&&D<130){const q=dist(a,e),g=ang(a,e),reach=d.melee?d.rng+e.r-5:d.rng;a.aim=g;if(q>reach)go(a,g,v,dt);else if(!d.melee&&q<48)go(a,g+Math.PI+a.side*.6,v*.8,dt);else if(!d.melee)go(a,g+a.side*1.57,v*.25,dt);if(q<=reach+3&&a.t<=0){a.t=d.rate*R(.9,1.15);strike(a,e)}}
 else if(D>(was?20:30)){const g=toHero(a);a.aim=g;go(a,g,v,dt)}
 for(const o of[P,...G.allies])if(o!==a){const q=dist(o,a);if(q<11){const g=q>.1?ang(o,a):a.side;move(a,Math.cos(g)*30*dt,Math.sin(g)*30*dt)}}
 a.ph+=dt;a.hop=d.hop&&a.moved?Math.abs(Math.sin(a.ph*7))*6:0;if(a.big>0)a.hop=Math.sin(a.big/.45*Math.PI)*22}
function teamMove(){if(mode!=='play')return;const up=G.allies.filter(a=>!a.down||a.k==='bramble');if(!P.team.length||!up.length){SFX.no();toast(P.team.length?'Your friends are down':'No friends with you');return}if(P.tcd>0){SFX.no();return}
 P.tcd=16;SFX.level();quake(4);const seen=G.foes.filter(e=>e.hp>0&&dist(e,P)<150&&los(P,e)),dm=st.dmg();
 for(const a of up){a.at=.4;const ring=(r,o)=>G.zones.push({x:a.x,y:a.y,r,t:.4,m:.4,ice:1,...o}),by=(r,f)=>G.foes.forEach(e=>{if(e.hp>0&&dist(e,a)<r+e.r&&los(a,e))f(e)}),hold=(e,t)=>e.frz=Math.max(e.frz,e.d.ai==='boss'?t*.25:t);
  if(a.k==='pip'){SFX.boom();ring(58);by(58,e=>{hurt(e,dm*.9,ang(a,e),150,'pal','storm');hold(e,1.4);e.tgt=a;e.rt=4})}
  if(a.k==='bramble'){G.allies.forEach(o=>{if(o.down>0)wake2(o,.6);else mend(o,o.max*.5)});heal(st.hp()*.25)}
  if(a.k==='fenn')seen.slice(0,8).forEach(e=>{strike(a,e,1.8);strike(a,e,1.2)});
  if(a.k==='gloop'){a.big=.45;P.vac=1.6;SFX.boom();ring(48);by(48,e=>hurt(e,dm*1.2,ang(a,e),130,'pal','tide'))}
  if(a.k==='cinder')for(let i=0;i<3;i++){const g=(seen[0]?ang(a,seen[i%seen.length]):P.aim)+(i-1)*.22;shot(a.x,a.y,g,170,dm*1.1,{mine:true,pal:'pal',c:'#ff8a3d',r:7,t:1.3,splash:34,burn:1,el:'ember'})}
  if(a.k==='wisp'){ring(86);by(86,e=>{hurt(e,dm*.4,ang(a,e),20,'pal','frost');hold(e,2.6)})}}}
function free1(k){have.push(k);if(P.team.length<2){P.team.push(k);const a=join(k);a.x=P.x;a.y=P.y;chat(a,a.d.hi)}team=[...P.team];saveFriends();SFX.level();puff(P.x,P.y,'#ffd05e',30,130)}
function setTeam(l){if(G){P.team=l;G.allies.forEach(a=>P.fhp[a.k]=a.hp/a.max);G.allies=G.allies.filter(a=>l.includes(a.k));l.forEach(k=>{if(!G.allies.some(a=>a.k===k)){const a=join(k);if(!a.down)chat(a,a.d.hi)}});saved&&!P.adv&&(saved.team=[...l],store.set('run',saved))}team=[...l];saveFriends()}
function chase(e,dt,v){const Q=e.tgt||P;let a=ang(e,Q);if(!G.vale&&!e.d.fly&&!(dist(e,Q)<90&&los(e,Q))){const X=e.x/T|0,Y=e.y/T|0;let best=G.flow[Y*W+X],bx=0,by=0;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const q=G.flow[(Y+j)*W+X+i];if(q>=0&&(best<0||q<best)){best=q;bx=i;by=j}}if(bx||by)a=Math.atan2((Y+by)*T+8-e.y,(X+bx)*T+8-e.x)}
 e.face=Math.cos(a)<0?-1:1;return move(e,Math.cos(a)*v*dt,Math.sin(a)*v*dt,e.k==='ghost')}
function think(e,dt){if(e.d.el&&!e.el){e.rt2=(e.rt2??6)-dt;if(e.rt2<=0){e.el=e.d.el;e.elT=1e9;e.rt2=6}}else if(e.elT<1e8&&(e.elT-=dt)<=0)e.el=null;const Q=e.d.ai==='boss'?P:prey(e,dt);const D=dist(e,Q);e.fl=Math.max(0,e.fl-dt);
 if(e.burn>0){e.burn-=dt;e.bt=(e.bt||0)-dt;if(e.bt<=0){e.bt=.5;hurt(e,3+st.dmg()*.12,0,0,true);puff(e.x,e.y,'#f08a34',2,30);if(e.hp<=0)return}}
 move(e,e.kx*dt*3,e.ky*dt*3,e.k==='ghost');e.kx*=Math.max(0,1-8*dt);e.ky*=Math.max(0,1-8*dt);
 if(e.frz>0){e.frz-=dt;return}if(e.slow>0){e.slow-=dt;dt*=.55}
 if(!e.awake){if(D<(e.d.ai==='boss'?125:115)&&los(e,Q)){wakeFoe(e);if(e.d.ai==='boss'){toast(e.d.n);SFX.boom();quake(6)}}return}
 if(G.vale&&e.d.ai!=='boss'&&!e.trial&&Math.hypot(e.x-e.hx,e.y-e.hy)>230&&D>80){e.awake=false;e.x=e.hx;e.y=e.hy;e.hp=e.max;return}e.t-=dt;e.ph+=dt;const s=e.spd,ai=e.d.ai;
 for(const o of G.foes)if(o!==e&&o.hp>0){const q=dist(o,e);if(q<e.r+o.r&&q>.1)move(e,(e.x-o.x)/q*20*dt,(e.y-o.y)/q*20*dt)}
 if(ai==='chase')chase(e,dt,s);
 else if(ai==='hop'){if(e.t<=0)e.t=1;if(e.t<.5)chase(e,dt,s*2.3);e.hop=e.t<.5?Math.sin(e.t/.5*Math.PI)*7:0}
 else if(ai==='bat'){const a=ang(e,Q)+Math.sin(e.ph*4)*1.1;e.face=Math.cos(a)<0?-1:1;if(!los(e,Q))chase(e,dt,s);else move(e,Math.cos(a)*s*dt,Math.sin(a)*s*dt)}
 else if(ai==='ghost'){chase(e,dt,s)}
 else if(ai==='leap'){if(e.s>0){e.s-=dt;move(e,e.vx*dt,e.vy*dt);e.hop=Math.sin(e.s/.35*Math.PI)*8}else if(e.t<=0&&D<75&&los(e,Q)){const a=ang(e,Q);e.s=.35;e.t=R(1.4,2.2);e.vx=Math.cos(a)*190;e.vy=Math.sin(a)*190}else{e.hop=0;if(e.t>.35||D>75)chase(e,dt,s)}}
 else if(ai==='charge'){if(e.s===2){if(move(e,e.vx*dt,e.vy*dt)||e.t<=0){e.s=0;e.t=R(1.6,2.4);quake(2)}}else if(e.s===1){if(e.t<=0){e.s=2;e.t=.6;e.vx=Math.cos(e.a)*200;e.vy=Math.sin(e.a)*200}}else if(e.t<=0&&D<110&&los(e,Q)){e.s=1;e.t=.6;e.a=ang(e,Q)}else chase(e,dt,s)}
 else if(ai==='shoot'){const l=los(e,Q);if(e.s>0){e.s-=dt;if(e.s<=0){const a=ang(e,Q);for(const o of e.d.n3&&G.f>6?[-.25,0,.25]:[0])shot(e.x,e.y,a+o,e.d.ps,e.dmg,{c:e.d.col,arrow:e.k==='archer'});SFX.shoot()}}else if(l&&D<150&&e.t<=0){e.s=.4;e.t=e.d.cd*R(.9,1.4);e.face=Q.x<e.x?-1:1}else if(!l||D>110)chase(e,dt,s);else if(D<60)chase(e,dt,-s*.8)}
 else boss(e,dt,D);
 if(ai==='leap'&&e.hop>6)return;if(dist(e,P)<e.r+P.r-1)bite(e.dmg,e);for(const a of G.allies)if(!a.down&&dist(e,a)<e.r+a.r-1)harm(a,e.dmg)}
function boss(e,dt,D){const rage=e.hp<e.max*.45,A=ang(e,P),dm=e.dmg*.8;
 const ring=(n,o=0,v=80)=>{for(let i=0;i<n;i++)shot(e.x,e.y,o+i/n*TAU,v,dm,{c:e.d.c?e.d.c:e.k==='eye'?'#5fd0c5':e.k==='king'?'#fff1df':'#f08a34',r:4,t:4})};
 if(e.s===0){chase(e,dt,e.spd*(rage?1.35:1));if(e.t<=0){e.n++;const m=e.d.mv||(e.k==='king'?['ring','rush','call']:e.k==='eye'?['spiral','fan','blink','call']:['rain','rush','spiral','fan','call']);e.s=m[(e.n-1)%m.length];e.q=0;e.t=.55;e.a=A}return}
 if(e.s==='ring'){if(e.t<=0){ring(rage?18:14,e.q*.2);SFX.shoot();e.q++;e.t=.5;if(e.q>(rage?3:2))idle()}}
 else if(e.s==='rush'){if(!e.q){e.a=e.t>.2?A:e.a;if(e.t<=0){e.q=1;e.t=.75;SFX.dash()}}else if(move(e,Math.cos(e.a)*215*dt,Math.sin(e.a)*215*dt)||e.t<=0){quake(4);if(rage)ring(10);idle()}else if(e.k==='tyrant'&&R()<dt*9)G.zones.push({x:e.x,y:e.y,r:15,t:.8,m:.8,dmg:dm})}
 else if(e.s==='call'){if(e.t<=0){const n=G.foes.filter(o=>o.awake).length;for(let i=0;i<(rage?3:2)&&n+i<8;i++){const a=R(TAU);const x=e.x+Math.cos(a)*34,y=e.y+Math.sin(a)*34;if(!solid(x,y)){const o=foe(e.d.add,x,y);o.awake=true;o.trial=e.trial;puff(x,y,'#9355b8',14)}}SFX.boom();idle()}}
 else if(e.s==='spiral'){if(e.t<=0){e.q++;for(let i=0;i<(rage?4:3);i++)shot(e.x,e.y,e.q*.23+i*TAU/(rage?4:3),82,dm,{c:e.d.c?e.d.c:e.k==='eye'?'#5fd0c5':'#f08a34',r:4,t:4});e.t=.1;if(e.q>26)idle()}}
 else if(e.s==='fan'){if(e.t<=0){for(let i=-2;i<=2;i++)shot(e.x,e.y,A+i*.2,130,dm,{c:e.d.c?e.d.c:e.k==='eye'?'#5fd0c5':'#f08a34',r:4});SFX.shoot();e.q++;e.t=.45;if(e.q>(rage?4:2))idle()}}
 else if(e.s==='blink'){if(e.t<=0){puff(e.x,e.y,'#35a79c',30,140);const r=G.rooms[1];for(let i=0;i<30;i++){const x=(r.x+R(3,r.w-3))*T,y=(r.y+R(3,r.h-3))*T;if(Math.hypot(x-P.x,y-P.y)>75){e.x=x;e.y=y;break}}puff(e.x,e.y,'#35a79c',30,140);ring(rage?16:10);SFX.dash();idle()}}
 else if(e.s==='rain'){if(e.t<=0){e.q++;G.zones.push({x:P.x+R(-14,14),y:P.y+R(-14,14),r:20,t:.9,m:.9,dmg:dm*1.2});G.zones.push({x:P.x+R(-85,85),y:P.y+R(-65,65),r:20,t:.9,m:.9,dmg:dm*1.2});e.t=.28;if(e.q>(rage?11:7))idle()}}
 function idle(){e.s=0;e.t=rage?.9:1.5}}

/* ---------- drawing: the world is in view.js, labels go on a flat canvas over it ---------- */
let d2=1;
function size(){d2=Math.min(2,devicePixelRatio||1);ov.width=innerWidth*d2;ov.height=innerHeight*d2;V.size(innerWidth,innerHeight)}
addEventListener('resize',size);
function draw(dt){V.frame({ADV,team,maker:!!draft,P,G,W,H,time,shake,cam,hero},dt);cx.setTransform(d2,0,0,d2,0,0);cx.clearRect(0,0,innerWidth,innerHeight);if(!G)return;
 const pill=(x,y,w,h,c)=>{cx.fillStyle=c;cx.beginPath();cx.roundRect(x,y,w,h,h/2);cx.fill()};
 for(const e of G.foes)if(e.d.ai!=='boss'&&dist(e,P)<230&&(e.hp<e.max||e.elite)){const p=V.project(e.x,e.y,V.height(e)+.35);if(!p.ok)continue;pill(p.x-24,p.y-5,48,10,'#1c2740');pill(p.x-22,p.y-3,Math.max(6,44*Math.max(0,e.hp/e.max)),6,e.elite?'#ffd05e':'#f4633a');
  if(e.elite){cx.strokeStyle='#1c2740';for(const[w,c]of[[7,'#1c2740'],[3,'#ffd05e']]){cx.lineWidth=w;cx.strokeStyle=c;cx.beginPath();cx.arc(p.x-7,p.y-17,5,0,TAU);cx.moveTo(p.x-2,p.y-17);cx.lineTo(p.x+12,p.y-17);cx.lineTo(p.x+12,p.y-12);cx.stroke()}}}
 cx.textAlign='center';cx.lineJoin='round';for(const e of G.foes)if(e.el&&e.awake&&dist(e,P)<230){const p=V.project(e.x,e.y,V.height(e)+.95);if(!p.ok)continue;cx.fillStyle='#1c2740c0';cx.beginPath();cx.arc(p.x,p.y,9,0,TAU);cx.fill();cx.fillStyle=EL[e.el].c;cx.beginPath();cx.arc(p.x,p.y,6,0,TAU);cx.fill()}if(G.vale)valeDraw(cx);
 for(const a of G.allies){const p=V.project(a.x,a.y,(a.down?1:V.height(a)+.35)+a.hop/8);if(!p.ok)continue;if(a.down||a.hp<a.max*.98){pill(p.x-22,p.y-5,44,9,'#1c2740');pill(p.x-20,p.y-3,Math.max(5,40*(a.down>0?1-a.down/14:a.hp/a.max)),5,a.down>0?'#ffd05e':'#a8e86c')}
  if(a.st>0){cx.font='800 15px "M PLUS Rounded 1c",sans-serif';const w=cx.measureText(a.say).width+22;cx.fillStyle='#fff1df';cx.beginPath();cx.roundRect(p.x-w/2,p.y-42,w,28,12);cx.fill();cx.fillStyle='#1c2740';cx.fillText(a.say,p.x,p.y-23)}}for(const f of G.txt){const p=V.project(f.x,f.y0,2.1+(.8-f.t)*1.6);if(!p.ok)continue;cx.font=`800 ${f.z*2.1}px "M PLUS Rounded 1c",sans-serif`;cx.globalAlpha=Math.min(1,f.t*3);cx.lineWidth=4;cx.strokeStyle='#1c2740c0';cx.strokeText(f.s,p.x,p.y);cx.fillStyle=f.c;cx.fillText(f.s,p.x,p.y)}cx.globalAlpha=1}

/* ---------- interface ---------- */
let tipFor,ht=0;
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!==undefined)e.textContent=s;return e};
const ICON={coin:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ffc94a"/><circle cx="12" cy="12" r="5" fill="#fff1b8"/></svg>',potion:'<svg viewBox="0 0 24 24"><path d="M9 3h6v5a7 7 0 1 1-6 0z" fill="#ff5a5a"/><path d="M8 2h8v4H8z" fill="#fff1df"/><circle cx="9.500" cy="14" r="1.800" fill="#ffc0b8"/></svg>',key:'<svg viewBox="0 0 24 24"><path d="M10 12h11v5M17 12v4" fill="none" stroke="#ffd05e" stroke-width="3"/><circle cx="7" cy="12" r="4" fill="none" stroke="#ffd05e" stroke-width="3"/></svg>'};
const bag=[['coin','gold'],['potion','pots'],['key','keys']].map(([k,f])=>{const s=el('span'),t=el('b');s.innerHTML=ICON[k];s.append(t);s.title={gold:'Gold',pots:'Potions',keys:'Keys'}[f];$('bag').append(s);return[t,f]});
const pics={},pic=k=>{const o=pics[k]||(pics[k]=V.portrait(k)),c=document.createElement('canvas');c.width=o.width;c.height=o.height;c.getContext('2d').drawImage(o,0,0);return c};
let tkey='';function teamHud(){const k=G.allies.map(a=>a.k).join();if(k!==tkey){tkey=k;$('team').replaceChildren(...G.allies.map(a=>{const d=el('div'),b=el('b');d.title=a.d.n;d.append(pic(a.k),b);b.append(el('i'));return d}))}
 G.allies.forEach((a,i)=>{const d=$('team').children[i];d.className=a.down>0?'down':'';d.querySelector('i').style.transform=`scaleX(${clamp(a.down>0?1-a.down/14:a.hp/a.max,0,1)})`})}
function friends(back){const g=el('div','pals'),draw=()=>{const on=G?P.team:team;g.replaceChildren(...Object.entries(FRIENDS).map(([k,d])=>{const ok=have.includes(k),b=btn('',()=>{const l=on.includes(k)?on.filter(x=>x!==k):[...on,k].slice(-2);setTeam(l);draw();g.children[Object.keys(FRIENDS).indexOf(k)].focus()});b.setAttribute('aria-pressed',on.includes(k));b.disabled=!ok;const t=el('span');t.append(el('b','',ok?d.n+', '+d.role.toLowerCase():'Someone held below'),el('small','',ok?d.about:'Find and free them, from floor 2 down'));if(ok)t.append(el('small','mv',d.move));b.append(ok?pic(k):el('em','','?'),t);return b}))};draw();
 panel('Friends',el('p','','Choose up to two to fight beside you. Foes are a little tougher for each friend you bring.'),g,row(btn('Done',back,'main')))}
function hud(dt){if((ht-=dt)>0)return;ht=.08;const m=st.hp();$('hpI').style.transform=`scaleX(${clamp(P.hp/m,0,1)})`;$('hpT').textContent=Math.ceil(P.hp)+' / '+m;
 $('xpI').style.transform=`scaleX(${clamp(P.xp/need(),0,1)})`;$('lv').textContent=P.lvl;bag.forEach(([t,f])=>t.textContent=P[f]);$('where').textContent=G.vale?LAND.NAMES[G.reg]:'Floor '+G.f+(G.f>9?'':' of 9');questHud();
 const b=G.boss;$('boss').hidden=!(b&&b.awake&&b.hp>0);if(b){$('bossN').textContent=b.d.n;$('bossI').style.transform=`scaleX(${clamp(b.hp/b.max,0,1)})`}
 const cds={skill:P.cd/st.cd(),burst:1-(P.en||0)/100,dash:P.dcd/1.1,pot:P.pots?0:1,team:P.team.length?P.tcd/16:1,jump:0,atk:0};for(const b of document.querySelectorAll('[data-a]')){const k=cds[b.dataset.a]||0;b.style.setProperty('--k',k.toFixed(3));b.classList.toggle('full',b.dataset.a==='burst'&&k<=0)}
 teamHud();
 if(tipFor!==near){tipFor=near;tip()}G.vale?valeMini():minimap()}
function tip(){const t=$('tip'),p=near;t.hidden=!p;if(!p)return;t.replaceChildren();const i=p.item;
 if(i){t.append(el('b','r'+i.rar,i.n+' ('+RAR[i.rar].toLowerCase()+')'),el('span','',itemText(i)));const o=P.gear[i.slot];t.append(el('small','',o?'You have '+o.n+': '+itemText(o):'Your '+i.slot+' slot is empty'))}
 const act=i?(p.k==='ware'?`Buy for ${i.cost} gold`:'Equip'):p.pot?`Buy a potion for ${p.cost} gold`:label[p.k](p);
 const b=el('button','',act+(coarse?'':' (E)'));b.onclick=use;t.append(b)}
function minimap(){const mp=$('map');if(mp.width!==156){mp.width=156;mp.height=132;mp.className=''}const g=mp.getContext('2d');g.clearRect(0,0,156,132);const ox=-3,oy=-3;g.fillStyle='#b8c6e0';for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(G.seen[y*W+x])g.fillRect(x*3+ox,y*3+oy,3,3);
 const dot=(o,c,s=5)=>{g.fillStyle=c;g.fillRect(o.x/T*3+ox-s/2,o.y/T*3+oy-s/2,s,s)};G.props.forEach(p=>{const c={stairs:'#fff1df',merchant:'#ffd05e',chest:'#f08a34',vault:'#f08a34',fountain:'#5fd0c5',altar:'#e8433f',cage:'#ff9fd0'}[p.k];if(c&&G.seen[(p.y/T|0)*W+(p.x/T|0)])dot(p,c)});G.allies.forEach(a=>dot(a,'#2b8f88',5));g.save();g.translate(P.x/T*3+ox,P.y/T*3+oy);g.rotate(P.aim);g.fillStyle='#1c2740';g.beginPath();g.arc(0,0,6,0,TAU);g.fill();g.fillStyle='#8ff5d2';g.beginPath();g.moveTo(6,0);g.lineTo(-4,-4.500);g.lineTo(-4,4.500);g.fill();g.restore()}
function panel(title,...kids){keysOff();unlock();const p=$('panel');p.replaceChildren(el('h2','',title),...kids);$('veil').hidden=false;p.querySelector('button')?.focus({preventScroll:true})}
const close=()=>{$('veil').hidden=true;mode='play';ht=0};
const btn=(s,f,c='')=>{const b=el('button',c,s);b.onclick=f;return b},row=(...b)=>{const r=el('div','row');r.append(...b);return r};
function levelUp(){mode='perk';if(!choices)choices=shuffle(Object.keys(PERKS).filter(k=>!(ONCE.includes(k)&&perk(k)))).slice(0,3);const g=el('div','perks');
 choices.forEach((k,i)=>{const b=btn('',()=>{if(performance.now()-t0<350)return;P.perks[k]=perk(k)+1;if(k==='blood')P.hp=Math.min(st.hp(),P.hp+25);if(k==='brew')P.pots+=2;P.ink--;choices=null;SFX.chest();close()});b.append(el('b','',PERKS[k][0]),el('small','',PERKS[k][1]));if(!coarse)b.append(el('small','','Press '+(i+1)));g.append(b)});
 const t0=performance.now();panel('Choose a boon',g)}
function gearList(){const g=el('div','gear');['weapon','armour','ring'].forEach(s=>{const i=P.gear[s],d=el('div');d.append(el('b','r'+(i?.rar||0),i?i.n:'No '+s),el('br'),el('span','',i?itemText(i):'Find one in a chest or shop'));g.append(d)});return g}
function pause(){if(mode!=='play')return;mode='pause';const s=el('p','',`${Math.round(st.dmg())} damage, ${st.def()} defence, ${Math.round(st.crit()*100)}% critical, ${(1/st.rate()).toFixed(1)} attacks a second`);
 const k=Object.entries(P.perks).map(([k,n])=>PERKS[k][0]+(n>1?' x'+n:'')).join(', '),snd=btn(mute?'Sound is off':'Sound is on',()=>{toggleMute();snd.textContent=mute?'Sound is off':'Sound is on'});
 panel('Paused',s,gearList(),el('p','',k?'Boons: '+k:'No boons yet'),row(btn('Resume',close,'main'),...(G.vale?[btn('Map',()=>{close();openMap()})]:[]),btn('How to play',()=>help(()=>{mode='play';pause()})),btn('Friends',()=>friends(()=>{mode='play';pause()})),snd,gfx(),mblur(),btn('Quit to title',quit)),el('p','',G.vale?'Your story saves by itself.':P.adv?'If you quit here, you go back to the Stair Gate and keep what you carry.':'Quitting keeps your run from the start of this floor.'))}
const GF=['High','Medium','Low'],gfx=()=>{const b=btn('Graphics: '+GF[V.q],()=>{V.quality((V.q+1)%3);store.set('gfx',V.q);b.textContent='Graphics: '+GF[V.q]});return b};
const mblur=()=>{const n=()=>'Motion blur: '+(V.blur?'On':'Off'),b=btn(n(),()=>{V.blur=!V.blur;store.set('blur',V.blur);b.textContent=n()});return b};
function toggleMute(){mute=!mute;store.set('mute',mute)}
function record(w){const b=best();b.floor=Math.max(b.floor,P.floor);b.kills=Math.max(b.kills,P.kills);if(w){b.wins++;if(P.diff===2)b.brutal++}store.set('best',b)}
const sum=()=>el('p','',`${looks[P.k].name?looks[P.k].name+', level':'Level'} ${P.lvl} ${HEROES[P.k].n}, ${P.kills} foes slain, ${P.gold} gold, ${Math.floor(P.t/60)} min ${Math.floor(P.t%60)} s`);
function gameOver(){if(P.adv)return fallen();mode='dead';record();saved=null;store.set('run',null);SFX.boom();const f=G.f;setTimeout(()=>{if(mode==='dead')panel('The stair is fed',el('p','',nameOf(P.k)+' fell on floor '+f+'.'),sum(),gearList(),row(btn('Try again',()=>begin(P.k),'main'),btn('Quit to title',quit)))},900)}
function victory(){mode='won';record(true);P.endless=1;SFX.level();panel('The stair goes quiet',el('p','','The Ember Tyrant is dead and the way up is open.'),sum(),row(btn('Keep going down',close,'main'),btn('Leave as a legend',()=>{saved=null;store.set('run',null);quit()})))}
function quit(){if(P.adv&&G)saveVale();unlock();mode='title';G=null;$('talk').hidden=true;$('veil').hidden=true;$('hud').hidden=$('touch').hidden=true;$('title').hidden=false;menu()}
function enter(){keysOff();win=0;choices=null;near=null;tipFor=undefined;tkey='-';$('title').hidden=true;$('veil').hidden=true;$('hud').hidden=false;$('touch').hidden=false;document.body.classList.toggle('coarse',coarse);
 document.querySelectorAll('[data-a=burst],[data-a=skill]').forEach(b=>b.style.setProperty('--c',EL[HEL[P.k]].c));document.querySelectorAll('[data-a]').forEach(b=>b.title=({skill:HEROES[P.k].skill,burst:ULT[P.k],dash:'Dash',pot:'Potion',team:'Team move',jump:'Jump',atk:'Attack'})[b.dataset.a]);document.body.classList.toggle('vale',!!G.vale);mode='play';ht=0}
function begin(k){V.yaw=0;V.pit=.3;P=newHero(k);V.weapon=HEROES[k].wpn;descend(1);enter();store.set('hero',k)}
function resume(s){V.weapon=HEROES[s.k].wpn;P={...newHero(s.k),...s};P.team=realFriends(P.team,have).slice(0,2);build(P.floor);enter();toast('Floor '+P.floor)}
function help(back){const d=el('dl');(coarse?[['Move','Drag on the left half. Push all the way to sprint in the Vale'],['Look around','Drag on the right half'],['Attack','Hold the big button. It aims at the nearest foe'],['Jump, glide','Tap Jump, then tap it again in the air'],['Climb','Walk into a cliff'],['Sail','Board a boat by a quay, steer as you walk, and jump to get off'],['Skill, Burst, Team','Burst fills as you hit things. Team sets off your friends\' moves'],['Use, talk, buy','Tap the box that appears']]:
 [['Move','WASD'],['Look around','Move the mouse in the Vale after clicking it, or arrow keys, or drag with the right button'],['Attack','Left mouse button or J'],['Jump, glide','Space, then Space again in the air'],['Climb','Walk into a cliff'],['Sail','Board a boat by a quay, steer as you walk, and jump to get off'],['Dash, sprint','Shift, and keep holding to sprint in the Vale'],['Skill, Burst','Q or K, and C or V once it is full'],['Team move, potion','R, F'],['Use, talk, buy','E or Enter'],['Map, pause, sound','M, Esc or P, N']]).forEach(([a,b])=>d.append(el('dt','',a),el('dd','',b)));
 const e=el('p','rx');e.append('Elements react when two different ones meet: ');Object.entries(RX).forEach(([k,[n]],i)=>{const[a,b]=k.split('+');const s=el('span');for(const q of[a,b]){const o=el('i');o.style.background=EL[q].c;o.title=EL[q].n;s.append(o)}s.append(n);e.append(s)});
 panel('How to play',d,e,row(btn('Got it',()=>{if(back)return back();$('veil').hidden=true},'main')))}
const faces={};
/* ---------- character creator ---------- */
const sw=s=>s.split(' ').map(x=>x.split(':'));
const SW={hair:sw('Ember:#d9563a Honey:#f2c75e Lilac:#eadcf5 Mint:#8fe3cf Sky:#6fb8e8 Rose:#f08a9b Violet:#9a78d0 Leaf:#7fb861 Chestnut:#9a5a3c Ink:#3b2a33 Midnight:#3a3a6c Ash:#a9a3b0'),
 eye:sw('Teal:#3f9a9a Leaf:#3f9a5d Violet:#9a55c8 Ember:#e8582f Gold:#d99a1c Sky:#3f8fd0 Rose:#d8457a Umber:#8a5232'),
 skin:sw('Porcelain:#ffe6d2 Peach:#ffd9bd Sand:#f2c39b Honey:#dba272 Bronze:#b97a4e Umber:#8d5637 Espresso:#643a28'),
 coat:sw('Red:#c23a45 Green:#3f8a6a Purple:#6d45a0 Cream:#f2dcc0 Navy:#2f4a7c Teal:#2f7d88 Orange:#e2753a Rose:#e88a9e Charcoal:#40343f Sky:#7fb8d8'),
 trim:sw('Gold:#ffd98f Cream:#fff1df Mint:#8ff5d2 Vermilion:#f4633a Silver:#dfe6ea Rose:#f08a9b Sky:#6fc0e8 Ink:#3b2230'),
 cape:sw('Red:#e2453a Green:#2f6d5c Purple:#7a4ab0 Navy:#34508f Gold:#d9a03a Rose:#e88a9e Black:#33202e')};
const PICK={style:[['pony','Ponytail'],['bob','Bob'],['long','Long'],['twin','Twin tails'],['braid','Braid'],['bun','Bun'],['wild','Wild'],['short','Short']],shape:[['bright','Bright'],['sharp','Sharp'],['sleepy','Sleepy']],
 size:[[.9,'Small'],[1,'Medium'],[1.1,'Tall']],fit:[['armour','Armour'],['robe','Robe'],['scarf','Traveller'],['tunic','Tunic']],
 acc:[['','None'],['hat','Witch hat'],['glasses','Glasses'],['bow','Bow'],['flower','Flower'],['phones','Headphones'],['ears','Cat ears'],['fox','Fox ears and tail'],['horns','Horns',b=>b.floor>=6,'Reach floor 6'],['crown','Crown',b=>b.wins>0,'Beat the Ember Tyrant'],['halo','Halo',b=>b.brutal>0,'Win on Brutal']]};
const TABS={Hair:[['Style','style'],['Colour','hair']],Face:[['Eye shape','shape'],['Eye colour','eye'],['Skin','skin']],Outfit:[['Clothes','fit'],['Main colour','coat'],['Trim','trim'],['Cape','cape']],Extras:[['Accessory','acc'],['Height','size']]};
const STOCK={knight:{style:'pony',hair:'#d9563a',shape:'sharp',eye:'#3f9a9a',skin:'#ffd9bd',fit:'armour',coat:'#c23a45',trim:'#ffd98f',cape:'#e2453a',acc:'',size:1},
 ranger:{style:'bob',hair:'#f2c75e',shape:'bright',eye:'#3f9a5d',skin:'#f2c39b',fit:'scarf',coat:'#3f8a6a',trim:'#fff1df',cape:'#2f6d5c',acc:'',size:1},
 mage:{style:'long',hair:'#eadcf5',shape:'bright',eye:'#9a55c8',skin:'#ffe6d2',fit:'robe',coat:'#6d45a0',trim:'#8ff5d2',cape:'',acc:'hat',size:1}};
const best=()=>({floor:0,wins:0,kills:0,brutal:0,...store.get('best')});
// keep only choices that exist, so an old or broken save can never break a model
const clean=(k,o={})=>{const c={...STOCK[k]};for(const f in c){const l=SW[f]?.map(x=>x[1])||PICK[f].map(x=>x[0]);if(l.includes(o?.[f])||(f==='cape'&&o?.cape===''))c[f]=o[f]}c.name=typeof o?.name==='string'?o.name.trim().slice(0,14):'';return c};
const dim=h=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*.62).toString(16).padStart(2,'0')).join('');
function wear(k,c){V.setLook(k,{style:c.style,hair:c.hair,eye:c.eye,sharp:c.shape==='sharp',sleepy:c.shape==='sleepy',skin:c.skin,coat:c.coat,cs:dim(c.coat),trim:c.trim,cape:c.cape||undefined,metal:c.fit==='armour',robe:c.fit==='robe',scarf:c.fit==='scarf'?(c.trim==='#f4633a'?'#ffd98f':'#f4633a'):undefined,
  hat:c.acc==='hat',horns:c.acc==='horns'?'#fff1df':undefined,crown:c.acc==='crown',acc:c.acc,size:V.BASE[k].size*c.size})}
let looks={},ctab='Hair';const nameOf=k=>looks[k].name||HEROES[k].n;
function openMaker(d){draft=d||{...looks[hero]};V.turn=0;$('title').hidden=true;$('maker').hidden=false;$('cname').value=draft.name||'';$('cname').placeholder=HEROES[hero].n;wear(hero,draft);makerUI()}
function makerUI(){$('ctabs').replaceChildren(...Object.keys(TABS).map(t=>{const b=btn(t,()=>{ctab=t;makerUI();$('copts').scrollTop=0;$('ctabs').querySelector('[aria-pressed=true]').focus()});b.setAttribute('aria-pressed',t===ctab);return b}));
 const have=best();$('copts').replaceChildren(...TABS[ctab].map(([title,f])=>{const s=el('fieldset'),g=el('div',SW[f]?'sw':'ch');s.append(el('legend','',title),g);
  const add=(v,label,colour,lock)=>{const b=btn(colour?'':label,()=>{draft[f]=v;wear(hero,draft);g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});if(colour){b.style.background=colour;b.setAttribute('aria-label',label);b.title=label}b.setAttribute('aria-pressed',draft[f]===v);if(lock){b.disabled=true;b.append(el('small','',lock))}g.append(b)};
  if(f==='cape')add('','No cape');if(SW[f])SW[f].forEach(([n,c])=>add(c,n,c));else PICK[f].forEach(([v,n,ok,why])=>add(v,n,'',ok&&!ok(have)?why:''));return s}))}
function closeMaker(keep){if(keep){draft.name=$('cname').value.trim().slice(0,14);looks[hero]=clean(hero,draft);store.set('looks',looks);SFX.level()}draft=null;wear(hero,looks[hero]);delete faces[hero];$('maker').hidden=true;$('title').hidden=false;menu();$('custom').focus()}
$('custom').onclick=()=>openMaker();$('pals').onclick=()=>friends(()=>{$('veil').hidden=true;$('pals').focus()});$('cback').onclick=()=>closeMaker(false);$('cdone').onclick=()=>closeMaker(true);$('cname').oninput=e=>{if(draft)draft.name=e.target.value};
$('creset').onclick=()=>{draft={...STOCK[hero],name:draft.name};wear(hero,draft);makerUI()};
$('crand').onclick=()=>{const b=best();for(const f in STOCK[hero])draft[f]=SW[f]?pick(SW[f])[1]:pick(PICK[f].filter(x=>!x[2]||x[2](b)))[0];if(R()<.3)draft.cape='';SFX.chest();wear(hero,draft);makerUI()};
function menu(){$('diff').replaceChildren(...DIFF.map((d,i)=>{const b=btn(d.n,()=>{diff=i;store.set('diff',i);menu()});b.setAttribute('aria-pressed',i===diff);return b}));$('heroes').replaceChildren(...Object.entries(HEROES).map(([k,h])=>{const b=btn('',()=>{hero=k;store.set('hero',k);menu();$('heroes').querySelector('[aria-checked=true]').focus()});b.setAttribute('role','radio');b.setAttribute('aria-checked',k===hero);b.append(faces[k]||(faces[k]=V.portrait(k)),el('b','',h.n));return b}));
 $('about').textContent=(looks[hero].name?looks[hero].name+' the '+HEROES[hero].n+'. ':'')+HEROES[hero].about;$('custom').textContent='Customise '+nameOf(hero);$('vale').textContent=story?`Continue the story, level ${story.P.lvl} ${nameOf(story.P.k)}`:'Begin the story';$('anew').hidden=!story;$('cont').hidden=!saved;if(saved)$('cont').textContent=`Continue ${nameOf(saved.k)}, floor ${saved.floor}`;
 const b=store.get('best');$('best').textContent=b?`Deepest floor ${b.floor}, most foes slain ${b.kills}, victories ${b.wins}`:''}

/* ---------- controls ---------- */
function keysOff(){for(const k in keys)keys[k]=false;mouse.l=tb.atk=false;joy.x=joy.y=0;joy.id=null;stick()}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(draft){if(k==='escape')closeMaker(false);return}if(mode==='play'){if([' ','arrowup','arrowdown','arrowleft','arrowright','enter','tab'].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;
  if(k==='q'||k==='k')skill();if(k==='shift'||k==='l')dash();if(k===' ')jump();if(k==='c'||k==='v')burst();if(k==='f'||k==='h')drink();if(k==='r'||k==='t')teamMove();if(k==='e'||k==='enter')use();if(k==='m'&&G.vale){openMap();return}if(k==='n'){toggleMute();toast(mute?'Sound off':'Sound on')}if(k==='escape'||k==='p')pause()}
 else if(mode==='talk'&&!e.repeat&&['e','enter',' '].includes(k)){e.preventDefault();$('tnext').click()}else if(mode==='map'&&(k==='m'||k==='escape'))closeMap();else if(mode==='pause'&&!e.repeat&&(k==='escape'||k==='p'))close();else if(mode==='perk'&&'123'.includes(k))$('panel').querySelectorAll('.perks button')[k-1]?.click()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
addEventListener('blur',()=>{keysOff();pause()});
addEventListener('contextmenu',e=>e.preventDefault());
function setCoarse(v){if(coarse===v)return;coarse=v;size();document.body.classList.toggle('coarse',v);tipFor=undefined}
addEventListener('pointerdown',e=>{wake();if(e.pointerType==='touch')setCoarse(true)},true);
cv.addEventListener('pointerdown',e=>{if(draft){look.id=e.pointerId;look.x=e.clientX;return}if(mode!=='play')return;if(e.pointerType==='touch'){if(e.clientX>innerWidth*.5||joy.id!==null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}else{joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;stick()}return}
 mouse.on=true;mouse.x=e.clientX;mouse.y=e.clientY;if(G.vale&&e.button===0&&!locked()){try{const q=cv.requestPointerLock?.();q?.catch?.(()=>{})}catch{}}if(e.button===2){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}else mouse.l=true});
addEventListener('pointermove',e=>{if(draft&&e.pointerId===look.id){V.turn+=(e.clientX-look.x)*.012;look.x=e.clientX}else if(e.pointerId===look.id){V.yaw-=(e.clientX-look.x)*.007;V.pit+=(e.clientY-look.y)*.005;look.x=e.clientX;look.y=e.clientY;look.t=time}else if(locked()&&mode==='play'){V.yaw-=e.movementX*.0026;V.pit+=e.movementY*.0022}if(e.pointerId===joy.id){const x=e.clientX-joy.ox,y=e.clientY-joy.oy,l=Math.hypot(x,y),m=Math.max(l,42);joy.x=l<6?0:x/m;joy.y=l<6?0:y/m;stick()}
 else if(e.pointerType==='mouse'){if(e.movementX||e.movementY)setCoarse(false);mouse.on=true;mouse.x=e.clientX;mouse.y=e.clientY}});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(e.pointerId===look.id&&(draft||e.pointerType!=='mouse'||e.button===2))look.id=null;if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;stick()}if(e.pointerType==='mouse')mouse.l=false});
function stick(){const s=$('stick');s.style.left=joy.id===null?'':joy.ox-56+'px';s.style.top=joy.id===null?'':joy.oy-56+'px';s.style.bottom=joy.id===null?'':'auto';s.firstElementChild.style.transform=`translate(${joy.x*34}px,${joy.y*34}px)`}
$('tAtk').onpointerdown=()=>tb.atk=true;for(const t of['onpointerup','onpointercancel','onlostpointercapture'])$('tAtk')[t]=()=>tb.atk=false;
const locked=()=>document.pointerLockElement===cv,unlock=()=>{if(locked())document.exitPointerLock()};document.addEventListener('pointerlockchange',()=>{if(!locked()&&mode==='play'&&G?.vale)pause()});
addEventListener('wheel',e=>{if(mode==='play'&&G.vale)V.zoom*=1+Math.sign(e.deltaY)*.08},{passive:true});
$('tJump').onpointerdown=jump;$('tBurst').onpointerdown=burst;$('tSkill').onpointerdown=skill;$('tDash').onpointerdown=dash;$('tPot').onpointerdown=drink;$('tTeam').onpointerdown=teamMove;
$('pauseB').onclick=pause;$('go').onclick=()=>begin(hero);$('cont').onclick=()=>resume(saved);$('how').onclick=()=>help();

