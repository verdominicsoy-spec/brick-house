// Runs before the game. Time, chance and animations belong to the bot: nothing moves until K.pump() says so, and the same seed plays the same run.
(()=>{let now=1000,id=1,seed=1;const jobs=new Map,F=1000/60,errors=[];
 const K=window.CLOCK={errors,get now(){return now},seed(n){seed=n>>>0},jobs,
  next(){let b=null;for(const j of jobs.values())if(!b||j.t<b.t||j.t===b.t&&j.id<b.id)b=j;return b},
  // runs the next thing due, then lets promises settle
  async pump(){const j=K.next();if(!j)return false;jobs.delete(j.id);now=Math.max(now,j.t);try{j.f(now)}catch(e){errors.push(String(e.stack||e))}for(let k=0;k<4;k++)await null;return true}};
 const add=(f,t)=>{const j={id:id++,f,t};jobs.set(j.id,j);return j.id};
 performance.now=()=>now;Object.defineProperty(Event.prototype,'timeStamp',{get(){return now},configurable:true});
 window.setTimeout=(f,ms=0,...a)=>add(()=>f(...a),now+Math.max(0,+ms||0));window.clearTimeout=n=>{jobs.delete(n)};window.requestAnimationFrame=f=>add(f,(Math.floor(now/F+1e-6)+1)*F);window.cancelAnimationFrame=n=>{jobs.delete(n)};
 Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 Element.prototype.animate=function(k,o){const a={playbackRate:1,cancel(){if(jobs.delete(a.n))a.oncancel?.()},finish(){if(jobs.delete(a.n))a.onfinish?.()}};a.n=add(()=>a.onfinish?.(),now+(o?.duration||0)+(o?.delay||0));return a};
 addEventListener('error',e=>errors.push(String(e.error?.stack||e.message)));addEventListener('unhandledrejection',e=>errors.push('promise: '+(e.reason?.stack||e.reason)));
 // painting is most of the time and none of the rules, so unless asked it goes nowhere
 if(!window.name.includes('paint')&&!location.hash.includes('paint')){const grad={addColorStop(){}},P=CanvasRenderingContext2D.prototype,get=HTMLCanvasElement.prototype.getContext;
  for(const k of Object.getOwnPropertyNames(P)){const d=Object.getOwnPropertyDescriptor(P,k);if(typeof d.value==='function'&&!/^(create|measure|get|is)/.test(k)&&k!=='constructor')P[k]=function(){}}HTMLCanvasElement.prototype.toDataURL=()=>'data:,'}
})();
