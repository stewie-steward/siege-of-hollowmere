// Balance of the siege: simple plans on every level. node test/balance.js [sieges=500] [level]
'use strict';
const S=require('../sim.js'),{make,play}=require('./bots.js'),N=+process.argv[2]||500,only=process.argv[3];
const bots=make(S);
for(const level of Object.keys(S.LEVELS)){if(only&&only!==level)continue;console.log('\n'+level);
 for(const[name,bot]of Object.entries(bots)){let won=0,turns=[],life=0,hand={},gold={},cnt={};
  for(let i=0;i<N;i++){const G=play(S,bot,{level,seed:i*7919+1},(t,h,g,over)=>{hand[t]=(hand[t]||0)+h;if(!over){gold[t]=(gold[t]||0)+g;cnt[t]=(cnt[t]||0)+1;}hand['n'+t]=(hand['n'+t]||0)+1;});turns.push(G.turn);if(G.over>0){won++;life+=G.p[0].k.hp;}}
  turns.sort((a,b)=>a-b);const w=won/N;let H=0,Hn=0,U=0,Un=0;for(let t=5;t<=10;t++){H+=hand[t]||0;Hn+=hand['n'+t]||0;U+=gold[t]||0;Un+=cnt[t]||0;}
  console.log(name.padEnd(30),`won ${(100*w).toFixed(0).padStart(3)} % ±${(196*Math.sqrt(w*(1-w)/N)).toFixed(0)}`,` turns ${turns[N*.1|0]}-${turns[N>>1]}-${turns[N*.9|0]}`.padEnd(18),`life ${(life/(won||1)).toFixed(0).padStart(2)}/28`,`  turns 5-10: hand ${(H/(Hn||1)).toFixed(1)}, gold left ${(U/(Un||1)).toFixed(1)}`);}}
