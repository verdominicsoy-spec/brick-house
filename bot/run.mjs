// node bot/run.mjs [runs per player] [pages at once] [out.json]     plays whole runs of the real game and says how they went
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';import{chrome,serve}from'./chrome.mjs';import{report}from'./report.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.GAME||path.resolve(here,'..'),read=f=>fs.readFileSync(path.join(here,f),'utf8');
const N=+process.argv[2]||40,W=+process.argv[3]||6,out=process.argv[4],only=process.env.ONLY?.split(','),variety=!!process.env.VARIETY,quit=+process.env.QUIT||0;
export const inside=(f,d)=>f!=='game.js'?null:String(d).replace(/\}\s*$/,()=>'\n'+read('player.js')+'\n}');
// someone who has unlocked everything, so every perk gets a turn
export const PROFILE=`localStorage.setItem('bh-learned','1');localStorage.setItem('bh-opt',JSON.stringify({sound:false,haptic:false,quick:false,shapes:false}));if(!localStorage.getItem('bh-best'))localStorage.setItem('bh-best',JSON.stringify({floor:8,volley:1000,seen:[],own:Object.keys(TENANT),goals:[],won:[],lvl:{},life:{n:5,br:0,tr:0},rank:50}));`;
export async function player(c,url,hash=''){const p=await c.page({init:read('clock.js')});await p.go(url+hash);await p.ev(PROFILE);await p.reload();return p}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const s=await serve(root,{edit:inside}),c=await chrome(),jobs=[],res=[],t0=Date.now(),HOUSES=['brick','glass','bank','lodge','uno','power','rand','flick','tower','daily'];
 for(let i=0;i<N;i++)for(const policy of only||['weak','middling','strong'])jobs.push({seed:1000+i,policy,snaps:i<(policy==='middling'?100:12)&&!variety,quit,...variety?{house:HOUSES[i%10],level:1+i*3%8,cap:15}:{}});
 try{await Promise.all(Array.from({length:W},async()=>{let p=await player(c,s.url);for(let j;j=jobs.shift();){
   try{let r=await p.ev(`BOT.play(${JSON.stringify(j)})`),leaves=0;
    // the app was put away. Open it again from nothing and carry on from what it saved
    while(r.end==='quit'){leaves++;const w=r.was;await p.ev(`Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))`);await p.reload();
     const n=await p.ev(`(()=>{const has=!!document.querySelector('[data-a=cont]');document.querySelector('[data-a=cont]')?.click();const s=BH.s;return{has,phase:s.phase,run:s.run,b:s.phase==='play'?s.b:null,pop:document.querySelector('#pop').className}})()`);
     const wrong=same(w,n);if(wrong)r.notes.push({k:'RESTORE '+wrong,phase:w.phase,air:w.air});const e=r;r=await p.ev(`BOT.play(${JSON.stringify({...j,seed:j.seed+leaves*5003,resume:true,past:{rounds:r.rounds,bought:r.bought,sold:r.sold,shotLog:r.shotLog,ms:r.ms}})})`);r.notes.unshift(...e.notes);r.errors.unshift(...e.errors);if(leaves>25)break}
    r.leaves=leaves;res.push(r)}catch(e){res.push({...j,end:'crash',errors:[String(e)],rounds:[],notes:[],ten:[],flock:[],bought:[],snaps:[]});await p.close().catch(()=>{});p=await player(c,s.url)}
   if(res.length%20===0)console.error(res.length,'runs,',Math.round((Date.now()-t0)/1000)+'s')}}))}finally{await c.close();await s.close()}
 if(out)fs.writeFileSync(out,JSON.stringify(res));console.log(report(res))}
function same(w,n){if(!n.has)return'no Continue button';const strip=o=>JSON.stringify(o,(k,v)=>['t','f','nx','ny','in','z','fresh','w'].includes(k)?undefined:v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v);
 if(n.phase!==w.phase)return`phase ${w.phase} came back as ${n.phase}`;if(w.air)return n.b?.aim===w.aim?'':'the shot in the air has another aim';
 for(const k of new Set([...Object.keys(w.run),...Object.keys(n.run)]))if(!['fresh','flicks'].includes(k)&&strip(w.run[k])!==strip(n.run[k]))return'run.'+k+' '+strip(w.run[k])?.slice(0,80)+' > '+strip(n.run[k])?.slice(0,80);
 if(w.b)for(const k of['score','target','hands','flicks','tricks','fired','boss','boss2','mute','grid','lastA','lastN','bonus'])if(strip(w.b[k])!==strip(n.b[k]))return'b.'+k;if(w.pack&&!n.pop.includes('on'))return'an open pack was lost';return''}
