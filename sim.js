/* The rules of the siege, without pictures: plain state, seeded chance, one order in, a list of events out.
   Runs in the page and in node (test/*.js). Any change of play raises RULES, VERSION and CODE: running sieges and replay codes
   of an older version are dropped. */
(function(root){'use strict';
// CODE is the replay prefix of this rules version; DT is the clock of a siege (it times orders and counts play time, no rule depends on it)
const RULES=3, VERSION='rules '+RULES, CODE='HM'+RULES, DT=.1;
// sieges and codes of rules 2 go on as before. Rules 3 (G.v>=3): the Ram triples only its printed attack, a broken crypt shakes the enemy base
// (COLLAPSE damage), and every siege has one trait of the enemy, taken from the seed and shown at the start.
const OLD=2, COLLAPSE=4, TRAITS={bones:'Iron bones',deep:'Deep crypts',mound:'Thick walls',early:'Early risers',hoard:'Grave hoard'}, TRAIT_KEYS=Object.keys(TRAITS);
// type u = soldier, b = building, s = spell; cost, attack, health, keyword
const CARDS={
 farm:['b',2,0,5],smithy:['b',3,0,6],chapel:['b',3,0,5],watchtower:['b',4,0,6],
 militia:['u',1,1,3,'guard'],archer:['u',2,2,2,'ranged'],knight:['u',3,3,4,'guard'],ram:['u',4,2,6,'siege'],paladin:['u',6,5,6,'guard'],
 volley:['s',3,0,0],blessing:['s',2,0,0],boulder:['s',4,0,0],
 skeleton:['u',1,1,2],ghoul:['u',2,2,3],wraith:['u',3,3,2,'ranged'],bonelord:['u',4,3,5,'guard'],troll:['u',6,5,7,'guard'],crypt:['b',2,0,5]};
const DECK=['farm','farm','smithy','chapel','watchtower','militia','militia','militia','archer','archer','archer','knight','knight','knight','ram','ram','paladin','volley','blessing','blessing','boulder'];
const FOE3={easy:16,normal:21,hard:21};            // rules 3: the enemy base is stronger on normal and hard
const HAND=5, DRAW=2, BUY=2, CHAPEL=2, TOWER=1, PALADIN=4, GOLD=7, KEEP=28;
// foe: life of the enemy base; gold: extra enemy gold a turn; cap: turns until the enemy gold stops growing; crypt: a new crypt every n turns
const LEVELS={easy:{foe:16,gold:0,cap:8,crypt:3},normal:{foe:16,gold:1,cap:8,crypt:3},hard:{foe:20,gold:2,cap:8,crypt:3}};

function rnd(G){let t=G.rng=(G.rng+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const pick=(G,l)=>l[rnd(G)*l.length|0];
function shuffled(G){const d=DECK.slice();for(let i=d.length;i>1;){const j=rnd(G)*i--|0;[d[i],d[j]]=[d[j],d[i]];}return d;}
const all=(G,s)=>[...G.p[s].u,...G.p[s].b,G.p[s].k].filter(Boolean);
const find=(G,n)=>[...all(G,0),...all(G,1)].find(e=>e.n===n);
function targets(G,s){const g=G.p[s].u.filter(u=>u&&u.kw==='guard');return g.length?g:all(G,s);}
const farms=G=>G.p[0].b.filter(b=>b&&b.id==='farm').length;
const cap=G=>G.p[0].max+farms(G);
const buyCost=G=>BUY+G.bought; // each further card bought in the same turn costs one more
const canBuy=G=>!G.over&&G.p[0].hand.length<HAND&&G.p[0].gold>=buyCost(G);

function make(G,side,id,slot){const c=CARDS[id]||['k',0,0,0];return{n:++G.n,id,side,type:c[0],slot,atk:c[2],hp:c[3],kw:c[4]||'',ready:false};}
function put(G,ev,side,id,slot,quiet){const e=make(G,side,id,slot),p=G.p[side];if(e.type==='u'&&p.b.some(b=>b&&b.id==='smithy'))e.atk++;
  if(G.trait==='bones'&&id==='skeleton')e.hp++;if(G.trait==='deep'&&id==='crypt')e.hp+=3;
  (e.type==='u'?p.u:p.b)[slot]=e;ev.push({t:'spawn',e:{...e},quiet:!!quiet});return e;}
function hurt(G,e,n){if(e.hp<=0)return;e.hp=Math.max(0,e.hp-n);if(e.hp)return;
  if(e.type==='k')G.over=e.side?1:-1;else{const p=G.p[e.side];(e.type==='u'?p.u:p.b)[e.slot]=null;}}
function heal(G,ev,by,n){const k=G.p[0].k,g=Math.min(n,k.max-k.hp);if(g>0){k.hp+=g;ev.push({t:'heal',n:k.n,by:by&&by.n,k:g});}}
function draw(G,ev){const p=G.p[0];if(p.hand.length>=HAND)return;if(!p.deck.length)p.deck=shuffled(G);const id=p.deck.shift();p.hand.push(id);ev.push({t:'draw',id});}
// a crypt that falls takes a piece of the enemy base with it
function collapse(G,ev,e){if(G.v<3||G.over||!e||e.side!==1||e.type!=='b'||e.hp>0)return;const k=G.p[1].k;ev.push({t:'collapse',a:e.n,d:k.n,dmg:COLLAPSE});hurt(G,k,COLLAPSE);}
const power=(G,a,d)=>a.kw!=='siege'||d.type==='u'?a.atk:G.v<3?a.atk*3:a.atk+2*CARDS[a.id][2];
function strike(G,ev,a,d){a.ready=false;const dmg=power(G,a,d),back=d.type==='u'&&a.kw!=='ranged'?d.atk:0;
  ev.push({t:'hit',a:a.n,d:d.n,dmg,back});hurt(G,d,dmg);if(back)hurt(G,a,back);collapse(G,ev,d);}

function newGame(o={}){const wanted=o.difficulty||o.level,level=LEVELS[wanted]?wanted:'normal',seed=(o.seed===undefined?Math.random()*2**32:o.seed)>>>0;
  const G={v:o.rules===OLD?OLD:RULES,level,seed,rng:seed|0,t:0,turn:0,over:0,n:0,bought:0,p:[],log:[]};
  for(const s of[0,1]){const k=make(G,s,s?'barrow':'keep',0);k.hp=k.max=s?LEVELS[level].foe:KEEP;G.p.push({u:Array(5).fill(null),b:Array(4).fill(null),k,gold:0,max:0,hand:[],deck:[]});}
  if(G.v>=3){const b=G.p[1].k;b.hp=b.max=FOE3[level];G.trait=TRAIT_KEYS[seed%TRAIT_KEYS.length];if(G.trait==='mound'){const k=G.p[1].k;k.hp=k.max+=3;}}
  // first hand: three different cards by chance, at least one soldier for the first turn or the farm, nothing dearer than four
  const p=G.p[0];p.deck=shuffled(G);
  const take=ok=>{const i=p.deck.findIndex(id=>ok(id)&&!p.hand.includes(id));p.hand.push(p.deck.splice(i,1)[0]);};
  take(id=>CARDS[id][0]==='u'&&CARDS[id][1]<=2);take(id=>CARDS[id][0]!=='s'&&CARDS[id][1]<=3);take(id=>CARDS[id][1]<=4);
  const ev=[];put(G,ev,1,'crypt',1,true);put(G,ev,1,pick(G,['skeleton','skeleton','ghoul']),1+(rnd(G)*3|0),true);
  if(G.trait==='early')put(G,ev,1,'skeleton',G.p[1].u.findIndex((u,i)=>!u&&i>0),true);
  G.start=begin(G);return G;}

function begin(G){const p=G.p[0],ev=[];G.turn++;G.bought=0;p.max=Math.min(GOLD,G.turn+1);p.gold=cap(G);for(const u of p.u)if(u)u.ready=true;ev.push({t:'turn',turn:G.turn});
  for(const b of p.b.slice())if(b&&!G.over){if(b.id==='farm')ev.push({t:'farm',n:b.n});if(b.id==='chapel')heal(G,ev,b,CHAPEL);
    if(b.id==='watchtower'){const f=G.p[1].u.filter(Boolean),d=f.length?pick(G,f):G.p[1].k;ev.push({t:'shot',a:b.n,d:d.n,dmg:TOWER});hurt(G,d,TOWER);}}
  if(G.turn>1&&!G.over)for(let i=0;i<(G.turn>2?DRAW:1);i++)draw(G,ev);
  if(G.over)ev.push({t:'over',won:true});return ev;}

function foe(G,ev){const f=G.p[1],L=LEVELS[G.level];ev.push({t:'foe'});f.max=Math.min(L.cap,f.max+1);let g=G.turn<3?1:f.max-1+L.gold;
  for(const u of f.u)if(u)u.ready=true;
  if(G.turn%L.crypt===0&&f.b.includes(null)){put(G,ev,1,'crypt',f.b.indexOf(null));g--;}
  if(f.b.filter(Boolean).length>1)g++;if(G.trait==='hoard'&&G.turn%3===0)g++;
  for(let n=0;n<3;n++){const free=[2,1,3,0,4].find(i=>!f.u[i]),opts=['troll','bonelord','wraith','ghoul','skeleton'].filter(id=>CARDS[id][1]<=g);if(free===undefined||!opts.length)break;
    const id=opts[rnd(G)<.7?0:rnd(G)*opts.length|0];g-=CARDS[id][1];put(G,ev,1,id,free);}
  for(const a of f.u.slice()){if(!a||!a.ready||a.hp<=0||G.over)continue;const ts=targets(G,0),k=G.p[0].k;
    const good=ts.find(d=>d.type==='u'&&a.atk>=d.hp&&(d.atk<a.hp||a.kw==='ranged'));
    strike(G,ev,a,good||(ts.includes(k)?(rnd(G)<.75?k:pick(G,ts)):ts[0]));}
  if(G.over)ev.push({t:'over',won:false});}

const fits=(G,id,e)=>id==='blessing'?e.side===0&&e.type==='u':id==='volley'?e.side===1:e.side===1;
/* orders: {play:hand index,slot} | {play:hand index,at:entity} | {hit:own soldier,at:foe} | {buy:1} | {end:1}. Returns the events, or null when the rules forbid it. */
function apply(G,o,slot=0){if(!o||slot!==0||G.over)return null;const p=G.p[0],ev=[];
  if(o.give){G.over=-1;return[{t:'over',won:false}];}
  if(o.end){foe(G,ev);if(!G.over)ev.push(...begin(G));return ev;}
  if(o.buy){if(!canBuy(G))return null;p.gold-=buyCost(G);G.bought++;draw(G,ev);return ev;}
  if(o.play!==undefined){const id=p.hand[o.play],c=CARDS[id];if(!c||c[1]>p.gold)return null;
    if(c[0]==='s'){const t=find(G,o.at);if(!t||!fits(G,id,t))return null;p.gold-=c[1];p.hand.splice(o.play,1);
      const list=id==='volley'?[...G.p[1].u.filter(Boolean),G.p[1].k]:[t];ev.push({t:'cast',id,at:t.n,list:list.map(e=>e.n)});
      if(id==='volley')for(const e of list)hurt(G,e,1);if(id==='boulder'){hurt(G,t,5);collapse(G,ev,t);}if(id==='blessing'){t.atk+=2;t.hp+=2;}
    }else{const row=c[0]==='u'?p.u:p.b;if(!(o.slot in row)||row[o.slot])return null;p.gold-=c[1];p.hand.splice(o.play,1);const e=put(G,ev,0,id,o.slot);if(id==='paladin')heal(G,ev,e,PALADIN);}}
  else{const a=p.u.find(u=>u&&u.n===o.hit),d=find(G,o.at);if(!a||!a.ready||!d||!targets(G,1).includes(d))return null;strike(G,ev,a,d);}
  if(G.over)ev.push({t:'over',won:G.over>0});return ev;}

/* the only way the player changes the siege: apply the order and write it down for the replay */
function act(G,o,slot=0){const ev=apply(G,o,slot);if(ev&&G.log)G.log.push([G.t,slot,{...o}]);return ev;}
function tick(G){if(!G.over)G.t++;}
// a generator of its own from a seed, the same numbers the siege draws
function mulberry32(seed){const H={rng:seed|0};return()=>rnd(H);}

/* score for the leaderboard: a win beats any loss; an earlier turn beats more life; harder levels count more. A loss counts the damage done. */
const WEIGHT={easy:1,normal:2,hard:3};
function score(G){const[m,f]=G.p;return(G.over>0?1000+Math.max(0,60-G.turn)*30+m.k.hp:(f.k.max-f.k.hp)*10)*WEIGHT[G.level];}
function hash(G){const s=JSON.stringify([G.v,G.level,G.rng,G.t,G.turn,G.over,G.n,G.bought,G.p]);let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);return h>>>0;}

/* ---------- replay code: HM2.<level>.<seed36>.<name>.<end tick36>.<orders>, orders "<ticks since the last one, 36>:<order>" joined by "_" ----------
   e end turn, b buy a card, p<card>,<place> build or call, c<card>,<target> cast, h<soldier>,<target> attack */
const b36=n=>n.toString(36);
function encOrder(a){return a.end?'e':a.give?'g':a.buy?'b':a.hit!==undefined?'h'+b36(a.hit)+','+b36(a.at):a.at!==undefined?'c'+b36(a.play)+','+b36(a.at):'p'+b36(a.play)+','+b36(a.slot);}
function decOrder(t){if(t==='g')return{give:1};if(t==='e')return{end:1};if(t==='b')return{buy:1};const m=/^([hcp])([0-9a-z]{1,4}),([0-9a-z]{1,4})$/.exec(t);if(!m)return null;const x=parseInt(m[2],36),y=parseInt(m[3],36);
  return m[1]==='h'?{hit:x,at:y}:m[1]==='c'?{play:x,at:y}:{play:x,slot:y};}
function encodeReplay(G,name){if(!G.log)return'';const nm=encodeURIComponent(String(name||'').slice(0,12)).replace(/\./g,'%2E');let last=0;
  const moves=G.log.map(([t,,a])=>{const d=t-last;last=t;return b36(d)+':'+encOrder(a);});
  return['HM'+G.v,G.level[0],b36(G.seed),nm,b36(G.t),moves.join('_')].join('.');}
const OTHERS={CS:['conquering-settlers','Conquering Settlers'],ST:['col-strat','Col Strat'],SC:['castle-storm','Castle Storm'],SK:['card-skirmish','Card Skirmish'],CU:['cultivation-secrets','Cultivation Secrets']};
function decodeReplayWhy(code){const s=String(code==null?'':code).replace(/\s/g,''),pre=/^([A-Z]{2,3})(\d+)\./.exec(s),bad={err:'This code is damaged or incomplete.'};
  if(!pre)return{err:'This is not a replay code.'};
  if(pre[1]!=='HM'){const o=OTHERS[pre[1]];return o?{err:`This is a ${o[1]} code. It only plays in ${o[1]}.`,href:`../${o[0]}/`,hrefText:'Open '+o[1]}:{err:'This code is from another game.'};}
  if(+pre[2]!==OLD&&+pre[2]!==RULES)return{err:`This code is from other rules (${pre[1]+pre[2]}). This game plays HM${OLD} and ${CODE} codes.`};
  const f=s.split('.');if(f.length!==6||s.length>30000)return bad;
  const level=Object.keys(LEVELS).find(l=>l[0]===f[1]),seed=parseInt(f[2],36),end=parseInt(f[4],36);if(!level||!(seed>=0&&seed<2**32)||!(end>=0&&end<1e9))return bad;
  let name,t=0;try{name=decodeURIComponent(f[3]).slice(0,12);}catch{return bad;}
  const acts=[];for(const m of f[5]?f[5].split('_'):[]){const[d,o,more]=m.split(':'),a=decOrder(o||''),n=parseInt(d,36);if(!a||more!==undefined||!(n>=0))return bad;acts.push([t+=n,0,a]);}
  return t>end?bad:{rp:{rules:+pre[2],level,seed,name,end,acts}};}
const decodeReplay=code=>decodeReplayWhy(code).rp||null;
function newReplay(rp){return{g:newGame({seed:rp.seed,difficulty:rp.level,rules:rp.rules}),rp,i:0,bad:false};}
// one tick of playback: give the orders that are due, then the clock moves on as in play. Returns what happened.
function replayTick(r){const ev=[],{acts}=r.rp;while(r.i<acts.length&&acts[r.i][0]<=r.g.t){const e=act(r.g,acts[r.i][2],acts[r.i][1]);if(!e){r.bad=true;r.i=acts.length;break;}r.i++;ev.push(...e);}tick(r.g);return ev;}

const save=G=>JSON.stringify({...G,start:undefined});
// sieges kept by an earlier page have no list of orders and no clock: they go on, only without a replay
function load(s){try{const G=JSON.parse(s);if(!(G&&(G.v===OLD||G.v===RULES)&&LEVELS[G.level]&&G.p.length===2&&!G.over))return null;if(G.t===undefined)G.t=0;return G;}catch{return null;}}
const Sim={VERSION,CODE,RULES,TRAITS,COLLAPSE,power,DT,CARDS,DECK,LEVELS,WEIGHT,HAND,newGame,create:newGame,tick,act,apply,targets,all,find,fits,cap,buyCost,canBuy,score,hash,mulberry32,
  encodeReplay,decodeReplay,decodeReplayWhy,newReplay,replayTick,save,load};
if(typeof module!=='undefined')module.exports=Sim;else root.Sim=Sim;
})(typeof globalThis!=='undefined'?globalThis:this);
