// Break It Down: the paper. Eight places cut from flat sheets, one behind another. No rules or state here.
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
const placeOf=n=>PLACES[((n%8)+8)%8];
// the top edges. Each one starts at the left and is closed along the bottom
const swell=(p,w,h,y,a,f,o)=>{for(let k=0;k<=48;k++){const u=k/48;p.lineTo(u*w,(y-a*(Math.sin(u*6.28*f+o)*.72+Math.sin(u*6.28*f*2.1+o*1.7)*.28))*h)}};
const peaks=(p,w,h,l)=>l.forEach(([x,y])=>p.lineTo(x*w,y*h)),mesa=peaks;
const waves=(p,w,h,y,n,a,o)=>{const u=w/n;p.lineTo(-u,y*h);for(let k=-1;k<=n;k++){const x=(k+o)*u;p.quadraticCurveTo(x+u*.5,(y+a*2.2)*h,x+u,y*h)}};
const shards=(p,w,h,y,l)=>{p.lineTo(0,y*h);for(const[x,q,t]of l){p.lineTo((x-q/2)*w,y*h);p.lineTo((x-q*.34)*w,(t+.035)*h);p.lineTo((x+q*.04)*w,t*h);p.lineTo((x+q*.36)*w,(t+.05)*h);p.lineTo((x+q/2)*w,y*h)}p.lineTo(w,y*h)};
const blocks=(p,w,h,l)=>l.forEach((y,k)=>{p.lineTo(k/l.length*w,y*h);p.lineTo((k+1)/l.length*w,y*h)});
const keep1=(p,w,h)=>{const T=(x,q,y)=>{const n=3,u=q/(n*2-1);for(let k=0;k<n;k++){const a=x+k*2*u;p.lineTo(a*w,y*h);p.lineTo((a+u)*w,y*h);if(k<n-1){p.lineTo((a+u)*w,(y+.014)*h);p.lineTo((a+2*u)*w,(y+.014)*h)}}};p.lineTo(0,.81*h);p.lineTo(.17*w,.79*h);T(.17,.13,.70);p.lineTo(.30*w,.755*h);p.lineTo(.42*w,.755*h);T(.42,.16,.645);p.lineTo(.58*w,.755*h);p.lineTo(.70*w,.755*h);T(.70,.13,.70);p.lineTo(.83*w,.79*h);p.lineTo(w,.81*h)};
// lays the sheets down. Each throws a soft shadow on the one behind
// wide is how far the whole thing is being stretched sideways: the light stays round, and moves clear of the buttons
function place(x,w,h,n,wide=1){const o=placeOf(n),land=[.4,.68,.94].map(t=>blend(o.sky,o.page,t));x.fillStyle=o.sky;x.fillRect(0,0,w,h);const[X,Y,R]=o.at;x.fillStyle=blend(o.sun,o.sky,.12);x.beginPath();x.ellipse((wide>1.2?.77:X)*w,Y*h,R*w/wide,R*w,0,0,7);x.fill();
 o.cut.forEach((f,i)=>{const p=new Path2D();p.moveTo(-9,h+9);f(p,w,h);p.lineTo(w+9,h+9);p.closePath();x.save();x.shadowColor='rgba(0,0,0,.2)';x.shadowBlur=w*.02;x.shadowOffsetY=-w*.004;x.fillStyle=land[i];x.fill(p);x.restore();x.strokeStyle='rgba(255,243,230,.075)';x.lineWidth=w*.004;x.lineJoin='round';x.stroke(p)})}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),blend=(a,b,t)=>{a=rgb(a);b=rgb(b);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
