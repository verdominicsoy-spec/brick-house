// Starts a private headless Chrome and a private local server. Nothing leaves this machine and nothing here is loaded by the game.
import http from 'node:http';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import{spawn}from'node:child_process';
const APP=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPE={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'};
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// edit(name, text) may change a file on its way out, which is how the bot gets inside the game without the game knowing about it
export async function serve(root,{edit,seen}={}){const s=http.createServer((q,r)=>{let f=decodeURIComponent(new URL(q.url,'http://x').pathname).slice(1)||'index.html';const p=path.join(root,f);seen?.(q.url);
  if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}
  let d=fs.readFileSync(p);if(edit)d=edit(f,d)??d;r.writeHead(200,{'content-type':TYPE[f.split('.').pop()]||'text/plain','cache-control':'no-cache'});r.end(d)});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));return{url:`http://127.0.0.1:${s.address().port}/`,close(){s.closeAllConnections();return new Promise(r=>s.close(r))},server:s}}
export async function chrome(args=[]){const dir=fs.mkdtempSync(path.join(process.env.BOT_TMP||os.tmpdir(),'brick-chrome-'));
 const p=spawn(APP,['--headless=new','--mute-audio','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--remote-debugging-port=0','--user-data-dir='+dir,...args,'about:blank'],{stdio:'ignore'});
 let port;for(let i=0;i<100&&!port;i++){await sleep(100);try{port=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')}catch{}}
 if(!port)throw Error('Chrome did not start');
 const ws=new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=1;const wait=new Map,subs=new Set;
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const w=wait.get(m.id);wait.delete(m.id);m.error?w?.[1](Error(m.error.message)):w?.[0](m.result)}else for(const f of subs)f(m)};
 const send=(method,params={},sessionId)=>new Promise((r,j)=>{const n=id++;wait.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params,sessionId}))});
 // each page has its own storage and its own process
 async function page({w=393,h=852,dpr=3,mobile=true,touch=true,init,ua}={}){const{browserContextId}=await send('Target.createBrowserContext'),{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId,width:w,height:h}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const c=(m,q)=>send(m,q,sessionId),errors=[],logs=[];subs.add(m=>{if(m.sessionId!==sessionId)return;if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.args.map(a=>a.value).join(' '))});
  await c('Page.enable');await c('Runtime.enable');const size=(w,h,d=dpr)=>c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile});await size(w,h);if(touch)await c('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});if(ua)await c('Emulation.setUserAgentOverride',{userAgent:ua});if(init)await c('Page.addScriptToEvaluateOnNewDocument',{source:init});
  const ev=async(expression)=>{const r=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  const loaded=()=>new Promise(r=>{const f=m=>{if(m.sessionId===sessionId&&m.method==='Page.loadEventFired'){subs.delete(f);r()}};subs.add(f)});
  return{c,ev,errors,logs,size,on:f=>subs.add(m=>m.sessionId===sessionId&&f(m)),async go(url){const l=loaded();await c('Page.navigate',{url});await l},async reload(){const l=loaded();await c('Page.reload');await l},
   async shot(file){const{data}=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync(file,Buffer.from(data,'base64'))},close:()=>send('Target.disposeBrowserContext',{browserContextId})}}
 return{page,send,on:f=>subs.add(f),async close(){try{await Promise.race([send('Browser.close'),sleep(2000)])}catch{}p.kill();await sleep(300);fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}}}
