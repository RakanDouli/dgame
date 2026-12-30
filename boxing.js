// Boxing: left and right move, down ducks, up hits. Tap for a quick punch, hold and let go for a strong one.
{
// Tuning: change these to change how the game feels
const WIN=2,HP=100,SC=1.85,WALK=300,REACH=202,CLOSE=142,EDGE=335,LOAD=.34,EASY=.6; // EASY: how hard the computer hits, 1 is as hard as you
// at: when the punch lands, end: when the hand is back, dmg: high and low, tire: breath used, kick: how far it pushes
const PUNCH={l:{at:.1,end:.3,dmg:[6,4],tire:11,stun:.17,kick:230},r:{at:.11,end:.5,dmg:[16,10],tire:19,stun:.36,kick:560}};
let words=[],ready=0,endT=0;
const home=i=>i?1:-1;
function round(msg){
  ps=[0,1].map(i=>player(i,{x:home(i)*190,hp:HP,box:true,wind:100,out:false,pun:null,hold:-1,want:0,kb:0,duck:0,guard:0,stun:0,ext:{l:0,r:0}}));
  words=[];ready=1.2;endT=0;say(msg||`Round ${wins[0]+wins[1]+1}`);hud();
}
const word=(p,t,c='#fff')=>words.push({x:p.x,y:-335,t,c,l:.8});
function punch(p,k){
  const tired=p.wind<12,low=p.duck>.5;p.hold=-1;
  p.pun={k,t:0,low,done:false,slow:(tired?1.8:1)*(low?1.3:1),weak:tired?.4:1};p.wind=Math.max(0,p.wind-PUNCH[k].tire);if(k==='r')p.kb+=p.dir*330;
  snd(k==='l'?420:260,k==='l'?640:180,.07,'triangle',.07);
}
function land(p,o){
  const q=PUNCH[p.pun.k],low=p.pun.low,strong=p.pun.k==='r';
  if(Math.abs(o.x-p.x)>REACH){snd(700,300,.08,'sine',.04);return} // out of reach
  if(!low&&o.duck>.5&&!o.pun){word(o,'Missed');if(strong)p.load=.2;snd(700,300,.1,'sine',.06);return} // a duck only works while you are not punching
  let d=q.dmg[low?1:0]*p.pun.weak*(bot&&p.i?EASY:1);
  if(o.pun||o.hold>.12){d*=1.5;word(o,'Counter!','#ffc93c')}
  o.hp=Math.max(0,o.hp-d);o.stun=q.stun;o.pun=null;o.hold=-1;o.want=0;o.kb=p.dir*q.kick;
  burst(o.x-p.dir*26,low?-120:-225,strong?16:7,'#ffe27a');snd(strong?150:240,55,.14,'square',.15);if(!calm)shake=strong?9:3;hud();
  if(!o.hp){endT=2.1;say('Knockout!');snd(660,660,.5,'triangle',.16);clearKeys()}
}
function think(p,o,dt){ // computer player
  const k=keys[p.i],m=p.plan||(p.plan={t:0,act:'in',seen:null,n:0}),q=o.pun,far=Math.abs(o.x-p.x),fw=p.dir>0?'r':'l',bk=p.dir>0?'l':'r';
  m.n*=Math.exp(-.35*dt);k.l=k.r=k.d=false;
  if(q&&q!==m.seen){m.seen=q;m.n=m.n*.8+1; // the more often you punch, the more it expects it
    if(far<REACH+40&&p.hold<0&&Math.random()<.12+m.n*.1){m.act=q.low?'tap':'low';m.t=.4}}
  if(o.hold>.24&&!m.saw){m.saw=true;if(far<REACH+50){const r=Math.random();if(r<.75){m.act=r<.3?'tap':r<.55?'dip':'out';m.t=.45}}}
  if(o.hold<0)m.saw=false;
  if((m.t-=dt)<=0&&!(m.act==='low'&&q&&!q.done)&&p.hold<0){
    const r=Math.random(),tired=p.wind<28;m.t=.16+Math.random()*.34;
    if(tired)m.act=r<.8?'out':'dip';
    else if(far>REACH-6)m.act=r<.62?'in':r<.78?'load':r<.9?'wait':'out';
    else m.act=r<.42?'tap':r<.56?'load':r<.7?'low':r<.86?'out':'wait';
    if(m.act==='load')m.aim=LOAD+.04+Math.random()*.3;
  }
  if(m.act==='in')k[fw]=far>CLOSE+30;
  if(m.act==='out')k[bk]=true;
  if(m.act==='dip'||m.act==='low')k.d=true;
  if(m.act==='tap'){press(p);k.u=false;m.act=far<REACH?'wait':'in'}
  if(m.act==='low'&&p.duck>.6&&p.hold<0&&!p.pun&&(!q||q.done||q.low)){press(p);k.u=false;m.act='wait'}
  if(m.act==='load'){if(p.hold<0&&!p.pun&&!k.u){press(p);k.u=true}if(far>REACH-20)k[fw]=true;if(p.hold>=m.aim||(p.hold<0&&k.u&&p.want<=0)){k.u=false;m.act='wait'}}
  else k.u=false;
}
const press=p=>{if(p.hp&&!endT&&ready<=0)p.want=.2}; // remembered for a moment, so a press is never lost
function step(dt){
  if(ready>0){ready-=dt;if(ready<=0){say('');snd(880,880,.35,'triangle',.16)}return}
  if(bot&&!endT)think(ps[1],ps[0],dt);
  for(const p of ps){
    const k=keys[p.i],o=ps[1-p.i];p.stun-=dt;p.load-=dt;p.kb*=Math.exp(-7*dt);
    if(!p.hp){p.fall=Math.min(1,p.fall+dt*2.6);p.duck=0;p.vx=0;p.ext={l:0,r:0};p.x=clamp(p.x+p.kb*dt,-EDGE,EDGE);continue}
    if(p.wind<=0)p.out=true;if(p.wind>22)p.out=false; // out of breath: no ducking until it comes back
    const free=p.stun<=0&&!endT,down=p.pun?p.pun.low:free&&!p.out&&k.d;
    p.duck=clamp(p.duck+(down?dt:-dt)*11,0,1);
    const go=free&&!p.pun?((k.r?1:0)-(k.l?1:0))*WALK*(down?.4:p.hold>.1?.6:1):0;
    p.vx+=(go-p.vx)*Math.min(1,dt*16);p.x+=(p.vx+p.kb)*dt;p.walk+=Math.abs(p.vx)*dt*.55;
    if(p.want>0){p.want-=dt;if(free&&!p.pun&&p.hold<0&&p.load<=0){p.hold=0;p.want=0}}
    if(p.hold>=0){
      if(!free)p.hold=-1;
      else if(k.u){p.hold+=dt;if(p.hold>.9)p.wind=Math.max(0,p.wind-40*dt)}
      else punch(p,p.hold>=LOAD?'r':'l');
    }
    p.wind=clamp(p.wind+(p.pun||p.hold>.1?0:down?-15:24)*dt,0,100);
    p.ext={l:0,r:p.hold>.08?-.5*Math.min(1,p.hold/LOAD):0};
    if(p.pun){
      const u=p.pun,q=PUNCH[u.k];u.t+=dt/u.slow;
      if(!u.done&&u.t>=q.at){u.done=true;if(!endT&&o.hp)land(p,o)}
      p.ext[u.k]=u.t<q.at?-.3+1.3*u.t/q.at:Math.max(0,1-(u.t-q.at)/(q.end-q.at)*1.1);
      if(u.t>=q.end)p.pun=null;
    }
  }
  const [a,b]=ps;for(const p of ps)p.x=clamp(p.x,-EDGE,EDGE);
  if(a.hp&&b.hp&&b.x-a.x<CLOSE){const o=(CLOSE-b.x+a.x)/2;a.x-=o;b.x+=o;if(a.x<-EDGE){a.x=-EDGE;b.x=a.x+CLOSE}if(b.x>EDGE){b.x=EDGE;a.x=b.x-CLOSE}}
  words=words.filter(w=>(w.l-=dt)>0);
  if(endT&&(endT-=dt)<=0){const i=ps[0].hp?0:1;wins[i]++;hud();if(wins[i]>=WIN)return matchOver(i);round()}
}

// ---------- drawing ----------
function hall(){
  let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#1d0f3d');q.addColorStop(1,'#43237d');g.fillStyle=q;g.fillRect(0,0,W,H);
  g.save();g.translate(ox,oy);g.scale(S,S);
  const n=Math.ceil(W/S/2/46)+1,cheer=mode==='play'&&endT&&!calm;
  for(let r=0;r<7;r++)for(let i=-n;i<=n;i++){const x=i*46+(r%2)*23,y=-345+r*30-(cheer?Math.abs(Math.sin(clock*9+i+r*2))*9:0),c=mix(['#e8384f','#ffc93c','#2fd3c6','#ff7ab0','#f4ead8'][(i*3+r*5+70)%5],'#2a1657',.72-r*.05);
    ell(x,y+24,19,22,c);ell(x,y,10,12,mix(['#f0c09a','#8f5636','#d9a273'][(i+r*2+60)%3],'#2a1657',.62-r*.05))}
  for(const s of [-1,1]){g.fillStyle='#fff3c81a';g.beginPath();g.moveTo(s*330-22,-900);g.lineTo(s*330+22,-900);g.lineTo(s*70+230,20);g.lineTo(s*70-230,20);g.fill()}
  // ring
  path('M-425-96H425L560 60H-560Z','#f2e6cf');path('M-560 60H560V84H-560Z','#e8384f');path('M-560 84H560V240H-560Z','#8f1530');path('M-560 78H560V84H-560Z','#ffffff');
  g.save();g.scale(1,.3);g.strokeStyle='#e8384f';g.lineWidth=12;g.beginPath();g.arc(0,-20,170,0,TAU);g.stroke();g.restore();
  for(const [y,c] of [[-232,'#e8384f'],[-192,'#ffffff'],[-152,'#2f6fe0']]){line(`M-425 ${y}Q0 ${y+7} 425 ${y}`,c,7);
    for(const s of [-1,1]){const f=(y+96)*1.28+60;line(`M${s*425} ${y}L${s*560} ${f}`,c,7)}}
  for(const s of [-1,1]){const c=s<0?COL[0]:COL[1],d=s<0?DARK[0]:DARK[1];path(`M${s*425-13} -258H${s*425+13}V-90H${s*425-13}Z`,c);path(`M${s*425+3} -258H${s*425+13}V-90H${s*425+3}Z`,d);ell(s*425,-258,13,6,'#fff')}
  g.restore();
}
function boxer(p){
  g.save();g.translate(p.x,0);g.scale(SC,SC);
  const bob=p.hp&&mode==='play'&&!calm&&!p.pun&&p.stun<=0?Math.sin(clock*7+p.i*2):0;figure({...p,ch:-1,bob});g.restore();
  if(p.hold>.08){const f=Math.min(1,p.hold/LOAD),y=-355;g.fillStyle='#2a0a14';g.fillRect(p.x-38,y,76,13);g.fillStyle=f<1?COL[p.i]:'#fff';g.fillRect(p.x-35,y+3,70*f,7)}
}
function breath(p){
  const x=home(p.i)*330,y=100;g.fillStyle='#2a0a14';g.beginPath();g.roundRect(x-92,y,184,22,11);g.fill();
  if(p.wind>2){g.fillStyle=p.out?'#ff7d86':COL[p.i];g.beginPath();g.roundRect(x-88,y+4,176*p.wind/100,14,7);g.fill()}
  g.fillStyle='#fff';g.font='700 17px Outfit,system-ui,sans-serif';g.textAlign='center';g.fillText(p.out?'Out of breath':'Breath',x,y+44);
}
addGame({
  id:'boxing',name:'Boxing',box:true,color:'#5a2ea6',
  blurb:'Step in, duck, hit and knock the other one out. Four keys each.',
  how:'Tap hit for a quick punch. Hold it until the bar is full and let go for a strong one. Duck to make a punch miss, or step back out of reach. Hit while you duck to punch low. Hitting someone who is about to punch does extra damage. Too many punches and you run out of breath. Two rounds wins.',
  keys:['<kbd>A</kbd> <kbd>D</kbd> move &nbsp;<kbd>S</kbd> duck<br><kbd>W</kbd> hit, hold for strong','<kbd>←</kbd> <kbd>→</kbd> move &nbsp;<kbd>↓</kbd> duck<br><kbd>↑</kbd> hit, hold for strong'],
  cast:[{c:3,w:0,oc:'#e8384f'},{c:6,w:0,oc:'#2f6fe0'}],
  layout(){S=Math.min(W/780,H/580);ox=W/2;oy=H>W?H*.62:H-(150*S)-(H-580*S)*.25},
  start(){round()},step,think,
  key(i,k){if(k==='u')press(ps[i])},
  hud(){return ps.map((p,i)=>({on:Math.ceil(p.hp/10),max:10,text:wins[i]+(wins[i]===1?' round':' rounds')}))},
  demo(){round();say('');ready=0;ps[0].ext.r=1;ps[0].x=-92;ps[1].x=112;ps[1].stun=.3;bits=[]},
  draw(){
    hall();g.save();g.translate(ox,oy);g.scale(S,S);
    // whoever is punching is drawn in front
    [...ps].sort((a,b)=>Math.max(a.ext.l,a.ext.r)-Math.max(b.ext.l,b.ext.r)).forEach(boxer);
    ps.forEach(breath);
    g.font='400 32px Shrikhand,Georgia,serif';g.textAlign='center';g.lineJoin='round';
    for(const w of words){g.globalAlpha=Math.min(1,w.l*3);g.lineWidth=8;g.strokeStyle='#2a0a14';g.strokeText(w.t,w.x,w.y-(.8-w.l)*40);g.fillStyle=w.c;g.fillText(w.t,w.x,w.y-(.8-w.l)*40)}g.globalAlpha=1;
    drawBits();g.restore();
  }});
}
