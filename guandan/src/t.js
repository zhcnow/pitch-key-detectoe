require('../src/engine.js'); const G=globalThis.GD;
// helper: make id from text like 'S5' 'H10' 'BJ' 'SJ'
const SU={S:0,H:1,C:2,D:3}, RV={J:11,Q:12,K:13,A:14};
let dup={}; function id(t){ if(t==='SJ'||t==='BJ'){const k=t==='SJ'?52:53; const d=dup[t]=(dup[t]||0); dup[t]++; return d*54+k;}
 const s=SU[t[0]], r=RV[t.slice(1)]||+t.slice(1); const k=s*13+r-2; const d=dup[k]=(dup[k]||0); dup[k]++; return (d%2)*54+k;}
function A(str,lv){dup={}; return G.analyze(str.split(' ').map(id),lv).map(c=>c.type+':'+c.key+(c.type==='bomb'?'/'+c.n:'')).join(',');}
let fails=0; function eq(a,b,m){ if(a!==b){fails++;console.log('FAIL',m,'got',a,'want',b);} }
eq(A('S5',2),'single:5','single');
eq(A('S2',2),'single:15','level single');
eq(A('H2',2),'single:15','wild single');
eq(A('S5 H2',2),'pair:5','wild pair');
eq(A('SJ SJ',2),'pair:20','joker pair');
eq(A('SJ BJ',2),'','mixed jokers');
eq(A('SJ H2',2),'','joker+wild');
eq(A('S3 C3 D3 S5 C5',2),'fullhouse:3','fh');
eq(A('S3 C3 H2 S5 C5',2),'fullhouse:5','fh wild');
eq(A('S3 C4 D5 S6 C7',2),'straight:7','straight');
eq(A('SA C2 D3 S4 C5',9),'straight:5','A low');
eq(A('S10 CJ DQ SK CA',2),'straight:14','A high');
eq(A('SJ CQ DK SA C2',3),'','no wrap');
eq(A('S3 S4 S5 S6 S7',2),'straight:7,sflush:7','sflush');
eq(A('S3 S4 H2 S6 S7',2),'straight:7,sflush:7','sflush wild');
eq(A('S3 C3 S4 C4 S5 C5',2),'tube:5','tube');
eq(A('SA CA S2 C2 S3 C3',9),'tube:3','tube A low');
eq(A('S3 C3 D3 S4 C4 D4',2),'plate:4','plate');
eq(A('SA CA DA S2 C2 D2',9),'plate:2','plate A2');
eq(A('S7 C7 D7 H7',2),'bomb:7/4','bomb');
eq(A('S7 C7 D7 H2',2),'bomb:7/4','bomb wild');
eq(A('SJ SJ BJ BJ',2),'jokerbomb:100','jokerbomb');
eq(A('S3 C3 H2 H2',2),'bomb:3/4','bomb 2 wild'); 
// beats
const c=(t,k,n)=>({type:t,key:k,n});
eq(G.beats(c('bomb',3,5),c('bomb',14,4)),true,'5b>4b');
eq(G.beats(c('sflush',5,5),c('bomb',15,5)),true,'sf>5b');
eq(G.beats(c('bomb',2,6),c('sflush',14,5)),true,'6b>sf');
eq(G.beats(c('pair',5,2),c('single',3,1)),false,'type');
eq(G.beats(c('jokerbomb',100,4),c('bomb',15,10)),true,'jb');
// genAll consistency: every candidate analyzes to its claimed type/key
let bad=0; for(let i=0;i<300;i++){ const deck=Array.from({length:108},(_,i)=>i).sort(()=>Math.random()-.5); const h=deck.slice(0,27); const lv=2+Math.floor(Math.random()*13);
 for(const g of G.genAll(h,lv)){ const an=G.analyze(g.cards,lv); if(!an.some(x=>x.type===g.type&&x.n===g.n&&x.key>=g.key)){bad++; if(bad<5)console.log('gen mismatch',g, an, lv);} } }
eq(bad,0,'gen');
// full games
let errs=0, rounds=0, games=0, maxR=0;
for(let gi=0;gi<200;gi++){ const g=new G.Game(); g.startRound(); let steps=0;
 while(g.phase!=='gameover' && steps<200000){ steps++;
  if(g.phase==='roundend'){ rounds++; if(g.roundNo>200) break; g.startRound(); continue;}
  let did=false; for(let s=0;s<4;s++){ const a=g.aiAction(s); if(a){ const e=g.act(s,a); if(e){errs++; if(errs<5) console.log('ERR',e,JSON.stringify(a),g.phase); g.act(s,{type:'pass'});} did=true; break;} }
  if(!did){ console.log('stuck',g.phase,g.turn); errs++; break;}
 }
 if(g.phase==='gameover') games++; maxR=Math.max(maxR,g.roundNo);
}
console.log('fails',fails,'errs',errs,'games finished',games,'/200 rounds',rounds,'max rounds',maxR);
