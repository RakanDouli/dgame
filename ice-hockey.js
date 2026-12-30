// Ice hockey: one skater each, a goalie who looks after the net, first to five goals.
// Positions are on a flat rink with 0,0 at the centre; drawing squashes y by SQ to tilt it.
{
// Tuning: change these to change how the game feels
const GOALS=5,ACC=1000,DRAG=2.3,DASH=430,SHOT=[430,960],KEEPER=95;
const RX=460,RY=215,CR=115,GL=368,GM=58,GD=30,SQ=.68,SC=.72,PR=22,QR=8;
let puck,own=-1,ready=0,endT=0,keep=[];
const sideOf=i=>i?-1:1; // the way player i attacks
function face(msg){
  ps=[-1,1].map((s,i)=>player(i,{x:s*130,y:0,fx:-s,fy:0,skate:true,lock:0,stun:0,dash:0,stuck:0,lane:0,aim:.5}));
  puck={x:0,y:0,vx:0,vy:0};own=-1;keep=[-1,1].map((s,i)=>({i,x:s*(GL-14),y:0,hit:0}));ready=1.1;endT=0;say(msg||'Face-off');
}
function walls(o,r,e){ // boards with rounded corners
  const ix=RX-CR,iy=RY-CR,ax=Math.abs(o.x),ay=Math.abs(o.y),sx=Math.sign(o.x),sy=Math.sign(o.y);let nx=0,ny=0,d=0;
  if(ax>ix&&ay>iy){const l=Math.hypot(ax-ix,ay-iy);d=l-(CR-r);nx=sx*(ax-ix)/l;ny=sy*(ay-iy)/l}
  else if(ax>RX-r){d=ax-RX+r;nx=sx}else if(ay>RY-r){d=ay-RY+r;ny=sy}
  return d>0?bounce(o,-nx,-ny,d,e):0;
}
function bounce(o,nx,ny,d,e){o.x+=nx*d;o.y+=ny*d;const v=-(o.vx*nx+o.vy*ny);if(v>0){o.vx+=(1+e)*v*nx;o.vy+=(1+e)*v*ny}return v}
function nets(o,r,e,isPuck){
  for(const s of [-1,1]){
    const x=o.x*s;if(isPuck&&x<=GL+2&&Math.abs(o.y)<GM-4)continue; // the open front
    const px=clamp(x,GL,GL+GD),py=clamp(o.y,-GM,GM),dx=x-px,dy=o.y-py,l=Math.hypot(dx,dy);
    if(l>=r)continue;
    if(l>0)bounce(o,s*dx/l,dy/l,r-l,e);
    else{const a=x-GL,b=GL+GD-x,c=GM-Math.abs(o.y),m=Math.min(a,b,c);if(m===c)bounce(o,0,Math.sign(o.y)||1,c+r,e);else bounce(o,m===a?-s:s,0,m+r,e)}
  }
}
function shoot(p){
  const s=sideOf(p.i),k=keys[p.i],v=SHOT[0]+(SHOT[1]-SHOT[0])*p.ch;let dx=p.fx,dy=p.fy;
  if(p.fx*s>.3&&(GL-puck.x*s)>0){ // facing the net: help the aim, up or down picks the corner
    const ty=k.u?-46:k.d?46:(Math.random()-.5)*70;dx=s*GL-puck.x;dy=ty-puck.y}
  const l=Math.hypot(dx,dy)||1;puck.vx=dx/l*v;puck.vy=dy/l*v;own=-1;p.ch=-1;p.lock=.35;p.arm=.25;p.load=.3;snd(300,140,.12,'square',.13);
}
function press(p){
  if(ready>0||endT||p.stun>0)return;
  if(own===p.i){p.ch=0;return}
  if(p.load<=0){p.vx+=p.fx*DASH;p.vy+=p.fy*DASH;p.dash=.32;p.load=1.1;snd(260,520,.12,'triangle')}
}
function drop(p,vx,vy){own=-1;p.ch=-1;p.lock=.6;puck.vx=vx;puck.vy=vy}
function think(p,o,dt){ // computer player
  const k=keys[p.i],s=sideOf(p.i);let tx,ty;
  if(own===p.i){
    if(Math.random()<dt*.9)p.lane=(Math.random()-.5)*230;
    tx=s*(GL-120);ty=p.lane;const gx=(o.x-p.x)*s;if(gx>0&&gx<130&&Math.abs(o.y-p.y)<60)ty=p.y+(p.y>o.y?90:-90);
    if(p.ch<0&&GL-p.x*s<300&&GL-p.x*s>40&&Math.random()<dt*2.6){p.aim=.25+Math.random()*.6;press(p);k.x=true}
    if(p.ch>=p.aim&&p.ch>=0){const up=keep[1-p.i].y>0;k.u=up;k.d=!up;p.fx=s;k.x=false;return}
  }else{
    const t=own<0?.25:.1;tx=puck.x+puck.vx*t-s*(own<0?0:14);ty=puck.y+puck.vy*t;
    const l=Math.hypot(puck.x-p.x,puck.y-p.y);if(own===o.i&&l<130&&l>40&&Math.random()<dt*1.3)press(p);
  }
  // blocked by a net: skate back towards the middle for a moment
  p.stuck=p.stuck<0?p.stuck+dt:Math.hypot(p.vx,p.vy)<25?p.stuck+dt:0;if(p.stuck>.35)p.stuck=-.6;if(p.stuck<0){tx=0;ty=p.y*1.5}
  k.l=tx-p.x<-10;k.r=tx-p.x>10;k.u=ty-p.y<-10;k.d=ty-p.y>10;
}
function goal(i){
  endT=1.9;wins[i]++;own=-1;hud();say('Goal!');snd(180,180,.9,'sawtooth',.1);snd(240,240,.9,'sawtooth',.08);if(!calm)shake=10;
  for(let n=0;n<3;n++)burst(sideOf(i)*(GL-10),puck.y*SQ-30,16,COL[i]);
}
function step(dt){
  if(ready>0){ready-=dt;if(ready<=0){say('');snd(700,900,.15,'square',.06)}return}
  if(bot&&!endT)think(ps[1],ps[0],dt);
  for(const p of ps){
    const k=keys[p.i];p.load-=dt;p.arm-=dt;p.lock-=dt;p.dash-=dt;p.stun-=dt;
    let ax=(k.r?1:0)-(k.l?1:0),ay=(k.d?1:0)-(k.u?1:0);const l=Math.hypot(ax,ay);
    if(l&&p.stun<=0){p.fx=ax/l;p.fy=ay/l;const a=ACC*(p.ch>=0?.55:own===p.i?.9:1);p.vx+=p.fx*a*dt;p.vy+=p.fy*a*dt;if(ax)p.dir=Math.sign(ax)}
    const f=Math.exp(-DRAG*dt);p.vx*=f;p.vy*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.walk+=Math.hypot(p.vx,p.vy)*dt*.4;
    walls(p,PR,.3);nets(p,PR,.2);
    for(const q of keep){const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy)||1;if(d<PR+16)bounce(p,dx/d,dy/d,PR+16-d,.2)}
    if(p.ch>=0){if(own!==p.i)p.ch=-1;else if(k.x&&!endT)p.ch=Math.min(1,p.ch+dt/.7);else shoot(p)}
  }
  // body checks
  const [a,b]=ps,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
  if(d<PR*2){
    const nx=dx/d,ny=dy/d,v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny,o=(PR*2-d)/2;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
    if(v>0){a.vx-=nx*v*.9;a.vy-=ny*v*.9;b.vx+=nx*v*.9;b.vy+=ny*v*.9;
      if(v>240){snd(150,60,.15,'square',.13);if(!calm)shake=6;burst((a.x+b.x)/2,(a.y+b.y)/2*SQ-20,10,'#dff4ff');
        for(const p of ps)if(ps[1-p.i].dash>0&&p.dash<=0){p.stun=.55;p.ch=-1;if(own===p.i)drop(p,p.vx*.8,p.vy*.8+(Math.random()-.5)*160)}}}
  }
  // goalies slide across to follow the puck
  for(const q of keep){const to=clamp(puck.y*(Math.abs(puck.x-q.x)<330?.55:.25),-40,40);q.y+=clamp(to-q.y,-KEEPER*dt,KEEPER*dt);q.hit-=dt}
  const was=puck.x;
  if(own>=0){const p=ps[own],t=1-Math.exp(-22*dt);puck.x+=(p.x+p.dir*32-puck.x)*t;puck.y+=(p.y+p.fy*8+2-puck.y)*t;puck.vx=p.vx;puck.vy=p.vy}
  else{puck.x+=puck.vx*dt;puck.y+=puck.vy*dt;const f=Math.exp(-.55*dt);puck.vx*=f;puck.vy*=f}
  if(!endT){
    for(const s of [-1,1])if(was*s<=GL+2&&puck.x*s>GL+2&&Math.abs(puck.y)<GM-4)return goal(s>0?0:1);
    for(const q of keep){const x=puck.x-q.x,y=puck.y-q.y,l=Math.hypot(x,y)||1;if(l<17+QR){
      if(own>=0)drop(ps[own],0,0);
      const out=q.i?-1:1,sp=Math.max(230,Math.hypot(puck.vx,puck.vy)*.5);puck.x=q.x+out*(18+QR);puck.vx=out*sp;puck.vy=(y/l+(Math.random()-.5)*1.2)*sp;q.hit=.3;snd(240,120,.1,'square',.12)}}
    if(own>=0){const p=ps[own],q=ps[1-own];if(q.lock<=0&&q.stun<=0&&Math.hypot(puck.x-q.x-q.dir*18,puck.y-q.y)<25){p.lock=.55;p.ch=-1;own=q.i;snd(500,350,.06,'square',.08)}}
    else for(const p of ps)if(p.lock<=0&&p.stun<=0&&Math.hypot(puck.x-p.x-p.dir*18,puck.y-p.y)<27){own=p.i;snd(420,520,.05,'square',.07);break}
  }else{puck.vx*=.9;puck.vy*=.9}
  if(own<0&&!endT){if(walls(puck,QR,.75)>150)snd(200,120,.06,'square',.08);nets(puck,QR,.5,true)}
  if(endT&&(endT-=dt)<=0){const i=wins.findIndex(w=>w>=GOALS);if(i>=0)return matchOver(i);face()}
}

// ---------- drawing ----------
function rink(){
  // arena and crowd
  const top=oy-RY*SQ*S;let q=g.createLinearGradient(0,0,0,top);q.addColorStop(0,'#122a5c');q.addColorStop(1,'#2a56a8');g.fillStyle=q;g.fillRect(0,0,W,H);
  const tint=['#ff6b5e','#ffd34d','#7fd0ff','#f4f7ff','#b28cff','#57c785'];
  const step=30*S,rows=Math.ceil(top/(26*S))+1;
  for(let r=rows;r>=0;r--){const y=top-(20+r*26)*S;for(let i=-1;i<W/step+1;i++){const n=(i*7+r*13+70)%6,x=(i+(r%2)/2)*step,hop=mode==='play'&&endT&&!calm?Math.abs(Math.sin(clock*9+i+r))*7*S:0;
    ell(x,y+13*S-hop,11*S,12*S,mix(tint[n],'#122a5c',.35+r*.05>.8?.8:.35+r*.05));ell(x,y-hop,6.5*S,7.500*S,mix(['#f0c09a','#8f5636','#d9a273'][(i+r*2+30)%3],'#122a5c',Math.min(.8,.25+r*.05)))}}
  // boards, ice and markings
  g.save();g.translate(ox,oy);g.scale(S,S);
  const rr=(m,y,c)=>{g.fillStyle=c;g.beginPath();g.save();g.scale(1,SQ);g.roundRect(-RX-m,-RY-m+y,(RX+m)*2,(RY+m)*2,CR+m);g.restore();g.fill()};
  rr(16,42,'#0c1f45');rr(16,30,'#e8384f');rr(16,20,'#dfe9f2');rr(16,-26,'#dfe9f2');rr(16,-14,'#e8384f');rr(16,-6,'#f7fbff');rr(8,0,'#c9dceb');rr(0,0,'#f2faff');
  g.save();g.scale(1,SQ);g.beginPath();g.roundRect(-RX,-RY,RX*2,RY*2,CR);g.clip();
  g.fillStyle='#ffffff';for(const [x,w] of [[-330,60],[-60,34],[210,80]]){g.beginPath();g.moveTo(x,-RY);g.lineTo(x+w,-RY);g.lineTo(x+w-150,RY);g.lineTo(x-150,RY);g.fill()}
  g.fillStyle='#e8384f';g.fillRect(-4,-RY,8,RY*2);g.fillStyle='#2f6fe0';g.fillRect(-150,-RY,9,RY*2);g.fillRect(141,-RY,9,RY*2);
  g.strokeStyle='#2f6fe0';g.lineWidth=5;g.beginPath();g.arc(0,0,72,0,TAU);g.stroke();
  g.strokeStyle='#e8384f';g.lineWidth=4;for(const s of [-1,1]){for(const y of [-115,115]){g.beginPath();g.arc(s*270,y,46,0,TAU);g.stroke();g.fillStyle='#e8384f';g.beginPath();g.arc(s*270,y,7,0,TAU);g.fill()}
    g.beginPath();g.moveTo(s*GL,-RY);g.lineTo(s*GL,RY);g.stroke();g.fillStyle='#7fd0ff80';g.beginPath();g.arc(s*GL,0,GM+18,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);g.fill()}
  g.restore();g.restore();
}
function netBack(s){ // far side, back and mesh
  const x=s*GL,b=s*(GL+GD),y=GM*SQ,h=46;
  path(`M${x} ${-y}L${b} ${-y}L${b} ${y}L${x} ${y}Z`,'#a9c6da');
  path(`M${x} ${-y}V${-y-h}L${b} ${-y-h*.7}V${-y}Z`,'#ffffffb0');path(`M${b} ${-y}V${-y-h*.7}L${b} ${y-h*.7}V${y}Z`,'#ffffff80');
  let m='';for(let i=1;i<6;i++){const t=i/6,yy=-y+2*y*t;m+=`M${b} ${yy}V${yy-h*.7}`}for(let i=1;i<4;i++)m+=`M${b} ${-y-h*.7*i/4}L${b} ${y-h*.7*i/4}`;line(m,'#5f7f97',1.2);
  line(`M${x} ${-y}V${-y-h}`,'#d3203a',6);
}
function netFront(s){
  const x=s*GL,b=s*(GL+GD),y=GM*SQ,h=46;
  path(`M${x} ${y}V${y-h}L${b} ${y-h*.7}V${y}Z`,'#ffffff90');path(`M${x} ${-y-h}L${b} ${-y-h*.7}L${b} ${y-h*.7}L${x} ${y-h}Z`,'#ffffff66');
  let m='';for(let i=1;i<6;i++){const t=i/6,yy=-y+2*y*t;m+=`M${x} ${yy-h}L${b} ${yy-h*.7}`}for(let i=1;i<3;i++){const xx=x+(b-x)*i/3;m+=`M${xx} ${y}V${y-h*(1-.1*i)}`}line(m,'#5f7f97',1.2);
  line(`M${x} ${-y-h}L${x} ${y-h}V${y}`,'#d3203a',6);
}
function goalie(q){
  const c=COL[q.i],d=DARK[q.i];g.save();g.translate(q.x,q.y*SQ);g.scale(q.i?-1:1,1);const low=q.hit>0?6:0;
  ell(2,2,25,8,'#1a061440');path(`M-14 2V${-26+low}H-2V2Z`,'#dfe7ee');path(`M1 4V${-26+low}H15V4Z`,'#fff');line('M4-18H12M4-10H12M4-2H12',d,2.5);
  g.translate(0,low);path('M-17-24Q-20-58 0-60Q20-58 17-24Z',c);path('M-17-24Q-20-58-3-60Q-9-40-7-24Z',d);
  line('M8-50L22-34',c,10);ell(24,-31,8,9,'#6d4122');line('M22-30L30 2H40','#7a4a24',5);
  ell(2,-70,13,14,'#fff');path('M4-79H14Q17-70 13-60H5Z','#24324a');line('M6-74H14M6-69H15M6-64H14','#dfe7ee',1.8);path('M-11-72Q-9-85 4-84L6-79Q-3-78-11-72Z',c);g.restore();
}
function skater(p){
  g.save();g.translate(p.x,p.y*SQ);g.scale(SC,SC);figure(p);g.restore();
  if(p.ch>=0){const y=p.y*SQ-140;g.fillStyle='#122a5c';g.fillRect(p.x-28,y,56,11);g.fillStyle=p.ch>=1?'#e8384f':COL[p.i];g.fillRect(p.x-26,y+2,52*p.ch,7)}
}
addGame({
  id:'ice-hockey',name:'Ice hockey',skate:true,color:'#1f4aa0',
  blurb:'Skate, steal the puck and beat the goalie. First to five goals.',
  how:'Skate over the puck to take it. Hold the action key to load a shot, and hold up or down to pick a corner. Without the puck, the same key is a body check.',
  keys:['<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> skate<br><kbd>Space</kbd> shoot or check','<kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd> skate<br><kbd>Enter</kbd> shoot or check'],
  cast:[{c:3,w:0},{c:6,w:0}],
  layout(){S=Math.min(W/990,H/510);ox=W/2;oy=H>W?H*.5:H-(RY*SQ+60)*S-(H-510*S)*.22},
  start(){face()},step,think,state:()=>({puck,own,ready,endT}),
  key(i,k){if(k==='x')press(ps[i])},
  hud(){return wins.map(w=>({on:w,max:GOALS,text:w+(w===1?' goal':' goals')}))},
  demo(){face();say('');ps[0].x=-20;ps[0].y=50;ps[0].vx=200;ps[0].walk=20;ps[1].x=150;ps[1].y=-60;ps[1].vx=-160;ps[1].walk=60;puck.x=14;puck.y=54;ready=0},
  draw(){
    rink();g.save();g.translate(ox,oy);g.scale(S,S);
    const all=[...ps.map(p=>[p.y,()=>skater(p)]),...keep.map(q=>[q.y,()=>goalie(q)]),[puck.y+(own>=0?6:0),()=>{const y=puck.y*SQ;ell(puck.x+1,y+3,9,5,'#1a061430');ell(puck.x,y+1,8,5,'#0d1420');ell(puck.x,y-2,8,5,'#33405a')}]];
    for(const s of [-1,1])all.push([-GM,()=>netBack(s)],[GM+1,()=>netFront(s)]);
    all.sort((a,b)=>a[0]-b[0]).forEach(v=>v[1]());drawBits();g.restore();
  }});
}
