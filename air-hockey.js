// Table (air) hockey: a table with a striker each, one or two pucks, first to seven.
// Positions are on a flat table with 0,0 at the centre; drawing squashes y by SQ to tilt it.
{
// Tuning: change these to change how the game feels
const GOALS=7,ACC=3000,DRAG=6.2,LUNGE=520,GLIDE=.16,BOUNCE=.9;
// Puck speed: top speed, and how hard a hit sends it off (above 1)
const PACE={Slow:[600,1.35],Normal:[1080,1.85],Fast:[1650,2.4],Crazy:[2300,3.1]};
const RX=400,RY=190,CR=88,GM=78,SQ=.6,SR=27,QR=17;
let pucks=[],hits=[],ready=0,endT=0,note=0;
const home=i=>i?1:-1; // the end player i defends
const puckAt=(x,y)=>({x,y,vx:0,vy:0});
function face(msg,to){
  ps=[0,1].map(i=>player(i,{x:home(i)*250,fx:-home(i),fy:0,bare:true,err:0}));
  const x=to===undefined?0:home(to)*70;pucks=opt.pucks===2?[puckAt(-70,-60),puckAt(70,60)]:[puckAt(x,0)];ready=1;endT=0;say(msg||'Ready');
}
function push1(o,nx,ny,d,e){o.x+=nx*d;o.y+=ny*d;const v=-(o.vx*nx+o.vy*ny);if(v>0){o.vx+=(1+e)*v*nx;o.vy+=(1+e)*v*ny}return v}
function rim(o,r,e,isPuck){ // the edge of the table, open at the goals for a puck
  const ix=RX-CR,iy=RY-CR,ax=Math.abs(o.x),ay=Math.abs(o.y),sx=Math.sign(o.x),sy=Math.sign(o.y);
  if(isPuck&&ax>RX-r&&ay<GM-r*.4){if(ax>RX-4&&ay>GM-r)push1(o,0,-sy,ay-GM+r,e);return 0}
  let nx=0,ny=0,d=0;
  if(ax>ix&&ay>iy){const l=Math.hypot(ax-ix,ay-iy);d=l-(CR-r);nx=sx*(ax-ix)/l;ny=sy*(ay-iy)/l}
  else if(ax>RX-r){d=ax-RX+r;nx=sx}else if(ay>RY-r){d=ay-RY+r;ny=sy}
  return d>0?push1(o,-nx,-ny,d,e):0;
}
function lunge(p){if(ready>0||endT||p.load>0)return;p.vx+=p.fx*LUNGE;p.vy+=p.fy*LUNGE;p.load=.7;p.arm=.2}
function think(p,o,dt){ // computer player
  const k=keys[p.i],h=home(p.i);let q=null,best=1e9;
  for(const u of pucks){const mine=u.x*h>-12,s=(mine?0:600)-u.x*h*.6-u.vx*h*.35;if(s<best){best=s;q=u}}
  if(Math.random()<dt*3)p.err=(Math.random()-.5)*46;
  let tx=h*305,ty=0;
  if(q){
    const coming=q.vx*h>260,mine=q.x*h>-12;
    if(coming){const t=clamp((h*305-q.x)/q.vx,0,.6);let y=q.y+q.vy*t;if(Math.abs(y)>RY-QR)y=Math.sign(y)*2*(RY-QR)-y;ty=clamp(y+p.err,-80,80)}
    else if(mine){
      if((p.x-q.x)*h>14){tx=q.x+q.vx*.08-h*8;ty=q.y+q.vy*.08+p.err*.35;if(Math.hypot(q.x-p.x,q.y-p.y)<95&&Math.random()<dt*4)lunge(p)}
      else{tx=q.x+h*85;ty=q.y+(p.y>q.y?1:-1)*(Math.abs(p.x-q.x)<60?62:0);if(Math.abs(ty)>RY-SR)ty=q.y-Math.sign(q.y)*62}
    }else ty=clamp(q.y*.45+p.err*.5,-60,60);
  }
  k.l=tx-p.x<-9;k.r=tx-p.x>9;k.u=ty-p.y<-9;k.d=ty-p.y>9;
}
function clack(x,y,v){if(v<60)return;snd(500+v*.5,260,.05,'square',Math.min(.12,.03+v/9000));if(v>420){hits.push({x,y,l:.25});if(!calm&&v>800)shake=4}}
function goal(u,i){
  pucks=pucks.filter(q=>q!==u);wins[i]++;ps[i].arm=.5;hud();say('Goal!');snd(300,900,.3,'triangle');burst(u.x,u.y*SQ,26,'#e8202e');note=.9;
  if(wins[i]>=GOALS||!pucks.length){endT=wins[i]>=GOALS?1.2:1.3;ps.last=1-i}
}
function step(dt){
  if(ready>0){ready-=dt;if(ready<=0)say('');return}
  if(note>0&&(note-=dt)<=0&&!endT)say('');
  if(bot&&!endT)think(ps[1],ps[0],dt);
  for(const p of ps){
    const k=keys[p.i],h=home(p.i);p.load-=dt;p.arm-=dt;const ax=(k.r?1:0)-(k.l?1:0),ay=(k.d?1:0)-(k.u?1:0),l=Math.hypot(ax,ay),a=ACC*(bot&&p.i?.78:1);
    if(l){p.fx=ax/l;p.fy=ay/l;p.vx+=p.fx*a*dt;p.vy+=p.fy*a*dt}
    const f=Math.exp(-DRAG*dt);p.vx*=f;p.vy*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;
    rim(p,SR,0);if(p.x*h<SR){p.x=h*SR;if(p.vx*h<0)p.vx=0}
  }
  const [PMAX,KICK]=PACE[opt.speed];
  for(const u of pucks){
    u.x+=u.vx*dt;u.y+=u.vy*dt;const f=Math.exp(-GLIDE*dt);u.vx*=f;u.vy*=f;
    for(const p of ps){
      const dx=u.x-p.x,dy=u.y-p.y,d=Math.hypot(dx,dy)||1,r=SR+QR;if(d>=r)continue;
      const nx=dx/d,ny=dy/d,v=(p.vx-u.vx)*nx+(p.vy-u.vy)*ny;u.x+=nx*(r-d);u.y+=ny*(r-d);
      if(v>0){u.vx+=KICK*v*nx;u.vy+=KICK*v*ny;p.vx-=v*nx*.15;p.vy-=v*ny*.15;clack(u.x-nx*QR,u.y-ny*QR,v)}
    }
    const v=rim(u,QR,BOUNCE,true);if(v>90)clack(u.x,u.y,v*.6);
    for(const p of ps){const dx=p.x-u.x,dy=p.y-u.y,d=Math.hypot(dx,dy)||1,o=SR+QR-d;if(o>0){p.x+=dx/d*o;p.y+=dy/d*o;rim(p,SR,0)}} // squeezed against the edge
    const s=Math.hypot(u.vx,u.vy);if(s>PMAX){u.vx*=PMAX/s;u.vy*=PMAX/s}
  }
  if(pucks.length===2){const [a,b]=pucks,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;if(d<QR*2){const nx=dx/d,ny=dy/d,o=(QR*2-d)/2,v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;if(v>0){a.vx-=nx*v;a.vy-=ny*v;b.vx+=nx*v;b.vy+=ny*v;clack((a.x+b.x)/2,(a.y+b.y)/2,v)}}}
  for(const u of [...pucks])if(Math.abs(u.x)>RX+QR*.6){if(endT)pucks=pucks.filter(q=>q!==u);else goal(u,u.x>0?0:1)}
  hits=hits.filter(q=>(q.l-=dt)>0);
  if(endT&&(endT-=dt)<=0){const i=wins.findIndex(w=>w>=GOALS);if(i>=0)return matchOver(i);face('Ready',ps.last)}
}

// ---------- drawing ----------
function room(){
  const fy=oy-70*S;let q=g.createLinearGradient(0,0,0,fy);q.addColorStop(0,'#0a4a55');q.addColorStop(1,'#14808a');g.fillStyle=q;g.fillRect(0,0,W,fy+1);
  q=g.createLinearGradient(0,fy,0,H);q.addColorStop(0,'#c9824c');q.addColorStop(1,'#8e4f2b');g.fillStyle=q;g.fillRect(0,fy,W,H-fy);
  g.strokeStyle='#5f311955';g.lineWidth=2;for(let i=-16;i<=16;i++){g.beginPath();g.moveTo(W/2+i*56*S,fy);g.lineTo(W/2+i*130*S,H);g.stroke()}
  g.save();g.translate(ox,oy);g.scale(S,S);
  // arcade machines along the wall
  const tint=['#ffc93c','#ff7ab0','#7a3bd1','#2f6fe0','#e8384f'];
  for(let i=-6;i<=6;i++){if(!i)continue;const x=i*128-44,c=tint[(i+10)%5],d=mix(c,'#0a2a33',.45);
    path(`M${x} -64V-222Q${x} -236 ${x+14} -236H${x+74}Q${x+88} -236 ${x+88} -222V-64Z`,d);path(`M${x+8} -230H${x+80}V-208H${x+8}Z`,c);path(`M${x+12} -200H${x+76}V-148H${x+12}Z`,'#0b2030');
    path(`M${x+18} -194H${x+70}V-154H${x+18}Z`,mix(c,'#ffffff',.25));ell(x+30+((i*37)%28+28)%28,-176,6,6,'#fff');line(`M${x+24} -162H${x+50}`,'#0b2030',4);
    path(`M${x-3} -142H${x+91}V-128H${x-3}Z`,mix(c,'#0a2a33',.2));ell(x+26,-138,5,5,'#fff');ell(x+58,-137,4,4,'#e8384f');ell(x+70,-137,4,4,'#ffc93c')}
  ell(0,196,560,84,'#7a1f3f');ell(0,194,520,72,'#a92c55');ell(0,194,486,62,'#8d2347');
  // light over the table
  line('M0 -900V-268','#0b2030',5);g.fillStyle='#fff3c81c';g.beginPath();g.moveTo(-60,-236);g.lineTo(60,-236);g.lineTo(420,120);g.lineTo(-420,120);g.fill();path('M-24-278H24L74-236H-74Z','#e8384f');path('M-24-278H0V-236H-74Z','#ff6b78');ell(0,-236,60,7,'#fff3c8');
  g.restore();
}
function table(){
  const rr=(m,y,c)=>{g.fillStyle=c;g.save();g.scale(1,SQ);g.beginPath();g.roundRect(-RX-m,-RY-m+y/SQ,(RX+m)*2,(RY+m)*2,CR+m);g.fill();g.restore()};
  const fy=(RY+20)*SQ,L=RX-CR+8;
  ell(0,206,430,44,'#1a061440');
  for(const x of [-300,300])path(`M${x-24} ${fy+20}H${x+24}L${x+16} ${fy+98}H${x-16}Z`,'#1b1d21');
  rr(20,52,'#1b1d21');rr(20,44,'#2b2e33');for(let y=40;y>0;y-=6)rr(20,y,'#2b2e33');
  path(`M${-L} ${fy}H${L}V${fy+50}H${-L}Z`,'#aaa398');path(`M${-L} ${fy+36}H${L}V${fy+50}H${-L}Z`,'#8d867b'); // wood side
  for(const [y,a,b] of [[12,-280,-60],[18,40,250],[26,-200,120],[31,-310,-240],[8,120,300]])line(`M${a} ${fy+y}Q${(a+b)/2} ${fy+y+3} ${b} ${fy+y}`,'#8d867b',1.6);
  for(const x of [-250,-190,190,250]){ell(x,fy+27,8,8,'#1b1d21');ell(x-1,fy+26,3,3,'#565b63')}
  rr(20,0,'#3a3e45');rr(12,0,'#24262b');rr(7,0,'#bdb6aa');rr(0,3,'#e4e2da');rr(0,5,'#fdfcf6');
  g.save();g.scale(1,SQ);g.beginPath();g.roundRect(-RX,-RY+5,RX*2,RY*2-5,CR);g.clip();
  g.fillStyle='#d9d6ca';for(let x=-385;x<400;x+=35)for(let y=-175;y<190;y+=35){g.beginPath();g.arc(x,y,1.6,0,TAU);g.fill()}
  g.strokeStyle='#1583ee';g.lineWidth=6;g.beginPath();for(const x of [-235,235]){g.moveTo(x,-RY);g.lineTo(x,RY)}g.moveTo(0,-RY);g.lineTo(0,-62);g.moveTo(0,62);g.lineTo(0,RY);g.stroke();
  g.beginPath();g.arc(0,0,62,0,TAU);g.stroke();g.fillStyle='#1583ee';g.beginPath();g.arc(0,0,9,0,TAU);g.fill();g.restore();
  for(const i of [0,1]){ // goal slots with the score on top
    const s=home(i),y=GM*SQ,a=s*(RX-3),b=s*(RX+42);path(`M${a} ${-y}H${s*(RX+22)}V${y}H${a}Z`,'#0b0c0f');
    path(`M${s*(RX+8)} ${-y-10}H${b}V${y+22}H${s*(RX+8)}Z`,'#1b1d21');path(`M${s*(RX+8)} ${-y-10}H${b}V${y+2}H${s*(RX+8)}Z`,'#33373e');line(`M${s*(RX+8)} ${-y-8}V${y+1}`,COL[i],4);
    g.fillStyle='#fff';g.font='700 27px Outfit,system-ui,sans-serif';g.textAlign='center';g.fillText(wins[i],s*(RX+27),5);
  }
}
function striker(p){
  const c=COL[p.i],d=DARK[p.i];g.save();g.translate(p.x,p.y*SQ);
  ell(3,5,SR+2,SR*SQ+2,'#1a061430');ell(0,0,SR,SR*SQ,d);path(`M${-SR} -9V0A${SR} ${SR*SQ} 0 0 0 ${SR} 0V-9Z`,d);ell(0,-9,SR,SR*SQ,c);ell(0,-8,SR-6,SR*SQ-4,d);
  path('M-10-8V-34A10 10 0 0 1 10-34V-8A10 5 0 0 1-10-8Z',c);path('M2-3V-43A10 10 0 0 1 10-34V-8Q8-4 2-3Z',d);ell(-4,-36,2.5,5,'#ffffffb0');
  if(p.load>.45){g.strokeStyle=c;g.globalAlpha=.6;g.lineWidth=4;g.beginPath();g.ellipse(0,0,SR+9,(SR+9)*SQ,0,0,TAU);g.stroke();g.globalAlpha=1}
  g.restore();
}
function puck(u){
  const v=Math.hypot(u.vx,u.vy);if(v>300&&!calm){g.globalAlpha=.25;g.lineWidth=QR*1.1;g.lineCap='round';g.strokeStyle='#ff7d86';g.beginPath();g.moveTo(u.x,u.y*SQ);g.lineTo(u.x-u.vx*.05,(u.y-u.vy*.05)*SQ);g.stroke();g.globalAlpha=1}
  const y=u.y*SQ;ell(u.x+2,y+3,QR,QR*SQ,'#1a061430');ell(u.x,y,QR,QR*SQ,'#a80f1c');ell(u.x,y-4,QR,QR*SQ,'#e8202e');g.strokeStyle='#ff6670';g.lineWidth=1.8;g.beginPath();g.ellipse(u.x,y-4,QR-5,(QR-5)*SQ,0,0,TAU);g.stroke();
}
addGame({
  id:'air-hockey',name:'Table hockey',bare:true,color:'#0f6b75',
  blurb:'Fast air hockey with one or two pucks. First to seven goals.',
  state:()=>pucks,
  how:'Move your striker and knock the red puck into the other slot. You stay on your own half. The action key is a quick lunge for a harder hit.',
  options:{speed:['Puck speed',['Slow','Normal','Fast','Crazy']],pucks:['Pucks',[1,2]]},
  keys:['<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> move<br><kbd>Space</kbd> lunge','<kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd> move<br><kbd>Enter</kbd> lunge'],
  cast:[{c:2,w:0},{c:7,w:0,oc:'#f0802b'}],
  layout(){S=Math.min(W/1040,H/530);ox=W/2;oy=H-226*S-(H-530*S)*(H>W?.5:.3)},
  start(){face()},step,think,
  key(i,k){if(k==='x')lunge(ps[i])},
  hud(){return wins.map(w=>({on:w,max:GOALS,text:w+(w===1?' goal':' goals')}))},
  demo(){face();say('');ready=0;hits=[];ps[0].x=-190;ps[0].y=60;ps[1].x=260;ps[1].y=-40;pucks=[{x:-60,y:20,vx:600,vy:-180},{x:150,y:90,vx:0,vy:0}]},
  draw(){
    room();g.save();g.translate(ox,oy);g.scale(S,S);
    for(const p of ps){g.save();g.translate(home(p.i)*476,104);g.scale(1.28,1.28);figure({...p,vx:p.vx*.25,vy:0,walk:0,ch:-1});g.restore()}
    table();
    for(const q of hits){g.globalAlpha=q.l*3;g.strokeStyle='#ff9a3c';g.lineWidth=3;const r=(.3-q.l)*110;g.beginPath();g.ellipse(q.x,q.y*SQ,r,r*SQ,0,0,TAU);g.stroke();g.globalAlpha=1}
    [...ps.map(p=>[p.y,()=>striker(p)]),...pucks.map(u=>[u.y-8,()=>puck(u)])].sort((a,b)=>a[0]-b[0]).forEach(v=>v[1]());
    drawBits();g.restore();
  }});
}
