// Carom: colours, balls, forces (TENANT), bosses and shop goods. No drawing or state here.
const VERSION='1.1'; // shown on the title screen. Raise it with every update
const COL=[{n:'Slate',c:'#97979d',ink:'#17171a'},{n:'Cherry',c:'#b25260',ink:'#fff'},{n:'Amber',c:'#d6a25c',ink:'#2a1700'},{n:'Teal',c:'#77a9af',ink:'#00262c'}];
// special bricks that turn up in the wall
const ENH={
 n:{n:'Charged',i:'zap',d:'+5 Mult when it breaks'},
 g:{n:'Gold',i:'coins',d:'Pays $1 when it breaks'},
 b:{n:'Volatile',i:'bomb',d:'Explodes when it breaks and hurts its neighbours'}};
// balls you can own. d is damage per hit. ch is the chance of its power going off on each hit.
const BALL={
 plain:{n:'Plain ball',c:'#ffffff',d:1,i:'circle',t:'One damage a hit'},
 heavy:{n:'Heavy ball',c:'#8e8e96',d:3,i:'hammer',t:'Three damage a hit'},
 split:{n:'Splitter',c:'#86b894',d:1,i:'copy-plus',t:'10% chance on a hit to split off another ball',ch:.1},
 bomb:{n:'Burst',c:'#cf6f62',d:1,i:'bomb',t:'8% chance on a hit to blow up everything near it',ch:.08},
 seek:{n:'Seeker',c:'#8db9d6',d:2,i:'target',t:'Two damage a hit. 20% chance on a hit to fly at the nearest brick',ch:.2},
 ghost:{n:'Phase',c:'#b3a6cf',d:1,i:'ghost',t:'Flies through the first 6 bricks it hits, hurting each one'},
 rubber:{n:'Elastic ball',c:'#dcc578',d:1,i:'repeat',t:'+1 damage every time it bounces off a wall, up to 6'},
 gold:{n:'Gold ball',c:'#d29a55',d:1,i:'coins',t:'Pays $1 for the first brick it breaks each shot'}};
const isC=(c,s)=>c.s===s;
// brick(c,x) runs as each brick breaks, land(x,t) once the shot is over. Both return {p:points,m:mult,x:times}.
const TENANT={
 lodger:{n:'Constant',i:'circle',r:0,$:3,d:'+4 Mult',land:()=>({m:4})},
 c0:{n:'Slate tone',i:'square',r:0,$:4,d:'Slate bricks give +2 Mult',brick:c=>isC(c,0)&&{m:2}},
 c1:{n:'Cherry tone',i:'triangle',r:0,$:4,d:'Cherry bricks give +2 Mult',brick:c=>isC(c,1)&&{m:2}},
 c2:{n:'Amber tone',i:'hexagon',r:0,$:4,d:'Amber bricks give +2 Mult',brick:c=>isC(c,2)&&{m:2}},
 c3:{n:'Teal tone',i:'diamond',r:0,$:4,d:'Teal bricks give +2 Mult',brick:c=>isC(c,3)&&{m:2}},
 match:{n:'Rhyme',i:'link',r:0,$:5,d:'+3 Mult when a brick matches the one before it',brick:(c,x)=>x.match&&{m:3}},
 trip:{n:'Chord',i:'circles-four',r:1,$:7,d:'×2 Mult if a shot breaks 4 bricks of one colour',land:x=>Math.max(...x.cols)>3&&{x:2}},
 paint:{n:'Spectrum',i:'swatches',r:1,$:7,d:'×2 Mult if a shot breaks all four colours',land:x=>x.cols.every(Boolean)&&{x:2}},
 mono:{n:'Monochrome',i:'circle-half',r:1,$:6,d:'×4 Mult if a shot breaks two or more bricks, all one colour',land:x=>x.n>1&&x.cols.some(v=>v===x.n)&&{x:4}},
 solo:{n:'Whisper',i:'speaker-low',r:1,$:6,d:'×3 Mult if a shot breaks 3 bricks or fewer',land:x=>x.n<4&&{x:3}},
 mara:{n:'Crescendo',i:'chart-bar',r:1,$:7,d:'×2.5 Mult if a shot breaks 12 or more bricks',land:x=>x.n>11&&{x:2.5}},
 fifth:{n:'Rhythm',i:'pulse',r:2,$:8,d:'Every 6th brick in a shot gives ×1.5 Mult',brick:(c,x)=>x.n%6===0&&{x:1.5}},
 wide:{n:'Magnitude',i:'expand',r:0,$:5,d:'Balls are 50% bigger. +30 Points',land:()=>({p:30})},
 rent:{n:'Dividend',i:'coins',r:0,$:5,d:'Pays $4 after every round'},
 bank:{n:'Ricochet',i:'path',r:0,$:5,d:'+1 Mult for every 3 wall bounces, up to +20',land:x=>x.walls>2&&{m:Math.min(20,Math.floor(x.walls/3))}},
 loft:{n:'Altitude',i:'arrow-line-up',r:0,$:5,d:'Hits after touching the ceiling give +10 Points'},
 sky:{n:'Zenith',i:'sun',r:1,$:6,d:'+2 Mult every time a ball touches the ceiling, up to +30',land:x=>x.ceil&&{m:Math.min(30,2*x.ceil)}},
 rally:{n:'Momentum',i:'gauge',r:1,$:6,d:'+1 Mult for every 5 hits in a shot',land:x=>x.hits>4&&{m:Math.floor(x.hits/5)}},
 rush:{n:'Tempo',i:'metronome',r:1,$:7,d:'×2 Mult, but you get one fewer shot',land:()=>({x:2})},
 tight:{n:'Blind spot',i:'eye-off',r:1,$:7,d:'×2.5 Mult, but you lose the aim line',land:()=>({x:2.5})},
 twin:{n:'Parallel',i:'copy',r:1,$:7,d:'Two extra plain balls join every shot'},
 net:{n:'Encore',i:'arrow-u-up-left',r:1,$:6,d:'The first 3 balls to fall each shot bounce back up'},
 mag:{n:'Gravity',i:'planet',r:2,$:8,d:'Balls curve towards the nearest brick'},
 drill:{n:'Inertia',i:'arrow-fat-right',r:2,$:8,d:'Balls smash straight through any brick they break'},
 mitt:{n:'Mass',i:'cube',r:1,$:7,d:'Every ball does +1 damage'},
 last:{n:'Finale',i:'hourglass',r:1,$:6,d:'×3 Mult on your last shot',land:x=>x.last&&{x:3}},
 open:{n:'Prelude',i:'play',r:0,$:4,d:'The first brick of a shot gives +60 Points',brick:(c,x)=>x.n===1&&{p:60}},
 party:{n:'Harmony',i:'circles-three',r:0,$:4,d:'+2 Mult for each force you have',land:x=>({m:2*x.nt})},
 wreck:{n:'Entropy',i:'spiral',r:1,$:6,d:'Gains +1 Point for every 2 bricks you break',v0:0,st:t=>`Now +${Math.floor(t.v/2)} Points`,land:(x,t)=>t.v>1&&{p:Math.floor(t.v/2)}},
 save:{n:'Potential',i:'battery-full',r:0,$:5,d:'+2 Points for each $1 you hold',land:x=>x.money>0&&{p:2*x.money}},
 copy:{n:'Mirror',i:'flip-horizontal',r:2,$:9,d:'Copies the scoring of the next force'},
 cap:{n:'Fission',i:'atom',r:1,$:6,d:'Every 6th brick explodes and takes its neighbours'},
 echo:{n:'Echo',i:'broadcast',r:1,$:6,d:'Every 5th brick in a shot scores three times'},
 ext:{n:'Exponent',i:'trending-up',r:2,$:8,d:'Gains ×0.25 Mult for every round you beat',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}}};
const BOSS={
 fog:{n:'Haze',d:'You can’t see a brick’s colour or health'},
 dark:{n:'Eclipse',d:'No aim line'},
 gale:{n:'Drift',d:'Every shot bends to one side'},
 miser:{n:'Midnight',d:'One fewer shot'},
 iron:{n:'Weight',d:'Bricks have half as much health again'},
 press:{n:'Pressure',d:'The wall drops two rows a shot'},
 half:{n:'Half-life',d:'Only half your balls fire'},
 dud:{n:'Silence',d:''}};
const PERK={
 hand:{n:'Extra shot',i:'plus',d:'+1 shot every round'},
 heart:{n:'Extra heart',i:'heart',d:'+1 heart, and heals you fully'},
 slot:{n:'Extra slot',i:'plus',d:'Hold one more force'},
 eye:{n:'Foresight',i:'eye',d:'The aim line reaches twice as far'},
 int:{n:'Compound',i:'trending-up',d:'Interest pays up to $10 instead of $5'},
 roll:{n:'Discount',i:'dices',d:'Rerolls cost $2 less'}};
const PACK={
 tenant:{n:'Force pack',i:'planet',$:6,d:'Choose 1 of 2 forces'},
 plan:{n:'Tuning pack',i:'sliders',$:4,d:'Choose 1 of 2 colour upgrades'},
 ball:{n:'Ball pack',i:'circles-three',$:5,d:'Choose 1 of 3 balls to add'},
 gym:{n:'Strength pack',i:'cube',$:4,d:'Choose one of your balls to do +2 damage for good'}};
// Starting modes. f is the stage you must have beaten to unlock it.
const HOUSE={
 brick:{n:'Origin',i:'circle',f:0,d:'The classic. Four plain balls, five slots'},
 glass:{n:'Phase',i:'circle-half',f:1,d:'Start with an extra Phase ball, but one fewer slot'},
 bank:{n:'Head start',i:'coins',f:2,d:'Start with $20, but one fewer slot'},
 lodge:{n:'Duet',i:'copy',f:3,d:'Start with two forces, but one fewer heart'},
 power:{n:'Flashpoint',i:'bomb',f:5,d:'Start with two extra Bursts, but one fewer shot'},
 tower:{n:'Ascent',i:'arrow-line-up',f:8,d:'Seven slots. Targets are 60% higher'}};
const BASE=[650,2200,6500,18000,45000,110000,260000,650000];
