// 兰州麻将：电脑四家对打，查牌数守恒、分数和为0、不卡住；各种设置组合都跑
require('../src/engine.js'); require('../src/lzengine.js'); require('../src/lzgame.js');
const L = global.LZ;
function rng(s){return()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};}
const N = +process.env.N || 60; let errs=0, stats={wins:0,zimo:0,pao:0,huang:0,ting:0,chi:0,peng:0,gang:0,shuai:0,maxD:0,games:0,bath:0};
const combos=[];
for (const k in L.CHOICES) for (const v of L.CHOICES[k]) combos.push({[k]:v});
combos.push({zui:'sy',jiang:'258r',chi:'three',hu:'all'},{zui:'sj',jiang:'369h',baoting:false,hu:'two'},{chi:'mq',shuai:false,hu:'all'});
const t0=Date.now();
combos.forEach((opt,ci)=>{
  const g=new global.LZGame({rnd:rng(ci*977+1),lz:opt});
  for(let r=0;r<N;r++){
    if(r) g.deal();
    let k=0;
    while(g.phase!=='over'&&k++<3000){ if(!g.aiStep([0,1,2,3])){errs++;console.log('stuck',JSON.stringify(opt),g.phase,JSON.stringify(g.wait));break;}
      g.bath.forEach(b=>{if(b)stats.bath++;});
      // 牌数守恒
      let n=g.wall.length+g.taken; for(let p=0;p<4;p++){n+=g.hands[p].length+g.discards[p].length+g.shuai[p].length; g.melds[p].forEach(m=>n+=m.t==='chi'||m.t==='peng'?3:4);}
      if(n!==136){errs++;console.log('count',n,JSON.stringify(opt));break;}
    }
    if(g.phase!=='over'){errs++;console.log('not over',JSON.stringify(opt));}
    const s=g.result.delta.reduce((a,b)=>a+b,0); if(s!==0){errs++;console.log('sum',s);}
    stats.games++; stats.wins+=g.wins.length; g.wins.forEach(w=>{w.zimo?stats.zimo++:stats.pao++; if(w.d>stats.maxD)stats.maxD=w.d;});
    if(g.result.huang)stats.huang++;
    g.log.forEach(x=>{ if(x.act==='ting')stats.ting++; if(x.act==='chi')stats.chi++; if(x.act==='peng')stats.peng++; if(/gang/.test(x.act))stats.gang++; if(x.act==='shuai')stats.shuai++; });
    // 胡一次：不该在第一次自摸之后还有自摸
    if(g.O.hu==='one' && g.wins.filter(w=>w.zimo).length>1){errs++;console.log('one >1 zimo');}
    if(g.O.chi!=='three' && g.log.some(x=>x.act==='chi')){errs++;console.log('chi not allowed');}
    if(g.O.chi==='mq' && g.log.some(x=>/peng|gang/.test(x.act))){errs++;console.log('mq call');}
  }
});
console.log('errs',errs,JSON.stringify(stats),'ms',Date.now()-t0);
