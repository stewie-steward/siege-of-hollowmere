// The rules of the siege. node test/rules.js
'use strict';
const S=require('../sim.js'),{make,play}=require('./bots.js'),as=require('assert'),bots=make(S);let n=0;
const t=(name,f)=>{f();n++;console.log('ok  '+name);};
const board=(own=[],foes=[],o={})=>{const G=S.create({seed:5,...o});for(const[s,l]of[[0,own],[1,foes]]){G.p[s].u=Array(5).fill(null);l.forEach((id,i)=>{const c=S.CARDS[id];G.p[s].u[i]={n:++G.n,id,side:s,type:'u',slot:i,atk:c[2],hp:c[3],kw:c[4]||'',ready:!s};});}return G;};
const run=(l,seed,see)=>play(S,bots['looks one order ahead'],{level:l,seed},see);
t('same seed, same siege',()=>as.equal(S.save(run('normal',9)),S.save(run('normal',9))));
t('first hands differ and always hold a cheap soldier',()=>{const h=new Set();for(let i=0;i<300;i++){const G=S.create({seed:i}),p=G.p[0];h.add(p.hand.slice().sort().join());as.equal(p.hand.length,3);as.equal(new Set(p.hand).size,3);as(p.hand.some(id=>S.CARDS[id][0]==='u'&&S.CARDS[id][1]<=2));as(p.hand.every(id=>S.CARDS[id][1]<=4));as.equal(p.deck.length+3,S.DECK.length);}as(h.size>30);});
t('one card on turn 2, two from turn 3 on, never more than five',()=>{const G=S.create({seed:1}),l=[];for(let i=0;i<4;i++){S.act(G,{end:1});l.push(G.p[0].hand.length);}as.deepEqual(l,[4,5,5,5]);});
t('a card costs 2 gold, the next one 3, and 2 again next turn',()=>{const G=S.create({seed:1}),p=G.p[0];p.hand=[];p.gold=6;as(S.act(G,{buy:1}));as.equal(p.gold,4);as(S.act(G,{buy:1}));as.equal(p.gold,1);as.equal(S.act(G,{buy:1}),null);as.equal(p.hand.length,2);S.act(G,{end:1});as.equal(S.buyCost(G),2);});
t('no card for a full hand',()=>{const G=S.create({seed:1}),p=G.p[0];p.hand=Array(5).fill('ram');p.gold=9;as.equal(S.act(G,{buy:1}),null);as.equal(p.gold,9);});
t('a shield must be struck first',()=>{const G=board(['knight'],['ghoul','bonelord']),[a]=G.p[0].u,[g,b]=G.p[1].u;as.equal(S.act(G,{hit:a.n,at:g.n}),null);as.equal(S.act(G,{hit:a.n,at:G.p[1].k.n}),null);as(S.act(G,{hit:a.n,at:b.n}));as.equal(b.hp,2);as.equal(a.hp,1);as.equal(S.act(G,{hit:a.n,at:b.n}),null,'only once a turn');});
t('longbow takes no blow back, ram hits buildings three times as hard',()=>{const G=board(['archer','ram'],[]),k=G.p[1].k;S.act(G,{hit:G.p[0].u[1].n,at:k.n});as.equal(k.hp,k.max-6);const H=board(['archer'],['troll']);S.act(H,{hit:H.p[0].u[0].n,at:H.p[1].u[0].n});as.equal(H.p[0].u[0].hp,2);});
t('new soldiers rest, spells keep to their targets, wrong orders change nothing',()=>{const G=board(['knight'],['ghoul']),p=G.p[0];p.hand=['militia','blessing','boulder'];p.gold=9;const s=S.save(G);
 for(const o of[{play:0,slot:0},{play:0,slot:7},{play:1,at:G.p[1].u[0].n},{play:2,at:p.u[0].n},{play:9,slot:1},{hit:99,at:1},{}])as.equal(S.act(G,o),null);as.equal(S.save(G),s);
 S.act(G,{play:0,slot:2});as.equal(S.act(G,{hit:p.u[2].n,at:G.p[1].u[0].n}),null);S.act(G,{play:0,at:p.u[0].n});as.equal(p.u[0].atk,5);});
t('saving in the middle changes nothing; old versions are refused',()=>{const G=S.create({seed:3});S.act(G,{end:1});const H=S.load(S.save(G));for(let i=0;i<3;i++){S.act(G,{end:1});S.act(H,{end:1});}as.equal(S.save(G),S.save(H));as.equal(S.load(S.save({...G,v:1})),null);as.equal(S.load('x'),null);as.equal(S.load(null),null);});
t('every siege ends, numbers stay whole, gold is never owed',()=>{for(const l of Object.keys(S.LEVELS))for(let i=0;i<40;i++){const G=run(l,i);as(G.over);as(G.p[0].gold>=0);for(const s of[0,1])for(const e of S.all(G,s))as(Number.isInteger(e.hp)&&e.hp>=0);}});
t('balance: enough cards, both plans work, levels differ',()=>{const N=300,w={};for(const l of Object.keys(S.LEVELS))for(const b of['base first','soldiers first']){let won=0,h=0,g=0,c=0,d=0;for(let i=0;i<N;i++){const G=play(S,bots[b],{level:l,seed:i*31},(t,H,g_,o)=>{if(t>4&&t<11){h+=H;c++;if(!o){g+=g_;d++;}}});won+=G.over>0;}w[l+b]=won/N;as(h/c>=2);as(g/d<3);}
 as(Math.abs(w['normalbase first']-w['normalsoldiers first'])<.15);for(const b of['base first','soldiers first']){as(w['normal'+b]>.45&&w['normal'+b]<.77);as(w['easy'+b]>w['normal'+b]+.1&&w['normal'+b]>w['hard'+b]+.1);}});
t('a replay code rebuilds the siege bit for bit, on every level',()=>{for(const l of Object.keys(S.LEVELS))for(let i=0;i<8;i++){const G=S.newGame({difficulty:l,seed:i*977+3});
  while(!G.over&&G.turn<60){bots['thinks a little'](G);for(let k=0;k<i*3+1;k++)S.tick(G);if(!G.over)S.act(G,{end:1});}
  const code=S.encodeReplay(G,'A. b_c'),rp=S.decodeReplay(code);as(!/\s/.test(code));as(rp,code);as.equal(rp.name,'A. b_c');as.equal(rp.level,l);
  const r=S.newReplay(rp);for(let k=0;k<20000&&!r.g.over;k++)S.replayTick(r);as(!r.bad);as.equal(S.hash(r.g),S.hash(G));as.equal(S.score(r.g),S.score(G));}});
t('damaged and foreign codes are refused without throwing',()=>{for(const c of['',null,'x','HM2.','HM2.n.1.a.1.zz','HM2.n.1.%.1.','HM2.q.1.a.1.','HM2.n.1.a.0.1:e','HM1.n.1.a.1.'])as.equal(S.decodeReplay(c),null,String(c));
 as(/Castle Storm/.test(S.decodeReplayWhy('SC7.abc').err));as.equal(S.decodeReplayWhy('ST3.x').href,'../col-strat/');
 const r=S.newReplay(S.decodeReplay('HM2.n.1.a.0.0:p9,0'));S.replayTick(r);as(r.bad);});
t('score: a win beats a loss, an earlier turn beats more life, hard counts more',()=>{const G=S.newGame({seed:1}),set=(over,turn,life,foe,level='normal')=>{Object.assign(G,{over,turn,level});G.p[0].k.hp=life;G.p[1].k.hp=foe;return S.score(G);};
 as(set(1,30,1,0)>set(-1,30,0,1));as(set(1,8,1,0)>set(1,9,28,0));as(set(1,8,9,0)>set(1,8,8,0));as(set(1,8,9,0,'hard')>set(1,8,9,0));});
t('a siege kept without a list of orders still goes on',()=>{const G=S.create({seed:3}),old=JSON.parse(S.save(G));delete old.log;delete old.t;const H=S.load(JSON.stringify(old));as(H);as(S.act(H,{end:1}));as.equal(S.encodeReplay(H,'x'),'');});
t('rules 2 sieges and codes still play; the enemy of a rules 2 siege has no trait',()=>{for(let i=0;i<10;i++){const G=play(S,bots['base first'],{level:'normal',seed:i*13+1,rules:2});as.equal(G.v,2);as(!G.trait);as.equal(G.p[1].k.max,16);const code=S.encodeReplay(G,'o');as(/^HM2\./.test(code));const r=S.newReplay(S.decodeReplay(code));for(let k=0;k<20000&&!r.g.over;k++)S.replayTick(r);as(!r.bad);as.equal(S.hash(r.g),S.hash(G));}
 const G=S.create({seed:3,rules:2});as(S.load(S.save(G)));});
t('every siege shows one of five traits, by its seed',()=>{as.equal(new Set([0,1,2,3,4].map(i=>S.create({seed:i}).trait)).size,5);const G=S.create({seed:2});as.equal(G.trait,'mound');as.equal(G.p[1].k.max,24);});
t('a broken crypt takes 4 life from the enemy base',()=>{const G=board(['troll'],[]),k=G.p[1].k,c=G.p[1].b.find(Boolean),h=k.hp;c.hp=1;G.p[0].u[0].ready=true;const ev=S.act(G,{hit:G.p[0].u[0].n,at:c.n});as(ev.some(e=>e.t==='collapse'));as.equal(k.hp,h-4);});
t('the ram triples only its printed attack',()=>{const G=board(['ram'],[]),a=G.p[0].u[0];a.atk+=4;a.ready=true;as.equal(S.power(G,a,G.p[1].k),10);});
t('giving up ends the siege as lost and is in the code',()=>{const G=S.newGame({seed:4});S.act(G,{end:1});const ev=S.act(G,{give:1});as.equal(G.over,-1);as(ev.some(e=>e.t==='over'&&!e.won));const r=S.newReplay(S.decodeReplay(S.encodeReplay(G,'x')));for(let k=0;k<2000&&!r.g.over;k++)S.replayTick(r);as(!r.bad);as.equal(r.g.over,-1);});
console.log(n+' tests passed');
