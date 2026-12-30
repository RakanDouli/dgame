// Boxing: four keys each. Up guards, down ducks, left and right punch. First to two knockout rounds.
{
// Tuning: change these to change how the game feels
const WIN=2,HP=100,GAP=92,FLOOR=478,SC=1.85;
// at: when the punch lands, end: when the hand is back, dmg: high and low, tire: stamina used
const PUNCH={l:{at:.12,end:.3,dmg:[6,4],tire:11,stun:.16},r:{at:.34,end:.66,dmg:[15,9],tire:16,stun:.36}};
let words=[],ready=0,endT=0,plan={};
const home=i=>i?1:-1;
function round(msg){
  ps=[0,1].map(i=>player(i,{hp:HP,box:true,wind:100,out:false,pun:null,duck:0,guard:0,stun:0,off:0,ext:{l:0,r:0}}));
  words=[];ready=1.2;endT=0;plan={t:.5,act:''};say(msg||`Round ${wins[0]+wins[1]+1}`);hud();
}
const word=(i,t,c='#fff')=>words.push({x:home(i)*GAP,y:-335,t,c,l:.8});
function punch(p,k){
  if(ready>0||endT||!p.hp||p.stun>0||p.pun||p.load>0)return;
  const tired=p.wind<12;p.pun={k,t:0,low:p.duck>.5,done:false,slow:(tired?1.8:1)*(p.duck>.5?1.35:1),weak:tired?.4:1};p.wind=Math.max(0,p.wind-PUNCH[k].tire);
  snd(k==='l'?420:260,k==='l'?640:180,.07,'triangle',.07);
}
function land(p,o){
  const q=PUNCH[p.pun.k],low=p.pun.low,x=home(o.i)*(GAP-24),y=low?-120:-225;
  if(!low&&o.duck>.5&&!o.pun){ // a duck only works while you are not punching
    word(o.i,'Missed');if(p.pun.k==='r')p.load=.28;snd(700,300,.1,'sine',.06);return}
  let d=q.dmg[low?1:0]*p.pun.weak;
  if(!low&&o.guard>.5){o.wind=Math.max(0,o.wind-q.tire);o.hp=Math.max(1,o.hp-d*.12);o.off+=8;word(o.i,'Blocked');snd(190,120,.07,'square',.08);hud();return}
  const counter=!!o.pun;if(counter){d*=1.5;word(o.i,'Counter!','#ffc93c')}
  o.hp=Math.max(0,o.hp-d);o.stun=q.stun;o.pun=null;o.off+=p.pun.k==='r'?34:14;
  burst(x,y,p.pun.k==='r'?16:7,'#ffe27a');snd(p.pun.k==='r'?150:240,55,.14,'square',.15);if(!calm)shake=p.pun.k==='r'?9:3;hud();
  if(!o.hp){endT=2.1;say('Knockout!');snd(660,660,.5,'triangle',.16);clearKeys()}
}
function think(p,o,dt){ // computer player
  const k=keys[p.i],m=p.plan||(p.plan={t:0,act:''}),q=o.pun;
  if(q&&q!==m.seen){m.seen=q; // sees a punch coming, and sometimes reacts
    const r=Math.random();m.seenN=(m.seenN||0)*.8+1; // the more often you punch, the more it expects it
    if(r<(q.k==='r'?.55:.1+m.seenN*.1)){m.act=q.low?'hit':Math.random()<.65?'low':'guard';m.t=q.k==='r'?.5:.34}}
  m.seenN=(m.seenN||0)*Math.exp(-.35*dt);
  if((m.t-=dt)<=0&&!(m.act==='low'&&q&&!q.done)){
    const r=Math.random(),tired=p.wind<25;m.t=.14+Math.random()*.34;
    m.act=tired?(r<.5?'guard':'rest'):r<.34?'l':r<.52?'r':r<.62?'guard':r<.72?'low':'rest';
    if(!tired&&(o.duck>.5||o.guard>.5)&&r<.75)m.act='low';
  }
  k.d=m.act==='duck'||m.act==='low';k.u=m.act==='guard';
  if(m.act==='hit'||m.act==='l'){punch(p,'l');m.act='rest'}
  else if(m.act==='r'){punch(p,'r');m.act='rest'}
  else if(m.act==='low'&&p.duck>.6&&(!q||q.done||q.low)){ // waits for a high punch to miss first
    punch(p,Math.random()<.6?'l':'r');m.act='rest'}
}
function step(dt){
  if(ready>0){ready-=dt;if(ready<=0){say('');snd(880,880,.35,'triangle',.16)}return}
  if(bot&&!endT)think(ps[1],ps[0],dt);
  for(const p of ps){
    const k=keys[p.i],o=ps[1-p.i];p.stun-=dt;p.load-=dt;p.off*=Math.exp(-7*dt);
    if(!p.hp){p.fall=Math.min(1,p.fall+dt*2.6);p.duck=p.guard=0;p.ext={l:0,r:0};continue}
    if(p.wind<=0)p.out=true;if(p.wind>22)p.out=false; // out of breath: no guard or duck until it comes back
    const free=!p.out&&p.stun<=0&&!endT,down=p.pun?p.pun.low:free&&k.d,up=free&&k.u&&!k.d&&!p.pun;
    p.duck=clamp(p.duck+(down?dt:-dt)*11,0,1);p.guard=clamp(p.guard+(up?dt:-dt)*12,0,1);
    p.wind=clamp(p.wind+(p.pun?0:down?-15:up?-9:24)*dt,0,100);
    if(p.pun){
      const u=p.pun,q=PUNCH[u.k];u.t+=dt/u.slow;
      if(!u.done&&u.t>=q.at){u.done=true;if(!endT&&o.hp)land(p,o)}
      p.ext[u.k]=u.t<q.at?(u.k==='r'&&u.t<q.at*.6?-.45*Math.sin(u.t/(q.at*.6)*Math.PI/2):clamp((u.t-q.at*(u.k==='r'?.6:.2))/(q.at*(u.k==='r'?.4:.8)),0,1)*1.2-.2):Math.max(0,1-(u.t-q.at)/(q.end-q.at)*1.1);
      if(u.t>=q.end){p.pun=null;p.ext={l:0,r:0}}
    }else p.ext={l:0,r:0};
  }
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
  g.save();g.translate(home(p.i)*(GAP+p.off),0);g.scale(SC,SC);
  const bob=p.hp&&mode==='play'&&!calm&&!p.pun&&p.stun<=0?Math.sin(clock*7+p.i*2):0;figure({...p,ch:-1,bob});g.restore();
}
function breath(p){
  const x=home(p.i)*330,y=100;g.fillStyle='#2a0a14';g.beginPath();g.roundRect(x-92,y,184,22,11);g.fill();
  if(p.wind>2){g.fillStyle=p.out?'#ff7d86':COL[p.i];g.beginPath();g.roundRect(x-88,y+4,176*p.wind/100,14,7);g.fill()}
  g.fillStyle='#fff';g.font='700 17px Outfit,system-ui,sans-serif';g.textAlign='center';g.fillText(p.out?'Out of breath':'Breath',x,y+44);
}
addGame({
  id:'boxing',name:'Boxing',box:true,color:'#5a2ea6',
  blurb:'Jab, duck, guard and knock the other one out. Four keys each.',
  how:'Left hand is quick, right hand is slow but strong. Duck to make a punch miss, or guard to block it. Hold duck while you punch to hit low, under a guard. Hit someone who is punching for extra damage. Too many punches and you run out of breath. Two rounds wins.',
  keys:['<kbd>A</kbd> left punch &nbsp;<kbd>D</kbd> right punch<br><kbd>W</kbd> guard &nbsp;<kbd>S</kbd> duck','<kbd>←</kbd> left punch &nbsp;<kbd>→</kbd> right punch<br><kbd>↑</kbd> guard &nbsp;<kbd>↓</kbd> duck'],
  cast:[{c:3,w:0,oc:'#e8384f'},{c:6,w:0,oc:'#2f6fe0'}],
  layout(){S=Math.min(W/780,H/580);ox=W/2;oy=H>W?H*.62:H-(150*S)-(H-580*S)*.25},
  start(){round()},step,think,
  key(i,k){if(k==='l'||k==='r')punch(ps[i],k)},
  hud(){return ps.map((p,i)=>({on:Math.ceil(p.hp/10),max:10,text:wins[i]+(wins[i]===1?' round':' rounds')}))},
  demo(){round();say('');ready=0;ps[0].ext.r=1;ps[1].off=26;ps[1].stun=.3;bits=[]},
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
