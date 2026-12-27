// Break It Down: the paper. Eight places and nine boards cut from flat sheets, one behind another. No rules or state here.
// Every place is a sky, one round light low in the gap under the wall, and three sheets of land, all in one family of color,
// so the bricks are the only busy thing on the board
const PLACES=[
 {n:'Hills',page:'#1b1a33',sky:'#3b3863',sun:'#e59a6b',at:[.47,.665,.185],
  cut:[(p,w,h)=>swell(p,w,h,.70,.030,.9,.4),(p,w,h)=>swell(p,w,h,.775,.034,.7,2.6),(p,w,h)=>swell(p,w,h,.90,.022,.8,4.4)]},
 {n:'Canyon',page:'#2a1418',sky:'#63303a',sun:'#f0a05c',at:[.68,.63,.16],
  cut:[(p,w,h)=>mesa(p,w,h,[[0,.66],[.22,.66],[.25,.73],[.40,.73],[.42,.695],[.52,.695],[.545,.745],[1,.745]]),(p,w,h)=>mesa(p,w,h,[[0,.80],[.52,.80],[.56,.765],[.70,.765],[.725,.715],[.92,.715],[.95,.79],[1,.79]]),(p,w,h)=>swell(p,w,h,.91,.016,.6,1)]},
 {n:'Harbour',page:'#0f2630',sky:'#24505f',sun:'#ecd29a',at:[.34,.655,.15],
  cut:[(p,w,h)=>waves(p,w,h,.72,8,.010,0),(p,w,h)=>waves(p,w,h,.805,6,.014,.5),(p,w,h)=>waves(p,w,h,.905,5,.016,.2)]},
 {n:'Cave',page:'#1c1730',sky:'#3c3160',sun:'#a98bd8',at:[.56,.70,.15],
  cut:[(p,w,h)=>shards(p,w,h,.79,[[.06,.10,.70],[.20,.09,.755],[.78,.12,.68],[.93,.11,.735]]),(p,w,h)=>shards(p,w,h,.87,[[.12,.13,.77],[.34,.10,.825],[.66,.11,.81],[.87,.13,.765]]),(p,w,h)=>swell(p,w,h,.925,.012,.9,3)]},
 {n:'Peaks',page:'#172533',sky:'#3f5f7a',sun:'#e6e2cf',at:[.72,.62,.115],
  cut:[(p,w,h)=>peaks(p,w,h,[[0,.72],[.14,.665],[.27,.735],[.46,.625],[.66,.75],[.80,.69],[1,.755]]),(p,w,h)=>peaks(p,w,h,[[0,.76],[.20,.83],[.36,.775],[.56,.86],[.82,.735],[1,.80]]),(p,w,h)=>swell(p,w,h,.915,.018,.7,2)]},
 {n:'Forge',page:'#27120f',sky:'#5a2820',sun:'#f3823f',at:[.50,.655,.13],
  cut:[(p,w,h)=>peaks(p,w,h,[[0,.79],[.12,.78],[.385,.665],[.45,.68],[.54,.672],[.615,.665],[.88,.78],[1,.79]]),(p,w,h)=>swell(p,w,h,.83,.026,1,.2),(p,w,h)=>swell(p,w,h,.915,.016,.8,3.4)]},
 {n:'City',page:'#20152f',sky:'#46295c',sun:'#e8789a',at:[.50,.68,.20],
  cut:[(p,w,h)=>blocks(p,w,h,[.74,.70,.765,.72,.78,.735,.69,.755,.715]),(p,w,h)=>blocks(p,w,h,[.80,.84,.785,.83,.855,.81,.775]),(p,w,h)=>swell(p,w,h,.93,.006,.5,1)]},
 {n:'Castle',page:'#171a24',sky:'#343a4e',sun:'#ddd2ae',at:[.50,.625,.165],
  cut:[(p,w,h)=>keep1(p,w,h),(p,w,h)=>swell(p,w,h,.845,.028,.9,5),(p,w,h)=>swell(p,w,h,.925,.014,.8,2)]}];
// the boards you can earn: places of their own, worn in every stage. mark prints on the sky behind the land, over prints on top of the land,
// light draws its own kind of sun. k keeps round things round when the sky is stretched
const dot=(x,X,Y,r,k)=>{x.beginPath();x.ellipse(X,Y,r*k,r,0,0,7)};
const BOARDS={
 grid:{page:'#10233d',sky:'#2c5480',sun:'#d5e4ee',at:[.62,.66,.14],
  mark(x,w,h,k){x.strokeStyle='rgba(225,238,250,.1)';x.lineWidth=w*.003;const u=w/12;x.beginPath();for(let X=u;X<w-1;X+=u*k){x.moveTo(X,0);x.lineTo(X,h)}for(let Y=u;Y<h;Y+=u){x.moveTo(0,Y);x.lineTo(w,Y)}x.stroke()},
  light(x,X,Y,r,k,w){x.strokeStyle=x.fillStyle;x.lineWidth=w*.008;dot(x,X,Y,r,k);x.stroke();dot(x,X,Y,r*.62,k);x.stroke();x.beginPath();x.moveTo(X-r*1.25*k,Y);x.lineTo(X+r*1.25*k,Y);x.moveTo(X,Y-r*1.25);x.lineTo(X,Y+r*1.25);x.stroke()},
  cut:[(p,w,h)=>peaks(p,w,h,[[0,.78],[.08,.78],[.08,.73],[.21,.67],[.34,.73],[.34,.78],[.52,.78],[.52,.745],[.94,.745],[.94,.78],[1,.78]]),(p,w,h)=>peaks(p,w,h,[[0,.84],[.42,.84],[.42,.80],[.58,.80],[.58,.84],[.74,.84],[.86,.79],[.98,.84],[1,.84]]),(p,w,h)=>peaks(p,w,h,[[0,.92],[1,.92]])]},
 dusk:{page:'#2c1730',sky:'#7b4560',sun:'#f4ac6c',at:[.5,.70,.25],
  light(x,X,Y,r,k,w,h,o){dot(x,X,Y,r,k);x.fill();x.fillStyle=o.sky;for(const[y,a,q]of[[.605,-.02,.30],[.64,.12,.34],[.672,-.10,.26]]){x.beginPath();x.roundRect(X+(a-q/2)*w*k,y*h,q*w*k,.011*h,.0055*h);x.fill()}},
  cut:[(p,w,h)=>swell(p,w,h,.745,.010,.5,1.2),(p,w,h)=>swell(p,w,h,.82,.016,.6,3.6),(p,w,h)=>swell(p,w,h,.915,.012,.7,.4)]},
 ocean:{page:'#07202b',sky:'#1c566a',sun:'#8ed3cc',at:[.66,.645,.10],
  mark(x,w,h,k){x.fillStyle='rgba(200,240,240,.055)';for(const[a,b,q]of[[.10,-.04,.10],[.36,.26,.13],[.70,.66,.10]]){x.beginPath();x.moveTo(a*w,-9);x.lineTo((a+q)*w,-9);x.lineTo((b+q*1.7)*w,h);x.lineTo(b*w,h);x.fill()}},
  // a jellyfish for a light, and what it leaves behind
  light(x,X,Y,r,k,w){x.beginPath();x.moveTo(X-r*k,Y);x.bezierCurveTo(X-r*k,Y-r*1.35,X+r*k,Y-r*1.35,X+r*k,Y);for(let i=0;i<4;i++){const a=X+r*k*(1-i*.5);x.quadraticCurveTo(a-r*.25*k,Y+r*.24,a-r*.5*k,Y)}x.fill();x.strokeStyle=x.fillStyle;x.lineCap='round';x.lineWidth=w*.009;for(const i of[-.5,0,.5]){x.beginPath();x.moveTo(X+i*r*k,Y+r*.2);x.quadraticCurveTo(X+(i+.16)*r*k,Y+r*.55,X+i*r*k,Y+r*.85);x.stroke()}x.globalAlpha=.45;for(const[a,b,q]of[[.20,.64,.016],[.235,.605,.010],[.19,.585,.007]]){dot(x,a*w,b*w/.79,q*w,k);x.fill()}x.globalAlpha=1},
  cut:[(p,w,h)=>weed(p,w,h,.80,[[.07,.70],[.13,.655],[.19,.715],[.47,.735],[.53,.70],[.90,.70],[.96,.665]]),(p,w,h)=>weed(p,w,h,.865,[[.03,.79],[.28,.775],[.34,.735],[.40,.80],[.74,.79],[.80,.745],[.86,.80]]),(p,w,h)=>swell(p,w,h,.925,.014,.8,2.2)]},
 stars:{page:'#0f1230',sky:'#2a3160',sun:'#efe6c4',at:[.30,.645,.115],
  mark(x,w,h,k){x.fillStyle='#fff3e6';for(let i=0;i<46;i++){const a=(i*.61803+.07)%1,b=(i*.38197*1.7+.03)%1,q=i%9?i%3?.0032:.0048:.0125;x.globalAlpha=i%9?.5:.7;if(i%9)dot(x,a*w,b*h*.72,q*w,k);else{x.beginPath();for(let j=0;j<8;j++){const e=j*.7854,z=q*w*(j%2?.32:1);x.lineTo(a*w+Math.sin(e)*z*k,b*h*.72-Math.cos(e)*z)}}x.fill()}x.globalAlpha=1},
  light(x,X,Y,r,k){x.beginPath();x.ellipse(X,Y,r*k,r,0,-.95,2.52);x.ellipse(X-r*.36*k,Y-r*.26,r*.86*k,r*.86,0,2.18,-.61,true);x.fill()},
  cut:[(p,w,h)=>swell(p,w,h,.765,.030,.6,3.9),(p,w,h)=>pines(p,w,h,.835,13,.052,.2),(p,w,h)=>swell(p,w,h,.92,.014,.8,1)]},
 aurora:{page:'#0a1c26',sky:'#1b3f4c',sun:'#7fd3a8',at:[.5,.6,.1],
  mark(x,w,h){[['#7a63b8',.50,.055,.3],['#4f9ab0',.555,.05,1.5],['#74c9a0',.61,.045,2.6]].forEach(([c,y,q,o])=>{const f=u=>y+.030*Math.sin(u*5.2+o)+.014*Math.sin(u*11+o*2);x.fillStyle=blend(c,'#1b3f4c',.28);x.beginPath();for(let i=0;i<=40;i++)x.lineTo(i/40*w,f(i/40)*h);for(let i=40;i>=0;i--)x.lineTo(i/40*w,(f(i/40)+q*(.55+.45*Math.sin(i/40*7+o)))*h);x.fill()})},light(){},
  cut:[(p,w,h)=>peaks(p,w,h,[[0,.75],[.10,.715],[.24,.775],[.40,.70],[.53,.765],[.62,.735],[.80,.795],[.93,.72],[1,.75]]),(p,w,h)=>peaks(p,w,h,[[0,.83],[.18,.79],[.35,.845],[.60,.785],[.78,.85],[1,.80]]),(p,w,h)=>swell(p,w,h,.915,.012,.7,4)]},
 gold:{page:'#2a1c0c',sky:'#6e5326',sun:'#f3d488',at:[.5,.67,.17],
  mark(x,w,h){x.strokeStyle='rgba(255,226,150,.13)';x.lineWidth=w*.012;for(let i=0;i<7;i++){x.beginPath();x.moveTo((i+.5)/7*w,0);x.lineTo((i+.5)/7*w,h);x.stroke()}},
  cut:[(p,w,h)=>bars(p,w,h,.795,[[-.03,3],[.70,3]]),(p,w,h)=>bars(p,w,h,.87,[[.13,2],[.62,2],[.90,1]]),(p,w,h)=>swell(p,w,h,.925,.006,.6,1)]},
 forest:{page:'#13261f',sky:'#426b54',sun:'#ebdfa6',at:[.33,.63,.14],
  cut:[(p,w,h)=>pines(p,w,h,.77,11,.075,.0),(p,w,h)=>pines(p,w,h,.86,8,.095,.35),(p,w,h)=>swell(p,w,h,.925,.014,.8,2)]},
 hex:{page:'#2c1b0a',sky:'#77501f',sun:'#f2c65c',at:[.5,.66,.15],
  mark(x,w,h,k){x.strokeStyle='rgba(255,220,140,.12)';x.lineWidth=w*.007;const q=w*.075;for(let r=0;r*q*1.5<h;r++)for(let c=-1;c*q*1.732*k<w+q;c++){x.beginPath();hexa(x,(c+(r%2)/2)*q*1.732*k,r*q*1.5,q,k);x.stroke()}},
  light(x,X,Y,r,k){x.beginPath();hexa(x,X,Y,r,k);x.fill()},
  cut:[(p,w,h)=>comb(p,w,h,.75,7,[0,1,0,-1,-1,0,1]),(p,w,h)=>comb(p,w,h,.835,6,[1,0,-1,0,1,0]),(p,w,h)=>comb(p,w,h,.925,5,[0,0,0,0,0])]},
 synth:{page:'#1a0e33',sky:'#50266e',sun:'#f27ca4',at:[.5,.665,.21],
  light(x,X,Y,r,k,w,h,o){dot(x,X,Y,r,k);x.fill();x.fillStyle=o.sky;for(let i=0;i<5;i++)x.fillRect(X-r*k,Y-r*.18+i*r*.2,r*2*k,r*(.03+i*.018))},
  over(x,w,h,k){const y=.80*h;x.save();x.beginPath();x.rect(0,y,w,h);x.clip();x.strokeStyle='rgba(242,124,164,.22)';x.lineWidth=w*.004;x.beginPath();for(let i=-12;i<=12;i++){x.moveTo(w/2+i*w*.055,y);x.lineTo(w/2+i*w*.22,h)}for(let i=0;i<7;i++){const Y=y+(h-y)*(i/6)**1.7;x.moveTo(0,Y);x.lineTo(w,Y)}x.stroke();x.restore()},
  cut:[(p,w,h)=>peaks(p,w,h,[[0,.70],[.07,.735],[.15,.69],[.30,.775],[.36,.755],[.44,.795],[.58,.795],[.66,.75],[.73,.775],[.86,.685],[.94,.74],[1,.71]]),(p,w,h)=>peaks(p,w,h,[[0,.80],[1,.80]])]}};
// a stage's number gives its place. A board you're wearing is a place already
const placeOf=n=>n?.sky?n:PLACES[((n%8)+8)%8];
// the top edges. Each one starts at the left and is closed along the bottom
const swell=(p,w,h,y,a,f,o)=>{for(let k=0;k<=48;k++){const u=k/48;p.lineTo(u*w,(y-a*(Math.sin(u*6.28*f+o)*.72+Math.sin(u*6.28*f*2.1+o*1.7)*.28))*h)}};
const peaks=(p,w,h,l)=>l.forEach(([x,y])=>p.lineTo(x*w,y*h)),mesa=peaks;
const waves=(p,w,h,y,n,a,o)=>{const u=w/n;p.lineTo(-u,y*h);for(let k=-1;k<=n;k++){const x=(k+o)*u;p.quadraticCurveTo(x+u*.5,(y+a*2.2)*h,x+u,y*h)}};
const shards=(p,w,h,y,l)=>{p.lineTo(0,y*h);for(const[x,q,t]of l){p.lineTo((x-q/2)*w,y*h);p.lineTo((x-q*.34)*w,(t+.035)*h);p.lineTo((x+q*.04)*w,t*h);p.lineTo((x+q*.36)*w,(t+.05)*h);p.lineTo((x+q/2)*w,y*h)}p.lineTo(w,y*h)};
const blocks=(p,w,h,l)=>l.forEach((y,k)=>{p.lineTo(k/l.length*w,y*h);p.lineTo((k+1)/l.length*w,y*h)});
const keep1=(p,w,h)=>{const T=(x,q,y)=>{const n=3,u=q/(n*2-1);for(let k=0;k<n;k++){const a=x+k*2*u;p.lineTo(a*w,y*h);p.lineTo((a+u)*w,y*h);if(k<n-1){p.lineTo((a+u)*w,(y+.014)*h);p.lineTo((a+2*u)*w,(y+.014)*h)}}};p.lineTo(0,.81*h);p.lineTo(.17*w,.79*h);T(.17,.13,.70);p.lineTo(.30*w,.755*h);p.lineTo(.42*w,.755*h);T(.42,.16,.645);p.lineTo(.58*w,.755*h);p.lineTo(.70*w,.755*h);T(.70,.13,.70);p.lineTo(.83*w,.79*h);p.lineTo(w,.81*h)};
const hexa=(p,X,Y,r,k=1)=>{for(let i=0;i<6;i++)p[i?'lineTo':'moveTo'](X+r*k*Math.sin(i*1.0472),Y-r*Math.cos(i*1.0472));p.closePath()};
const comb=(p,w,h,y,n,l)=>{const u=w/n,q=u/1.732;p.lineTo(0,y*h);l.forEach((s,k)=>{const Y=y*h-s*q*.75;p.lineTo(k*u,Y);p.lineTo((k+.5)*u,Y-q*.5);p.lineTo((k+1)*u,Y)})};
const pines=(p,w,h,y,n,a,o)=>{const u=w/n;for(let k=-1;k<=n;k++){const x=(k+o+.5)*u,t=a*(.62+.38*((k*37+74)%5)/4),q=u*.5;p.lineTo(x-q,y*h);for(const[d,e]of[[.36,.34],[.68,.66]]){p.lineTo(x-q*(1-d),(y-t*d)*h);p.lineTo(x-q*(1-e+.22),(y-t*d)*h)}p.lineTo(x,(y-t)*h);for(const[d,e]of[[.68,.66],[.36,.34]]){p.lineTo(x+q*(1-e+.22),(y-t*d)*h);p.lineTo(x+q*(1-d),(y-t*d)*h)}p.lineTo(x+q,y*h)}};
const weed=(p,w,h,y,l)=>{p.lineTo(0,y*h);for(const[x,t]of l){const q=.021;p.lineTo((x-q)*w,y*h);p.bezierCurveTo((x-q*2.2)*w,(y+(t-y)*.4)*h,(x+q)*w,(y+(t-y)*.65)*h,x*w,t*h);p.bezierCurveTo((x+q*2.4)*w,(y+(t-y)*.65)*h,(x-q*.2)*w,(y+(t-y)*.35)*h,(x+q)*w,y*h)}p.lineTo(w,y*h)};
// stacks of gold bars, each its own piece of paper: where the stack starts and how many bars sit on the floor
const bars=(p,w,h,y,l)=>{const q=.115,t=.030;for(const[x,n]of l)for(let r=0;r<n;r++)for(let c=0;c<n-r;c++){const X=x+(c+r/2)*q,Y=y-r*t;p.moveTo((X+.002)*w,(Y+.004)*h);p.lineTo((X+.018)*w,(Y-t+.002)*h);p.lineTo((X+q-.018)*w,(Y-t+.002)*h);p.lineTo((X+q-.002)*w,(Y+.004)*h);p.closePath()}p.moveTo(-9,h+9);p.lineTo(-9,y*h);p.lineTo(w+9,y*h)};
// lays the sheets down. Each throws a soft shadow on the one behind
// wide is how far the whole thing is being stretched sideways: the light stays round, and moves clear of the buttons
function place(x,w,h,n,wide=1){const o=placeOf(n),land=[.4,.68,.94].map(t=>blend(o.sky,o.page,t));x.fillStyle=o.sky;x.fillRect(0,0,w,h);const[X,Y,R]=o.at,k=1/wide,cx=(wide>1.2?.77:X)*w;o.mark?.(x,w,h,k);x.fillStyle=blend(o.sun,o.sky,.12);if(o.light)o.light(x,cx,Y*h,R*w,k,w,h,o);else{dot(x,cx,Y*h,R*w,k);x.fill()}
 o.cut.forEach((f,i)=>{const p=new Path2D();p.moveTo(-9,h+9);f(p,w,h);p.lineTo(w+9,h+9);p.closePath();x.save();x.shadowColor='rgba(0,0,0,.2)';x.shadowBlur=w*.02;x.shadowOffsetY=-w*.004;x.fillStyle=land[i];x.fill(p);x.restore();x.strokeStyle='rgba(255,243,230,.075)';x.lineWidth=w*.004;x.lineJoin='round';x.stroke(p)});o.over?.(x,w,h,k)}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),blend=(a,b,t)=>{a=rgb(a);b=rgb(b);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
