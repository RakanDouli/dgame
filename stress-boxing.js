// Stress boxing: one player, seen through your own eyes. No losing, no clock.
// 0,0 is the middle of the opponent's face; the face is about 220 wide and 290 tall.
{
// Tuning: change these to change how the game feels
const HP=100,OUT=.075,BACK=.17,SKIN=.36; // OUT, BACK: seconds for a fist to go out and return. SKIN: how fast bruises build up
const SPOTS={eyeL:[-46,-18],eyeR:[46,-18],cheekL:[-62,42],cheekR:[62,42],nose:[0,30],mouth:[0,86],brow:[8,-92]};
const LINES={hit:['Ow!','Hey!','Oof!','My face!','Not the hair!','Ouch!','Okay, okay!'],idle:['Is that all?','Come on then.','I felt nothing.','Still pretty.','Boring...']};
let you,foe,hits,kos,heat,since,ready,stars,talk;
const fresh=()=>Object.fromEntries(Object.keys(SPOTS).map(k=>[k,0]));
function begin(){
  ps=[player(0),player(1)];you={duck:0,flash:0,fists:[-1,1].map(s=>({s,t:9,x:0,y:0,up:false,done:true})),next:0};
  foe={hp:HP,dm:fresh(),tape:{},x:0,y:0,r:0,z:0,vx:0,vy:0,vr:0,vz:0,hurt:0,down:0,tooth:0,wind:0,side:1,wait:3};
  hits=0;kos=0;heat=0;since=9;ready=.7;stars=[];talk={t:0,s:'',next:4};say('Go!');
}
function cleanUp(){foe.dm=fresh();foe.tape={};foe.tooth=0;foe.hp=HP;foe.hurt=0;hud();snd(500,1200,.25,'triangle')}
function say2(s,t=1.1){talk={t,s,next:3.5+Math.random()*4}}
function swing(i,x,y,up){ // i is the hand, x and y where it lands
  const f=you.fists[i];if(ready>0||f.t<OUT+BACK*.55)return;
  Object.assign(f,{t:0,x,y,up:!!up,done:false});you.next=1-i;snd(280,520,.06,'triangle',.05);
}
function aim(names){const n=names[Math.random()*names.length|0],[x,y]=SPOTS[n];return [x+(Math.random()-.5)*16,y+(Math.random()-.5)*14]}
function land(f){
  if(foe.down>0)return;
  const fx=foe.x,fy=foe.y+(you.duck>.5?0:0),x=f.x-fx*.6,y=f.y-fy*.6;
  if(Math.abs(x)>135||y<-170||y>165){snd(700,300,.06,'sine',.04);return}
  let best='nose',d=1e9;for(const k in SPOTS){const l=Math.hypot(x-SPOTS[k][0],y-SPOTS[k][1]);if(l<d){d=l;best=k}}
  heat=since<.9?Math.min(1,heat+.09):0;since=0;hits++;
  const pow=(f.up?1.45:1)*(1+heat*.6);foe.dm[best]=Math.min(3,foe.dm[best]+SKIN*pow);foe.hp=Math.max(0,foe.hp-3.1*pow);foe.hurt=.32;
  const dir=x<-14?1:x>14?-1:-f.s;
  foe.vx+=(f.up?0:dir*620)*pow;foe.vy-=(f.up?760:120)*pow;foe.vr+=(f.up?f.s*1.5:dir*3.4)*pow;foe.vz+=2.2*pow;
  snd(170-heat*30,50,.13,'square',.16);snd(900,200,.04,'sawtooth',.05);if(!calm)shake=4+pow*3;
  burst(f.x,f.y,6+pow*4|0,'#ffe9b0');if(best==='nose'&&foe.dm.nose>1.1)burst(foe.x,foe.y+44,4,'#c4162a');
  if(best==='mouth'&&foe.dm.mouth>1.5&&foe.tooth<2&&Math.random()<.5){foe.tooth++;for(let i=0;i<2;i++)bits.push({x:foe.x,y:foe.y+86,vx:(Math.random()-.5)*300,vy:-330,l:1.1,c:'#fffdf0',r:6})}
  if(foe.wind>0&&heat>.1){foe.wind=0;foe.wait=2.5+Math.random()*2;say2('Oof!')}
  else if(talk.t<=0&&Math.random()<.22)say2(LINES.hit[Math.random()*LINES.hit.length|0],.8);
  if(foe.hp<=0){foe.down=2.9;foe.wind=0;kos++;talk.t=0;say('Knockout!');snd(660,660,.5,'triangle',.16);
    stars=Array.from({length:6},(_,i)=>i/6*TAU)}
  hud();
}
function step(dt){
  if(ready>0&&(ready-=dt)<=0)say('');
  since+=dt;if(since>1.2)heat=Math.max(0,heat-dt*.5);you.flash-=dt;
  const duck=keys[0].d||keys[1].d;you.duck=clamp(you.duck+(duck?dt:-dt)*8,0,1);
  for(const f of you.fists){f.t+=dt;if(!f.done&&f.t>=OUT){f.done=true;land(f)}}
  // the head is on springs
  const o=foe,lim=(v,m)=>clamp(v,-m,m);
  o.vx+=(-o.x*150-o.vx*9)*dt;o.vy+=(-o.y*170-o.vy*11)*dt;o.vr+=(-o.r*150-o.vr*9)*dt;o.vz+=(-o.z*190-o.vz*13)*dt;
  o.x=lim(o.x+o.vx*dt,95);o.y=lim(o.y+o.vy*dt,90);o.r=lim(o.r+o.vr*dt,.5);o.z=lim(o.z+o.vz*dt,.2);o.hurt-=dt;
  if(o.down>0){
    o.down-=dt;
    if(o.down<=0){ // back up, patched
      o.down=0;say('');o.hp=HP;o.tape={};for(const k in o.dm){if(o.dm[k]>1.3)o.tape[k]=1;o.dm[k]*=.45}o.vy=-300;hud();say2(['Again!','Ding ding.','Lucky shot.','I am fine.'][Math.random()*4|0],1.4)}
    return;
  }
  talk.t-=dt;if((talk.next-=dt)<=0&&since>2&&talk.t<=0)say2(LINES.idle[Math.random()*LINES.idle.length|0],1.5);
  if(opt.back==='Yes'){
    if(o.wind>0){o.wind-=dt;
      if(o.wind<=0){o.wind=-.22;o.wait=2.2+Math.random()*2.6;
        if(you.duck>.5){say2('Stand still!',1);snd(700,1000,.12,'triangle',.08)}
        else{you.flash=.35;heat=0;if(!calm)shake=18;snd(110,40,.25,'square',.18);hud()}}}
    else{if(o.wind<0)o.wind=Math.min(0,o.wind+dt);if((o.wait-=dt)<=0){o.wind=.8;o.side=Math.random()<.5?-1:1;snd(300,600,.3,'triangle',.08)}}
  }
}

// ---------- drawing ----------
function gym(){
  let q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#5b2a20');q.addColorStop(1,'#93472d');g.fillStyle=q;g.fillRect(0,0,W,H);
  g.save();g.translate(ox,oy);g.scale(S,S);const n=Math.ceil(W/S/2/78)+1,m=Math.ceil(H/S/2/34)+3;
  for(let r=-m;r<=m;r++)for(let i=-n;i<=n;i++){const v=((i*7+r*13)%5+5)%5;if(v>2)continue;g.fillStyle=['#a3553a40','#3d181240','#c46f4a30'][v];g.fillRect(i*78+(r&1)*39+2,r*34+2,74,30)}
  // window, bags and ropes
  for(const s of [-1,1]){path(`M${s*430-90} -330H${s*430+90}V-120H${s*430-90}Z`,'#2b1410');for(let i=0;i<3;i++)for(let j=0;j<2;j++)path(`M${s*430-82+i*56} ${-322+j*102}h50v94h-50Z`,j?'#f3b562':'#ffd08a');
    const x=s*265;line(`M${x} -900V-190`,'#1f0f0c',6);path(`M${x-46} -178Q${x} -204 ${x+46} -178V66Q${x} 92 ${x-46} 66Z`,'#8f1f2b');path(`M${x+14} -194Q${x+34} -188 ${x+46} -178V66Q${x+34} 76 ${x+14} 82Z`,'#64131d');line(`M${x-46} -128Q${x} -114 ${x+46} -128M${x-46} 10Q${x} 24 ${x+46} 10`,'#f4ead8',7)}
  q=g.createRadialGradient(0,-60,60,0,-60,430);q.addColorStop(0,'#ffdf9e66');q.addColorStop(1,'#ffdf9e00');g.fillStyle=q;g.fillRect(-430,-490,860,860);
  for(const [y,c] of [[120,'#f4ead8'],[196,'#d3203a']]){line(`M-1400 ${y}Q0 ${y+16} 1400 ${y}`,c,15);line(`M-1400 ${y-4}Q0 ${y+12} 1400 ${y-4}`,'#ffffff50',3)}
  g.restore();
}
function blot(x,y,rx,ry,c,a){ // a soft patch of colour
  if(a<=0)return;g.save();g.translate(x,y);g.scale(1,ry/rx);const q=g.createRadialGradient(0,0,0,0,0,rx),h=v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0');
  q.addColorStop(0,c+h(a));q.addColorStop(.55,c+h(a*.75));q.addColorStop(1,c+'00');g.fillStyle=q;g.beginPath();g.arc(0,0,rx,0,TAU);g.fill();g.restore();
}
function hairBack(s,c,d,h){
  if(s===0){ell(0,-128,136,118,d);ell(-104,0,34,84,d);ell(104,0,34,84,d);ell(-6,-150,116,104,c)}
  if(s===1)for(let i=0;i<17;i++){const a=2.45+i*.275,w=Math.sin(clock*3+i)*1.5;ell(142*Math.cos(a)+foe.x*-.12,-38+132*Math.sin(a)+w,46,46,i%2?c:d)}
  if(s===2){path(`M-128 -60C-150 80 -150 180 -128 268H128C150 180 150 80 128 -60C110 -210 -110 -210 -128 -60Z`,d);line('M-124 40Q-132 150 -112 250M124 40Q132 150 112 250',h,7)}
  if(s===3){path('M-134 -40C-146 40 -142 84 -132 122Q-90 134 -70 112H70Q90 134 132 122C142 84 146 40 134 -40C116 -200 -116 -200 -134 -40Z',d)}
  if(s===4){ell(0,-196,58,52,c);line('M-34 -206Q-10 -236 22 -226',h,9);line('M-46 -160Q0 -146 46 -160','#ff4f93',16)}
  if(s===7){ell(0,-86,186,160,c);for(let i=0;i<22;i++){const a=i/22*TAU;ell(182*Math.cos(a),-86+156*Math.sin(a),24,24,c)}blot(-60,-170,90,60,h,.5)}
  if(s===8){path('M-126 -60C-152 40 -138 100 -156 172Q-120 190 -84 160L84 160Q120 190 156 172C138 100 152 40 126 -60C108 -200 -108 -200 -126 -60Z',d);line('M-134 20Q-146 90 -130 150M134 20Q146 90 130 150',h,7)}
}
function hairFront(s,c,d,h,cloth){
  const cap=(a,b)=>path(`M-113 -6C-132 -124 -82 -178 0 -178C82 -178 132 -124 113 -6C108 -48 100 -76 ${b} -${a}Q0 -${a+16} -${b} -${a}C-100 -76 -108 -48 -113 -6Z`,c);
  if(s===0){path('M-112 -8C-134 -120 -86 -172 0 -172C86 -172 134 -120 112 -8C106 -60 70 -84 40 -112C10 -84 -70 -80 -112 -8Z',c);ell(-20,-214,60,30,h,-.15);ell(-14,-206,66,32,c,-.15)}
  if(s===1)for(const [x,y,r] of [[-96,-66,34],[96,-66,34],[-72,-112,38],[72,-112,38],[-26,-132,40],[28,-134,40],[-112,-20,28],[112,-20,28],[-108,24,24],[108,24,24]]){ell(x,y,r,r,c);g.strokeStyle=h;g.lineWidth=5;g.lineCap='round';g.beginPath();g.arc(x,y,r*.6,2.6+x,5.4+x);g.stroke();g.beginPath();g.arc(x+2,y+2,r*.26,x,x+3.4);g.stroke()}
  if(s===2){path('M-118 60C-140 -110 -84 -176 0 -176C84 -176 140 -110 118 60C112 -30 84 -92 0 -136C-84 -92 -112 -30 -118 60Z',c);line('M-92 -96Q-60 -146 -8 -160M92 -96Q60 -146 24 -158',h,7)}
  if(s===3){path('M-120 80C-142 -110 -84 -178 0 -178C84 -178 142 -110 120 80C114 20 110 -30 100 -70H-100C-110 -30 -114 20 -120 80Z',c);line('M-80 -120Q0 -164 80 -120',h,8);for(const x of [-60,-24,14,52])line(`M${x} -78L${x*1.03} -108`,d,3)}
  if(s===4){cap(104,66);line('M-70 -132Q0 -168 70 -132',h,7);line('M-40 -108L-20 -164M40 -108L20 -164',d,3)}
  if(s===5){cap(96,82);path('M-104 -84C-128 -190 -20 -232 74 -204Q134 -188 118 -110Q96 -140 40 -122Q-40 -98 -104 -84Z',c);line('M-66 -150Q0 -204 84 -178',h,9);line('M-40 -122Q20 -164 96 -148',d,4)}
  if(s===6){path('M-113 -6C-132 -124 -82 -178 0 -178C82 -178 132 -124 113 -6L102 -64L78 -84L54 -72L26 -96L0 -76L-28 -98L-54 -74L-80 -86L-102 -62Z',c);line('M-72 -132Q0 -166 60 -140',h,7)}
  if(s===7)cap(92,86);
  if(s===8){path('M-116 40C-140 -110 -84 -176 0 -176C84 -176 140 -110 116 40C112 -40 96 -84 30 -104C-40 -98 -100 -60 -116 40Z',c);line('M-116 -92Q0 -140 116 -92',cloth,24);line('M-60 -150Q0 -176 60 -150',h,7)}
  if(s===9){ell(-112,-18,24,44,c);ell(112,-18,24,44,c);blot(-34,-122,46,24,'#ffffff',.6)}
}
function plaster(x,y,r){g.save();g.translate(x,y);g.rotate(r);g.fillStyle='#e9b98d';g.strokeStyle='#b98456';g.lineWidth=2;g.beginPath();g.roundRect(-30,-10,60,20,10);g.fill();g.stroke();g.fillStyle='#f7dcc0';g.fillRect(-11,-9,22,18);for(const a of [-22,-17,17,22])ell(a,-3,1.5,1.5,'#b98456'),ell(a,4,1.5,1.5,'#b98456');g.restore()}
function face(){
  const p=ps[1],C=CHARS[p.c],M=C.m,skin=C.skin,sk2=C.sk2,dm=foe.dm,hair=p.hc||C.hair,h=p.hc?mix(hair,'#ffffff',.4):C.hr2,hd=mix(hair,'#1a0614',.28),cl=p.oc||COL[1],cd=p.oc?mix(cl,'#1a0614',.3):DARK[1];
  const hurt=foe.hurt>0,ko=foe.down>0,sum=Object.values(dm).reduce((a,b)=>a+b,0),blood='#b3122a',purple='#5b1f63';
  // body stays behind while the head moves
  g.save();g.translate(foe.x*.3,foe.y*.15);
  path('M-52 100H52V214H-52Z',sk2);
  if(M){path('M-250 900C-250 250 -180 214 -60 194L0 260L60 194C180 214 250 250 250 900Z',cl);path('M-250 900C-250 250 -180 214 -60 194L-96 900Z',cd);path('M-60 190L0 262L60 190L74 236L30 900H-30L-74 236Z','#ffffff');path('M-16 252H16L10 276L24 900H-24L-10 276Z','#b3123f');line('M-60 192L-84 260L-34 900M60 192L84 260L34 900',cd,7)}
  else{path('M-215 900C-220 270 -160 214 -52 196Q0 236 52 196C160 214 220 270 215 900Z',skin);path('M-150 900C-160 330 -150 280 -118 216L-86 208Q-60 290 0 296Q60 290 86 208L118 216C150 280 160 330 150 900Z',cl);path('M-150 900C-160 330 -150 280 -118 216L-86 208Q-74 260 -50 280L-60 900Z',cd);for(let i=-3;i<4;i++)ell(i*21,226-Math.abs(i)*9,9,9,'#fff')}
  g.restore();
  g.save();g.translate(foe.x,foe.y);g.rotate(foe.r);const z=1-foe.z*.5;g.scale(z,z);
  hairBack(p.hs,hair,hd,h);
  // ears, head and shading
  for(const s of [-1,1]){ell(s*110,-4,21,32,sk2);ell(s*108,-4,13,21,mix(skin,sk2,.4));if(!M){ell(s*116,38,8,13,'#ffe27a')}}
  const head=new Path2D(M?'M-108 -30C-112 -130 -60 -166 0 -166C60 -166 112 -130 108 -30C108 40 98 86 62 124Q34 148 0 148Q-34 148 -62 124C-98 86 -108 40 -108 -30Z':'M-106 -30C-110 -130 -60 -164 0 -164C60 -164 110 -130 106 -30C106 34 88 82 48 122Q24 146 0 146Q-24 146 -48 122C-88 82 -106 34 -106 -30Z');
  g.fillStyle=skin;g.fill(head);g.save();g.clip(head);
  blot(118,20,90,190,sk2,.9);blot(0,170,130,50,sk2,.9);blot(-40,-70,90,70,'#ffffff',.18);
  if(!M||sum>1)for(const s of [-1,1])blot(s*64,46,34,24,'#e2556a',.35);
  // bruises
  for(const [k,s] of [['cheekL',-1],['cheekR',1]]){const v=dm[k];blot(s*64,44,40+v*9,32+v*8,'#d3213c',Math.min(.75,v*.4));blot(s*66,48,26+v*9,20+v*8,purple,Math.max(0,v-.8)*.38);if(v>1.6)line(`M${s*50} 34L${s*74} 42M${s*54} 46L${s*76} 53M${s*56} 58L${s*70} 62`,'#9c1c30',3)}
  for(const [k,s] of [['eyeL',-1],['eyeR',1]]){const v=dm[k];blot(s*46,-14,36+v*9,32+v*8,'#c22a4a',Math.min(.6,v*.35));blot(s*46,-12,32+v*10,28+v*8,purple,Math.min(.92,v*.42));if(v>1.4)blot(s*58,14,28,14,'#8a8a2a',.35)}
  {const v=dm.brow;blot(8,-94,26+v*8,20+v*6,'#d3213c',Math.min(.7,v*.4));if(v>1){blot(8,-98,20+v*6,16+v*5,'#ffffff',.25);line('M-6 -100L22 -92','#9c1c30',4)}if(v>2)line('M20 -92Q26 -80 24 -66',blood,5)}
  blot(0,92,46+dm.mouth*6,30+dm.mouth*5,'#c22a4a',Math.min(.6,dm.mouth*.28));
  g.restore();
  // beard under the mouth
  if(p.c===5)path('M-106 0C-104 70 -84 118 -56 136Q0 160 56 136C84 118 104 70 106 0Q92 50 60 60Q30 48 0 58Q-30 48 -60 60Q-92 50 -106 0Z',hair);
  if(p.c===6){path('M-108 -6C-116 90 -92 180 0 206C92 180 116 90 108 -6Q94 48 60 60Q30 46 0 58Q-30 46 -60 60Q-94 48 -108 -6Z',hair);line('M-50 120Q-40 156 -20 176M50 120Q40 156 20 176M0 130V180',h,6)}
  // nose
  const nv=dm.nose,ns=1+nv*.13;g.save();g.translate(0,30);g.scale(ns,ns);line('M-6 -44Q-14 -10 -17 0',sk2,6);ell(0,4,25,18,skin);blot(0,2,27,22,'#d3213c',Math.min(.85,nv*.4));ell(-9,-3,7,5,'#ffffff40');ell(-11,13,6,4,mix(sk2,'#2a0312',.6));ell(11,13,6,4,mix(sk2,'#2a0312',.6));g.restore();
  // mouth
  const mv=dm.mouth,my=88,lip=M?mix(sk2,'#8f2a3a',.4):'#cf1746',mw=38+mv*3;
  if(p.c===5||p.c===6)ell(0,my,54,24,mix(skin,sk2,.3));
  if(hurt||ko){ell(0,my+4,30,ko?20:27,lip);ell(0,my+4,23,ko?13:20,'#3a0713');ell(0,my+16,15,8,'#d8506a');for(let i=0;i<4;i++)if(!(i===1&&foe.tooth>0||i===2&&foe.tooth>1))path(`M${-19+i*10} ${my-12}h9v9h-9Z`,'#fffdf0')}
  else if(sum<2.5){path(`M${-mw} ${my-6}Q0 ${my+8} ${mw} ${my-10}Q${mw-6} ${my+30} 0 ${my+28}Q${-mw+8} ${my+26} ${-mw} ${my-6}Z`,lip);path(`M${-mw+9} ${my-1}Q0 ${my+10} ${mw-9} ${my-4}Q${mw-14} ${my+18} 0 ${my+18}Q${-mw+15} ${my+16} ${-mw+9} ${my-1}Z`,'#fffdf0');if(foe.tooth)path(`M-9 ${my+5}h11v13h-11Z`,'#3a0713')}
  else{const w=sum>6?7:0;line(`M${-mw} ${my+6}Q${-mw/2} ${my-6-w} 0 ${my+4}T${mw} ${my+4}`,'#4a0a18',15+mv*2);line(`M${-mw} ${my+5}Q${-mw/2} ${my-7-w} 0 ${my+3}T${mw} ${my+3}`,lip,9+mv*2);line(`M${-mw+4} ${my+5}Q${-mw/2} ${my-6-w} 0 ${my+3}T${mw-4} ${my+3}`,'#4a0a18',3)}
  if(mv>1.3)line(`M${mw-12} ${my+10}q3 ${8+mv*4} -1 ${12+mv*6}`,blood,5);
  if(nv>1){const l=Math.min(34,8+(nv-1)*22);line(`M-11 47q-3 ${l*.5} 1 ${l}`,blood,6);if(nv>2)line(`M11 47q4 ${l*.4} 0 ${l*.7}`,blood,6)}
  if(p.c===7||p.c===9){path('M0 62C-14 50 -50 54 -62 78C-40 76 -20 82 0 74C20 82 40 76 62 78C50 54 14 50 0 62Z',hair)}
  if(p.c===7)ell(0,128,16,13,hair);
  // eyes
  const look=clamp(foe.vx*-.004,-6,6);
  for(const [k,s] of [['eyeL',-1],['eyeR',1]]){
    const v=dm[k],x=s*46,y=-18;
    if(ko)line(`M${x-14} ${y-14}L${x+14} ${y+14}M${x+14} ${y-14}L${x-14} ${y+14}`,'#2a0312',8);
    else if(hurt)line(`M${x-s*-20} ${y-13}L${x+s*-10} ${y}L${x-s*-20} ${y+13}`,'#2a0312',8);
    else{
      ell(x,y,25,21,'#fffdf8');if(v>1.2)blot(x,y,25,21,'#e2556a',.45);ell(x+look,y+2,12,13,mix(sk2,'#2a1408',.6));ell(x+look,y+2,6.5,7.5,'#120608');ell(x+look-4,y-3,3.6,3.6,'#fff');
      const lid=clamp(.2+v*.27,.2,.95),lc=v>.6?mix(skin,purple,Math.min(.7,v*.3)):mix(skin,sk2,.35);
      g.save();g.beginPath();g.ellipse(x,y,27,23,0,0,TAU);g.clip();g.fillStyle=lc;g.fillRect(x-28,y-24,56,46*lid);if(v>1)g.fillRect(x-28,y+23-9*v,56,30);g.restore();
      line(`M${x-26} ${y-22+46*lid+4}Q${x} ${y-24+46*lid+(lid>.6?6:-6)} ${x+26} ${y-22+46*lid+4}`,'#2a0312',5);
      if(!M)line(`M${x+s*24} ${y-4}L${x+s*36} ${y-13}M${x+s*22} ${y-11}L${x+s*31} ${y-22}`,'#2a0312',4);
    }
    const by=y-40+(hurt?8:0),bt=sum>4?-7:6;line(`M${x-s*24} ${by+bt}Q${x} ${by-9} ${x+s*28} ${by+(sum>4?6:0)}`,p.c===4||p.c===9?hd:mix(hd,'#120608',.3),M?12:7);
  }
  if(p.c===4||p.c===9){for(const s of [-1,1]){g.strokeStyle='#2a0312';g.lineWidth=6;g.beginPath();g.arc(s*46,-16,35,0,TAU);g.stroke();if(dm[s<0?'eyeL':'eyeR']>1.3)line(`M${s*46-20} -34L${s*46} -14L${s*46-6} 2M${s*46} -14L${s*46+22} -24`,'#ffffffd0',2.5)}line('M-12 -20Q0 -28 12 -20M-81 -20L-108 -26M81 -20L108 -26','#2a0312',6)}
  hairFront(p.hs,hair,hd,h,cl);
  for(const k in foe.tape){const [x,y]=SPOTS[k];plaster(x+(k==='eyeL'?-16:k==='eyeR'?16:0),y+(k[0]==='e'?-38:k==='nose'?-14:k==='mouth'?42:0),k==='nose'?0:x<0?-.4:.4)}
  g.restore();
}
function glove(x,y,s,rot,side,c,d){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(rot);
  path('M-46 48H46L52 128H-52Z','#fff');path('M-48 74H48L50 98H-50Z',d);path('M18 48H46L52 128H26Z','#1a061422');
  path('M-66 26C-84 -34 -64 -92 0 -94C64 -92 84 -34 66 26Q50 62 0 62Q-50 62 -66 26Z',c);path('M20 -92C70 -80 82 -30 66 26Q50 62 0 62Q58 30 44 -30Q38 -72 20 -92Z',d);
  blot(-24,-56,34,24,'#ffffff',.6);line('M-34 -20Q0 -34 36 -18',d,5);line('M-28 40Q0 48 28 40',d,4);
  path(`M${-side*40} 34C${-side*86} 30 ${-side*92} -30 ${-side*66} -44C${-side*44} -48 ${-side*44} -8 ${-side*34} 10Z`,mix(c,'#ffffff',.12));line(`M${-side*42} 20Q${-side*60} -4 ${-side*58} -34`,d,4);
  g.restore();
}
function fists(){
  const bottom=(H-oy)/S,left=-ox/S,c=COL[0],d=DARK[0];
  for(const f of [...you.fists].sort((a,b)=>b.t-a.t)){
    const s=f.s,sway=calm?0:Math.sin(clock*2.4+s)*6,rx=s*Math.min(176,-left-70)*(1-you.duck*.35),ry=Math.min(236,bottom-64)-you.duck*110+sway;
    let e=f.t<OUT?f.t/OUT:Math.max(0,1-(f.t-OUT)/BACK);e=e*e*(3-2*e);
    const x=rx+(f.x-rx)*e,y=ry+(f.y+(f.up?26:0)-ry)*e-(f.up?0:Math.sin(e*Math.PI)*20),z=1.12-.42*e,rot=-s*.16*(1-e)+(f.up?s*.1*e:-s*.35*e);
    line(`M${s*(f.up?120:250)} ${bottom+90}L${x+Math.sin(-rot)*70*z} ${y+100*z}`,ps[0].oc||c,78*z);line(`M${s*(f.up?120:250)+20} ${bottom+90}L${x+Math.sin(-rot)*70*z+20*z} ${y+100*z}`,d,26*z);
    glove(x,y,z,rot,s,c,d);
  }
}
function bubble(){
  if(talk.t<=0||foe.down>0)return;g.save();g.translate(150,-196);g.globalAlpha=Math.min(1,talk.t*5);g.font='700 25px Outfit,system-ui,sans-serif';g.textAlign='center';const w=g.measureText(talk.s).width+40;
  path('M-10 18L-52 56L20 26Z','#fff');g.fillStyle='#fff';g.beginPath();g.roundRect(-30,-26,w,54,22);g.fill();g.fillStyle='#3a1510';g.fillText(talk.s,-30+w/2,10);g.restore();
}
addGame({
  id:'stress-boxing',name:'Stress boxing',solo:true,bare:true,color:'#b5521b',
  blurb:'One player. Your gloves, one cheeky face, no losing. Let it out.',
  how:'Choose who you want to box, then hit as much as you like. You can also click or tap where you want to punch. Quick hits in a row get stronger.',
  options:{back:['Hits back',['No','Yes']]},
  keys:['','<kbd>←</kbd> or <kbd>A</kbd> left hand &nbsp;<kbd>→</kbd> or <kbd>D</kbd> right hand<br><kbd>↑</kbd> or <kbd>W</kbd> uppercut &nbsp;<kbd>↓</kbd> or <kbd>S</kbd> duck<br><kbd>Space</kbd> fresh face'],
  cast:[{c:0,w:0},{c:6,w:0}],extra:['Fresh face',cleanUp],
  layout(){S=Math.min(W/600,H/640);ox=W/2;oy=H*.5+4*S},
  start(){begin()},step,
  key(i,k){
    if(k==='l')swing(0,...aim(['eyeL','cheekL','cheekL','nose','brow']));
    if(k==='r')swing(1,...aim(['eyeR','cheekR','cheekR','nose','brow']));
    if(k==='u')swing(you.next,...aim(['mouth','mouth','nose']),true);
    if(k==='x')cleanUp();
  },
  point(x,y){const u=(x-ox)/S,v=(y-oy)/S;let i=Math.abs(u)<24?you.next:u<0?0:1;if(you.fists[i].t<OUT+BACK*.55)i=1-i;swing(i,u,v)},
  state:()=>({you,foe}),
  names:()=>['You',who(1)],
  hud(){return [{on:Math.round(heat*10),max:10,text:hits+(hits===1?' hit':' hits')},{on:Math.ceil(foe.hp/10),max:10,text:kos+' KO'}]},
  demo(){begin();say('');ready=0;Object.assign(foe,{x:26,y:-8,r:.14,hurt:.2});Object.assign(foe.dm,{eyeL:1.7,cheekR:1.2,nose:1.3});Object.assign(you.fists[0],{t:OUT,x:-50,y:36})},
  draw(){
    gym();g.save();g.translate(ox,oy);g.scale(S,S);
    const sway=foe.down>0||calm||mode!=='play'?0:Math.sin(clock*1.7)*10;
    g.save();g.translate(sway,-you.duck*120);
    if(foe.down>0){const t=2.9-foe.down,fall=t<.55?(t/.55)**2:foe.down<.4?foe.down/.4:1;g.translate(0,fall*680);g.rotate(fall*.35)}
    face();
    if(foe.down<=0&&foe.wind!==0&&opt.back==='Yes'){const w=foe.wind>0?1-foe.wind/.8:1,out=foe.wind<0,s=foe.side; // the other glove
      if(!out){glove(s*(150+w*40),150-w*110,.62+w*.1,s*.3,-s,'#e8384f','#a81f33');g.font='400 74px Shrikhand,Georgia,serif';g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#d3203a';g.lineWidth=12;g.lineJoin='round';g.strokeText('!',s*200,-90);g.fillText('!',s*200,-90)}
      else glove(s*30,60-you.duck*190,2.5,0,-s,'#e8384f','#a81f33')}
    bubble();g.restore();
    if(foe.down>0&&foe.down<2.4&&foe.down>.4)stars.forEach(a=>{const u=a+clock*2.4,x=Math.cos(u)*150,y=70+Math.sin(u)*36;path(Array.from({length:10},(_,i)=>{const r=i%2?9:21,b=i/10*TAU-Math.PI/2;return `${i?'L':'M'}${x+Math.cos(b)*r} ${y+Math.sin(b)*r}`}).join('')+'Z','#ffd34d')});
    drawBits();fists();g.restore();
    if(you.flash>0){g.fillStyle=`rgba(211,32,58,${you.flash*1.3})`;g.fillRect(0,0,W,H)}
    if(heat>.45&&mode==='play'&&foe.down<=0){g.save();g.translate(ox,oy);g.scale(S,S);g.font='400 40px Shrikhand,Georgia,serif';g.textAlign='center';g.lineJoin='round';g.strokeStyle='#4a1a0c';g.lineWidth=9;g.fillStyle='#ffd34d';const t=heat>=1?'On fire!':'Combo!';g.strokeText(t,-205,-150);g.fillText(t,-205,-150);g.restore()}
  }});
}
