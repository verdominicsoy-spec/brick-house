// Break It Down: state, physics, scoring, drawing and screens.
{
let rnd=Math.random;
const $=s=>document.querySelector(s), B=document.body, ri=n=>Math.floor(rnd()*n), pick=a=>a[ri(a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), clone=o=>JSON.parse(JSON.stringify(o));
const shuffle=a=>{for(let i=a.length;i-->1;){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=n=>n>=1e15?n.toExponential(2).replace('e+','e'):n>=1e12?(n/1e12).toFixed(n<1e13?2:1)+'T':n>=1e9?(n/1e9).toFixed(n<1e10?2:1)+'B':Math.round(n*10)%10&&n<1e3?n.toFixed(1):Math.round(n).toLocaleString('en-US');
const ico=i=>`<svg class="i" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const cnt=(a,f)=>a.filter(f).length;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bh-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bh-'+k,JSON.stringify(v))}catch{}}};
const opt=Object.assign({sound:true,haptic:true,quick:false,shapes:false},store.get('opt',{})), best=Object.assign({floor:0,volley:0,seen:[],goals:[],won:[],lvl:{},day:null,life:{n:0,br:0,tr:0},log:[],streak:null,look:{},rank:1},store.get('best',{}));best.own??=[...best.seen]; // perks found before ranks came along stay yours
best.seen=best.seen.filter(k=>TENANT[k]);best.goals=best.goals.filter(k=>GOAL[k]);

// The daily run. Walls, bosses and shops come from the date, so everyone gets the same ones. Balls still bounce by real chance.
const today=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('-')};
function dice(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fixed(key,f){if(!run?.day||phase==='title'&&!run)return f();const was=rnd;rnd=dice([run.day,run.floor,run.bi,key].join('|'));try{return f()}finally{rnd=was}}

/* ---------- state ---------- */
let H=446,LY=H-60;const W=400,COLS=8,ROWS=11,LAST=10,BW=45,BH=27,GX=4,GY=5,X0=(W-COLS*BW-(COLS-1)*GX)/2,Y0=26,R=6.5,LX=W/2,LINE=Y0+LAST*(BH+GY)+6;
let run=null,b=null,phase='title',paused=false,token=0,fast=false;
let balls=[],fire=null,pull=null,snap=null,breach=0,rush=false,fly=0,saves=0,parts=[],ease=1,time=0,heat=0,wantPlay=false,shake=0;
let nid=1,undo=null; // undo is how things stood before the shot in the air, which is what gets saved until it lands
const mk=(s,e=null)=>({id:nid++,s,e});
// the perks that work right now, and how many of one kind there are
const // the muted perk is settled when the round starts, so it can't be dodged by moving perks around
 offI=()=>phase==='title'||!rule('mute')?-1:b?.boss?run.ten.findIndex(j=>j.id===b.mute):0,live=()=>phase==='title'||!run?[]:run.ten.filter((j,i)=>i!==offI()),num=k=>cnt(live(),j=>j.id===k),has=k=>num(k)>0;
const perk=k=>run?run.perks.filter(p=>p===k).length:0, boss=k=>phase!=='title'&&!!b?.boss&&(b.boss===k||b.boss2===k), rule=k=>!!run&&run.bi===2&&(run.boss===k||run.boss2===k);
const slots=()=>5+perk('slot')+(['bank','glass','rand'].includes(run.house)?-1:run.house==='tower'?1:0);
const ball=(t,d=0)=>({id:nid++,t,d}), dmg=o=>BALL[o.t].d+(o.d||0);
const maxHp=()=>3+perk('heart')-(run.house==='lodge'?1:0)-(hard(5)?1:0);
// the highest level beaten in a mode, and whether this run plays with level n's rule
const lvOf=k=>best.lvl[k]||(best.won.includes(k)?1:0), hard=n=>(run?.level||1)>=n, inMode=()=>HOUSE[run.house].n+(hard(2)?', level '+run.level:'');
function makeRun(house='brick',level=1){
 const day=house==='daily'?today():'';if(day)house=dayHouse(day);
 run={house,day,level:day?1:clamp(level,1,8),floor:1,bi:0,money:house==='bank'?20:4,ten:[],flock:[1,1,1,1].map(()=>ball('plain')),lv:[0,0,0,0],perks:[],bosses:[],best:0,vol:0,broke:0,hurt:0,ones:0};
 if(house==='uno')run.flock=[ball('plain',4)];if(house==='rand'){run.money=0;run.flock=fixed('balls',()=>shuffle(Object.keys(BALL).slice(1)).slice(0,3)).map(t=>ball(t));addTenant(fixed('perk',()=>rollTenant()))}
 const x={glass:'ghost',power:'bomb'}[house];if(x)run.flock.push(ball(x));if(house==='power')run.flock.push(ball(x));
 run.hp=maxHp();if(house==='lodge')for(let i=0;i<2;i++)addTenant(fixed('perk'+i,()=>rollTenant()));
 nextBoss()}
const dayHouse=d=>{const l=Object.keys(HOUSE);return l[Math.floor(dice(d)()*l.length)]};
const newRun=(h,l)=>{makeRun(h,l);goSelect()};
// a perk goes from level 1 to 3 within a run. What it scores grows by half, then doubles, and the few that don't score have their own steps
const GROW=[1,1.5,2],lvl=j=>j?.l||1,dec=n=>+n.toFixed(2);
const grown=(s,l)=>l<2?s:s.replace(/\+(\d+)/g,(_,n)=>'+'+dec(n*GROW[l-1])).replace(/×([\d.]+\d|\d)/g,(_,n)=>'×'+dec(n<1?n*GROW[l-1]:1+(n-1)*GROW[l-1])).replace(/ Point /,' Points ');
const boosted=(e,l)=>{const f=GROW[l-1];return!e||l<2?e:e.x?{x:dec(1+(e.x-1)*f)}:e.m?{m:dec(e.m*f)}:e.p?{p:dec(e.p*f)}:e};
const ups=(k,a)=>live().reduce((s,j)=>s+(j.id===k?a[lvl(j)-1]:0),0),top1=k=>live().filter(j=>j.id===k).sort((a,z)=>lvl(z)-lvl(a))[0],topOf=(k,a)=>a[lvl(top1(k))-1];
const upCost=j=>lvl(j)>2?0:Math.max(1,Math.round(TENANT[j.id].$*(lvl(j)>1?1.5:1))-perk('disc'));
function upgrade(j){const p=upCost(j);if(!p||run.money<p)return false;run.money-=p;for(const t of run.ten)if(t.id==='spend')t.v+=p;j.$=(j.$||TENANT[j.id].$)+p;j.l=lvl(j)+1;if(!fast)stats.ups[j.id]=(stats.ups[j.id]||0)+1;return true}
const face1=(k,l)=>k==='lodger'&&l>1?'pk-lodger'+l:TENANT[k].i;
const says=(o,up,l=1)=>(l>1&&o.l?o.l[l-2]:grown(o.d,l))+(up?'. Also '+PLUS[up].d:''), gem=up=>up?`<span class="mark" role="img" aria-label="Special">${ico('sparkle')}</span>`:'';
function addTenant(k,up){run.ten.push({id:k,v:TENANT[k].v0??0,$:TENANT[k].$+(up?3:0),...up?{up}:{}});if(!best.seen.includes(k)&&!fast){best.seen.push(k);store.set('best',best)}}
// two rules that would be unfair, or pointless, side by side
const CLASH={fog:['dud','heal','shift'],press:['low','iron'],iron:['heal','miser'],half:['small','miser'],dark:['gale','same']};
// each stage picks its walls ahead of time, so you can see what's coming. Shapes and twists don't repeat until they've gone round
function plan(){fixed('plan',()=>{const draw=(all,key)=>{let l=all.filter(k=>!(run[key]||[]).includes(k));if(!l.length){run[key]=[];l=all}const k=pick(l);run[key]=[...run[key]||[],k];return k};
 run.plan=[0,1,2].map(i=>run.floor===1&&!i?{w:'solid',x:hard(2)?draw(Object.keys(TWIST),'xs'):null}:{w:draw(Object.keys(SHAPE).slice(1),'ws'),x:hard(2)||(i===1&&run.floor>1)||(!i&&run.floor>2&&rnd()<.5)?draw(Object.keys(TWIST),'xs'):null})})}
const here=(i=run?.bi)=>{const p=phase==='title'&&!run?null:run?.plan?.[i];return{w:SHAPE[p?.w]?p.w:'solid',x:TWIST[p?.x]?p.x:null}}, twist=k=>!!run&&here().x===k;
const about=i=>{const p=here(i);return SHAPE[p.w].n+(p.x?' with '+TWIST[p.x].it:'')};
// a little picture of the wall
const mini=w=>{const o=SHAPE[w];let h='';for(let r=0;r<6;r++)for(let c=0;c<8;c++)if(o.at(r,c,6))h+=`<rect x="${c*6+.5}" y="${r*4.6+.5}" width="5" height="3.6" rx="1.3" fill="${COL[o.tint?o.tint(r,c,6):(r*5+c*3+(c>>1))%4].c}"/>`;return`<svg class="map" viewBox="0 0 48 28" aria-hidden="true">${h}</svg>`};
function nextBoss(){let l=Object.keys(BOSS).filter(k=>!run.bosses.includes(k));if(!l.length){run.bosses=[];l=Object.keys(BOSS)}fixed('boss',()=>{run.boss=pick(l);run.dud=ri(4);const rest=Object.keys(BOSS).filter(k=>k!==run.boss&&!(CLASH[run.boss]||[]).includes(k)&&!(CLASH[k]||[]).includes(run.boss));run.boss2=hard(4)?pick(rest):null});plan();run.bosses.push(run.boss)}
// a round can be raised before it starts: a higher score to beat, for more money
const RAISE=4, raised=i=>i<2&&run?.bet===run.floor*3+i;
const target=(a,i)=>{const t=a<=8?BASE[a-1]:BASE[7]*Math.pow(1.7,(a-8)*(1+(a-8)*.15));return Math.round(t*[1,1.5,2][i]*(a===run.floor?Math.max(SHAPE[here(i).w].t||1,TWIST[here(i).x]?.t||1):1)*(hard(3)?1.25:1)*(hard(8)?1.25:1)*(a===run.floor&&raised(i)?1.5:1)*(run.house==='tower'?1.6:1)/50)*50};
const ruleText=k=>k==='dud'?COL[run.dud].n+' bricks score nothing':BOSS[k].d, bossText=()=>ruleText(run.boss)+(BOSS[run.boss2]?'. '+ruleText(run.boss2):'');
const blindName=i=>i<2?'Round '+(i+1):BOSS[run.boss].n+(BOSS[run.boss2]?' + '+BOSS[run.boss2].n:'');

const reward=i=>(i||!hard(4)?3+i:0)+(raised(i)?RAISE:0);
const shots=()=>Math.max(1,5+perk('hand')-(rule('miser')?1:0)+({power:-1,uno:1,flick:-1}[run.house]||0)-num('rush'));
const flickMax=()=>rule('tied')?0:1+perk('flick')+(run.house==='flick'?2:0);
function makeRound(){
 b={target:target(run.floor,run.bi),score:0,hands:shots(),boss:run.bi===2?run.boss:null,boss2:run.bi===2?run.boss2:null,mute:run.ten[0]?.id,grid:Array(COLS*ROWS).fill(null)};
 // the wall starts lower as the run goes on, so by stage 3 it can reach the line before the shots run out
 pot();const z=Math.min(9,(run.floor<2?6:run.floor<3?7:8)-perk('room')+(boss('low')||rule('low')?1:0));fixed('wall',()=>{for(let r=1;r<z;r++)fillRow(r,r-1,z-1);decor(z)});if(!fast&&!calm.matches){b.land=1;b.grid.forEach((q,i)=>{if(q){q.in=1;q.t=-(z-1-Math.floor(i/COLS))*.17-(i*37%11)*.02}})}b.flicks=flickMax();b.tricks=[];marking()}
// bullseye: one brick from the upper half of the wall is marked before each shot
function marking(){const l=b.grid.map((q,i)=>isB(q)?(delete q.z,i):-1).filter(i=>i>=0);if(num('mark')&&l.length)fixed('mark'+(b.fired||0),()=>{b.grid[pick(l.slice(0,Math.ceil(l.length/2)))].z=1})}
// what this shot has built so far
function pot(){Object.assign(b,{p:0,m:1,n:0,hits:0,cols:[0,0,0,0],prev:null,match:false,streak:1,won:false,walls:0,ceil:0,ports:0,bumps:0,got:[],after:0,flicked:false,ord:0,set:false,pow:false,vary:0,when:[],lone:0,colN:null});alt=new Map(phase!=='title'&&run?run.ten.map(j=>[j,{p:0,m:1}]):[]);b.tricks??=[];b.flicks??=run?flickMax():0;saves=0}
function startRound(){heat=0;makeRound();enterPlay();hint('');intro()}
function enterPlay(){if(!fast)clearHome();redo=null;pot();balls=[];fire=null;pull=null;setPhase('play');paused=false;parts=[];pops=[];husks=[];hint('Pull back and let go');save();hud()}
const cellXY=i=>[X0+(i%COLS)*(BW+GX),Y0+Math.floor(i/COLS)*(BH+GY)];
// which special brick a random number lands on. The lucky wall perk and brick packs raise the odds
function special(q){for(const k in ENH){const o=ENH[k];if((q-=(o.q+o.up*(run?.mix?.[k]||0))*(1+ups('lucky',GROW)))<0)return k}return null}
// r is the row on the board. v and n are the row of the shape it belongs to, when it's part of the opening wall
function fillRow(r,v,n){const p=here(),o=SHAPE[p.w],first=n!=null;if(!first)v=-1-(b.fired||0)-(b.rows||0);const shaped=first||o.keep;
 const f=phase==='title'&&!run?1:run?run.floor+run.bi*.34:1,base=1+Math.pow(f-1,1.3)*1.6;
 for(let c=0;c<COLS;c++){if(shaped&&!o.at(v,c,n||99)||rnd()<(shaped&&p.w!=='solid'?0:.14))continue;const i=r*COLS+c,[x,y]=cellXY(i);if(balls.some(o=>o.x>x-20&&o.x<x+BW+20&&o.y>y-20&&o.y<y+BH+20))continue;
  const hp=Math.max(1,Math.round(base*(.7+rnd()*1.1)*(rule('iron')?1.5:1)*(hard(6)?1.25:1)*Math.max(shaped?o.k||1:1,p.x==='port'?1.4:1))),q=rnd();
  b.grid[i]={s:shaped&&o.tint?o.tint(v,c,n||6):ri(4),e:special(q)||(rnd()<.2&&p.x==='gold'?'g':rnd()<.16&&p.x==='blast'?'b':null),hp,m:hp,t:-c*.03,f:0};if(p.x==='shell'&&rnd()<.3)b.grid[i].a=1}}
// things in the wall that aren't bricks: they can't be broken, don't cost a heart and don't have to be cleared
const isB=q=>!!q&&!q.k, put=(k,i)=>{b.grid[i]={k,s:0,e:null,hp:1,m:1,t:-(i%COLS)*.03,f:0}};
function decor(z){const x=here().x,rows=shuffle(Array.from({length:Math.max(1,z-3)},(_,i)=>i+2));
 if(x==='steel')rows.slice(0,3).forEach(r=>{const c=ri(4);put('steel',r*COLS+c);put('steel',r*COLS+7-c)});
 if(x==='bump'){const c=ri(3);put('bump',(z-1)*COLS+c);put('bump',(z-1)*COLS+7-c);put('bump',rows.find(r=>r<z-1)*COLS+3+ri(2)||COLS*2+3)}
 if(x==='port')ports(z-1);if(x==='gate'){const c=ri(3);for(const[r,k]of[[z-1,c],[z-1,7-c],[Math.max(2,z-3),3],[Math.max(2,z-3),4]])put('gate',r*COLS+k)}
 if(x==='power')put('sw',(1+ri(3))*COLS+ri(COLS))}
// one portal near the ceiling, one at the bottom of the wall
function ports(low){const c=ri(COLS);put('port',(2+ri(2))*COLS+c);put('port',Math.max(4,low)*COLS+(c+2+ri(5))%COLS)}
const pair=i=>b.grid.findIndex((q,j)=>j!==i&&q?.k==='port');
let slide=0;
function descend(k){
 const g=Array(COLS*ROWS).fill(null);let hurt=false;
 b.grid.forEach((c,i)=>{if(!c)return;const j=i+k*COLS;if(j>=LAST*COLS){if(c.k)return;hurt=true;const[x,y]=cellXY(i);if(!fast)shards(x,y+18,c.s,10);return}g[j]=c});
 b.grid=g;if(twist('drift')){const o=b.grid;b.grid=o.map((_,i)=>{const r=Math.floor(i/COLS),d=(r+(b.fired||0))%2?1:-1,c=i%COLS,p=c-d,q=o[r*COLS+(p+COLS)%COLS];if(q){if(p<0||p>=COLS)q.t=0;else q.nx=-d*(BW+GX)}return q||null})}
 fixed('row'+b.fired,()=>{for(let r=0;r<k;r++){b.rows=(b.rows||0)+(r?1:0);fillRow(r)}
  if(rnd()<.4)for(const x of['steel','bump','gate'])if(twist(x))put(x,ri(COLS));
  if(twist('power')&&!b.grid.some(q=>q?.k==='sw'))put('sw',ri(COLS));
  if(twist('port')&&cnt(b.grid,q=>q?.k==='port')<2){b.grid=b.grid.map(q=>q?.k==='port'?null:q);const l=b.grid.reduce((a,q,i)=>isB(q)?Math.max(a,Math.floor(i/COLS)):a,3);ports(Math.min(7,l))}});slide=k*(BH+GY);
 if(hurt&&run){run.hp--;run.hurt=(run.hurt||0)+1;shake=calm.matches||fast?0:9;breach=1;sfx.drop();if(!fast)bump('#hearts b','lose');hint(run.hp>0?'The wall got through. '+run.hp+(run.hp===1?' heart left':' hearts left'):'',2200)}}
const canAim=()=>phase==='play'&&b.aim==null&&!paused&&!fire&&!balls.length;
const aimed=()=>pull&&Math.hypot(pull.dx,pull.dy)>26&&pull.dy>4;
const near2=a=>b.lastA!=null&&Math.abs(a-b.lastA)<.2, rowCount=()=>Array.from({length:ROWS},(_,r)=>cnt(b.grid.slice(r*COLS,r*COLS+COLS),isB)), colCount=()=>Array.from({length:COLS},(_,c)=>cnt(b.grid,(q,i)=>i%COLS===c&&isB(q)));
const aimOf=()=>clamp(Math.atan2(-pull.dx,pull.dy),-1.36,1.36);
function shoot(a){rouse();
 let q=run.flock.map(o=>({...o}));if(boss('half'))q=q.filter((o,i)=>i%3<2);
 for(let k=ups('twin',[2,3,4]);k--;)q.push({t:'plain',d:0});
 // who goes before whom matters: a mirror copies the ball ahead of it, a coach helps the two behind it
 q.forEach((o,i)=>{if(o.t==='mirror')q[i]=i?{...q[i-1],d:(q[i-1].d||0)+(o.d||0)}:{...o,t:'plain'}});q.forEach((o,i)=>{if(o.t==='coach')for(const z of[q[i+1],q[i+2]])if(z)z.d=(z.d||0)+3});
 q=q.map((o,k)=>({...o,k}));if(!fast)clearHome();pot();b.rowN=rowCount();b.colN=colCount();delete b.aim;undo=fast?null:clone({run,b,nid});if(undo)undo.b.aim=a;b.rep=boss('same')&&near2(a);b.lastA=a;b.out=true;b.low=b.grid.some((c,i)=>isB(c)&&i>=(LAST-(boss('press')?2:1))*COLS);if(!fast)pop(txt('#nh',b.hands-1));badges={};fire={a,q,t:0};fly=0;if(redo&&!undo)redo=null;if(!fast){sfx.fling();document.querySelectorAll('.bdg').forEach(e=>e.remove());$('#intro').classList.remove('on')}hint('')}

// Flicks. Hold the board while the balls fly, pull back, let go, and every ball in the air turns that way.
let fl=null;const FLICK=30,flAim=()=>fl&&b.flicks>0&&balls.length&&Math.hypot(fl.dx,fl.dy)>FLICK?Math.atan2(-fl.dx,fl.dy):null;
function flick(a){if(phase!=='play'||!balls.length||!(b.flicks>0))return false;b.flicks--;b.fk=(b.fk||0)+1;b.after=0;b.flicked=true;if(undo)(undo.b.flk??=[]).push([fly,a]);
 for(const o of balls){const s=Math.hypot(o.vx,o.vy)||V;o.vx=Math.sin(a)*s;o.vy=-Math.cos(a)*s;o.last=-1;if(!fast)rings.push({x:o.x,y:o.y,r:26,l:1})}
 if(!fast){sfx.fling();store.set('flicked',++flicked);hint('')}return true}
let redo=null,flicked=store.get('flicked',0);

/* ---------- scoring ---------- */
// a trick counts the first time it's landed in a round, and pays when the shot is added up
const trickX=()=>has('flair')?topOf('flair',[2,2.5,3]):1.5;
function trick(k,x=W/2,y=200){if(phase==='title'||lesson||boss('tied')||b.tricks.includes(k))return;b.tricks.push(k);b.got.push(k);if(fast)return;popup(TRICK[k].n,x,y,2);sfx.near();feel('arm')}
const dud=c=>boss('dud')&&c.s===run.dud;
const lvP=s=>5+4*run.lv[s], lvM=s=>1+.5*run.lv[s]; // Points per hit, Mult per brick broken
const real=()=>run.ten.map((t,i)=>{let q=i;while(run.ten[q]?.id==='copy')q++;return[i,q===offI()?t:run.ten[q]||t]}).filter(([i])=>i!==offI());
const ctx=()=>({high:run.bi===2||raised(run.bi),n:b.n,hits:b.hits,cols:b.cols,match:b.match,walls:b.walls,ceil:b.ceil,last:b.hands===1,flicks:boss('tied')?0:b.flicks,flicked:b.flicked,lastN:b.lastN||0,free:slots()-run.ten.length,nt:run.ten.length,money:run.money,balls:run.flock.length,fly,tricks:b.tricks.length,lost:Math.max(0,maxHp()-run.hp),first:!b.fired,low:b.low});
// Every shot is also scored once more per perk, as if you didn't have it. The gap is what that perk was worth.
let alt=new Map();
const put1=(o,r)=>{if(r.p)o.p+=r.p;if(r.m)o.m+=r.m;if(r.x)o.m*=r.x},score=(r,by)=>{put1(b,r);for(const[j,o]of alt)if(j!==by)put1(o,r)};
const worth=j=>j.t>0?Math.round(j.w/j.t*100):0, scorer=k=>!!(TENANT[k].land||TENANT[k].brick)||['loft','flair','copy'].includes(k);
function add(r,by){if(!r)return'';score(r,by);if(r.$){run.money+=r.$}return r.p?'+'+fmt(r.p):r.m?'+'+fmt(r.m)+' Mult':r.x?'×'+r.x:r.$?'+$'+r.$:''}
function scoreBrick(c,x,y){
 b.n++;b.match=!!b.prev&&b.prev.s===c.s;b.streak=b.match?b.streak+1:1;b.prev={s:c.s};b.cols[c.s]++;b.set=false;if(c.s===b.ord){b.ord=(b.ord+1)%4;b.set=!b.ord}
 if(b.streak===4)trick('run',x,y-26);if(b.flicked&&++b.after===8)trick('flick',x,y-26);
 b.vary=b.match?1:b.vary+1;if(b.vary===TRICK.mix.k)trick('mix',x,y-26);
 b.when=[...b.when,fly].slice(-TRICK.rapid.k);if(b.when.length===TRICK.rapid.k&&fly-b.when[0]<=1)trick('rapid',x,y-26);
 if(run.flock.length>1&&fire&&!fire.q.length&&cnt(balls,o=>!o.dead)===1&&++b.lone===TRICK.last.k)trick('last',x,y-26);
 if(dud(c)){popup('Nothing',x,y,0);return}
 const e={...ctx(),set:b.set,col:Math.round((x-BW/2-X0)/(BW+GX)),row:Math.round((y-BH/2-Y0)/(BH+GY))},say=(r,t)=>{const s=add(r,run.ten[t]);if(!s||fast)return;if(t!=null){kick(t);badge(t,r)}if(t==null||r.x)popup(s,x,y+(t==null?0:16),r.x||r.$?2:1)};
 for(let k=b.n%5===0?1+real().reduce((s,[i,t])=>s+(t.id==='echo'?1+lvl(run.ten[i]):0),0):1;k--;){
  score({m:lvM(c.s)+(b.match?1:0)});
  say({n:{m:5},g:{$:1},x:{x:1.5}}[c.e]);
  for(const[i,t]of real())say(boosted(TENANT[t.id].brick?.(c,e),lvl(run.ten[i])),i)}
 if(b.streak>2)popup(b.streak+' in a row',x,y-12,1,'row');
 if(!fast&&!calm.matches&&flying<10)flyTo(boardPt(x,y),'#mm',{cls:'mote',ms:340});
 if(!fast){heat=Math.max(heat,hot01());}}
const hot01=()=>Math.min(.95,b.hits*.007+b.n*.025);
// restarts a CSS animation by swapping between two copies of it, which spares the page a forced layout every time
const again=(e,c)=>{const l=e.classList,two=l.contains(c);l.toggle(c,!two);l.toggle(c+'2',two)};
const kick=i=>{if(fast)return;const e=$('#ten').children[i];if(e)again(e,'hit')};
// what each tenant has added this shot, shown as a badge on its tile
let badges={};
function badge(i,r){const v=badges[i]||(badges[i]={p:0,m:0,x:1}),t=$('#ten').children[i];if(!t)return;v.p+=r.p||0;v.m+=r.m||0;v.x*=r.x||1;
 let e=t.querySelector('.bdg');if(!e){e=document.createElement('i');t.append(e)}{const c=v.m||v.x>1;e.classList.add('bdg','num');e.classList.toggle('mult',c);e.classList.toggle('chips',!c)}e.textContent=v.x>1?'×'+fmt(+v.x.toFixed(1)):'+'+fmt(v.m||v.p);again(e,'pop')}
const TIER=[[24,'Enormous shot'],[16,'Massive shot'],[10,'Huge shot'],[5,'Nice shot'],[1,'Shot'],[0,'No bricks']];
const wait=ms=>new Promise(r=>setTimeout(r,(opt.quick?.5:1)*(rush?.3:1)*ms));
let pauseNext=false; // pause was tapped while a shot was being scored
async function cashIn(){
 const tk=token,slab=$('#slab'),big=b.n>=5||b.p*b.m>b.target*.2,[sp,sm]=slab.querySelectorAll('.eq span'),tot=slab.querySelector('.sum');
 const eq=()=>{sp.textContent=short(b.p);sm.textContent=short(b.m)};
 if(!fast){rush=pauseNext=false;setPhase('score');hint('');slab.className='glass g2';slab.style.removeProperty('--w');tot.textContent='';slab.children[0].textContent=(b.clear?'Wall cleared':TIER.find(t=>b.n>=t[0])[1])+(b.n?', '+b.n+(b.n===1?' brick':' bricks'):'');eq();slab.classList.add('on');sfx.card(0);await wait(big?420:260)}
 if(tk!==token)return;let q=0;const x=ctx();
 for(const[i,t,u]of real().flatMap(([i,t])=>run.ten[i].up?[[i,t],[i,t,run.ten[i].up]]:[[i,t]])){if(tk!==token)return;const e=u?PLUS[u].e:boosted(TENANT[t.id].land?.(x,t),lvl(run.ten[i])),s=add(e,run.ten[i]);if(!s||fast)continue;if(tk!==token)return;
  const to=e.p?sp:sm;kick(i);badge(i,e);sfx.card(++q);
  const from=$('#ten').children[i]?.querySelector('svg');if(from)flyTo(from,to,{txt:s.replace(' Mult',''),cls:'chip num '+(e.p?'chips':'mult'),ms:(opt.quick||rush?.5:1)*300});
  await wait(290);if(tk!==token)return;calc();eq();pop(to);await wait(big?130:80)}
 // tricks come last, after every perk has had its say
 for(const k of b.got){score({x:trickX()});for(const[j,o]of alt)if(num('flair')===1&&(j.id==='flair'||j.id==='copy'&&real().some(([i,t])=>run.ten[i]===j&&t.id==='flair')))o.m*=1.5/trickX();if(fast)continue;if(tk!==token)return;slab.children[0].textContent=TRICK[k].n+' ×'+trickX();sfx.card(++q);calc();eq();pop(sm);await wait(420);if(tk!==token)return}
 if(b.rep){score({x:.5});if(!fast){slab.children[0].textContent='Too close to your last shot, half score';calc();eq();pop(sm);await wait(520);if(tk!==token)return}}
 const total=Math.round(b.p*b.m),top=!fast&&!lesson&&best.volley>=500&&total>best.volley;for(const[j,o]of alt){j.t=(j.t||0)+total;j.w=(j.w||0)+Math.max(0,total-Math.round(o.p*o.m))}alt.clear();
 if(!fast){if(tk!==token)return;
  if(lesson&&b.n){coach(lesson.n?'':'Hits give Points. Breaks give Mult. They multiply');if(!lesson.n)await wait(2300);if(tk!==token)return}
  // the two halves run together and become the total
  tot.textContent=fmt(total);slab.style.setProperty('--w',tot.offsetWidth+'px');tot.textContent='';slab.classList.add('merge');await wait(170);if(tk!==token)return;
  if(top)slab.children[0].textContent='Your best shot ever';const k=total/b.target;heat=clamp(Math.max(heat,.2+k*.8),0,1);shake=calm.matches?0:Math.min(10,k*12);rouse();sfx.total(clamp(k*1.6,0,1));
  roll(tot,total,'',big?380:220);await wait(k>.3?900:big?660:420);if(tk!==token)return;
  slab.classList.remove('on');flyTo(tot,'#pts',{txt:fmt(total),cls:'big num',ms:380});await wait(330);if(tk!==token)return}
 const n=b.n;b.score+=total;b.lastN=n;b.rep=false;redo=null;run.trk=(run.trk||0)+b.got.length;b.hands--;b.out=false;b.fired=(b.fired||0)+1;if(!b.bonus&&num('again')&&n>=topOf('again',[15,12,9])){b.bonus=1;b.hands++;if(!fast)hint('One shot back',1500)}
 run.vol++;run.best=Math.max(run.best,total);if(!fast){if(total>best.volley&&!lesson){best.volley=total;store.set('best',best)}}goals({n,clear:b.clear,ports:b.ports,bumps:b.bumps,got:b.got.length,tricks:b.tricks.length,after:b.after,air:fly,mono:Math.max(...b.cols)});
 const out=b.hands<=0;if(out&&b.score<b.target&&has('spare')&&b.score>=b.target*topOf('spare',[1/2,1/3,1/5])){run.ten.splice(run.ten.indexOf(top1('spare')),1);b.saved=true}
 const done=!lesson&&(b.saved||b.score>=b.target),hit=n>0,turned=b.flicked;pot();
 if(!fast){hud();if(done){b.fall=0;rouse();sfx.boom()}await(done&&!calm.matches?topFalls():wait(done?820:out?700:260));if(tk!==token)return;badges={};document.querySelectorAll('.bdg').forEach(e=>e.remove())}
 if(lesson)return taught(hit,turned);
 if(!fast)say(`${fmt(total)} points. ${done?'Round beaten':`${fmt(b.score)} of ${fmt(b.target)}, ${b.hands} ${b.hands===1?'shot':'shots'} left`}`);
 if(done)return winBlind();
 if(out)return lose('Out of shots');
 if(boss('heal'))for(const c of b.grid)if(c)c.hp=c.m;
 if(boss('shift'))for(const c of b.grid)if(isB(c)){c.s=(c.s+1+ri(3))%4;c.f=.5}
 if(has('stall')&&n>=topOf('stall',[8,6,4])){if(!fast)hint('The wall held',1500)}else descend(boss('press')?2:1);if(run.hp<=0){if(!fast){hud();await wait(900);if(tk!==token)return}return lose('Out of hearts')}marking();
 if(!fast){setPhase('play');if(pauseNext)menuPop();if(b.hands===1&&run.hp>0)hint('Last shot',1500)}hud();save()}
// the wall comes down bottom row first. The top row goes last, and it drags the next screen down with it.
// Both run on b.fall, so a slow frame holds up the bricks and the screen together
const topAt=()=>{if(b.lost)return .3;const i=b.grid.findIndex(q=>q);return i<0?.4:(ROWS-Math.floor(i/COLS))*.035+.125};
let felled=null;const topFalls=()=>new Promise(r=>{const done=()=>{clearTimeout(k);felled=null;r()},k=setTimeout(done,1500);felled={q:b,at:topAt(),done};rouse()});
let dropping=null;
function dropIn(){const s=$('#screen .scroll'),last=s.lastElementChild,h=8+Math.min(s.clientHeight,last?last.getBoundingClientRect().bottom-s.getBoundingClientRect().top+s.scrollTop:0),pull=1500*S;
 s.classList.remove('enter');B.classList.add('drop');dropping={s,h,pull,at:b.fall,T:Math.sqrt(h/pull)};dropStep();rouse()}
function dropStep(){const o=dropping;if(!o)return;const u=b.fall-o.at,v=u-o.T,k=v/.19;let y=0;if(v<0)y=o.pull*u*u-o.h;else if(k<1)y=-52*k*(1-k);
 if(v>=0&&!o.hit){o.hit=1;B.classList.add('landed');sfx.thud();if(phase==='won'&&run.bi===2){confetti();sfx.win()}}o.s.style.transform=y?`translateY(${y}px)`:'';$('#board').style.opacity=1-clamp(v/.25,0,1);if(v>.5)dropEnd()}
function dropEnd(){dropping.s.style.transform='';dropping=null;B.classList.remove('drop','landed');const q=$('#board').style;for(const k of['position','left','top','width','height','opacity'])q[k]=''}
// how runs really go, to tune the game by. Nothing is sent: it stays here until someone copies it from settings
const fresh0=()=>({v:1,from:today(),opens:0,secs:0,rounds:{},shots:0,flicks:0,tricks:0,perks:{},ups:{},ranks:{},fps:[0,0,0]}),stats=Object.assign(fresh0(),store.get('stats',{}));
const keepStats=()=>store.set('stats',stats),tally1=(o,k,i,n=1)=>{const l=o[k]??=[0,0,0,0];l[i]+=n};
const pstat=(k,i,n)=>{if(!fast&&!run?.tut)tally1(stats.perks,k,i,n)};
// one round over: played, won, shots it took, and by how much the target was beaten or missed
function roundStat(won){if(fast||run.tut)return;const k=(run.level>1?'L'+run.level+' ':'')+run.floor+'.'+(run.bi+1)+(run.bi===2&&run.floor>1?' '+(run.bosses?.at(-1)||''):'');tally1(stats.rounds,k,0);if(won)tally1(stats.rounds,k,1);tally1(stats.rounds,k,2,b.fired||0);tally1(stats.rounds,k,3,+Math.min(99,b.score/b.target).toFixed(2));stats.shots+=b.fired||0;stats.flicks+=b.fk||0;keepStats()}
// time played is added up between one thing happening and the next, so nothing has to tick
let since=0,spell=0;const clock=()=>{const n=performance.now();if(since)spell+=n-since;since=!document.hidden&&phase!=='title'&&!paused?n:0;if(spell<1000)return;const s=Math.floor(spell/1000);spell-=s*1000;stats.secs+=s;stats.ranks[best.rank||1]??=stats.secs};
addEventListener('pagehide',()=>{clock();keepStats()});for(const k of['visibilitychange','click'])document.addEventListener(k,clock);
const statText=()=>(clock(),'')+'Break It Down stats '+JSON.stringify({...stats,ver:VERSION,to:today(),rank:best.rank,xp:xp(),life:best.life,goals:best.goals.length,floor:best.floor,shot:best.volley,learned:store.get('learned',0),look:best.look,size:[innerWidth,innerHeight,devicePixelRatio],opt});
function winBlind(){roundStat(true);
 const pay=reward(run.bi),over=clamp(Math.floor(b.score/b.target)-1,0,5),hands=Math.min(5,b.hands),int=perk('int')?Math.min(10,Math.floor(run.money/4)):Math.min(5,Math.floor(run.money/5)),rent=ups('rent',[4,6,8]);if(run.bi===2)run.lv=run.lv.map(v=>v+ups('prize',[1,2,3]));
 run.ones=b.fired===1?(run.ones||0)+1:0;run.ten.forEach(j=>{if(j.id==='ext')j.v+=.25;if(j.id==='hot'&&b.fired===1)j.v+=.5;if(j.id==='melt')j.v=Math.max(1,j.v-.25)});
 run.pay=[['Round reward',pay],['Shots left',hands],['Extra score',over],['Interest',int],...rent?[['Bonus pay',rent]]:[]].filter(p=>p[1]);
 const fresh=run.bi===2&&run.floor>best.floor&&Object.values(HOUSE).find(h=>h.f===run.floor);run.won={saved:b.saved,n:blindName(run.bi),s:b.score,t:b.target,u:fresh?fresh.n:''};
 if(run.bi===2&&!fast){best.floor=Math.max(best.floor,run.floor);if(run.floor===8&&!run.day){if(!best.won.includes(run.house))best.won.push(run.house);best.lvl[run.house]=Math.max(lvOf(run.house),run.level||1)}}dayBest(beaten()+1);store.set('best',best);if(raised(run.bi))run.raises=(run.raises||0)+1;goals({win:true,bosses:facts().bosses+(run.bi===2?1:0),fin:b.lastN,over:b.score/b.target,fk:b.fk,canflick:!boss('tied'),shot:b.fired,hands:b.hands,saved:b.saved,raises:run.raises||0});
 if(fast)return'win';sfx.win();setPhase('won');save()}
function cashOut(){delete run.fresh;
 run.money+=run.pay.reduce((a,p)=>a+p[1],0);run.pay=null;
 const beat=run.bi===2&&run.floor===8;
 if(++run.bi>2){run.bi=0;run.floor++;run.hp=Math.min(maxHp(),run.hp+1);nextBoss();run.perkOffer=null}
 stock(true);run.beat=beat}
const dayAfter=(d,k)=>{const[y,m,q]=d.split('-').map(Number),t=new Date(Date.UTC(y,m-1,q+k));return t.toISOString().slice(0,10)};
// the daily streak still stands if you played today or yesterday
const streak=()=>best.streak&&[today(),dayAfter(today(),-1)].includes(best.streak.d)?best.streak.n:0;
// a finished run goes in the records, once
function log(r){if(fast||!r?.vol||r.logged||r.tut)return;r.logged=true;const l=best.life;l.n++;l.br+=r.broke||0;l.tr+=r.trk||0;l.bo=bossesOf(l)+r.floor-1;l.rd=(l.rd||0)+(r.floor-1)*3+r.bi;best.log=[{h:r.house,l:r.level||1,y:r.day||'',f:r.floor,i:r.bi,v:r.best||0,d:today()},...best.log].slice(0,10);store.set('best',best)}
// how many rounds a run has beaten, and the best of today's daily run
const beaten=()=>(run.floor-1)*3+run.bi;
function dayBest(n){if(!run.day||fast)return;if(best.day?.d!==run.day){if(best.day&&best.day.d>run.day)return;best.day={d:run.day,n:0};best.streak={d:run.day,n:best.streak?.d===dayAfter(run.day,-1)?best.streak.n+1:1}}best.day.n=Math.max(best.day.n,n)}
// bosses beaten in finished runs. Saves from before they were counted have it worked out from the rounds
const bossesOf=l=>l.bo??Math.floor((l.rd||0)/3);
const facts=(x={})=>{const l=best.life,q=run||store.get('run3',null)?.run,o=q&&!q.logged&&!q.tut?q:{};return{floor:best.floor,volley:best.volley,seen:best.seen.length,won:best.won,lvl:best.lvl,run:run?.tut?null:run,goals:best.goals.length,streak:streak(),runs:l.n||0,bricks:(l.br||0)+(o.broke||0),trk:(l.tr||0)+(o.trk||0),rounds:(l.rd||0)+(o.floor?(o.floor-1)*3+o.bi:0),bosses:bossesOf(l)+(o.floor?o.floor-1:0),learned:store.get('learned',0)===1,...x}};
const xp=(s=facts())=>s.bricks+10*s.trk+20*s.rounds;
const met=(o,s)=>o.p?o.p(s)[0]>=o.p(s)[1]:o.t(s);
function goals(x={}){if(fast||run?.tut&&!x.quiet)return[];const s=facts(x),got=Object.keys(GOAL).filter(k=>!best.goals.includes(k)&&met(GOAL[k],s));{const r=rankAt(xp(s));if(r>(best.rank||1)){for(let k=(best.rank||1)+1;k<=r;k++)got.push('rank'+k);best.rank=r}}
 if(got.length){best.goals.push(...got.filter(k=>GOAL[k]));store.set('best',best);if(x.quiet)return got;if(phase==='shop')got.forEach(toast);else if(run)run.fresh=[...run.fresh||[],...got]}return got}
function lose(why){run.why=why;run.lost=run.floor+', '+(run.bi<2?'round '+(run.bi+1):'boss');if(fast)return'lose';roundStat(false);for(const j of run.ten)if(scorer(j.id)&&j.t){pstat(j.id,2,worth(j));pstat(j.id,3)}stats.tricks+=run.trk||0;keepStats();dayBest(beaten());log(run);goals();store.set('best',best);store.set('run3',null);sfx.lose();const tk=++token;if(calm.matches||phase!=='score')return setPhase('over');b.lost=true;b.fall=0;shake=5;topFalls().then(()=>{if(tk===token)setPhase('over')})}

/* ---------- shop ---------- */
const TW=[70,25,8];
const odds=k=>TW[TENANT[k].r]*(TENANT[k].r&&perk('rare')?2:1);
// daily runs use the same perks for everyone, so what you've unlocked makes no difference there
const yours=k=>{const o=TENANT[k];return!o.g&&!o.rk||best.own.includes(k)||(o.g?best.goals.includes(o.g):best.rank>=o.rk)},owned=k=>run.day?!TENANT[k].g:yours(k);
function rollTenant(ex=[],min=0){const l=Object.keys(TENANT).filter(k=>owned(k)&&TENANT[k].r>=min&&!run.ten.some(j=>j.id===k)&&!ex.includes(k));let t=l.reduce((a,k)=>a+odds(k),0)*rnd();for(const k of l)if((t-=odds(k))<0)return k;return l[0]||'lodger'}
function rollGoods(ex){let q=rnd();if(run.flock.length>15)q*=.74; // a full bag has no use for another ball
 if(q<.56){const k=rollTenant(ex);return rnd()<.12?{t:'tenant',k,up:pick(Object.keys(PLUS))}:{t:'tenant',k}}if(q<.74)return{t:'plan',k:ri(4)};return{t:'ball',k:pick(Object.keys(BALL).slice(1))}}
function good(g){const o=g.t==='tenant'?TENANT[g.k]:g.t==='ball'?{...BALL[g.k],d:BALL[g.k].t}:g.t==='pack'?PACK[g.k]:g.t==='perk'?PERK[g.k]:g.t==='mix'?{...ENH[g.k],d:ENH[g.k].d+'. Turns up more often',c:'tw s-brick'}:{n:COL[g.k].n+' upgrade',i:'up-'+g.k,d:`${COL[g.k].n} bricks to level ${run.lv[g.k]+2}. +4 Points a hit, +0.5 Mult a brick`,c:'k'+g.k+' s-brick'};
 const p=(o.$||{plan:3,ball:5,perk:10}[g.t])+(g.up?3:0);
 return{n:o.n,i:g.t==='ball'?face(g.k):o.i,d:(g.sale?'Half price. ':'')+says(o,g.up),up:g.up,p:Math.max(1,Math.floor(p/2),(g.sale?Math.ceil(p/2):p)-perk('disc')+(hard(7)?1:0)), // never less than it sells for
 c:{tenant:g.t==='tenant'?tone(g.k):'',ball:'s-ball',pack:'tw s-pack',perk:'tm s-up'}[g.t]||o.c}}
function stock(fresh){if(fresh)run.rolls=0;else run.rolls=(run.rolls||0)+1;fixed('shop'+run.rolls,()=>fill(fresh))}
function fill(fresh){
 const it=[];for(let i=0;i<3+perk('shelf');i++)it.push({...rollGoods(it.map(g=>g.k)),sale:rnd()<.1});
 if(fresh){const p=shuffle(Object.keys(PACK)).filter(k=>run.flock.length<16||k!=='ball'&&k!=='dup');
  if(run.perkOffer==null){const l=Object.keys(PERK).filter(k=>(k!=='disc'||run.floor>2)&&(!run.perks.includes(k)||['hand','heart','slot','flick'].includes(k)&&perk(k)<2));run.perkOffer=pick(l)}
  run.shop={it,packs:[{t:'pack',k:p[0]},{t:'pack',k:p[1]}],roll:5-2*perk('roll')}}
 else run.shop.it=it;it.forEach(o=>o.t==='tenant'&&pstat(o.k,0))}
function buy(g){
 const o=good(g);if(run.money<o.p||g.sold)return false;
 if((g.t==='tenant'||g.t==='pack'&&(g.k==='tenant'||g.k==='rare'))&&run.ten.length>=slots()){alertPop('No free slot','Tap a perk to sell it first.');return false}
 if((g.t==='ball'||g.t==='pack'&&(g.k==='ball'||g.k==='dup'))&&run.flock.length>=16){alertPop('Set is full','Sixteen balls is the most you can fire.');return false}
 run.money-=o.p;for(const j of run.ten)if(j.id==='spend')j.v+=o.p;g.sold=true;sfx.buy();
 if(g.t==='tenant'){addTenant(g.k,g.up);pstat(g.k,1)}
 if(g.t==='plan')run.lv[g.k]++;
 if(g.t==='perk'){run.perks.push(g.k);if(g.k==='heart')run.hp=maxHp();if(g.k==='roll')run.shop.roll=Math.max(0,run.shop.roll-2)}
 if(g.t==='ball')run.flock.push(ball(g.k));
 if(g.t==='pack'&&!fast){openPack(g.k);run.pack={k:g.k,l:opts.map(o=>o.o?{t:o.t,id:o.o.id}:o)}}
 return true}
const worthText=j=>!scorer(j.id)||!j.t?'':worth(j)?`<p class="lead note">You’d have scored ${worth(j)}% less without it.</p>`:'';
const bestPerks=()=>{const l=run.ten.filter(worth).sort((a,z)=>worth(z)-worth(a)).slice(0,3);return l.length?`<div class="hd">Your best perks</div><div class="list g2">${l.map(j=>row(TENANT[j.id].i,tone(j.id),TENANT[j.id].n,`You’d have scored ${worth(j)}% less without it`,'')).join('')}</div>`:''};
const sellPrice=j=>Math.max(1,Math.floor((j.$||TENANT[j.id].$)/2));

/* ---------- physics ---------- */
const rad=()=>R*(has('wide')?1.5:1)*(boss('small')?.5:1), size=t=>Math.min(18,rad()*(t==='big'?2:1)), V=590;
function hurt(i,o,d,blast){
 const q=b.grid[i];if(!isB(q)||q.t<0)return false;
 if(o?.t==='paint'){if(o.ink==null)o.ink=q.s;else q.s=o.ink}
 if(o&&rnd()<ups('crit',[.15,.23,.3])){d*=3;if(!fast){const[x,y]=cellXY(i);rings.push({x:x+BW/2,y:y+BH/2,r:26,l:1})}}
 q.f=1;q.hp-=d;b.hits++;if(o){const l=Math.hypot(o.hx||o.vx,o.hy||o.vy)||1;q.nx=(o.hx||o.vx)/l*5;q.ny=(o.hy||o.vy)/l*5}
 // the first ball out, on the first brick it meets
 if(o&&o.k===0&&!o.kid&&!o.met){o.met=1;if(o.side>1)trick('bank',o.x,o.y)}
 if(!q.dead){if(phase!=='title'&&!dud(q)){score({p:lvP(q.s)});if(o?.loft)for(const[i,t]of real())if(t.id==='loft')score(boosted({p:30},lvl(run.ten[i])),run.ten[i])}}
 {const[x,y]=cellXY(i);b.at=[x+BW/2,y+BH/2]}dirty=true;if(!fast)sfx.hit(b.hits);
 if(q.hp>0)return false;
 b.grid[i]=null;const[x,y]=cellXY(i);
 if(!fast){sfx.brk(b.n);shards(x,y,q.s,8,o?.vx);husks.push({x,y,c:COL[q.s].c,l:1})}
 if(has('spread'))for(let w=topOf('spread',[1,2,3]),k=-w;k<=w;k++){if(!k)continue;const z=b.grid[i+k];if(isB(z)&&Math.floor((i+k)/COLS)===Math.floor(i/COLS)){z.s=q.s;z.f=Math.max(z.f,.5)}}
 if(q.e==='m'&&balls.length<40){const a=rnd()*6.28;balls.push({...mkBall({t:'plain'},a),x:x+BW/2,y:y+BH/2,kid:true})}
 let boom=q.e==='b',pop6=false;
 if(phase==='title')b.n++;
 else{scoreBrick(q,x+BW/2,y+BH/2);run.broke++;if(o&&!o.kid&&(o.brk=(o.brk||0)+1)===TRICK.solo.k)trick('solo',o.x,o.y);
  if(o?.t==='gold'&&!o.paid){o.paid=1;run.money++;popup('+$1',x+BW/2,y-6,2)}
  if(rnd()<ups('tip',[.08,.12,.16])){run.money++;popup('+$1',x+BW/2,y-6,2);if(!fast)kick(run.ten.findIndex(t=>t.id==='tip'))}
  if(o?.t==='grow'&&!o.kid){const f=run.flock.find(z=>z.id===o.id);if(f&&(f.v=(f.v||0)+1)%10===0){f.d=(f.d||0)+1;o.d++;popup('+1 damage',x+BW/2,y-6,2)}}
  for(const t of live()){if(t.id==='wreck')t.v++;if(t.id==='cap'&&!blast&&++t.v%[6,5,4][lvl(t)-1]===0)boom=pop6=true}} // bricks lost to an explosion don't count, or it feeds itself
 if(boom)blow(x+BW/2,y+BH/2,62,(pop6&&q.e!=='b'?1:3)+(run?.floor||1));
 {const r=Math.floor(i/COLS);if(b.rowN?.[r]>4&&!b.grid.slice(r*COLS,r*COLS+COLS).some(isB)){b.rowN[r]=0;trick('row',W/2,y+BH/2)}
  const c=i%COLS;if(b.colN?.[c]>=TRICK.col.k&&!b.grid.some((q,j)=>j%COLS===c&&isB(q))){b.colN[c]=0;trick('col',x+BW/2,200)}}
 if(!b.grid.some(isB)){if(phase!=='title'){score({x:2});b.clear=true;popup('Wall cleared ×2',W/2,150,2)}fixed('clear'+(b.fired||0),()=>{for(let r=0;r<4;r++)fillRow(r)});b.rowN=b.colN=null}
 return true}
const shards=(x,y,s,n,vx)=>{if(!calm.matches&&parts.length<150)parts.push(...bits(x,y,s,n,vx))};
function blow(x,y,rr,d){if(has('blast')){rr*=topOf('blast',[1.35,1.55,1.75]);d+=topOf('blast',[2,3,4])}if(!fast){sfx.boom();shake=calm.matches?0:Math.max(shake,6);rings.push({x,y,r:rr,l:1})}
 const n=b.n;b.grid.forEach((q,i)=>{if(!q)return;const[a,c]=cellXY(i),nx=clamp(x,a,a+BW),ny=clamp(y,c,c+BH);if(Math.hypot(nx-x,ny-y)<rr)hurt(i,null,d,true)});if(b.n-n>=TRICK.chain.k)trick('chain',x,y)}
let dirty=false,bolts=[],rings=[],husks=[],gust=0;
function near(o,skip){let bd=1e9,t=null;b.grid.forEach((q,i)=>{if(!isB(q)||i===skip||o.gonner?.has(i))return;const[x,y]=cellXY(i),dx=x+BW/2-o.x,dy=y+BH/2-o.y,d=dx*dx+dy*dy;if(d<bd){bd=d;t=[dx,dy]}});return t}
// a giant ball hurts everything it is touching, not just the brick it bounced off
function crush(o){b.grid.forEach((q,i)=>{if(!q||i===o.hit)return;const[x,y]=cellXY(i);if(Math.hypot(clamp(o.x,x,x+BW)-o.x,clamp(o.y,y,y+BH)-o.y)<o.r+5)hurt(i,o,o.dm())})}
const jag=(x,y,a,c)=>Array.from({length:7},(_,k)=>{const f=k/6,w=k%6?9:0;return[x+(a-x)*f+(rnd()-.5)*w*2,y+(c-y)*f+(rnd()-.5)*w*2]});
// after every hit, a ball with a power may set it off. Split-off balls can't split again.
function power(o){const c=BALL[o.t].ch;if(!c||o.kid||rnd()>=c*(1+ups('boost',GROW)))return;const s=Math.hypot(o.vx,o.vy),a=Math.atan2(o.vy,o.vx);
 if(o.t==='split'){if(balls.length>=40)return;const k=rnd()<.5?-.45:.45;balls.push({...o,kid:true,vx:Math.cos(a+k)*s,vy:Math.sin(a+k)*s,tr:[]})}
 if(o.t==='bomb')blow(o.x,o.y,78,4+2*((run?.floor||1)-1)+(o.d||0));
 if(o.t==='zap'){const l=shuffle(b.grid.map((q,i)=>isB(q)&&q.t>0?i:-1).filter(i=>i>=0)).slice(0,3);for(const i of l){const[x,y]=cellXY(i);if(!fast)bolts.push({p:jag(o.x,o.y,x+BW/2,y+BH/2),l:1});hurt(i,null,2+(run?.floor||1)+(o.d||0),true)}}
 if(o.t==='seek'){const t=near(o,o.hit);if(!t)return;const l=Math.hypot(...t)||1;o.vx=t[0]/l*s;o.vy=t[1]/l*s}
 if(!fast&&phase!=='title'){if(o.t!=='bomb')rings.push({x:o.x,y:o.y,r:24,l:1});if(time-(sfx.z||0)>.06){sfx.z=time;sfx.zap()}}}
// one move of one ball. dry runs (the aim line) pass on=false and hurt nothing.
function advance(o,h,on){
 const rr=o.r;o.x+=o.vx*h;o.y+=o.vy*h;let ev=0;
 if(o.x<rr){o.x=rr;o.vx=Math.abs(o.vx);ev=1}else if(o.x>W-rr){o.x=W-rr;o.vx=-Math.abs(o.vx);ev=1}
 if(o.y<rr){o.y=rr;o.vy=Math.abs(o.vy);ev=2}
 if(ev&&on){if(o.t==='rubber'&&(o.up||0)<5){o.up=(o.up||0)+1;o.d++}b.walls++;if(ev===2){b.ceil++;o.loft=true;if(!b.n)trick('back',o.x,40)}else o.side=(o.side||0)+1;sfx.wall()}
 if(ev)o.last=-1;
 if(o.port!=null){const[x,y]=cellXY(o.port);if(Math.hypot(o.x-x-BW/2,o.y-y-BH/2)>18+rr)o.port=null}
 const c0=Math.max(0,Math.floor((o.x-rr-X0)/(BW+GX))),c1=Math.min(COLS-1,Math.floor((o.x+rr-X0)/(BW+GX))),r0=Math.max(0,Math.floor((o.y-rr-Y0)/(BH+GY))),r1=Math.min(ROWS-1,Math.floor((o.y+rr-Y0)/(BH+GY)));
 for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
  const i=r*COLS+c,q=b.grid[i];if(!q||q.t<0||o.gonner?.has(i))continue;
  const x=X0+c*(BW+GX),y=Y0+r*(BH+GY),nx=clamp(o.x,x,x+BW),ny=clamp(o.y,y,y+BH),dx=o.x-nx,dy=o.y-ny;
  if(q.k==='bump'){const ax=o.x-x-BW/2,ay=o.y-y-BH/2,l=Math.hypot(ax,ay)||1;if(l>rr+15)continue;const nx=ax/l,ny=ay/l,s=o.vx*nx+o.vy*ny;o.x=x+BW/2+nx*(rr+15.2);o.y=y+BH/2+ny*(rr+15.2);if(s<0){o.vx-=2*s*nx;o.vy-=2*s*ny}
   if(on){q.f=1;score({p:15});b.bumps++;dirty=true;if(!fast){sfx.hit(b.hits);popup('+15',x+BW/2,y-4,0,'bump')}}return 1}
  // a gate lets a ball through from below and stops it from above. Late in a shot it gives up, so nothing is trapped for good
  if(q.k==='gate'){if(o.vy<=0||o.y>=y||dx*dx+dy*dy>rr*rr||on&&fly>13)continue;o.vy=-Math.abs(o.vy);o.y=y-rr;if(on){q.f=1;b.walls++;o.last=-1;sfx.wall()}return 1}
  if(q.k==='port'){if(o.port===i||Math.hypot(o.x-x-BW/2,o.y-y-BH/2)>18)continue;const j=pair(i);if(j<0)continue;const[ax,ay]=cellXY(j);if(on){b.grid[i].f=q.f=b.grid[j].f=1;b.ports++;if(!fast){sfx.load();rings.push({x:ax+BW/2,y:ay+BH/2,r:24,l:1})}o.tr=[]}o.port=j;o.x=ax+BW/2;o.y=ay+BH/2;o.last=-1;return 0}
  if(dx*dx+dy*dy>rr*rr)continue;
  if(q.k){const ox=o.vx>0?o.x+rr-x:x+BW-(o.x-rr),oy=o.vy>0?o.y+rr-y:y+BH-(o.y-rr);if(ox<oy){o.vx*=-1;o.x+=Math.sign(o.vx)*Math.min(ox,rr)}else{o.vy*=-1;o.y+=Math.sign(o.vy)*Math.min(oy,rr)}
   if(on){q.f=.6;b.walls++;if(q.k==='sw'&&!b.pow){b.pow=true;q.f=1;popup('Double damage',x+BW/2,y,2);if(!fast){sfx.near();rings.push({x:x+BW/2,y:y+BH/2,r:44,l:1})}}if(o.t==='rubber'&&(o.up||0)<5){o.up=(o.up||0)+1;o.d++}sfx.wall()}return 1}
  if(o.t==='ghost'){const p=o.past||(o.past=[]);if(p.includes(i))continue;if(p.length<2){p.push(i);o.gone=p.length;if(on)hurt(i,o,o.dm());continue}}
  // a shield covers the underside, so a ball below it bounces off as if it were steel
  if(q.a&&o.y>=y+BH){o.vy=Math.abs(o.vy);o.y=y+BH+rr
   if(on){q.f=.6;b.walls++;if(o.t==='rubber'&&(o.up||0)<5){o.up=(o.up||0)+1;o.d++}sfx.wall()}return 1}
  o.hx=o.vx;o.hy=o.vy;o.hit=i;
  const ends=q.hp<=o.dm(),thru=(on||o.gonner)&&ends&&has('drill');
  if(!thru){const ox=o.vx>0?o.x+rr-x:x+BW-(o.x-rr),oy=o.vy>0?o.y+rr-y:y+BH-(o.y-rr);
   if(ox<oy){o.vx*=-1;o.x+=Math.sign(o.vx)*Math.min(ox,rr)}else{o.vy*=-1;o.y+=Math.sign(o.vy)*Math.min(oy,rr)}}
  if(on)hurt(i,o,o.dm());else if(ends&&o.gonner){o.gonner.add(i);if(thru)return 4}return 3}
 return ev}
const mkBall=(q,a)=>({k:q.k,id:q.id,t:q.t,d:q.d||0,x:LX,y:LY,r:size(q.t),vx:Math.sin(a)*V,vy:-Math.cos(a)*V,tr:[],last:-1,dm(){return(BALL[this.t].d+(this.d||0)+ups('mitt',[1,2,3])+ups('drill',[0,1,2])+(this.k===0?ups('lead',[3,5,7]):0)+(this.t==='plain'?ups('plain',[1,2,3]):0)+(this.t==='lob'&&this.hy>0?3:0))*(b?.pow?2:1)}});
// steering, shared by the balls and the aim line so the line shows where a shot really goes
function pullIn(o,dt){if(o.y>=LINE)return;const t=near(o);if(t){const l=Math.hypot(...t)||1;o.vx+=t[0]/l*520*dt;o.vy+=t[1]/l*520*dt}}
const fall=(o,dt)=>{if(o.t==='lob')o.vy+=560*dt};
function keep(o,v){if(o.t!=='lob'&&Math.abs(o.vy)<v*.13)o.vy=(o.vy<0?-1:1)*v*.13;const s=Math.hypot(o.vx,o.vy);o.vx*=v/s;o.vy*=v/s}
function step(dt){
 time+=dt;for(const q of b.grid)if(q){q.t=Math.min(1,q.t+dt*3.2);q.f=Math.max(0,q.f-dt*5)}
 slide=Math.max(0,slide-dt*(30+slide*6.5));breach=Math.max(0,breach-dt*1.3);
 gust=boss('gale')?Math.sin(time*.8)*260:0;
 if(fire){fire.t-=dt;if(fire.t<=0&&fire.q.length){fire.t=.075;balls.push(mkBall(fire.q.shift(),fire.a));snap={x:0,y:7,t:0}}}
 if(!balls.length){if(fire&&!fire.q.length){fire=null;wantPlay=true}return}
 fly+=dt;while(redo?.length&&fly>=redo[0][0])flick(redo.shift()[1]);if(fly>8)trick('air');const mag=has('mag')&&phase!=='title',hurry=fly>5?Math.min(1.7,1+(fly-5)*.14):1;
 for(const o of[...balls]){
  if(gust)o.vx+=gust*dt;
  if(mag)pullIn(o,dt);fall(o,dt);
  if(fly>13)o.vy+=(fly-12)*260*dt;
  const v=V*hurry;keep(o,v);
  const N=Math.max(1,Math.ceil(v*dt/4)),h=dt/N;
  for(let k=0;k<N;k++){if(advance(o,h,true)===3){power(o);if(o.t==='big')crush(o);if(o.t==='glass'&&(o.cracks=(o.cracks||0)+1)>7){o.dead=true;if(!fast){sfx.clank();if(!calm.matches)for(let j=0;j<9;j++)parts.push({x:o.x,y:o.y,vx:(rnd()-.5)*220,vy:(rnd()-.5)*200,l:1,c:BALL.glass.c,s:3+rnd()*3})}break}}
   if(o.y>H-14&&o.vy>0&&o.t==='back'&&!o.back){o.back=1;o.y=H-15;o.vy*=-1;o.last=-1;sfx.clank();continue}
   if(o.y>H-14&&o.vy>0){if(phase!=='title'&&saves<ups('net',[3,5,7])){saves++;o.y=H-15;o.vy*=-1;o.last=-1;sfx.clank();continue}o.dead=o.home=true;break}}}
 if(!fast&&phase==='play')for(const o of balls)if(o.home&&!o.kid&&o.k!=null)rollHome(o);
 balls=fly>16?[]:balls.filter(o=>!o.dead)} // a shot never lasts more than 16 seconds
function path(a,len){const o=Object.assign(mkBall({k:0,t:['ghost','lob'].includes(run.flock[0].t)?run.flock[0].t:'plain',d:dmg(run.flock[0])-1},a),{r:size(run.flock[0].t)}),out=[],mag=has('mag'),F=1/60,n=Math.ceil(V*F/4),q=V*F/n;out.hit=null;o.gonner=new Set;let d=0,turns=0;
 while(d<len&&o.y<H-14){if(mag)pullIn(o,F);fall(o,F);keep(o,V);
  for(let k=0;k<n&&d<len&&o.y<H-14;k++){const e=advance(o,F/n,false);d+=q;if(e>2&&!out.hit)out.hit=[o.hit,o.x,o.y];if(e&&e<4&&++turns>5)return out;if(d%14<q)out.push(o.x,o.y)}}return out}
function botShot(){let best=null;const n=fast?6:3;for(let k=0;k<n;k++){const a=(rnd()*2-1)*1.2,o=mkBall({t:'plain'},a);let hits=0;for(let d=0;d<1500&&o.y<H-14;d+=5)if(advance(o,5/V,false)===3)hits++;if(!best||hits>best[1])best=[a,hits]}return best[0]}

/* ---------- draw ---------- */
/* The board is a stack of layers, so nothing is painted twice. bgc is the pane, painted once per size. wall holds the bricks and
   launcher that are sitting still, and only the ones that change are repainted. cv on top has just the things on the move, at no more
   than twice the size, because nobody can count the pixels in something that's flying. The glow, the hit count and the slow motion
   shade are plain elements, which cost nothing to fade */
const cv=$('#cv'),bgc=$('#bg'),wl=$('#wall'),pane=$('#pane'),glow=$('#glow'),countE=$('#count'),shade=$('#shade'),hintE=$('#hint'),tkE=$('#tk');let g=cv.getContext('2d'),S=1,DPR=1,D2=1;const cg=g,wg=wl.getContext('2d'),sprites=new Map();
let stale=true,laid='';const refresh=()=>{sprites.clear();stale=true};
function lay(){
 const w=$('#board').clientWidth,h=$('#board').clientHeight;if(!w||!h)return;
 H=clamp(W*h/w,446,510);LY=H-60;S=Math.min(w/W,h/H);DPR=Math.min(3,devicePixelRatio||1);D2=Math.min(2,DPR);spots=null;
 const cw=W*S,ch=H*S,key=[w,h,DPR].join();if(key!==laid){laid=key;const px=(v,q)=>Math.round(v*q);pane.style.cssText=`width:${cw}px;height:${ch}px;left:${(w-cw)/2}px;top:${Math.max(0,(h-ch)/2)}px`;
  cv.width=px(cw,D2);cv.height=px(ch,D2);bgc.width=wl.width=px(cw,DPR);bgc.height=wl.height=px(ch,DPR);refresh();bake();
  glow.style.background=`radial-gradient(circle ${ch}px at 50% 100%,var(--accent),transparent)`;shade.style.background=`radial-gradient(circle at 50% 42%,transparent ${cw*.2}px,rgba(0,0,0,.72) ${ch*.72}px)`;countE.style.top=300*S+'px';
  $('#board').style.setProperty('--hy',(h-ch)/2+(H-LINE+12)*S+'px');$('#board').style.setProperty('--ct',Math.max(0,(h-ch)/2)+'px');if(phase==='play'&&balls.length)ease=0;if(!awake&&b&&(phase==='play'||phase==='score'))draw(0)}rouse()}
// Continuous-curvature rounded rectangle.
function g2(c,x,y,w,h,r){const e=Math.min(r*1.5,w/2,h/2),k=e*.3;c.beginPath();c.moveTo(x+e,y);c.lineTo(x+w-e,y);c.bezierCurveTo(x+w-k,y,x+w,y+k,x+w,y+e);c.lineTo(x+w,y+h-e);c.bezierCurveTo(x+w,y+h-k,x+w-k,y+h,x+w-e,y+h);c.lineTo(x+e,y+h);c.bezierCurveTo(x+k,y+h,x,y+h-k,x,y+h-e);c.lineTo(x,y+e);c.bezierCurveTo(x,y+k,x+k,y,x+e,y);c.closePath()}
// Phosphor Icons (MIT): plus, star, dollar, bomb. The times sign is outlined from Nunito
const GLYPH={m:new Path2D('M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm40,112H136v32a8,8,0,0,1-16,0V136H88a8,8,0,0,1,0-16h32V88a8,8,0,0,1,16,0v32h32a8,8,0,0,1,0,16Z'),x:new Path2D('M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z'),n:new Path2D('M127.9 168.3L73.5 222.3Q63.5 232.7 52.1 231.7 40.8 230.8 32.9 223 25.1 215.2 24.4 204 23.7 192.9 34.1 182.5L88.1 128.4 33.6 73.5Q25.1 65.4 24.2 56.2 23.2 46.9 27.5 39.6 31.8 32.3 39.3 27.8 46.9 23.3 55.9 24.4 64.9 25.6 73.5 34.2L127.9 88.6 182.4 34.2Q192.9 23.7 204 24.4 215.1 25.2 223.2 33 231.2 40.8 232 51.9 232.7 63.1 222.2 73.5L167.7 128.4 221.8 182.5Q230.3 191 231.2 200 232.2 209 227.9 216.3 223.7 223.7 216.1 228.2 208.5 232.7 199.5 231.5 190.5 230.3 182.4 222.3'),g:new Path2D('M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm12,152h-4v8a8,8,0,0,1-16,0v-8H104a8,8,0,0,1,0-16h36a12,12,0,0,0,0-24H116a28,28,0,0,1,0-56h4V72a8,8,0,0,1,16,0v8h16a8,8,0,0,1,0,16H116a12,12,0,0,0,0,24h24a28,28,0,0,1,0,56Z'),b:new Path2D('M248,32h0a8,8,0,0,0-8,8,52.66,52.66,0,0,1-3.57,17.39C232.38,67.22,225.7,72,216,72c-11.06,0-18.85-9.76-29.49-24.65C176,32.66,164.12,16,144,16c-16.39,0-29,8.89-35.43,25a66.07,66.07,0,0,0-3.9,15H88A16,16,0,0,0,72,72v9.59A88,88,0,0,0,112,248h1.59A88,88,0,0,0,152,81.59V72a16,16,0,0,0-16-16H120.88a46.76,46.76,0,0,1,2.69-9.37C127.62,36.78,134.3,32,144,32c11.06,0,18.85,9.76,29.49,24.65C184,71.34,195.88,88,216,88c16.39,0,29-8.89,35.43-25A68.69,68.69,0,0,0,256,40,8,8,0,0,0,248,32ZM111.89,209.32A8,8,0,0,1,104,216a8.52,8.52,0,0,1-1.33-.11,57.5,57.5,0,0,1-46.57-46.57,8,8,0,1,1,15.78-2.64,41.29,41.29,0,0,0,33.43,33.43A8,8,0,0,1,111.89,209.32Z')};
const FACET=[null,[[1,0],[1,1],[.42,1]],[[0,1],[0,.62],[.5,.3],[1,.62],[1,1]],[[0,0],[.58,0],[.24,1],[0,1]]];
const MARK=[[[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]],[[0,-1],[1,.8],[-1,.8]],[[-.5,-.9],[.5,-.9],[1,0],[.5,.9],[-.5,.9],[-1,0]],[[0,-1.15],[1.05,0],[0,1.15],[-1.05,0]]]; // square, triangle, hexagon, diamond, the same as on the perks
function sprite(c,hp,hid,dd){
 const full=Math.ceil(hp/(c.m||hp)*8)/8,key=hid?'h':[c.s,c.e,hp,full,dd,c.a,wear.brick].join();if(sprites.size>400)sprites.clear();let q=sprites.get(key);if(q)return q;
 const z=S*DPR;q=document.createElement('canvas');q.width=Math.ceil((BW+2)*z);q.height=Math.ceil((BH+2)*z);const x=q.getContext('2d');x.scale(z,z);x.translate(1,1);
 const s=COL[c.s];g2(x,0,0,BW,BH,8);x.save();x.clip();
 const neon=!hid&&wear.brick==='neon';if(hid)x.fillStyle='#3a3a40';else x.fillStyle=neon?'#141418':s.c;
 x.fillRect(0,0,BW,BH);if(neon){x.globalAlpha=.26;x.fillStyle=s.c;x.fillRect(0,0,BW,BH);x.globalAlpha=1}
 
 // one plane in a slightly deeper tone, a different one for each color, so colors can be told apart without seeing the hue
 if(!hid&&FACET[c.s]){x.fillStyle=c.s===3?'rgba(255,255,255,.075)':'rgba(40,20,0,.085)';x.beginPath();for(const p of FACET[c.s])x.lineTo(p[0]*BW,p[1]*BH);x.closePath();x.fill()}
 if(!hid&&BRICKS[wear.brick])BRICKS[wear.brick](x);
 if(neon){x.strokeStyle=s.c;x.lineWidth=5;g2(x,0,0,BW,BH,8);x.stroke()}else{const l=x.createLinearGradient(0,0,0,BH);l.addColorStop(0,'rgba(255,255,255,.5)');l.addColorStop(.3,'rgba(255,255,255,.06)');l.addColorStop(1,'rgba(0,0,0,.16)');x.strokeStyle=l;x.lineWidth=1.6;g2(x,0,0,BW,BH,8);x.stroke()}
 if(!hid&&full<1&&!c.a){x.globalAlpha=.32;x.fillStyle='#000';g2(x,8,BH-5.5,BW-16,2.4,1.2);x.fill();x.globalAlpha=.75;x.fillStyle=neon?'#fff':s.ink;g2(x,8,BH-5.5,Math.max(2.4,(BW-16)*full),2.4,1.2);x.fill();x.globalAlpha=1}

 x.restore();
 const ink=hid?'#b9b9c2':neon?'#fff':s.ink,num=hp>999?'999':hp;x.fillStyle=ink;x.strokeStyle=ink;x.font='600 15.5px ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
 const mx=BW/2,my=BH/2-(c.a?3.2:!hid&&full<1?1.6:0);
 if(hid)x.fillText('?',mx,my+.8);
 else if(!c.e)x.fillText(num,mx,my+.8);
 else{const nudge=opt.shapes?4:0;x.fillText(num,mx+8-nudge,my+.8);const ix=mx-9-nudge*.6;
  x.save();x.translate(ix-8,my-8);x.scale(.0625,.0625);x.fill(GLYPH[c.e]);x.restore()}
 if(!hid&&opt.shapes){x.save();x.translate(BW-7.5,7.5);x.globalAlpha=.85;x.beginPath();for(const[u,v]of MARK[c.s])x.lineTo(u*3.7,v*3.7);x.closePath();x.fill();x.restore()}
 if(c.a){x.save();g2(x,0,0,BW,BH,8);x.clip();x.globalAlpha=1;x.fillStyle='#101012';x.fillRect(0,BH-7,BW,1.4);x.fillStyle='#eef1f0';x.fillRect(0,BH-5.6,BW,5.6);x.restore()}
 if(dd){x.globalAlpha=.62;g2(x,0,0,BW,BH,8);x.fillStyle='#101012';x.fill()}
 sprites.set(key,q);return q}
// steel, bumpers and portals, drawn round their own middle
function fixture(q){const f=q.f||0;
 if(q.k==='steel'){const l=g.createLinearGradient(0,-BH/2,0,BH/2);l.addColorStop(0,'#8b8e96');l.addColorStop(.5,'#676a72');l.addColorStop(1,'#4d5057');g.fillStyle=l;g2(g,-BW/2,-BH/2,BW,BH,6);g.fill();g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1;g2(g,-BW/2+3,-BH/2+3,BW-6,BH-6,4);g.stroke();if(f>0){g.globalAlpha*=f*.5;g.fillStyle='#fff';g2(g,-BW/2,-BH/2,BW,BH,6);g.fill()}return}
 if(q.k==='bump'){const r=15*(1+f*.16);g.fillStyle='#ecebe6';g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle='#26272b';g.beginPath();g.arc(0,0,r*.74,0,7);g.fill();g.fillStyle=f>.05?'#ebe4ae':'#b5ab6e';g.beginPath();g.arc(0,0,r*.46,0,7);g.fill();return}
 if(q.k==='gate'){const y=-BH/2+4;g.fillStyle='#b9d6e4';g2(g,-BW/2+1,y-3.5,BW-2,4.5,2.2);g.fill();g.globalAlpha*=.7;g.beginPath();g.moveTo(-5.5,y+14);g.lineTo(0,y+7.5);g.lineTo(5.5,y+14);g.lineWidth=2.2;g.lineJoin=g.lineCap='round';g.strokeStyle='#b9d6e4';g.stroke();if(f>0){g.globalAlpha*=f*.7;g.fillStyle='#fff';g2(g,-BW/2,y-4,BW,7,3);g.fill()}return}
 if(q.k==='sw'){const on=b.pow;g.fillStyle='#2b2c31';g2(g,-BW/2,-BH/2,BW,BH,13);g.fill();g.strokeStyle=on?'#ebe4ae':'#8b8e96';g.lineWidth=2.4;g2(g,-BW/2+1.5,-BH/2+1.5,BW-3,BH-3,12);g.stroke();g.fillStyle=on?'#ebe4ae':'#b5ab6e';g.beginPath();[[3,-10],[-7,2],[-1,2],[-3,10],[7,-2],[1,-2]].forEach(p=>g.lineTo(...p));g.closePath();g.fill();return}
 const a=calm.matches?0:time*2.2;g.fillStyle='#0c0d10';g.beginPath();g.arc(0,0,15,0,7);g.fill();g.lineCap='round';g.lineWidth=3.6;g.strokeStyle='#b9d6e4';for(let k=0;k<3;k++){g.beginPath();g.arc(0,0,14,a+k*2.09,a+k*2.09+1.5);g.stroke()}g.lineWidth=2;g.strokeStyle='rgba(185,214,228,.7)';for(let k=0;k<2;k++){g.beginPath();g.arc(0,0,8,-a*1.4+k*3.14,-a*1.4+k*3.14+2);g.stroke()}if(f>0){g.globalAlpha*=f*.7;g.fillStyle='#d9e8ef';g.beginPath();g.arc(0,0,14,0,7);g.fill()}}
// what you've picked to wear, checked against the goals so nothing locked can slip in
const wear={},has2=(w,k)=>{const o=LOOK[w]?.l[k];return!!o&&(o.g?best.goals.includes(o.g):best.rank>=o.rk)};
function dress(){for(const w in LOOK){const k=best.look?.[w];wear[w]=has2(w,k)?k:''}refresh();orbs.clear();resting=null;if(laid)bake();const m=wear.ball?`url(${shot('ball',wear.ball,60)})`:'none';document.documentElement.style.setProperty('--me',m);$('#bank')._h='';if(run&&phase!=='title')hud();rouse()}
// patterns for plain balls, drawn in a circle of radius 1
const BALLS={
 smile(c){c.fillStyle='#f4cf58';c.fillRect(-1,-1,2,2);c.fillStyle=c.strokeStyle='#2a2109';for(const s of[-1,1]){c.beginPath();c.ellipse(s*.34,-.24,.13,.2,0,0,7);c.fill()}c.lineWidth=.17;c.lineCap='round';c.beginPath();c.arc(0,.06,.52,.35,Math.PI-.35);c.stroke()},
 moon(c){c.fillStyle='#d5d3cb';c.fillRect(-1,-1,2,2);c.fillStyle='#a9a79f';for(const[x,y,q]of[[-.4,-.3,.3],[.4,.1,.36],[-.25,.5,.22],[.3,-.6,.17]]){c.beginPath();c.arc(x,y,q,0,7);c.fill()}},
 tennis(c){c.fillStyle='#cfe06a';c.fillRect(-1,-1,2,2);c.strokeStyle='#fbfff0';c.lineWidth=.2;for(const s of[-1,1]){c.beginPath();c.arc(s*1.25,0,.86,0,7);c.stroke()}},
 basket(c){c.fillStyle='#d9803f';c.fillRect(-1,-1,2,2);c.strokeStyle='#3a1d0c';c.lineWidth=.14;c.beginPath();c.moveTo(-1,0);c.lineTo(1,0);c.moveTo(0,-1);c.lineTo(0,1);c.stroke();for(const s of[-1,1]){c.beginPath();c.arc(s*1.2,0,.72,0,7);c.stroke()}},
 eight(c){c.fillStyle='#26272c';c.fillRect(-1,-1,2,2);c.fillStyle='#f6f5f0';c.beginPath();c.arc(0,0,.56,0,7);c.fill();c.strokeStyle='#17181b';c.lineWidth=.15;for(const[y,q]of[[-.17,.14],[.17,.18]]){c.beginPath();c.arc(0,y,q,0,7);c.stroke()}},
 melon(c){c.fillStyle='#5d9e55';c.fillRect(-1,-1,2,2);c.fillStyle='#eef3cf';c.beginPath();c.arc(0,0,.82,0,7);c.fill();c.fillStyle='#e0605c';c.beginPath();c.arc(0,0,.7,0,7);c.fill();c.fillStyle='#2b1512';for(let k=0;k<5;k++){const a=k*1.257-1.57;c.beginPath();c.ellipse(Math.cos(a)*.4,Math.sin(a)*.4,.07,.13,a+1.57,0,7);c.fill()}},
 beach(c){['#f4f3ef','#e2574f','#f4f3ef','#4f8fd9','#f4f3ef','#f0c04a'].forEach((q,k)=>{c.fillStyle=q;c.beginPath();c.moveTo(-.15,-.2);c.arc(-.15,-.2,2,k*1.0472,(k+1)*1.0472);c.fill()});c.fillStyle='#f4f3ef';c.beginPath();c.arc(-.15,-.2,.2,0,7);c.fill()},
 cookie(c){c.fillStyle='#cf9a5f';c.fillRect(-1,-1,2,2);c.fillStyle='#4a2a18';for(const[x,y,q]of[[-.4,-.35,.22],[.35,-.45,.17],[.05,.1,.21],[-.5,.35,.16],[.5,.3,.2],[.02,.68,.15]]){c.beginPath();c.arc(x,y,q,0,7);c.fill()}},
 earth(c){c.fillStyle='#3f7fc9';c.fillRect(-1,-1,2,2);c.fillStyle='#69b06a';for(const[x,y,a,z,t]of[[-.45,-.4,.42,.3,.5],[-.25,.4,.22,.4,-.3],[.5,-.15,.3,.45,.3],[.55,.6,.25,.14,0]]){c.beginPath();c.ellipse(x,y,a,z,t,0,7);c.fill()}c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=.13;c.lineCap='round';c.beginPath();c.moveTo(-.7,.08);c.quadraticCurveTo(-.2,-.1,.25,.12);c.moveTo(0,-.72);c.quadraticCurveTo(.3,-.8,.6,-.62);c.stroke()},
 yin(c){c.fillStyle='#f6f5f0';c.fillRect(-1,-1,2,2);c.fillStyle='#1d1e22';c.beginPath();c.arc(0,0,1,-1.5708,1.5708);c.arc(0,.5,.5,1.5708,-1.5708);c.arc(0,-.5,.5,1.5708,-1.5708,true);c.fill();c.beginPath();c.arc(0,-.5,.16,0,7);c.fill();c.fillStyle='#f6f5f0';c.beginPath();c.arc(0,.5,.16,0,7);c.fill()},
 crystal(c){['#d8f6f4','#9fd8e6','#7db6dc','#a9a4e6','#d3b8ee','#b8e6ee'].forEach((q,k)=>{c.fillStyle=q;c.beginPath();c.moveTo(0,0);c.arc(0,0,2,k*1.0472,(k+1)*1.0472);c.fill()});c.fillStyle='rgba(255,255,255,.7)';c.beginPath();for(let k=0;k<6;k++)c.lineTo(Math.cos(k*1.0472)*.5,Math.sin(k*1.0472)*.5);c.fill()},
 pearl(c){const l=c.createLinearGradient(-.8,-.8,.8,.8);[[0,'#fff6ee'],[.35,'#f3cfe0'],[.65,'#c4d4f3'],[1,'#c9efe0']].forEach(q=>l.addColorStop(...q));c.fillStyle=l;c.fillRect(-1,-1,2,2)},
 planet(c){for(const[y,q]of[[-1,'#e3c79a'],[-.55,'#c08f63'],[-.25,'#ecd8b4'],[.12,'#a8714f'],[.4,'#dcb88a'],[.72,'#c08f63']]){c.fillStyle=q;c.fillRect(-1,y,2,1.4)}c.fillStyle='#b4523c';c.beginPath();c.ellipse(.34,.28,.26,.16,0,0,7);c.fill()},
 disco(c){c.fillStyle='#8a8f9c';c.fillRect(-1,-1,2,2);const q=['#f7f7fb','#b9c3da','#e9b7cf','#a8dbe0','#6c7283','#f1e3a4'];for(let y=0;y<5;y++)for(let x=0;x<5;x++){c.fillStyle=q[(x*3+y*5+x*y)%6];c.fillRect(-1+x*.4+.03,-1+y*.4+.03,.34,.34)}}};
// one brick's finish, drawn over its color
const BRICKS={
 stitch(x){x.setLineDash([4,3]);x.lineWidth=1.3;x.strokeStyle='rgba(0,0,0,.34)';g2(x,3.4,4,BW-6.8,BH-6.8,5.5);x.stroke();x.strokeStyle='rgba(255,255,255,.62)';g2(x,3.4,3.2,BW-6.8,BH-6.8,5.5);x.stroke();x.setLineDash([])},
 polka(x){x.fillStyle='rgba(255,255,255,.3)';for(let q=0;q<4;q++)for(let k=0;k<6;k++){x.beginPath();x.arc(k*9+(q%2)*4.5,q*9,2.1,0,7);x.fill()}},
 check(x){x.fillStyle='rgba(0,0,0,.12)';for(let q=0;q<3;q++)for(let k=0;k<5;k++)if((q+k)%2)x.fillRect(k*9,q*9,9,9)},
 wave(x){x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=2.4;for(let y=3;y<30;y+=7){x.beginPath();for(let k=-2;k<=BW+2;k+=1.5)x.lineTo(k,y+Math.sin(k*.42)*1.9);x.stroke()}},
 candy(x){x.fillStyle='rgba(255,255,255,.2)';for(let k=-1;k<5;k++){x.beginPath();x.moveTo(k*14,BH);x.lineTo(k*14+7,BH);x.lineTo(k*14+7+BH*.7,0);x.lineTo(k*14+BH*.7,0);x.closePath();x.fill()}const l=x.createLinearGradient(0,0,0,BH*.45);l.addColorStop(0,'rgba(255,255,255,.4)');l.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=l;x.fillRect(0,0,BW,BH*.45)},
 blocks(x){for(const X of[7,BW-7])for(const Y of[7,BH-7]){x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.arc(X,Y+.9,3.7,0,7);x.fill();x.fillStyle='rgba(255,255,255,.34)';x.beginPath();x.arc(X,Y,3.5,0,7);x.fill()}},
 pixel(x){const u=4.5;for(let r=0;r<6;r++)for(let c=0;c<10;c++){const k=(r*7+c*5+r*c*3)%5;if(k>2)continue;x.fillStyle=k?'rgba(0,0,0,.09)':'rgba(255,255,255,.17)';x.fillRect(c*u,r*u,u,u)}},
 gem(x){const a=9,b=7,P=(c,...p)=>{x.fillStyle=c;x.beginPath();p.forEach(q=>x.lineTo(...q));x.closePath();x.fill()};P('rgba(255,255,255,.4)',[0,0],[BW,0],[BW-a,b],[a,b]);P('rgba(255,255,255,.16)',[0,0],[a,b],[a,BH-b],[0,BH]);P('rgba(0,0,0,.12)',[BW,0],[BW,BH],[BW-a,BH-b],[BW-a,b]);P('rgba(0,0,0,.27)',[0,BH],[a,BH-b],[BW-a,BH-b],[BW,BH])}};
// launchers. c is what the stretch is made of, rim its edge, d the top seen from above in a circle of radius 1
const pocket=c=>{c.fillStyle='rgba(12,12,14,.8)';c.beginPath();c.arc(0,0,.5,0,7);c.fill()};
const LAUNCH={
 wood:{c:'#8d5f3a',rim:'#c79a6a',d(c){c.fillStyle='#a87448';c.fillRect(-1,-1,2,2);c.strokeStyle='rgba(74,42,20,.55)';c.lineWidth=.07;for(const q of[.93,.78,.64]){c.beginPath();c.ellipse(.03,-.02,q,q*.95,.4,0,7);c.stroke()}c.lineWidth=.05;c.beginPath();c.moveTo(.5,.1);c.lineTo(1,.24);c.stroke();pocket(c)}},
 donut:{c:'#d79a5f',rim:'#efc391',d(c){c.fillStyle='#d79a5f';c.fillRect(-1,-1,2,2);c.fillStyle='#ee9fc0';c.beginPath();for(let k=0;k<=48;k++){const a=k/48*6.2832,q=.86+.055*Math.sin(a*7);c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.fill();c.lineWidth=.1;c.lineCap='round';['#fff','#7cc6e8','#f7dc6a','#8fd694','#fff','#e8605c','#7cc6e8','#f7dc6a','#8fd694','#e8605c'].forEach((q,k)=>{const a=k*.628+.2,m=k%2?.62:.72;c.strokeStyle=q;c.beginPath();c.moveTo(Math.cos(a)*m,Math.sin(a)*m);c.lineTo(Math.cos(a)*m+Math.cos(k*2.1)*.13,Math.sin(a)*m+Math.sin(k*2.1)*.13);c.stroke()});c.fillStyle='#b97b45';c.beginPath();c.arc(0,0,.47,0,7);c.fill();c.fillStyle='#141416';c.beginPath();c.arc(0,0,.4,0,7);c.fill()}},
 vinyl:{c:'#17181b',rim:'#5e6068',d(c){c.fillStyle='#141518';c.fillRect(-1,-1,2,2);c.lineWidth=.025;c.strokeStyle='rgba(255,255,255,.2)';for(const q of[.94,.86,.78,.7]){c.beginPath();c.arc(0,0,q,0,7);c.stroke()}c.fillStyle='rgba(255,255,255,.16)';for(const a of[-.9,2.24]){c.beginPath();c.moveTo(0,0);c.arc(0,0,1,a,a+.42);c.fill()}c.fillStyle='#d9693a';c.beginPath();c.arc(0,0,.6,0,7);c.fill()}},
 marble:{c:'#cfcfd2',rim:'#ffffff',d(c){c.fillStyle='#e4e3e1';c.fillRect(-1,-1,2,2);c.lineCap='round';for(const[w,q,p]of[[.09,'rgba(120,122,130,.5)',[-1,-.4,-.3,-.75,.3,-.5,1,-.85]],[.05,'rgba(90,92,100,.6)',[-.9,.5,-.4,.95,.2,.5,.95,.7]],[.05,'rgba(200,170,110,.7)',[.45,-1,.75,-.2,.6,.3,1,.5]]]){c.strokeStyle=q;c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1]);c.bezierCurveTo(...p.slice(2));c.stroke()}pocket(c)}},
 lava:{c:'#5a2017',rim:'#e8743c',d(c){c.fillStyle='#f08a3c';c.fillRect(-1,-1,2,2);c.fillStyle='#ffd27a';c.beginPath();c.arc(0,0,.62,0,7);c.fill();c.fillStyle='#33191a';for(let k=0;k<7;k++){const a=k*.8976,b=a+.72,m=k%2?.56:.64;c.beginPath();c.moveTo(Math.cos(a)*m,Math.sin(a)*m);c.lineTo(Math.cos(a-.03)*1.1,Math.sin(a-.03)*1.1);c.lineTo(Math.cos(b)*1.1,Math.sin(b)*1.1);c.lineTo(Math.cos(b)*(m+.06),Math.sin(b)*(m+.06));c.fill()}pocket(c)}},
 nebula:{c:'#2c2350',rim:'#9a86dc',d(c){c.fillStyle='#1b1838';c.fillRect(-1,-1,2,2);for(const[x,y,q,k]of[[-.6,-.4,.9,'200,90,170'],[.65,.1,.85,'70,130,220'],[-.1,.8,.7,'130,90,220']]){const l=c.createRadialGradient(x,y,0,x,y,q);l.addColorStop(0,`rgba(${k},.85)`);l.addColorStop(1,`rgba(${k},0)`);c.fillStyle=l;c.fillRect(-1,-1,2,2)}c.fillStyle='#fff';for(const[x,y,q]of[[-.7,.2,.05],[.3,-.78,.06],[.75,-.42,.04],[-.35,-.72,.035],[.5,.68,.05],[-.5,.66,.035]]){c.beginPath();c.arc(x,y,q,0,7);c.fill()}pocket(c)}},
 opal:{c:'#b9c9dc',rim:'#ffffff',d(c){const l=c.createConicGradient(.6,0,0);['#f7c9dd','#fbe8c0','#c4eed3','#bcdcf7','#d9c7f6','#f7c9dd'].forEach((q,k)=>l.addColorStop(k/5,q));c.fillStyle=l;c.fillRect(-1,-1,2,2);c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=.06;c.beginPath();c.arc(0,0,.78,3.4,5.2);c.stroke();pocket(c)}},
 royal:{c:'#a07a2e',rim:'#f6dc8e',d(c){const l=c.createConicGradient(0,0,0);['#f9e7ab','#b98a34','#f3d27a','#9a7028','#f9e7ab','#b98a34','#f3d27a','#9a7028','#f9e7ab'].forEach((q,k)=>l.addColorStop(k/8,q));c.fillStyle=l;c.fillRect(-1,-1,2,2);for(let k=0;k<6;k++){const a=k*1.0472-1.57;c.fillStyle=k%2?'#5f8fd6':'#c4484f';c.beginPath();c.arc(Math.cos(a)*.75,Math.sin(a)*.75,.115,0,7);c.fill();c.strokeStyle='rgba(70,48,12,.6)';c.lineWidth=.035;c.stroke()}pocket(c)}}};
Object.assign(LAUNCH,{
 cog:{c:'#6d7480',rim:'#aab2be',d(c){c.fillStyle='#3c4048';c.fillRect(-1,-1,2,2);c.fillStyle='#a3abb8';c.beginPath();for(let k=0;k<40;k++){const a=k/40*6.2832,q=k%5<3?.97:.76;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.fill();c.fillStyle='#7b838f';c.beginPath();c.arc(0,0,.64,0,7);c.fill();pocket(c)}},
 flower:{c:'#a7587a',rim:'#f3bdd0',d(c){c.fillStyle='#5a2c44';c.fillRect(-1,-1,2,2);for(let k=0;k<7;k++){const a=k*.8976;c.fillStyle=k%2?'#f0a3bf':'#f7c3d5';c.beginPath();c.ellipse(Math.cos(a)*.62,Math.sin(a)*.62,.4,.27,a,0,7);c.fill()}c.fillStyle='#e9b94f';c.beginPath();c.arc(0,0,.54,0,7);c.fill();c.fillStyle='#2a1c12';c.beginPath();c.arc(0,0,.43,0,7);c.fill()}},
 hole:{c:'#0b0a10',rim:'#f2a65a',d(c){c.fillStyle='#07060b';c.fillRect(-1,-1,2,2);const l=c.createRadialGradient(0,0,.42,0,0,1);[[0,'#fff3d6'],[.16,'#ffc56e'],[.45,'rgba(226,100,50,.85)'],[.8,'rgba(110,40,90,.5)'],[1,'rgba(20,10,30,0)']].forEach(q=>l.addColorStop(...q));c.fillStyle=l;c.fillRect(-1,-1,2,2);c.strokeStyle='rgba(255,240,210,.55)';c.lineWidth=.05;for(const[q,a]of[[.62,.4],[.76,2.6],[.88,4.4]]){c.beginPath();c.arc(0,0,q,a,a+1.7);c.stroke()}c.fillStyle='#000';c.beginPath();c.arc(0,0,.46,0,7);c.fill()}}});
// what flies off a brick when it breaks. f is how hard it falls, r how fast it fades, c its colors when it doesn't keep the brick's
const heartP=new Path2D('M0,.9C-1.5,-.1,-.9,-1.05,-.35,-.85C-.1,-.75,0,-.5,0,-.4C0,-.5,.1,-.75,.35,-.85C.9,-1.05,1.5,-.1,0,.9Z'),starP=new Path2D('M0,-1L.28,-.36L.97,-.31L.45,.14L.6,.82L0,.46L-.6,.82L-.45,.14L-.97,-.31L-.28,-.36Z');
const BURST={
 bubbles:{f:-190,r:1.3,s:1.25,d(p){g.lineWidth=.22;g.strokeStyle=p.c;g.beginPath();g.arc(0,0,.9,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(-.35,-.35,.2,0,7);g.fill()}},
 petals:{f:110,r:1.1,s:1.35,w:3,d(){g.beginPath();g.ellipse(0,0,1,.5,0,0,7);g.fill()}},
 coins:{f:620,r:1.4,s:1.15,c:['#e8c25a'],w:9,d(p){const k=Math.abs(Math.cos(p.a));g.rotate(-p.a);g.scale(Math.max(.15,k),1);g.beginPath();g.arc(0,0,1,0,7);g.fill();g.fillStyle='#fbe9a8';g.beginPath();g.arc(0,0,.62,0,7);g.fill()}},
 leaves:{f:85,r:1,s:1.5,w:2.4,c:['#e0a04a','#c9653f','#9fb45a','#d8c05c'],d(){g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(0,-.85,1,0);g.quadraticCurveTo(0,.85,-1,0);g.fill()}},
 notes:{f:-90,r:1.15,s:1.5,d(){g.beginPath();g.ellipse(-.3,.65,.42,.32,-.3,0,7);g.fill();g.fillRect(-.02,-.95,.17,1.6);g.beginPath();g.moveTo(.1,-.95);g.quadraticCurveTo(.3,-.45,.85,-.3);g.quadraticCurveTo(.45,-.05,.1,-.45);g.fill()}},
 hearts:{f:-60,r:1.25,s:1.35,d(){g.fill(heartP)}},
 stars:{f:260,r:1.4,s:1.5,w:5,d(){g.fill(starP)}},
 snow:{f:55,r:1,s:1.3,c:['#ffffff','#d5ebf8'],w:1.5,d(p){g.strokeStyle=p.c;g.lineWidth=.26;g.lineCap='round';g.beginPath();for(let k=0;k<3;k++){const x=Math.cos(k*1.0472),y=Math.sin(k*1.0472);g.moveTo(-x,-y);g.lineTo(x,y)}g.stroke()}},
 confetti:{f:300,r:1.1,s:1.2,w:8,c:['#e8605c','#f2c14e','#6cc79a','#5b9be0','#c98be0','#ffffff'],d(p){g.scale(1,Math.max(.2,Math.abs(Math.cos(p.a*1.7))));g.fillRect(-.9,-.5,1.8,1)}},
 sparks:{f:150,r:1.9,s:1,v:1.9,d(p){g.rotate(-p.a+Math.atan2(p.vy,p.vx));g.fillRect(-3.4,-.28,3.6,.56);g.fillStyle='#fff';g.beginPath();g.arc(0,0,.5,0,7);g.fill()}}};
// the bits one brick throws off
function bits(x,y,s,n,vx=0,k=wear.burst){const o=BURST[k],l=[];for(let i=0;i<n;i++)l.push({x:x+rnd()*BW,y:y+rnd()*BH,vx:(rnd()-.5)*190*(o?.v||1)+vx*.1,vy:(rnd()-.5)*170*(o?.v||1),l:1,c:o?.c?o.c[i%o.c.length]:COL[s].c,s:2.5+rnd()*4,...o&&{k,a:rnd()*6}});return l}
function mote(p,dt){const o=BURST[p.k];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(o?.f??430)*dt;p.l-=dt*(o?.r||1.7);if(p.l<=0)return;g.globalAlpha=p.l;g.fillStyle=p.c;if(!o){g.beginPath();g.arc(p.x,p.y,p.s*.42,0,7);g.fill();return}
 p.a+=dt*(o.w||0);if(o.f<120)p.vx*=Math.exp(-dt*1.6);const z=(2+p.s*.42)*o.s;g.save();g.translate(p.x,p.y);g.scale(z,z);g.rotate(p.a*(o.w?1:0)+(p.k==='hearts'||p.k==='notes'?Math.sin(p.a)*.3:0));o.d(p);g.restore()}
const BOARDS={
 grid(x,w,h,z){x.strokeStyle='rgba(150,190,230,.085)';x.lineWidth=z;for(let i=0;i<=16;i++){x.beginPath();x.moveTo(i*w/16,0);x.lineTo(i*w/16,h);x.stroke()}for(let y=0;y<h;y+=w/16){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}},
 dusk(x,w,h){const l=x.createLinearGradient(0,0,0,h);[[0,'rgba(48,34,66,.9)'],[.55,'rgba(70,38,56,.75)'],[1,'rgba(96,52,40,.7)']].forEach(q=>l.addColorStop(...q));x.fillStyle=l;x.fillRect(0,0,w,h)},
 ocean(x,w,h,z){const l=x.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(18,58,74,.9)');l.addColorStop(1,'rgba(5,16,30,.95)');x.fillStyle=l;x.fillRect(0,0,w,h);for(let k=0;k<4;k++){const a=x.createLinearGradient(0,0,0,h*.75);a.addColorStop(0,'rgba(160,225,235,.09)');a.addColorStop(1,'rgba(160,225,235,0)');x.fillStyle=a;x.beginPath();x.moveTo(w*(.1+k*.24),0);x.lineTo(w*(.2+k*.24),0);x.lineTo(w*(.12+k*.27),h*.75);x.lineTo(w*(-.1+k*.27),h*.75);x.fill()}},
 stars(x,w,h,z){const l=x.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(10,12,28,.95)');l.addColorStop(1,'rgba(20,18,38,.9)');x.fillStyle=l;x.fillRect(0,0,w,h);const q=dice('stars');for(let k=0;k<90;k++){x.globalAlpha=.12+q()*.5;x.fillStyle=k%7?'#fff':'#ffe2b0';x.beginPath();x.arc(q()*w,q()*h,(.4+q()*.9)*z,0,7);x.fill()}x.globalAlpha=1},
 aurora(x,w,h){x.fillStyle='rgba(8,14,20,.95)';x.fillRect(0,0,w,h);for(const[X,Y,R,c]of[[.2,.12,.62,'70,170,130'],[.75,.2,.6,'70,110,180'],[.5,.02,.5,'130,90,170']]){const l=x.createRadialGradient(X*w,Y*h,0,X*w,Y*h,R*w);l.addColorStop(0,`rgba(${c},.34)`);l.addColorStop(1,`rgba(${c},0)`);x.fillStyle=l;x.fillRect(0,0,w,h)}},
 forest(x,w,h){const l=x.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(24,46,38,.95)');l.addColorStop(1,'rgba(8,18,16,.95)');x.fillStyle=l;x.fillRect(0,0,w,h);[[.62,.05,.17,'rgba(20,42,34,.9)'],[.76,.02,.2,'rgba(12,29,24,.95)']].forEach(([y,o,s,c])=>{x.fillStyle=c;for(let k=-1;k<9;k++){const X=(k+o*9)*w*.13,q=s*h*(.8+.35*((k*37%5)/5));x.beginPath();x.moveTo(X-w*.09,h);x.lineTo(X,h*y-q*.4);x.lineTo(X+w*.09,h);x.fill()}})},
 hex(x,w,h,z){x.fillStyle='rgba(30,25,14,.8)';x.fillRect(0,0,w,h);const q=w/14;x.strokeStyle='rgba(232,186,90,.13)';x.lineWidth=z;for(let r=0;r*q*1.5<h+q;r++)for(let k=0;k<9;k++){const X=(k+(r%2)/2)*q*1.732,Y=r*q*1.5;x.beginPath();for(let i=0;i<6;i++)x.lineTo(X+q*Math.sin(i*1.0472),Y+q*Math.cos(i*1.0472));x.closePath();x.stroke()}},
 synth(x,w,h,z){const l=x.createLinearGradient(0,0,0,h);[[0,'rgba(20,12,44,.97)'],[.62,'rgba(74,24,82,.95)'],[.64,'rgba(18,10,34,.97)'],[1,'rgba(30,12,48,.97)']].forEach(q=>l.addColorStop(...q));x.fillStyle=l;x.fillRect(0,0,w,h);x.strokeStyle='rgba(226,110,190,.24)';x.lineWidth=z;const y=h*.63;for(let k=-9;k<=9;k++){x.beginPath();x.moveTo(w/2+k*w*.06,y);x.lineTo(w/2+k*w*.24,h);x.stroke()}for(let k=0;k<7;k++){const Y=y+(h-y)*(k/6)**1.8;x.beginPath();x.moveTo(0,Y);x.lineTo(w,Y);x.stroke()}},
 gold(x,w,h,z){const l=x.createLinearGradient(0,0,w,h);[[0,'rgba(58,46,22,.9)'],[.5,'rgba(28,23,14,.9)'],[1,'rgba(66,52,26,.9)']].forEach(q=>l.addColorStop(...q));x.fillStyle=l;x.fillRect(0,0,w,h);x.strokeStyle='rgba(226,196,111,.4)';x.lineWidth=1.5*z;g2(x,2.6*z,2.6*z,w-5.2*z,h-5.2*z,18*z);x.stroke()}};
function patterned(c,x,y,r,k){c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();c.translate(x,y);c.scale(r,r);BALLS[k](c);c.restore()}
// what comes down when a boss is beaten. d paints one piece between -1 and 1, z is its size, n how many, t the seconds it takes.
// up floats them from the bottom, out sends them off from a few bangs, tip turns them over as they fall
const PARTY={
 petals:{c:['#f3b6c4','#e58fa6','#fbdde4'],z:20,n:60,t:2.3,tip:1,d(x){x.beginPath();x.moveTo(0,.95);x.bezierCurveTo(-1.1,.1,-.65,-.95,0,-.6);x.bezierCurveTo(.65,-.95,1.1,.1,0,.95);x.fill()}},
 stream:{c:['#e8605c','#f2c14e','#6cc79a','#5b9be0','#c98be0'],z:44,n:42,t:2.2,d(x,c){x.lineWidth=.2;x.lineCap='round';x.strokeStyle=c;x.beginPath();x.moveTo(-.2,-.88);for(let k=0;k<4;k++)x.quadraticCurveTo(k%2?-.62:.62,-.66+k*.44,k%2?-.2:.2,-.44+k*.44);x.stroke()}},
 stars:{c:['#f2c14e','#fbe3a0','#ffffff'],z:26,n:55,t:1.9,d(x){x.fill(starP)}},
 cash:{c:['#8fc39a','#7ab487'],z:38,n:46,t:2.2,tip:1,d(x){x.fillRect(-.95,-.5,1.9,1);x.strokeStyle=x.fillStyle='#e4f2e4';x.lineWidth=.07;x.strokeRect(-.82,-.37,1.64,.74);x.beginPath();x.arc(0,0,.25,0,7);x.fill();for(const k of[-.6,.6]){x.beginPath();x.arc(k,0,.08,0,7);x.fill()}}},
 hearts:{c:['#e8605c','#f08fa0','#ffd0d8'],z:26,n:50,t:2.1,d(x){x.fill(heartP)}},
 ducks:{c:['#f2cb4e'],z:38,n:34,t:1.9,d(x){x.beginPath();x.moveTo(-.95,-.1);x.quadraticCurveTo(-.6,.12,-.1,.05);x.quadraticCurveTo(.75,-.05,.72,.35);x.quadraticCurveTo(.6,.85,-.1,.85);x.quadraticCurveTo(-.95,.85,-.95,-.1);x.fill();x.beginPath();x.arc(.3,-.32,.45,0,7);x.fill();x.fillStyle='#e58a3a';x.beginPath();x.ellipse(.8,-.24,.2,.12,0,0,7);x.fill();x.fillStyle='#2a2208';x.beginPath();x.arc(.42,-.42,.08,0,7);x.fill();x.fillStyle='rgba(150,100,10,.28)';x.beginPath();x.ellipse(-.15,.38,.36,.2,-.15,0,7);x.fill()}},
 balloon:{c:['#e8605c','#f2c14e','#6cc79a','#5b9be0','#c98be0'],z:62,n:26,t:3.1,up:1,d(x,c){x.lineWidth=.035;x.strokeStyle='rgba(255,255,255,.55)';x.beginPath();x.moveTo(0,.32);x.quadraticCurveTo(.16,.6,0,.95);x.stroke();x.beginPath();x.ellipse(0,-.34,.5,.6,0,0,7);x.fill();x.beginPath();x.moveTo(-.09,.36);x.lineTo(0,.22);x.lineTo(.09,.36);x.fill();x.fillStyle='rgba(255,255,255,.45)';x.beginPath();x.ellipse(-.2,-.58,.09,.17,.5,0,7);x.fill()}},
 works:{c:['#ff8a7a','#ffd36b','#8fe0b4','#8fc1ff','#e2a6f5'],z:44,n:192,t:1.35,out:24,d(x){x.globalAlpha=.55;x.beginPath();x.moveTo(-1,0);x.lineTo(.55,-.17);x.lineTo(.55,.17);x.fill();x.globalAlpha=1;x.beginPath();x.arc(.62,0,.24,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(.62,0,.11,0,7);x.fill()}}};
function piece(k,i){const o=PARTY[k],c=o.c[i%o.c.length],key='party|'+k+c;if(!pics.has(key)){const q=document.createElement('canvas'),z=q.width=q.height=Math.round(o.z*Math.min(3,DPR));const x=q.getContext('2d');x.translate(z/2,z/2);x.scale(z/2,z/2);x.fillStyle=c;o.d(x,c);pics.set(key,q.toDataURL())}return pics.get(key)}
// a small picture of a look, for the collection
const pics=new Map();
function shot(w,k,px){const key=w+k+px;if(pics.has(key))return pics.get(key);const q=document.createElement('canvas');q.width=q.height=px;const x=q.getContext('2d'),was=g,old=wear[w];g=x;wear[w]=k;
 if(w==='ball'){const r=px/2;paintOrb(r,r,r-.5,'plain','#ffffff')}
 else if(w==='trail'){const o={r:px*.13,tr:[]};for(let i=0;i<16;i++){const t=i/15;o.tr.push(px*(.12+t*.64),px*(.84-Math.sin(t*1.75)*.6))}tail(o,'#b3d7b5');paintOrb(o.tr[30],o.tr[31],o.r,'plain','#ffffff')}
 else if(w==='launch'){x.save();x.scale(px/52,px/52);goo(26,26,19,26,26,13,px/52);paintOrb(26,26,R,'plain','#ffffff');x.restore()}
 else if(w==='burst'){const q=dice('burst'+k),o=BURST[k];x.save();x.scale(px/56,px/56);x.globalAlpha=.28;x.fillStyle=COL[0].c;g2(x,8,18,40,22,7);x.fill();for(let i=0;i<9;i++){const a=i*.698+q()*.4,m=11+q()*9;mote({x:28+Math.cos(a)*m*1.15,y:28+Math.sin(a)*m,vx:Math.cos(a),vy:Math.sin(a),l:1,c:o?.c?o.c[i%o.c.length]:COL[i%4].c,s:3+q()*3,k:k||undefined,a:q()*6},0)}x.restore()}
 else if(w==='party'){const q=dice('party'+k),o=PARTY[k];if(o?.out){for(const[X,Y,m,c]of[[.4,.4,.26,1],[.75,.75,.14,3]])for(let i=0;i<10;i++){x.save();x.translate(px*X,px*Y);x.rotate(i*.6283);x.translate(px*m,0);x.scale(px*.13,px*.13);x.fillStyle=o.c[c];o.d(x,o.c[c]);x.restore()}}
  else[[.26,.24],[.7,.2],[.5,.52],[.2,.76],[.8,.76]].forEach(([X,Y],i)=>{const c=o?o.c[i%o.c.length]:COL[i%4].c,z=px*(o?.z>40?.2:.145);x.save();x.translate(px*X,px*Y);x.rotate((q()-.5)*(o?.up?.4:k==='ducks'?.7:1.8));x.fillStyle=c;if(o){x.scale(z,z);o.d(x,c)}else{g2(x,-px*.13,-px*.08,px*.26,px*.16,px*.05);x.fill()}x.restore()})}
 else if(w==='board'){x.fillStyle='#151518';x.fillRect(0,0,px,px);BOARDS[k]?.(x,px,px,px/60)}
 else{const z=S*DPR,s0=S,d0=DPR;S=px/60;DPR=1;sprites.clear();[[0,-9],[1,21]].forEach(([s,X],i)=>{x.drawImage(sprite({s:i?3:0,e:null,hp:i+1,m:i+1},i+1,false,false),(i?17:-4)*px/60,(i?32:3)*px/60)});S=s0;DPR=d0;sprites.clear()}
 g=was;wear[w]=old;const u=q.toDataURL();pics.set(key,u);return u}
function bake(){ // a dark pane with a little light at the top and a hairline round it, drawn once per size
 const x=bgc.getContext('2d'),w=bgc.width,h=bgc.height,z=S*DPR,l=x.createLinearGradient(0,0,0,h);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.save();g2(x,0,0,w,h,20*z);x.clip();l.addColorStop(0,'rgba(28,28,31,.7)');l.addColorStop(1,'rgba(12,12,14,.7)');x.fillStyle=l;x.fillRect(0,0,w,h);if(wear.board)BOARDS[wear.board](x,w,h,z);
 g2(x,.4*z,.4*z,w-.8*z,h-.8*z,20*z);x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=.8*z;x.stroke();x.restore()}
// accent: the Penrose scale. Celadon at rest, through pistachio, gold and burnt orange, to red flat out, softened so nothing shouts. Blended in OKLCH, the short way round.
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4, gam=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
function lch(h){const[r,g,b]=[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255)),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b),A=1.9779984951*l-2.428592205*m+.4505937099*s,Q=.0259040371*l+.7827717662*m-.808675766*s;return[.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(A,Q),Math.atan2(Q,A)]}
function hex([L,C,h]){const a=C*Math.cos(h),q=C*Math.sin(h),l=(L+.3963377774*a+.2158037573*q)**3,m=(L-.1055613458*a-.0638541728*q)**3,s=(L-.0894841775*a-1.291485548*q)**3;return'#'+[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>Math.round(clamp(gam(clamp(v,0,1)),0,1)*255).toString(16).padStart(2,'0')).join('')}
const COOL=lch('#b0d4b1'),HOT=lch('#b05a56');
const LUT=Array.from({length:41},(_,i)=>{const t=clamp((i/40-.1)/.85,0,1);let d=HOT[2]-COOL[2];d=Math.atan2(Math.sin(d),Math.cos(d));return hex([COOL[0]+(HOT[0]-COOL[0])*t,COOL[1]+(HOT[1]-COOL[1])*t,COOL[2]+d*t])});
let acc='',lit=9;const ringE=$('#ring');
function tint(){const c=LUT[Math.round(clamp(heat,0,1)*40)];if(c!==acc){acc=c;ringE.style.setProperty('--accent',c);if(Math.abs(heat-lit)>.12||heat<.03){lit=heat;glow.style.setProperty('--accent',c)}}}

let pops=[],tally=0;
function popup(t,x,y,k,id){if(fast||phase==='title')return;g.font='800 23px ui-rounded,-apple-system,system-ui,sans-serif';const w=g.measureText(t).width/2+8;x=clamp(x,w,W-w);const old=id&&pops.find(p=>p.id===id);if(old){Object.assign(old,{t,x,y,l:1});return}pops.push({t,x,y,k,id,l:1});if(pops.length>14)pops.shift()}
const tallyTo=()=>phase==='play'&&hintE.classList.contains('hide')?1:0;
// fades an element, and skips the write when the change is too small to see
const fade=(e,v)=>{v=v<.004?0:v;if(Math.abs((e._o??-1)-v)<(v?.004:1e-9))return;if(!v!==!(e._o??1))e.hidden=!v;e._o=v;e.style.opacity=v};
// the bricks at rest. cells remembers what is painted where, so a frame where nothing changed paints nothing
let cells=[],base='',jolted=false,counted=-1,countAt=0;
const low=()=>(LAST-(boss('press')?2:1))*COLS;
function brick(q,i,x,y,fog){if(q.k){g.save();g.translate(x+BW/2,y+BH/2);fixture(q);g.restore()}else g.drawImage(sprite(q,q.hp,fog,phase!=='title'&&dud(q)),x-1,y-1,BW+2,BH+2)}
function draw(dt){
 const z=S*D2,zw=S*DPR,rest0=rested();g=cg;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,cv.width,cv.height);
 g.setTransform(z,0,0,z,0,0);wg.setTransform(zw,0,0,zw,0,0);wg.globalAlpha=1;
 if(stale){stale=false;cells=[];base='';wg.clearRect(0,0,W,H)}
 fade(glow,heat>.02?heat*.1:0);
 if(shake>.1){const t=`translate(${(rnd()-.5)*shake*S}px,${(rnd()-.5)*shake*S}px)`;wl.style.transform=cv.style.transform=t;jolted=true;shake*=Math.pow(.004,dt)}else if(jolted){jolted=false;wl.style.transform=cv.style.transform=''}
 g.save();if(slide>0||b.fall!=null||b.grid.some(q=>q&&q.t<1)){g2(g,0,0,W,H,20);g.clip()} // only a moving wall can reach the round corners
 if(gust){g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=1.5;g.lineCap='round';for(let i=0;i<9;i++){const x=((i*71+time*gust*1.6)%(W+60)+W+60)%(W+60)-30;g.beginPath();g.moveTo(x,215+i*19%170);g.lineTo(x+gust*.17,215+i*19%170);g.stroke()}}
 tally+=(tallyTo()-tally)*Math.min(1,dt*9);
 {const on=phase!=='title'&&b.hits>1&&tally>.02,f=Math.min(1,b.hits/90),n=performance.now(); // the hit count sits large behind the wall
  if(on&&b.hits!==counted&&(n-countAt>90||!balls.length)){countAt=n;counted=b.hits;countE.textContent=counted;countE.style.fontSize=(110+f*50)*S+'px'}fade(countE,on&&!land1?(.07+f*.09)*tally:0)}
 const fog=boss('fog'),danger=phase==='play'&&canAim(),line=low(),pow=b.pow,wait=[];let near=false;if(b.fall!=null)b.fall+=dt;
 for(let i=0;i<b.grid.length;i++){const q=b.grid[i],c=cells[i];
  const x=X0+(i%COLS)*(BW+GX),y=Y0+Math.floor(i/COLS)*(BH+GY);if(q&&!q.k&&i>=line)near=true;
  // at rest, and either painted already or waiting to be
  if(q&&q.t>=1&&!q.in&&!(q.f>0)&&!q.z&&q.k!=='port'&&b.fall==null&&!(slide>0)&&Math.abs(q.nx||0)<.2&&Math.abs(q.ny||0)<.2){q.nx=q.ny=0;
   const dd=!q.k&&phase!=='title'&&dud(q);
   if(!c||c.hp!==q.hp||c.m!==q.m||c.s!==q.s||c.e!==q.e||c.a!==q.a||c.k!==q.k||c.dd!==dd||c.fog!==fog||q.k==='sw'&&c.pow!==pow){if(c)wipe(i,x,y);wait.push(i)}
   if(danger&&i>=line){g.globalAlpha=rest0?.8:.45+.45*Math.sin(time*5);g.strokeStyle='#c76f6a';g.lineWidth=2.2;g2(g,x-2,y-2,BW+4,BH+4,9.5);g.stroke();g.globalAlpha=1}
   continue}
  if(c)wipe(i,x,y);if(!q||q.t<=0)continue;
  const t=q.t,e=1-Math.pow(1-t,3),dy=q.in?t<.72?-(1-(t/.72)**2)*(y+BH+20):Math.sin((t-.72)/.28*Math.PI)*-5:(1-e)*-40-slide,n=Math.exp(-dt*16),ox=q.nx||0,oy=q.ny||0;q.nx=ox*n;q.ny=oy*n;if(q.in&&t>=1)delete q.in;g.globalAlpha=q.in?1:Math.min(1,t*2.5);
  if(b.fall!=null){const f=b.lost?Math.max(0,b.fall-.12):Math.max(0,b.fall-(ROWS-Math.floor(i/COLS))*.035-(i*37%11)*.012);if(calm.matches)g.globalAlpha=Math.max(0,1-b.fall*4);else{g.save();g.translate(x+BW/2,y+BH/2+f*f*1500-f*70);if(!b.lost)g.rotate(f*((i*53%9)-4)*.35);if(q.k)fixture(q);else g.drawImage(sprite(q,q.hp,fog,false),-BW/2-1,-BH/2-1,BW+2,BH+2);if(b.lost){g.globalAlpha=Math.min(.62,b.fall*4);g.fillStyle='#0c0c0e';g2(g,-BW/2,-BH/2,BW,BH,8);g.fill()}g.restore()}if(!calm.matches)continue}
  brick(q,i,x+ox,y+dy+oy,fog);if(q.k)continue;
  if(q.f>0){g.globalAlpha=q.f*.6;g.fillStyle='#fff';g2(g,x+ox,y+oy,BW,BH,8);g.fill()}
  if(q.z){const X=x+ox+BW-1,Yy=y+dy+oy+1;g.globalAlpha=1;for(const[r,c]of[[8.5,'#101012'],[7,'#fff'],[4.6,'#b05a56'],[2,'#fff']]){g.fillStyle=c;g.beginPath();g.arc(X,Yy,r,0,7);g.fill()}}
  if(danger&&i>=line){g.globalAlpha=rest0?.8:.45+.45*Math.sin(time*5);g.strokeStyle='#c76f6a';g.lineWidth=2.2;g2(g,x-2,y-2,BW+4,BH+4,9.5);g.stroke()}}
 // bricks that have just come to rest go onto the wall together, not one at a time while a shot is still hitting them
 if(wait.length){const set=!balls.length||wait.length>11;if(set)g=wg;g.globalAlpha=1;for(const i of wait){const q=b.grid[i];brick(q,i,X0+(i%COLS)*(BW+GX),Y0+Math.floor(i/COLS)*(BH+GY),fog);if(set)cells[i]={hp:q.hp,m:q.m,s:q.s,e:q.e,a:q.a,k:q.k,dd:!q.k&&phase!=='title'&&dud(q),fog,pow}}g=cg}
 g.globalAlpha=1;if(b.land&&!b.grid.some(q=>q?.in&&q.t<.72)){b.land=0;if(b.boss){sfx.boom();shake=7}else sfx.thud()}
 for(const o of husks){o.l-=dt*4.5;if(o.l>0){const e=(1-o.l)*9;g.globalAlpha=o.l*.75;g.fillStyle=o.c;g2(g,o.x-e,o.y-e*.7,BW+e*2,BH+e*1.4,8+e*.5);g.fill()}}
 husks=husks.filter(o=>o.l>0);
 g.globalAlpha=1;
 for(const p of parts)mote(p,dt);
 parts=parts.filter(p=>p.l>0);g.globalAlpha=1;
 for(const p of pops){p.l-=dt*1.35;if(p.l<=0)continue;const e=calm.matches?0:(1-p.l)*30,z=p.k===2?22:15;g.globalAlpha=Math.min(1,p.l*2.2);g.font=`800 ${z+(p.l>.85?(p.l-.85)*40:0)}px ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.lineJoin='round';g.strokeStyle='rgba(12,12,14,.78)';g.strokeText(p.t,p.x,p.y-e);g.fillStyle=/^[+×]/.test(p.t)?['#c9e8ca','#f2bd97','#ebe4ae'][p.k]:'#fff';g.fillText(p.t,p.x,p.y-e)}
 pops=pops.filter(p=>p.l>0);g.globalAlpha=1;
 for(const o of bolts){o.l-=dt*3.6;if(o.l>0){g.globalAlpha=Math.min(1,o.l*1.4);g.lineCap=g.lineJoin='round';for(const[c,w]of[['rgba(228,219,164,.35)',7],['#f7f2d8',2]]){g.strokeStyle=c;g.lineWidth=w*o.l;g.beginPath();o.p.forEach(p=>g.lineTo(...p));g.stroke()}}}
 bolts=bolts.filter(o=>o.l>0);g.globalAlpha=1;
 for(const o of rings){o.l-=dt*3;if(o.l>0){g.globalAlpha=o.l;g.strokeStyle='#e6dcc0';g.lineWidth=2+o.l*9;g.beginPath();g.arc(o.x,o.y,o.r*(1.1-o.l*.6),0,7);g.stroke()}}
 rings=rings.filter(o=>o.l>0);g.globalAlpha=1;
 if(breach>0){const l=g.createLinearGradient(0,LINE-90,0,H);l.addColorStop(0,'rgba(176,90,86,0)');l.addColorStop(1,'rgba(176,90,86,.5)');g.globalAlpha=breach;g.fillStyle=l;g.fillRect(0,LINE-90,W,H);g.globalAlpha=1}
 // the launcher: a drop of glass that stretches as you pull and snaps back when you let go
 const nx=phase==='score'?null:fire?fire.q[0]:!balls.length?(run?run.flock[0]:{t:'plain'}):null,rr=size(nx?.t);let[bx,by]=pullAt();
 if(pull&&aimed()&&canAim()){
  if(!has('tight')&&!boss('dark')){const p=path(aimOf(),perk('eye')?920:460);g.fillStyle=boss('same')&&near2(aimOf())?'#c76f6a':'#fff';for(let k=2;k<p.length;k+=2){const f=k/p.length;g.globalAlpha=1-.8*f;g.beginPath();g.arc(p[k],p[k+1],2.7-1.5*f,0,7);g.fill()}
   if(p.hit){const[i,hx,hy]=p.hit,[x,y]=cellXY(i);g.globalAlpha=.95;g.strokeStyle='#fff';g.lineWidth=2;g2(g,x-2,y-2,BW+4,BH+4,9.5);g.stroke();g.globalAlpha=.35;g.beginPath();g.arc(hx,hy,rr,0,7);g.fill()}g.globalAlpha=1}
  else{const a=aimOf();g.fillStyle='#fff';for(let k=2;k<5;k++){g.globalAlpha=1-k*.18;g.beginPath();g.arc(LX+Math.sin(a)*k*13,LY-Math.cos(a)*k*13,2.4,0,7);g.fill()}g.globalAlpha=1}}
 else if(snap){snap.t+=dt;const f=calm.matches?0:Math.exp(-snap.t*8)*Math.cos(snap.t*26);bx=LX+snap.x*f;by=LY+snap.y*f;if(snap.t>.7)snap=null}
 // sitting still it belongs to the wall, with the line and the marks beside it
 const still=!pull&&!snap||Math.hypot(bx-LX,by-LY)<.3&&!snap;if(!still){goo(LX,LY,19,bx,by,rr+6.5,z);if(nx)orb(bx,by,rr,nx.t)}
 const tk=trickMarks();
 if(phase!=='title'){const n=(phase==='play'||phase==='score')&&b.flicks?Math.min(b.flicks,5):0,k=[near,still?rr+(nx?.t||''):'',tk?.key,n,!balls.length].join('|');
  if(k!==base){base=k;g=wg;g.clearRect(0,LINE-5,W,H-LINE+5);g.strokeStyle=near?'#c76f6a':'rgba(255,255,255,.2)';g.lineWidth=near?2:1;g.setLineDash([5,7]);g.beginPath();g.moveTo(12,LINE);g.lineTo(W-12,LINE);g.stroke();g.setLineDash([]);
   if(still){rest(rr+6.5,zw);if(nx)orb(LX,LY,rr,nx.t)}if(tk)tk.paint();
   g.lineCap=g.lineJoin='round';for(let k=0;k<n;k++){const x=LX+42+k*22;g.globalAlpha=balls.length?1:.55;g.save();g.translate(x-8,LY-9);g.scale(.066,.066);g.strokeStyle='#ecebe6';g.lineWidth=30;g.stroke(TURN);g.restore()}g.globalAlpha=1;g=cg}}
 fade(shade,slow);if(slow>0){g.globalAlpha=slow;
  for(const o of balls){const l=g.createRadialGradient(o.x,o.y,o.r*.6,o.x,o.y,o.r*4.2);l.addColorStop(0,'rgba(255,255,255,.2)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.beginPath();g.arc(o.x,o.y,o.r*4.2,0,7);g.fill()}g.globalAlpha=1}
 flickMarks();if(tk?.say)tk.say();if(pull?.id==='demo')finger(pull.dx,pull.dy,pull.o);if(frozen())showFlick()
 for(const o of balls){ // the smear is the ball's real path over the last few frames
  o.tr.push(o.x,o.y);{const max=14+(wear.trail?8:0)+(LOOK.trail.l[wear.trail]?.long?14:0)+Math.round(slow*17)*2;while(o.tr.length>max)o.tr.splice(0,2)}
  if(!calm.matches)tail(o,o.t==='plain'?acc:o.ink!=null?COL[o.ink].c:BALL[o.t].c);
  orb(o.x,o.y,o.r,o.gone>2?'plain':o.t,o.ink!=null?COL[o.ink].c:undefined)}
 g.restore()}
function wipe(i,x,y){cells[i]=undefined;wg.clearRect(x-GX/2,y-GY/2,BW+GX,BH+GY)}

// flicks left sit beside the launcher, and while you pull back every ball shows where it would go
// the trick icons, drawn once per size
let trickArt=null;
function trickIcons(){const px=Math.ceil(18*S*DPR);if(trickArt?.px===px)return trickArt;trickArt={px};for(const k in TRICK){const s=document.querySelector('#i-'+TRICK[k].i).innerHTML;for(const[n,c]of[['off','#ecebe6'],['on','#b3d7b5']]){const i=new Image;i.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${px}" height="${px}" fill="${c}" color="${c}">${s}</svg>`);i.onload=()=>{const q=document.createElement('canvas');q.width=q.height=px;q.getContext('2d').drawImage(i,0,0,px,px);if(trickArt?.px===px){trickArt[k+n]=q;trickArt.n=(trickArt.n||0)+1;if(paused&&trickArt.n===2*Object.keys(TRICK).length&&phase==='play')draw(0);rouse()}}}}return trickArt}
const tricky=()=>best.floor>0||best.life.tr>0||!!run&&(run.floor>1||run.trk>0||b.tricks.length>0); // not until they'd mean something to you
// They sit left of the launcher in two rows. Tapping them opens the list, dragging from them still aims. For the first four rounds their names go by, a row at a time
const TX=i=>LX-60-(5-i%6)*26,TY=i=>LY+(i<6?-21:3);let walk=null,named=store.get('named',0),tkAt='';
function trickMarks(){const e=tkE,on=!lesson&&tricky()&&(phase==='play'||phase==='score')&&!!run&&!boss('tied'),tap=on&&phase==='play'&&canAim();if(e.hidden===tap)e.hidden=!tap;if(!on)return;
 if(laid!==tkAt){tkAt=laid;const h=Math.max(46,52*S);e.style.cssText=`left:${pane.offsetLeft+(TX(0)-7)*S}px;top:${pane.offsetTop+LY*S-h/2}px;width:${(TX(5)-TX(0)+32)*S}px;height:${h}px`}
 const art=trickIcons(),dim=pull&&aimed()?.35:1,ks=Object.keys(TRICK);
 if(named<4&&tap&&!b.fired&&walk?.b!==b&&!pull&&!$('#intro').classList.contains('on')){walk={b,t:time,o:named%2*6};store.set('named',++named)}
 const n=walk?.b===b&&!b.fired&&tap&&!(pull&&aimed())?(k=>k>=0&&k<6?walk.o+k:-1)(Math.floor((time-walk.t-.3)/1.1)):-1;
 return{key:[b.tricks.join(),n,dim,art.n,art.px].join(),paint(){ks.forEach((k,i)=>{const got=b.tricks.includes(k),m=art[k+(got?'on':'off')];if(!m)return;g.globalAlpha=(got||i===n?1:.5)*dim;g.drawImage(m,TX(i),TY(i),18,18)});g.globalAlpha=1},say(){
 if(n>=0){const f=(time-walk.t-.3)/1.1-n%6,s=TRICK[ks[n]].n;g.font='600 14px ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif';const w=g.measureText(s).width+22,x=clamp(TX(n)+9-w/2,8,W-w-8);g.globalAlpha=Math.min(1,f*7,(1-f)*7);g2(g,x,LY-57,w,27,13);g.fillStyle='#3a3a40';g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x+w/2,LY-43);g.globalAlpha=1}}}}
const TURN=new Path2D('M60 196A84 84 0 1 1 196 172M232 132L196 176L150 142');
function flickMarks(){const a=flAim();if(a!=null){g.fillStyle='#fff';for(const o of balls)for(let k=1;k<6;k++){g.globalAlpha=1-k*.15;g.beginPath();g.arc(o.x+Math.sin(a)*(o.r+k*12),o.y-Math.cos(a)*(o.r+k*12),3-k*.3,0,7);g.fill()}g.globalAlpha=1}}
// one tapered shape along the path, so the smear is even from end to end
const SX=new Float64Array(64),SY=new Float64Array(64);
function tail(o,c){const w=LOOK.trail.l[wear.trail];if(w?.dots){const p=o.tr,n=p.length/2;for(let k=0;k<n;k++){const f=k/n,j=(k*37%11)/11-.5;g.globalAlpha=f*.9;g.fillStyle=w.c[k%w.c.length];g.beginPath();g.arc(p[k*2]+j*o.r*1.5,p[k*2+1]+((k*53%7)/7-.5)*o.r*1.5,o.r*(.12+.24*f),0,7);g.fill()}g.globalAlpha=1;return}
 if(w?.sq){const p=o.tr,n=p.length/2,s=o.r*.95;for(let k=0;k<n-1;k+=2){g.globalAlpha=.15+.75*k/n;g.fillStyle=w.c[Math.floor(k/n*w.c.length)];const q=s*(.5+.5*k/n);g.fillRect(Math.round(p[k*2]/3)*3-q/2,Math.round(p[k*2+1]/3)*3-q/2,q,q)}g.globalAlpha=1;return}
 if(w?.ring){const p=o.tr,n=p.length/2;g.fillStyle='#fff';for(let k=0;k<n-1;k+=2){g.globalAlpha=.05+.2*k/n;g.beginPath();g.arc(p[k*2],p[k*2+1],o.r*(.5+.45*k/n),0,7);g.fill()}g.globalAlpha=1;return}
 const p=o.tr,n=p.length/2;if(n<3)return;for(let k=0;k<n;k++){const a=Math.max(0,k-1)*2,z=Math.min(n-1,k+1)*2,dx=p[z]-p[a],dy=p[z+1]-p[a+1],l=(Math.hypot(dx,dy)||1)/(o.r*.86*k/(n-1)||1e-9);SX[k]=dy/l;SY[k]=dx/l}
 const e=(n-1)*2,s=g.createLinearGradient(p[0],p[1],p[e],p[e+1]);if(w)w.c.forEach((q,i,l)=>s.addColorStop(i/(l.length-1),q+Math.round(215*Math.min(1,(i+.0)/(l.length-1)*1.25)).toString(16).padStart(2,'0')));else{s.addColorStop(0,c+'00');s.addColorStop(1,c+'80')}g.fillStyle=s;g.beginPath();for(let k=0;k<n;k++)g.lineTo(p[k*2]-SX[k],p[k*2+1]+SY[k]);for(let k=n;k--;)g.lineTo(p[k*2]+SX[k],p[k*2+1]-SY[k]);g.fill()}
function pullAt(){if(!pull)return[LX,LY];const l=Math.hypot(pull.dx,pull.dy)||1,k=130*(1-Math.exp(-l/130))/l*.42;return[LX+pull.dx*k,Math.min(H-16,LY+pull.dy*k)]}
let resting=null;
function rest(br,z){const R=64,X=Math.floor((LX-R)*z)/z,Y=Math.floor((LY-R)*z)/z,k=[br,z,LY,wear.launch].join('|');if(resting?.k!==k){const q=document.createElement('canvas');q.width=q.height=Math.ceil(R*2*z+1);const was=g;g=q.getContext('2d');g.scale(z,z);goo(LX-X,LY-Y,19,LX-X,LY-Y,br,z);g=was;resting={k,q}}const w=resting.q.width/z;g.drawImage(resting.q,X,Y,w,w)}
function goo(ax,ay,ar,bx,by,br,z){
 const d=Math.hypot(bx-ax,by-ay),t=Math.atan2(by-ay,bx-ax),nx=-Math.sin(t),ny=Math.cos(t),w=Math.min(ar,br)*Math.max(.35,1-d/90),mx=(ax+bx)/2,my=(ay+by)/2;
 // three overlapping pieces: shadow, then rims, then fills, so no seam shows between them
 const p=[new Path2D(),new Path2D()];p[0].arc(ax,ay,ar,0,7);p[1].arc(bx,by,br,0,7);
 if(d>3){const q=new Path2D();q.moveTo(ax+nx*ar,ay+ny*ar);q.quadraticCurveTo(mx+nx*w,my+ny*w,bx+nx*br,by+ny*br);q.lineTo(bx-nx*br,by-ny*br);q.quadraticCurveTo(mx-nx*w,my-ny*w,ax-nx*ar,ay-ny*ar);q.closePath();p.push(q)}
 const m=LAUNCH[wear.launch];g.lineJoin='round';g.fillStyle=m?m.c:'#1f2023';g.save();g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=18*z;g.shadowOffsetY=7*z;for(const q of p)g.fill(q);g.restore();
 g.lineWidth=2;g.strokeStyle=m?m.rim:'#73757c';for(const q of p)g.stroke(q);
 if(m){g.fillStyle=m.c;for(const q of p)g.fill(q);for(const[x,y,q]of d>3?[[ax,ay,ar],[bx,by,br]]:[[ax,ay,ar]]){g.save();g.beginPath();g.arc(x,y,q,0,7);g.clip();g.translate(x,y);g.scale(q,q);m.d(g);g.restore()}return}
 const l=g.createLinearGradient(0,ay-ar,0,Math.max(ay+ar,by+br));l.addColorStop(0,'#5b5d64');l.addColorStop(.16,'#2f3034');l.addColorStop(.7,'#1f2023');l.addColorStop(1,'#101012');g.fillStyle=l;for(const q of p)g.fill(q)}
const orbs=new Map();
function orb(x,y,r,t,c=BALL[t].c){const key=t+c+r+'|'+S*DPR+(t==='plain'?wear.ball:'');let q=orbs.get(key);if(!q){if(orbs.size>120)orbs.clear();const z=S*DPR,n=Math.ceil((r+1)*2*z);q=document.createElement('canvas');q.width=q.height=n;const was=g;g=q.getContext('2d');g.scale(z,z);paintOrb(n/z/2,n/z/2,r,t,c);g=was;orbs.set(key,q)}const w=q.width/(S*DPR);g.drawImage(q,x-w/2,y-w/2,w,w)}
function paintOrb(x,y,r,t,c){g.globalAlpha=t==='ghost'?.78:t==='glass'?.7:1;const d=()=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()};g.fillStyle=t==='plain'?'#f4f3ef':c;if(t==='plain'&&wear.ball)patterned(g,x,y,r,wear.ball);else d();
 let l=g.createRadialGradient(x,y-r*.3,r*.5,x,y-r*.1,r*1.15);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(1,'rgba(0,0,0,.26)');g.fillStyle=l;d();
 l=g.createRadialGradient(x-r*.2,y-r*.5,0,x-r*.2,y-r*.5,r*1.1);l.addColorStop(0,'rgba(255,255,255,.5)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;d();g.globalAlpha=1}
let last=0;
// hold the screen during a shot and time drags: the balls, sparks, sounds and taps all stretch together
/* ---------- practice: three shots that teach the basics by doing them. Nothing in it is saved or counted ---------- */
let lesson=null;
const WALLS=[['01230123','12301230','.230123.'],['01230123','12301230','23012301','30123012'],['..0123..','.123012.','','','','','','..2..1..']];
// time stands still until you touch, so there's no way to miss the moment
const frozen=()=>lesson?.n===1&&phase==='play'&&!paused&&balls.length>0&&!fire?.q.length&&fly>.5&&!b.flicked&&!hold;
const coach=s=>{const e=$('#coach p');if(e.textContent!==s){e.textContent=s;if(s)say(s)}};
function learn(){const home=phase==='title'&&!rookie();save();token++;back=null;$('#pop').className='';lesson={n:0,home};makeRun();run.tut=1;makeRound();b.target=5000;b.hands=3;teachStep(0)}
function teachStep(n,again){lesson.n=n;b.grid=Array(COLS*ROWS).fill(null);WALLS[n].forEach((l,r)=>[...l].forEach((c,i)=>{if(c!=='.')b.grid[(r+2)*COLS+i]={s:+c,e:null,hp:1,m:1,t:-i*.03,f:0}}));
 b.hands=3-n;b.fired=0;b.flicks=n?1:0;b.tricks=[];enterPlay();coach(again||['Pull back and let go','Shoot again','Clear the low bricks before the wall drops past the line'][n])}
// what the captions say while a shot is in the air
function tutor(){if(lesson.n!==1||phase!=='play'||!balls.length||!b.flicked&&!hold&&!frozen())return;coach(b.flicked?'That’s a flick. You get one every round':hold?'Pull back and let go':'Now touch and hold')}
async function taught(hit,flicked){const n=lesson.n,tk=token,next=()=>tk===token&&lesson;
 if(!n)return teachStep(hit?1:0,hit?'':'Aim at the bricks and try again');
 if(n===1)return teachStep(flicked?2:1,flicked?'':'Shoot again, then touch and hold');
 const hp=run.hp;descend(1);hud();coach(run.hp<hp?'They got through. That costs a heart':'Nothing got through');await wait(1900);if(!next())return;
 store.set('learned',1);const won=goals({quiet:1,run:null});const go=lesson.home?'Done':store.get('run3',null)?'Back to your run':rookie()?'Play':'Done';
 open(`<h3>You’re ready</h3><div class="scroll">${row('check','tn','Fill the ring','Reach the score before your shots run out','')}${row('pk-lodger','r0','Buy perks','You get money for every round. Perks make each shot worth more','')}${row('heart','tn','Guard your hearts','Lose all three and the run is over','')}${won.includes('tut')?freshRow('tut'):''}</div>${bts(`<button class="btn go" data-a="learned">${go}</button>`)}`,{lock:1})}
function learned(){if(!store.get('learned',0))store.set('learned',2);const home=lesson?.home;lesson=null;token++;$('#pop').className='';paused=false;run=null;balls=[];fire=null;const s=home?null:store.get('run3',null);if(s)load(s);else if(!home&&rookie()){makeRun();startRound()}else setPhase('title')}
let hold=null,slow=0,moment=0; // moment is the short slow down when a shot reaches the target
const aloft=()=>phase==='play'&&!paused&&!!(fire||balls.length),warp=()=>1-.72*slow,sag=()=>phase==='play'?slow:0;
function slowly(raw){moment=Math.max(0,moment-raw);const to=(hold||moment||frozen())&&aloft()?1:0,was=slow;if(slow===to)return;slow=to?Math.min(1,slow+raw/.2):Math.max(0,slow-raw/.32);if(to&&!was)sfx.sink();if(!to&&was===1&&phase==='play')sfx.rise();
 $('#app').classList.toggle('slow',to===1&&!!hold);if(desk){const t=ac.currentTime;desk.top.frequency.setTargetAtTime(4200-2900*slow,t,.05);desk.wet.gain.setTargetAtTime(.16+.3*slow,t,.05);desk.low.gain.setTargetAtTime(4+4*slow,t,.05)}}
const letUp=e=>{if(e&&hold!=null&&e.timeStamp-pressed>220)spent=e.timeStamp;const a=e&&(e.type==='pointerup'||e.type==='touchend'||e.type==='keyup')&&!paused?flAim():null;hold=null;fl=null;if(a!=null){spent=e.timeStamp;flick(a)}};
const flMove=(x,y)=>{if(!fl)return;touched=performance.now();ask();const was=flAim();fl.dx=x-fl.x;fl.dy=y-fl.y;const n=flAim();if(n==null)return;const s=Math.round(n/.12);if(was==null)feel('arm');else if(s!==fl.n)ui.tick(.6);fl.n=s};
function finger(dx,dy,o,press=1){const x=LX+104+dx,y=LY-150+dy;g.globalAlpha=o*.28;g.fillStyle='#fff';g.beginPath();g.arc(x,y,21*press,0,7);g.fill();g.globalAlpha=o*.8;g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();g.globalAlpha=1}
// the same finger holding, then pulling, with every ball showing where it would go
function showFlick(){const k=calm.matches||rested()?.6:performance.now()%3000/3000,m=clamp((k-.3)/.35,0,1),e=m*m*(3-2*m),o=clamp((.85-k)/.08,0,1);if(!o)return;fl={dx:34*e,dy:88*e};flickMarks();fl=null;finger(34*e,88*e,o,1.5-.5*Math.min(1,k/.15))}
// a finger that shows the pull until you've taken your first shot ever
function demo(t){const on=phase==='play'&&!paused&&run&&(lesson?!lesson.n:!run.vol&&rookie()&&store.get('learned',0)!==1)&&canAim()&&(!pull||pull.id==='demo')&&!$('#intro').classList.contains('on');if(!on){if(pull?.id==='demo')pull=null;return}
 const k=calm.matches||rested()?.6:t%2800/2800,m=clamp((k-.12)/.45,0,1),e=m*m*(3-2*m);pull={id:'demo',dx:34*e,dy:88*e,o:Math.min(1,k/.1)*clamp((.8-k)/.08,0,1)};if(k>.8)pull.dx=pull.dy=0}
/* How often to draw. Up to 60 a second while anything is really moving, whatever the screen can do, 30 for a slow pulse, and never while
   the board sits still. Then there's no frame and no timer at all: the game is asleep until rouse() is called, by a touch or by whatever
   changed the board. Pulses and demonstrations settle too, once you've left them alone for a few seconds */
let pend=0,nap=0,gap=10,brisk=false,awake=false,touched=0,calcAt=0;const REST=6000;
const rested=()=>performance.now()-touched>REST,ask=()=>{pend=pend||requestAnimationFrame(frame)},later=ms=>{nap=nap||setTimeout(()=>{nap=0;ask()},ms)};
function rouse(){if(fast)return;brisk=false;gap=10;if(nap){clearTimeout(nap);nap=0}ask()}
const popped=()=>$('#pop').classList.contains('on');
function mood(){if(frozen()&&slow>=1)return rested()?0:1;
 if(balls.length||fire||snap||wantPlay||dirty||slow>0||moment>0||ease<1&&phase==='play'||slide>0||breach>0||shake>.1||jolted||b.fall!=null||parts.length||pops.length||husks.length||bolts.length||rings.length||Math.abs(tally-tallyTo())>.005
  ||b.grid.some(q=>q&&(q.t<1||q.f>0||Math.abs(q.nx||0)>.2||Math.abs(q.ny||0)>.2)))return 2;
 if(phase==='play'&&heat>0||walk?.b===b&&!b.fired&&time-walk.t<7.2)return 1;
 return!rested()&&(pull?.id==='demo'||gust||boss('gale')||canAim()&&b.grid.some((q,i)=>q&&i>=low()))?1:0}
for(const k of['pointerdown','touchstart','pointerup','keydown','click','focus','pageshow'])addEventListener(k,()=>{touched=performance.now();rouse()},{capture:true,passive:true});document.addEventListener('visibilitychange',rouse);
function frame(t){pend=0;
 if(t-last<gap&&t>=last){brisk=true;return ask()} // a 120Hz screen. From here on, skip its odd frames without waking for them
 const raw=Math.min(.034,(t-last)/1000||0);if(balls.length&&phase==='play'&&t-last<1000){stats.fps[0]++;stats.fps[1]+=Math.round(t-last);if(t-last>25)stats.fps[2]++}last=t;slowly(raw);
 const live=phase==='play'&&!paused||!!dropping;awake=(live||phase==='score')&&!!laid&&!document.hidden;if(!awake){if(slow>0&&!document.hidden)ask();return}
 try{heat=phase==='score'?heat:Math.max(phase==='play'&&b.hits?hot01():0,heat-raw*.45);tint();
  demo(t);if(live){ease=Math.min(1,ease+raw/.5);
   if(lesson)tutor();step(raw*ease*warp()*(frozen()?0:lesson?.n===1&&hold&&!b.flicked?.3:1));
   // the score counts up ten times a second. Any faster is only a blur
   if(dirty&&(t-calcAt>95||!balls.length)){dirty=false;calcAt=t;if(phase==='play')calc()}
   if(phase==='play')strip();
   if(wantPlay){wantPlay=false;if(phase==='play')cashIn()}}
  draw(raw*warp());dropStep();if(felled&&(felled.q!==b||b.fall>=felled.at))felled.done()}
 finally{const m=b?mood():0;if(m>1)brisk?later(Math.max(0,11-performance.now()+t)):ask();else if(m)later(28);else if(phase==='score')later(120);else awake=false}}

/* ---------- sound ---------- */
let ac=null,bus=null,hiss=null,desk=null;
// the sound hardware is let go two seconds after the last note, and at once when the game is off screen or muted
let ringing=0,hush=0;const doze=()=>{hush=0;if(ac?.state!=='running')return;if(opt.sound&&!document.hidden&&(aloft()||phase==='score'||pull&&pull.id!=='demo'||ac.currentTime<ringing+2)){hush=setTimeout(doze,2000);return}ac.suspend().catch(()=>{})};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ac){clearTimeout(hush);doze()}});addEventListener('pointerdown',()=>wake(),{capture:true,passive:true});
function wake(){if(!opt.sound||fast||document.hidden)return;if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{} // play over your music, never instead of it
 ac=new A();
  // everything runs through a warm desk: a little body added, the fizz taken off, and a small wooden room
  const c=ac.createDynamicsCompressor(),low=ac.createBiquadFilter(),top=ac.createBiquadFilter(),wet=ac.createGain(),rev=ac.createConvolver(),n=Math.round(ac.sampleRate*.2),ir=ac.createBuffer(2,n,ac.sampleRate);
  for(let k=0;k<2;k++){const d=ir.getChannelData(k);let y=0;for(let i=0;i<n;i++){y+=((rnd()*2-1)-y)*.22;d[i]=y*Math.pow(1-i/n,3)*2}}
  c.threshold.value=-18;c.ratio.value=8;c.attack.value=.002;c.release.value=.12;
  low.type='peaking';low.frequency.value=230;low.Q.value=.8;low.gain.value=4;top.type='lowpass';top.frequency.value=4200;top.Q.value=.5;
  desk={low,top,wet};rev.buffer=ir;wet.gain.value=.16;bus=ac.createGain();bus.connect(low).connect(top);top.connect(c);top.connect(rev);rev.connect(wet).connect(c);{const out=ac.createGain();out.gain.value=.72;c.connect(out).connect(ac.destination)}
  hiss=ac.createBuffer(1,Math.round(ac.sampleRate*.4),ac.sampleRate);const h=hiss.getChannelData(0);for(let i=0;i<h.length;i++)h[i]=rnd()*2-1}
 ringing=Math.max(ringing,ac.currentTime);hush=hush||setTimeout(doze,2000);if(ac.state!=='running')ac.resume().catch(()=>{})}
const quiet=()=>fast||!opt.sound||!ac;
// a note is built from up to ten parts. The first time it plays live, and is recorded off to the side by the very same code. From then on
// the recording plays, a little higher or lower each time, and slow motion simply runs it slower
let taping=false;const tapes=new Map(),sounding=t=>{ringing=Math.max(ringing,t);if(ac.state!=='running'||!hush)wake()};
async function tape(k,live,f,d){const O=window.OfflineAudioContext;if(!O)return;const was=[ac,bus],o=new O(1,Math.ceil(ac.sampleRate*(d+.06)),ac.sampleRate);
 try{ac=o;bus=o.destination;taping=true;live(f,.5,0,d)}finally{[ac,bus]=was;taping=false}
 tapes.set(k,await o.startRendering())}
function play(k,live,f,v,at,d,vary){if(quiet())return;k+=f+'|'+d;const t=tapes.get(k);if(!t||t===1){live(f,v,at,d);if(!t){if(tapes.size>150)tapes.clear();tapes.set(k,1);tape(k,live,f,d).catch(()=>{})}return}
 const z=sag(),r=(1-.42*z)*(vary?.98+rnd()*.04:1),w=ac.currentTime+at*(1+.9*z),o=ac.createBufferSource(),q=ac.createGain();sounding(w+d/r);o.buffer=t;o.playbackRate.value=r;q.gain.value=v*2*(vary?.9+rnd()*.2:1);o.connect(q).connect(bus);o.start(w)}
const env=(v,d,at,a=.0015)=>{if(!taping)sounding(ac.currentTime+at+d);const q=ac.createGain(),t=ac.currentTime+at;q.gain.setValueAtTime(.0001,t);q.gain.exponentialRampToValueAtTime(v,t+a);q.gain.exponentialRampToValueAtTime(.0001,t+d);q.connect(bus);return[q,t]};
// one ringing part, sliding from f to f2 in the first moments
const hum=(f,d,v,at=0,f2,slide=d,a)=>{if(quiet())return;const z=taping?0:sag(),k=1-.42*z,l=1+.9*z;f*=k;d*=l;at*=l;slide*=l;if(f2)f2*=k;const o=ac.createOscillator(),[q,t]=env(v,d,at,a);o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+slide);o.connect(q);o.start(t);o.stop(t+d+.02)};
const air=(f,d,v,f2,w=1.2,at=0,type='bandpass',a)=>{if(quiet())return;const z=taping?0:sag(),k=1-.42*z,l=1+.9*z;f*=k;d=Math.min(.36,d*l);at*=l;if(f2)f2*=k;const o=ac.createBufferSource(),p=ac.createBiquadFilter(),[q,t]=env(v,d,at,a);o.buffer=hiss;p.type=type;p.Q.value=w;p.frequency.setValueAtTime(f,t);if(f2)p.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(p).connect(q);o.start(t,rnd()*.05);o.stop(t+d+.02)};
// the thock: a deep body that drops into place, a hollow knock above it and a dull contact, never quite the same twice
const thock=(f=210,v=.4,at=0,d=.115)=>play('t',thock1,f,v,at,d,true),thock1=(f,v,at,d)=>{if(!taping){f*=.98+rnd()*.04;v*=.9+rnd()*.2}hum(f*1.75,d,v,at,f,.016);hum(f*2.71,d*.42,v*.3,at);air(f*3.4,.028,v*.75,null,2.2,at);air(1500,.007,v*.5,null,.6,at,'lowpass',.0008)};
// a struck wooden bar, for anything with a tune
const bar=(f,v=.2,at=0,d=.26)=>play('b',bar1,f,v,at,d),bar1=(f,v,at,d)=>{hum(f,d,v,at);hum(f*3.93,d*.2,v*.2,at);air(1300,.008,v*.7,null,.6,at,'lowpass',.0008)};
// interface sounds: well made keys, each with its own weight
const ui={
 tap(){thock(235,.34)},
 go(){thock(165,.46,0,.11);thock(247,.26,.07)},
 open(){thock(196,.3);thock(262,.18,.055,.06)},
 back(){thock(262,.22,0,.06);thock(175,.32,.05)},
 on(){thock(208,.28);thock(311,.26,.06,.07)},
 off(){thock(277,.24);thock(185,.3,.06)},
 no(){thock(123,.4,0,.09);thock(117,.34,.085,.1)},
 tick(p=0){feel('tick');hum(330+p*150,.018,.12);air(1100+p*500,.009,.16,null,.7,0,'lowpass',.0008)}};
const KIND={day:'open',more:'tap',up:'tap',news:'open',stats:'tap',tell:'open',tricks:'open',ord:'tap',level:'open',goals:'tap',endless:'go',start:'go',next:'go',new:'go',cont:'go',cash:'go',close:'back',home:'back',menu:'open',tenant:'open',deck:'open',help:'open',set:'open',wipe:'open',moving:'open',copy:'tap',paste:'tap',usecode:'go',usesave:'go',erase:'back',coll:'open',peek:'open',pickh:'open',mv:'tap',take:'tap',buy:'tap',sell:'tap',roll:'tap'};
const semi=n=>Math.pow(2,n/12),PEN=[0,2,4,7,9];const note=n=>semi(PEN[n%5]+12*Math.floor(n/5));
// a streak climbs five notes, then rocks between the low ones for as long as it lasts, a little softer all the while
const degree=n=>n<6?n:[3,1,4,2,5,2,3,0][(n-6)%8], ease2=n=>Math.max(.6,1-n*.02);
const on=(f,k)=>(...a)=>{if(phase!=='title'){f(...a);if(k)feel(k,a[0])}};
const sfx={t:0,hit:on(n=>{if(time-sfx.t<.03)return;sfx.t=time;thock([185,208,175,220][Math.floor(n/2)%4],.3*ease2(n/3),0,.085)},'hit'),
 brk:on(n=>{thock(138,.34,0,.1);bar(196*note(degree(n)),.16*ease2(n),.004,.2)},'brk'),
 sink:on(()=>{hum(230,.55,.34,0,62,.4,.02);air(1400,.34,.3,180,.8,0,'bandpass',.03)},'sink'),
 rise:on(()=>{hum(120,.26,.2,0,300,.24,.03);air(420,.2,.24,2600,.8,0,'bandpass',.09)}),
 wall:on(()=>thock(165,.1,0,.055),'wall'),
 fling:on(()=>{thock(118,.5,0,.13);air(300,.2,.2,1100,.8,.01,'bandpass',.05)},'fling'),
 load:on(()=>thock(240,.2,0,.06)),home:on(n=>{thock(205+Math.min(n,8)*14,.24,0,.06)},'card'),
 near:on(()=>{bar(294,.2,0,.3);bar(440,.2,.09,.4)},'near'),
 coin:on(n=>{thock(330,.16,0,.05);bar(392*semi(Math.min(n,6)*2),.14,.012,.2)}),
 thud:on(()=>{thock(92,.55,0,.16);air(300,.16,.22,90,.7,0,'lowpass')},'fling'),
 clank:on(()=>{thock(290,.34,0,.07);bar(440,.12,.02,.16)},'clank'),
 card:on(n=>{thock(185,.18,0,.06);bar(220*semi(Math.min(n,12)*.75),.17,0,.2)},'card'),
 total:on(h=>{thock(110,.5,0,.15);[0,4,7,12].slice(0,2+Math.round(h*2)).forEach((s,i)=>bar(196*semi(s),.19,i*.055,.5))},'total'),
 toss:on(()=>{for(let k=0;k<5;k++)thock(190+k*22,.2,k*.05,.055)}),
 zap:on(()=>{thock(175,.22,0,.06);thock(220,.2,.045,.06);thock(294,.18,.09,.07)}),
 boom:on(()=>{hum(150,.34,.6,0,46,.12);air(420,.26,.5,90,.7,0,'lowpass');thock(98,.4,0,.16)},'boom'),
 drop:on(()=>{hum(210,.42,.36,0,62);thock(104,.36,.04,.14)},'drop'),
 up:on(()=>{thock(150,.4,0,.1);[0,5,9,12].forEach((s,i)=>bar(262*semi(s),.18,.03+i*.07,.36))},'arm'),
 buy:on(()=>{thock(175,.4,0,.1);bar(349,.15,.06,.24)}),
 win:on(()=>{thock(131,.4,0,.12);[0,4,7,12,16].forEach((s,i)=>bar(220*semi(s),.19,i*.085,.42))}),
 lose:on(()=>{[7,3,0,-5].forEach((s,i)=>bar(233*semi(s),.19,i*.14,.45));thock(98,.34,.42,.16)})};

/* ---------- haptics ---------- */
// ios-haptics 3.4.0, https://github.com/tijnjh/ios-haptics
/* MIT License Copyright (c) 2025 tijn

Permission is hereby granted, free of
charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use, copy, modify, merge,
publish, distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to the
following conditions:

The above copyright notice and this permission notice
(including the next paragraph) shall be included in all copies or substantial
portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE. */
const{hapticDrag,hapticTrigger}=(()=>{function e(){return typeof navigator>`u`?!1:/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform===`MacIntel`&&navigator.maxTouchPoints>1}function t(t){return!!t&&typeof window<`u`&&e()}function n(){let e=document.createElement(`input`);return e.type=`checkbox`,e.setAttribute(`switch`,``),e.style.position=`absolute`,e.style.margin=`0`,e.addEventListener(`click`,e=>e.stopPropagation()),e}function r(e,t,n){let r=e.style.position,i=getComputedStyle(e).position===`static`;return i&&(e.style.position=`relative`),t.setAttribute(`aria-hidden`,`true`),t.style.position=`absolute`,t.style.inset=`0`,t.append(n),e.append(t),()=>{t.remove(),i&&e.style.position===`relative`&&(e.style.position=r)}}const i=new WeakMap;function a(){}function o(e){if(!t(e))return{trigger:a,destroy:a};let o=i.get(e);if(o)return o;let s=n();if(!(`switch`in s)||s.switch!==!0)return{trigger:a,destroy:a};let c=document.createElement(`div`);c.setAttribute(`data-haptic-drag`,``),Object.assign(c.style,{overflow:`clip`,pointerEvents:`none`,opacity:`0.01`}),s.tabIndex=-1,Object.assign(s.style,{top:`0`,left:`-14%`,width:`400%`,height:`100%`,direction:`ltr`,pointerEvents:`auto`,touchAction:`none`});let l=r(e,c,s),u=new AbortController,{signal:d}=u,f,p=0,m=!1,h=!1,g,_=0;function v(e){m=e,s.style.left=e?`-286%`:`-14%`}function y(){f?.abort(),f=void 0,window.clearTimeout(g),g=void 0}function b(e){if(!e.isTrusted||e.touches.length!==1)return;y(),cancelAnimationFrame(_),s.removeAttribute(`switch`),s.setAttribute(`switch`,``),v(s.checked),p=performance.now(),h=!1,f=new AbortController;let t={signal:f.signal,capture:!0,passive:!0};document.addEventListener(`touchstart`,y,t),document.addEventListener(`visibilitychange`,y,t),window.addEventListener(`blur`,y,t)}function x(){g=void 0,f&&(v(!m),s.getBoundingClientRect(),h=!0)}function S(){if(!f||g!==void 0)return;let e=225-(performance.now()-p);e>0?g=window.setTimeout(x,e):x()}function C(e){(!f||!h||e.type===`touchcancel`||e.touches.length)&&(e.cancelable&&e.preventDefault(),s.removeAttribute(`switch`)),y(),cancelAnimationFrame(_),_=requestAnimationFrame(()=>{s.setAttribute(`switch`,``),v(s.checked)})}s.addEventListener(`touchstart`,b,{passive:!0,signal:d}),s.addEventListener(`touchend`,C,{passive:!1,signal:d}),s.addEventListener(`touchcancel`,C,{passive:!1,signal:d});let w={trigger:S,destroy(){d.aborted||(u.abort(),y(),cancelAnimationFrame(_),l(),i.delete(e))}};return i.set(e,w),w}function s(e){if(!t(e)||e.querySelector(`:scope > [data-haptic-trigger]`))return;let i=document.createElement(`label`);i.setAttribute(`data-haptic-trigger`,``),i.style.touchAction=`manipulation`,i.style.setProperty(`-webkit-tap-highlight-color`,`transparent`);let a=n();Object.assign(a.style,{width:`1px`,height:`1px`,visibility:`hidden`}),r(e,i,a)}return{hapticDrag:o,hapticTrigger:s}})();
// Safari only taps back while a finger is on a real switch, so clear ones lie over the buttons and the board. Elsewhere, vibrate does it
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,feels=ios||!!navigator.vibrate&&matchMedia('(pointer:coarse)').matches;
let grip=null,due=0,beat=null;
// an iPhone has one strength of tap, so weight comes from rhythm: a hit is one tap, a break lands two or three close together as the
// streak builds, a bomb rumbles away. [importance, gaps in ms, and the strength where the device has one]
const FEEL={tick:()=>[0,[0],5],hit:()=>[0,[0],7],wall:()=>[0,[0],3],brk:n=>[1,n<4?[0]:n<10?[0,42]:[0,38,38],n<4?14:12],arm:()=>[1,[0,55],9],fling:()=>[2,[0,40],16],sink:()=>[2,[0,60],14],clank:()=>[2,[0,70],12],near:()=>[3,[0,110,55],16],
 boom:()=>[3,[0,34,34,36,44,58,80],20],drop:()=>[4,[0,90,90],30],card:()=>[1,[0],9],total:h=>[4,Array.from({length:4+Math.round(h*6)},(v,i,a)=>i?Math.max(34,95-i*11):0),16]};
let tapped=-99,level=-1;
const tap1=ms=>{tapped=performance.now();if(ios)grip?.trigger();else try{navigator.vibrate(ms)}catch{}};
function feel(k,n){if(!opt.haptic||!feels||fast)return;let[p,g,ms]=FEEL[k](n);const now=performance.now();
 // in slow motion a break has room to crunch and ring out
 if(slow>.5){if(k==='brk')g=n<4?[0,46]:[0,40,56,84];else if(k!=='total')g=g.map(v=>v*1.5)}
 // small taps never crowd each other or talk over a bigger one, and a new big one takes over
 if(beat&&p<level||!p&&now-tapped<(k==='wall'?110:64))return;clearTimeout(beat);level=p;let i=0;
 const go=()=>{tap1(ms);i++;if(i<g.length)beat=setTimeout(go,g[i]);else{beat=null;level=-1}},first=34-(now-tapped);if(first>0)beat=setTimeout(go,first);else{beat=1;go()}}
// slow motion also puts a finger on the board, which is what lets an iPhone tap back. Say so until it's been used
let held=store.get('held',0);const teach=()=>{if(held<3||flicked<3&&b.flicks>0)hint(held<3?'Hold for slow motion':'Hold, pull back and let go to flick',2200)};
const cover=()=>{due=0;document.querySelectorAll(opt.haptic?'button[data-a]':'button[data-k=haptic]').forEach(hapticTrigger)};
function haptics(){if(!ios)return;if(opt.haptic)grip=grip||hapticDrag($('#board'));else{grip?.destroy();grip=null;document.querySelectorAll('[data-haptic-trigger]').forEach(e=>e.remove())}cover()}
if(ios)new MutationObserver(l=>{if(!due&&l.some(m=>[...m.addedNodes].some(e=>e.nodeType===1&&(e.matches('button')||e.firstElementChild&&e.querySelector('button')))))due=requestAnimationFrame(cover)}).observe(document.body,{childList:true,subtree:true});

/* ---------- interface ---------- */
// a ball big enough to carry the sign of its power
const face=t=>`<i class="orb face" style="--c:${BALL[t].c}">${BALL[t].i?ico(BALL[t].i):''}</i>`;
// in the rack an upgraded ball wears a ring, as its number doesn't fit there. The list of balls has room to say it
const dot=(o,rack)=>`<i class="orb${o.t==='plain'&&(rack||!o.d)&&wear.ball?' me':''}${rack&&o.d?' plus':''}" style="--c:${BALL[o.t].c}">${o.d&&!rack?'+'+o.d:''}</i>`;
const txt=(s,v)=>{const e=$(s);if(e.textContent!==''+v){e.textContent=v;return e}};
const pop=e=>{if(e)again(e,'pop')};
// numbers glide to their new value
const rolls=new WeakMap();
function roll(e,to,pre='',ms=480){if(typeof e==='string')e=$(e);const from=e._v??to;e._v=to;cancelAnimationFrame(rolls.get(e));const pt=e.id==='pts',set=v=>{e.textContent=pre+(pt?big(v):fmt(v));if(pt)fitCard()};
 if(e.className.includes('sum')&&!calm.matches){}else if(calm.matches||from===to||to<from&&!pre){set(to);return}
 const t0=performance.now(),a=e.className.includes('sum')?0:from;(function f(n){const k=clamp((n-t0)/ms,0,1),v=a+(to-a)*(1-Math.pow(1-k,3));set(k<1?Math.round(v):to);if(k<1)rolls.set(e,requestAnimationFrame(f));else pop(e)})(t0)}
const bump=(s,c)=>{const e=$(s);e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
// the target is met: a ring closes on the board, the check draws itself, then it flies up into the score ring
let land1=null;
function reached(){land1?.();say('Target reached');const e=document.createElement('div'),at=boardPt(W/2,286);e.className='goal';e.style.left=at.left+'px';e.style.top=at.top+'px';
 const o=b.at?boardPt(...b.at):at;e.style.setProperty('--x',o.left-at.left+'px');e.style.setProperty('--y',o.top-at.top+'px');
 e.innerHTML='<i></i><svg viewBox="0 0 100 100"><circle class="bed" cx="50" cy="50" r="42"/><circle class="arc" cx="50" cy="50" r="42" pathLength="1"/><path d="M33 51.5L45 63.5L68 38.5" pathLength="1"/></svg><b>Target reached</b>';$('#fx').append(e);
 const q=$('#ring');q.classList.add('wait');let gone=false;const end=()=>{e.remove();q.classList.remove('wait');bump('#ring','full')};
 const go=()=>{if(gone)return;gone=true;land1=null;clearTimeout(tm);const r=q.getBoundingClientRect();if(calm.matches||!r.width||phase!=='play'&&phase!=='score'){const f=e.animate({opacity:[1,0]},{duration:200,fill:'forwards'});f.onfinish=f.oncancel=end;return}
  e.classList.add('off');const s=e.querySelector('svg'),x=r.left+r.width/2-at.left,y=r.top+r.height/2-at.top;const f=s.animate([{transform:getComputedStyle(s).transform},{transform:`translate(${x*.12}px,${-y*.06}px) scale(1.08)`,offset:.22,easing:'cubic-bezier(.5,0,.2,1)'},{transform:`translate(${x}px,${y}px) scale(${r.width/104})`}],{duration:560,easing:'ease-out',fill:'forwards'});f.onfinish=f.oncancel=end};
 const tm=setTimeout(go,opt.quick?900:1500);land1=go}
let spots=null;const spot=()=>spots&&performance.now()-spots.t<700?spots:spots={t:performance.now(),cv:pane.getBoundingClientRect(),mm:$('#mm').getBoundingClientRect(),bank:[...$('#bank').children].map(e=>{const{left,top,width,height}=e.getBoundingClientRect();return{left,top,width,height,d:e.offsetWidth}})};
const boardPt=(x,y)=>{const q=spot().cv;return{left:q.left+x*S,top:q.top+y*S,width:0,height:0}};
// send something from where it happened to where it counts
let flying=0;
function flyTo(from,to,{txt:t='',html='',cls='',ms=420,done}={}){
 if(typeof to==='string')to=$(to);const a=from.getBoundingClientRect?from.getBoundingClientRect():from,z=cls==='mote'?spot().mm:to?.getBoundingClientRect();if(calm.matches||!z||!z.width){done?.();return}
 const e=document.createElement('div');e.className='fly g2 '+cls;if(html)e.innerHTML=html;else e.textContent=t;$('#fx').append(e);flying++;
 const m=cls==='mote',w=m?5:e.offsetWidth/2,h=m?5:e.offsetHeight/2,x0=a.left+a.width/2-w,y0=a.top+a.height/2-h,x1=z.left+z.width/2-w,y1=z.top+z.height/2-h,bow=Math.min(60,Math.hypot(x1-x0,y1-y0)*.2),T=(x,y,k)=>`translate(${x}px,${y}px) scale(${k})`;
 const an=e.animate([{transform:T(x0,y0,.6),opacity:0},{transform:T(x0,y0,1.12),opacity:1,offset:.14},{transform:T((x0+x1)/2+(x1>x0?-bow:bow)*.5,(y0+y1)/2-bow*.4,1),opacity:1,offset:.58},{transform:T(x1,y1,.55),opacity:.25}],{duration:ms,easing:'cubic-bezier(.45,.05,.35,1)'});
 const end=()=>{e.remove();flying--;pop(to);done?.()};an.onfinish=end;an.oncancel=end}
// the strip shows who is waiting, who is in the air and who has fallen
let stripSig='',left=0;const rolling=new Map;
function strip(){const q=fire?fire.q:[],sig=(fire?q.length+':'+balls.map(o=>o.k).join():'')+'|'+[...rolling.keys()].join();if(sig===stripSig)return;if(fire&&q.length&&q.length<left)sfx.load();left=q.length;stripSig=sig;const air=new Set(balls.map(o=>o.k)),w=new Set(q.map(o=>o.k));
 $('#bank').querySelectorAll('.orb').forEach((e,i)=>{const gone=rolling.has(i)||fire&&!w.has(i)&&air.has(i)&&!homed.has(i),lost=fire&&!gone&&!w.has(i)&&!homed.has(i);e.classList.toggle('out',!!gone);e.classList.toggle('back',!!lost);e.style.transitionDelay=fire||homed.has(i)?'0s':i*28+'ms'})}
// a ball that drops off the board rolls along the floor and back into its own place in the rack, like a pinball going home
const homed=new Set;
function rollHome(o){const slot=$('#bank').children[o.k];if(!slot||rolling.has(o.k)||homed.has(o.k)||balls.some(q=>q!==o&&!q.dead&&!q.kid&&q.k===o.k))return;
 const back=()=>{rolling.delete(o.k);homed.add(o.k);strip()};if(calm.matches||!spot().bank[o.k]?.d)return back();
 const c=spot().cv,z=spot().bank[o.k],d=z.d,p=boardPt(o.x,o.y),r=o.r*S,tx=z.left+z.width/2,ty=z.top+z.height/2,floor=c.bottom-r-1,side=tx>c.right?1:tx<c.left?-1:0,ex=side>0?c.right-r:c.left+r;
 const pts=[],put=(x,y)=>pts.push([x,y]),bend=([ax,ay],[bx,by],n)=>{const[sx,sy]=pts.at(-1);for(let k=1;k<=n;k++){const t=k/n,u=1-t;put(u*u*sx+2*u*t*ax+t*t*bx,u*u*sy+2*u*t*ay+t*t*by)}};
 put(p.left,p.top);if(side){const s=Math.abs(ex-p.left),h=Math.min(1,s/40);bend([p.left+side*4*h,floor],[p.left+side*s*h*.5,floor],5);put(ex,floor);bend([ex+(tx-ex)*.35,ty],[tx,ty],9)}else bend([p.left+(tx-p.left)*.75,c.bottom+(ty-c.bottom)*.25],[tx,ty],12);
 let L=0;const at=pts.map(([x,y],i)=>i?L+=Math.hypot(x-pts[i-1][0],y-pts[i-1][1]):0),k0=2*r/d,e=slot.cloneNode(true);e.className=slot.className.replace(/\b(out|back)\b/g,'')+' home';e.style.width=e.style.height=d+'px';e.style.transitionDelay='';$('#fx').append(e);
 const an=e.animate(pts.map(([x,y],i)=>{const f=L?at[i]/L:i/(pts.length-1);return{offset:f,transform:`translate(${x-d/2}px,${y-d/2}px) scale(${k0+(1-k0)*f}) rotate(${(x-p.left)/r}rad)`}}),{duration:clamp(170+L*1.15,260,620)*(opt.quick?.7:1),easing:'cubic-bezier(.3,.1,.6,1)',fill:'both'});if(slow>.5)an.playbackRate=.5;
 rolling.set(o.k,an);let over=false;const end=()=>{if(over)return;over=true;e.remove();if(rolling.get(o.k)!==an)return;back();if(phase==='play'||phase==='score'){sfx.home(homed.size);const q=$('#bank').children[o.k];if(q)again(q,'in')}};an.onfinish=an.oncancel=end}
const clearHome=()=>{const l=[...rolling.values()];rolling.clear();homed.clear();for(const a of l)a.cancel();stripSig='?'};
let inT=0;
function intro(){const e=$('#intro');e.classList.toggle('boss',!!b.boss);e.children[0].textContent=blindName(run.bi);e.children[1].textContent='Score '+fmt(b.target);const x=here().x;e.children[2].textContent=[b.boss&&bossText(),x&&TWIST[x].d].filter(Boolean).join('. ');e.classList.add('on');clearTimeout(inT);const tk=token;inT=setTimeout(()=>{e.classList.remove('on');touched=performance.now();rouse();if(tk===token&&phase==='play'&&canAim()&&!pull)hint('Pull back and let go')},b.boss&&x?3200:b.boss||x?2300:1300)}
const short=v=>v<1e5?fmt(v):v<1e9?(v<1e6?Math.floor(v/1e3)+'K':(Math.floor(v/1e4)/100)+'M'):fmt(v);
const big=v=>v<1e6?fmt(v):short(v);
function fitCard(){const n=$('#pts').textContent.length*1.1+$('#cc').textContent.length+$('#mm').textContent.length,c=$('#score').classList;c.toggle('long',n>13);c.toggle('longer',n>17.5)}
const ring=(a,z)=>{for(const[k,v]of[['#proj',a],['#bar',z]]){const q=clamp(v/b.target,0,1),e=$(k);e.style.strokeDashoffset=1-q;e.style.opacity=q<.004?0:q<1?'':1}const p=Math.floor(a/b.target*100),e=$('#pct'),t=p>=100?'ok':p+'%';$('#ring').classList.toggle('done',p>=100);if(e._t!==t){e._t=t;if(p>=100)e.innerHTML=ico('check');else e.textContent=t}};
function calc(){pop(txt('#cc',short(b.p)));pop(txt('#mm',short(b.m)));txt('#hn',b.hits?b.hits+(b.hits===1?' hit, ':' hits, ')+b.n+' broken':'This shot');
 const now=b.score+b.p*b.m*(b.hits?1:0);if(b.hits){const e=$('#pts');cancelAnimationFrame(rolls.get(e));e._v=Math.round(now);e.textContent=big(e._v);e.classList.add('live')}fitCard();ring(now,b.score);
 if(phase==='play'&&now>=b.target&&!b.won&&!lesson){b.won=true;moment=calm.matches||opt.quick?0:.7;sfx.near();reached()}}
function hud(){
 if(!run||phase==='title')return;rouse();const pl=phase==='play'||phase==='score';
 txt('#bn',phase==='ending'?'You broke it down':phase==='shop'?'Shop':blindName(run.bi));
 txt('#bs',phase==='ending'?'All eight stages beaten'+(run.day?' in the daily run':' in '+inMode()):pl&&b.boss?bossText():run.floor>8?`Stage ${run.floor}, endless`:`Stage ${run.floor} of 8`+(hard(2)?', level '+run.level:''));
 if(lesson){txt('#bn','Tutorial');txt('#bs',`Step ${lesson.n+1} of 3`)}
 roll('#cash',run.money,'$');
 if(b){pop(txt('#nh',b.hands-(b.out?1:0)));pop(txt('#nb',run.hp));if(!b.hits){$('#pts').classList.remove('live');roll('#pts',b.score)}txt('#tgt','of '+(b.target<1e6?fmt(b.target)+' to win':short(b.target)));ring(b.score,b.score)}
 tenants();if(B.classList.contains('scr'))$('#lv').innerHTML=phase==='over'||phase==='ending'?'':'<p class="hd">Bricks</p><section class="list g2">'+COL.map((c,i)=>`<div><i class="g2 k${i}"></i><span>${c.n}<em>Level ${run.lv[i]+1}</em></span><b class="num">${lvP(i)} × ${lvM(i)}</b></div>`).join('')+'</section><p class="ft">Points per hit × Mult per break</p>'+(phase==='shop'?'<div class="more">'+extras()+'</div>':'');
 if(pl){calc();const h=run.flock.map(o=>dot(o,true)).join('');const f=$('#bank');if(f._h!==h){f._h=h;f.innerHTML=h;stripSig='?'}strip()}}
function tenants(){let h='';for(let i=0;i<slots();i++){const j=run.ten[i];h+=j?`<button class="jk g2 ${tone(j.id)}${j.up?' plus':''}${i===offI()?' off':''}" data-a="tenant" data-i="${i}" aria-label="${TENANT[j.id].n}${lvl(j)>1?', level '+lvl(j):''}">${ico(face1(j.id,lvl(j)))}<small>${TENANT[j.id].n}${gem(j.up)}${lvl(j)>1?`<span class="lvn">Level ${lvl(j)}</span>`:''}</small><em>${says(TENANT[j.id],j.up,lvl(j))}</em>${lvl(j)>1?`<i class="pip">${'<s></s>'.repeat(lvl(j))}</i>`:''}${phase==='shop'&&upCost(j)&&run.money>=upCost(j)?`<i class="can">${ico('ph-arrow-fat-up')}</i>`:''}</button>`:`<div class="jk g2 none"><em>${slots()-i>1?slots()-i+' empty slots':'Empty slot'}</em></div>`}
 const e=$('#ten');e.classList.toggle('rows',slots()<6);if(e._h!==h){e._h=h;e.innerHTML=h}}
const say=s=>{const e=$('#say');e.textContent='';setTimeout(()=>e.textContent=s,60)};
let hT=0;function hint(s,ms){if(fast||lesson&&s)return;if(s==='Pull back and let go'&&(run?.vol>5||b?.grid.some((q,i)=>q&&i>=7*COLS)))s='';const e=$('#hint');clearTimeout(hT);if(!s||phase==='title'){if(!e.classList.contains('hide')){e.classList.add('hide');rouse()}return}e.textContent=s;say(s);e.classList.remove('hide');rouse();if(ms)hT=setTimeout(()=>{e.classList.add('hide');rouse()},ms)}

function setPhase(p){rouse();touched=performance.now();if(fast){phase=p;return}
 if(dropping)dropEnd();const pull2=(p==='won'||p==='over')&&phase==='score'&&b?.fall!=null&&!calm.matches,was=pull2&&$('#board').getBoundingClientRect();
 phase=p;clock();if(p!=='play')land1?.();if(p==='title'){lesson=null;clearHome()}$('#coach').classList.toggle('on',!!lesson);if(run&&p!=='title'&&p!=='score')run.phase=p;
 const scr=['select','won','shop','over','ending'].includes(p);B.className=[p==='title'?'title':'',scr?'scr':'',p==='over'?'shop ended':p==='ending'?'shop ended fin':p==='shop'||p==='select'?'shop':p==='won'?'won':'',p==='play'||p==='score'?'live':''].join(' ');
 if(scr){heat=0;tint();$('#slab').classList.remove('on');$('#intro').classList.remove('on');SCREEN[p]();if(pull2){const q=$('#board').style;q.position='fixed';for(const k of['left','top','width','height'])q[k]=was[k]+'px';dropIn()}}
 if(p==='title')title();
 if(p==='play'||p==='title')lay();if(p==='over'){requestAnimationFrame(()=>requestAnimationFrame(()=>{$('#bar').style.transition='';hud()}))}else hud()}
// anything that scrolls says so. The cut edge fades, a thin bar shows how much there is, and an arrow sits at the bottom until you've moved
const edge=e=>{const P=e.parentElement;if(!P||!e.clientHeight)return;const home=P.id==='screen',left=Math.max(0,e.scrollHeight-e.clientHeight-e.scrollTop),on=e.scrollHeight-e.clientHeight>12&&!e.classList.contains('fits'),acts=home&&P.querySelector('#acts'),low=acts?.offsetHeight?Math.max(0,e.offsetTop+e.clientHeight-acts.offsetTop):0;
 e.style.setProperty('--t',Math.min(26,e.scrollTop)+'px');e.style.setProperty('--b',Math.min(home?96:60,left)+'px');
 if(!e._ro){e._ro=1;e._y0=e.scrollTop;cues.observe(e)}
 let bar=P.querySelector(':scope>.sbar'),more=P.querySelector(':scope>.sdown');if(!on){bar?.remove();more?.remove();return}
 if(!bar){P.insertAdjacentHTML('beforeend',`<i class="sbar" aria-hidden="true"></i><button class="sdown glass" data-a="more" aria-label="Scroll down">${ico('chevron-right')}</button>`);bar=P.querySelector(':scope>.sbar');more=P.querySelector(':scope>.sdown')}
 const top=e.offsetTop+(home?4:20),h=e.offsetTop+e.clientHeight-low-(home?8:20)-top,z=Math.max(32,h*e.clientHeight/e.scrollHeight),f=clamp(e.scrollTop/(e.scrollHeight-e.clientHeight),0,1);
 bar.style.cssText=`left:${e.offsetLeft+e.offsetWidth-(home?0:7)}px;top:${top}px;height:${z}px;transform:translateY(${(h-z)*f}px)`;
 more.style.top=e.offsetTop+e.clientHeight-low-46+'px';more.style.left=e.offsetLeft+e.offsetWidth/2-18+'px';more.classList.toggle('gone',Math.abs(e.scrollTop-e._y0)>16||left<40)},edges=()=>document.querySelectorAll('.scroll').forEach(edge);
const cues=new ResizeObserver(l=>l.forEach(q=>q.target.isConnected?edge(q.target):cues.unobserve(q.target)));{const o=new MutationObserver(edges);for(const k of['#screen','#panel'])o.observe($(k),{childList:true})}
addEventListener('scroll',e=>e.target.classList?.contains('scroll')&&edge(e.target),true);addEventListener('resize',()=>requestAnimationFrame(edges));
const screen=(h,again)=>{const e=$('#screen'),y=again?e.querySelector('.scroll')?.scrollTop:0;e.innerHTML=h;const s=e.querySelector('.scroll');if(again)s.scrollTop=y;else s.classList.add('enter');edge(s)};
const tone=k=>'r'+TENANT[k].r; // these three colors mean rarity and nothing else
const row=(i,c,n,d,end,cl='')=>`<div class="row ${cl}"><span class="ico g2 ${c}">${i[0]==='<'?i:ico(i)}</span><div><b>${n}</b>${d?`<p>${d}</p>`:''}</div>${end}</div>`;
const rankPic=u=>u.perk?[TENANT[u.perk].i,tone(u.perk)]:[`<img alt="" src="${shot(...u.look,132)}">`,'lk'];
const freshRow=k=>{const n=+k.slice(4);if(k.startsWith('rank')&&n){const u=rankGive(n),on=u?.look&&worn(...u.look);return row(...u?rankPic(u):['ph-medal','tw s-goal'],'Rank '+n,u?`<i class="gives">Unlocked ${u.s}</i>`:'You’ve unlocked everything. This is just for show',u?.look&&!on?`<button class="get" data-a="wear" data-w="${u.look[0]}" data-k="${u.look[1]}" aria-label="Use ${u.n}">Use</button>`:ico('check'),'did')}const u=GIVES[k],on=u?.look&&worn(...u.look);return row(GOAL[k].i,'tw s-goal',GOAL[k].n,GOAL[k].d+(u?`<i class="gives">Unlocked ${u.s}</i>`:''),u?.look&&!on?`<button class="get" data-a="wear" data-w="${u.look[0]}" data-k="${u.look[1]}" aria-label="Use ${u.n}">Use</button>`:ico('check'),'did')};
const freshRows=()=>run.fresh?.length?`<div class="hd">${run.fresh.some(k=>k.startsWith('rank')&&!GOAL[k])?run.fresh.some(k=>GOAL[k])?'Goals and ranks reached':'Rank up':run.fresh.length>1?'Goals reached':'Goal reached'}</div><div class="list g2">${run.fresh.map(freshRow).join('')}</div>`:'';
const sale=(g,l)=>{const s=run.shop,o=good(g);return row(o.i,o.c,o.n+gem(o.up),o.d,g.sold?'<em>Sold</em>':`<button class="get num" data-a="buy" data-l="${l}" ${run.money<o.p?'aria-disabled="true"':''} aria-label="Buy ${o.n} for $${o.p}">$${o.p}</button>`,g.sold?'gone':'')};
// packs and the upgrade as cards side by side, so the whole shop fits a folded phone. Tap one to read all of it
const upg=()=>run.perkOffer?{t:'perk',k:run.perkOffer,sold:run.perkSold===run.perkOffer+run.floor}:null;
const card=(g,l)=>{const o=good(g);return`<div class="card g2 ${g.sold?'gone':''}"><button class="tell" data-a="tell" data-l="${l}" aria-label="About ${o.n}"><span class="ico g2 ${o.c}">${ico(o.i)}</span><b>${o.n}</b><p>${o.d}</p></button>${g.sold?'<em>Sold</em>':`<button class="get num" data-a="buy" data-l="${l}" ${run.money<o.p?'aria-disabled="true"':''} aria-label="Buy ${o.n} for $${o.p}">$${o.p}</button>`}</div>`};
// when the goods are long or there are four of them, the cards drop their descriptions, then the headings go, rather than make you scroll
function fitShop(){const s=$('#screen .shop'),go=$('#acts .go'),c=s?.querySelector('.cards');if(!c||!go)return;s.classList.remove('tight','tighter','fits');if(!c.offsetHeight)return;
 const top=e=>e.getBoundingClientRect().top,over=()=>c.getBoundingClientRect().bottom-top(s)+s.scrollTop-(top(go)-top($('#screen')));for(const k of['tight','tighter'])if(over()>-6)s.classList.add(k);s.classList.toggle('fits',over()<=0);edge(s)}
const extras=()=>run.perkOffer?`<div class="hd">Upgrades</div><div class="list g2">${sale(upg(),'perk')}</div>`:'';
const blindText=i=>{const x=here(i).x;return`${about(i)}${i===2?'. '+bossText():''}${x&&i===run.bi?'. '+TWIST[x].d:''}<br>Score ${fmt(target(run.floor,i))}. Pays ${reward(i)?'$'+reward(i):'nothing'}`};
const SCREEN={
 select(){const r=[0,1,2].map(i=>{const done=i<run.bi,now=i===run.bi,p=here(i);return row(mini(p.w),'maps',blindName(i),blindText(i),done?'<em>Beaten</em>':now?'':i===2?'<em>Boss</em>':'<em>Next</em>',done?'gone':now?'now':'')}).join('');
  screen(`<div class="scroll"><h2>Stage ${run.floor}</h2><div class="list g2">${r}</div>${run.bi<2&&(best.floor||run.floor>1)?`<div class="list g2 gap"><button class="row" data-a="raise" role="switch" aria-checked="${raised(run.bi)}"><span class="ico g2 tn">${ico('ph-arrow-fat-lines-up')}</span><div><b>Raise the stakes</b><p>50% higher target, pays $${RAISE} more</p></div><i class="sw ${raised(run.bi)?'on':''}"></i></button></div>`:''}${run.floor>1||best.floor?'':`<p class="ft">Every hit adds Points. Every brick you break adds Mult. They multiply when the shot ends. Don’t let the wall reach the line.</p>`}</div>
  <div id="acts"><button class="btn round glass" data-a="deck" aria-label="Your balls">${ico('layers')}</button><button class="btn go" data-a="start">Play ${run.bi<2?'round '+(run.bi+1):'boss'}</button></div>`)},
 won(){const w=run.won,t=run.pay.reduce((a,p)=>a+p[1],0);
  screen(`<div class="scroll"><h2>${w.saved?'Saved by a second chance':run.bi===2?`Stage ${run.floor} beaten`:'Round beaten'}</h2><div class="list g2">${run.pay.map((p,i)=>`<div class="row pl seq" style="--i:${i}"><div>${p[0]}</div><b class="num">$${p[1]}</b></div>`).join('')}<div class="row pl seq" style="--i:${run.pay.length}"><div><b>Total</b></div><b class="tot num" id="wt">$0</b></div></div>${w.u?`<div class="list g2 extra">${row(Object.values(HOUSE).find(h=>h.n===w.u)?.i||'ph-lock-open','tw s-mode',w.u+' unlocked','New mode','')}</div>`:''}${freshRows()}</div><div id="acts"><button class="btn go" data-a="cash">Collect $${t}</button></div>`);
  const tk=token,e=$('#wt');let sum=0;e._v=0;run.pay.forEach((p,i)=>{sum+=p[1];const v=sum;setTimeout(()=>{if(tk===token&&phase==='won'){sfx.coin(i);roll(e,v,'$',200)}},620+i*230)})},
 shop(again){const s=run.shop;
  screen(`<div class="scroll shop"><div class="hd">${best.life.n||best.floor||store.get('bought',0)?'For sale':'Buy something to score more'}</div><div class="list g2">${s.it.map((g,i)=>sale(g,'it'+i)).join('')}</div><div class="more"><div class="hd">Packs</div><div class="list g2">${s.packs.map((g,i)=>sale(g,'pk'+i)).join('')}</div></div><div class="narrow"><div class="hd">Packs${upg()?' and upgrade':''}</div><div class="cards">${s.packs.map((g,i)=>card(g,'pk'+i)).join('')}${upg()?card(upg(),'perk'):''}</div></div></div>
  <div id="acts"><button class="btn round glass" id="fk" data-a="deck" aria-label="Your balls, ${run.flock.length} balls">${ico('layers')}<i class="bdg num">${run.flock.length}</i></button><button class="btn glass num" data-a="roll" ${run.money<s.roll?'aria-disabled="true"':''}>${ico('dices')} $${s.roll}</button><button class="btn go" data-a="next">Next round</button></div>`,again===true);fitShop()},
 over(){const p=clamp(Math.floor(b.score/b.target*100),0,99),up=Object.values(HOUSE).find(h=>h.f>best.floor);
  screen(`<div class="scroll"><h2>${p>84?'So close':run.why}</h2><div class="list g2">${[['Reached','Stage '+run.lost],['Bricks broken',fmt(run.broke)],...run.trk?[['Tricks landed',run.trk]]:[],['Best shot',fmt(run.best)+(run.best>0&&run.best>=best.volley?', a new record':'')],...run.best<best.volley?[['Your record shot',fmt(best.volley)]]:[]].map(p=>`<div class="row pl"><div>${p[0]}</div><b class="num">${p[1]}</b></div>`).join('')}</div>${rankCard()}${freshRows()}${bestPerks()}${run.day?`<p class="ft">Best today: ${Math.min(24,best.day?.d===run.day?best.day.n:beaten())} of 24 rounds.${streak()>1?` ${streak()} days in a row.`:''}</p>`:up?`<p class="ft">Beat stage ${up.f} to unlock ${up.n}.</p>`:''}</div><div id="acts"><button class="btn round glass" data-a="share" aria-label="Share this run">${ico('share')}</button><button class="btn glass" data-a="home">Home</button><button class="btn go" data-a="new" data-k="${run.day?'daily':run.house}" data-l="${run.level||1}">Play again</button></div>`);
  $('#bar').style.transition='none';$('#bar').style.strokeDashoffset=1;$('#bar').style.opacity=0;climb()},
 // all eight stages beaten: how the run went, with the perks that did it alongside
 ending(){screen(`<div class="scroll"><div class="hero g2"><span>Best shot</span><b class="num sum" id="eb">0</b></div><div class="list g2">${[['Bricks broken',fmt(run.broke)],['Shots taken',fmt(run.vol)],['Tricks landed',run.trk||0],['Balls',run.flock.length],['Money','$'+run.money],...run.best<best.volley?[['Your record shot',fmt(best.volley)]]:[]].map(p=>`<div class="row pl"><div>${p[0]}</div><b class="num">${p[1]}</b></div>`).join('')}</div>${bestPerks()}${run.day||(run.level||1)>7?'':`<p class="ft">${HOUSE[run.house].n} level ${(run.level||1)+1} unlocked.</p>`}</div><div id="acts"><button class="btn round glass" data-a="share" aria-label="Share this run">${ico('share')}</button><button class="btn glass" data-a="home">Home</button><button class="btn go" data-a="endless">Keep going</button></div>`);
  setTimeout(()=>{if(phase==='ending'){roll('#eb',run.best,'',1100);confetti()}},380)}};
function title(){
 $('#hint').classList.add('hide');$('#ver').innerHTML='Version '+VERSION+'. '+NEWS+ico('chevron-right');
 token++;run=null;b={grid:Array(COLS*ROWS).fill(null)};pot();heat=0;pops=[];balls=[];fire=null;pull=null;tint();$('#home').innerHTML=homeCard();
 const sv=store.get('run3',null),r0=sv?.run;$('#title p').textContent=r0?.floor?`${r0.day?'Daily run, stage':'Stage'} ${r0.floor}, ${r0.bi<2?'round '+(r0.bi+1):'boss'}`:'';$('#tb').innerHTML=(sv?'<button class="btn go" data-a="cont">Continue</button><button class="btn glass" data-a="pickh">New run</button>':'<button class="btn go" data-a="pickh">Play</button>')+`<span class="mini"><button class="btn round glass" data-a="help" aria-label="How to play">${ico('circle-help')}</button><button class="btn round glass" data-a="set" aria-label="Settings">${ico('gear')}</button><button class="btn round glass tut" data-a="learn" aria-label="Tutorial">${ico('ph-cap')}<small>Tutorial</small></button></span>`;badgeNew()}

// what the title screen shows. Someone new gets a picture, everyone else gets their rank and the places to go
function homeCard(){if(rookie())return HERO;const d=today(),n=best.day?.d===d?best.day.n:0,st=streak(),L=Object.values(LOOK).reduce((s,o)=>s+Object.keys(o.l).length,0),
  go=(a,i,c,t,p)=>`<button class="row" data-a="${a}"><span class="ico g2 ${c}">${ico(i)}</span><div><b>${t}</b><p>${p}</p></div><em>${ico('chevron-right')}</em></button>`;
 return`<div class="list g2">${rankCard()}${go('day','calendar','tn','Daily run',(n?`Best today ${n} ${n===1?'round':'rounds'}`:'Not played today')+(st>1?`, ${st} days in a row`:''))}${go('coll','trophy','tn','Collection',`${best.goals.length} of ${Object.keys(GOAL).length} goals, ${best.seen.length} of ${Object.keys(TENANT).length} perks`)}${go('looks','ph-palette','tn','Cosmetics',`${looksN()} of ${L} unlocked`)}</div>`}
const HERO=(()=>{const q=(x,y,w,c)=>`<rect x="${x}" y="${y}" width="${w}" height="78" rx="31" fill="${c}"/><rect x="${x+1}" y="${y+1}" width="${w-2}" height="76" rx="30" fill="none" stroke="url(#hE)" stroke-width="2"/>`;
 return`<svg class="hero0" viewBox="68 80 376 388" aria-hidden="true"><defs><linearGradient id="hE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-opacity=".16"/></linearGradient><radialGradient id="hB" cx=".42" cy=".34" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f1f0ec"/><stop offset="1" stop-color="#c4c3bf"/></radialGradient><linearGradient id="hT" gradientUnits="userSpaceOnUse" x1="108" y1="460" x2="308" y2="326"><stop offset="0" stop-color="#b3d7b5" stop-opacity="0"/><stop offset="1" stop-color="#b3d7b5" stop-opacity=".7"/></linearGradient></defs>${q(76,88,204,COL[3].c)}${q(296,88,140,COL[1].c)}${q(76,182,140,COL[0].c)}${q(232,182,204,COL[2].c)}<path d="M108 460L282.4 287.8L333.6 364.2Z" fill="url(#hT)"/><circle cx="308" cy="326" r="46" fill="url(#hB)"/></svg>`})();
// the daily run, asked about first because it takes the place of a saved run
function dayPop(){const d=today(),n=best.day?.d===d?best.day.n:0,st=streak(),s=store.get('run3',null)?.run,mine=s?.day===d;open(`<h3>Daily run</h3><p class="lead">${HOUSE[dayHouse(d)].n} today, the same for everyone.${n?` Your best is ${n} of 24 rounds.`:''}${st>1?` ${st} days in a row.`:''}${mine?' You have one going.':s?' Starting it replaces the run you saved.':''}</p>${bts(mine?'<button class="btn" data-a="new" data-k="daily">Start over</button><button class="btn go" data-a="cont">Continue</button>':'<button class="btn" data-a="close">Cancel</button><button class="btn go" data-a="new" data-k="daily">Start</button>')}`)}
const rookie=()=>!best.volley&&!best.life.n&&!best.floor;
/* pop-up panels */
let back=null,popLock=false;
let byeT=0;
function open(h,{lock,alert}={}){const p=$('#pop'),q=$('#panel'),up=p.className==='on'&&!alert&&!q.classList.contains('alert')&&!calm.matches?q.offsetHeight:0;popLock=!!lock;paused=true;clock();rouse();clearTimeout(byeT);q.style.cssText='';p.className='on';q.className='glass g2'+(lock?' lock':'')+(alert?' alert':'');
 q.innerHTML=h+(lock||alert?'':`<button class="x" data-a="close" aria-label="Close">${ico('x')}</button>`);void q.offsetWidth;if(!up)return q.classList.add('form');
 const z=q.offsetHeight;q.classList.add('swap');if(Math.abs(z-up)>2)q.animate([{height:up+'px'},{height:z+'px'}],{duration:340,easing:'cubic-bezier(.32,.72,0,1)'})}
function close(){rouse();document.activeElement?.blur?.();const p=$('#pop');if(back&&p.className==='on');else if(p.className==='on'&&!calm.matches){p.className='bye';clearTimeout(byeT);byeT=setTimeout(()=>{p.className='';$('#panel').style.cssText=''},250)}else p.className='';paused=false;clock();ease=0;const f=back;back=null;f?.();hud();if(phase==='shop')SCREEN.shop(true)}
let opener=null;new MutationObserver(()=>{const on=$('#pop').className==='on',a=$('#app'),q=$('#panel');if(on){q.setAttribute('aria-label',q.querySelector('h3')?.textContent||'');if(!a.inert){opener=was;a.inert=true;q.focus({preventScroll:true})}}else if(a.inert){a.inert=false;if(opener?.isConnected)opener.focus({preventScroll:true});opener=null}}).observe($('#pop'),{attributes:true,attributeFilter:['class']});
let was=null;addEventListener('focusin',e=>{if(e.target.closest('#app'))was=e.target});
// sheets follow your finger, and close if you pull or flick them down
let drag=null;
$('#panel').addEventListener('pointerdown',e=>{const q=$('#panel');if(popLock||q.classList.contains('alert')||e.target.closest('button,textarea,.scroll')||$('#pop').className!=='on')return;drag={id:e.pointerId,y:e.clientY,t:e.timeStamp,d:0};q.classList.remove('form');q.style.transition='none'});
addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const d=e.clientY-drag.y;drag.v=(d-drag.d)/Math.max(1,e.timeStamp-drag.t);drag.d=d;drag.t=e.timeStamp;$('#panel').style.transform=`translateY(${d>0?d:d*.12}px)`});
const letGo=e=>{if(drag?.id!==e.pointerId)return;const o=drag,q=$('#panel');drag=null;q.style.transition='';if(o.d>110||o.d>20&&o.v>.6){ui.back();close()}else{q.style.transition='transform .4s cubic-bezier(.32,.72,0,1)';q.style.transform=''}};
addEventListener('pointerup',letGo);addEventListener('pointercancel',letGo);
const bts=h=>`<div class="bts">${h}</div>`;
const alertPop=(t,m)=>open(`<h3>${t}</h3><p class="lead">${m}</p>${bts('<button class="btn go" data-a="close">OK</button>')}`,{alert:1});
function tenantPop(i){const j=run.ten[i],o=TENANT[j.id],l=lvl(j),c=upCost(j);
 open(`<div class="who"><span class="ico g2 ${tone(j.id)}">${ico(face1(j.id,l))}</span><div><h3>${o.n}</h3><p>${j.up?'Special '+['common','uncommon','rare'][o.r]:['Common','Uncommon','Rare'][o.r]} perk, level ${l} of 3</p></div></div><p class="lead">${says(o,j.up,l)}${o.st?'. '+grown(o.st(j),l):''}</p>${worthText(j)}${c?`<div class="list g2 upg">${row('ph-arrow-fat-up','tn','Level '+(l+1),says(o,'',l+1),`<button class="get num" data-a="up" data-i="${i}" ${run.money<c?'aria-disabled="true"':''} aria-label="Upgrade to level ${l+1} for $${c}">$${c}</button>`)}</div>`:''}${bts(`<button class="btn" data-a="mv" data-i="${i}" data-d="-1" ${i?'':'aria-disabled="true"'}>${ico('arrow-left')} Earlier</button><button class="btn" data-a="mv" data-i="${i}" data-d="1" ${i<run.ten.length-1?'':'aria-disabled="true"'}>Later ${ico('arrow-right')}</button>`)}${bts(`<button class="btn red" data-a="sell" data-i="${i}">Sell for $${sellPrice(j)}</button>`)}`)}
function menuPop(){if(lesson)return open(`<h3>Tutorial</h3>${bts('<button class="btn" data-a="learned">Skip</button><button class="btn go" data-a="close">Resume</button>')}`);open(`<h3>Paused</h3><div class="scroll"><button class="row" data-a="deck"><span class="ico g2 tn">${ico('layers')}</span><div>Your balls</div><em>${run.flock.length} ${ico('chevron-right')}</em></button>${b&&phase==='play'?`<button class="row" data-a="tricks"><span class="ico g2 tn">${ico('ph-magic-wand')}</span><div>Tricks</div><em>${b.tricks.length} of ${Object.keys(TRICK).length} ${ico('chevron-right')}</em></button>`:''}<button class="row" data-a="help"><span class="ico g2 tn">${ico('circle-help')}</span><div>How to play</div><em>${ico('chevron-right')}</em></button><button class="row" data-a="set"><span class="ico g2 tn">${ico('gear')}</span><div>Settings</div><em>${ico('chevron-right')}</em></button></div>${bts('<button class="btn" data-a="home">Save and quit</button><button class="btn go" data-a="close">Resume</button>')}`)}
const flip=(k,c,i,n,d)=>`<button class="row" data-a="opt" data-k="${k}" role="switch" aria-checked="${opt[k]}"><span class="ico g2 ${c}">${ico(i)}</span><div><b>${n}</b>${d?`<p>${d}</p>`:''}</div><i class="sw ${opt[k]?'on':''}"></i></button>`;
function newsPop(){open(`<h3>What’s new</h3><div class="scroll log">${LOG.map(([v,n,l])=>`<section><small class="num">Version ${v}</small><b>${n}</b><ul>${l.map(t=>`<li>${t}</li>`).join('')}</ul></section>`).join('')}</div>`)}
function setPop(){open(`<h3>Settings</h3><div class="scroll">${flip('sound','tn','volume-2','Sound','')}${feels?flip('haptic','tn','vibrate','Haptics',ios?'Hold the board during a shot to feel every brick':''):''}${flip('shapes','tn','shapes','Color shapes','Give each brick color its own shape')}${flip('quick','tn','fast-forward','Fast scoring','')}<button class="row" data-a="moving"><span class="ico g2 tn">${ico('swap')}</span><div><b>Move your save</b></div><em>${ico('chevron-right')}</em></button><button class="row" data-a="stats"><span class="ico g2 tn">${ico('ph-chart-bar')}</span><div><b>Copy play stats</b><p>Stays on this device</p></div></button><button class="row" data-a="news"><span class="ico g2 tn">${ico('ph-newspaper')}</span><div><b>What’s new</b><p>Version ${VERSION}</p></div><em>${ico('chevron-right')}</em></button><button class="row" data-a="wipe"><span class="ico g2 tn">${ico('trash')}</span><div><b>Erase progress</b></div><em>${ico('chevron-right')}</em></button></div>`);if(run)back=menuPop}
const wipePop=()=>{open(`<h3>Erase progress?</h3><p class="lead">Your run, unlocks, collection, goals and records will be gone for good. Settings stay.</p>${bts('<button class="btn" data-a="close">Cancel</button><button class="btn red" data-a="erase">Erase</button>')}`,{alert:1});back=setPop};
// Moving a save. Every home screen icon has its own storage, so the save travels as text on the clipboard.
const saveCode=()=>{save();return'BREAK1.'+btoa(unescape(encodeURIComponent(JSON.stringify({best,opt,run:store.get('run3',null)}))))};
// Only a code this game could have made gets through. Text in it ends up on the page, so nothing that looks like markup may pass.
function readCode(t){try{const m=/BREAK1\.([A-Za-z0-9+/=]+)/.exec(t.replace(/\s+/g,''));const o=JSON.parse(decodeURIComponent(escape(atob(m[1])))),n=Number.isFinite;
 const clean=v=>typeof v==='string'?!/[<>"&`]/.test(v):!v||typeof v!=='object'||Object.entries(v).every(([k,q])=>clean(k)&&clean(q));
 if(!clean(o)||!n(o.best.floor)||!n(o.best.volley)||!Array.isArray(o.best.seen))return null;const r=o.run?.run;
 if(o.run&&!(HOUSE[r.house]&&BOSS[r.boss]&&n(r.floor)&&n(r.money)&&n(r.hp)&&n(r.bi)&&n(o.run.nid)&&Array.isArray(r.perks)&&r.lv.length===4&&r.ten.every(j=>TENANT[j.id]&&(!j.up||PLUS[j.up])&&(j.l==null||[1,2,3].includes(j.l)))&&r.flock.length&&r.flock.every(q=>BALL[q.t])&&(!r.shop||[...r.shop.it,...r.shop.packs].every(g=>({tenant:TENANT,ball:BALL,pack:PACK,plan:COL}[g.t]||{})[g.k]&&(!g.up||PLUS[g.up])))&&(r.level==null||n(r.level)&&r.level>0&&r.level<9)&&(!r.perkOffer||PERK[r.perkOffer])&&(!r.pack||PACK[r.pack.k]&&Array.isArray(r.pack.l)&&r.pack.l.every(o=>o.id||({tenant:TENANT,plan:COL,ball:BALL,mix:ENH}[o.t]||{})[o.k]))&&(r.phase!=='play'||o.run.b?.grid?.length===COLS*ROWS)))return null;
 return o}catch{return null}}
let incoming=null;const isDay=o=>/^\d{4}-\d\d-\d\d$/.test(o?.d)&&Number.isFinite(o.n);
function movePop(){open(`<h3>Move your save</h3><p class="lead">Copy it here, then open the other icon and paste it on this same page.</p><div class="scroll"><button class="row" data-a="copy"><span class="ico g2 tn">${ico('copy')}</span><div><b>Copy save</b><p></p></div></button><button class="row" data-a="paste"><span class="ico g2 tn">${ico('clipboard')}</span><div><b>Paste save</b><p>Replaces what’s on this icon</p></div></button></div>`);back=setPop}
function codePop(v,m,n){open(`<h3>${n||(v?'Copy save':'Paste save')}</h3><p class="lead">${m}</p><textarea id="code" class="g2" rows="4" aria-label="Save code" autocapitalize="off" autocomplete="off" spellcheck="false" ${v?'readonly':''}></textarea>${v?'':bts('<button class="btn go" data-a="usecode">Continue</button>')}`);back=movePop;const q=$('#code');if(v){q.value=v;q.select()}else q.focus()}
function offer(t){incoming=readCode(t);if(!incoming)return false;const r=incoming.run?.run,s=incoming.best;
 open(`<h3>Load this save?</h3><p class="lead">${r?`A run on stage ${r.floor}`:'No run in progress'}, ${s.seen.length} perks found and a best shot of ${fmt(s.volley)}. It replaces what’s on this icon.</p>${bts('<button class="btn" data-a="close">Cancel</button><button class="btn go" data-a="usesave">Load</button>')}`,{alert:1});back=movePop;return true}
function deckPop(){const m={};run.flock.forEach(o=>{const k=o.t+(o.d||0)+'.'+(o.v||0)%10;(m[k]||(m[k]={o,n:0})).n++});
 open(`<h3>Your balls</h3><p class="lead">${run.flock.length} of them, fired in this order.</p><div class="scroll">${Object.values(m).map(({o,n})=>`<div class="row"><span class="ico g2 s-ball">${face(o.t)}</span><div><b>${BALL[o.t].n}${n>1?' × '+n:''}</b><p>${BALL[o.t].t}${o.d?'. Upgraded, +'+o.d+' damage':''}${o.t==='grow'?`. ${10-(o.v||0)%10} to go`:''}</p></div></div>`).join('')}</div>${canOrder()?`<p class="note">${picked==null?'Tap a ball to move it':'Now tap where it goes'}</p>`:''}<div class="strip${canOrder()?' pickup':''}">${run.flock.map((o,i)=>canOrder()?`<button data-a="ord" data-i="${i}" aria-label="${BALL[o.t].n}, number ${i+1}" aria-pressed="${picked===i}" class="${picked===i?'on':''}"><i class="orb face" style="--c:${BALL[o.t].c}">${BALL[o.t].i?ico(BALL[o.t].i):''}</i></button>`:dot(o)).join('')}</div>`)}
const canOrder=()=>phase!=='score'&&!fire&&!balls.length&&run.flock.length>1;let picked=null;
function trickPop(){const l=b?.tricks||[],k=trickX();open(`<h3>Tricks</h3><p class="lead">${boss('tied')?'Tricks don’t work in this round.':`Each one gives ×${k} Mult to the shot that lands it, once a round.`}</p><div class="scroll">${Object.entries(TRICK).map(([q,o])=>row(o.i,'tn',o.n,o.d,l.includes(q)?`<em aria-label="Landed">${ico('check')}</em>`:'')).join('')}</div>`);back=menuPop}
const tabs=(on)=>`<div class="seg" role="tablist">${[['coll','Perks'],['goals','Goals'],['rec','Records']].map(([a,n])=>`<button role="tab" data-a="${a}" aria-selected="${a===on}" class="${a===on?'on':''}">${n}</button>`).join('')}</div>`;
const count=([a,z])=>fmt(Math.min(a,z))+' of '+fmt(z);
// where you are on the ladder
function rankCard(){const x=xp(),r=best.rank,a=needs(r),z=needs(r+1),u=rankGive(r+1);return`<button class="rank g2" data-a="ranks"><b class="num rk">${r}</b><div><p><b>Rank ${r}</b><em class="num">${fmt(x-a)} of ${fmt(z-a)} XP</em></p><span class="rbar"><i style="width:${clamp((x-a)/(z-a)*100,2,100)}%"></i></span><p>${u?`Next is ${u.s}`:'Every reward is yours'}</p></div></button>`}
const earned=()=>run.broke+10*(run.trk||0)+20*beaten();
function climb(){const e=$('#screen .rank'),got=earned();if(!e||got<1)return;const x1=xp(),x0=Math.max(0,x1-got),[rk,nm,em,bar,nx]=['.rk','p b','em','.rbar i','div>p:last-child'].map(s=>e.querySelector(s));nm.insertAdjacentHTML('afterend',`<i class="gain num">+${fmt(got)} XP</i>`);if(calm.matches)return;
 let was=0;const T=clamp(700+got*2,900,2200),put=x=>{const r=rankAt(x),a=needs(r),z=needs(r+1),u=rankGive(r+1);em.textContent=`${fmt(Math.floor(x-a))} of ${fmt(z-a)} XP`;bar.style.width=clamp((x-a)/(z-a)*100,2,100)+'%';
   if(r!==was){rk.textContent=r;nm.textContent='Rank '+r;nx.textContent=u?`Next is ${u.s}`:'Every reward is yours';if(was){bump0(rk,'up');sfx.up()}was=r}};
 put(x0);setTimeout(()=>{const t0=performance.now(),go=t=>{if(!e.isConnected)return;const k=clamp((t-t0)/T,0,1);put(x0+(x1-x0)*(1-(1-k)**3));if(k<1)requestAnimationFrame(go);else put(x1)};requestAnimationFrame(go)},900)}
function rankPop(){const from=$('#panel [data-a=goals].on');open(`<h3>Ranks</h3><p class="lead">You get 1 XP for a brick, 10 for a trick and 20 for a round.</p><div class="scroll">${RANKS.map((v,i)=>{const n=i+2,u=rankGive(n),y=best.rank>=n;return row(...rankPic(u),u.n,`Rank ${n}. ${u.perk?['Common','Uncommon','Rare'][TENANT[u.perk].r]+' perk':o1(LOOK[u.look[0]].one)}`,y?`<em aria-label="Reached">${ico('check')}</em>`:`<em class="num">${fmt(needs(n))} XP</em>`,y?'':'dimrow')}).join('')}</div>`);const q=$('#panel .scroll').children[Math.max(0,best.rank-2)];if(q)$('#panel .scroll').scrollTop=q.offsetTop-$('#panel .scroll').offsetTop;if(from)back=goalPop}
function goalPop(){const s=facts(),done=k=>best.goals.includes(k),near=k=>GOAL[k].p?Math.min(1,GOAL[k].p(s)[0]/GOAL[k].p(s)[1]):0,l=Object.keys(GOAL),todo=l.filter(k=>!done(k)).sort((a,z)=>near(z)-near(a)),
 line=k=>{const o=GOAL[k],y=done(k),u=GIVES[k];return row(o.i,y?'tw s-goal':'tn s-goal',o.n,o.d+(u?`<i class="gives">${y?'Unlocked':'Unlocks'} ${u.s}</i>`:''),y?`<em aria-label="Reached">${ico('check')}</em>`:o.p?`<em class="num">${count(o.p(s))}</em>`:'',y?'':'dimrow')};
 open(`<h3>Collection</h3>${tabs('goals')}<p class="lead">${best.goals.length} of ${l.length} goals reached.</p>${rankCard()}<div class="scroll">${todo.map(line).join('')}${best.goals.length?`<p class="hd">Reached</p>${l.filter(done).map(line).join('')}`:''}</div>`)}
// everything you can wear. Tap one you've unlocked to put it on
const worn=(w,k)=>(wear[w]||'')===k,looksN=()=>Object.keys(LOOK).reduce((a,w)=>a+cnt(Object.keys(LOOK[w].l),k=>has2(w,k)),0),perksN=()=>cnt(Object.keys(TENANT),k=>(TENANT[k].g||TENANT[k].rk)&&yours(k));
const how=o=>{if(o.rk)return`Unlock it at rank ${o.rk}. You’re rank ${best.rank}.`;const q=GOAL[o.g];return`Unlock it with the ${q.n} goal. ${q.d}.${q.p?` You’re at ${count(q.p(facts()))}.`:''}`};
let kept=0;function lookPop(){store.set('saw',looksN());badgeNew();const some=Object.keys(LOOK).some(w=>Object.keys(LOOK[w].l).some(k=>has2(w,k)));
 open(`<h3>Cosmetics</h3><div class="stage"><canvas id="show" role="img" aria-label="Your looks together"></canvas>${some?`<button class="btn round glass" data-a="mix" aria-label="Mix it up">${ico('ph-shuffle')}</button>`:''}</div><div class="scroll shelf">${Object.entries(LOOK).map(([w,o])=>{const ks=Object.keys(o.l);return`<p class="hd"><span>${o.n}</span><em class="num">${cnt(ks,k=>has2(w,k))} of ${ks.length}</em></p><div class="cells">${['',...ks].map(k=>{const y=!k||has2(w,k),n=k?o.l[k].n:'Classic';return`<button class="cell look${y?'':' shut'}${worn(w,k)?' on':''}" data-a="${y?'wear':'shut'}" data-w="${w}" data-k="${k}" aria-pressed="${worn(w,k)}" aria-label="${n}${y?'':', locked'}"><span class="pic ${w}" style="background-image:url(${shot(w,k,132)})">${y?'':`<i>${ico('lock')}</i>`}</span><small>${n}</small></button>`}).join('')}</div>`}).join('')}</div>`);if(kept){$('#panel .shelf').scrollTop=kept;kept=0}preview()}
function shutPop(w,k){const o=LOOK[w].l[k];open(`<div class="who"><span class="pic big ${w}" style="background-image:url(${shot(w,k,132)})"></span><div><h3>${o.n}</h3><p>${o1(LOOK[w].one)}</p></div></div>${w==='party'?'':`<div class="stage"><canvas id="show" role="img" aria-label="${o.n}, shown in play"></canvas></div>`}<p class="lead">${how(o)}</p>${bts('<button class="btn" data-a="close">Done</button>'+(w==='party'&&!calm.matches?`<button class="btn go" data-a="cheer" data-k="${k}">Preview</button>`:''))}`);back=lookPop;if(w==='party')confetti(k);else preview({[w]:k})}
const o1=s=>s[0].toUpperCase()+s.slice(1);
// the whole outfit in motion, at the top of the tab: a short shot on a loop, drawn with the game's own brushes
let showing=0;
function preview(over={}){const c=$('#show');if(!c)return;const id=++showing,z=c.clientWidth*DPR/W,ph=180,x=c.getContext('2d'),lx=W/2,ly=ph-32,A=.36,V=300,LOOP=3;c.width=Math.round(W*z);c.height=Math.round(ph*z);let t0=0,last=0,plays=0,mine=[],husk=[],back2=null,bk='',hit=[0,0];
 const at=(u,top)=>{const m=(ly-top)/(V*Math.cos(A)),v=u<m?u:2*m-u;return[lx+Math.sin(A)*V*u,ly-Math.cos(A)*V*v]},tops=[80,48,R+2];
 const paint=(t,dt)=>{const was=g,old={...wear};Object.assign(wear,over);g=x;
  try{if(bk!==wear.board||!back2){bk=wear.board;back2=document.createElement('canvas');back2.width=c.width;back2.height=c.height;const y=back2.getContext('2d');y.fillStyle='#141417';y.fillRect(0,0,c.width,c.height);BOARDS[bk]?.(y,c.width,c.height,z)}
   x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.drawImage(back2,0,0);x.setTransform(z,0,0,z,0,0);
   for(let q=0;q<2;q++)for(let k=0;k<COLS;k++){const X=6+k*(BW+GX),Y=14+q*(BH+GY),gone=k===4&&hit[1-q];if(gone&&t<LOOP-.35)continue;const e=gone?1-Math.pow(1-(t-LOOP+.35)/.35,3):1;x.globalAlpha=e;x.drawImage(sprite({s:(k*3+q*2+(k>3))%4,e:null,hp:1+(k+q)%2,m:1+(k+q)%2},1+(k+q)%2,false,false),X-1,Y-1-(1-e)*14,BW+2,BH+2)}
   x.globalAlpha=1;for(const o of husk){o.l-=dt*4.5;if(o.l>0){const e=(1-o.l)*9;x.globalAlpha=o.l*.75;x.fillStyle=o.c;g2(x,o.x-e,o.y-e*.7,BW+e*2,BH+e*1.4,8+e*.5);x.fill()}}for(const p of mine)mote(p,dt);mine=mine.filter(p=>p.l>0);x.globalAlpha=1;
   const f=t-.7,pl=f<0?1-Math.pow(1-clamp((t-.15)/.4,0,1),3):Math.exp(-f*8)*Math.cos(f*26),bx=lx-Math.sin(A)*22*pl,by=ly+Math.cos(A)*22*pl;goo(lx,ly,19,bx,by,R+6.5,z);if(f<0||t>LOOP-.5)orb(bx,by,R,'plain');
   for(let k=0;k<3;k++){const u=f-k*.13;if(u<0)continue;const o={r:R,tr:[]};for(let j=(wear.trail?11:7)+(LOOK.trail.l[wear.trail]?.long?7:0);j>=0;j--){const v=u-j/60;if(v>=0)o.tr.push(...at(v,tops[k]))}const[X,Y]=at(u,tops[k]);if(Y>ph+90||X>W+90)continue;if(o.tr.length>4)tail(o,'#b3d7b5');orb(X,Y,R,'plain');
    if(k<2&&!hit[k]&&u>=(ly-tops[k])/(V*Math.cos(A))){hit[k]=1;const y=14+(1-k)*(BH+GY),s=(12+(1-k)*2+1)%4;if(!calm.matches)mine.push(...bits(202,y,s,12,300));husk.push({x:202,y,c:COL[s].c,l:1})}}
  }finally{g=was;Object.assign(wear,old)}};
 if(calm.matches){paint(.5,0);return}
 const go=n=>{if(id!==showing||!c.isConnected||!popped())return;if(last&&n-last<10)return requestAnimationFrame(go);const dt=last?Math.min(.034,(n-last)/1000):0;last=n;t0+=dt;if(t0>=LOOP){t0-=LOOP;hit=[0,0];husk=[];if(++plays>2){mine=[];paint(1.05,0);return}}paint(t0,dt);requestAnimationFrame(go)};requestAnimationFrame(go)}
// put on a random mix of everything unlocked
function mix(){for(const w in LOOK){const l=Object.keys(LOOK[w].l).filter(k=>has2(w,k)&&k!==wear[w]);if(l.length)best.look={...best.look,[w]:pick(l)}}store.set('best',best);dress();wornNow()}
const wornNow=()=>{document.querySelectorAll('.cell.look').forEach(q=>{const y=worn(q.dataset.w,q.dataset.k);q.classList.toggle('on',y);q.setAttribute('aria-pressed',y)});if(calm.matches)preview()};
function putOn(w,k){best.look={...best.look,[w]:k};store.set('best',best);dress()}
const badgeNew=()=>{const dot=(a,y)=>$(`#home [data-a=${a}]`)?.classList.toggle('new',y);dot('looks',store.get('saw',0)<looksN());dot('coll',store.get('sawp',0)<perksN())};
function collPop(){store.set('sawp',perksN());badgeNew();const ks=Object.keys(TENANT),got=k=>best.seen.includes(k);
 open(`<h3>Collection</h3>${tabs('coll')}<p class="lead">${best.seen.length} of ${ks.length} perks found.</p><div class="scroll shelf">${['Common','Uncommon','Rare'].map((n,r)=>{const l=ks.filter(k=>TENANT[k].r===r).sort((a,z)=>got(z)-got(a)||yours(z)-yours(a)||(TENANT[a].rk||99)-(TENANT[z].rk||99));return`<p class="hd"><span><i class="rar r${r}"></i>${n}</span><em class="num">${l.filter(got).length} of ${l.length}</em></p><div class="cells">${l.map(k=>got(k)?`<button class="cell" data-a="peek" data-k="${k}"><span class="ico g2 ${tone(k)}">${ico(TENANT[k].i)}</span><small>${TENANT[k].n}</small></button>`:!yours(k)?`<button class="cell" data-a="hint" data-k="${k}" aria-label="Locked perk"><span class="ico g2 none">${ico('lock')}</span><small>${TENANT[k].rk?'Rank '+TENANT[k].rk:'Goal'}</small></button>`:`<div class="cell" role="img" aria-label="Not found yet"><span class="ico g2 none">${ico(TENANT[k].i)}</span></div>`).join('')}</div>`}).join('')}</div>`)}
function peekPop(k){const o=TENANT[k];open(`<div class="who"><span class="ico g2 ${tone(k)}">${ico(o.i)}</span><div><h3>${o.n}</h3><p>${['Common','Uncommon','Rare'][o.r]} perk, $${o.$}</p></div></div><p class="lead">${o.d}${yours(k)?'':`. ${how(o)}`}</p>${bts('<button class="btn" data-a="close">Done</button>')}`);back=collPop}
const at=(f,i)=>`Stage ${f}, ${i<2?'round '+(i+1):'boss'}`;
function recPop(){const l=best.life,s=streak(),L=best.log.filter(r=>HOUSE[r.h]),line=(a,z)=>`<div class="row pl"><div>${a}</div><b class="num">${z}</b></div>`;
 open(`<h3>Collection</h3>${tabs('rec')}<div class="scroll">${[['Rank',best.rank],['XP',fmt(xp())],['Best shot',fmt(best.volley)],['Highest stage beaten',best.floor||'None yet'],['Daily streak',s+(s===1?' day':' days')],['Runs finished',fmt(l.n)],['Bricks broken',fmt(l.br)],['Tricks landed',fmt(l.tr)]].map(p=>line(...p)).join('')}${L.length?`<p class="hd">Last runs</p>${L.map(r=>row(r.y?'calendar':HOUSE[r.h].i,'tw s-mode',r.y?'Daily run':HOUSE[r.h].n+(r.l>1?', level '+r.l:''),`${at(r.f,r.i)}. Best shot ${short(r.v)}`,`<em>${new Date(r.d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}</em>`)).join('')}`:''}</div>`)}
function shareText(){const f=phase==='ending'?9:run.floor,sq=Array.from({length:8},(_,i)=>i+1<f?'🟩':i+1===f&&run.bi?'🟨':'⬛').join('');
 return`Break It Down${run.day?', daily '+new Date(run.day+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):', '+inMode()}\n${sq}\n${phase==='ending'?'All eight stages':at(run.floor,run.bi)}, best shot ${fmt(run.best)}${run.day&&streak()>1?'\n'+streak()+' days in a row':''}`}
async function share(e){const text=shareText(),url=/github\.io$/.test(location.hostname)?location.origin+location.pathname:'';
 if(navigator.share)try{await navigator.share(url?{text,url}:{text});return}catch(x){if(x.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text+(url?'\n'+url:''));if(e.isConnected){e.querySelector('use').setAttribute('href','#i-check');e.setAttribute('aria-label','Copied')}say('Copied')}catch{ui.no();bump0(e,'nope')}}
function levelPop(k){const o=HOUSE[k],top=lvOf(k);open(`<h3>${o.n}</h3><p class="lead">Each level adds to the ones before it.</p><div class="scroll">${LEVEL.map((d,i)=>{const y=i<=top;return row(y?i<top?'trophy':o.i:'lock',y?'tw s-mode':'tn s-mode','Level '+(i+1),y?d:d+`. Beat level ${i} to unlock`,y?`<button class="get" data-a="new" data-k="${k}" data-l="${i+1}" aria-label="Start ${o.n}, level ${i+1}">Start</button>`:'',y?'':'dimrow')}).join('')}</div>`);back=housePop}
function housePop(){const fs=Object.values(HOUSE).map(o=>o.f).filter(f=>f>best.floor),next=Math.min(...fs),sv=store.get('run3',null),st=streak(),d=today(),n=best.day?.d===d?best.day.n:0;open(`<h3>Choose a mode</h3>${sv?'<p class="lead">A new run replaces the one you saved.</p>':''}<div class="scroll">${row('calendar','tw s-mode','Daily run',`${HOUSE[dayHouse(d)].n} today, the same for everyone`+(n?`. Best ${n} ${n===1?'round':'rounds'}`:'')+(st>1?`. ${st} days in a row`:''),'<button class="get" data-a="new" data-k="daily" aria-label="Start the daily run">Start</button>')}${Object.entries(HOUSE).filter(([k,o])=>best.floor>=o.f||o.f===next).map(([k,o])=>{const y=best.floor>=o.f;return row(y?o.i:'lock',y?'tw s-mode':'tn s-mode',o.n+(best.won.includes(k)?`<span class="mark" role="img" aria-label="Beaten">${ico('trophy')}</span>`:''),y?o.d+(lvOf(k)?`. Level ${lvOf(k)} beaten`:''):`Beat stage ${o.f} to unlock`,y?lvOf(k)?`<button class="get" data-a="level" data-k="${k}" aria-label="Choose a level of ${o.n}">Levels</button>`:`<button class="get" data-a="new" data-k="${k}" aria-label="Start ${o.n}">Start</button>`:'',y?'':'dimrow')}).join('')}</div>`)}
// the outline says what kind of thing it is, the color of a perk says how rare it is, and the icon says which one
const KINDS=[['<i></i>','r0','Perk','Bends the scoring, until you sell it'],[face('plain'),'s-ball','Ball','Joins every shot'],['<i></i>','tw s-pack','Pack','Open it and choose one'],['<i></i>','tm s-up','Upgrade','Lasts the whole run'],['<i></i>','tw s-brick','Brick','Levels up a color, or brings out more special bricks'],['<i></i>','tm s-twist','Twist','Changes the wall for a round'],['<i></i>','tw s-goal','Goal',''],['<i></i>','tw s-mode','Mode','']];
const helpPop=()=>open(`<h3>How to play</h3><div class="scroll"><button class="row" data-a="learn"><span class="ico g2 tn">${ico('ph-cap')}</span><div><b>Tutorial</b></div><em>${ico('chevron-right')}</em></button>${[['hand','Pull back and let go','Drag anywhere to aim, like a slingshot. All your balls follow the same line. Slide back up to cancel.'],['hourglass','Hold for slow motion','Press and hold the board while the balls are moving.'],['up-flick','Flick to change course','While you hold, pull back and let go. Every ball in the air turns that way. You get one flick a round, shown to the right of the launcher.'],['layers','Put your balls in order','Open Your balls and tap one to move it. Some balls help or copy the ones next to them, and the aim line follows the first.'],['ph-calculator','Hits are Points, breaks are Mult','They multiply when the last ball falls, so a long shot behind the wall is worth far more.'],['zap','Some balls have powers','Split, Bomb, Homing and Lightning balls have a chance to go off every time they hit a brick.'],['heart','Hold the line','The wall drops a row after every shot. If it crosses the dashed line you lose a heart. Beating a boss heals one.'],['ph-cards-three','Collect perks','Between rounds, buy balls and perks that bend the scoring. They score in order, so add Mult before you multiply it. Their color is their rarity. Green is common, yellow is uncommon and red is rare.'],['ph-arrow-fat-up','Upgrade your perks','Tap a perk you own and pay to raise its level, up to 3. A small arrow in the shop marks the ones you can afford.'],['ph-money-wavy','Earn money','Interest pays $1 for every $5 you keep. Extra score pays $1 each time you beat the target again. Each pays up to $5.']].map(r=>row(r[0],'tn',r[1],r[2],'')).join('')}<p class="hd">Tricks</p><p class="ft">Each gives ×1.5 Mult to the shot that lands it, once a round.</p>${Object.values(TRICK).map(o=>row(o.i,'tn',o.n,o.d,'')).join('')}<p class="hd">Shapes</p>${KINDS.map(k=>row(...k,"")).join("")}<p class="hd">Twists</p>${Object.values(TWIST).map(o=>row(o.i,'tm s-twist',o.n,o.d,'')).join('')}<p class="hd">Special bricks</p>${Object.values(ENH).map(o=>row(o.i,'tw s-brick',o.n,o.d,'')).join('')}</div>`);
let opts=[];
function packOpts(k){fixed('pack'+k+(run.rolls||0),()=>{
 if(k==='gym'||k==='dup'){const kind=o=>o.t+(o.d||0);opts=shuffle(run.flock.slice()).filter((o,i,l)=>k==='gym'||l.findIndex(z=>kind(z)===kind(o))===i).slice(0,4).map(o=>({t:k,o}));return}
 const two=k==='tenant'||k==='rare',min=k==='rare'?1:0,ks=two?[rollTenant([],min)]:shuffle(k==='plan'?[0,1,2,3]:k==='mix'?Object.keys(ENH):Object.keys(BALL).slice(1)).slice(0,k==='plan'?2:3);if(two)ks.push(rollTenant(ks,min));opts=ks.map(q=>({t:two?'tenant':k,k:q}));})}
function openPack(k,l){if(l)opts=l.map(o=>o.id?{t:o.t,o:run.flock.find(q=>q.id===o.id)}:o).filter(o=>!o.t.match(/gym|dup/)||o.o);else packOpts(k);
 if(k==='gym'||k==='dup'){
  open(`<h3>${PACK[k].n}</h3><p class="lead">${k==='gym'?'Choose a ball to do +2 damage for good.':'Choose a ball to copy, upgrades and all.'}</p><div class="scroll">${opts.map(({o},i)=>`<div class="row"><span class="ico g2 s-ball">${face(o.t)}</span><div><b>${BALL[o.t].n}</b><p>${k==='gym'?`${dmg(o)} to ${dmg(o)+2} damage`:BALL[o.t].t+(o.d?`. Upgraded, +${o.d} damage`:'')}</p></div><button class="get" data-a="take" data-i="${i}">${k==='gym'?'Boost':'Copy'}</button></div>`).join('')}</div>${bts('<button class="btn" data-a="close">Skip</button>')}`,{lock:true});return}
 open(`<h3>${PACK[k].n}</h3><p class="lead">Choose one.</p><div class="scroll">${opts.map((q,i)=>{const o=good(q);return row(o.i,o.c,o.n,o.d,`<button class="get" data-a="take" data-i="${i}">Take</button>`)}).join('')}</div>${bts('<button class="btn" data-a="close">Skip</button>')}`,{lock:true})}
function land(from,t){const to=t==='tenant'?$('#ten').children[run.ten.length-1]:t==='ball'||t==='gym'||t==='dup'?$('#fk'):t==='plan'?($('#lv').offsetWidth?$('#lv'):$('#blind')):t==='perk'||t==='mix'?$('#blind'):null;if(!to||!from)return;if(t==='tenant')to.classList.add('wait');flyTo(from.r,to,{html:from.h,cls:'tile '+from.c,ms:460,done:()=>{if(t==='tenant'){to.classList.remove('wait');bump0(to,'hit')}sfx.load()}})}
const bump0=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
const lift=e=>{const q=e?.closest('.row,.card')?.querySelector('.ico');return q&&{r:q.getBoundingClientRect(),h:q.innerHTML,c:q.className.replace('ico','').trim()}};
function gain(o){
 if(o.t==='gym')o.o.d=(o.o.d||0)+2;else if(o.t==='dup')run.flock.push({...o.o,id:nid++});else if(o.t==='mix'){run.mix=run.mix||{};run.mix[o.k]=(run.mix[o.k]||0)+1}
 else if(o.t==='tenant')addTenant(o.k);else if(o.t==='plan')run.lv[o.k]++;else if(o.t==='ball')run.flock.push(ball(o.k))}
function take(i){const o=opts[i],from=lift($(`#panel [data-i="${i}"]`));if(o.t==='tenant'&&run.ten.length>=slots()){$('#panel .lead').textContent='No slot for another perk.';return}
 gain(o);delete run.pack;goals();
 sfx.buy();close();land(from,o.t);save()}

// a capsule drops in when a goal is reached. They queue so two never overlap
let toasts=Promise.resolve();
function toast(k){const rk=!GOAL[k]&&+k.slice(4),ru=rk&&rankGive(rk),o=GOAL[k]||{i:'ph-medal',n:'Rank '+rk,d:''};toasts=toasts.then(()=>new Promise(r=>{const e=document.createElement('div');const hi=$('#pop').className==='on';e.className='toast'+(hi?' hi':'');e.setAttribute('role','status');e.innerHTML=`<span class="ico g2 tw s-goal">${ico(o.i)}</span><div><b>${o.n}</b>${GIVES[k]||ru||o.d?`<p>${GIVES[k]||ru?'Unlocked '+(GIVES[k]||ru).s:o.d}</p>`:''}</div>`;$('#fx').append(e);{const q=$('#screen').getBoundingClientRect(),w=e.offsetWidth/2+10;e.style.left=clamp(q.left+q.width/2,w,Math.max(w,innerWidth-w))+'px'}sfx.coin(3);
 const X='translateX(-50%) ',up=[{transform:X+`translateY(${hi?-90:90}px) scale(.9)`,opacity:0},{transform:X,opacity:1}],f=calm.matches?[{opacity:0},{opacity:1}]:up;
 e.animate(f,{duration:calm.matches?200:480,easing:'cubic-bezier(.22,1.3,.36,1)'});setTimeout(()=>{const a=e.animate([...f].reverse(),{duration:260,easing:'ease-in',fill:'forwards'});a.onfinish=()=>{e.remove();r()}},2500)}))}
function confetti(k=wear.party){if(calm.matches)return;document.querySelectorAll('.bit').forEach(e=>e.remove());const w=innerWidth,h=innerHeight,o=PARTY[k];let at;
 for(let i=0;i<(o?.n||60);i++){const e=document.createElement('i'),z=o?.z;e.className='bit';if(o)e.style.cssText=`width:${z}px;height:${z}px;border-radius:0;background:url(${piece(k,o.out?Math.floor(i/o.out):i)}) center/contain no-repeat`;else e.style.background=COL[i%4].c;$('#fx').append(e);
  let f,t,wait=rnd()*700,ease='cubic-bezier(.4,0,.8,.7)';const x=rnd()*w,s=.7+rnd()*.8;
  if(o?.out){if(i%o.out===0)at=[w*(.15+rnd()*.7),h*(.12+rnd()*.45),i/o.out*260,.8+rnd()*.5];const a=(i%o.out)/o.out*6.2832,m=Math.min(w,h)*.34*at[3]*(i%2?.55:1)*(.9+rnd()*.2),go=(d,y,s)=>`translate(${at[0]-z/2+Math.cos(a)*d}px,${at[1]-z/2+Math.sin(a)*d+y}px) rotate(${a}rad) scale(${s})`;
   f=[{transform:go(0,0,.3),opacity:0},{transform:go(m*.12,0,.9),opacity:1,offset:.04},{transform:go(m*.92,4,1),opacity:1,offset:.6},{transform:go(m,34,.4),opacity:0}];t=o.t*1000;wait=at[2];ease='cubic-bezier(.1,.7,.3,1)'}
  else if(o?.up){const q=(rnd()-.5)*90,p=(y,X,r)=>({transform:`translate(${x-z/2+X}px,${y}px) rotate(${r}deg) scale(${s})`});f=[p(h+z,0,-6),p(h*.62,q,7),p(h*.25,-q*.4,-6),p(-z*2,q,5)];t=o.t*1000+rnd()*900;ease='linear'}
  else{const v=k==='ducks'?90:720,q=(rnd()-.5)*160,r=(rnd()-.5)*v,tip=o?.tip?` rotateX(${360+rnd()*720}deg)`:'',flat=o?.tip?' rotateX(0deg)':'';f=[{transform:`translate(${x}px,${-30-(z||0)}px) rotate(0deg)${flat} scale(${s})`},{transform:`translate(${x+q}px,${h+40}px) rotate(${r}deg)${tip} scale(${s})`}];t=(o?.t||1.5)*1000+rnd()*900}
  e.animate(f,{duration:t,delay:wait,easing:ease,fill:'both'}).onfinish=()=>e.remove()}}

const goSelect=()=>{b=null;setPhase('select');save()};
const lookup=l=>l==='perk'?{t:'perk',k:run.perkOffer}:l.startsWith('it')?run.shop.it[l[2]]:run.shop.packs[l[2]];
const ACT={
 new(e){back=null;if($('#pop').classList.contains('on'))close();token++;log(run&&run.phase!=='over'?run:store.get('run3',null)?.run);newRun(e.dataset.k,+e.dataset.l||1)},level(e){levelPop(e.dataset.k)},pickh(){if(rookie()&&!store.get('run3',null)){if(store.get('learned',0)){token++;makeRun();startRound()}else learn()}else housePop()},learn(){learn()},learned(){learned()},coll(e){const again=e.closest('.seg');collPop();if(again)$('#panel').classList.remove('form')},goals(){goalPop();$('#panel').classList.remove('form')},looks(){lookPop()},mix(){mix()},ranks(){rankPop()},day(){dayPop()},more(e){const s=e.parentElement.querySelector('.scroll');s.scrollBy({top:s.clientHeight*.7,behavior:calm.matches?'auto':'smooth'})},shut(e){kept=e.closest('.scroll').scrollTop;shutPop(e.dataset.w,e.dataset.k)},cheer(e){confetti(e.dataset.k)},wear(e){const{w,k}=e.dataset;putOn(w,k);if(w==='party')confetti();if(e.classList.contains('cell'))wornNow();else{e.outerHTML=`<em aria-label="On">${ico('check')}</em>`}},rec(){recPop();$('#panel').classList.remove('form')},share(e){share(e)},peek(e){peekPop(e.dataset.k)},hint(e){const o=TENANT[e.dataset.k];open(`<div class="who"><span class="ico g2 ${tone(e.dataset.k)}">${ico(o.i)}</span><div><h3>${o.n}</h3><p>Locked perk</p></div></div><p class="lead">${o.d}.</p><p class="lead">${how(o)}</p>${bts('<button class="btn" data-a="close">Done</button>')}`);back=collPop},
 cont(){const s=store.get('run3',null);s?load(s):housePop()},
 home(){save();back=null;$('#pop').className='';paused=false;setPhase('title')},
 menu(){if(phase==='score')rush=pauseNext=true;else menuPop()},close(){if(popLock&&event?.target?.id==='scrim')return;if(run?.pack&&popLock){delete run.pack;save()}close()},
 deck(){picked=null;deckPop()},tricks(e){trickPop();if(e.id==='tk')back=null},ord(e){const i=+e.dataset.i;if(picked==null)picked=i;else{if(picked!==i)run.flock.splice(i,0,run.flock.splice(picked,1)[0]);picked=null}deckPop();$('#panel').classList.remove('form');hud();save()},help(){helpPop();if(run)back=menuPop},set(){setPop()},news(e){const s=e.id!=='ver';newsPop();if(s)back=setPop},wipe(){wipePop()},moving(){movePop()},
 async stats(e){const t=statText();try{await navigator.clipboard.writeText(t);if(e.isConnected){e.querySelector('b').textContent='Copied';e.querySelector('p').textContent='Paste it in a message to whoever’s asking';e.querySelector('use').setAttribute('href','#i-check')}}catch{codePop(t,'Select all of this and copy it.','Play stats');back=setPop}},
 async copy(e){const t=saveCode();try{await navigator.clipboard.writeText(t);if(e.isConnected){e.querySelector('b').textContent='Copied';e.querySelector('p').textContent='Now paste it in the other icon';e.querySelector('use').setAttribute('href','#i-check')}}catch{codePop(t,'Select all of this and copy it.')}},
 async paste(e){let t;try{t=await navigator.clipboard.readText()}catch{if(e.isConnected)codePop('','Paste your save here.');return}
  if(e.isConnected&&!offer(t))codePop('','That isn’t a save from this game. Copy it again in the other icon, then paste it here.')},
 usecode(){if(!offer($('#code').value))$('#panel .lead').textContent='That isn’t a whole save. Copy it again in the other icon, then paste it here.'},
 usesave(){const o=incoming;if(!o)return;incoming=null;const B2=o.best,L=(l,t)=>Array.isArray(l)?l.filter(k=>t[k]):[];Object.assign(best,{floor:B2.floor,volley:B2.volley,seen:L(B2.seen,TENANT),goals:L(B2.goals,GOAL),won:L(B2.won,HOUSE),lvl:Object.fromEntries(Object.entries(B2.lvl||{}).filter(([k,v])=>HOUSE[k]&&Number.isInteger(v)&&v>0&&v<9)),day:isDay(B2.day)?B2.day:null,streak:isDay(B2.streak)?B2.streak:null,life:{...Object.fromEntries(['n','br','tr','rd'].map(k=>[k,+B2.life?.[k]||0])),bo:+bossesOf(B2.life||{})||0},rank:1,own:L(B2.own||B2.seen,TENANT),look:Object.fromEntries(Object.keys(LOOK).filter(w=>LOOK[w].l[B2.look?.[w]]).map(w=>[w,B2.look[w]])),log:(Array.isArray(B2.log)?B2.log:[]).filter(r=>r&&HOUSE[r.h]&&isDay({d:r.d,n:1})&&['l','f','i','v'].every(k=>Number.isFinite(r[k]))).slice(0,10)});goals({quiet:1});dress();store.set('best',best);for(const k in opt)if(typeof o.opt?.[k]==='boolean')opt[k]=o.opt[k];store.set('opt',opt);haptics();store.set('run3',o.run);token++;back=null;run=null;$('#pop').className='';paused=false;setPhase('title')},
 erase(){Object.assign(best,{floor:0,volley:0,seen:[],goals:[],won:[],lvl:{},day:null,life:{n:0,br:0,tr:0},log:[],streak:null,look:{},rank:1,own:[]});dress();store.set('saw',0);store.set('sawp',0);for(const k in stats)delete stats[k];Object.assign(stats,fresh0());keepStats();store.set('best',best);store.set('run3',null);store.set('learned',0);store.set('bought',0);back=null;run=null;$('#pop').className='';paused=false;setPhase('title')},
 opt(e){opt[e.dataset.k]=!opt[e.dataset.k];store.set('opt',opt);e.setAttribute('aria-checked',opt[e.dataset.k]);e.querySelector('.sw').classList.toggle('on');wake();ui[opt[e.dataset.k]?'on':'off']();if(e.dataset.k==='haptic')haptics();if(e.dataset.k==='shapes')refresh()},
 raise(e){const on=!raised(run.bi);run.bet=on?run.floor*3+run.bi:null;e.setAttribute('aria-checked',on);e.querySelector('.sw').classList.toggle('on',on);$('#screen .now p').innerHTML=blindText(run.bi);ui[on?'on':'off']();save()},
 start(){startRound()},
 cash(){cashOut();goals();if(run.beat){run.beat=false;setPhase('ending');sfx.win();save()}else{setPhase('shop');save()}},
 next(){goSelect()},endless(){setPhase('shop');save()},
 roll(){if(run.money<run.shop.roll)return;run.money-=run.shop.roll;run.shop.roll++;stock(false);sfx.toss();hud();SCREEN.shop();save()},
 tell(e){const g=lookup(e.dataset.l),o=good(g);open(`<div class="who"><span class="ico g2 ${o.c}">${ico(o.i)}</span><div><h3>${o.n}</h3><p>${g.t==='pack'?'Pack':'Upgrade'}, $${o.p}</p></div></div><p class="lead">${o.d}${g.t==='perk'?'. Lasts the whole run':''}.</p>${bts('<button class="btn" data-a="close">Done</button>')}`)},
 buy(e){const g=lookup(e.dataset.l),from=lift(e);if(buy(g)){store.set('bought',1);if(g.t==='perk')run.perkSold=run.perkOffer+run.floor;hud();SCREEN.shop(true);if(g.t!=='pack')land(from,g.t);goals();save()}},
 tenant(e){if(phase==='over'||phase==='ending'){peekPop(run.ten[e.dataset.i].id);back=null}else if(phase!=='score')tenantPop(+e.dataset.i)},
 mv(e){const i=+e.dataset.i,z=i+ +e.dataset.d,j=run.ten;[j[i],j[z]]=[j[z],j[i]];tenants();const p=$('#panel');tenantPop(z);p.classList.remove('form');save()},
 up(e){const i=+e.dataset.i;if(!upgrade(run.ten[i]))return;sfx.up();hud();if(phase==='shop')SCREEN.shop(true);tenantPop(i);bump0($('#panel .who .ico'),'up');bump0($('#ten').children[i],'up');goals();save()},
 sell(e){const j=run.ten.splice(+e.dataset.i,1)[0];run.money+=sellPrice(j);for(const t of run.ten)if(t.id==='resale')t.v+=.25;sfx.buy();close();save()},
take(e){take(+e.dataset.i)}};
let event=null;
document.addEventListener('animationend',e=>{if(e.animationName.startsWith('jhit'))e.target.closest('.jk')?.classList.remove('hit','hit2')});
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t?.matches('.jk,.soft')&&spent&&e.timeStamp-spent<400){spent=0;return}if(!t||t.closest('#panel')&&!$('#pop').classList.contains('on')||hold!=null&&aloft())return;wake();if(t.ariaDisabled==='true'){ui.no();bump0(t,'nope');return}if(t.dataset.a==='close'&&popLock&&e.target.id==='scrim')return;event=e;if(t.dataset.a!=='raise'&&t.dataset.a!=='opt'&&!(t.dataset.a==='menu'&&phase==='score'))ui[KIND[t.dataset.a]||'tap']();ACT[t.dataset.a]?.(t)});

/* aiming: pull back from anywhere that isn't a button. Perks count as anywhere, since a thumb rests there on the open phone */
let pressed=0,spent=0; // spent marks a press that aimed, held or flicked, so it doesn't also count as a tap
$('#app').addEventListener('pointerdown',e=>{wake();if(phase==='score'){rush=true;return}if(phase!=='play'||paused||e.target.closest('[data-a]:not(.jk,.soft)'))return;pressed=e.timeStamp;$('#intro').classList.remove('on');
 if(aloft()){if(fl)return;hold=e.pointerId;fl={x:e.clientX,y:e.clientY,dx:0,dy:0};if(held<3)store.set('held',++held);hint(b.flicks>0&&flicked<3?'Now pull back and let go to flick':'');return}if(!canAim()||pull&&pull.id!=='key'&&pull.id!=='demo')return;hint('');pull={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}});
addEventListener('pointermove',e=>{if(pull?.id!==e.pointerId)return;touched=performance.now();ask();pull.dx=e.clientX-pull.x;pull.dy=e.clientY-pull.y;
 const n=aimed()?Math.round(aimOf()/.07):null;if(n!==pull.n){if(n!=null&&pull.n==null)feel('arm');if(n!=null&&e.timeStamp-(pull.t||0)>28){ui.tick(Math.min(1,Math.hypot(pull.dx,pull.dy)/160));pull.t=e.timeStamp}pull.n=n}});
const release=()=>{const[x,y]=pullAt();snap={x:x-LX,y:y-LY,t:0};pull=null};
const up=e=>{if(pull?.id!==e.pointerId)return;const go=e.type==='pointerup'&&canAim()&&aimed(),a=aimOf();release();if(go){spent=e.timeStamp;shoot(a);teach()}else if(phase==='play'&&!balls.length&&!fire&&!$('#intro').classList.contains('on'))hint('Pull back and let go')};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('pointermove',e=>{if(e.pointerId===hold)flMove(e.clientX,e.clientY)});addEventListener('touchmove',e=>{if(fl&&e.touches.length===1)flMove(e.touches[0].clientX,e.touches[0].clientY)},{capture:true,passive:true});
addEventListener('pointerup',e=>{if(e.pointerId===hold)letUp(e)});addEventListener('pointercancel',e=>{if(e.pointerId===hold&&e.pointerType!=='touch')letUp()});
for(const k of['touchend','touchcancel'])addEventListener(k,e=>{if(!e.touches.length)letUp(e)},{capture:true,passive:true});addEventListener('blur',letUp);document.addEventListener('visibilitychange',letUp);
$('#app').addEventListener('touchmove',e=>{if(!e.target.closest('.scroll,[data-haptic-drag]'))e.preventDefault()},{passive:false});
let key=0;
addEventListener('keyup',e=>{if(e.key===' ')letUp(e)});
addEventListener('keydown',e=>{if(e.target.id==='code'&&e.key!=='Escape')return;if(e.key===' '&&aloft()&&!e.target.closest('button')){e.preventDefault();if(!fl){hold='key';fl={x:0,y:0,dx:0,dy:0,a:0}}return}
 if(hold==='key'&&fl&&/^Arrow(Left|Right)$/.test(e.key)){e.preventDefault();fl.a+=e.key==='ArrowLeft'?-.12:.12;flMove(-Math.sin(fl.a)*90,Math.cos(fl.a)*90);return}if(e.key==='Escape'||e.key==='p'){if($('#pop').classList.contains('on')){if(!popLock)close()}else if(run)ACT.menu();return}
 if(phase!=='play'||paused)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(!canAim())return;key=clamp(key+(e.key==='ArrowLeft'?-.05:.05),-1.3,1.3);pull={id:'key',dx:-Math.sin(key)*110,dy:Math.cos(key)*110}}
 if(e.key===' '&&!e.target.closest('button')){e.preventDefault();if(pull&&pull.id!=='demo'&&canAim()){release();shoot(key)}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(phase==='play'&&!$('#pop').classList.contains('on'))menuPop()}});

/* ---------- saving ---------- */
function state(){if(run?.tut)return null;if(run?.phase==='play'&&undo&&(phase==='score'||fire||balls.length))return undo;return run&&run.phase&&run.phase!=='over'?clone({run,b:run.phase==='play'?b:null,nid}):null}
function save(){if(fast||!run||run.tut)return;const s=state();store.set('run3',s)}
function load(s){token++;run=s.run;b=s.b;nid=s.nid;const p=run.phase;
 if(p==='play'&&b){wantPlay=false;for(const q of b.grid)if(q)q.t=1;enterPlay();
  // left while a shot was in the air: the same shot goes again, so leaving is never a way to take one back
  if(typeof b.aim==='number'){hint('Finishing your shot',1200);const tk=token,go=()=>{if(tk!==token||phase!=='play'||b.aim==null)return;if(paused){setTimeout(go,400);return}redo=b.flk||null;delete b.flk;shoot(b.aim)};setTimeout(go,900)}}
 else if(p==='won'&&run.pay){b={score:run.won.s,target:run.won.t,hands:0,grid:[]};pot();setPhase('won')}
 else if(p==='shop'&&run.shop){setPhase('shop');if(run.pack)openPack(run.pack.k,run.pack.l);else if(run.beat){run.beat=false;setPhase('ending')}}
 else if(p==='ending'&&run.shop)setPhase('ending');else goSelect()}
// a wide safe area down one side means there's a column there that buttons can live in
function rail(){const c=document.documentElement,q=getComputedStyle($('#probe')),r=parseFloat(q.paddingRight),l=parseFloat(q.paddingLeft),on=Math.max(r,l)>=60&&innerHeight>=500;c.classList.toggle('rail',on);c.classList.toggle('left',on&&l>r);
 const h=$('#app').offsetHeight;c.classList.toggle('short',matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches&&$('#probe').offsetHeight-h>20);c.style.setProperty('--ah',h+'px');fitShop()}
addEventListener('scroll',()=>{if(scrollY)scrollTo(0,0)});
haptics();rail();addEventListener('resize',rail);const fits=new ResizeObserver(rail);fits.observe($('#probe'),{box:'border-box'});fits.observe($('#app'),{box:'border-box'}); // the safe area can arrive after the page does
new ResizeObserver(()=>{lay()}).observe($('#board'));new ResizeObserver(fitShop).observe($('#screen'));

function boot(d){dress();stats.opens++;keepStats();goals({quiet:1});setPhase('title');if(d?.run)load(d)}
const hot=window.claude?.hot;hot?.snapshot?.(()=>phase==='title'?null:state());
hot?.ready?hot.ready(boot):boot(hot?.data);

// Test hook: plays whole runs with a simple bot, without drawing. BH.sim(20)
window.BH={wall(w,x){run.plan[run.bi]={w,x}},get s(){return{run,b,phase,balls,fire,best}},tenantPop,openPack,flick,putOn,facts,met,wear,mix,shoppool:n=>{const o={};for(let i=0;i<n;i++)o[rollTenant()]=1;return o},trickPop,shoot,repaint(){refresh();rouse()},heat(v){heat=v;tint();rouse()},goals,levelPop,setPhase,give(...k){run.ten=[];k.forEach(k=>addTenant(k));hud()},flock(...t){run.flock=t.map(k=>ball(k));hud()},
 sim(n=10,o={}){fast=true;const res=[];
  for(let q=0;q<n;q++){makeRun(o.house,o.level);let T=0,end='',vs=[],hs=[],tk=0,tr={};
   while(run.floor<9){phase='play';balls=[];fire=null;makeRound();let r;
    for(;;){for(const c of b.grid)if(c)c.t=1;let t=0;shoot(botShot());while(!wantPlay){step(1/60);t+=1/60;}
     T+=t+3;wantPlay=false;vs.push(b.n);hs.push(b.hits);tk+=b.got.length;b.got.forEach(k=>tr[k]=(tr[k]||0)+1);const sc=b.score,hp=run.hp,h=b.hands;cashIn();
     if(b.saved||b.score>=b.target){r='win';break}if(b.hands<=0||run.hp<=0){end=run.hp<=0?'wall':'shots';break}}
    if(r!=='win')break;cashOut();
    for(let k=0;k<3;k++){for(const g of[...run.shop.it].sort((a,z)=>(z.t==='tenant')-(a.t==='tenant'))){if(g.t==='tenant'&&run.ten.length>=slots())continue;if(g.t==='ball'&&run.flock.length>15)continue;buy(g)}
     if(!k)for(const g of run.shop.packs){const full=run.ten.length>=slots();if((g.k==='tenant'||g.k==='rare')&&full||(g.k==='ball'||g.k==='dup')&&run.flock.length>15||run.money<good(g).p+4||!buy(g))continue;packOpts(g.k);gain(pick(opts))}
     if(run.perkOffer&&run.money>=14&&buy({t:'perk',k:run.perkOffer}))run.perkOffer='';
     if(o.up!==0&&run.ten.length>=Math.min(5,slots()))for(const j of[...run.ten].sort((a,z)=>worth(z)-worth(a)))upgrade(j);
     if(run.ten.length<5&&run.money>=run.shop.roll+5){run.money-=run.shop.roll++;stock(false)}else break}}
   const av=a=>+(a.reduce((x,v)=>x+v,0)/a.length).toFixed(1);
   res.push({tk:tk/vs.length,tr,f:run.floor,bi:run.bi,end,min:+(T/60).toFixed(1),best:run.best,brk:av(vs),hits:av(hs),hp:run.hp,flock:run.flock.length,t:run.ten.map(j=>j.id).join(' ')})}
  fast=false;run=null;setPhase('title');return res}};
}
