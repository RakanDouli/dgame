// Heel fight: throw things at each other over a pile of shoe boxes.
{
// Tuning: change these to change how the game feels
const HP=10,WIN=3,SPEED=340,GRAV=1100,VMIN=360,VMAX=1000,ANG=.84;
const FLOOR=480,HAND=112,LIM=[[50,425],[575,950]],PILE={l:462,r:538,t:FLOOR-96};
let shoes=[],gifts=[],giftT=7,ready=0,endT=0,plan={t:0,go:0};
function round(msg){
  ps=[230,770].map((x,i)=>player(i,{x,hp:HP}));
  shoes=[];gifts=[];giftT=7;ready=1.1;endT=0;plan={t:.6,go:0};say(msg||'Ready');hud();
}
function swap(p){if(!p.hp)return;p.w=(p.w+1)%WEAP.length;p.ch=-1;p.load=Math.max(p.load,.25);p.tag=1.3;snd(700,900,.06,'triangle',.08)}
const speed=c=>VMIN+(VMAX-VMIN)*c;
const fly=p=>{const w=p.boot?{}:WEAP[p.w];return{k:w.sp||1,a:w.ang||ANG,g:GRAV*(w.grav||1)}};
function toss(p){
  const f=fly(p),v=speed(p.ch)*f.k;
  shoes.push({x:p.x+p.dir*20,y:FLOOR-HAND,vx:p.dir*v*Math.cos(f.a),vy:-v*Math.sin(f.a),g:f.g,a:0,s:p.dir*(9+v/120),o:p.i,w:p.w,boot:p.boot,rest:0});
  p.ch=-1;p.load=WEAP[p.w].reload;p.arm=.25;p.boot=false;snd(320,780,.14,'triangle');
}
function hit(p,s,d=s.boot?4:WEAP[s.w].dmg){
  p.hp=Math.max(0,p.hp-d);p.inv=.25+.15*Math.min(d,3);p.ch=-1;p.vx+=Math.sign(s.vx)*(180+110*d)*(!s.boot&&WEAP[s.w].push||1);if(!s.boot&&WEAP[s.w].slow)p.slow=WEAP[s.w].slow;
  burst(s.x,s.y,s.boot?26:14,COL[p.i]);snd(220,70,.18,'square',.13);if(!calm)shake=s.boot?14:8;hud();
  if(!p.hp){snd(700,90,.7,'sawtooth',.09);if(!endT){endT=1.6;$('msg').textContent='Knocked out!'}}
}
function mist(s){burst(s.x,s.y-10,30,s.w===6?'#fff3e0':COL[s.o])}
function think(p,o,dt){ // computer player
  const k=keys[1];k.u=false;plan.t-=dt;let go=0;
  for(const s of shoes)if(s.o===0&&!s.rest){const h=FLOOR-60-s.y,t=(-s.vy+Math.sqrt(Math.max(0,s.vy*s.vy+2*s.g*h)))/s.g,x=s.x+s.vx*t;if(t<.55&&Math.abs(x-p.x)<62)go=x>p.x&&p.x>640||p.x>890?-1:1}
  if(!go){const f=gifts.find(q=>q.side===1);if(f)go=Math.abs(f.x-p.x)>10?Math.sign(f.x-p.x):0;else{if(plan.t<-.1){plan.t=.7+Math.random()*.8;plan.go=640+Math.random()*260}go=Math.abs((plan.go||770)-p.x)>14?Math.sign((plan.go||770)-p.x):0}}
  k.l=go<0;k.r=go>0;
  if(p.ch<0){if(p.load<=0&&Math.random()<dt*2.2){p.err=(Math.random()-.5)*170;k.x=true}}
  else{ // let go once the throw would reach, give or take an error
    const f=fly(p),v=speed(p.ch)*f.k,vy=v*Math.sin(f.a),t=(vy+Math.sqrt(vy*vy+2*f.g*45))/f.g;
    if(p.ch>=1||v*Math.cos(f.a)*t+20>=p.x-o.x-o.vx*.3+p.err)k.x=false}
}
function step(dt){
  if(ready>0){ready-=dt;if(ready<=0){$('msg').textContent='Fight!';snd(500,900,.18,'square',.06);setTimeout(()=>{if($('msg').textContent==='Fight!')$('msg').textContent=''},700)}return}
  if(bot&&ps[1].hp&&!endT)think(ps[1],ps[0],dt);
  for(const p of ps){
    const k=keys[p.i];p.load-=dt;p.arm-=dt;p.inv-=dt;p.slow-=dt;p.tag-=dt;
    if(!p.hp){p.fall=Math.min(1,p.fall+dt*3);p.vx*=Math.exp(-5*dt)}
    else{
      const want=((k.r?1:0)-(k.l?1:0))*SPEED*(p.ch>=0?.65:1)*(p.slow>0?.45:1);p.vx+=(want-p.vx)*Math.min(1,dt*(p.inv>.3?3:14));
      if((k.x||k.u)&&!endT){if(p.ch<0&&p.load<=0&&p.inv<=.2)p.ch=0;else if(p.ch>=0)p.ch=Math.min(1,p.ch+dt/WEAP[p.w].charge)}
      else if(p.ch>=0)toss(p);
    }
    p.x=Math.max(LIM[p.i][0],Math.min(LIM[p.i][1],p.x+p.vx*dt));p.walk+=Math.abs(p.vx)*dt;
  }
  if(!endT&&(giftT-=dt)<=0){giftT=11;[[90,390],[610,910]].forEach(([a,b],i)=>gifts.push({x:a+Math.random()*(b-a),y:-40,side:i,l:7}))}
  gifts=gifts.filter(f=>{f.y=Math.min(FLOOR-18,f.y+260*dt);f.l-=dt;const p=ps[f.side];
    if(p.hp&&Math.abs(p.x-f.x)<42&&f.y>FLOOR-130){p.boot=true;snd(500,1200,.2);burst(f.x,f.y,12,'#ff7ab0');return false}return f.l>0});
  for(const s of shoes){
    if(s.rest){s.rest+=dt;continue}
    s.vy+=s.g*dt;const px=s.x;s.x+=s.vx*dt;s.y+=s.vy*dt;s.a+=s.s*dt;const r=s.boot?20:WEAP[s.w].r;
    if(s.x>PILE.l-r&&s.x<PILE.r+r&&s.y>PILE.t-r){
      if(px<=PILE.l-r||px>=PILE.r+r){s.x=px;s.vx*=-.35;s.dead=true}else{s.y=PILE.t-r;s.vy*=-.35;s.vx*=.6;if(Math.abs(s.vy)<60)s.rest=.01}
      snd(140,90,.07,'square',.06)}
    const p=ps[1-s.o];
    if(!s.dead&&p.hp&&p.inv<=0&&((s.x-p.x)/(25+r))**2+((s.y-(FLOOR-66))/(66+r*.6))**2<1){hit(p,s);s.dead=true;s.vx*=-.25;s.vy=-260;if(WEAP[s.w].splash&&!s.boot){mist(s);s.rest=9}}
    const w=s.boot?{}:WEAP[s.w];
    if(!s.dead&&w.bounce&&s.y>FLOOR-r&&(s.b=(s.b||0)+1)<=w.bounce){s.y=FLOOR-r;s.vy*=-.62;s.vx*=.8;snd(500,1100,.09,'square',.05);continue}
    if(!s.dead&&w.roll&&s.y>FLOOR-r&&Math.abs(s.vx)>60){if(!s.b){s.b=1;s.vx*=.75;snd(120,60,.15,'square',.1)}s.y=FLOOR-r;s.vy=0;s.vx*=Math.exp(-1.1*dt);s.s=s.vx/r;continue}
    if(s.y>FLOOR-8&&!s.rest){
      if(w.splash&&!s.dead){mist(s);snd(1400,300,.2,'sawtooth',.06);if(p.hp&&p.inv<=0&&Math.abs(p.x-s.x)<w.splash){s.vx=p.x-s.x;hit(p,s,1)}s.rest=9;continue}
      s.y=FLOOR-8;s.rest=.01;s.a=0;s.f=s.vx<0?-1:1;snd(900,500,.04,'square',.04)}
  }
  shoes=shoes.filter(s=>s.rest<3&&s.x>-60&&s.x<1060);
  if(endT&&(endT-=dt)<=0){
    const up=ps.filter(p=>p.hp);
    if(up.length!==1)return round('Double knockout');
    const i=up[0].i;wins[i]++;hud();
    if(wins[i]>=WIN)return matchOver(i);
    round();
  }
}


function scene(){
  const fy=oy+(FLOOR-34)*S;
  let q=g.createLinearGradient(0,0,0,fy);q.addColorStop(0,'#7d0a30');q.addColorStop(1,'#c81a4a');g.fillStyle=q;g.fillRect(0,0,W,H);
  const n=Math.ceil(W/(72*S)),w=W/n; // curtain folds
  for(let i=0;i<n;i++){q=g.createLinearGradient(i*w,0,(i+1)*w,0);q.addColorStop(0,'#4a072066');q.addColorStop(.45,'#ff5c8026');q.addColorStop(1,'#4a072066');g.fillStyle=q;g.fillRect(i*w,0,w,fy)}
  for(const [a,b] of [[.2,230],[.8,770]]){const x=ox+b*S;g.fillStyle='#ffe9c81f';g.beginPath();g.moveTo(W*a-18*S,0);g.lineTo(W*a+18*S,0);g.lineTo(x+190*S,fy+40*S);g.lineTo(x-190*S,fy+40*S);g.fill()}
  q=g.createLinearGradient(0,fy,0,H);q.addColorStop(0,'#f0a56b');q.addColorStop(1,'#a8502f');g.fillStyle=q;g.fillRect(0,fy,W,H-fy);
  g.strokeStyle='#7a2f2055';g.lineWidth=2;for(let i=-14;i<=14;i++){g.beginPath();g.moveTo(W/2+i*62*S,fy);g.lineTo(W/2+i*110*S,fy+150*S);g.stroke()}
  g.fillStyle='#4a072055';g.fillRect(0,fy,W,6*S);
  const ly=fy+82*S;g.fillStyle='#4a0720';g.fillRect(0,ly,W,H);
  const m=Math.ceil(W/(58*S));for(let i=0;i<=m;i++){const on=calm||(Math.floor(clock*3)+i)%3;ell((i+.5)*W/m,ly+13*S,7*S,7*S,on?'#ffe9a8':'#b9793e')}
  // valance
  const v=Math.ceil(W/(130*S)),vw=W/v,top=Math.max(26,oy*.3);for(let i=0;i<v;i++){ell((i+.5)*vw,0,vw*.54,top+42*S,'#ffc93c');ell((i+.5)*vw,-6*S,vw*.54,top+42*S,'#8c0c35')}
}
function box(x,y,w,h,c,d,l){path(`M${x} ${y}h${w}v${h}h${-w}Z`,c);path(`M${x+w*.72} ${y}h${w*.28}v${h}h${-w*.28}Z`,d);path(`M${x-3} ${y}h${w+6}v9h${-w-6}Z`,l)}
function pile(){
  ell(505,FLOOR+2,62,11,'#4a072055');
  box(458,FLOOR-34,84,34,'#f7e3ea','#d9b6c4','#fff');box(466,FLOOR-65,72,31,'#ff7ab0','#d94c86','#ffa9cb');box(462,FLOOR-96,66,31,'#7a3bd1','#5a24a6','#9c66e6');
  for(const y of [-17,-48,-79]){g.save();g.translate(488,FLOOR+y+4);g.scale(.6,.6);path(HEEL,y===-17?'#b3123f':'#ffffffd0');g.restore()}
}
function gift(f){g.save();g.translate(f.x,f.y);if(f.l<2&&Math.floor(clock*8)%2)g.globalAlpha=.4;
  if(f.y<FLOOR-19){line('M-16-16L-26-62M16-16L26-62','#fff',2);path('M-40-58Q0-118 40-58Q20-68 0-58Q-20-68-40-58Z','#fff')}
  box(-20,-18,40,34,'#ff4f93','#d12c6d','#ff8cba');path('M-4-18h8v34h-8Z','#fff');ell(-9,-23,9,5,'#fff',.4);ell(9,-23,9,5,'#fff',-.4);g.restore()}

function fighter(p){
  g.save();g.translate(p.x,FLOOR);figure(p);g.restore();
  if(p.ch>=0){ // power bar and start of the flight path
    g.fillStyle='#2a0312';g.fillRect(p.x-34,FLOOR-190,68,12);g.fillStyle=p.ch>=1?'#ff4f93':COL[p.i];g.fillRect(p.x-32,FLOOR-188,64*p.ch,8);
    const f=fly(p),v=speed(p.ch)*f.k;for(let i=1;i<8;i++){const t=i*.055;g.globalAlpha=1-i/9;ell(p.x+p.dir*(20+v*Math.cos(f.a)*t),FLOOR-HAND-v*Math.sin(f.a)*t+f.g*t*t/2,4,4,'#fff')}g.globalAlpha=1;
  }
  if(p.tag>0){g.globalAlpha=Math.min(1,p.tag*3);g.font='700 20px Outfit,system-ui,sans-serif';g.textAlign='center';const t=WEAP[p.w].n,w=g.measureText(t).width+24;g.fillStyle='#2a0312';g.beginPath();g.roundRect(p.x-w/2,FLOOR-228,w,32,10);g.fill();g.fillStyle='#fff';g.fillText(t,p.x,FLOOR-205);g.globalAlpha=1}
}
addGame({
  id:'heel-fight',name:'Heel fight',weapons:true,color:'#b3123f',
  blurb:'Throw heels, cakes and bowling balls at each other across the stage.',
  how:'Choose your characters, then start. Hold throw for longer to send it further. Three rounds wins.',
  keys:['<kbd>A</kbd> <kbd>D</kbd> move &nbsp;<kbd>W</kbd> throw<br><kbd>S</kbd> change weapon','<kbd>←</kbd> <kbd>→</kbd> move &nbsp;<kbd>↑</kbd> throw<br><kbd>↓</kbd> change weapon'],
  cast:[{c:0,w:0},{c:1,w:6}],
  layout(){S=Math.min(W/1000,H/600);ox=(W-1000*S)/2;oy=(H>W?H*.68:H*.86)-FLOOR*S},
  start(){round()},step,
  key(i,k){if(k==='d')swap(ps[i])},
  hud(){return ps.map((p,i)=>({on:p.hp,max:HP,text:wins[i]+(wins[i]===1?' round':' rounds')}))},
  demo(){ps=[230,770].map((x,i)=>player(i,{x,ch:i?-1:.7}));gifts=[];shoes=[{x:400,y:215,a:.5,vx:1,o:0,w:0,rest:0},{x:590,y:190,a:-.3,vx:-1,o:1,w:6,rest:0}]},
  draw(){
    scene();g.save();g.translate(ox,oy);g.scale(S,S);pile();gifts.forEach(gift);ps.forEach(fighter);
    for(const s of shoes){g.save();g.translate(s.x,s.y);if(s.rest){g.globalAlpha=clamp(3-s.rest,0,1);g.scale(s.f||1,1)}else{g.rotate(s.a);if(s.vx<0)g.scale(-1,1)}item(s.o,s.w,s.boot);g.restore()}
    drawBits();g.restore();
  }});
}
