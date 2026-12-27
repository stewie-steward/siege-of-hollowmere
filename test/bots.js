// Simple plans that play whole sieges; used by balance.js and rules.js.
'use strict';
const best=(l,f)=>l.reduce((a,b)=>f(b)>f(a)?b:a);
function make(S){const C=S.CARDS;
 function spend(G,order,buy){for(;;){if(G.over)return;const p=G.p[0];
  const c=p.hand.map((id,i)=>({id,i,c:C[id]})).filter(x=>x.c[1]<=p.gold&&(x.c[0]==='u'?p.u.includes(null):x.c[0]==='b'?p.b.includes(null):x.id==='blessing'?p.u.some(Boolean):x.id==='boulder'?G.p[1].u.some(Boolean):true)&&order(x,G)>=0);
  if(!c.length){if(buy&&S.canBuy(G)){S.act(G,{buy:1});continue;}return;}
  const x=best(c,q=>order(q,G));
  if(x.c[0]==='s'){const t=x.id==='blessing'?best(p.u.filter(Boolean),u=>(u.id==='ram'?100:0)+(u.ready?10:0)+u.atk):x.id==='boulder'?best(G.p[1].u.filter(Boolean),u=>u.atk+u.hp):G.p[1].k;S.act(G,{play:x.i,at:t.n});}
  else S.act(G,{play:x.i,slot:(x.c[0]==='u'?p.u:p.b).indexOf(null)});}}
 function hit(G,pref){for(const a of G.p[0].u.slice()){if(!a||!a.ready||G.over||a.hp<=0)continue;S.act(G,{hit:a.n,at:best(S.targets(G,1),d=>pref(a,d,G)).n});}}
 const dmg=(a,d)=>a.kw==='siege'&&d.type!=='u'?a.atk+2*C[a.id][2]:a.atk;
 const base=(a,d)=>d.type==='k'?9:d.type==='u'?5:1, foes=(a,d)=>d.type==='u'?(a.atk>=d.hp?20+d.atk:10):d.type==='k'?9:1;
 // thinks a little: finishes the base when it can, takes good trades, otherwise strikes the base; buildings early, shields when the wall is open
 const wise=(a,d,G)=>{const sum=G.p[0].u.filter(u=>u&&u.ready).reduce((s,u)=>s+dmg(u,G.p[1].k),0);if(d.type==='k')return sum>=d.hp?99:a.kw==='siege'?30:9;if(d.type==='b')return 1;
   const kills=a.atk>=d.hp,safe=a.kw==='ranged'||d.atk<a.hp;return kills&&safe?20+d.atk:kills?10+d.atk-a.atk:3;};
 const plan=(x,G)=>x.c[0]==='b'?(G.turn<=6?20:x.id==='farm'?0:3):x.id==='paladin'?18:x.c[1]+(x.c[4]==='guard'&&!G.p[0].u.some(u=>u&&u.kw==='guard')?8:0);
 // looks one order ahead: tries every legal order on a copy and takes the one that leaves the best board
 const worth=u=>u.type==='u'?1.2*u.atk+u.hp+(u.kw==='guard'?1.5:0)+(u.kw==='ranged'?1:0)+1:u.id==='crypt'?1:4;
 const value=G=>{if(G.over)return G.over*1e4;const[m,f]=G.p,sum=(p)=>[...p.u,...p.b].filter(Boolean).reduce((s,u)=>s+worth(u),0);const wall=m.u.some(u=>u&&u.kw==='guard'),threat=f.u.reduce((s,u)=>s+(u?u.atk:0),0);
   return sum(m)-sum(f)*1.15+m.k.hp*.3-(wall?0:threat*.5)-f.k.hp*.9+(f.k.hp<6?3:0)+m.hand.length*.8;};
 const careful=G=>{for(let k=0;k<40&&!G.over;k++){const p=G.p[0],o=[],mine=p.u.filter(Boolean),foes=S.all(G,1);
   for(const a of mine)if(a.ready)for(const d of S.targets(G,1))o.push({hit:a.n,at:d.n});
   p.hand.forEach((id,i)=>{const c=C[id];if(c[1]>p.gold)return;if(c[0]==='s'){if(id==='volley')o.push({play:i,at:G.p[1].k.n});else for(const t of id==='blessing'?mine:foes)o.push({play:i,at:t.n});}else{const r=(c[0]==='u'?p.u:p.b).indexOf(null);if(r>=0)o.push({play:i,slot:r});}});
   let top=null,v=value(G)+.05;const s=JSON.stringify(G);for(const q of o){const H=JSON.parse(s);S.act(H,q);const w=value(H)+(q.play!==undefined?.8:0);if(w>v){v=w;top=q;}}
   if(top)S.act(G,top);else if(S.canBuy(G))S.act(G,{buy:1});else return;}};
 const dear=x=>x.c[1], B=(order,pref,buy=true)=>G=>{hit(G,pref);spend(G,order,buy);};
 const small=(a,d)=>d.type==='b'?12:base(a,d);
 return{
  'does nothing':()=>{},
  'crypts first':B(dear,small),
  'first card, base first':B(()=>1,base),
  'base first':B(dear,base),
  'soldiers first':B(dear,foes),
  'base first, buys no card':B(dear,base,false),
  'soldiers first, buys no card':B(dear,foes,false),
  'soldiers only, base first':B(x=>x.c[0]==='u'?x.c[1]:-1,base),
  'no buildings, soldiers first':B(x=>x.c[0]==='b'?-1:x.c[1],foes),
  'thinks a little':B(plan,wise),
  'looks one order ahead':careful};}
function play(S,bot,o,see){const G=S.create(o);while(!G.over&&G.turn<60){const h=G.p[0].hand.length,t=G.turn;bot(G);see&&see(t,h,G.p[0].gold,G.over);if(!G.over)S.act(G,{end:1});}return G;}
module.exports={make,play};
