// The player. The server drops this inside the game's own scope, so it can see the board, but it plays with the same touches and buttons a person has.
window.BOT=(()=>{
const mul=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let R=mul(1);const norm=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.2832*R()),avg=a=>a.length?a.reduce((x,v)=>x+v,0)/a.length:0;
// tries something on a copy of the game and puts everything back
function trial(f,seed){const k=[run,b,balls,fire,pull,snap,breach,rush,fly,saves,parts,ease,time,heat,wantPlay,shake,nid,undo,redo,slide,gust,dirty,bolts,rings,husks,pops,alt,rnd,fast,phase,hold,fl,moment];
 run=clone(run);b=b&&clone(b);balls=balls.map(o=>({...o,tr:[],past:o.past&&[...o.past]}));fire=fire&&{...fire,q:fire.q.slice()};alt=new Map;undo=null;redo=null;fast=true;rnd=mul(seed??R()*4e9);phase='play';hold=fl=pull=snap=null;
 try{return f()}finally{[run,b,balls,fire,pull,snap,breach,rush,fly,saves,parts,ease,time,heat,wantPlay,shake,nid,undo,redo,slide,gust,dirty,bolts,rings,husks,pops,alt,rnd,fast,phase,hold,fl,moment]=k}}
const finish=()=>{let n=0;while(!wantPlay&&n++<4000)step(1/60);wantPlay=false;const s=b.score,h=run.hp;cashIn();return{s:b.score-s,hp:run.hp-h,n:b.lastN||0,out:n>=4000}};
const settle=()=>{for(const q of b.grid)if(q){q.t=1;delete q.in}};
const angle=()=>(R()*2-1)*1.25;
// what a shot is worth: how much of what's missing it gets, a little for extra, and hearts matter
const good1=r=>{const need=Math.max(1,b.target-b.score),k=r.s/need;return Math.min(k,1)+.12*Math.log2(1+Math.min(32,k))+.35*r.hp+.02*Math.log10(1+r.s)};
// follows the aim line the way an eye does: how many bricks it meets, and whether it gets up behind the wall
function eye(a){const o=mkBall({k:0,t:'plain',d:0},a);let h=0,top=0;for(let d=0;d<1400&&o.y<H-14;d+=5){const e=advance(o,5/V,false);if(e===3)h++;if(o.y<Y0+20)top=1}return h+top*3}
const AIM={weak:()=>angle(),
 middling(){let z=null;for(let i=0;i<7;i++){const a=angle(),v=eye(a);if(!z||v>z[1])z=[a,v]}return z[0]+norm()*.05},
 strong(){const l=Array.from({length:12},angle).map(a=>[a,good1(trial(()=>{shoot(a);return finish()}))]).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([a,v])=>[a,v+good1(trial(()=>{shoot(a);return finish()}))]).sort((x,y)=>y[1]-x[1]);return l[0][0]+norm()*.012}};
// when to turn the balls: once most of them are on their way down below the wall
const falling=()=>balls.length&&!fire?.q.length&&cnt(balls,o=>o.vy>0&&o.y>LINE-40)>=balls.length*.6;
const TURN1={weak:()=>R()<.004?angle():null,middling:()=>falling()?(R()*2-1)*.8:null,
 strong(){if(!falling())return null;const go=a=>trial(()=>{if(a!=null)flick(a);return finish()}),stay=good1(go(null)),l=Array.from({length:6},angle).map(a=>[a,good1(go(a))]).sort((x,y)=>y[1]-x[1])[0];return l[1]>stay+.03?l[0]:null}};

/* hands */
const notes=[],note=(k,x={})=>{if(notes.length<400)notes.push({k,at:run?run.floor+'.'+run.bi:'',phase,...x})};
const ptr=(type,x,y,target=$('#board'))=>target.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y}));
const seenOK=e=>{const r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return!!t&&(t===e||e.contains(t)||t.contains(e))};
function tap(q){const e=typeof q==='string'?document.querySelector(q):q;if(!e||e.ariaDisabled==='true')return false;e.click();return true}
async function drag(a){const x=innerWidth/2,y=innerHeight*.6;ptr('pointerdown',x,y);for(const k of[.3,.7,1]){ptr('pointermove',x-Math.sin(a)*110*k,y+Math.cos(a)*110*k);await CLOCK.pump()}ptr('pointerup',x-Math.sin(a)*110,y+Math.cos(a)*110)}

/* the shop */
// how much better the next round's shots would be with a change made. Everyone gets the same walls and the same luck
function gainOf(change,n=5){const go=f=>trial(()=>{f?.();let s=0;for(let k=0;k<n;k++){rnd=mul(k*977+run.floor*31+run.bi);fast=true;b=null;makeRound();settle();const w=mul(k+5);let z=null;for(let i=0;i<5;i++){const a=(w()*2-1)*1.2,v=eye(a);if(!z||v>z[1])z=[a,v]}rnd=mul(k*31+7);shoot(z[0]);b.target=Infinity;b.hands=9;b.score=0;s+=Math.log(1+finish().s)}return s/n},1);return go(change)-go(null)}
const EXTRA={rent:.35,tip:.2,ext:.5,hot:.2,resale:.1,again:.25,spare:.25,prize:.3,stall:.1,first:-.3,last:-.3},UP={hand:.3,heart:.3,slot:.5,room:.2,int:.25,flick:.25,disc:.2,rare:.2,shelf:.15,roll:.1,eye:.02};
const full=()=>run.ten.length>=slots();
const can=g=>{if(g.sold||run.money<good(g).p)return false;if((g.t==='tenant'||g.t==='pack'&&(g.k==='tenant'||g.k==='rare'))&&full())return false;return!((g.t==='ball'||g.t==='pack'&&(g.k==='ball'||g.k==='dup'))&&run.flock.length>15)};
const goods=()=>[...run.shop.it.map((g,i)=>[g,'it'+i]),...run.shop.packs.map((g,i)=>[g,'pk'+i]),...(upg()?[[upg(),'perk']]:[])].filter(([g])=>can(g));
const apply=g=>()=>{if(g.t==='tenant'){run.ten.push({id:g.k,v:TENANT[g.k].v0??0,$:5,...g.up?{up:g.up}:{}})}else if(g.t==='plan')run.lv[g.k]++;else if(g.t==='ball')run.flock.push(ball(g.k));else if(g.t==='mix'){run.mix={...run.mix};run.mix[g.k]=(run.mix[g.k]||0)+1}else if(g.t==='gym'){const o=run.flock.find(q=>q.id===g.o.id);o.d=(o.d||0)+2}else if(g.t==='dup')run.flock.push({...g.o})};
const valueOf=g=>g.t==='pack'?({tenant:.35,rare:.6,plan:.2,ball:.15,gym:.2,dup:.15,mix:.1})[g.k]:g.t==='perk'?UP[g.k]:gainOf(apply(g))+(g.t==='tenant'?EXTRA[g.k]||0:0);
let tried;
const buyIt=l=>{const m=run.money;if(!tap(`#screen [data-a=buy][data-l="${l}"]`)){note('no buy button',{l});return false}return run.money<m||popped()};
const SHOP={
 weak(){const l=goods();if(!l.length||R()<.25)return false;return buyIt(l[Math.floor(R()*l.length)][1])},
 middling(){const l=goods().map(([g,k])=>[k,(g.t==='tenant'?3+TENANT[g.k].r:g.t==='perk'?3.5:g.t==='pack'?2:g.t==='ball'?1.8:1.5)+R()]).sort((a,z)=>z[1]-a[1]);if(l.length)return buyIt(l[0][0]);
  const i=run.ten.findIndex(j=>upCost(j)&&run.money>=upCost(j)+4);if(i>=0&&full())return levelUp(i);return!full()&&run.money>=run.shop.roll+5&&tap('#acts [data-a=roll]')},
 strong(){tried??=new Map;const v=(k,f)=>{k+='|'+run.ten.map(j=>j.id+lvl(j)).join()+run.flock.length;if(!tried.has(k))tried.set(k,f());return tried.get(k)};
  const l=goods().map(([g,k])=>[k,v(g.t+g.k+(g.up||''),()=>valueOf(g))/Math.sqrt(good(g).p),g]);
  run.ten.forEach((j,i)=>{const c=upCost(j);if(c&&run.money>=c)l.push([i,v('up'+j.id,()=>gainOf(()=>{run.ten[i].l=lvl(run.ten[i])+1}))/Math.sqrt(c)])});
  // a better perk than the worst one held
  if(full())for(const g of run.shop.it)if(g.t==='tenant'&&!g.sold){const w=run.ten.map((j,i)=>[i,v('lose'+j.id,()=>-gainOf(()=>{run.ten.splice(i,1)})+(EXTRA[j.id]||0))]).sort((a,z)=>a[1]-z[1])[0];if(run.money+sellPrice(run.ten[w[0]])>=good(g).p&&v('for'+g.k,()=>valueOf(g))>w[1]+.15){sellOne(w[0]);return true}}
  l.sort((a,z)=>z[1]-a[1]);if(l.length&&l[0][1]>.03)return typeof l[0][0]==='number'?levelUp(l[0][0]):buyIt(l[0][0]);return run.money>=run.shop.roll+8&&tap('#acts [data-a=roll]')}};
const levelUp=i=>{tap($('#ten').children[i]);const y=tap('#panel [data-a=up]');close();return y};
const sellOne=i=>{sold.push(run.ten[i].id);tap($('#ten').children[i]);if(!tap('#panel [data-a=sell]'))note('no sell button')};
const choose={weak:()=>Math.floor(R()*opts.length),middling:()=>Math.floor(R()*opts.length),strong(){const l=opts.map((o,i)=>[i,valueOf(o)]).sort((a,z)=>z[1]-a[1]);return l[0][0]}};
let bought=[],sold=[];

/* one run, start to finish */
const finite=()=>{for(const[k,v]of Object.entries({p:b?.p,m:b?.m,score:b?.score,target:b?.target,money:run?.money,hp:run?.hp,best:run?.best}))if(v!=null&&!Number.isFinite(v))return k+'='+v;return''};
async function play({seed,policy,house='brick',level=1,cap=9,snaps=false,quit=0,resume=false,past}){R=mul(seed*7919+13);CLOCK.seed(seed);notes.length=0;CLOCK.errors.length=0;bought=past?.bought||[];sold=past?.sold||[];tried=null;const rounds=past?.rounds||[],saved=[],shotLog=past?.shotLog||[];let cur=null,t0=CLOCK.now-(past?.ms||0),idle=0,stuck='',steps=0,ended='',airAt=0,shopN=0,flickAt=0;
 const done=x=>({seed,policy,house,level,...x,rounds,bought,sold,shots:shotLog.length,notes:[...notes],errors:[...CLOCK.errors],ms:CLOCK.now-t0,snaps:saved,shotLog,f:run?.floor,bi:run?.bi,hp:run?.hp,ten:run?.ten.map(j=>j.id+(lvl(j)>1?lvl(j):'')),flock:run?.flock.map(o=>o.t+(o.d?'+'+o.d:'')),money:run?.money,best:run?.best,logged:best.life.n});
 if(!resume){token++;newRun(house,level)}
 const leave=()=>quit&&R()<quit?done({end:'quit',was:{phase,run:clone(run),b:b&&phase==='play'?clone(b):null,air:!!(fire||balls.length),aim:undo?.b?.aim,pack:run.pack&&clone(run.pack)}}):null;
 while(steps++<4e5){
  const bad=finite();if(bad){note('not finite',{bad});return done({end:'bad'})}if(CLOCK.errors.length>5)return done({end:'errors'});
  if(balls.some(o=>!Number.isFinite(o.x+o.y+o.vx+o.vy))){note('ball lost its place');return done({end:'bad'})}
  let did=false;
  if(popped()&&phase!=='score'){
   if(run.pack){const z=leave();if(z)return z;const i=choose[policy](),o=opts[i];if(!tap(`#panel [data-a=take][data-i="${i}"]`)){note('pack would not open',{k:run.pack?.k});tap('#panel [data-a=close]')}else bought.push('pack:'+(o.k??o.t));if(run.pack){note('no room for pack perk');tap('#panel .bts [data-a=close]')}did=true}
   else{note('panel',{t:$('#panel h3')?.textContent});if(!tap('#panel .bts .go')&&!tap('#panel [data-a=close]'))close();did=true}}
  else if(phase==='select'){if(snaps)saved.push(JSON.stringify(run));const z=leave();if(z)return z;shopN=0;if(run.bi<2&&(policy==='strong'?run.best>target(run.floor,run.bi)*3:R()<(policy==='weak'?.1:.08))&&!raised(run.bi))tap('[data-a=raise]');
   if(!tap('#acts [data-a=start]')){stuck='no start button';break}
   cur={f:run.floor,bi:run.bi,w:here().w,x:here().x,boss:b.boss,boss2:b.boss2,t:b.target,hp:run.hp,up:raised(run.bi)};rounds.push(cur);did=true}
  else if(phase==='play'){cur??=rounds.at(-1)||(rounds.push({f:run.floor,bi:run.bi,w:here().w,x:here().x,boss:b.boss,boss2:b.boss2,t:b.target,hp:run.hp}),rounds.at(-1));
   if(canAim()&&!b.grid.some(q=>q&&q.t<1)){const z=leave();if(z)return z;const a=clamp(AIM[policy](),-1.35,1.35),h=b.hands;await drag(a);if(!fire&&!balls.length){note('shot did not go',{a});if(++idle>5){stuck='cannot shoot';break}}else{idle=0;airAt=CLOCK.now;flickAt=0;shotLog.push([run.floor,run.bi])}did=true}
   else if(aloft()){if(CLOCK.now-airAt>70000){stuck='ball in the air for ever';break}
    if(b.flicks>0&&!boss('tied')&&!hold&&++flickAt%(policy==='strong'?6:3)===0){const z=quit&&R()<quit*.05?leave():null;if(z)return z;const a=TURN1[policy]();if(a!=null){const n=b.flicks;await drag(a);if(b.flicks===n&&balls.length&&!wantPlay)note('flick did not take')}}}}
  else if(phase==='won'){const z=leave();if(z)return z;if(cur)Object.assign(cur,{won:1,s:b.score,fired:b.fired,hurt:cur.hp-run.hp,saved:!!b.saved});for(let i=0;i<300&&dropping;i++)await CLOCK.pump();cur=null;const f=run.floor;if(!tap('#acts [data-a=cash]')){stuck='no collect button';break}did=true}
  else if(phase==='shop'){const z=leave();if(z)return z;if(run.floor>=cap){ended='cap';break}const was=JSON.stringify([run.shop,run.perkSold]);if(++shopN<14&&SHOP[policy]()){did=true;const l=[...run.shop.it,...run.shop.packs];JSON.parse(was)[0].it.forEach((g,i)=>{if(!g.sold&&run.shop.it[i]?.sold)bought.push(g.t+':'+g.k)});if(run.perkSold!==JSON.parse(was)[1])bought.push('perk:'+run.perkOffer)}
    else{if(policy==='strong'){const x=j=>/×/.test(TENANT[j.id].d)&&!['resale','ext'].includes(j.id)||['ext','resale','hot','melt','copy'].includes(j.id)?1:0;run.ten.sort((a,z)=>x(a)-x(z))}if(!tap('#acts [data-a=next]')){stuck='no next button';break}did=true}}
  else if(phase==='ending'){if(!tap('#acts [data-a=endless]')){stuck='no keep going button';break}did=true}
  else if(phase==='over'){if(cur)Object.assign(cur,{won:0,s:b.score,fired:b.fired,why:run.why,hurt:cur.hp-run.hp});ended='over';break}
  if(!await CLOCK.pump()&&!did){if(++idle>40){stuck='nothing left to do in '+phase;break}}else if(did)idle=0}
 if(stuck)note('STUCK '+stuck);return done({end:stuck?'stuck':ended||'steps'})}

/* the lab: the same starting points with one thing changed */
const load1=s=>{run=JSON.parse(s)};
// a whole round played quietly, for win rates. aim: which policy's eye to use
function round(s,change,seed,shots1=20){return trial(()=>{load1(s);change?.();fast=true;b=null;rnd=mul(seed);makeRound();settle();const need=b.target;R=mul(seed+1);let k=0;
  while(k++<shots1){settle();let z=null;for(let i=0;i<7;i++){const a=angle(),v=eye(a);if(!z||v>z[1])z=[a,v]}shoot(z[0]+norm()*.05);let n=0;while(!wantPlay&&n++<4000){step(1/60);if(b.flicks>0&&n%3===0){const a=TURN1.middling();if(a!=null)flick(a)}}wantPlay=false;cashIn();if(b.saved||b.score>=need)return{won:1,k,over:b.score/need,hp:run.hp};if(b.hands<=0||run.hp<=0)return{won:0,k,over:b.score/need,hp:run.hp,why:run.hp<=0?'hearts':'shots'}}return{won:0,k,over:0,why:'long'}},seed)}
// everything a round's shots score with no target to stop at, for comparing one perk or ball with another
const RIPE={ext:1.75,hot:2,spend:20,resale:1.5,wreck:100,melt:2};
function haul(s,change,seed){return trial(()=>{load1(s);run.bi=0;run.hp=99;change?.();for(const j of run.ten)if(RIPE[j.id]!=null&&j.fresh)j.v=RIPE[j.id];fast=true;b=null;rnd=mul(seed);makeRound();R=mul(seed+1);b.target=1e300;let k=0;
  while(k++<30&&b.hands>0){settle();let z=null;for(let i=0;i<7;i++){const a=angle(),v=eye(a);if(!z||v>z[1])z=[a,v]}shoot(z[0]+norm()*.05);let n=0;while(!wantPlay&&n++<4000){step(1/60);if(b.flicks>0&&n%3===0){const a=TURN1.middling();if(a!=null)flick(a)}}wantPlay=false;run.pay=null;cashIn();run.hp=99}return Math.log2(1+b.score)},seed)}
// swap: hold this perk, or the same hand without it
const swap=(k,off)=>{run.ten=run.ten.filter(j=>j.id!==k);if(!off){const j={id:k,v:TENANT[k].v0??0,$:5,fresh:1};if(k==='copy')run.ten.unshift(j);else run.ten.push(j)}};
const rule=k=>{run.boss=k==='none'?null:k;run.boss2=null;if(k!=='none')run.dud=1},wall=(w,x)=>{run.plan[run.bi]={w,x:x==='none'?null:x}};
// stops part way through something, to see what's saved there
async function probe(k){R=mul(5);token++;newRun('brick',1);$('#acts [data-a=start]').click();while(b.grid.some(q=>q&&q.t<1))await CLOCK.pump();if(k==='lose'){b.target=1e9;b.hands=1}b.score=k==='score'?50:0;await drag(.2);const want=()=>k==='lose'?b.lost:phase==='score'&&b.score===50;for(let i=0;i<9e3&&!want();i++)await CLOCK.pump();return{phase,score:b.score,hands:b.hands,lost:!!b.lost,runs:best.life.n}}
const drain=async()=>{for(let i=0;i<9e3&&phase!=='over'&&await CLOCK.pump();i++);};
// for measuring the drawing: a set scene, one shot at a time
let nf=0;{const d=draw;draw=dt=>{nf++;d(dt)}}
const begin=(h,floor,bi)=>{token++;newRun(h,1);run.floor=floor;run.bi=0;run.bosses=[];run.boss='low';run.plan=[0,1,2].map(()=>({w:'pyramid',x:null}));run.flock=['plain','plain','plain','split','heavy','bomb','rubber','plain'].map(t=>ball(t));run.ten=[];for(const k of['lodger','match','bank'])addTenant(k);goSelect()};
const hover=async n=>{const x=innerWidth/2,y=innerHeight*.6;ptr('pointerdown',x,y);for(let i=0;i<n;i++){ptr('pointermove',x+Math.sin(i/9)*60,y+100);await CLOCK.pump()}ptr('pointerup',x,y)};
return{act:k=>{const e=document.createElement('button');e.dataset.a=k;ACT[k]?.(e)},party:confetti,tune:(w,k,t)=>{Object.assign(SHAPE[w],{k,t});wall(w,null)},frames:()=>nf,begin,hover,landing:()=>b.grid.some(q=>q&&q.t<1)||!!b.land,shot:drag,caches:()=>({mb:+([...sprites.values(),...orbs.values()].reduce((s,q)=>s+q.width*q.height*4,0)/1e6).toFixed(1),sprites:sprites.size,orbs:orbs.size,pics:pics.size}),probe,drain,swap,rule,wall,add:k=>run.flock.push(ball(k)),play,round,haul,gainOf,trial,load1,notes,mul,apply,AIM,seenOK,tap}})();
