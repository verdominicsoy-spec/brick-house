// Brick House: colours, balls, tenants, bosses and shop goods. No drawing or state here.
const COL=[{n:'Slate',c:'#8e8c99',ink:'#111014'},{n:'Cherry',c:'#c50320',ink:'#fff'},{n:'Amber',c:'#ff8806',ink:'#1b120b'},{n:'Teal',c:'#018b8b',ink:'#fff'}];
// special bricks that turn up in the wall
const ENH={
 n:{n:'Neon',i:'zap',d:'+5 Mult when it breaks'},
 g:{n:'Gold',i:'coins',d:'Pays $1 when it breaks'},
 b:{n:'Powder',i:'bomb',d:'Explodes when it breaks and hurts its neighbours'}};
// balls you can own. d is damage per hit. tap marks a power set off by tapping in flight.
const BALL={
 plain:{n:'Plain ball',c:'#ffffff',d:1,i:'circle',t:'One damage a hit'},
 heavy:{n:'Wrecking ball',c:'#8e8c99',d:3,i:'hammer',t:'Three damage a hit'},
 split:{n:'Splitter',c:'#18c3be',d:1,i:'copy-plus',t:'Tap to split it into three',tap:1},
 bomb:{n:'Bomb',c:'#f7610f',d:1,i:'bomb',t:'Tap to blow up everything near it',tap:1},
 seek:{n:'Seeker',c:'#05e5f5',d:2,i:'target',t:'Two damage a hit. Tap to fire it at the nearest brick',tap:1},
 ghost:{n:'Ghost',c:'#d1bea9',d:1,i:'ghost',t:'Flies through the first 6 bricks it hits, hurting each one'},
 rubber:{n:'Rubber ball',c:'#fbe737',d:1,i:'repeat',t:'+1 damage every time it bounces off a wall, up to 6'},
 gold:{n:'Golden ball',c:'#ff8806',d:1,i:'coins',t:'Pays $1 for the first brick it breaks each shot'}};
const isC=(c,s)=>c.s===s;
// brick(c,x) runs as each brick breaks, land(x,t) once the shot is over. Both return {p:points,m:mult,x:times}.
const TENANT={
 lodger:{n:'Lodger',i:'user',r:0,$:3,d:'+4 Mult',land:()=>({m:4})},
 c0:{n:'Roofer',i:'house',r:0,$:4,d:'Slate bricks give +2 Mult',brick:c=>isC(c,0)&&{m:2}},
 c1:{n:'Baker',i:'cherry',r:0,$:4,d:'Cherry bricks give +2 Mult',brick:c=>isC(c,1)&&{m:2}},
 c2:{n:'Beekeeper',i:'hexagon',r:0,$:4,d:'Amber bricks give +2 Mult',brick:c=>isC(c,2)&&{m:2}},
 c3:{n:'Diver',i:'waves',r:0,$:4,d:'Teal bricks give +2 Mult',brick:c=>isC(c,3)&&{m:2}},
 match:{n:'Cupid',i:'heart',r:0,$:5,d:'+3 Mult when a brick matches the one before it',brick:(c,x)=>x.match&&{m:3}},
 trip:{n:'Triplets',i:'users',r:1,$:7,d:'×2 Mult if a shot breaks 4 bricks of one colour',land:x=>Math.max(...x.cols)>3&&{x:2}},
 paint:{n:'Decorator',i:'paintbrush',r:1,$:7,d:'×2 Mult if a shot breaks all four colours',land:x=>x.cols.every(Boolean)&&{x:2}},
 mono:{n:'Purist',i:'droplets',r:1,$:6,d:'×4 Mult if a shot breaks two or more bricks, all one colour',land:x=>x.n>1&&x.cols.some(v=>v===x.n)&&{x:4}},
 solo:{n:'Hermit',i:'tent',r:1,$:6,d:'×3 Mult if a shot breaks 3 bricks or fewer',land:x=>x.n<4&&{x:3}},
 mara:{n:'Runner',i:'timer',r:1,$:7,d:'×2.5 Mult if a shot breaks 12 or more bricks',land:x=>x.n>11&&{x:2.5}},
 fifth:{n:'Drummer',i:'drum',r:2,$:8,d:'Every 6th brick in a shot gives ×1.5 Mult',brick:(c,x)=>x.n%6===0&&{x:1.5}},
 wide:{n:'Big fella',i:'expand',r:0,$:5,d:'Balls are 50% bigger. +30 Points',land:()=>({p:30})},
 rent:{n:'Landlady',i:'banknote',r:0,$:5,d:'Pays $4 after every round'},
 bank:{n:'Pool shark',i:'move-diagonal',r:0,$:5,d:'+1 Mult for every 3 wall bounces, up to +20',land:x=>x.walls>2&&{m:Math.min(20,Math.floor(x.walls/3))}},
 loft:{n:'Loft dweller',i:'warehouse',r:0,$:5,d:'Hits after touching the ceiling give +10 Points'},
 sky:{n:'Stargazer',i:'moon-star',r:1,$:6,d:'+2 Mult every time a ball touches the ceiling, up to +30',land:x=>x.ceil&&{m:Math.min(30,2*x.ceil)}},
 rally:{n:'Tennis coach',i:'repeat',r:1,$:6,d:'+1 Mult for every 5 hits in a shot',land:x=>x.hits>4&&{m:Math.floor(x.hits/5)}},
 rush:{n:'Courier',i:'gauge',r:1,$:7,d:'×2 Mult, but you get one fewer shot',land:()=>({x:2})},
 tight:{n:'Daredevil',i:'eye-off',r:1,$:7,d:'×2.5 Mult, but you lose the aim line',land:()=>({x:2.5})},
 twin:{n:'Twins',i:'copy-plus',r:1,$:7,d:'Two extra plain balls join every shot'},
 net:{n:'Goalie',i:'shield',r:1,$:6,d:'The first 3 balls to fall each shot bounce back up'},
 mag:{n:'Magnetist',i:'magnet',r:2,$:8,d:'Balls curve towards the nearest brick'},
 drill:{n:'Miner',i:'drill',r:2,$:8,d:'Balls smash straight through any brick they break'},
 mitt:{n:'Trainer',i:'dumbbell',r:1,$:7,d:'Every ball does +1 damage'},
 last:{n:'Night owl',i:'hourglass',r:1,$:6,d:'×3 Mult on your last shot',land:x=>x.last&&{x:3}},
 open:{n:'Doorman',i:'key-round',r:0,$:4,d:'The first brick of a shot gives +60 Points',brick:(c,x)=>x.n===1&&{p:60}},
 party:{n:'Party animal',i:'party-popper',r:0,$:4,d:'+2 Mult for each tenant you have',land:x=>({m:2*x.nt})},
 wreck:{n:'Wrecking crew',i:'hammer',r:1,$:6,d:'Gains +1 Point for every 2 bricks you break',v0:0,st:t=>`Now +${Math.floor(t.v/2)} Points`,land:(x,t)=>t.v>1&&{p:Math.floor(t.v/2)}},
 save:{n:'Hoarder',i:'piggy-bank',r:0,$:5,d:'+2 Points for each $1 you hold',land:x=>x.money>0&&{p:2*x.money}},
 copy:{n:'Mimic',i:'copy',r:2,$:9,d:'Copies the scoring of the next tenant'},
 cap:{n:'Pyro',i:'flame',r:1,$:6,d:'Every 6th brick explodes and takes its neighbours'},
 echo:{n:'Opera singer',i:'audio-lines',r:1,$:6,d:'Every 5th brick in a shot scores three times'},
 ext:{n:'Builder',i:'trending-up',r:2,$:8,d:'Gains ×0.25 Mult for every round you beat',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}}};
const BOSS={
 fog:{n:'The Fog',d:'You can’t see a brick’s colour or health'},
 dark:{n:'The Blackout',d:'No aim line'},
 gale:{n:'The Gale',d:'Wind bends every shot'},
 miser:{n:'The Miser',d:'One fewer shot'},
 iron:{n:'The Foundry',d:'Bricks have half as much health again'},
 press:{n:'The Press',d:'The wall drops two rows a shot'},
 half:{n:'The Lock-in',d:'Only half your balls turn up'},
 dud:{n:'The Boycott',d:''}};
const PERK={
 hand:{n:'Overtime',i:'plus',d:'+1 shot every round'},
 heart:{n:'First aid',i:'heart',d:'+1 heart, and heals you fully'},
 slot:{n:'Guest room',i:'house',d:'Room for one more tenant'},
 eye:{n:'Sharp eyes',i:'eye',d:'The aim line reaches twice as far'},
 int:{n:'Savings account',i:'piggy-bank',d:'Interest pays up to $10 instead of $5'},
 roll:{n:'Loyalty card',i:'wallet',d:'Rerolls cost $2 less'}};
const PACK={
 tenant:{n:'Open viewing',i:'door-open',$:6,d:'Choose 1 of 2 tenants'},
 plan:{n:'Blueprint roll',i:'scroll-text',$:4,d:'Choose 1 of 2 colour upgrades'},
 ball:{n:'Ball crate',i:'package',$:5,d:'Choose 1 of 3 balls to add'},
 gym:{n:'Gym session',i:'dumbbell',$:4,d:'Choose one of your balls to do +2 damage for good'}};
// Starting houses. f is the floor you must have beaten to unlock it.
const HOUSE={
 brick:{n:'Brick house',i:'house',f:0,d:'The classic. Four plain balls, five rooms'},
 glass:{n:'Haunted house',i:'ghost',f:1,d:'Start with an extra Ghost, but one fewer room'},
 bank:{n:'Counting house',i:'coins',f:2,d:'Start with $20, but one fewer room'},
 lodge:{n:'Boarding house',i:'users',f:3,d:'Start with two tenants, but one fewer heart'},
 power:{n:'Powder house',i:'bomb',f:5,d:'Start with two extra Bombs, but one fewer shot'},
 tower:{n:'Tower block',i:'building-2',f:8,d:'Seven rooms. Targets are 60% higher'}};
const BASE=[650,2200,6500,18000,45000,110000,260000,650000];
