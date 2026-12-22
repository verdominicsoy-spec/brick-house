// Break It Down: colors, balls, perks (TENANT), bosses and shop goods. No drawing or state here.
const VERSION='2.5',NEWS='Wall shapes and twists'; // shown on the title screen. Raise the number and name the biggest change with every update
// the four bricks sit on the Penrose accent scale, softened: the same hues, dustier and closer in lightness
const COL=[{n:'Green',c:'#b0d4b1',ink:'#10200f'},{n:'Yellow',c:'#b5ab6e',ink:'#1c1703'},{n:'Orange',c:'#ba814f',ink:'#241203'},{n:'Red',c:'#b05a56',ink:'#fff'}];
// special bricks that turn up in the wall. q is how often, up is how much more often after picking it from a brick pack
const ENH={
 n:{n:'Mult brick',i:'zap',q:.035,up:.03,d:'+5 Mult when it breaks'},
 g:{n:'Gold brick',i:'coins',q:.035,up:.03,d:'Pays $1 when it breaks'},
 b:{n:'Bomb brick',i:'bomb',q:.05,up:.03,d:'Explodes when it breaks and hurts its neighbors'},
 m:{n:'Ball brick',i:'plus-circle',q:.022,up:.022,d:'Drops an extra ball into the shot when it breaks'},
 x:{n:'Star brick',i:'star',q:.01,up:.015,d:'×1.5 Mult when it breaks'}};
// balls you can own. d is damage per hit. ch is the chance of its power going off on each hit.
const BALL={
 plain:{n:'Plain ball',c:'#ffffff',d:1,i:'circle',t:'One damage a hit'},
 heavy:{n:'Heavy ball',c:'#8e8e96',d:3,i:'hammer',t:'Three damage a hit'},
 split:{n:'Split ball',c:'#b0d4b1',d:1,i:'copy-plus',t:'10% chance on a hit to split off another ball',ch:.1},
 bomb:{n:'Bomb ball',$:6,c:'#ba635e',d:1,i:'bomb',t:'6% chance on a hit to blow up everything near it',ch:.06},
 seek:{n:'Homing ball',c:'#c48a58',d:2,i:'target',t:'Two damage a hit. 20% chance on a hit to fly at the nearest brick',ch:.2},
 ghost:{n:'Ghost ball',$:7,c:'#dfe6df',d:1,i:'ghost',t:'Flies through the first 2 bricks it hits, hurting each one'},
 rubber:{n:'Bouncy ball',c:'#b7c28b',d:1,i:'repeat',t:'+1 damage every time it bounces off a wall, up to 6'},
 gold:{n:'Gold ball',c:'#bfaf71',d:1,i:'coins',t:'Pays $1 for the first brick it breaks each shot'},
 big:{n:'Giant ball',c:'#c9a78c',d:2,i:'circle',t:'Twice the size. Two damage to every brick it touches'},
 zap:{n:'Lightning ball',c:'#e4dba4',d:1,i:'zap',t:'12% chance on a hit to strike 3 bricks anywhere in the wall',ch:.12},
 paint:{n:'Paint ball',c:'#ece9e4',d:1,i:'bucket',t:'Paints every brick it hits the color of the first one'},
 grow:{n:'Growing ball',c:'#86b08c',d:1,i:'trending-up',t:'+1 damage for good after every 10 bricks it breaks'},
 back:{n:'Return ball',c:'#d9aaa2',d:1,i:'arrow-u-up-left',t:'Bounces back up the first time it falls'},
 glass:{n:'Glass ball',c:'#c4d6d4',d:5,i:'circle',t:'Five damage a hit, but it shatters after 8 hits'}};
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
 stakes:{n:'High stakes',i:'coins',r:1,$:6,d:'×2 Mult in rounds you raised, and in boss rounds',land:x=>x.high&&{x:2}},
 fifth:{n:'Every 6th brick',i:'pulse',r:2,$:8,d:'Every 6th brick in a shot gives ×1.5 Mult',brick:(c,x)=>x.n%6===0&&{x:1.5}},
 wide:{n:'Bigger balls',i:'expand',r:0,$:5,d:'Balls are 50% bigger. +6 Mult',land:()=>({m:6})},
 rent:{n:'Bonus pay',i:'coins',r:0,$:5,d:'Pays $4 after every round'},
 bank:{n:'Wall bounces',i:'path',r:0,$:5,d:'+1 Mult for every 3 wall bounces, up to +20',land:x=>x.walls>2&&{m:Math.min(20,Math.floor(x.walls/3))}},
 loft:{n:'Ceiling Points',i:'arrow-line-up',r:0,$:5,d:'Hits after touching the ceiling give +15 Points'},
 sky:{n:'Ceiling Mult',i:'sun',r:1,$:6,d:'+3 Mult every time a ball touches the ceiling, up to +45',land:x=>x.ceil&&{m:Math.min(45,3*x.ceil)}},
 rally:{n:'Hit counter',i:'gauge',r:1,$:6,d:'+1 Mult for every 5 hits in a shot',land:x=>x.hits>4&&{m:Math.floor(x.hits/5)}},
 rush:{n:'One less shot',i:'metronome',r:1,$:7,d:'×2 Mult, but you get one fewer shot',land:()=>({x:2})},
 tight:{n:'Hidden aim',i:'eye-off',r:1,$:7,d:'×2.5 Mult, but you lose the aim line',land:()=>({x:2.5})},
 twin:{n:'Extra balls',i:'copy',r:1,$:7,d:'Two extra plain balls join every shot'},
 net:{n:'Safety net',i:'arrow-u-up-left',r:1,$:6,d:'The first 3 balls to fall each shot bounce back up'},
 mag:{n:'Magnet',i:'planet',r:1,$:6,d:'Balls curve towards the nearest brick. +8 Mult',land:()=>({m:8})},
 drill:{n:'Drill',i:'arrow-fat-right',r:2,$:8,d:'Balls smash straight through any brick they break'},
 mitt:{n:'Extra damage',i:'cube',r:1,$:7,d:'Every ball does +1 damage'},
 last:{n:'Last shot',i:'hourglass',r:1,$:6,d:'×3 Mult on your last shot',land:x=>x.last&&{x:3}},
 open:{n:'First brick',i:'play',r:0,$:4,d:'The first brick of a shot gives +80 Points',brick:(c,x)=>x.n===1&&{p:80}},
 party:{n:'Perk bonus',i:'squares-four',r:0,$:4,d:'+2 Mult for each perk you have',land:x=>({m:2*x.nt})},
 wreck:{n:'Brick counter',i:'spiral',r:1,$:6,d:'Gains +1 Point for every 2 bricks you break',v0:0,st:t=>`Now +${Math.floor(t.v/2)} Points`,land:(x,t)=>t.v>1&&{p:Math.floor(t.v/2)}},
 save:{n:'Savings',i:'battery-full',r:0,$:5,d:'+2 Points for each $1 you hold',land:x=>x.money>0&&{p:2*x.money}},
 copy:{n:'Copy',i:'flip-horizontal',r:2,$:9,d:'Copies the scoring of the next perk'},
 cap:{n:'Explosions',i:'atom',r:1,$:6,d:'Every 6th brick your balls break explodes. Explosions don’t count',st:t=>`${6-(t.v||0)%6} to go`},
 echo:{n:'Triple score',i:'broadcast',r:1,$:6,d:'Every 5th brick in a shot scores three times'},
 ext:{n:'Growing Mult',i:'trending-up',r:2,$:8,d:'Gains ×0.25 Mult for every round you beat',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}},
 dice:{n:'Random Mult',i:'dice',r:0,$:4,d:'+1 to +12 Mult, different every shot',land:()=>({m:1+Math.floor(Math.random()*12)})},
 count:{n:'Ball bonus',i:'dots',r:0,$:4,d:'+1 Mult for each ball you own',land:x=>({m:x.balls})},
 tip:{n:'Lucky dollar',i:'tip',r:0,$:5,d:'8% chance to earn $1 when a brick breaks'},
 crit:{n:'Lucky hits',i:'crosshair',r:0,$:5,d:'15% chance for a hit to do triple damage'},
 cash:{n:'Money Mult',i:'wallet',r:1,$:6,d:'+1 Mult for every $4 you hold',land:x=>x.money>3&&{m:Math.floor(x.money/4)}},
 first:{n:'First shot',i:'flag',r:1,$:6,d:'×3 Mult on the first shot of a round',land:x=>x.first&&{x:3}},
 close:{n:'Close call',i:'warning',r:2,$:8,d:'×3 Mult when a brick is about to cross the line',land:x=>x.low&&{x:3}},
 melt:{n:'Melting Mult',i:'drop',r:1,$:7,d:'×3 Mult, but it loses ×0.25 after every round',v0:3,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}},
 lucky:{n:'Lucky wall',i:'clover',r:1,$:7,d:'Special bricks turn up twice as often'},
 blast:{n:'Bigger blasts',i:'fire',r:1,$:6,d:'Explosions reach further and do 2 more damage'},
 stall:{n:'Hold the wall',i:'anchor',r:1,$:6,d:'The wall doesn’t drop after a shot that breaks 8 or more bricks'},
 prize:{n:'Boss prize',i:'crown',r:1,$:7,d:'Every color goes up a level when you beat a boss'},
 again:{n:'Bonus shot',i:'again',r:1,$:7,d:'Break 15 bricks in one shot to get a shot back, once a round'},
 spread:{n:'Spreading color',i:'bucket',r:0,$:4,d:'A broken brick paints the bricks beside it its own color'},
 boost:{n:'Power boost',i:'rocket',r:2,$:8,d:'Ball powers go off twice as often'},
 spare:{n:'Second chance',i:'buoy',r:2,$:8,d:'Run out of shots past half the target and you still win. Works once'}};
// a perk in the shop is sometimes special: it costs $3 more and adds one of these to every shot
const PLUS={p:{e:{p:50},d:'+50 Points'},m:{e:{m:10},d:'+10 Mult'},x:{e:{x:1.3},d:'×1.3 Mult'}};
const BOSS={
 fog:{n:'Hidden bricks',d:'You can’t see a brick’s color or health'},
 dark:{n:'No aim line',d:'You can’t see where you’re aiming'},
 gale:{n:'Wind',d:'The wind keeps changing and bends your shots'},
 miser:{n:'Fewer shots',d:'One fewer shot'},
 iron:{n:'Tough bricks',d:'Bricks have 50% more health'},
 press:{n:'Fast wall',d:'The wall drops two rows a shot'},
 half:{n:'Fewer balls',d:'A third of your balls stay home'},
 low:{n:'Low wall',d:'The wall starts one row lower'},
 small:{n:'Small balls',d:'Your balls are half the size'},
 heal:{n:'Healing bricks',d:'Damaged bricks heal after every shot'},
 mute:{n:'Muted perk',d:'Your first perk does nothing'},
 dud:{n:'Dead color',d:''}};
// The shape a round's wall starts in. at(r,c,n) says whether there's a brick in row r of n, tint(r,c,n) can fix its color.
// k makes its bricks tougher, because a wall with a way round the back is worth far more. t raises the score to beat, for the same reason. keep means the rows that arrive later carry the pattern on.
const mid=c=>Math.abs(c-3.5);
const SHAPE={
 solid:{n:'Solid wall',keep:1,at:()=>true},
 checks:{n:'Checkers',k:1.25,keep:1,at:(r,c)=>(r+c)%2===0},
 pyramid:{n:'Pyramid',k:2.1,t:1.4,at:(r,c,n)=>mid(c)<=.5+(r+1)/n*3.2},
 funnel:{n:'Funnel',k:1.35,at:(r,c,n)=>mid(c)>r/n*2.8-.2},
 arch:{n:'Arch',k:1.35,at:(r,c)=>r<2||mid(c)>2},
 columns:{n:'Columns',k:1.8,t:1.2,keep:1,at:(r,c,n)=>r===n-1||c%3!==2},
 diamond:{n:'Diamond',k:1.45,at:(r,c,n)=>mid(c)/4.2+Math.abs(r-(n-1)/2)/(n/1.7)<=1},
 stripes:{n:'Stripes',k:0.85,keep:1,at:()=>true,tint:r=>((r%4)+4)%4},
 blocks:{n:'Color blocks',k:0.85,at:()=>true,tint:(r,c,n)=>(r<n/2?0:2)+(c<4?0:1)},
 zigzag:{n:'Zigzag',k:2.1,t:1.4,keep:1,at:(r,c,n)=>r===n-1||(c+Math.abs(((r%6)+6)%6-3))%4<2},
 rings:{n:'Rings',k:1.7,t:1.1,at:(r,c,n)=>Math.min(r,n-1-r,c,7-c)%2===0},
 pockets:{n:'Pockets',k:0.85,keep:1,at:(r,c)=>!(((r%3)+3)%3===1&&c%4>0&&c%4<3)},
 stairs:{n:'Stairs',k:2.1,t:1.4,at:(r,c,n)=>c<=(r+1)/n*7.2},
 canyon:{n:'Canyon',k:1.7,keep:1,at:(r,c,n)=>r===n-1||c<3||c>4}};
// What else a round can throw in. it is said as "Pyramid with ...", d explains it when the round starts
const TWIST={
 steel:{n:'Steel blocks',i:'cube',it:'steel blocks',d:'Steel can’t be broken. Bank shots off it'},
 bump:{n:'Bumpers',t:1.2,i:'record',it:'bumpers',d:'Every bounce off a bumper gives +15 Points'},
 port:{n:'Portals',t:1.4,i:'planet',it:'portals',d:'Balls go in one portal and come out the other'},
 drift:{n:'Sliding rows',i:'path',it:'sliding rows',d:'Every row slides one brick sideways after a shot'},
 shell:{n:'Shields',i:'shield',it:'shields',d:'The first hit on a shielded brick only breaks its shield'},
 gold:{n:'Gold rush',i:'coins',it:'extra gold',d:'Gold bricks turn up everywhere'},
 blast:{n:'Bomb bricks',i:'bomb',it:'extra bombs',d:'Bomb bricks turn up everywhere'}};
const PERK={
 hand:{n:'Extra shot',i:'plus',d:'+1 shot every round'},
 heart:{n:'Extra heart',i:'heart',d:'+1 heart, and heals you fully'},
 slot:{n:'Extra slot',i:'plus',d:'Hold one more perk'},
 eye:{n:'Longer aim',i:'eye',d:'The aim line reaches twice as far'},
 int:{n:'More interest',i:'trending-up',d:'Interest pays $1 for every $4 you hold, up to $10'},
 roll:{n:'Cheaper rerolls',i:'dices',d:'Rerolls cost $2 less'},
 disc:{n:'Discount',i:'tag',d:'Everything in the shop costs $1 less'},
 shelf:{n:'Bigger shop',i:'store',d:'The shop shows four things instead of three'},
 room:{n:'Higher wall',i:'up',d:'The wall starts one row higher'},
 rare:{n:'Better perks',i:'sparkle',d:'Uncommon and rare perks turn up twice as often'}};
const PACK={
 tenant:{n:'Perk pack',i:'gift',$:6,d:'Choose 1 of 2 perks'},
 plan:{n:'Color pack',i:'sliders',$:4,d:'Choose 1 of 2 color upgrades'},
 ball:{n:'Ball pack',i:'circles-three',$:5,d:'Choose 1 of 3 balls to add'},
 gym:{n:'Damage pack',i:'cube',$:4,d:'Choose one of your balls to do +2 damage for good'},
 rare:{n:'Rare pack',i:'sparkle',$:9,d:'Choose 1 of 2 perks, none of them common'},
 dup:{n:'Copy pack',i:'copy',$:6,d:'Choose one of your balls to copy'},
 mix:{n:'Brick pack',i:'wall',$:5,d:'Choose a special brick to see more often'}};
// Starting modes. f is the stage you must have beaten to unlock it.
const HOUSE={
 brick:{n:'Classic',i:'circle',f:0,d:'Four plain balls, five slots'},
 glass:{n:'Ghost start',i:'circle-half',f:1,d:'Start with an extra Ghost ball, but one fewer slot'},
 bank:{n:'Rich start',i:'coins',f:2,d:'Start with $20, but one fewer slot'},
 lodge:{n:'Perk start',i:'copy',f:3,d:'Start with two perks, but one fewer heart'},
 uno:{n:'One ball',i:'record',f:4,d:'Start with a single ball that does 5 damage, and one extra shot'},
 power:{n:'Bomb start',i:'bomb',f:5,d:'Start with two extra Bomb balls, but one fewer shot'},
 rand:{n:'Random start',i:'shuffle',f:6,d:'Start with three random balls and a random perk, but no money and one fewer slot'},
 tower:{n:'Hard',i:'arrow-line-up',f:8,d:'Six slots. Targets are 60% higher'}};
// Winning a mode opens its next level. Each level keeps the ones before it
const LEVEL=['The normal game','Every round has a twist, bosses too','Targets are 25% higher','Bosses have two rules, and round 1 pays nothing','One fewer heart'];
const BASE=[700,2300,7000,20000,54000,140000,360000,950000];
// Goals. t(s) says whether one is reached, from the save, the run and the shot or round that just ended.
const GOAL={
 boss:{n:'First boss',i:'diamond',d:'Beat a boss',t:s=>s.floor>0},
 half:{n:'Halfway there',i:'circle-half',d:'Beat stage 4',t:s=>s.floor>3},
 all:{n:'Broke it down',i:'trophy',d:'Beat all eight stages',t:s=>s.floor>7},
 hard:{n:'The hard way',i:'arrow-line-up',d:'Beat all eight stages in Hard',t:s=>s.won.includes('tower')},
 modes:{n:'All rounder',i:'shuffle',d:'Beat all eight stages in four different modes',t:s=>s.won.length>3},
 day:{n:'Daily habit',i:'calendar',d:'Beat stage 2 in a daily run',t:s=>s.run?.day&&s.run.floor>2},
 k10:{n:'Big shot',i:'chart-bar',d:'Score 10,000 in one shot',t:s=>s.volley>=1e4},
 k100:{n:'Bigger shot',i:'rocket',d:'Score 100,000 in one shot',t:s=>s.volley>=1e5},
 m1:{n:'Millionaire',i:'fire',d:'Score 1,000,000 in one shot',t:s=>s.volley>=1e6},
 n24:{n:'Demolition',i:'hammer',d:'Break 24 bricks in one shot',t:s=>s.n>23},
 clear:{n:'Clean slate',i:'sparkle',d:'Clear the whole wall',t:s=>s.clear},
 top:{n:'Top level',i:'chart-bar',d:'Beat level 5 in any mode',t:s=>Object.values(s.lvl||{}).some(v=>v>4)},
 raise:{n:'All in',i:'coins',d:'Beat 5 raised rounds in one run',t:s=>s.raises>4},
 port:{n:'Round trip',i:'planet',d:'Go through portals 6 times in one shot',t:s=>s.ports>5},
 bump:{n:'Pinball',i:'record',d:'Bounce off bumpers 15 times in one shot',t:s=>s.bumps>14},
 one:{n:'One and done',i:'flag',d:'Beat a round with your first shot',t:s=>s.win&&s.shot===1},
 last:{n:'Buzzer beater',i:'hourglass',d:'Beat a round with your last shot',t:s=>s.win&&s.hands===0&&!s.saved},
 edge:{n:'On the edge',i:'heart',d:'Beat a boss with one heart left',t:s=>s.win&&s.run.bi===2&&s.run.hp===1},
 rich:{n:'Loaded',i:'coins',d:'Hold $50',t:s=>s.run?.money>=50},
 balls:{n:'Full bag',i:'circles-three',d:'Own 16 balls',t:s=>s.run?.flock.length>15},
 lvl:{n:'Favorite color',i:'swatches',d:'Get one color to level 6',t:s=>s.run?.lv.some(v=>v>4)},
 rare:{n:'Good taste',i:'planet',d:'Hold three rare perks at once',t:s=>s.run?.ten.filter(j=>TENANT[j.id].r===2).length>2},
 perk25:{n:'Collector',i:'layers',d:'Find 25 different perks',t:s=>s.seen>24},
 perks:{n:'The whole set',i:'crown',d:'Find every perk',t:s=>s.seen>=Object.keys(TENANT).length}};
