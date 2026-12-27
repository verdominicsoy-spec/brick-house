const pct=(a,b)=>b?Math.round(a/b*100)+'%':'-',avg=a=>a.length?a.reduce((x,v)=>x+v,0)/a.length:0;
export function report(res){const o=[];const by=(l,f)=>l.reduce((m,x)=>{const k=f(x);(m[k]||=[]).push(x);return m},{});
 for(const[p,l]of Object.entries(by(res,r=>r.policy))){const st=l.map(r=>(r.f-1)*3+r.bi).sort((a,b)=>a-b);
  o.push(`${p}: ${l.length} runs, beat all eight ${pct(l.filter(r=>r.f>8).length,l.length)}, rounds beaten median ${st[st.length>>1]} mean ${avg(st).toFixed(1)}, ${(avg(l.map(r=>r.ms))/60000).toFixed(1)} min a run, shots ${avg(l.map(r=>r.shots||0)).toFixed(0)}`);
  const reach=[1,2,3,4,5,6,7,8].map(f=>{const q=l.flatMap(r=>r.rounds).filter(r=>r.f===f&&r.won!=null);return`${f}: ${[0,1,2].map(i=>{const z=q.filter(r=>r.bi===i);return z.length?pct(z.filter(r=>r.won).length,z.length)+'/'+z.length:'-'}).join(' ')}`});
  o.push('  won/played by stage (round 1, round 2, boss)  '+reach.join('  |  '));
  o.push('  ended by '+Object.entries(by(l,r=>r.end==='over'?r.rounds.at(-1)?.why||'?':r.end)).map(([k,v])=>k+' '+v.length).join(', '))}
 const ends=res.flatMap(r=>r.rounds).filter(r=>r.won!=null);
 for(const[n,f]of[['boss',r=>r.bi===2&&r.boss],['shape',r=>r.w],['twist',r=>r.x||'none']]){const g=by(ends.filter(r=>r.bi===2||n!=='boss'),f);o.push(n+' won '+Object.entries(g).map(([k,v])=>[k,v.filter(r=>r.won).length/v.length,v.length]).sort((a,b)=>a[1]-b[1]).map(([k,a,c])=>`${k} ${Math.round(a*100)}%/${c}`).join(', '))}
 const bad=by(res.flatMap(r=>[...r.errors.map(e=>({k:'ERROR '+e.split('\n').slice(0,2).join(' ')})),...r.notes].map(n=>({...n,seed:r.seed,policy:r.policy,house:r.house}))),n=>n.k+(n.t?' '+n.t:''));
 o.push('noticed: '+(Object.entries(bad).map(([k,v])=>`\n  ${v.length} x ${k}  (${v[0].policy} ${v[0].house} seed ${v[0].seed} ${v[0].at||''} ${v[0].phase||''}${v[0].k.startsWith('pack')?' '+v[0].k:''})`).join('')||'nothing'));
 const lv=res.reduce((s,r)=>s+(r.leaves||0),0);if(lv)o.push('left and reopened '+lv+' times');return o.join('\n')}
