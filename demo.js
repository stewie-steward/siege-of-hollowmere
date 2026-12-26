/* Look at the pictures without playing: ?demo is the asset sheet, ?demo=scene (&theme=<id>) one frozen moment for screenshots.
   Loaded only for these links; it draws with the game's own functions and writes nothing on the device. */
'use strict';
(function(){
const params=new URLSearchParams(location.search), STAMP=2; // the frozen second
const theme=THEMES[params.get('theme')]?params.get('theme'):ART;

// one siege with something of everything on the field
function stage(){G=Sim.newGame({seed:7,difficulty:'normal'});
  const put=(side,id,slot,more)=>{const[type,,atk,hp,kw]=Sim.CARDS[id];const p=G.p[side];(type==='u'?p.u:p.b)[slot]={n:++G.n,id,side,type,slot,atk,hp,kw:kw||'',ready:false,...more};};
  for(const p of G.p){p.u.fill(null);p.b.fill(null);}
  put(0,'militia',0);put(0,'knight',1);put(0,'archer',2);put(0,'paladin',3);put(0,'ram',4);put(0,'farm',0);put(0,'smithy',1);put(0,'chapel',2);put(0,'watchtower',3);
  put(1,'skeleton',0);put(1,'ghoul',1);put(1,'bonelord',2);put(1,'wraith',3);put(1,'troll',4);put(1,'crypt',1);put(1,'crypt',2);
  G.p[0].k.hp=21;G.p[1].k.hp=11;G.turn=7;G.p[0].hand=['militia','archer','volley','boulder','farm'];G.p[0].gold=5;
  paint();for(const e of[...all(0),...all(1)])e.phase=0;busy=false;hint('');ui();}

$('gear').hidden=true;
if(DEMO==='scene'){
  stage();STILL=true;
  use(theme).then(()=>{stage();S.p[0].u[1].pose='cut';S.p[0].u[2].pose='loose';document.body.dataset.demo='ready';});
  const loop=()=>{frame(STAMP*1000);GameUI.raf(loop);};GameUI.raf(loop);
  return;
}

/* ---------- the asset sheet ---------- */
const sheet=document.createElement('div');sheet.id='sheet';document.body.append(sheet);
const style=document.createElement('style');style.textContent=`
#sheet{position:fixed;inset:0;z-index:20;overflow-y:auto;touch-action:pan-y;background:var(--bg);color:var(--ink);padding:calc(env(safe-area-inset-top,0px) + 10px) 10px 30px}
#sheet h2{font:700 15px var(--display);margin:18px 0 6px}
#sheet .row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}
#sheet figure{margin:0;text-align:center;font-size:12px}
#sheet canvas,#sheet img{display:block;max-width:100%}
#sheet button[aria-pressed=true]{outline:2px solid var(--gold)}
#sheet .miss{display:grid;place-items:center;width:90px;height:90px;border:2px dashed #ff5a5a;color:#ff8a8a;font-size:11px}
#sheet .card{transform:none}
#back{position:fixed;right:10px;bottom:10px;z-index:21}`;
document.head.append(style);
const add=(parent,tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;parent.append(e);return e;};
const section=t=>{add(sheet,'h2',t);const r=add(sheet,'div');r.className='row';return r;};
const figure=(row,name)=>{const f=add(row,'figure');add(f,'figcaption',name);return f;};
const missing=(f,n)=>{const d=add(f,'div','missing '+n);d.className='miss';f.prepend(d);};
let moving=[],playing=false;
const nameOf=id=>C[id]?C[id][0]:id;

// one piece on the board's own ground, at the size it has in the game
function cell(row,id,side,pose,label){const type=id==='keep'||id==='barrow'?'k':Sim.CARDS[id][0];
  const f=figure(row,label||nameOf(id));if(!IMG['s_'+id])return missing(f,'s_'+id);
  const e=make(id,side,type,type==='k'?0:type==='u'?2:1,{n:0,max:Sim.CARDS[id]?Sim.CARDS[id][3]:28,hp:Sim.CARDS[id]?Sim.CARDS[id][3]:28,phase:0});e.pose=pose;
  const k=view.s,dpr=view.dpr,wide=Math.max(e.w*1.15,150),up=e.h+40,down=Math.max(e.base,e.foot)+40;
  const c=document.createElement('canvas');c.width=wide*k*dpr;c.height=(up+down)*k*dpr;c.style.width=wide*k+'px';f.prepend(c);
  const draw=()=>{const main=g;g=c.getContext('2d');g.setTransform(dpr*k,0,0,dpr*k,dpr*k*(wide/2-e.x),dpr*k*(up-e.y));g.drawImage(IMG.board,0,0,BW,BH);shadow(e,STAMP);sprite(e,STAMP);badges(e);g=main;};
  draw();return{e,draw};}

function build(){moving=[];sheet.textContent='';
  const bar=add(sheet,'div');bar.className='row';
  for(const v of Object.keys(THEMES)){const b=add(bar,'button',THEMES[v].label);b.setAttribute('aria-pressed',v===ART);b.onclick=()=>use(v).then(build);}
  const fx=add(bar,'button','Play the effects');fx.onclick=effects;
  add(bar,'button','Demo scene').onclick=()=>{location.search=`?demo=scene&theme=${ART}`;};
  const ids=Object.keys(SIZE),kind=id=>id==='keep'||id==='barrow'?'b':Sim.CARDS[id][0],foe=id=>id==='barrow'||!PLAYER_CARDS.includes(id)&&id!=='keep';
  let row=section('Your soldiers');for(const id of ids)if(!foe(id)&&kind(id)==='u')cell(row,id,0);
  row=section('Enemy soldiers');for(const id of ids)if(foe(id)&&kind(id)==='u')cell(row,id,1);
  row=section('Buildings');for(const id of ids)if(kind(id)==='b')cell(row,id,foe(id)?1:0);
  row=section('Poses in motion');
  for(const[id,m]of Object.entries(POSES[ART]||{})){if(!IMG['a_'+id]){missing(figure(row,nameOf(id)),'a_'+id);continue;}const c=cell(row,id,PLAYER_CARDS.includes(id)?0:1,'idle',nameOf(id));if(c)moving.push({...c,poses:Object.keys(m.f),i:0});}
  if(!Object.keys(POSES[ART]||{}).length)add(row,'p','This theme has standing pictures only.');
  row=section('Cards');
  for(const id of PLAYER_CARDS){const f=figure(row,'');if(!IMG['c_'+id]){missing(f,'c_'+id);continue;}const b=cardButton(id);b.style.setProperty('--ch','150px');b.style.setProperty('--cw','100px');f.prepend(b);}
  row=section('Backgrounds');
  for(const n of['board','wood','title']){const i=new Image();i.width=140;const f=figure(row,n);i.onerror=()=>{i.remove();missing(f,n);};i.src=`img/${T.dir}${n}.webp`;f.prepend(i);}
  add(sheet,'p','The siege has one light: there is no night or weather variant beyond what each theme draws on the field.');}

// every effect, on the real field
async function effects(){if(playing)return;playing=true;sheet.hidden=true;const back=add(document.body,'button','Back to the sheet');back.id='back';
  let left=false;back.onclick=()=>{left=true;};stage();
  const unit=(s,i)=>S.p[s].u[i];
  const steps=[()=>attack(unit(0,1),unit(1,1),1),()=>attack(unit(0,2),unit(1,0),1),()=>attack(unit(1,3),unit(0,0),1),()=>cast(0,'blessing',unit(0,0)),
    ()=>cast(0,'volley',null,[...S.p[1].u.filter(Boolean),S.p[1].k]),()=>cast(0,'boulder',unit(1,4)),async()=>{heal(S.p[0].k,4);},async()=>{banner(T.foeTurn,1);},()=>collapse(S.p[1].k)];
  for(const s of steps){if(left)break;await s();await wait(700);}
  while(!left)await new Promise(r=>setTimeout(r,200));back.remove();sheet.hidden=false;playing=false;}

stage();
use(theme).then(()=>{stage();build();document.body.dataset.demo='ready';
  setInterval(()=>{if(sheet.hidden)return;for(const m of moving){m.i=(m.i+1)%m.poses.length;m.e.pose=m.poses[m.i];m.draw();}},450);});
const loop=ms=>{frame(ms);GameUI.raf(loop);};GameUI.raf(loop);
})();
