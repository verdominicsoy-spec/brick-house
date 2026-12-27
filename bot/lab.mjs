// node bot/lab.mjs runs.json [pages at once] [what]     the same moments from real runs, replayed with one thing changed
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';import{chrome,serve}from'./chrome.mjs';import{inside,player}from'./run.mjs';
const root=process.env.GAME||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),res=JSON.parse(fs.readFileSync(process.argv[2])),W=+process.argv[3]||8,what=(process.argv[4]||'perks,balls,bosses,shapes,twists').split(','),avg=a=>a.reduce((x,v)=>x+v,0)/a.length;
const all=res.filter(r=>r.policy===(process.env.FROM||'middling')).flatMap(r=>r.snaps||[]).map(s=>JSON.parse(s)),every=(l,n)=>l.filter((_,i)=>i%Math.max(1,Math.floor(l.length/n))===0).slice(0,n);
const base=every(all.filter(r=>r.floor<9&&r.ten.length>0),96).map(r=>JSON.stringify(r)),boss=every(all.filter(r=>r.bi===2&&r.floor<9),96).map(r=>JSON.stringify(r)),jobs=[];
const late={};const s=await serve(root,{edit:inside}),c=await chrome(),out={};
const one=(kind,k,list,code)=>list.forEach((x,i)=>jobs.push({kind,k,f:JSON.parse(x).floor,code:`(()=>{const s=${JSON.stringify(x)},v=[];for(let q=1;q<4;q++)v.push(${code.replaceAll('$S',`${i}*97+q*7`)});return v})()`}));
const p0=await player(c,s.url),K=await p0.ev(`({t:Object.keys(TENANT),b:Object.keys(BALL),o:Object.keys(BOSS),w:Object.keys(SHAPE),x:Object.keys(TWIST)})`);
// a perk goes in place of itself, never twice. It takes a free slot, or is added past the last one
if(what.includes('perks'))for(const k of K.t)one('perk',k,base,`BOT.haul(s,()=>BOT.swap('${k}'),$S)-BOT.haul(s,()=>BOT.swap('${k}',1),$S)`);
if(what.includes('wins'))for(const k of['none',...K.t])one('win',k,base,k==='none'?`BOT.round(s,null,$S)`:`BOT.round(s,()=>BOT.swap('${k}'),$S)`);
if(what.includes('balls'))for(const k of K.b)one('ball',k,base,`BOT.haul(s,()=>BOT.add('${k}'),$S)-BOT.haul(s,null,$S)`);
if(what.includes('ballwins'))for(const k of K.b)one('ballwin',k,base,`BOT.round(s,()=>BOT.add('${k}'),$S)`);
if(what.includes('bosses'))for(const k of['none',...K.o])one('boss',k,boss,`BOT.round(s,()=>BOT.rule('${k}'),$S)`);
if(what.includes('shapes'))for(const k of K.w)one('shape',k,base,`BOT.round(s,()=>BOT.wall('${k}',null),$S)`);
if(what.includes('twists'))for(const k of['none',...K.x])one('twist',k,base,`BOT.round(s,()=>BOT.wall('solid','${k}'),$S)`);
const t0=Date.now();try{await Promise.all(Array.from({length:W},async(_,i)=>{const p=i?await player(c,s.url):p0;for(let j;j=jobs.shift();){const v=await p.ev(j.code);if(typeof v[0]==='number')((late[j.kind+' '+j.k]??={})[j.f<3?'early':'late']??=[]).push(avg(v));((out[j.kind]??={})[j.k]??=[]).push(avg(v.map(o=>typeof o==='number'?o:o.won)));if(typeof v[0]!=='number')((out.why??={})[j.kind+' '+j.k]??=[]).push(...v.map(o=>o.why||'won'))}}))}finally{await c.close();await s.close()}
const sd=l=>{const m=avg(l);return Math.sqrt(avg(l.map(v=>(v-m)**2))/l.length)};
for(const[kind,o]of Object.entries(out)){if(kind==='why')continue;console.log(`\n${kind}: ${kind==='perk'||kind==='ball'?'times the round score, average (spread of the middle half)':'share of rounds won'}`);
 console.log(Object.entries(o).map(([k,l])=>[k,avg(l),l.slice().sort((a,b)=>a-b),sd(l)]).sort((a,b)=>b[1]-a[1]).map(([k,m,l,e])=>kind==='perk'||kind==='ball'?`${k} x${(2**m).toFixed(2)} (${(2**l[l.length>>2]).toFixed(2)}-${(2**l[l.length*3>>2]).toFixed(2)})  stages 1-2 x${(2**avg(late[kind+' '+k].early||[0])).toFixed(2)}, 3 on x${(2**avg(late[kind+' '+k].late||[0])).toFixed(2)}`:`${k} ${Math.round(m*100)}% ±${Math.round(e*100)}`+(o.length?'':` h${out.why[kind+' '+k].filter(w=>w==='hearts').length}`)).join('\n'))}
console.error(Math.round((Date.now()-t0)/1000)+'s');
