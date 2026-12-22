// Break It Down: colors, balls, perks (TENANT), bosses and shop goods. No drawing or state here.
const VERSION='1.8',NEWS='Explosions perk toned down'; // shown on the title screen. Raise the number and name the biggest change with every update
// the four bricks sit on the Penrose accent scale, softened: the same hues, dustier and closer in lightness
const COL=[{n:'Green',c:'#b0d4b1',ink:'#10200f'},{n:'Yellow',c:'#b5ab6e',ink:'#1c1703'},{n:'Orange',c:'#ba814f',ink:'#241203'},{n:'Red',c:'#b05a56',ink:'#fff'}];
// special bricks that turn up in the wall
const ENH={
 n:{n:'Mult brick',i:'zap',d:'+5 Mult when it breaks'},
 g:{n:'Gold brick',i:'coins',d:'Pays $1 when it breaks'},
 b:{n:'Bomb brick',i:'bomb',d:'Explodes when it breaks and hurts its neighbours'}};
// balls you can own. d is damage per hit. ch is the chance of its power going off on each hit.
const BALL={
 plain:{n:'Plain ball',c:'#ffffff',d:1,i:'circle',t:'One damage a hit'},
 heavy:{n:'Heavy ball',c:'#8e8e96',d:3,i:'hammer',t:'Three damage a hit'},
 split:{n:'Split ball',c:'#b0d4b1',d:1,i:'copy-plus',t:'10% chance on a hit to split off another ball',ch:.1},
 bomb:{n:'Bomb ball',c:'#ba635e',d:1,i:'bomb',t:'8% chance on a hit to blow up everything near it',ch:.08},
 seek:{n:'Homing ball',c:'#c48a58',d:2,i:'target',t:'Two damage a hit. 20% chance on a hit to fly at the nearest brick',ch:.2},
 ghost:{n:'Ghost ball',c:'#dfe6df',d:1,i:'ghost',t:'Flies through the first 6 bricks it hits, hurting each one'},
 rubber:{n:'Bouncy ball',c:'#b7c28b',d:1,i:'repeat',t:'+1 damage every time it bounces off a wall, up to 6'},
 gold:{n:'Gold ball',c:'#bfaf71',d:1,i:'coins',t:'Pays $1 for the first brick it breaks each shot'}};
const isC=(c,s)=>c.s===s;
// brick(c,x) runs as each brick breaks, land(x,t) once the shot is over. Both return {p:points,m:mult,x:times}.
const TENANT={
 lodger:{n:'Extra Mult',i:'circle',r:0,$:3,d:'+4 Mult',land:()=>({m:4})},
 c0:{n:'Green bonus',i:'square',r:0,$:4,d:'Green bricks give +2 Mult',brick:c=>isC(c,0)&&{m:2}},
 c1:{n:'Yellow bonus',i:'triangle',r:0,$:4,d:'Yellow bricks give +2 Mult',brick:c=>isC(c,1)&&{m:2}},
 c2:{n:'Orange bonus',i:'hexagon',r:0,$:4,d:'Orange bricks give +2 Mult',brick:c=>isC(c,2)&&{m:2}},
 c3:{n:'Red bonus',i:'diamond',r:0,$:4,d:'Red bricks give +2 Mult',brick:c=>isC(c,3)&&{m:2}},
 match:{n:'Matching bricks',i:'link',r:0,$:5,d:'+3 Mult when a brick matches the one before it',brick:(c,x)=>x.match&&{m:3}},
 trip:{n:'Four of a kind',i:'circles-four',r:1,$:7,d:'×2 Mult if a shot breaks 4 bricks of one color',land:x=>Math.max(...x.cols)>3&&{x:2}},
 paint:{n:'Every color',i:'swatches',r:1,$:7,d:'×2 Mult if a shot breaks all four colors',land:x=>x.cols.every(Boolean)&&{x:2}},
 mono:{n:'One color',i:'circle-half',r:1,$:6,d:'×4 Mult if a shot breaks two or more bricks, all one color',land:x=>x.n>1&&x.cols.some(v=>v===x.n)&&{x:4}},
 solo:{n:'Small shot',i:'speaker-low',r:1,$:6,d:'×3 Mult if a shot breaks 3 bricks or fewer',land:x=>x.n<4&&{x:3}},
 mara:{n:'Big shot',i:'chart-bar',r:1,$:7,d:'×2.5 Mult if a shot breaks 12 or more bricks',land:x=>x.n>11&&{x:2.5}},
 fifth:{n:'Every 6th brick',i:'pulse',r:2,$:8,d:'Every 6th brick in a shot gives ×1.5 Mult',brick:(c,x)=>x.n%6===0&&{x:1.5}},
 wide:{n:'Bigger balls',i:'expand',r:0,$:5,d:'Balls are 50% bigger. +30 Points',land:()=>({p:30})},
 rent:{n:'Bonus pay',i:'coins',r:0,$:5,d:'Pays $4 after every round'},
 bank:{n:'Wall bounces',i:'path',r:0,$:5,d:'+1 Mult for every 3 wall bounces, up to +20',land:x=>x.walls>2&&{m:Math.min(20,Math.floor(x.walls/3))}},
 loft:{n:'Ceiling Points',i:'arrow-line-up',r:0,$:5,d:'Hits after touching the ceiling give +10 Points'},
 sky:{n:'Ceiling Mult',i:'sun',r:1,$:6,d:'+2 Mult every time a ball touches the ceiling, up to +30',land:x=>x.ceil&&{m:Math.min(30,2*x.ceil)}},
 rally:{n:'Hit counter',i:'gauge',r:1,$:6,d:'+1 Mult for every 5 hits in a shot',land:x=>x.hits>4&&{m:Math.floor(x.hits/5)}},
 rush:{n:'One less shot',i:'metronome',r:1,$:7,d:'×2 Mult, but you get one fewer shot',land:()=>({x:2})},
 tight:{n:'Hidden aim',i:'eye-off',r:1,$:7,d:'×2.5 Mult, but you lose the aim line',land:()=>({x:2.5})},
 twin:{n:'Extra balls',i:'copy',r:1,$:7,d:'Two extra plain balls join every shot'},
 net:{n:'Safety net',i:'arrow-u-up-left',r:1,$:6,d:'The first 3 balls to fall each shot bounce back up'},
 mag:{n:'Magnet',i:'planet',r:2,$:8,d:'Balls curve towards the nearest brick'},
 drill:{n:'Drill',i:'arrow-fat-right',r:2,$:8,d:'Balls smash straight through any brick they break'},
 mitt:{n:'Extra damage',i:'cube',r:1,$:7,d:'Every ball does +1 damage'},
 last:{n:'Last shot',i:'hourglass',r:1,$:6,d:'×3 Mult on your last shot',land:x=>x.last&&{x:3}},
 open:{n:'First brick',i:'play',r:0,$:4,d:'The first brick of a shot gives +60 Points',brick:(c,x)=>x.n===1&&{p:60}},
 party:{n:'Perk bonus',i:'squares-four',r:0,$:4,d:'+2 Mult for each perk you have',land:x=>({m:2*x.nt})},
 wreck:{n:'Brick counter',i:'spiral',r:1,$:6,d:'Gains +1 Point for every 2 bricks you break',v0:0,st:t=>`Now +${Math.floor(t.v/2)} Points`,land:(x,t)=>t.v>1&&{p:Math.floor(t.v/2)}},
 save:{n:'Savings',i:'battery-full',r:0,$:5,d:'+2 Points for each $1 you hold',land:x=>x.money>0&&{p:2*x.money}},
 copy:{n:'Copy',i:'flip-horizontal',r:2,$:9,d:'Copies the scoring of the next perk'},
 cap:{n:'Explosions',i:'atom',r:1,$:6,d:'Every 6th brick your balls break explodes. Explosions don’t count',st:t=>`${6-(t.v||0)%6} to go`},
 echo:{n:'Triple score',i:'broadcast',r:1,$:6,d:'Every 5th brick in a shot scores three times'},
 ext:{n:'Growing Mult',i:'trending-up',r:2,$:8,d:'Gains ×0.25 Mult for every round you beat',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}}};
const BOSS={
 fog:{n:'Hidden bricks',d:'You can’t see a brick’s color or health'},
 dark:{n:'No aim line',d:'You can’t see where you’re aiming'},
 gale:{n:'Wind',d:'The wind keeps changing and bends your shots'},
 miser:{n:'Fewer shots',d:'One fewer shot'},
 iron:{n:'Tough bricks',d:'Bricks have 50% more health'},
 press:{n:'Fast wall',d:'The wall drops two rows a shot'},
 half:{n:'Half your balls',d:'Only half your balls fire'},
 dud:{n:'Dead color',d:''}};
const PERK={
 hand:{n:'Extra shot',i:'plus',d:'+1 shot every round'},
 heart:{n:'Extra heart',i:'heart',d:'+1 heart, and heals you fully'},
 slot:{n:'Extra slot',i:'plus',d:'Hold one more perk'},
 eye:{n:'Longer aim',i:'eye',d:'The aim line reaches twice as far'},
 int:{n:'More interest',i:'trending-up',d:'Interest pays up to $10 instead of $5'},
 roll:{n:'Cheaper rerolls',i:'dices',d:'Rerolls cost $2 less'}};
const PACK={
 tenant:{n:'Perk pack',i:'gift',$:6,d:'Choose 1 of 2 perks'},
 plan:{n:'Color pack',i:'sliders',$:4,d:'Choose 1 of 2 color upgrades'},
 ball:{n:'Ball pack',i:'circles-three',$:5,d:'Choose 1 of 3 balls to add'},
 gym:{n:'Damage pack',i:'cube',$:4,d:'Choose one of your balls to do +2 damage for good'}};
// Starting modes. f is the stage you must have beaten to unlock it.
const HOUSE={
 brick:{n:'Classic',i:'circle',f:0,d:'Four plain balls, five slots'},
 glass:{n:'Ghost start',i:'circle-half',f:1,d:'Start with an extra Ghost ball, but one fewer slot'},
 bank:{n:'Rich start',i:'coins',f:2,d:'Start with $20, but one fewer slot'},
 lodge:{n:'Perk start',i:'copy',f:3,d:'Start with two perks, but one fewer heart'},
 power:{n:'Bomb start',i:'bomb',f:5,d:'Start with two extra Bomb balls, but one fewer shot'},
 tower:{n:'Hard',i:'arrow-line-up',f:8,d:'Seven slots. Targets are 60% higher'}};
const BASE=[700,2400,7600,23000,62000,160000,400000,1000000];
