// Shared by every game: characters, saving, the pick screen, keys, sound and the main loop.
// A game is one file that calls addGame({...}). See README.md for what it must provide.
const $=i=>document.getElementById(i),cv=$('c'),TAU=Math.PI*2;
let g=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL=['#2fd3c6','#ffc93c'],DARK=['#14958f','#d98f12'];
const MAP=[{KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d',Space:'x'},{ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',Enter:'x',NumpadEnter:'x'}];
let W=0,H=0,S=1,ox=0,oy=0,mode='hub',bot=false,wins=[0,0],ps=[],bits=[],shake=0,clock=0,muted=false,ac,shownAt=0,G=null;
const keys=[{},{}],GAMES=[],addGame=q=>GAMES.push(q);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');

// ---------- characters and weapons ----------
const CHARS=[
 {n:'Midnight',skin:'#8f5636',sk2:'#734227',hair:'#1c0f1f',hr2:'#43264d'},
 {n:'Ginger',skin:'#f0b98d',sk2:'#d99768',hair:'#d9521c',hr2:'#ff9a52'},
 {n:'Blondie',skin:'#f6cfae',sk2:'#dba982',hair:'#f3d36b',hr2:'#fff0b0'},
 {n:'Violet',skin:'#c98d5b',sk2:'#a86f42',hair:'#5b34c4',hr2:'#9a78f5'},
 {n:'Granny',skin:'#efc3a4',sk2:'#d09f80',hair:'#c9d1da',hr2:'#ffffff'},
 {n:'Duke',m:1,skin:'#d9a273',sk2:'#b98253',hair:'#21141c',hr2:'#4a3340'},
 {n:'Rusty',m:1,skin:'#f3c09a',sk2:'#d99c74',hair:'#c2461a',hr2:'#ee8443'},
 {n:'Ace',m:1,skin:'#7a4629',sk2:'#5f341d',hair:'#1b1016',hr2:'#46303a'},
 {n:'Sunny',m:1,skin:'#eebb8c',sk2:'#d0986a',hair:'#eec250',hr2:'#ffe9a0'},
 {n:'Grandpa',m:1,skin:'#efc5a8',sk2:'#d2a284',hair:'#dfe5ea',hr2:'#ffffff'}];

const HAIRS=['Beehive','Curls','Long','Bob','Bun','Quiff','Short','Afro','Surfer','Bald on top'];
const HAIRCOL=[['Black','#1c0f1f'],['Brown','#6b3a20'],['Ginger','#d9521c'],['Blond','#f3d36b'],['Silver','#dfe5ea'],['Purple','#5b34c4'],['Pink','#ff5fa8'],['Blue','#1f9fe0']];
const CLOTHCOL=[['Red','#e8384f'],['Pink','#ff7ab0'],['Purple','#7a3bd1'],['Blue','#2f6fe0'],['Green','#3aa655'],['Orange','#f0802b'],['Cream','#f4ead8'],['Black','#33283c']];
// ang, sp, grav change the flight. push: knockback. slow: seconds. bounce, roll: what it does on the floor
// dmg: out of 10 health. charge: seconds to full power. reload: seconds between throws. r: size. splash: burst reach
const WEAP=[
 {n:'High heel',dmg:2,charge:.85,reload:.3,r:13,note:'A bit of everything.'},
 {n:'Handbag',dmg:3,charge:1.2,reload:.8,r:20,note:'Big and heavy, but slow.'},
 {n:'Lipstick',dmg:1,charge:.5,reload:.08,r:10,note:'Very fast, light hits.'},
 {n:'Perfume',dmg:2,charge:1,reload:.6,r:13,splash:85,note:'Bursts on the floor, so near misses hurt.'},
 {n:'Sneaker',dmg:2,charge:.7,reload:.35,r:13,ang:.58,note:'Flies low and fast.'},
 {n:'Frying pan',dmg:3,charge:1.05,reload:.9,r:17,push:2,note:'Knocks people a long way back.'},
 {n:'Cake',dmg:1,charge:.8,reload:.5,r:16,splash:75,slow:2.5,note:'Sticky. Slows down whoever it splats.'},
 {n:'Rubber chicken',dmg:2,charge:.85,reload:.5,r:14,bounce:2,note:'Bounces along the floor.'},
 {n:'Hat',dmg:2,charge:.8,reload:.45,r:18,sp:.74,grav:.55,note:'Floats over slowly and is hard to judge.'},
 {n:'Bowling ball',dmg:3,charge:1.35,reload:1.1,r:16,roll:1,note:'Slow to throw, but keeps rolling.'}];

const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():'';
// c character, w weapon, hs hairstyle, hc hair colour, oc clothes colour ('' keeps the original)
const tidy=q=>({c:q.c,w:q.w,hs:HAIRS[q.hs]?q.hs:q.c,hc:hex(q.hc),oc:hex(q.oc),n:typeof q.n==='string'?q.n.slice(0,14):'',id:typeof q.id==='string'?q.id:''});
const okPick=v=>Array.isArray(v)&&v.length===2&&v.every(q=>CHARS[q?.c]&&WEAP[q?.w]);
let pick=[{c:0,w:0},{c:5,w:4}].map(tidy),used=pick;
try{const v=JSON.parse(localStorage.getItem('heel-picks'));if(okPick(v))pick=v.map(tidy)}catch(e){}

// Choices a game offers on its pick screen, such as the number of pucks
const opt={pucks:1,speed:'Normal',back:'No'};
try{const v=JSON.parse(localStorage.getItem('game-options'));if([1,2].includes(v?.pucks))opt.pucks=v.pucks;if(['Slow','Normal','Fast','Crazy'].includes(v?.speed))opt.speed=v.speed;if(v?.back==='Yes')opt.back='Yes'}catch(e){}
function options(){
  $('opts').replaceChildren(...Object.entries(G.options||{}).map(([k,[label,list]])=>{const d=document.createElement('div');d.append(label);
    for(const v of list){const b=document.createElement('button');b.textContent=v;b.setAttribute('aria-label',label+': '+v);b.setAttribute('aria-pressed',opt[k]===v);
      b.onclick=()=>{opt[k]=v;options();[...$('opts').querySelectorAll('button')].find(q=>q.getAttribute('aria-label')===label+': '+v)?.focus();try{localStorage.setItem('game-options',JSON.stringify(opt))}catch(e){}};d.append(b)}return d}));
}

// Saved characters: a copy in this browser, plus the shared list when the page runs on Claude
const good=q=>q&&typeof q.id==='string'&&/^[a-z0-9]{4,20}$/.test(q.id)&&typeof q.n==='string'&&CHARS[q.c]&&WEAP[q.w];
let saved=[],db=null;
try{const v=JSON.parse(localStorage.getItem('heel-saved'));if(Array.isArray(v))saved=v.filter(good).map(q=>({...tidy(q),s:q.s}))}catch(e){}
const keep=()=>{try{localStorage.setItem('heel-saved',JSON.stringify(saved));localStorage.setItem('heel-picks',JSON.stringify(pick))}catch(e){}};
async function push(q){if(!db)return;try{await db.doc('fighters/'+q.id).set(tidy(q));q.s=1;keep()}catch(e){}}
async function link(){
  try{
    db=await window.claude?.use?.('db');if(!db)return;
    db.collection('fighters').onSnapshot(sn=>{
      if(sn.metadata?.fromCache)return;
      const far=sn.docs.map(d=>d.data()).filter(good).map(q=>({...tidy(q),s:1}));
      const mine=saved.filter(q=>!q.s),left=mine.filter(q=>!q.t);
      saved=[...far.filter(q=>!mine.some(m=>m.id===q.id)),...mine];
      pick.forEach(q=>{if(q.id&&!saved.some(v=>v.id===q.id))q.id=''});keep();picks();
      left.forEach(q=>{q.t=1;push(q)});
    },()=>{});
  }catch(e){db=null}
}
const base=q=>q.n.trim()||CHARS[q.c].n;
function who(i){const a=base(used[i]);return i&&bot?a+' (computer)':a===base(used[1-i])?a+(i?' (gold)':' (teal)'):a}
const player=(i,more)=>({i,...used[i],x:0,y:0,vx:0,vy:0,dir:i?-1:1,hp:1,ch:-1,load:0,arm:0,inv:0,slow:0,tag:0,boot:false,fall:0,walk:0,...more});

// ---------- sound and match flow ----------
function snd(f,to,len,type='sine',v=.14){
  if(muted||!ac)return;const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+len);
  a.gain.setValueAtTime(v,n);a.gain.exponentialRampToValueAtTime(.001,n+len);o.connect(a).connect(ac.destination);o.start();o.stop(n+len);
}

const say=t=>$('msg').textContent=t;
function hud(){G.hud().forEach((h,i)=>{$('h'+i).style.gridTemplateColumns=`repeat(${h.max},1fr)`;$('h'+i).innerHTML=Array.from({length:h.max},(_,k)=>`<i class="${k<h.on?'on':''}"></i>`).join('');$('w'+i).textContent=h.text;$('n'+i).textContent=G.names?G.names()[i]:who(i)})}
const clearKeys=()=>keys.forEach(k=>{for(const n in k)k[n]=false});
function start(b){
  bot=b;used=pick.map(q=>({...q}));wins=[0,0];bits=[];clearKeys();
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  document.activeElement?.blur();focus();$('panel').hidden=true;mode='play';G.start();hud();
}
function show(a,b){$('ttl').textContent=a;$('sub').textContent=b;$('go').hidden=mode!=='pause';shownAt=clock;$('panel').hidden=false;$('panel').scrollTop=0}
function matchOver(i){mode='over';say('');snd(440,1320,.6,'triangle');hud();show(who(i)+' wins',`${wins[0]} to ${wins[1]}. Press R for a rematch.`)}
function pause(){
  if(mode==='play'){mode='pause';clearKeys();ps.forEach(p=>p.ch=-1);show('Paused','Press P to carry on. New picks count from the next match.')}
  else if(mode==='pause'){mode='play';$('panel').hidden=true;document.activeElement?.blur()}
}
function mute(){muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted)}

// ---------- start page and routing: #heel-fight, #air-hockey, #boxing, #stress-boxing ----------
function route(){
  const q=GAMES.find(v=>'#'+v.id===location.hash)||null;
  if(q===G&&mode!=='hub')return;
  G=q;clearKeys();bits=[];say('');document.body.dataset.game=q?q.id:'';
  $('hub').hidden=!!q;$('stage').hidden=!q;
  if(!q){mode='hub';document.title='Game night';posters();return}
  mode='menu';bot=false;wins=[0,0];used=pick.map(q=>({...q}));document.title=q.name;
  $('keys0').innerHTML=q.keys[0];$('keys1').innerHTML=q.keys[1];
  [0,1].forEach(i=>{$('tw'+i).hidden=!q.weapons;if(!q.weapons&&tab[i]==='w')tab[i]='h'});
  // a game for one player shows one character to pick: the opponent
  $('side0').hidden=!!q.solo;$('bot').hidden=!!q.solo;$('two').textContent=q.solo?'Start':'Two players';$('touch').style.display=q.solo?'none':'';
  $('extra').hidden=!q.extra;if(q.extra)$('extra').textContent=q.extra[0];
  size();G.start();say('');hud();picks();options();show(q.name,q.how);
}
function posters(){
  if(mode!=='hub')return;const keepIt=[g,W,H,S,ox,oy,ps,used,G];
  GAMES.forEach(q=>{const c=$('po-'+q.id),d=Math.min(devicePixelRatio||1,2);W=c.clientWidth;H=c.clientHeight;if(!W)return;c.width=W*d;c.height=H*d;g=c.getContext('2d');g.scale(d,d);
    G=q;used=q.cast.map(tidy);q.layout();q.demo();q.draw()});
  [g,W,H,S,ox,oy,ps,used,G]=keepIt;
}
function size(){
  if(mode==='hub')return posters();
  const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);G.layout();
}
addEventListener('resize',size);addEventListener('hashchange',route);

// ---------- pick screen ----------
const tab=['h','h'];
function look(i,v){Object.assign(pick[i],v);picks();keep();snd(600,800,.06,'triangle',.08)}
function choose(i,k,v){
  const n={c:CHARS,w:WEAP,hs:HAIRS}[k].length;v=(v+n)%n;
  look(i,k==='c'?{c:v,hs:v,hc:''}:{[k]:v});
}
const FIELDS=['c','w','hs','hc','oc'];
function picks(){pick.forEach((q,i)=>{
  const own=saved.find(v=>v.id===q.id),m=!!CHARS[q.c].m,sel=$('sv'+i),nm=$('nm'+i),press=(b,on)=>b.setAttribute('aria-pressed',on);
  sel.replaceChildren(new Option(saved.length?'New character':'No saved characters yet',''),...saved.map(v=>new Option(v.n,v.id)));sel.value=own?q.id:'';
  nm.placeholder=CHARS[q.c].n;if(nm.value!==q.n)nm.value=q.n;
  press($('fe'+i),!m);press($('ma'+i),m);
  for(const t of ['w','h','o']){press($('t'+t+i),tab[i]===t);$('p'+t+i).hidden=tab[i]!==t}
  $('wn'+i).textContent=WEAP[q.w].n+'. '+WEAP[q.w].note;[...$('wp'+i).children].forEach((b,k)=>press(b,k===q.w));
  $('hn'+i).textContent=HAIRS[q.hs];
  for(const f of ['hc','oc']){const list=[...$(f+i).querySelectorAll('button')];list.forEach(b=>press(b,b.value===q[f]));$(f+i).querySelector('input').value=q[f]||(f==='hc'?CHARS[q.c].hair:COL[i]);list[0].style.background=f==='hc'?CHARS[q.c].hair:COL[i];
    $(f+i).lastChild.classList.toggle('sel',!!q[f]&&!list.some(b=>b.value===q[f]))}
  $('sa'+i).textContent=own?'Update':'Save';$('sa'+i).disabled=!!own&&FIELDS.every(f=>own[f]===q[f])&&own.n===base(q);$('de'+i).hidden=!own;
})}
function save(i){
  const q=pick[i],old=saved.find(v=>v.id===q.id);q.n=base(q);if(!old)q.id=Math.random().toString(36).slice(2,12).padEnd(6,'0');
  const v={...tidy(q),t:1};if(old)saved[saved.indexOf(old)]=v;else saved.push(v);
  keep();picks();push(v);snd(600,1200,.15,'triangle');
}
pick.forEach((_,i)=>{
  $('pv'+i).onclick=()=>choose(i,'c',pick[i].c-1);$('nx'+i).onclick=()=>choose(i,'c',pick[i].c+1);
  $('hp'+i).onclick=()=>choose(i,'hs',pick[i].hs-1);$('hx'+i).onclick=()=>choose(i,'hs',pick[i].hs+1);
  $('fe'+i).onclick=()=>CHARS[pick[i].c].m&&choose(i,'c',0);$('ma'+i).onclick=()=>CHARS[pick[i].c].m||choose(i,'c',5);
  for(const t of ['w','h','o'])$('t'+t+i).onclick=()=>{tab[i]=t;picks()};
  WEAP.forEach((w,k)=>{const b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=80;b.append(c);b.id=`wp${i}-${k}`;b.title=w.n;b.setAttribute('aria-label',w.n);b.onclick=()=>choose(i,'w',k);$('wp'+i).append(b)});
  for(const [f,list] of [['hc',HAIRCOL],['oc',CLOTHCOL]]){
    for(const [n,v] of [['Original',''],...list]){const b=document.createElement('button');b.value=v;b.title=n;b.setAttribute('aria-label',n);if(v)b.style.background=v;b.onclick=()=>look(i,{[f]:v});$(f+i).append(b)}
    const l=document.createElement('label'),c=document.createElement('input');c.type='color';c.id=f+'x'+i;l.title='Any colour';l.append(c,'Any');c.setAttribute('aria-label','Any colour');
    c.oninput=()=>look(i,{[f]:hex(c.value)});$(f+i).append(l);
  }
  $('nm'+i).oninput=e=>{pick[i].n=e.target.value;picks();keep()};
  $('nm'+i).onkeydown=e=>{if(e.key==='Enter'){if(!$('sa'+i).disabled)save(i);e.target.blur()}};
  $('sa'+i).onclick=()=>save(i);
  $('sv'+i).onchange=e=>{const v=saved.find(q=>q.id===e.target.value);pick[i]=v?tidy(v):{...pick[i],n:'',id:''};picks();keep();e.target.blur()};
  $('de'+i).onclick=()=>{const id=pick[i].id;saved=saved.filter(q=>q.id!==id);pick.forEach(q=>{if(q.id===id)q.id=''});keep();picks();try{db?.doc('fighters/'+id).delete()?.catch?.(()=>{})}catch(e){}};
});

// ---------- keys ----------
$('two').onclick=()=>start(false);$('bot').onclick=()=>start(true);$('go').onclick=pause;
$('extra').onclick=e=>{e.currentTarget.blur();if(mode==='play')G.extra[1]()};
cv.addEventListener('pointerdown',e=>{if(mode==='play'&&G.point){e.preventDefault();const r=cv.getBoundingClientRect();G.point(e.clientX-r.left,e.clientY-r.top)}});
$('pause').onclick=e=>{e.currentTarget.blur();pause()};$('mute').onclick=e=>{e.currentTarget.blur();mute()};
addEventListener('blur',()=>{if(mode==='play')pause()});
addEventListener('keydown',e=>{
  if(mode==='hub'||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.('input,select'))return;
  if(!e.repeat){
    if(e.code==='KeyP'||e.code==='Escape')return pause();
    if(e.code==='KeyM')return mute();
    if(e.code==='KeyR'&&mode==='over')return start(bot);
  }
  MAP.forEach((m,i)=>{
    const k=m[e.code];if(!k)return;
    if(mode!=='play'){ // on the pick screen: left and right change character, up and down change weapon or hair
      if(k==='x'||G.solo&&!i)return;e.preventDefault();if(e.repeat||clock-shownAt<.8)return;
      if(k==='l'||k==='r')choose(i,'c',pick[i].c+(k==='r'?1:-1));else{const f=G.weapons?'w':'hs';choose(i,f,pick[i][f]+(k==='u'?1:-1))}
      return}
    e.preventDefault();if(i&&bot||e.repeat)return;keys[i][k]=true;G.key?.(i,k);
  });
});
addEventListener('keyup',e=>MAP.forEach((m,i)=>{if(m[e.code]&&!(i&&bot))keys[i][m[e.code]]=false}));

// ---------- drawing ----------
function ell(x,y,a,b,c,r=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,TAU);g.fill()}
function path(d,c){g.fillStyle=c;g.fill(new Path2D(d))}
function line(d,c,w){g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(d))}

function burst(x,y,n,c){if(calm)n=Math.min(n,5);for(let i=0;i<n;i++){const a=Math.random()*TAU,v=80+Math.random()*220;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,l:.7,c:i%3?c:'#fff',r:3+Math.random()*4})}}

function drawBits(){for(const b of bits){g.globalAlpha=Math.max(0,b.l/.7);ell(b.x,b.y,b.r,b.r,b.c)}g.globalAlpha=1}
const HEEL='M-17-13C-10-15-5-9 0-3C6 3 13 3 21 6Q25 10 19 11L7 11C-2 11-6 3-11 2L-13 12L-17 12Z';
const BOOT='M-16-34L6-34L5-4C10 2 22 2 27 9L27 14L4 14C-2 14-4 6-8 5L-10 15L-17 15Z';
function shoe(c,d,boot){
  if(boot){path(BOOT,'#ff4f93');path('M-16-34L6-34L6-26L-16-26Z','#fff');line('M-9-20L-9-2','#ffb3d0',4)}
  else{path(HEEL,c);path('M7 11C-2 11-6 3-11 2L-13 12L-17 12L-16 2C-8-2-4 7 8 8L20 8Q22 11 19 11Z',d);line('M-10-9Q-4-4 0 0','#ffffffb0',2.5)}
}
function item(o,w,boot){
  const c=COL[o],d=DARK[o];
  if(boot||!w)return shoe(c,d,boot);
  if(w===1){line('M-10-6C-10-28 10-28 10-6','#fff',4);path('M-17-7H17L21 16Q0 21-21 16Z',c);path('M7-7H17L21 16Q15 18 9 18.500Z',d);path('M-17-7H17L15 3Q0 9-15 3Z',d);ell(0,5,4,4,'#fff')}
  if(w===2){path('M-18-6H1V6H-18Z','#2a0312');path('M-18-6H1V-2H-18Z','#6d3a4c');path('M1-5H7V5H1Z','#fff');path('M7-4H14Q20-3 20 4H7Z',c);path('M7 1H20V4H7Z',d)}
  if(w===4){path('M-17-12L-6-13Q0-4 10-2Q20 0 20 7L-17 7Z',c);path('M-17-12L-9-12L-11 7L-17 7Z',d);path('M-18 6H21V10Q2 13-18 11Z','#fff');line('M-3-6L3-9M2-3L8-6','#fff',2.5)}
  if(w===5){line('M-25 0H-6',c,6);ell(6,0,15,15,'#2f2a35');ell(6,0,11,11,'#5d5566');line('M0-5Q4-9 9-8','#a9a2b3',2.5)}
  if(w===6){ell(0,12,21,4,'#fff');path('M-16-6H16V11H-16Z','#f2c27e');path('M-16 3H16V11H-16Z',c);path('M-18-11H18V-2Q14 5 9-1Q5 5 0-1Q-5 5-9-1Q-14 5-18-2Z','#fff3e0');ell(0,-14,4.5,4.5,'#d3124a')}
  if(w===7){line('M-5 12L-9 21M3 13L2 22','#ff9a3c',3);ell(-1,3,10,13,'#ffe45c');line('M4-4L9-15','#ffe45c',7);ell(10,-17,5.5,5.5,'#ffe45c');path('M5-21Q7-28 10-23Q14-27 14-20Z','#e02b3c');path('M15-19L22-16L14-13Z','#ff9a3c');ell(11,-18,1.5,1.5,'#2a0312');line('M-8 1Q-12 7-6 11','#d9b52e',3);line('M3-7L9-5',c,4)}
  if(w===8){ell(0,7,23,6,d);path('M-13 6Q-15-14-5-13Q0-8 5-13Q15-14 13 6Q0 10-13 6Z',c);path('M-13.500 0Q0 4 13.500 0L13 6Q0 10-13 6Z','#2a0312')}
  if(w===9){ell(0,0,16,16,d);ell(-2,-2,13,13,c);ell(2,-7,2.2,2.2,'#2a0312');ell(7,-3,2.2,2.2,'#2a0312');ell(1,-1,2.2,2.2,'#2a0312');line('M-11-4Q-10-10-5-12','#fff',2.5)}
  if(w===3){path('M-5-20H5V-11H-5Z','#2a0312');path('M-4-11H4V-7H-4Z','#fff');path('M-14-7H14Q17-7 16 0L13 13Q12 16 8 16H-8Q-12 16-13 13L-16 0Q-17-7-14-7Z','#ffffffe6');path('M-14.500 1H14.500L12 12Q11 14 8 14H-8Q-11 14-12 12Z',c);line('M-9-3L-8 8','#fff',2.500)}
}

const BACK=[[-6,-150,14],[10,-151,12],[-20,-141,14],[-29,-127,14],[-31,-111,14],[-26,-96,13],[-14,-90,11],[-15,-120,17],[-14,-104,14],[21,-143,10]];
const FRONT=[[-11,-134,10],[-13,-120,9],[-12,-107,8],[-2,-141,10],[9,-143,10],[19,-137,8],[-22,-131,9],[-23,-116,9],[-19,-101,8]];
function curls(a,c,h,sw){
  a.forEach(([x,y,r],i)=>ell(x+sw*(1+(y+150)/40),y+(calm?0:Math.sin(clock*5+i)*.6),r,r,c));
  a.forEach(([x,y,r],i)=>{const X=x+sw*(1+(y+150)/40);g.strokeStyle=h;g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.arc(X,y,r*.62,2.6+i,5.6+i);g.stroke();g.beginPath();g.arc(X+1,y+1,r*.25,i,i+3.6);g.stroke()});
}

// Boxing arms: p.ext.l and p.ext.r run from -0.5 (pulled back) to 1 (full reach)
function boxArm(p,far,c,d){
  const k=p.duck,b=p.bob||0,a=.62*k,e=p.ext[far?'l':'r'],sx=(far?8:0)-20*k+50*Math.sin(a),sy=-40+20*k-50*Math.cos(a)+b;
  const rest=far?[31,-99]:[19,-90],up=far?[27,-121]:[19,-113],hy=k>.5?-66:-120;
  let x=rest[0]+(up[0]-rest[0])*p.guard-20*k+27*k,y=rest[1]+(up[1]-rest[1])*p.guard+36*k+b;
  if(e>=0){x+=(84-x)*e;y+=(hy-y)*e}else{x+=e*44;y+=-e*10}
  const ex=(sx+x)/2-6*(1-Math.max(0,e)),ey=(sy+y)/2+13*(1-Math.max(0,e));
  line(`M${sx} ${sy}L${ex} ${ey}L${x-6} ${y}`,far?d:c,9);line(`M${x-9} ${y}L${x-5} ${y}`,'#fff',11);
  const q=COL[p.i],r=DARK[p.i];ell(x+3,y,12,11,far?r:q);ell(x-1,y-6,6,5,far?q:mix(q,'#ffffff',.3));line(`M${x-2} ${y+5}Q${x+4} ${y+8} ${x+10} ${y+4}`,far?mix(r,'#1a0614',.3):r,2.5);
}
// Draws a character standing at 0,0 and about 165 tall. p.skate gives skates and a hockey stick.
function figure(p){
  const {skin,sk2,m:M,hair:h0,hr2:h2}=CHARS[p.c],c=p.oc||COL[p.i],d=p.oc?mix(p.oc,'#1a0614',.3):DARK[p.i],hair=p.hc||h0,hr2=p.hc?mix(p.hc,'#ffffff',.4):h2,hs=p.hs;
  const mv=Math.hypot(p.vx,p.vy||0)>30&&!p.fall,st=mv?Math.sin(p.walk*.075):0;
  g.save();ell(4,3,36+p.fall*40,8,'#1a061455');
  if(!p.fall){g.strokeStyle=COL[p.i];g.lineWidth=4;g.beginPath();g.ellipse(2,2,38,10,0,0,TAU);g.stroke()}
  g.scale(p.dir,1);
  if(p.fall)g.rotate(-1.45*p.fall),g.translate(p.fall*8,-p.fall*4);
  if(p.inv>0&&!p.fall&&Math.floor(p.inv*16)%2)g.globalAlpha=.55;
  const lean=p.vx*p.dir/(p.skate?1900:3200)-(p.ch>=0?p.ch*.12:0)+(p.arm>0?.12:0);
  // legs and feet
  const boot=(X,far)=>{path(`M${X-7}-13H${X+4}V-6Q${X+14}-6 ${X+14} 0H${X-8}Z`,far?'#d5dfe8':'#fff');line(`M${X-9} 3H${X+17}`,'#8ea6ba',2.5);line(`M${X-2}-10H${X+4}`,'#e8384f',2)};
  if(M)for(const [x,q,far] of [[-6,1,1],[6,-1,0]]){const X=x+st*11*q;line(`M${x}-42L${X}-12`,far?'#3d1024':'#5a1a36',12);if(p.skate)boot(X,far);else{path(`M${X-7}-9H${X+5}Q${X+17}-6 ${X+16} 0H${X-7}Z`,'#1a0610');line(`M${X-6} 0H${X+15}`,'#fff',1.5)}}
  else{
    line(`M-5-40L${-7+st*11}-7`,sk2,8);if(p.skate)boot(-6+st*11,1);else ell(-3+st*11,-4,9,4,sk2);
    line(`M6-40L${7-st*11}-12`,skin,8);if(p.skate)boot(8-st*11,0);else{g.save();g.translate(9-st*11,-9);g.scale(.72,.72);shoe(c,d,false);g.restore()}
  }
  const flat=g.getTransform();
  if(p.box&&!p.fall){boxArm(p,true,c,d);g.translate(-20*p.duck,20*p.duck+(p.bob||0));g.translate(0,-40);g.rotate(.62*p.duck-(p.stun>0?.16:0)+Math.max(0,p.ext.l,p.ext.r)*.1);g.translate(0,40)}
  else g.rotate(lean);
  // hair behind the head
  const sw=clamp(-p.vx*p.dir/70,-5,5);
  if(hs===0){ell(-10,-128,23,28,hair);ell(-17,-106,14,19,hair);ell(-20,-124,9,15,hr2)}
  if(hs===1)curls(BACK,mix(hair,'#1a0614',.18),mix(hair,'#ffffff',.14),sw);
  if(hs===2){path(`M4-143C-24-151-33-126-29-98C-28-78-${33-sw}-64-${25-sw}-52C-14-56-8-78-6-100Z`,hair);line(`M-22-122C-25-100-22-84-${25-sw}-66`,hr2,3)}
  if(hs===3){ell(-5,-124,24,24,hair);path('M-29-126L-29-101Q-15-95-3-102L2-130Z',hair);line('M-23-124L-23-106',hr2,3)}
  if(hs===4){ell(-7,-126,20,21,hair);ell(-13,-151,12,11,hair);line('M-20-152Q-14-160-7-154',hr2,3);line('M-24-143L-3-150',c,4)}
  if(hs===5||hs===6)ell(-5,-127,18,19,hair);
  if(hs===7){ell(-5,-134,29,27,hair);for(let i=0;i<11;i++){const a=2.2+i*.42;ell(-5+27*Math.cos(a),-134+25*Math.sin(a),6,6,hair)}}
  if(hs===8){path(`M4-144C-24-150-29-128-26-108Q-${30-sw}-96-${20-sw}-90Q-10-92-5-102Z`,hair);line(`M-19-124Q-23-108-${18-sw}-97`,hr2,3)}
  if(hs===9)ell(-11,-118,8,10,hair);
  // clothes
  if(M){
    if(!p.box){line('M-10-90L-22-73L-12-60',d,10);ell(-11,-59,4.5,4.5,sk2)}
    path('M-17-97Q0-105 16-97L15-66L16-36Q0-32-17-36L-14-64Z',c);path('M-17-97Q-10-101-4-101L-3-34Q-10-34-17-36L-14-64Z',d);
    path('M2-101L15-98L9-66Z','#fff');path('M8-96L12-96L11-74L8-70L6-76Z','#b3123f');line('M2-101L9-66L9-38',d,2);ell(5,-54,1.8,1.8,'#fff');ell(5,-45,1.8,1.8,'#fff');
  }else{
    if(!p.box)line('M-8-90L-20-72L-8-60',sk2,7);
    path('M-12-98C-14-84-8-80-9-73C-20-62-20-44-15-32L-30-18Q0-8 26-20L14-34C18-48 16-62 9-73C10-80 16-84 12-98Q0-90-12-98Z',c);
    path('M-12-98C-14-84-8-80-9-73C-20-62-20-44-15-32L-30-18Q-18-13-6-13C-10-34-10-52-2-70C-5-82-6-90-6-95Z',d);
    for(const [a,b] of [[6,-50],[2,-38],[9,-60],[10,-28],[3,-83]])ell(a,b,1.8,1.8,'#fff');
    path('M-9-74h18v5h-18Z','#fff');
  }
  // neck, head
  line('M0-94L1-106',skin,9);ell(3,-121,15,17,skin);
  // beards belong to the character
  if(p.c===5)path('M-9-116Q-7-101 6-101Q17-101 18-110Q12-106 8-110Q2-112-3-119Z',hair);
  if(p.c===6){path('M-10-118Q-10-88 6-86Q21-90 19-112Q12-117 7-113Q1-112-4-120Z',hair);line('M0-104Q3-95 8-93M10-104Q11-98 13-96',hr2,2.5)}
  if(p.c===7)line('M8-104Q12-102 15-104',hair,4);
  // hair in front
  if(hs===0){path('M-13-119C-16-146 14-150 20-131C10-136 0-132-3-121C-6-114-10-112-13-119Z',hair);ell(-3,-144,15,12,hair);ell(1,-148,7,4,hr2,-.3)}
  if(hs===1)curls(FRONT,hair,hr2,sw*.6);
  if(hs===2){path('M-14-110C-19-147 13-151 19-131C10-138 2-136-3-124C-6-112-8-98-13-92Z',hair);line('M-10-136Q0-145 11-140',hr2,3)}
  if(hs===3){path('M-15-106C-20-149 21-151 19-130L0-129L-3-105Q-9-102-15-106Z',hair);line('M-9-138Q2-146 13-139',hr2,3)}
  if(hs===4){path('M-13-119C-16-147 14-151 19-133C10-139 0-135-3-122C-6-116-10-114-13-119Z',hair);line('M-9-134Q0-143 11-140',hr2,3)}
  if(hs===5){path('M-15-116C-20-146 6-154 21-143Q24-134 17-133Q8-137 0-133C-5-128-5-120-9-113Z',hair);line('M-6-140Q6-147 16-141',hr2,3)}
  if(hs===6){path('M-15-115C-20-146 14-152 19-134Q9-139-1-134C-6-126-6-119-10-112Z',hair);line('M-8-137Q2-144 12-140',hr2,3)}
  if(hs===7)path('M-15-112C-20-146 14-154 20-132Q9-137 0-133C-6-127-5-119-9-110Z',hair);
  if(hs===8){path('M-14-108C-20-147 13-152 20-133Q11-138 1-133C-6-124-6-112-11-104Z',hair);line('M-12-131Q3-141 19-134',c,5);line('M-6-142Q3-147 11-143',hr2,3)}
  if(hs===9){ell(-10,-120,6,8,hair);line('M-4-134Q2-138 8-137','#ffffff99',2.5)}
  // face
  if(p.inv>.05||p.fall||p.stun>0){line('M7-126L13-121M13-126L7-121','#2a0312',2.6);ell(12,-112,4,5,'#b3123f')}
  else{ell(10,-123,3.6,4.4,'#fff');ell(11.4,-122.6,2,2.8,'#2a0312');line('M5-127Q10-131 15-127','#2a0312',2.4);line('M5-133L15-131','#2a0312',2);
    if(!M)path('M8-113Q13-117 17-113Q12-108 8-113Z','#d3124a');else{line('M5-132L15-130',p.c===9?hair:'#2a0312',3.5);line('M9-110Q13-108 16-111',p.c===7?'#3a1c10':'#7a2f2a',2.4)}}
  if(p.c===9)path('M5-112Q8-119 15-117Q21-117 21-110Q16-113 12-112Q8-110 5-112Z',hair);
  if(p.c===4||p.c===9){g.strokeStyle='#2a0312';g.lineWidth=2;g.beginPath();g.arc(11,-122,7,0,TAU);g.moveTo(4,-122);g.lineTo(-5,-121);g.stroke()}
  ell(16,-119,2.6,2,sk2);if(M)ell(-5,-119,3.5,5,sk2);else ell(-4,-111,3,5,'#ffe27a');
  if(p.slow>0)for(const [x,y,q] of [[-6,-60,9],[7,-82,7],[4,-46,8],[-9,-88,6],[0,-138,8]]){ell(x,y,q,q*.8,'#fff3e0');ell(x+2,y+q*.7,q*.35,q*.7,'#fff3e0')}
  if(p.box){if(!p.fall){g.setTransform(flat);boxArm(p,false,c,d)}g.restore();return}
  // arm, with a weapon or a hockey stick
  const ang=p.bare?(p.arm>0?-.9:.2):p.skate?(p.ch>=0?1.3+p.ch*.5:p.arm>0?.3:.85):p.ch>=0?-2.3-p.ch*.5:p.arm>0?-.35:.9;
  if(p.skate&&!p.fall){g.save();g.translate(24,-62);g.rotate(p.ch>=0?p.ch*1.1:p.arm>0?-.5:0);line('M-14-26L20 58H36','#7a4a24',6);line('M24 58H38',COL[p.i],6);g.restore()}
  g.save();g.translate(4,-90);g.rotate(ang);if(M){line('M0 2L15 4',c,11);line('M15 4L24 1',c,10);line('M26 0L31-1',skin,7)}else line('M0 0L15 3L30-1',skin,7);
  if(!p.skate&&!p.bare&&p.hp&&(p.load<=0||p.ch>=0)){g.translate(33,-4);g.rotate(-ang*.6);g.scale(p.boot?1:.95,p.boot?1:.95);item(p.i,p.w,p.boot)}
  g.restore();g.restore();
}
function previews(){
  const main=g;
  pick.forEach((q,i)=>{
    g=$('pc'+i).getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,240,292);g.setTransform(1.58,0,0,1.58,120-(i?-10:10),274);
    figure({...player(i),...q,skate:G.skate,bare:G.bare,box:G.box,duck:0,guard:0,ext:{l:0,r:0}});
    [...$('wp'+i).children].forEach((b,k)=>{g=b.firstChild.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,80,80);g.setTransform(1.5,0,0,1.5,40,k===3?43:k===7?41:40);item(i,k)});
  });g=main;
}

// ---------- main loop ----------
let last=performance.now(),acc=0;
function frame(n){
  const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;clock+=dt;shake*=.86;
  if(mode==='play'){acc+=dt;while(acc>=1/120&&mode==='play'){G.step(1/120);acc-=1/120}}
  if(mode!=='pause')bits=bits.filter(b=>{b.vy+=500*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;return(b.l-=dt)>0});
  if(G){g.save();if(shake>.3)g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);G.draw();g.restore();if(!$('panel').hidden)previews()}
  requestAnimationFrame(frame);
}
function boot(d){
  $('games').innerHTML=GAMES.map(q=>`<a href="#${q.id}" style="background:${q.color}"><canvas id="po-${q.id}"></canvas><h2>${q.name}</h2><p>${q.blurb}</p></a>`).join('');
  if(okPick(d?.pick))pick=d.pick.map(tidy);picks();link();
  route();
  if(G&&d?.game===G.id&&(d.mode==='play'||d.mode==='pause')){ // the page was updated mid-match
    if(okPick(d.used))used=d.used.map(tidy);wins=d.wins;bot=!!d.bot;G.start();hud();mode='play';pause()}
  requestAnimationFrame(frame);
}
addEventListener('load',()=>{const hot=window.claude?.hot;hot?.snapshot?.(()=>({game:G?.id,wins,bot,mode,pick,used}));hot?.ready?hot.ready(boot):boot(hot?.data)});
