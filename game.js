'use strict';
const $=id=>document.getElementById(id);
let FAST=false; // test hook: no waiting, no effects
const DEMO=new URLSearchParams(location.search).get('demo'); // asset sheet or frozen scene (demo.js): no menu, nothing written
let STILL=false; // a frozen picture: nothing moves
let R=null; // the replay on screen: {r,code,speed,playing,idle}
const paused=()=>document.hidden||DEMO===null&&GameUI.isOpen()||!!(R&&!R.playing), pace=()=>R?R.speed:1;
const calm=()=>GameUI.calm();
// waiting and movement in the picture's own time: it stands still behind a menu
const clock=(ms,fn)=>new Promise(res=>{let done=0,then=performance.now();(function f(){const now=performance.now();if(!paused())done+=Math.min(100,now-then)*pace();then=now;const t=Math.min(1,done/ms);fn&&fn(t);t<1?setTimeout(f,16):res();})();});
const wait=ms=>FAST?Promise.resolve():clock(ms);
const tween=(ms,fn)=>{if(FAST){fn(1);return Promise.resolve();}return clock(ms,fn);};
const rand=(a,b)=>a+Math.random()*(b-a), TAU=Math.PI*2;

/* ---------- cards: numbers come from the rules (sim.js), words live here ---------- */
const TEXT={ // name, words on the card, sentence for the chosen card (where the card says less)
 farm:['Farm','+1 gold every turn'],smithy:['Smithy','New soldiers +1 attack'],chapel:['Chapel','Heals your keep 2 a turn'],watchtower:['Watchtower','Hits a foe for 1 a turn'],
 militia:['Militia','Shield','foes must strike this one first'],archer:['Longbow','Takes no return blow'],knight:['Knight','Shield','foes must strike this one first'],ram:['Ram','Own attack triple on buildings'],paladin:['Paladin','Shield. Heals keep 4','foes must strike this one first, and your keep heals 4'],
 volley:['Arrow Storm','1 damage to all foes'],blessing:['Blessing','A soldier gets +2/+2'],boulder:['Trebuchet','5 damage to one foe'],
 skeleton:['Skeleton',''],ghoul:['Ghoul',''],wraith:['Wraith','Takes no return blow'],bonelord:['Bone Lord','Shield','you must strike this one first'],troll:['Grave Troll','Shield','you must strike this one first'],crypt:['Crypt','The dead gather faster']};
const C=Object.fromEntries(Object.entries(TEXT).map(([k,t])=>{const[type,cost,atk,hp,kw]=Sim.CARDS[k];return[k,[t[0],type,cost,atk,hp,t[1],kw]];}));
const says=id=>TEXT[id][2]||C[id][5].toLowerCase();

/* ---------- board geometry, in painted-board pixels ---------- */
const BW=832,BH=1216;
const SX=[[143,280,416,552,685],[167,292,416,541,665]], SY={u:[778,452],b:[1030,272],k:[1062,266]}, BX=[[80,213,622,755],[132,253,580,696]];
const SIZE={militia:172,archer:170,knight:184,ram:158,paladin:205,skeleton:160,ghoul:148,wraith:176,bonelord:195,troll:212,farm:150,smithy:165,chapel:178,watchtower:200,crypt:145,keep:285,barrow:215};
const WIDE={u:175,b:148,k:310};

/* ---------- art styles: same rules, other pictures, names, colours and sounds ---------- */
const BASE=Object.fromEntries(Object.entries(C).map(([k,c])=>[k,[c[0],c[5]]]));
const FIRE=['#ffd35a','#ff9a2a','#ff5a14','#fff1c0'], DUST=['#8d7f6c','#a2947d','#6f6455'], BONE=['#e8dfc0','#8dffb4','#5ae08a'], HOLY=['#fff3b0','#ffd35a','#ffffff'];
/* Every theme is data on top of DEF (the medieval look). feet: where the bottom of a picture sits below its slot for sets without display bases
   (unit [player,foe], building, keep [player,foe]); cast: alpha of the long shadow; slash/shots/sfx/ambient pick the look of effects and sounds. */
const DEF={dir:'',names:{},flame:['#ff9a2a','#ffd890'],foe:'#3dff8a',foeRing:'#6dff9a',foeLine:'#62c98a',foeBar:'#2c7a4a',foeParts:BONE,orb:'#6dffc0',fire:FIRE,holy:HOLY,
  water:'#9fc8e8',foeGlow:.16,lamp:'fire',place:['#ffd35a','#fff3c0'],mote:['#ffd070','#5aff9a'],numK:1.55,plaqueF:40,slash:'arc',shots:'wood',rockArc:260,sfx:{},ambient:null,feet:null,cast:0,see:false,scale:{},
  foeTurn:'The dead stir',wait:'The dead are moving. Your turn comes next.',fallen:'The keep has fallen',keepHint:'Your keep. If it falls, you lose.',volleyHow:'Tap any foe to loose the arrows.'};
const THEMES={
 medieval:{...DEF,label:'Medieval',font:"'Grenze Gotisch',Georgia,serif",num:"'Grenze Gotisch',Georgia,serif",
  intro:'The dead of the Gravewood march on your keep. Bring their barrow down before your walls fall.',rules:'Bring the barrow down before your keep falls.',
  stir:'The Gravewood stirs…',barrow:'The barrow. Bring it down to win.',won:t=>`The barrow collapsed on turn ${t}. Hollowmere holds.`,lost:t=>`The dead overran Hollowmere on turn ${t}.`,
  flames:[[180,832],[160,893],[637,833],[673,897]],cracks:[[415,135],[140,215],[190,95],[700,352],[650,95],[750,365]],
  fog:'#9fc0b4',plaque:['#3a2e24','#100b08','#d9a850'],rim:'#d9b46a',gem:['#8fc4f5','#12304e']},
 samurai:{...DEF,dir:'samurai/',label:'Samurai',font:"'Shippori Mincho B1',Georgia,serif",num:"'Shippori Mincho B1',Georgia,serif",
  names:{farm:'Rice Farm',smithy:'Forge',chapel:'Shrine',watchtower:'Yagura',militia:'Ashigaru',archer:'Yumi',knight:'Samurai',paladin:'Kensei',boulder:'Fire Cannon',
   skeleton:'Bone Ashigaru',ghoul:'Gaki',wraith:'Onryo',bonelord:'Dead Warlord',troll:'Oni',crypt:'Haunted Shrine'},
  intro:'The restless dead march on your castle. Bring their demon mound down before your walls fall.',rules:'Bring the demon mound down before your castle falls.',
  stir:'The demon wood stirs…',barrow:'The demon mound. Bring it down to win.',won:t=>`The demon mound collapsed on turn ${t}. Hollowmere holds.`,lost:t=>`The dead overran Hollowmere on turn ${t}.`,
  keepHint:'Your castle. If it falls, you lose.',fallen:'The castle has fallen',
  flames:[[157,655],[688,648],[745,660],[43,995],[779,993]],cracks:[[430,165],[300,368],[400,372],[470,335],[590,322],[665,225]],
  fog:'#c7b6e0',plaque:['#2a1216','#0b0506','#e8b85a'],rim:'#f0c46a',gem:['#9aa8ff','#141a52'],slash:'blade',numK:1.3,plaqueF:34,ambient:'petals',
  sfx:{card:'pluck',summon:'drum',horn:'taiko'},feet:{u:[10,8],b:34,k:[62,58]},cast:.5,see:true},
 future:{...DEF,dir:'future/',label:'Future samurai',font:"'Chakra Petch',system-ui,sans-serif",num:"'Chakra Petch',system-ui,sans-serif",
  names:{farm:'Hydro Farm',smithy:'Plasma Forge',chapel:'Nano Shrine',watchtower:'Laser Yagura',militia:'Ashigaru',archer:'Quantum Yumi',knight:'Plasma Samurai',ram:'Drill Tank',paladin:'Imperial Guard',
   volley:'Laser Rain',blessing:'Overcharge',boulder:'Railgun',skeleton:'Scrap Ashigaru',ghoul:'Rust Gaki',wraith:'Glitch Onryo',bonelord:'Black Ronin',troll:'Oni Mech',crypt:'Dead Shrine'},
  intro:'The war machines of the dead city march on your citadel. Shut their black reactor down before your walls fall.',rules:'Shut the black reactor down before your citadel falls.',
  stir:'The dead city wakes…',barrow:'The black reactor. Shut it down to win.',won:t=>`The black reactor went dark on turn ${t}. Hollowmere holds.`,lost:t=>`The machines overran Hollowmere on turn ${t}.`,
  foeTurn:'The machines wake',wait:'The machines are moving. Your turn comes next.',fallen:'The citadel has fallen',keepHint:'Your citadel. If it falls, you lose.',volleyHow:'Tap any foe to fire the lasers.',
  flames:[[45,438],[780,431],[45,1099],[787,1102],[62,998,'#ff5ac8'],[773,1003,'#ff5ac8']],cracks:[[193,208],[490,186],[646,223],[330,300],[560,330],[700,140]],fog:'#ff4a5a',plaque:['#0d3c47','#020c10','#5ff3ff'],rim:'#5ff3ff',gem:['#7ff6ff','#06303a'],
  flame:['#2fd0e0','#d8ffff'],foe:'#ff3348',foeRing:'#ff5a6a',foeLine:'#ff5a6a',foeBar:'#b0182a',foeParts:['#ffd0d4','#ff4a5a','#ff1a30'],orb:'#ff3a4a',foeGlow:.3,outline:true,
  fire:['#ffffff','#9ff8ff','#2fd0e0','#5ff3ff'],lamp:'neon',place:['#5ff3ff','#e6fffd'],holy:['#e6fffd','#5ff3ff','#ffffff'],water:'#5ff3ff',mote:['#5ff3ff','#ff4a5a'],numK:1.3,plaqueF:34,
  slash:'plasma',shots:'laser',rockArc:60,ambient:'rain',sfx:{card:'blip',summon:'warp',horn:'synth',arrow:'laser',hit:'zap',groan:'drone',die:'glitch',boom:'rail',magic:'chime'},
  feet:{u:[10,8],b:34,k:[62,58]},cast:.55,see:true}};
const store={get(k){try{return localStorage.getItem('hollowmere-'+k);}catch{return null;}},set(k,v){try{v===null?localStorage.removeItem('hollowmere-'+k):localStorage.setItem('hollowmere-'+k,v);}catch{}}};
// the theme had another key before; a link with ?art= opens straight in that theme
if(DEMO===null&&store.get('art')){if(!store.get('theme'))store.set('theme',store.get('art'));store.set('art',null);}
let ART=new URLSearchParams(location.search).get('art')||store.get('theme')||'future';if(!THEMES[ART])ART='future';
let T=THEMES[ART];
function skin(){T=THEMES[ART];for(const k in C){C[k][0]=T.names[k]||BASE[k][0];}document.body.dataset.art=ART;}

/* ---------- images ---------- */
let IMG={}, WHITE={}, BLACK={}, GLOW={};
const PLAYER_CARDS=['farm','smithy','chapel','watchtower','militia','archer','knight','ram','paladin','volley','blessing','boulder'];
const NAMES=['board','wood',...Object.keys(SIZE).map(k=>'s_'+k),...PLAYER_CARDS.map(k=>'c_'+k)];
const SETS={};
const POSES=window.FRAMES||{}; // per style and soldier: a strip of poses (raise, cut, loose) with one foot point, see frames.js
const tint=(i,col,k=1)=>{const c=document.createElement('canvas');c.width=Math.ceil(i.width*k);c.height=Math.ceil(i.height*k);const g=c.getContext('2d');g.drawImage(i,0,0,c.width,c.height);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c;};
function load(art){const th=THEMES[art];return SETS[art]||=new Promise(done=>{const img={},white={},black={},glow={};Promise.all([...NAMES,...Object.keys(POSES[art]||{}).map(k=>'a_'+k)].map(n=>new Promise(res=>{const i=new Image();i.onload=()=>{img[n]=i;if(n[1]==='_'&&n[0]!=='c'){white[n]=tint(i,'#fff');if(th.cast)black[n]=tint(i,'#05040a',.5);if(th.outline&&n[0]==='s')glow[n]=tint(i,th.foe,.5);}res();};i.onerror=res;i.src=`img/${th.dir}${n.startsWith('a_')?'anim/'+n.slice(2):n}.webp`;}))).then(()=>done({img,white,black,glow}));});}
async function use(art){const set=await load(art);ART=art;IMG=set.img;WHITE=set.white;BLACK=set.black;GLOW=set.glow;skin();
  if(S){for(const e of [...all(0),...all(1),...ghosts])fit(e);}
  if(document.fonts)await Promise.race([Promise.all([document.fonts.load(`800 30px ${T.font}`),document.fonts.load(`800 30px ${T.num}`)]),new Promise(r=>setTimeout(r,1500))]);
  resize();}

/* ---------- sound: the list is in sounds.js, volume and mute are the shared settings ---------- */
const SFX=new Proxy({},{get:(_,k)=>()=>{if(!FAST)GameAudio.play(T.sfx[k]||k);}});

/* ---------- particles and effects ---------- */
let parts=[],texts=[],shots=[],ghosts=[],rings=[],shake=0;
function emit(x,y,n,o){if(FAST)return;if(calm()&&o.add!==false)n=Math.ceil(n/6);for(let i=0;i<n;i++){const a=o.a!==undefined?o.a+rand(-(o.spread||0),o.spread||0):rand(0,TAU),v=rand(o.v0||20,o.v1||180);parts.push({x:x+rand(-(o.jx||0),o.jx||0),y:y+rand(-(o.jy||0),o.jy||0),vx:Math.cos(a)*v,vy:Math.sin(a)*v*(o.flat||1),g:o.g||0,life:0,max:rand(o.l0||.3,o.l1||.9),r:rand(o.r0||3,o.r1||8),c:Array.isArray(o.c)?o.c[Math.random()*o.c.length|0]:o.c,add:o.add!==false,grow:o.grow||0,drag:o.drag||0});}}
const glows={};
function glow(c){if(glows[c])return glows[c];const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,c);r.addColorStop(.35,c+'aa');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,64,64);return glows[c]=s;}
const blob=(g,c,x,y,rx,ry=rx)=>g.drawImage(glow(c),x-rx,y-ry,rx*2,ry*2);
const floatText=(x,y,s,c,size=54)=>FAST||texts.push({x,y,s,c,size,t:0});
const ring=(x,y,c,r=90)=>FAST||rings.push({x,y,c,r,t:0});
const sparks=(x,y,n=22)=>emit(x,y,n,{v0:90,v1:420,g:600,c:T.fire,r0:3,r1:7,l0:.2,l1:.6});
const dust=(x,y,n=18)=>emit(x,y,n,{v0:40,v1:150,flat:.45,c:DUST,r0:10,r1:24,l0:.35,l1:.8,add:false,grow:22,drag:2.5});
const centre=e=>({x:e.x,y:e.y-e.h*.42});
async function projectile(kind,from,to,ms=420){if(FAST)return;const p={kind,x:from.x,y:from.y,a:0,trail:[]};shots.push(p);let px=from.x,py=from.y;
  const arc=kind==='rock'?T.rockArc:kind==='orb'?40:T.shots==='laser'?20:90;
  await tween(ms,t=>{const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t-Math.sin(t*Math.PI)*arc;p.a=Math.atan2(y-py,x-px);p.x=x;p.y=y;px=x;py=y;p.trail.push(x,y);if(p.trail.length>16)p.trail.splice(0,2);
    if(kind==='rock')emit(x,y,4,{v0:5,v1:60,c:T.fire,r0:8,r1:20,l0:.2,l1:.55});if(kind==='orb')emit(x,y,2,{v0:5,v1:40,c:T.foeParts,r0:6,r1:12,l0:.2,l1:.4});if(kind==='bolt')emit(x,y,1,{v0:0,v1:20,c:T.holy,r0:4,r1:7,l0:.15,l1:.3});});
  shots.splice(shots.indexOf(p),1);}

/* ---------- state ---------- */
/* G is the siege itself (sim.js), always one step ahead. S is its picture: the same soldiers with places and motion.
   An order changes G at once and returns events; they wait in Q and are shown one after the other, so orders given during a blow are not lost. */
let G=null,S=null,H=null,Q=[],showing=false,game=0,sel=null,busy=true,uid=1e6;
function make(id,side,type,slot,src){const c=C[id]||['',type,0,0,0];const e={id,side,type,slot,atk:c[3],hp:c[4],kw:c[6],ready:false,n:++uid,...src,dx:0,dy:0,alpha:1,flash:0,squash:1,phase:rand(0,TAU)};
  e.x=type==='u'?SX[side][slot]:type==='b'?BX[side][slot]:416;e.y=SY[type][side];
  e.base=type==='u'?26:type==='b'?42:side?72:88;fit(e);return e;}
function fit(e){const{id,side,type}=e,im=IMG['s_'+id],k=T.scale[id]||1,maxH=SIZE[id]*k*(side&&type==='u'?.93:1),maxW=WIDE[type]*k*(side&&type!=='k'?.9:1),iw=im?im.width:1,ih=im?im.height:1,s=Math.min(maxH/ih,maxW/iw);e.w=iw*s;e.h=ih*s;
  const f=T.feet;e.foot=f?(type==='u'?f.u[side]:type==='b'?f.b:f.k[side]):e.base;}
function paint(){sel=null;S={p:[0,1].map(s=>{const p=G.p[s],see=e=>e&&make(e.id,s,e.type,e.slot,e);return{u:p.u.map(see),b:p.b.map(see),k:see(p.k)};})};parts=[];texts=[];shots=[];ghosts=[];rings=[];Q=[];showing=false;game++;sync();}
function sync(){const p=G.p[0];H={hand:p.hand.slice(),gold:p.gold,cap:Sim.cap(G),turn:G.turn,buy:Sim.buyCost(G)};mark();}
function mark(){const aim=Sim.targets(G,1).map(e=>e.n);for(const e of[...all(0),...all(1)]){const q=Sim.find(G,e.n);e.gone=!q;e.ready=!!q&&q.ready;e.aim=aim.includes(e.n);}}
function spawn(side,id,slot,quiet,src){const e=make(id,side,C[id][1],slot,src);const p=S.p[side];(e.type==='u'?p.u:p.b)[slot]=e;
  if(!quiet&&!FAST){e.alpha=0;e.dy=-220;tween(380,t=>{e.alpha=Math.min(1,t*2);e.dy=-220*(1-t*t);}).then(()=>{e.dy=0;dust(e.x,e.y+14);ring(e.x,e.y+10,side?T.foeRing:T.holy[1]);shake=Math.max(shake,e.type==='b'||id==='troll'?9:5);SFX.summon();
     if(side)emit(e.x,e.y,20,{a:-1.57,spread:.7,v0:40,v1:160,c:T.foeParts,r0:4,r1:10,jx:40});return tween(220,t=>e.squash=1-Math.sin(t*Math.PI)*.12);});}
  return e;}
const num=(e,txt,col)=>floatText(e.x+rand(-12,12),e.y-e.h*.6,txt,col,e.type==='k'?70:56);
function hurt(e,n){if(e.hp<=0)return;e.hp-=n;num(e,'−'+n,'#ff6a4a');if(!FAST){e.flash=1;const c=centre(e);sparks(c.x,c.y,14);}
  if(e.hp<=0){e.hp=0;if(e.type==='k'){collapse(e);return;}
    const p=S.p[e.side],row=e.type==='u'?p.u:p.b;if(row[e.slot]===e)row[e.slot]=null;die(e);}}
function die(e){if(FAST)return;ghosts.push(e);SFX.die();const c=centre(e);
  emit(c.x,c.y,46,{v0:30,v1:230,g:-60,c:e.side?T.foeParts:T.fire,r0:5,r1:13,jx:e.w*.25,jy:e.h*.25,l0:.4,l1:1.2});e.type==='b'&&dust(e.x,e.y,34);
  tween(650,t=>{e.alpha=1-t;e.dy=30*t;e.flash=1-t;}).then(()=>ghosts.splice(ghosts.indexOf(e),1));}
async function collapse(e){if(FAST)return;const c=centre(e);for(let i=0;i<9;i++){const x=c.x+rand(-110,110),y=c.y+rand(-80,70);emit(x,y,40,{v0:40,v1:340,g:250,c:T.fire,r0:8,r1:22});dust(x,y+40,14);shake=16;e.flash=1;SFX.boom();await wait(160);}tween(900,t=>{e.alpha=1-t*.75;e.dy=60*t;});}
function heal(e,n){const g=Math.min(n,e.max-e.hp);if(g>0){e.hp+=g;num(e,'+'+g,'#9dff6a');emit(e.x,e.y-e.h*.3,26,{a:-1.57,spread:.5,v0:30,v1:130,c:T.holy,r0:4,r1:9,jx:e.w*.35,jy:30});SFX.magic();}}
const all=s=>[...S.p[s].u,...S.p[s].b,S.p[s].k].filter(Boolean);
async function attack(a,d,dmg=a.atk,back=0){const tx=d.x-a.x,ty=d.y-a.y;
  a.left=tx<-20;
  if(a.kw==='ranged'){if(a.id!=='archer')a.pose='raise';await tween(a.id==='archer'?170:320,t=>{a.dy=-Math.sin(t*Math.PI)*14;a.dx=-Math.sign(tx||1)*8*t;});a.pose=a.id==='archer'?'loose':'cut';a.dx=0;SFX.arrow();await projectile(a.side?'orb':'arrow',centre(a),centre(d),430);SFX.hit();hurt(d,dmg);wait(120).then(()=>{a.pose=null;});return;}
  a.pose='raise';await tween(260,t=>{const k=Math.sin(t*Math.PI/2);a.dx=-tx*.06*k;a.dy=-ty*.06*k-14*k;});
  await tween(200,t=>{const k=t*t;a.dx=tx*(-.06+.82*k);a.dy=ty*(-.06+.82*k)-14-Math.sin(t*Math.PI)*60;if(t>.72)a.pose='cut';});
  SFX.hit();shake=Math.max(shake,dmg>=4?14:8);if(!FAST){const c=centre(d);rings.push({x:c.x,y:c.y,c:'#fff1c0',r:80,t:0,slash:Math.atan2(ty,tx)});}
  hurt(d,dmg);if(back)hurt(a,back);
  if(a.hp>0){const x=a.dx,y=a.dy;await wait(110);await tween(260,t=>{if(t>.35)a.pose=null;a.dx=x*(1-t);a.dy=y*(1-t)-Math.sin(t*Math.PI)*30;});a.dx=a.dy=0;}a.pose=null;}
async function cast(side,id,t,list){
  if(id==='volley'){SFX.arrow();if(!FAST){const flights=[];for(let i=0;i<34;i++){const e=list[i%list.length],c=centre(e);flights.push(wait(i*16).then(()=>{i%6===0&&SFX.arrow();return projectile('arrow',{x:c.x+rand(120,320),y:c.y-rand(520,700)},{x:c.x+rand(-35,35),y:c.y+rand(-20,45)},430);}).then(()=>{const q=centre(e);sparks(q.x+rand(-30,30),q.y+rand(-10,40),4);}));}await Promise.all(flights);}
    SFX.hit();shake=12;list.forEach(e=>hurt(e,1));}
  if(id==='blessing'){SFX.magic();ring(t.x,t.y+10,T.holy[1],110);for(let i=0;i<14;i++){emit(t.x,t.y+10,5,{a:-1.57,spread:.25,v0:80,v1:260,c:T.holy,r0:4,r1:10,jx:55,jy:18});await wait(30);}t.atk+=2;t.hp+=2;num(t,'+2/+2','#ffd35a');t.flash=1;await wait(250);}
  if(id==='boulder'){SFX.arrow();const c=centre(t),from={x:side?120:712,y:side?0:1240},beam=T.shots==='laser';await projectile('rock',from,c,beam?380:800);if(beam&&!FAST&&!calm())rings.push({beam:[from.x,from.y,c.x,c.y],t:0});SFX.boom();shake=26;emit(c.x,c.y,80,{v0:60,v1:480,g:400,c:T.fire,r0:8,r1:24});dust(c.x,c.y+50,30);ring(c.x,c.y,T.fire[1],170);hurt(t,5);await wait(250);}}

function banner(txt,foe){if(FAST)return;const b=$('banner');b.textContent=txt;b.className='';void b.offsetWidth;b.className='go'+(foe?' foe':'');}
/* ---------- showing what happened ---------- */
const IDLE='Tap a card, or a soldier ringed in green.', find=n=>[...all(0),...all(1)].find(e=>e.n===n);
async function show(){if(showing)return;showing=true;const my=game;while(Q.length&&my===game){await step(Q.shift());}if(my===game)showing=false;}
async function step(v){const my=game;
  if(v.t==='turn'){banner('Your turn');v.turn>1&&SFX.horn();sync();busy=!!R||!!G.over;if(!R)hint(IDLE);ui();}
  if(v.t==='farm'){const b=find(v.n);if(b){num(b,'+1','#ffd35a');emit(b.x,b.y-40,14,{a:-1.57,spread:.6,v0:60,v1:180,g:240,c:T.holy,r0:5,r1:9});}}
  if(v.t==='heal')heal(find(v.n),v.k);
  if(v.t==='draw')SFX.card();
  if(v.t==='collapse'){const d=find(v.d);if(d){SFX.hit();shake=12;hurt(d,v.dmg);await wait(400);}}
  if(v.t==='shot'){const b=find(v.a),d=find(v.d);SFX.arrow();await projectile('bolt',{x:b.x,y:b.y-b.h*.75},centre(d),450);SFX.hit();hurt(d,v.dmg);}
  if(v.t==='foe'){hint(T.stir);banner(T.foeTurn,1);SFX.groan();await wait(1100);}
  if(v.t==='spawn'){spawn(v.e.side,v.e.id,v.e.slot,v.quiet,v.e);if(v.e.side)await wait(700);else mark();}
  if(v.t==='hit'){const a=find(v.a);await attack(a,find(v.d),v.dmg,v.back);if(a.side)await wait(300);}
  if(v.t==='cast')await cast(0,v.id,find(v.at),v.list.map(find));
  if(v.t==='over'){await wait(1900);if(my===game&&!R)finish(v.won);}}

/* ---------- what stays on the device: the running siege, the record of each level and the best 20 sieges ---------- */
const LEVEL={easy:'Easy',normal:'Normal',hard:'Hard'};let level=store.get('level');if(!LEVEL[level])level='normal';
const cleanName=v=>String(v||'').replace(/[<>&"]/g,'').trim().slice(0,12);
let pname=cleanName(store.get('name'))||'Warden';
const read=k=>{try{return JSON.parse(store.get(k));}catch{return null;}};
const old=read('best'), best=old&&typeof old==='object'?old:{}, rec=l=>best[l]||={won:0,played:0,turn:0,life:0,row:0};
// the best 20; a code of older rules keeps its score and loses the replay
const kv=read(BOARD_KEY.slice(11)), board=(Array.isArray(kv)?kv:[]).filter(e=>e&&typeof e.score==='number').map(e=>e.code&&!/^HM[23]\./.test(e.code)?{...e,code:null}:e);
// fresh: the field behind the menu that nobody has started yet
let fresh=true,news='',saver=null,row=null,ended=true;
const secs=g=>Math.round((g.t||0)*Sim.DT), clockText=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
function keepSiege(){if(!saver||R)return;G.over||fresh?saver.clear():saver.now();}
function score(){const r=rec(G.level),won=G.over>0,life=G.p[0].k.hp;r.played++;news='';
  if(won){r.won++;r.row++;if(!r.turn||G.turn<r.turn||G.turn===r.turn&&life>r.life){news=r.turn?'New best! ':'';r.turn=G.turn;r.life=life;}}else r.row=0;store.set('best',JSON.stringify(best));
  row={id:Date.now(),name:pname,score:Sim.score(G),t:secs(G),diff:G.level,code:Sim.encodeReplay(G,pname)||null,won,turns:G.turn,life};
  board.push(row);board.sort((a,b)=>b.score-a.score);board.length=Math.min(20,board.length);store.set(BOARD_KEY.slice(11),JSON.stringify(board));}
const record=l=>{const r=rec(l);return r.played?`${LEVEL[l]}: ${r.won} of ${r.played} won${r.row>1?`, ${r.row} in a row`:''}.`+(r.turn?` Best: turn ${r.turn} with ${r.life} life left.`:''):`${LEVEL[l]}: no siege won yet.`;};
function renderBoard(el,me){GameUI.list(el,board,{me,heading:'Best 20 on this device',watch:startReplay,canWatch:e=>!!Sim.decodeReplay(e.code),
    detail:e=>`${e.won?'won':'lost'}, turn ${e.turns}, ${LEVEL[e.diff]||e.diff}, ${clockText(e.t||0)}`});
  const d=document.createElement('div');d.className='records';for(const l in LEVEL)if(rec(l).played){const p=document.createElement('div');p.textContent=record(l);d.append(p);}el.prepend(d);}
// the enemy's trait is shown at the start, and never the same one twice in a row
const traitText=t=>({bones:`every ${C.skeleton[0]} has 1 more life`,deep:`every ${C.crypt[0]} has 3 more life`,mound:'the enemy base has 3 more life',early:`an extra ${C.skeleton[0]} stands ready`,hoard:'the enemy gets 1 more gold every third turn'})[t];
const traitHint=()=>`${Sim.TRAITS[G.trait]}: ${traitText(G.trait)}.`;
function newGame(){R=null;GameUI.endClose();const last=store.get('trait');do G=Sim.newGame({difficulty:level});while(G.trait===last);store.set('trait',G.trait);fresh=false;ended=false;paint();busy=false;replayBar();keepSiege();hint(traitHint());ui();banner('Your turn');}
// one thing to try next, taken from the lost siege
const advice=()=>{const f=G.p[1];if(f.k.hp<=6)return `So close: ${f.k.hp} more damage would have won it.`;
  if(!G.p[0].b.some(Boolean))return `You had no building left. A ${C.farm[0]} or ${C.smithy[0]} built early pays for itself.`;
  if(G.v>=3&&f.b.some(Boolean))return `Break a ${C.crypt[0]}: it takes ${Sim.COLLAPSE} life from the enemy base with it.`;
  return 'Keep a soldier with a shield on the board: the dead have to strike it first.';};
function finish(won){ended=true;(won?SFX.win:SFX.lose)();const m=G.p[0].k,f=G.p[1].k,code=Sim.encodeReplay(G,pname);
  GameUI.end({title:won?'Victory':T.fallen,won,text:(won?T.won:T.lost)(G.turn),tip:won?news.trim():advice(),
    rows:[['Turns',G.turn],[won?'Life left':'Life left on the enemy base',won?`${m.hp}/${m.max}`:`${f.hp}/${f.max}`],['Level '+LEVEL[G.level],'× '+Sim.WEIGHT[G.level]],['Score',Sim.score(G),'tot']],
    code:code||null,watch:startReplay,board:el=>renderBoard(el,row&&row.id),againLabel:'Play again',again:newGame,menu:()=>GameUI.open('main')});}

/* ---------- replay: the same orders at the same ticks, one after the other; the waiting in between is skipped ---------- */
let kept=null; // the player's own siege while a replay is on screen
function startReplay(code){const rp=Sim.decodeReplay(code);if(!rp)return;if(!R)kept={G,fresh,ended};
  R={r:Sim.newReplay(rp),code,speed:1,playing:true,idle:0};G=R.r.g;GameUI.close();GameUI.endClose();paint();busy=true;replayBar();hint(`Replay of ${rp.name||'a siege'}, ${LEVEL[rp.level]}.`);ui();}
function exitReplay(){if(!R)return;R=null;({G,fresh,ended}=kept);kept=null;paint();busy=!!G.over;replayBar();hint(fresh||G.over?'':IDLE);ui();GameUI.open('main');}
function replayStep(dt){if(!R||paused()||showing||Q.length)return;const r=R.r,done=()=>r.i>=r.rp.acts.length;if(done()){if(!R.over){R.over=true;hint(r.bad?'This replay could not be played to the end.':'The replay is over.');replayBar();}return;}
  R.idle+=dt*R.speed;if(R.idle<.6)return;R.idle=0;let ev=[];while(!ev.length&&!done())ev=Sim.replayTick(r);
  Q.push(...ev);sync();ui();replayBar();show();}
function replayBar(){$('rbar').hidden=!R;$('status').classList.toggle('replay',!!R);$('bar').hidden=!!R;if(!R)return;const n=R.r.rp.acts.length,i=R.r.i;
  $('rplay').textContent=R.playing&&!R.over?'❚❚':'▶';$('rplay').setAttribute('aria-label',R.playing&&!R.over?'Pause':'Play');$('rfill').style.width=(n?100*i/n:100)+'%';$('rat').textContent=`${i}/${n}`;
  for(const b of document.querySelectorAll('#rbar [data-x]'))b.setAttribute('aria-pressed',+b.dataset.x===R.speed);}

/* ---------- input and interface ---------- */
const hint=t=>$('hint').textContent=t;
function order(o){if(DEMO!==null)return false;if(o.end){busy=true;sel=null;ui();}const ev=Sim.act(G,o);if(!ev)return false;Q.push(...ev);if(G.over){busy=true;score();}keepSiege();if(!o.end){sync();ui();}show();return true;}
const waiting=()=>{if(R)return hint('A replay is running.');if(!G.over)hint(T.wait);};
function pickCard(i){if(busy)return waiting();const id=H.hand[i],c=C[id];SFX.card();
  if(sel&&sel.card===i){sel=null;hint(IDLE);return ui();}
  if(c[2]>H.gold){sel=null;hint(`${c[0]} costs ${c[2]} gold. You have ${H.gold}.`);return ui();}
  sel={card:i,id};const how=c[1]==='b'?'Tap a glowing foundation.':c[1]==='u'?'Tap a glowing ring.':id==='volley'?T.volleyHow:id==='blessing'?'Tap one of your soldiers.':'Tap the foe to crush.';hint(`${c[0]}: ${says(id)}. ${how}`);ui();}
function buy(){if(busy)return waiting();sel=null;if(H.hand.length>=Sim.HAND){hint('Your hand is full. Play a card first.');return ui();}
  if(H.gold<H.buy){hint(`Another card costs ${H.buy} gold. You have ${H.gold}.`);return ui();}SFX.coin();hint(IDLE);order({buy:1});hint(`${C[H.hand[H.hand.length-1]][0]} drawn. The next card costs ${H.buy} gold.`);}
function tapSlot(kind,i){if(!sel||sel.card==null)return;const id=sel.id,o={play:sel.card,slot:i};if(C[id][1]!==kind)return;sel=null;SFX.coin();order(o);hint(kind==='u'?`${C[id][0]} can attack next turn.`:`${C[id][0]} built.`);}
function tapEnt(e){
  if(sel&&sel.card!=null){const id=sel.id;if(C[id][1]!=='s'||!Sim.fits(G,id,e)||e.gone)return;const o={play:sel.card,at:e.n};sel=null;SFX.coin();order(o);return hint(IDLE);}
  if(e.side===0){if(e.type!=='u'){hint(e.type==='k'?T.keepHint:`${C[e.id][0]}: ${says(e.id)}.`);return;}
    if(!e.ready){hint(`${C[e.id][0]} is resting until next turn.`);return;}SFX.card();sel=sel&&sel.a===e?null:{a:e};hint(sel?'Choose what to attack.':IDLE);return ui();}
  if(sel&&sel.a){if(e.gone){hint('That foe is already falling.');return;}if(!e.aim){hint('A shielded foe blocks the way. Strike it first.');return;}const o={hit:sel.a.n,at:e.n};sel=null;order(o);hint(IDLE);}
  else hint(e.type==='k'?T.barrow:`${C[e.id][0]}${C[e.id][5]?': '+says(e.id):''}.`);}
function ui(){const cap=H.cap;
  $('mana').innerHTML=`<b>${H.gold}</b>`+Array.from({length:Math.max(cap,H.gold)},(_,i)=>`<u class="${i<H.gold?'':'spent'}"></u>`).join('');$('mana').setAttribute('aria-label',`Gold ${H.gold} of ${cap}`);
  $('status').textContent=`${R?'REPLAY · ':''}Turn ${H.turn} · ${LEVEL[G.level]}${G.trait?' · '+Sim.TRAITS[G.trait]:''}`;giveUp();$('end').disabled=busy;
  $('buy').innerHTML=`+ Card <b>${H.buy}</b>`;$('buy').className=busy||H.gold<H.buy||H.hand.length>=Sim.HAND?'no':'';$('buy').setAttribute('aria-label',`Draw a card for ${H.buy} gold`);
  const h=$('hand'),n=H.hand.length;h.textContent='';const W=$('dock').clientWidth,vh=$('app').clientHeight,wide=$('app').clientWidth>vh&&vh<=500,ch=Math.min(wide?170:156,vh*(wide?.44:.184));
  h.style.setProperty('--ch',Math.floor(ch)+'px');h.style.setProperty('--cw',Math.floor(Math.min(ch*.667,(W-16)/Math.max(n,4)-2))+'px');
  H.hand.forEach((id,i)=>{const c=C[id],b=cardButton(id),o=i-(n-1)/2;b.className+=(c[2]>H.gold?' no':'')+(sel&&sel.card===i?' sel':'');
    b.style.setProperty('--r',o*3.2+'deg');b.style.setProperty('--y',o*o*2.4+'px');b.onclick=()=>pickCard(i);h.append(b);});}
// a siege that looks lost can be ended: no soldier of your own against four or more foes
let sure=false;
function giveUp(){const b=$('giveup'),on=DEMO===null&&!R&&!busy&&!G.over&&!G.p[0].u.some(Boolean)&&G.p[1].u.filter(Boolean).length>=4;if(!on)sure=false;b.hidden=!on;
  const r=rec(G.level);b.textContent=sure?'Tap again to give up':`Give up · ${LEVEL[G.level]}: ${r.won} of ${r.played} won`;}
$('giveup').onclick=()=>{if(busy)return;if(!sure){sure=true;return giveUp();}sure=false;$('giveup').hidden=true;order({give:1});};
function cardButton(id){const c=C[id],b=document.createElement('button');b.className=`card ${c[1]}`;b.setAttribute('aria-label',`${c[0]}, cost ${c[2]}. ${c[5]}`);
    b.innerHTML=`<div class="in"><div class="art" style="background-image:url(img/${T.dir}c_${id}.webp)"></div><strong>${c[0]}</strong><span>${c[5]}</span></div><i class="c">${c[2]}</i>`+(c[1]==='u'?`<i class="at">${c[3]}</i><i class="hp">${c[4]}</i>`:c[1]==='b'?`<i class="hp">${c[4]}</i>`:'');return b;}

/* ---------- drawing ---------- */
const cv=$('cv');let g=cv.getContext('2d'); // the asset sheet draws into its own canvases
let view={s:1,ox:0,oy:0,dpr:1,W:1,H:1},back,vignette;
function resize(){const st=$('stage'),W=st.clientWidth,H=st.clientHeight,dpr=screenDpr();cv.width=W*dpr;cv.height=H*dpr;
  const top=$('app').clientWidth>W?4:56,s=Math.min(W/BW,H/1060,(H-top)/940), // both health plates stay in view, the upper one below the buttons
    oy=BH*s>H?Math.min(0,H-1140*s,Math.max(H-BH*s,H/2-616*s,top-200*s)):(H-BH*s)/2;view={s,ox:(W-BW*s)/2,oy,dpr,W,H};
  $('hint').style.top=oy+612*s+'px';$('giveup').style.top=oy+672*s+'px';
  back=null;if(IMG.board){back=document.createElement('canvas');back.width=104;back.height=152;back.getContext('2d').drawImage(IMG.board,0,0,104,152);}
  vignette=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.45,W/2,H/2,Math.max(W,H)*.75);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#000a');
  G&&ui();}
function empties(){if(!sel||sel.card==null||busy)return[];const k=C[sel.id][1];if(k==='s')return[];const p=G.p[0];return(k==='u'?p.u:p.b).map((v,i)=>v?null:{kind:k,i,x:(k==='u'?SX:BX)[0][i],y:SY[k][0]}).filter(Boolean);}
function oval(x,y,rx,ry,col,lw,fill){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);if(fill){g.save();g.globalAlpha*=.22;g.fillStyle=col;g.fill();g.restore();}g.strokeStyle=col;g.lineWidth=lw;g.stroke();}
function halo(x,y,rx,ry,col,t){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.55+.25*Math.sin(t*5);blob(g,col,x,y,rx*1.35,ry*1.35);g.globalAlpha=1;oval(x,y,rx,ry,col,5);g.restore();}
function marks(e,t){const rx=e.type==='u'?(e.side?58:66):e.type==='b'?76:e.side?140:165,ry=rx*(e.type==='k'?.5:.6),y=e.y+(e.type==='k'?20:8);
  if(!busy&&!sel&&e.side===0&&e.ready&&e.type==='u')halo(e.x,y,rx,ry,'#7dff5a',t);
  if(sel&&sel.a===e)halo(e.x,y,rx,ry,'#ffffff',t);
  if(sel&&(e.side===1&&(sel.a&&e.aim||sel.id==='boulder'||sel.id==='volley')||sel.id==='blessing'&&e.side===0&&e.type==='u'))halo(e.x,y,rx,ry,sel.id==='blessing'?'#ffd35a':'#ff4a2a',t);
  if(e.kw==='guard'){g.save();g.strokeStyle='#9fd0ff';g.lineWidth=7;g.globalAlpha=.85*e.alpha;g.beginPath();g.ellipse(e.x,y,rx*.95,ry*.95,0,.15,Math.PI-.15);g.stroke();g.restore();}}
// sets without display bases stand on the board: a soft contact shadow under the feet and a long shadow thrown towards the viewer and to the right, away from the key light (upper left)
function shadow(e,t){const fl=e.id==='wraith',u=e.type==='u',ground=e.y+e.foot-(u?2:e.type==='b'?8:14);g.save();
  if(!T.cast){g.globalAlpha=e.alpha*.75;blob(g,'#000000',e.x+e.dx*.9+10,e.y+e.base-12,e.w*(u?.5:.62),u?26:e.type==='b'?36:60);g.restore();return;}
  const sh=BLACK['s_'+e.id];if(sh){const w=e.w*(2-e.squash),h=e.h*e.squash,lift=fl?Math.sin(t*1.8+e.phase)*7+18:0;g.globalAlpha=e.alpha*T.cast*(fl?.5:1);
    g.translate(e.x+e.dx,ground+lift*.3);g.transform(1,0,-.6,-.32,0,0);if(!(e.pose&&posed(e,BLACK,.5,0,0,h)))g.drawImage(sh,-w/2,-h,w,h);}
  g.restore();g.save();g.globalAlpha=e.alpha*(fl?.35:.8);blob(g,'#000000',e.x+e.dx*.9+4,ground,e.w*(u?.42:.56),u?16:e.type==='b'?26:40);g.restore();}
// a soldier in a pose: cell i of its strip, scaled like the standing picture, foot on the same spot; k = scale of a tinted copy
function posed(e,set,k,x,y,h){const strip=set['a_'+e.id],m=(POSES[ART]||{})[e.id];if(!strip||!m||m.f[e.pose]===undefined)return false;const s=h/m.k,i=m.f[e.pose];
  g.save();g.translate(x+(e.left?-1:1)*m.ox*h,y);if(e.left)g.scale(-1,1);g.drawImage(strip,i*m.w*k,0,m.w*k,m.h*k,-m.ax*s,-m.ay*s,m.w*s,m.h*s);g.restore();return true;}
function sprite(e,t,see){const im=IMG['s_'+e.id];if(!im)return;const fl=e.id==='wraith',breathe=e.type==='u'?Math.sin(t*2.1+e.phase)*.012:0,w=e.w*(2-e.squash),h=e.h*(e.squash+breathe),x=e.x+e.dx-w/2,y=e.y+e.foot+e.dy-h+(fl?Math.sin(t*1.8+e.phase)*7-8:0);
  g.save();g.globalAlpha=e.alpha*(see?.55:1);
  if(e.side&&e.type!=='b'){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=T.foeGlow*e.alpha;blob(g,T.foe,e.x+e.dx,e.y+e.dy+10,e.w*.6,44);g.restore();}
  const rim=!e.pose&&e.side&&e.type==='u'&&GLOW['s_'+e.id];if(rim){g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=.5;const k=1.05;g.drawImage(rim,x-w*(k-1)/2,y-h*(k-1)*.7,w*k,h*k);g.restore();}
  if(e.pose&&posed(e,IMG,1,x+w/2,y+h,h)){if(e.flash>0&&!calm()){g.globalAlpha=e.flash*.55*e.alpha;posed(e,WHITE,1,x+w/2,y+h,h);}g.restore();return;}
  g.drawImage(im,x,y,w,h);if(e.flash>0&&!calm()&&WHITE['s_'+e.id]){g.globalAlpha=e.flash*.55*e.alpha;g.drawImage(WHITE['s_'+e.id],x,y,w,h);}g.restore();}
// a picture in front that covers part of a soldier turns see-through
const box=e=>[e.x+e.dx-e.w*.4,e.y+e.foot+e.dy-e.h,e.x+e.dx+e.w*.4,e.y+e.foot+e.dy];
function covers(e,list){if(!T.see||e.pose)return false;const a=box(e);for(const u of list){if(u===e||u.type!=='u'||u.y>=e.y)continue;const b=box(u),ox=Math.min(a[2],b[2])-Math.max(a[0],b[0]),oy=Math.min(a[3],b[3])-Math.max(a[1],b[1]);
  if(ox>0&&oy>0&&ox*oy>.12*(b[2]-b[0])*(b[3]-b[1]))return true;}return false;}
const discs={};
function disc(r,c1,c2,rim){const k=r+c1+c2+rim;if(discs[k])return discs[k];const cv=document.createElement('canvas'),R=r+14;cv.width=cv.height=R*2;const d=cv.getContext('2d'),gr=d.createRadialGradient(R-r*.35,R-r*.4,1,R,R,r);gr.addColorStop(0,c1);gr.addColorStop(1,c2);
  d.beginPath();d.arc(R,R,r,0,TAU);d.fillStyle=gr;d.shadowColor='#000';d.shadowBlur=10;d.shadowOffsetY=3;d.fill();d.shadowColor='#0000';d.lineWidth=3.5;d.strokeStyle=rim;d.stroke();return discs[k]=cv;}
function gem(x,y,r,txt,c1,c2,rim){const d=disc(r,c1,c2,rim);g.drawImage(d,x-d.width/2,y-d.height/2);
  g.font=`800 ${r*T.numK}px ${T.num}`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=6;g.strokeStyle='#140a04';g.strokeText(txt,x,y+2);g.fillStyle='#fff';g.fillText(txt,x,y+2);}
function plaque(e){const x=e.x,y=e.side?228:1112,w=132,h=52;g.save();g.globalAlpha=.8;blob(g,'#000000',x,y+6,w*.75,h*.85);g.globalAlpha=1;const gr=g.createLinearGradient(0,y-h/2,0,y+h/2);gr.addColorStop(0,T.plaque[0]);gr.addColorStop(1,T.plaque[1]);g.fillStyle=gr;g.beginPath();
  g.moveTo(x-w/2,y);g.lineTo(x-w/2+18,y-h/2);g.lineTo(x+w/2-18,y-h/2);g.lineTo(x+w/2,y);g.lineTo(x+w/2-18,y+h/2);g.lineTo(x-w/2+18,y+h/2);g.closePath();g.fill();g.lineWidth=4;g.strokeStyle=e.side?T.foeLine:T.plaque[2];g.stroke();
  const k=Math.max(0,e.hp/e.max);g.fillStyle=e.side?T.foeBar:'#a5301e';g.fillRect(x-42,y+15,84*k,6);
  g.font=`800 ${T.plaqueF}px ${T.num}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ff6a50';g.fillText('♥',x-28,y-4);g.fillStyle='#fff';g.fillText(e.hp,x+16,y-3);g.restore();}
function badges(e){if(e.alpha<.6)return;g.save();
  if(e.type==='k')plaque(e);else if(e.type==='u'){const x=e.x+e.dx,y=e.y+e.dy+e.base+6,off=e.side?33:37;gem(x-off,y,22,e.atk,...T.gem,T.rim);gem(x+off,y,22,e.hp,e.hp<C[e.id][4]?'#ff7a5a':'#e8604a','#45100a',T.rim);
    if(e.kw==='guard'){g.fillStyle='#cfe6ff';g.strokeStyle='#14263a';g.lineWidth=4;g.beginPath();g.moveTo(x-11,y-6);g.lineTo(x+11,y-6);g.lineTo(x+9,y+6);g.lineTo(x,y+16);g.lineTo(x-9,y+6);g.closePath();g.stroke();g.fill();}}
  else gem(e.x+52,e.y+e.base-6,21,e.hp,'#e8604a','#45100a',T.rim);
  g.restore();}
const motes=Array.from({length:46},(_,i)=>({x:rand(0,BW),y:i<24?rand(90,520):rand(700,1160),p:rand(0,TAU),v:rand(8,26),foe:i<24}));
const fog=Array.from({length:9},(_,i)=>({x:rand(-100,900),y:i<6?rand(40,420):rand(540,650),v:rand(8,22)*(i%2?1:-1),r:rand(150,280)}));
const petals=Array.from({length:38},()=>({x:rand(0,BW),y:rand(0,BH),v:rand(26,64),p:rand(0,TAU),r:rand(6,12),s:rand(.8,2.2)}));
function drift(t,dt){g.save();for(const m of petals){m.y+=m.v*dt;m.x+=(14+Math.sin(t*.9+m.p)*30)*dt;if(m.y>BH){m.y=-20;m.x=rand(-80,BW);}if(m.x>BW+20)m.x=-20;
    g.save();g.translate(m.x,m.y);g.rotate(t*m.s+m.p);g.scale(1,.25+.75*Math.abs(Math.sin(t*m.s*1.3+m.p)));g.globalAlpha=m.y<560?.3:.9;g.fillStyle=m.p>3?'#ffc2d6':'#ff9fc0';g.beginPath();g.moveTo(-m.r,0);g.quadraticCurveTo(-m.r*.2,-m.r*.9,m.r,-m.r*.25);g.lineTo(m.r*.6,0);g.lineTo(m.r,m.r*.25);g.quadraticCurveTo(-m.r*.2,m.r*.9,-m.r,0);g.fill();g.restore();}g.restore();}
// future samurai: slanted neon rain, and laser bolts drawn as glowing beams along their recent path
const drops=Array.from({length:70},()=>({x:rand(-200,BW),y:rand(-40,BH),v:rand(900,1300),l:rand(26,52),a:rand(.12,.3)}));
function rain(t,dt){g.save();g.globalCompositeOperation='lighter';g.strokeStyle='#bff6ff';g.lineWidth=2;g.beginPath();
  for(const d of drops){d.y+=d.v*dt;d.x+=d.v*dt*.18;if(d.y>BH){d.y=rand(-60,-10);d.x=rand(-200,BW);if(Math.random()<.5)splash.push({x:rand(40,BW-40),y:rand(700,1180),t:0});}g.moveTo(d.x,d.y);g.lineTo(d.x-d.l*.18,d.y-d.l);}
  g.globalAlpha=.22;g.stroke();
  for(let i=splash.length;i--;){const s=splash[i];s.t+=dt*3;if(s.t>1){splash.splice(i,1);continue;}g.globalAlpha=(1-s.t)*.35;g.beginPath();g.ellipse(s.x,s.y,4+s.t*14,(4+s.t*14)*.4,0,0,TAU);g.stroke();}g.restore();}
const splash=[];
function laser(p,t){const tr=p.trail,foe=p.kind==='orb',rock=p.kind==='rock',c=foe?T.orb:'#5ff3ff';g.globalCompositeOperation='lighter';
  if(tr.length>=4){const n=tr.length;g.lineCap='round';for(const[w,col,a]of[[rock?30:16,c,.35],[rock?14:7,c,.9],[rock?6:3,'#ffffff',1]]){g.globalAlpha=a;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(tr[0],tr[1]);for(let i=2;i<n;i+=2)g.lineTo(tr[i],tr[i+1]);g.stroke();}}
  g.globalAlpha=1;blob(g,c,p.x,p.y,rock?70:foe?42:26);blob(g,'#ffffff',p.x,p.y,rock?22:foe?14:8);}
let last=0;
function blade(L,w,q){const x=-L+2*L*q;g.beginPath();g.moveTo(-L,0);g.quadraticCurveTo((x-L)/2,-w,x,0);g.quadraticCurveTo((x-L)/2,w,-L,0);g.fill();}
function frame(ms){const t=ms/1000,real=Math.min(.05,t-last||.016),dt=STILL||paused()?0:real*pace(),quiet=calm();last=t;const{s,ox,oy,dpr,W,H}=view;replayStep(real);
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0c0a09';g.fillRect(0,0,W,H);
  if(back&&ox>1){g.globalAlpha=.35;g.drawImage(back,0,0,W,Math.max(H,W*BH/BW));g.globalAlpha=1;}
  shake*=Math.pow(.002,dt);if(quiet)shake=0;const jx=shake>.4?rand(-shake,shake):0,jy=shake>.4?rand(-shake,shake):0;
  g.setTransform(dpr*s,0,0,dpr*s,dpr*(ox+jx*s),dpr*(oy+jy*s));
  if(IMG.board)g.drawImage(IMG.board,0,0,BW,BH);
  g.save();g.globalCompositeOperation='lighter';
  const neon=T.lamp==='neon';
  for(let i=0;i<T.flames.length;i++){const[x,y,c]=T.flames[i],f=neon?(Math.sin(t*1.3+i*2)*.4+(Math.sin(t*37+i*11)>.97?-.8:0)):Math.sin(t*11+i*7)*.5+Math.sin(t*23+i*3)*.5;
    g.globalAlpha=.34+f*.08;blob(g,c||T.flame[0],x,y+8,82+f*7,66+f*5);g.globalAlpha=neon?.55+f*.1:.85;blob(g,T.flame[1],x,y-2+(neon?0:f*2),neon?16:13+f*2,neon?16:22+f*5);
    if(Math.random()<dt*(neon?1.5:5))emit(x,y-8,1,{a:-1.57,spread:.4,v0:25,v1:70,c:c?[c]:T.fire,r0:2,r1:4,l0:.6,l1:1.4});}
  for(let i=0;i<T.cracks.length;i++){g.globalAlpha=.14+.1*Math.sin(t*1.6+i*2);blob(g,T.foe,T.cracks[i][0],T.cracks[i][1],70,48);}
  for(let i=0;i<14;i++){const x=(i*131+t*14*(i%3+1))%BW,y=566+(i*37)%88,a=Math.sin(t*1.7+i*2.3);if(a>0&&!(x>135&&x<280)&&!(x>555&&x<705)){g.globalAlpha=a*.3;blob(g,T.water,x,y,30,3);}}
  g.restore();
  if(S){const list=[...all(0),...all(1),...ghosts.filter(e=>!all(e.side).includes(e))].sort((a,b)=>!!a.pose-!!b.pose||a.y-b.y); // whoever attacks is in front of everybody
    for(const e of list)marks(e,t);
    for(const q of empties()){const rx=q.kind==='u'?62:66;halo(q.x,q.y,rx,rx*.64,T.place[0],t+q.i*.4);g.save();g.globalAlpha=.7+.3*Math.sin(t*5+q.i);g.fillStyle=T.place[1];g.font="800 52px Georgia,serif";g.textAlign='center';g.textBaseline='middle';g.fillText('+',q.x,q.y);g.restore();
      if(Math.random()<dt*7)emit(q.x,q.y,1,{a:-1.57,spread:.1,v0:30,v1:70,c:T.holy,r0:3,r1:6,jx:50,jy:20,l0:.5,l1:1});}
    for(const e of list)shadow(e,t);
    for(const e of list){sprite(e,t,covers(e,list));if(e.flash>0)e.flash=Math.max(0,e.flash-dt*6);}
    for(const e of list)if(!ghosts.includes(e))badges(e);}
  g.save();g.globalCompositeOperation='lighter';
  for(const m of quiet||STILL?[]:T.ambient==='petals'?motes.filter(m=>m.foe):motes){m.y-=m.v*dt*(m.foe?.5:.35);const x=m.x+Math.sin(t*.7+m.p)*22;if(m.y<(m.foe?70:690))m.y=m.foe?520:1170;g.globalAlpha=.35+.35*Math.sin(t*2.4+m.p);blob(g,T.mote[m.foe?1:0],x,m.y,m.foe?8:6);}
  g.restore();
  g.save();for(const f of STILL?[]:fog){f.x+=f.v*dt;if(f.x>BW+250)f.x=-250;if(f.x<-250)f.x=BW+250;g.globalAlpha=.075;blob(g,T.fog,f.x,f.y,f.r,f.r*.34);}g.restore();
  if(T.ambient==='petals'&&!quiet&&!STILL)drift(t,dt);
  if(T.ambient==='rain'&&!quiet&&!STILL)rain(t,dt);
  for(const p of shots){g.save();if(T.shots==='laser'){laser(p,t);g.restore();continue;}g.translate(p.x,p.y);g.rotate(p.a);
    if(p.kind==='rock'){g.globalCompositeOperation='lighter';blob(g,'#ff8a1e',0,0,62);g.globalCompositeOperation='source-over';g.rotate(t*14);g.fillStyle='#3d332c';g.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU,r=24+(i%3)*5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();}
    else if(p.kind==='orb'){g.globalCompositeOperation='lighter';blob(g,'#6dffc0',0,0,42);blob(g,'#ffffff',0,0,15);}
    else{g.strokeStyle=p.kind==='bolt'?'#ffe9a8':'#e8d3a0';g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(-46,0);g.lineTo(8,0);g.stroke();g.fillStyle='#dfe8f2';g.beginPath();g.moveTo(24,0);g.lineTo(4,-9);g.lineTo(4,9);g.fill();g.fillStyle='#c2432d';g.beginPath();g.moveTo(-32,0);g.lineTo(-54,-10);g.lineTo(-46,0);g.lineTo(-54,10);g.fill();}
    g.restore();}
  for(let i=rings.length;i--;){const r=rings[i];r.t+=dt*(r.beam?1.2:2.6);if(r.t>=1){rings.splice(i,1);continue;}g.save();g.globalCompositeOperation='lighter';g.globalAlpha=(1-r.t)*(quiet?.25:1);
    if(r.beam){const[a,b,c,d]=r.beam;g.lineCap='round';for(const[w,col]of[[44,'#2fd0e0'],[18,'#9ff8ff'],[7,'#ffffff']]){g.strokeStyle=col;g.lineWidth=w*(1-r.t*.6);g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();}}
    else if(r.slash!==undefined&&T.slash==='blade'){g.translate(r.x,r.y);g.rotate(r.slash+1.05);const q=Math.min(1,r.t*3.2),L=230,f=1-r.t*r.t;g.globalCompositeOperation='source-over';g.fillStyle='#e0152a';g.globalAlpha=f*.9;blade(L*1.05,54*f,q);g.fillStyle='#ffffff';g.globalAlpha=f;blade(L,24*f,q);g.globalCompositeOperation='lighter';blob(g,'#ff9a90',0,0,110*(1-r.t));}
    else if(r.slash!==undefined&&T.slash==='plasma'){g.translate(r.x,r.y);g.rotate(r.slash+1.05);const q=Math.min(1,r.t*3.2),L=240,f=1-r.t*r.t;g.fillStyle='#2fd0e0';g.globalAlpha=f*.8;blade(L*1.08,62*f,q);g.fillStyle='#9ff8ff';g.globalAlpha=f;blade(L*1.02,30*f,q);g.fillStyle='#ffffff';blade(L,12*f,q);blob(g,'#5ff3ff',0,0,120*(1-r.t));}
    else if(r.slash!==undefined){g.translate(r.x,r.y);g.rotate(r.slash);g.strokeStyle='#fff6d8';g.lineCap='round';for(const k of[-1,1]){g.lineWidth=14*(1-r.t);g.beginPath();g.arc(-30,0,70+r.t*40+k*12,-1.1+r.t*.5,.3+r.t*1.2);g.stroke();}blob(g,'#ffd890',0,0,90*(1-r.t*.5));}
    else oval(r.x,r.y,r.r*(.3+r.t),r.r*(.3+r.t)*.6,r.c,12*(1-r.t));g.restore();}
  for(let i=parts.length;i--;){const p=parts[i];p.life+=dt;if(p.life>=p.max){parts.splice(i,1);continue;}const d=1-p.drag*dt;p.vx*=d;p.vy=p.vy*d+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const k=p.life/p.max,r=p.r+p.grow*k;
    g.globalCompositeOperation=p.add?'lighter':'source-over';g.globalAlpha=(1-k)*(p.add?1:.5);blob(g,p.c,p.x,p.y,r*1.6);}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  for(let i=texts.length;i--;){const x=texts[i];x.t+=dt;if(x.t>1.25){texts.splice(i,1);continue;}const pop=x.t<.14?1.7-x.t*5:1;g.save();g.globalAlpha=x.t>.85?(1.25-x.t)/.4:1;g.translate(x.x,x.y-x.t*55);g.scale(pop,pop);g.font=`800 ${x.size}px ${T.num}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=10;g.strokeStyle='#140804';g.strokeText(x.s,0,0);g.fillStyle=x.c;g.fillText(x.s,0,0);g.restore();}
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=vignette;g.fillRect(0,0,W,H);}

/* ---------- pointer ---------- */
cv.addEventListener('click',ev=>{if(!S)return;if(busy)return waiting();const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left-view.ox)/view.s,y=(ev.clientY-r.top-view.oy)/view.s;
  const slot=empties().find(q=>((x-q.x)/70)**2+((y-q.y)/58)**2<1);if(slot)return tapSlot(slot.kind,slot.i);
  const ents=[...all(0),...all(1)].sort((a,b)=>b.y-a.y);
  const base=ents.find(e=>((x-e.x)/(e.type==='k'?150:e.type==='b'?66:62))**2+((y-e.y)/(e.type==='k'?100:52))**2<1);
  const body=base||ents.find(e=>Math.abs(x-e.x)<e.w*.4&&y>e.y+e.foot-e.h&&y<e.y+Math.max(e.base,e.foot)+28);
  if(body)tapEnt(body);else if(sel){sel=null;hint(IDLE);ui();}});
new ResizeObserver(resize).observe($('stage'));
addEventListener('resize',resize); // battery saver changes the pixel density
$('end').onclick=()=>{if(!busy)order({end:1});};
$('buy').onclick=buy;
$('rplay').onclick=()=>{if(!R)return;if(R.over)return startReplay(R.code);R.playing=!R.playing;replayBar();};
for(const b of document.querySelectorAll('#rbar [data-x]'))b.onclick=()=>{if(R){R.speed=+b.dataset.x;replayBar();}};
$('rexit').onclick=exitReplay;
