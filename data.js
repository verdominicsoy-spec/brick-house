// Break It Down: colors, balls, perks (TENANT), bosses and shop goods. No drawing or state here.
const VERSION='3.3',NEWS='Safer saves and updates'; // shown on the title screen. Raise the number and name the biggest change with every update
// the four bricks sit on the Penrose accent scale, softened: the same hues, light and clean, with red left deep
const COL=[{n:'Green',c:'#8fc79a',ink:'#10200f'},{n:'Yellow',c:'#f0d27c',ink:'#1c1703'},{n:'Orange',c:'#ea9a5e',ink:'#241203'},{n:'Red',c:'#d6544f',ink:'#fff3e6'}];
// special bricks that turn up in the wall. q is how often, up is how much more often after picking it from a brick pack
const ENH={
 n:{n:'Mult brick',i:'br-n',q:.035,up:.03,d:'+5 Mult when it breaks'},
 g:{n:'Gold brick',i:'br-g',q:.035,up:.03,d:'Pays $1 when it breaks'},
 b:{n:'Bomb brick',i:'br-b',q:.05,up:.03,d:'Explodes when it breaks and hurts its neighbors'},
 m:{n:'Ball brick',i:'br-m',q:.022,up:.022,d:'Drops an extra ball into the shot when it breaks'},
 x:{n:'Star brick',i:'br-x',q:.01,up:.015,d:'×1.5 Mult when it breaks'}};
// balls you can own. d is damage per hit. ch is the chance of its power going off on each hit.
const BALL={
 plain:{n:'Plain ball',c:'#ffffff',d:1,t:'One damage a hit'},
 heavy:{n:'Heavy ball',c:'#8e8e96',d:3,i:'hammer',t:'Three damage a hit'},
 split:{n:'Split ball',c:'#b3d7b5',d:1,i:'ph-arrows-split',t:'10% chance on a hit to split off another ball',ch:.1},
 bomb:{n:'Bomb ball',$:6,c:'#ba635e',d:1,i:'bomb',t:'6% chance on a hit to blow up everything near it',ch:.06},
 seek:{n:'Homing ball',c:'#c48a58',d:2,i:'ph-crosshair-simple',t:'Two damage a hit. 20% chance on a hit to fly at the nearest brick',ch:.2},
 ghost:{n:'Ghost ball',$:7,c:'#dfe6df',d:1,i:'ghost',t:'Flies through the first 2 bricks it hits, hurting each one'},
 rubber:{n:'Bouncy ball',c:'#b7c28b',d:1,i:'ba-rubber',t:'+1 damage every time it bounces off a wall, up to 6'},
 gold:{n:'Gold ball',c:'#bfaf71',d:1,i:'ba-gold',t:'Pays $1 for the first brick it breaks each shot'},
 big:{n:'Giant ball',c:'#c9a78c',d:2,i:'ph-arrows-out',t:'Twice the size. Two damage to every brick it touches'},
 zap:{n:'Lightning ball',c:'#e4dba4',d:1,i:'zap',t:'12% chance on a hit to strike 3 bricks anywhere in the wall',ch:.12},
 paint:{n:'Paint ball',c:'#ece9e4',d:1,i:'ph-paint-brush-broad',t:'Paints every brick it hits the color of the first one'},
 grow:{n:'Growing ball',c:'#86b08c',d:1,i:'ph-plant',t:'+1 damage for good after every 10 bricks it breaks'},
 back:{n:'Return ball',c:'#d9aaa2',d:1,i:'arrow-u-up-left',t:'Bounces back up the first time it falls'},
 glass:{n:'Glass ball',c:'#c4d6d4',d:5,i:'ba-glass',t:'Five damage a hit, but it shatters after 8 hits'},
 lob:{n:'Lob ball',c:'#a9c4d6',d:1,i:'ba-lob',t:'Flies in an arc. Hits on the way down do 3 more damage'},
 coach:{n:'Coach ball',$:6,c:'#d8b98a',d:1,i:'ba-coach',t:'The next two balls fired do +3 damage'},
 mirror:{n:'Mirror ball',$:7,c:'#cfd3dc',d:1,i:'ba-mirror',t:'Becomes a copy of the ball fired before it'}};
const isC=(c,s)=>c.s===s;
// r is rarity (0 common, 1 uncommon, 2 rare) and the only thing that colors a perk's tile. Every icon belongs to one thing, never share them.
// brick(c,x) runs as each brick breaks, land(x,t) once the shot is over. Both return {p:points,m:mult,x:times}.
const TENANT={
 lodger:{n:'Extra Mult',i:'pk-lodger',r:0,$:3,d:'+4 Mult',land:()=>({m:4})},
 c0:{n:'Green bonus',i:'pk-c0',r:0,$:4,d:'Green bricks give +3 Mult',brick:c=>isC(c,0)&&{m:3}},
 c1:{n:'Yellow bonus',i:'pk-c1',r:0,$:4,d:'Yellow bricks give +3 Mult',brick:c=>isC(c,1)&&{m:3}},
 c2:{n:'Orange bonus',i:'pk-c2',r:0,$:4,d:'Orange bricks give +3 Mult',brick:c=>isC(c,2)&&{m:3}},
 c3:{n:'Red bonus',i:'pk-c3',r:0,$:4,d:'Red bricks give +3 Mult',brick:c=>isC(c,3)&&{m:3}},
 match:{n:'Matching bricks',i:'pk-match',r:0,$:5,d:'+3 Mult when a brick matches the one before it',brick:(c,x)=>x.match&&{m:3}},
 trip:{n:'Four of a kind',i:'pk-trip',r:1,$:7,d:'×2 Mult if a shot breaks 4 bricks of one color',land:x=>Math.max(...x.cols)>3&&{x:2}},
 paint:{n:'Every color',i:'pk-paint',r:1,$:7,d:'×2 Mult if a shot breaks all four colors',land:x=>x.cols.every(Boolean)&&{x:2}},
 mono:{n:'One color',i:'pk-mono',r:1,$:6,d:'×4 Mult if a shot breaks two or more bricks, all one color',land:x=>x.n>1&&x.cols.some(v=>v===x.n)&&{x:4}},
 solo:{n:'Small shot',i:'pk-solo',r:1,$:6,d:'×3 Mult if a shot breaks 3 bricks or fewer',land:x=>x.n<4&&{x:3}},
 mara:{n:'Big shot',i:'pk-mara',r:1,$:7,d:'×2.5 Mult if a shot breaks 10 or more bricks',land:x=>x.n>9&&{x:2.5}},
 stakes:{n:'High stakes',i:'pk-stakes',r:1,$:6,d:'×2.5 Mult in rounds you raised, and in boss rounds',land:x=>x.high&&{x:2.5}},
 fifth:{n:'Every 6th brick',i:'pk-fifth',r:2,$:8,d:'Every 6th brick in a shot gives ×1.5 Mult',brick:(c,x)=>x.n%6===0&&{x:1.5}},
 wide:{n:'Bigger balls',i:'pk-wide',r:0,$:5,d:'Balls are 50% bigger. +6 Mult',land:()=>({m:6})},
 rent:{n:'Bonus pay',i:'pk-rent',r:0,$:5,d:'Pays $4 after every round',l:['Pays $6 after every round','Pays $8 after every round']},
 bank:{n:'Wall bounces',i:'pk-bank',r:0,$:5,d:'+1 Mult for every 3 wall bounces, up to +20',land:x=>x.walls>2&&{m:Math.min(20,Math.floor(x.walls/3))}},
 loft:{n:'Ceiling Points',i:'pk-loft',r:0,$:5,d:'Hits after touching the ceiling give +30 Points'},
 sky:{n:'Ceiling Mult',i:'pk-sky',r:1,$:6,d:'+8 Mult every time a ball touches the ceiling, up to +80',land:x=>x.ceil&&{m:Math.min(80,8*x.ceil)}},
 rally:{n:'Hit counter',i:'pk-rally',r:1,$:6,d:'+1 Mult for every 5 hits in a shot',land:x=>x.hits>4&&{m:Math.floor(x.hits/5)}},
 rush:{n:'One less shot',i:'pk-rush',r:1,$:7,d:'×2 Mult, but you get one fewer shot',land:()=>({x:2})},
 tight:{n:'Hidden aim',i:'pk-tight',r:1,$:7,d:'×2 Mult, but you lose the aim line',land:()=>({x:2})},
 twin:{n:'Extra balls',i:'pk-twin',r:1,$:7,d:'Two extra plain balls join every shot',l:['Three extra plain balls join every shot','Four extra plain balls join every shot']},
 net:{n:'Safety net',i:'pk-net',r:1,$:6,d:'The first 3 balls to fall each shot bounce back up',l:['The first 5 balls to fall each shot bounce back up','The first 7 balls to fall each shot bounce back up']},
 mag:{n:'Magnet',i:'pk-mag',r:1,$:6,d:'Balls curve towards the nearest brick. +15 Mult',land:()=>({m:15})},
 drill:{n:'Drill',i:'pk-drill',r:2,$:8,d:'Balls smash straight through any brick they break',l:['Balls smash straight through any brick they break, and do +1 damage','Balls smash straight through any brick they break, and do +2 damage']},
 mitt:{n:'Extra damage',i:'pk-mitt',r:1,$:7,d:'Every ball does +1 damage',l:['Every ball does +2 damage','Every ball does +3 damage']},
 last:{n:'Last shot',i:'pk-last',r:1,$:6,d:'×3 Mult on your last shot',land:x=>x.last&&{x:3}},
 open:{n:'First brick',i:'pk-open',r:0,$:4,d:'The first brick of a shot gives +80 Points',brick:(c,x)=>x.n===1&&{p:80}},
 party:{n:'Perk bonus',i:'pk-party',r:0,$:4,d:'+2 Mult for each perk you have',land:x=>({m:2*x.nt})},
 wreck:{n:'Brick counter',i:'pk-wreck',r:1,$:6,d:'Gains +1 Point for every 2 bricks you break',v0:0,st:t=>`Now +${Math.floor(t.v/2)} Points`,land:(x,t)=>t.v>1&&{p:Math.floor(t.v/2)}},
 save:{n:'Savings',i:'pk-save',r:0,$:5,d:'+5 Points for each $1 you hold',land:x=>x.money>0&&{p:5*x.money}},
 copy:{n:'Copy',i:'pk-copy',r:2,$:9,d:'Copies the scoring of the next perk',l:['Copies the scoring of the next perk, half as strong again','Copies the scoring of the next perk, twice as strong']},
 cap:{n:'Explosions',i:'pk-cap',r:1,$:6,d:'Every 6th brick your balls break explodes. Explosions don’t count',l:['Every 5th brick your balls break explodes. Explosions don’t count','Every 4th brick your balls break explodes. Explosions don’t count'],st:t=>{const n=[6,5,4][(t.l||1)-1];return`${n-(t.v||0)%n} to go`}},
 echo:{n:'Triple score',i:'pk-echo',r:1,$:6,d:'Every 5th brick in a shot scores three times',l:['Every 5th brick in a shot scores four times','Every 5th brick in a shot scores five times']},
 ext:{n:'Growing Mult',i:'pk-ext',r:2,$:8,d:'Gains ×0.25 Mult for every round you beat',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}},
 dice:{n:'Random Mult',i:'pk-dice',r:0,$:4,d:'+1 to +12 Mult, different every shot',l:['+2 to +18 Mult, different every shot','+2 to +24 Mult, different every shot'],land:()=>({m:1+Math.floor(Math.random()*12)})},
 count:{n:'Ball bonus',i:'pk-count',r:0,$:4,d:'+1 Mult for each ball you own',land:x=>({m:x.balls})},
 tip:{n:'Lucky dollar',i:'pk-tip',r:0,$:5,d:'8% chance to earn $1 when a brick breaks',l:['12% chance to earn $1 when a brick breaks','16% chance to earn $1 when a brick breaks']},
 crit:{n:'Lucky hits',i:'pk-crit',r:0,$:5,d:'15% chance for a hit to do triple damage',l:['23% chance for a hit to do triple damage','30% chance for a hit to do triple damage']},
 cash:{n:'Money Mult',i:'pk-cash',r:1,$:6,d:'+1 Mult for every $4 you hold',land:x=>x.money>3&&{m:Math.floor(x.money/4)}},
 first:{n:'First shot',i:'pk-first',r:1,$:6,d:'×3 Mult on the first shot of a round',land:x=>x.first&&{x:3}},
 close:{n:'Close call',i:'pk-close',r:2,$:8,d:'×3 Mult when a brick is about to cross the line',land:x=>x.low&&{x:3}},
 melt:{n:'Melting Mult',i:'pk-melt',r:1,$:7,d:'×2.5 Mult, but it loses ×0.25 after every round',v0:2.5,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}},
 lucky:{n:'Lucky wall',i:'pk-lucky',r:1,$:7,d:'Special bricks turn up twice as often',l:['Special bricks turn up 2.5 times as often','Special bricks turn up three times as often']},
 blast:{n:'Bigger blasts',i:'pk-blast',r:1,$:6,d:'Explosions reach further and do 2 more damage',l:['Explosions reach much further and do 3 more damage','Explosions reach further still and do 4 more damage']},
 stall:{n:'Hold the wall',i:'pk-stall',r:1,$:6,d:'The wall doesn’t drop after a shot that breaks 8 or more bricks',l:['The wall doesn’t drop after a shot that breaks 6 or more bricks','The wall doesn’t drop after a shot that breaks 4 or more bricks']},
 prize:{n:'Boss prize',i:'pk-prize',r:1,$:7,d:'Every color goes up a level when you beat a boss',l:['Every color goes up two levels when you beat a boss','Every color goes up three levels when you beat a boss']},
 again:{n:'Bonus shot',i:'pk-again',r:1,$:7,d:'Break 15 bricks in one shot to get a shot back, once a round',l:['Break 12 bricks in one shot to get a shot back, once a round','Break 9 bricks in one shot to get a shot back, once a round']},
 spread:{n:'Spreading color',i:'pk-spread',r:0,$:4,d:'A broken brick paints the bricks beside it its own color',l:['A broken brick paints two bricks on each side its own color','A broken brick paints three bricks on each side its own color']},
 boost:{n:'Power boost',i:'pk-boost',r:2,$:8,d:'Ball powers go off twice as often',l:['Ball powers go off 2.5 times as often','Ball powers go off three times as often']},
 spare:{n:'Second chance',i:'pk-spare',r:2,$:8,d:'Run out of shots past half the target and you still win. Works once',l:['Run out of shots past a third of the target and you still win. Works once','Run out of shots past a fifth of the target and you still win. Works once']},
 lead:{n:'Leader',i:'pk-lead',r:0,$:4,d:'The first ball you fire does +3 damage',l:['The first ball you fire does +5 damage','The first ball you fire does +7 damage']},
 plain:{n:'Plain power',i:'pk-plain',r:0,$:5,d:'Plain balls do +1 damage',l:['Plain balls do +2 damage','Plain balls do +3 damage']},
 edge:{n:'Outside columns',i:'pk-edge',r:0,$:4,d:'Bricks in the two outside columns give +4 Mult',brick:(c,x)=>(x.col<1||x.col>6)&&{m:4}},
 top:{n:'Top shelf',i:'pk-top',r:0,$:5,d:'Bricks in the top three rows give +3 Mult',brick:(c,x)=>x.row<3&&{m:3}},
 wrist:{n:'Quick wrist',i:'pk-wrist',r:0,$:4,d:'Bricks you break after a flick give +6 Mult',brick:(c,x)=>x.flicked&&{m:6}},
 still:{n:'Steady hand',i:'pk-still',r:1,$:7,d:'×2 Mult while you still have a flick left',land:x=>x.flicks>0&&{x:2}},
 flair:{n:'Show-off',i:'pk-flair',r:1,$:7,d:'Tricks give ×2 Mult instead of ×1.5',l:['Tricks give ×2.5 Mult instead of ×1.5','Tricks give ×3 Mult instead of ×1.5']},
 mark:{n:'Bullseye',i:'pk-mark',r:1,$:6,d:'One brick is marked before every shot. Break it for ×2.5 Mult',brick:c=>c.z&&{x:2.5}},
 climb:{n:'Step up',i:'pk-climb',r:1,$:6,d:'×2 Mult if a shot breaks more bricks than the one before it',land:x=>!x.first&&x.n>x.lastN&&{x:2}},
 resale:{n:'Reseller',i:'pk-resale',r:1,$:6,d:'Gains ×0.25 Mult every time you sell another perk',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}},
 empty:{n:'Room to breathe',i:'pk-empty',r:2,$:8,d:'×0.5 more Mult for every empty perk slot',land:x=>x.free>0&&{x:1+.5*x.free}},
 order:{n:'In order',i:'pk-order',r:2,$:8,st:()=>'Other bricks in between are fine',d:'×2 Mult each time you break green, yellow, orange, red in order',brick:(c,x)=>x.set&&{x:2}},
 even:{n:'Even number',i:'pk-even',r:0,$:4,g:'runs10',d:'+10 Mult if a shot breaks an even number of bricks',land:x=>x.n>0&&x.n%2===0&&{m:10}},
 clock:{n:'Long flight',i:'pk-clock',r:0,$:5,g:'air10',d:'+2 Mult for every second a shot lasts, up to +24',land:x=>x.fly>=1&&{m:Math.min(24,2*Math.floor(x.fly))}},
 book:{n:'Trick book',i:'pk-book',r:1,$:6,g:'tr100',d:'+12 Mult for each different trick you’ve landed this round',land:x=>x.tricks>0&&{m:12*x.tricks}},
 ache:{n:'Heartbreaker',i:'pk-ache',r:1,$:6,g:'edge',d:'×0.75 more Mult for every heart you’re missing',land:x=>x.lost>0&&{x:1+.75*x.lost}},
 spend:{n:'Big spender',i:'pk-spend',r:1,$:6,g:'rich100',d:'Gains +1 Mult for every $2 you spend',v0:0,st:t=>`Now +${Math.floor(t.v/2)} Mult`,land:(x,t)=>t.v>1&&{m:Math.floor(t.v/2)}},
 hot:{n:'Hot streak',i:'pk-hot',r:2,$:8,g:'hot3',d:'Gains ×0.5 Mult every time you beat a round in one shot',v0:1,st:t=>`Now ×${t.v} Mult`,land:(x,t)=>t.v>1&&{x:t.v}}};
// Tricks. Anyone can do them, each one counts once a round, and each is worth ×1.5 Mult on the shot that lands it.
const TRICK={
 bank:{n:'Bank shot',i:'tr-bank',d:'Bounce your first ball off the side walls twice before it hits a brick'},
 back:{n:'Back door',i:'tr-back',d:'Get a ball to the ceiling before anything breaks'},
 run:{n:'Color run',i:'tr-run',d:'Break 4 bricks of one color in a row'},
 row:{n:'Clean sweep',i:'tr-row',d:'Break every brick left in a row of 5 or more'},
 air:{n:'Hang time',i:'tr-air',d:'Keep a ball in the air for 8 seconds'},
 flick:{n:'Redirect',i:'tr-flick',d:'Break 8 bricks after a flick'},
 mix:{n:'No repeats',i:'tr-mix',d:'Break 8 bricks without the same color twice in a row',k:8},
 rapid:{n:'Rapid fire',i:'tr-rapid',d:'Break 10 bricks within one second',k:10},
 solo:{n:'Solo act',i:'tr-solo',d:'Break 6 bricks with the same ball',k:6},
 col:{n:'Elevator',i:'tr-col',d:'Break every brick left in a column of 5 or more',k:5},
 last:{n:'Last one standing',i:'tr-last',d:'Break 3 bricks after every other ball has fallen',k:3},
 chain:{n:'Chain reaction',i:'tr-chain',d:'Break 4 bricks with one explosion',k:4}};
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
 dud:{n:'Dead color',d:''},
 tied:{n:'Tied hands',d:'Flicks and tricks don’t work'},
 shift:{n:'Changing colors',d:'Every brick changes color after a shot'},
 same:{n:'No repeats',d:'Aim close to your last shot and this one scores half'}};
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
 stairs:{n:'Stairs',k:1.8,t:1.4,at:(r,c,n)=>c<=(r+1)/n*7.2},
 canyon:{n:'Canyon',k:1.7,keep:1,at:(r,c,n)=>r===n-1||c<3||c>4},
 teeth:{n:'Teeth',k:1.35,at:(r,c,n)=>r<n/2||c%2===0},
 slant:{n:'Slant',k:1.5,keep:1,at:(r,c)=>(((c+r)%4)+4)%4!==0},
 glass:{n:'Hourglass',k:1.6,t:1.1,at:(r,c,n)=>mid(c)<=.6+Math.abs(r-(n-1)/2)/((n-1)/2)*3}};
// What else a round can throw in. it is said as "Pyramid with ...", d explains it when the round starts
const TWIST={
 steel:{n:'Steel blocks',i:'tw-steel',it:'steel blocks',d:'Steel can’t be broken. Bank shots off it'},
 bump:{n:'Bumpers',t:1.2,i:'tw-bump',it:'bumpers',d:'Every bounce off a bumper gives +15 Points'},
 port:{n:'Portals',t:1.4,i:'tw-port',it:'portals',d:'Balls go in one portal and come out the other'},
 gate:{n:'One-way gates',t:1.3,i:'tw-gate',it:'one-way gates',d:'Balls pass gates going up and bounce off them coming down'},
 power:{n:'Power switch',t:1.1,i:'tw-power',it:'a power switch',d:'Hit the switch and your balls do double damage for the rest of the shot'},
 drift:{n:'Sliding rows',i:'tw-drift',it:'sliding rows',d:'Every row slides one brick sideways after a shot'},
 shell:{n:'Shields',i:'tw-shell',it:'shields',d:'Shields block every hit from below. Get those bricks from the side or from behind'},
 gold:{n:'Gold rush',i:'tw-gold',it:'extra gold',d:'Gold bricks turn up everywhere'},
 blast:{n:'Bomb bricks',i:'tw-blast',it:'extra bombs',d:'Bomb bricks turn up everywhere'}};
const PERK={
 hand:{n:'Extra shot',i:'up-hand',d:'+1 shot every round'},
 flick:{n:'Extra flick',i:'up-flick',d:'+1 flick every round'},
 heart:{n:'Extra heart',i:'up-heart',d:'+1 heart, and heals you fully'},
 slot:{n:'Extra slot',i:'up-slot',d:'Hold one more perk'},
 eye:{n:'Longer aim',i:'up-eye',d:'The aim line reaches twice as far'},
 int:{n:'More interest',i:'up-int',d:'Interest pays $1 for every $4 you hold, up to $10'},
 roll:{n:'Cheaper rerolls',i:'up-roll',d:'Rerolls cost $2 less'},
 disc:{n:'Discount',i:'up-disc',d:'Everything in the shop costs $1 less'},
 shelf:{n:'Bigger shop',i:'up-shelf',d:'The shop shows four things instead of three'},
 room:{n:'Higher wall',i:'up-room',d:'The wall starts one row higher'},
 rare:{n:'Better perks',i:'up-rare',d:'Uncommon and rare perks turn up twice as often'}};
const PACK={
 tenant:{n:'Perk pack',i:'pa-tenant',$:6,d:'Choose 1 of 2 perks'},
 plan:{n:'Color pack',i:'pa-plan',$:4,d:'Choose 1 of 2 color upgrades'},
 ball:{n:'Ball pack',i:'pa-ball',$:5,d:'Choose 1 of 3 balls to add'},
 gym:{n:'Damage pack',i:'pa-gym',$:4,d:'Choose one of your balls to do +2 damage for good'},
 rare:{n:'Rare pack',i:'pa-rare',$:9,d:'Choose 1 of 2 perks, none of them common'},
 dup:{n:'Copy pack',i:'pa-dup',$:6,d:'Choose one of your balls to copy'},
 mix:{n:'Brick pack',i:'pa-mix',$:5,d:'Choose a special brick to see more often'}};
// Starting modes. f is the stage you must have beaten to unlock it.
const HOUSE={
 brick:{n:'Classic',i:'mo-brick',f:0,d:'Four plain balls, five slots'},
 glass:{n:'Ghost start',i:'mo-glass',f:1,d:'Start with an extra Ghost ball, but one fewer slot'},
 bank:{n:'Rich start',i:'mo-bank',f:2,d:'Start with $20, but one fewer slot'},
 lodge:{n:'Perk start',i:'mo-lodge',f:3,d:'Start with two perks, but one fewer heart'},
 uno:{n:'One ball',i:'mo-uno',f:4,d:'Start with a single ball that does 5 damage, and one extra shot'},
 power:{n:'Bomb start',i:'mo-power',f:5,d:'Start with two extra Bomb balls, but one fewer shot'},
 rand:{n:'Random start',i:'mo-rand',f:6,d:'Start with three random balls and a random perk, but no money and one fewer slot'},
 flick:{n:'Flick start',i:'mo-flick',f:7,d:'Start with three flicks a round instead of one, but one fewer shot'},
 tower:{n:'Hard',i:'mo-tower',f:8,d:'Six slots. Targets are 60% higher'}};
// Winning a mode opens its next level. Each level keeps the ones before it
const LEVEL=['The normal game','Every round has a twist, bosses too','Targets are 25% higher','Bosses have two rules, and round 1 pays nothing','One fewer heart','Bricks have 25% more health','Everything in the shop costs $1 more','Targets go up another 25%'];
const BASE=[700,2300,7000,20000,54000,140000,360000,950000];
// Goals. t(s) says whether one is reached, from the save, the run and the shot or round that just ended.
const GOAL={
 boss:{n:'First boss',i:'ph-skull',d:'Beat a boss',t:s=>s.floor>0},
 boss5:{n:'Boss hunter',i:'ph-sword',d:'Beat 5 bosses in all',p:s=>[s.bosses,5]},
 boss20:{n:'Boss breaker',i:'ph-axe',d:'Beat 20 bosses in all',p:s=>[s.bosses,20]},
 boss50:{n:'Judge and jury',i:'ph-gavel',d:'Beat 50 bosses in all',p:s=>[s.bosses,50]},
 boss100:{n:'Big boss',i:'ph-shield-star',d:'Beat 100 bosses in all',p:s=>[s.bosses,100]},
 ko:{n:'Knockout',i:'ph-boxing-glove',d:'Beat a boss with your first shot',t:s=>s.win&&s.run.bi===2&&s.shot===1},
 photo:{n:'Photo finish',i:'ph-camera',d:'Beat a boss with your last shot',t:s=>s.win&&s.run.bi===2&&s.hands===0&&!s.saved},
 overpay:{n:'Overpaid',i:'ph-piggy-bank',d:'Beat a boss with 10 times the score you needed',t:s=>s.win&&s.run.bi===2&&s.over>=10},
 smash:{n:'Through the wall',i:'ph-wall',d:'Beat a boss with a shot that breaks 20 bricks',t:s=>s.win&&s.run.bi===2&&s.fin>19},
 half:{n:'Halfway there',i:'ph-flag-pennant',d:'Beat stage 4',t:s=>s.floor>3},
 all:{n:'Broke it down',i:'ph-confetti',d:'Beat all eight stages',t:s=>s.floor>7},
 hard:{n:'The hard way',i:'ph-mountains',d:'Beat all eight stages in Hard',t:s=>s.won.includes('tower')},
 modes:{n:'All rounder',i:'ph-compass',d:'Beat all eight stages in four different modes',p:s=>[s.won.length,4]},
 day:{n:'Daily habit',i:'ph-calendar-check',d:'Beat stage 2 in a daily run',t:s=>s.run?.day&&s.run.floor>2},
 k10:{n:'Big shot',i:'go-k10',d:'Score 10,000 in one shot',t:s=>s.volley>=1e4},
 k100:{n:'Bigger shot',i:'go-k100',d:'Score 100,000 in one shot',t:s=>s.volley>=1e5},
 m1:{n:'Millionaire',i:'go-m1',d:'Score 1,000,000 in one shot',t:s=>s.volley>=1e6},
 n24:{n:'Demolition',i:'ph-bulldozer',d:'Break 24 bricks in one shot',t:s=>s.n>23},
 clear:{n:'Clean slate',i:'ph-broom',d:'Clear the whole wall',t:s=>s.clear},
 top:{n:'Top level',i:'ph-ranking',d:'Beat level 5 in any mode',t:s=>Object.values(s.lvl||{}).some(v=>v>4)},
 max:{n:'Nothing left to prove',i:'ph-star-four',d:'Beat level 8 in any mode',t:s=>Object.values(s.lvl||{}).some(v=>v>7)},
 show:{n:'Show time',i:'ph-medal',d:'Land 3 tricks in one shot',t:s=>s.got>2},
 every:{n:'Full routine',i:'ph-circles-four',d:'Land 7 different tricks in one round',t:s=>s.tricks>6},
 turn:{n:'Second wind',i:'ph-wind',d:'Break 15 bricks after one flick',t:s=>s.after>14},
 raise:{n:'All in',i:'ph-hand-coins',d:'Beat 5 raised rounds in one run',t:s=>s.raises>4},
 port:{n:'Round trip',i:'ph-arrows-clockwise',d:'Go through portals 6 times in one shot',t:s=>s.ports>5},
 bump:{n:'Pinball',i:'ph-joystick',d:'Bounce off bumpers 15 times in one shot',t:s=>s.bumps>14},
 one:{n:'One and done',i:'ph-flag-checkered',d:'Beat a round with your first shot',t:s=>s.win&&s.shot===1},
 last:{n:'Buzzer beater',i:'ph-timer',d:'Beat a round with your last shot',t:s=>s.win&&s.hands===0&&!s.saved},
 edge:{n:'On the edge',i:'ph-heart-half',d:'Beat a boss with one heart left',t:s=>s.win&&s.run.bi===2&&s.run.hp===1},
 rich:{n:'Loaded',i:'ph-money-wavy',d:'Hold $50',t:s=>s.run?.money>=50},
 balls:{n:'Full bag',i:'ph-backpack',d:'Own 16 balls',t:s=>s.run?.flock.length>15},
 lvl:{n:'Favorite color',i:'ph-palette',d:'Get one color to level 6',t:s=>s.run?.lv.some(v=>v>4)},
 rare:{n:'Good taste',i:'ph-sunglasses',d:'Hold three rare perks at once',t:s=>s.run?.ten.filter(j=>TENANT[j.id].r===2).length>2},
 perk25:{n:'Collector',i:'ph-books',d:'Find 40 different perks',p:s=>[s.seen,40]},
 perks:{n:'The whole set',i:'ph-crown',d:'Find every perk',p:s=>[s.seen,Object.keys(TENANT).length]},
 tut:{n:'Class dismissed',i:'ph-cap',d:'Finish the tutorial',t:s=>s.learned},
 streak3:{n:'Five in a row',i:'ph-fire',d:'Play the daily run 5 days in a row',p:s=>[s.streak,5]},
 streak7:{n:'Two weeks straight',i:'ph-calendar-star',d:'Play the daily run 14 days in a row',p:s=>[s.streak,14]},
 br1k:{n:'Rubble',i:'ph-shovel',d:'Break 5,000 bricks in all',p:s=>[s.bricks,5000]},
 br10k:{n:'Wrecking crew',i:'ph-crane',d:'Break 50,000 bricks in all',p:s=>[s.bricks,50000]},
 runs10:{n:'Regular',i:'ph-repeat',d:'Finish 25 runs',p:s=>[s.runs,25]},
 runs50:{n:'Can’t stop',i:'ph-infinity',d:'Finish 100 runs',p:s=>[s.runs,100]},
 tr100:{n:'Trickster',i:'ph-hands-clapping',d:'Land 300 tricks in all',p:s=>[s.trk,300]},
 n40:{n:'Avalanche',i:'ph-meteor',d:'Break 50 bricks in one shot',t:s=>s.n>49},
 mono10:{n:'Color blocked',i:'ph-drop-half',d:'Break 15 bricks of one color in one shot',t:s=>s.mono>14},
 air10:{n:'Frequent flyer',i:'ph-airplane-tilt',d:'Make a shot last 12 seconds',t:s=>s.air>=12},
 m100:{n:'Off the chart',i:'ph-chart-line-up',d:'Score a billion in one shot',t:s=>s.volley>=1e9},
 over10:{n:'Overkill',i:'ph-rocket-launch',d:'Finish a round with 25 times the score you needed',t:s=>s.win&&s.over>=25},
 hot3:{n:'Can’t miss',i:'ph-target',d:'Beat 5 rounds in a row with one shot each',t:s=>s.run?.ones>4},
 hands:{n:'Hands off',i:'ph-hand-fist',d:'Beat a boss without flicking',t:s=>s.win&&s.run.bi===2&&!s.fk&&s.canflick},
 bare:{n:'Minimalist',i:'ph-feather',d:'Beat the stage 2 boss with no perks',t:s=>s.win&&s.run.bi===2&&s.run.floor>1&&!s.run.ten.length},
 clean4:{n:'Untouched',i:'ph-shield-check',d:'Beat stage 4 without losing a heart',t:s=>s.win&&s.run.bi===2&&s.run.floor>3&&s.run.hurt===0},
 rich100:{n:'Money bags',i:'ph-vault',d:'Hold $150',t:s=>s.run?.money>=150},
 full:{n:'Full house',i:'ph-couch',d:'Fill five perk slots or more',t:s=>s.run?.ten.length>4},
 end10:{n:'Past the end',i:'ph-planet',d:'Reach stage 10',t:s=>s.run?.floor>9},
 nine:{n:'Seen it all',i:'ph-globe-hemisphere-west',d:'Beat all eight stages in every mode',p:s=>[s.won.length,Object.keys(HOUSE).length]},
 getter:{n:'Goal getter',i:'ph-list-checks',d:'Reach 45 goals',p:s=>[s.goals,45]}};
// Looks. They change nothing about how the game plays. g is the goal that unlocks one
const LOOK={
 ball:{n:'Balls',one:'ball',l:{
  smile:{n:'Smiley',g:'tut'},moon:{n:'Moon',g:'day'},tennis:{n:'Tennis',g:'streak3'},basket:{n:'Basketball',g:'bump'},eight:{n:'Eight ball',g:'n24'},
  melon:{n:'Watermelon',g:'mono10'},pearl:{n:'Pearl',g:'k100'},planet:{n:'Planet',g:'modes'},disco:{n:'Disco',g:'getter'},beach:{n:'Beach ball'},cookie:{n:'Cookie'},earth:{n:'Earth'},yin:{n:'Yin yang'},crystal:{n:'Crystal'}}},
 trail:{n:'Trails',one:'trail',l:{
  frost:{n:'Frost',g:'turn',c:['#5d86b8','#a9d3ee','#eef8ff']},ember:{n:'Ember',g:'one',c:['#7d2a1c','#d9693a','#ffd58a']},bubble:{n:'Bubblegum',g:'every',c:['#8f5fb0','#e48bb4','#ffd3e2']},
  comet:{n:'Comet',g:'n40',c:['#6a5a2c','#e2c46f','#fffbe8'],long:1},phantom:{n:'Phantom',g:'clean4',c:['#ffffff','#ffffff'],ring:1},dust:{n:'Stardust',g:'show',c:['#cfc6f0','#fff3c4','#ffffff'],dots:1},rainbow:{n:'Rainbow',g:'all',c:['#8d6bd1','#5b9be0','#6cc79a','#e6d06a','#e08a52','#d65c5c']},lime:{n:'Lime',c:['#3f6b2a','#9ed452','#f2ffd0']},sunset:{n:'Sunset',c:['#5b3a8c','#d95f7c','#ffc46b']},violet:{n:'Violet',c:['#38307a','#8b7be8','#e6dcff']},bit:{n:'8-bit',c:['#5b9be0','#6cc79a','#e6d06a','#e08a52'],sq:1}}},
 launch:{n:'Launchers',one:'launcher',l:{
  wood:{n:'Wood',g:'full'},donut:{n:'Donut',g:'balls'},vinyl:{n:'Vinyl',g:'runs50'},marble:{n:'Marble',g:'hands'},lava:{n:'Lava',g:'m100'},nebula:{n:'Nebula',g:'end10'},opal:{n:'Opal',g:'perks'},royal:{n:'Royal',g:'nine'},cog:{n:'Cog'},flower:{n:'Flower'},hole:{n:'Black hole'}}},
 brick:{n:'Bricks',one:'bricks',l:{
  stitch:{n:'Stitched',g:'clear'},candy:{n:'Candy',g:'k10'},blocks:{n:'Blocks',g:'perk25'},pixel:{n:'Pixel',g:'br1k'},gem:{n:'Cut gem',g:'m1'},neon:{n:'Neon',g:'max'},polka:{n:'Polka dot'},check:{n:'Checkered'},wave:{n:'Wavy'}}},
 burst:{n:'Break effects',one:'break effect',l:{
  bubbles:{n:'Bubbles',g:'last'},petals:{n:'Petals',g:'lvl'},coins:{n:'Coins',g:'rich'},hearts:{n:'Hearts',g:'raise'},stars:{n:'Stars',g:'rare'},snow:{n:'Snow',g:'bare'},confetti:{n:'Confetti',g:'over10'},sparks:{n:'Fireworks',g:'br10k'},leaves:{n:'Leaves'},notes:{n:'Notes'}}},
 party:{n:'Boss confetti',one:'boss confetti',l:{
  petals:{n:'Petals',g:'boss5'},stream:{n:'Streamers',g:'boss20'},stars:{n:'Stars',g:'photo'},cash:{n:'Cash',g:'overpay'},hearts:{n:'Hearts',g:'ko'},ducks:{n:'Ducks',g:'smash'},balloon:{n:'Balloons',g:'boss50'},works:{n:'Fireworks',g:'boss100'}}},
 board:{n:'Boards',one:'board',l:{
  grid:{n:'Blueprint',g:'boss'},dusk:{n:'Dusk',g:'half'},ocean:{n:'Deep sea',g:'port'},stars:{n:'Night sky',g:'streak7'},aurora:{n:'Aurora',g:'top'},gold:{n:'Gold room',g:'hard'},forest:{n:'Forest'},hex:{n:'Honeycomb'},synth:{n:'Synthwave'}}}};
// one reward for every rank from 2 to 50: a perk on its own, or a look as slot:key
const RANKS='spread ball:beach twin dice trail:lime again edge brick:polka blast lead launch:cog echo loft burst:leaves flair wrist ball:cookie still stall trail:sunset mono drill board:forest party resale brick:check cash ball:earth top climb trail:violet prize board:hex spare mark launch:flower rush ball:yin stakes burst:notes copy brick:wave tight trail:bit empty board:synth ball:crystal order launch:hole'.split(' ');
RANKS.forEach((v,i)=>{const[w,k]=v.split(':');(k?LOOK[w].l[k]:TENANT[w]).rk=i+2});
// what each rank takes in all. A rank early on is a round or two, the last ones take several runs each
const needs=r=>60*(r-1)+35*(r-1)**2, rankAt=x=>{let r=1;while(x>=needs(r+1))r++;return r};
// what reaching a goal unlocks: a perk, or a look as [kind, key]
const GIVES={},giveLook=(w,k)=>({look:[w,k],n:LOOK[w].l[k].n,s:w==='brick'?LOOK[w].l[k].n+' bricks':'the '+LOOK[w].l[k].n+(LOOK[w].l[k].n.endsWith(LOOK[w].one)?'':' '+LOOK[w].one)}),givePerk=k=>({perk:k,n:TENANT[k].n,s:`the ${TENANT[k].n} perk`});for(const k in TENANT)if(TENANT[k].g)GIVES[TENANT[k].g]=givePerk(k);
for(const w in LOOK)for(const k in LOOK[w].l){if(LOOK[w].l[k].g)GIVES[LOOK[w].l[k].g]=giveLook(w,k)}
const rankGive=r=>{const v=RANKS[r-2];if(!v)return null;const[w,k]=v.split(':');return k?giveLook(w,k):givePerk(w)};
// What changed, newest first, shown under What's new. Add an entry at the top with every update
const LOG=[
 [VERSION,NEWS,['Updates arrive whole, so a dropped signal can’t leave the game half updated','With a very weak signal the game opens after three seconds instead of hanging','A lost run stays lost if you close the game while the wall falls','Copy works next to Show-off','Slant and Stairs walls need a little less score','In the Fewer balls round, the rack dims the balls that stay home','Upgrades show again when you tap a perk with the phone sideways','Less drawing between rounds, to save battery']],
 ['3.2','Boards cut from paper',['All nine boards are paper scenes now, with a moon, a jellyfish and stacks of gold among them','The page and the title screen take the color of the board you’re wearing','Numbers are easier to read on red bricks with a pattern']],
 ['3.1','Cut from paper',['A new look, cut from flat paper. The pixels and the brick wallpaper are gone','Each of the eight stages has its own color and its own horizon','Damage shows as the brick fading from the right','Points and Mult appear when a shot starts scoring, and tricks you haven’t landed are dots','Trick names no longer land on top of each other','The wooden sounds are back']],
 ['3.0','Gone 16-bit',['The whole game is drawn again in 16-bit pixel art: bricks, balls, icons, menus and lettering','Every stage has its own place behind the wall, from the Brickfields to the Last castle','Bricks crack as they take damage','Chip sounds with an old console echo','Every cosmetic is a pixel version of itself']],
 ['2.25','Six new tricks',['Six more tricks to land: No repeats, Rapid fire, Solo act, Elevator, Last one standing and Chain reaction','The trick icons by the launcher are in two rows now','The Full routine goal asks for 7 different tricks in one round']],
 ['2.24','Room for a video',['With a video docked at the top of an upright iPhone Duo, the board sits beside the score and is much bigger','Sheets use the full width there']],
 ['2.23','Cleaner ball rack',['Upgraded balls wear a ring in the rack instead of a number. Tap the rack to see the damage']],
 ['2.22','Boss confetti',['Eight kinds of confetti for beating a boss, under Cosmetics','Eight new boss goals to unlock them','Copying your save or your stats says so again']],
 ['2.21','Less to read',['Shorter wording on every screen','How interest and extra score pay is now in How to play']],
 ['2.20','Much easier on your battery',['The game does nothing at all while you think, read a menu or put it down','Shots take far less power, and look and play the same','Sound switches itself off between shots','Pulses and demonstrations settle after a few seconds']],
 ['2.19.2','Skip button fix',['You can skip the tutorial on iPhone','The trick icons next to the launcher open their list on iPhone']],
 ['2.19.1','Title screen fix',['The buttons on the title screen work on iPhone again']],
 ['2.19','A new title screen',['Your rank, the daily run, your collection and cosmetics are all on the title screen','The game no longer plays itself behind the title','Lists that scroll now show it, with an arrow, a fade and a bar']],
 ['2.18','Balls roll home',['Balls that fall roll back into the rack, one at a time']],
 ['2.17','Polish',['New walls crash in from the top, and bosses land harder','Losing a run brings the whole wall down','Beating a boss gets a proper celebration','Bigger text between rounds on iPad','Watch your rank fill up with what the run earned','The trophy shows how close your next rank is','Upgrading a perk looks and sounds like an upgrade','Sheets resize smoothly instead of leaving and coming back','The title screen says where your run is waiting']],
 ['2.16','Perk levels, ranks and cosmetics',['Upgrade any perk to level 2 and 3. Tap it to see what it would do','50 ranks to climb, with perks and looks to unlock on the way','Cosmetics has its own button, a live preview and 20 more looks, including launchers and break effects','Goals take longer to reach. Everything you already unlocked is still yours','The round beaten screen comes crashing down behind the bricks','The target reached circle grows out of the brick that got you there','A list of what changed in every version']],
 ['2.15','50 goals',['22 new goals, and most of them unlock something','Looks for balls, trails, bricks and boards','6 new perks to unlock']],
 ['2.14','Tutorial button',['Replay the tutorial any time from the title screen']],
 ['2.13','A practice round',['Learn the basics in three shots','A new target reached animation','Big scores stay on their cards','Uses less battery when nothing is moving']],
 ['2.12','Tappable tricks',['Tap the trick icons by the launcher to see what they are']],
 ['2.11','What a perk is worth',['Every perk shows how much of your score it earned']],
 ['2.10','Records and streaks',['A gentler start for new players','Records, daily streaks and sharing','Color shapes, for telling bricks apart without color','Weak perks raised and the strongest ones lowered']],
 ['2.9','Flicks and tricks',['Flick the balls to a new course in mid air, once a round','Six tricks to land','Ball order matters','12 perks, 3 balls and 3 bosses']],
 ['2.8','A shop with no scrolling',['The whole shop fits on one screen','Tap a card to read all of it']],
 ['2.7','An icon for everything',['Every perk, ball, brick and upgrade has its own icon','A perk’s color is always its rarity','Shields block hits from below']],
 ['2.6','Room for music',['Buttons move out of the way when music is playing']],
 ['2.5','Wall shapes and twists',['Every round has its own wall shape','Most rounds have a twist','Raise the stakes for more money']]];
