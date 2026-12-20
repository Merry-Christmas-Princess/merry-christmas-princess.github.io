/* Vẽ toàn bộ phong cảnh và cây bằng Canvas 2D. Các hạt trong cảnh mở quà
   có tọa độ (x,y,z), được quay và chiếu phối cảnh theo vị trí ngón tay. */
(() => {
'use strict';
const TAU = 2 * Math.PI, {sin, cos, pow, min, max, abs, sqrt, PI} = Math;
const clip = x => max(0, min(1,x));
const smooth = n => (n=clip(n), n*n*(3-2*n));
const mix = (a,b,k) => a+(b-a)*k;
function randomFrom(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296);
}
function surface(w,h=w) {
  const el=document.createElement('canvas');
  el.width=Math.ceil(w); el.height=Math.ceil(h);
  return el.getContext('2d');
}
function gradient(g,stops) {
  for(let i=0;i<stops.length;i++) g.addColorStop(i/(stops.length-1), stops[i]);
  return g;
}
function disk(c,x,y,r,fill) {
  c.fillStyle=fill; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
}
function halo(c,x,y,rx,ry,color) {
  c.save(); c.translate(x,y); c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color); g.addColorStop(.39,color.slice(0,7)+Math.round(parseInt(color.slice(-2),16)*.46).toString(16).padStart(2,'0'));
  g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g; c.fillRect(-1,-1,2,2); c.restore();
}
function sprite(c,img,x,y,r) {c.drawImage(img,x-r,y-r,r*2,r*2)}
function makeLight(rgb, flare=false, soft=false) {
  const c=surface(96);
  const g=c.createRadialGradient(48,48,0,48,48,48);
  const stops=soft?[[0,.82],[.25,.6],[.8,.11],[1,0]]:[[0,1],[.075,.92],[.18,.53],[.32,.26],[.54,.115],[.76,.035],[1,0]];
  for(const [at,a] of stops)g.addColorStop(at,'rgba('+(at<.115&&!soft?'255,255,239':rgb)+','+a+')');
  c.fillStyle=g; c.fillRect(0,0,96,96);
  if(flare){
    c.translate(48,48);
    for(let i=0;i<8;i++){
      c.rotate(PI/4);const l=i%2?47:24;
      c.fillStyle=i%2?'#fff7d7ea':'#ffefc790';
      c.beginPath();c.moveTo(-1.9,0);c.lineTo(0,l);c.lineTo(1.9,0);c.fill();
    }
  }
  return c.canvas;
}
const gold=makeLight('255,171,45'),sun=makeLight('255,196,77',true),
  mint=makeLight('87,255,219'), snow=makeLight('221,239,255',false,true),
  white=makeLight('190,227,255',true),pink=makeLight('255,138,169');
function wing(rgb,outline){
  const c=surface(155,210),rnd=randomFrom(411);
  c.translate(4,119);
  const upper=new Path2D('M1 0 C 4 -51 44 -115 111 -112 C 152 -110 128 -39 95 -20 Q 67 -2 1 0Z');
  const lower=new Path2D('M1 1 Q73 -29 87 9 C 96 27 68 52 45 53 Q30 54 28 79 C26 61 2 33 1 1Z');
  c.lineJoin='round';
  for(const p of [lower,upper]){
    const g=c.createLinearGradient(0,0,123,-16);
    g.addColorStop(0,'#ffffeac9');g.addColorStop(.27,rgb+'7a');g.addColorStop(.64,rgb+'38');g.addColorStop(1,rgb+'b8');
    c.fillStyle=g;c.fill(p); c.strokeStyle=outline;c.lineWidth=3.4;c.stroke(p);
    c.save();c.clip(p);
    c.strokeStyle=outline+'c5';c.lineWidth=1.65;
    for(let i=-6;i<7;i++){
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(29,6*i,143,i*37);c.stroke();
    }
    for(let j=0;j<390;j++){
      let x=rnd()*141,y=rnd()*190-112;
      disk(c,x,y,.36+rnd()*1.84,j%3?outline+'cd':'#ffffffaa');
    }
    c.restore();
  }
  c.strokeStyle='#fff8dc';c.lineWidth=3.6;c.beginPath();c.moveTo(.5,30);c.lineTo(.5,-14);c.quadraticCurveTo(3,-35,22,-41);c.stroke();disk(c,22,-41,3,outline);
  for(const [x,y] of [[113,-92],[104,-69],[87,-47],[64,-27],[76,10],[61,28],[43,38],[41,-81]])disk(c,x,y,3.3,'#fffeee');
  return c.canvas;
}
const wings=[wing('#ffb531','#ffe6a1'),wing('#52ecff','#bafaff'),wing('#ff81bd','#ffdaef'),wing('#c7a4ff','#f1e4ff')];
// A short sequence of beats followed by a glide, with a separate phase for each butterfly.
function wingBeat(t,phase){
  const rhythm=t*1.69+phase+.42*sin(.77*t+phase);
  const glide=smooth((sin(rhythm)-.39)/.58);
  const beat=t*(12.8+1.5*sin(phase))+phase+1.15*sin(rhythm)+.42*sin(3.7*t+phase);
  return mix(.13+.87*pow(.5+.5*cos(beat),.68),.90+.05*sin(3*t+phase),glide);
}
function butterflies(c,scene,p) {
  const {size:s,cx,top,w,time:t}=scene;
  const narrow=w/s<1.32;
  const layout=[[-.39,.28,.091,-.38,0],[.355,.155,.104,.36,1],[.455,.59,.084,.31,2],[-.44,.67,.079,-.27,1],[.48,.318,.045,.6,0]];
  layout.forEach(([u,v,scale,a,k],i)=>{
    const vis=(1-scene.mix*2.2)*smooth((p-(.12+i*.065))/.36);if(vis<=0)return;if(!vis||narrow&&i===4)return;
    const rest=q=>smooth(clip((cos(q*.36+i*2.61)-.69)/.26));
    const loc=q=>{
      const dx=Math.min(abs(u)*s,w*(.34+.021*(i%2)))*Math.sign(u);
      const beat=q*(.61+.042*i)+i*2.24+.33*sin(q*.64+i);
      const drift=.061*sin(beat)+.018*sin(2.32*beat+i)+.007*sin(q*2.93+i*3);
      const lift=.041*cos(1.34*beat+i)+.019*sin(q*1.67+i*3)+.005*cos(q*5.7+i);
      const pad=.54*scale*min(s,w*1.12);
      const perch=rest(q);
      return [mix(max(pad,min(w-pad,cx+dx+min(s,w)*drift)),cx+Math.sign(u)*s*(.038+.23*v),perch),top+s*(v+lift*(1-perch))];
    };
    const [x,y]=loc(t); const size=scale*min(s,w*1.12);
    c.save();
    for(let j=1;j<27;j++){
      const [xx,yy]=loc(t-.062*j);
      c.globalAlpha=vis*(1-j/27)*.7;
      sprite(c,[gold,mint,pink,white][k],xx+sin(j*41)*size*.13,yy+sin(j*337)*size*.15,1+(j%6));
    }
    c.globalAlpha=vis;
    c.translate(x,y);
    const f=scene.reduced?.9:mix(wingBeat(t,i*4.71),.32+.09*sin(3*t),rest(t));
    halo(c,0,0,size*.91,size*.85,['#ffbf2543','#54edff46','#ff89be45','#d8aaff44'][k]);
    const prev=loc(t-.11);
    c.rotate(a*.42+.63*Math.tanh((x-prev[0])*19/size)+.09*sin(t*2+i));c.scale(size/264,size/264);
    for(const side of [-1,1]){
      c.save();c.scale(side*(.16+f*.84),1);c.transform(1,-.22*(1-f),0,1,0,0);
      c.drawImage(wings[k],-4,-119);c.restore();
    }
    sprite(c,[sun,white,pink,white][k],0,0,42);
    c.restore();
  });
}
function makeSphere(red){
  const c=surface(176);c.scale(2,2);
  const g=c.createRadialGradient(31,21,1,44,44,42);
  const colors=red?['#ffb386','#ff4a48','#f31d35','#bd0723','#740422','#d92030']:['#fffaac','#ffea76','#ffd243','#e4a022','#ab5e0d','#f0bd54'];
  disk(c,44,44,41,gradient(g,colors));
  c.lineCap='round';
  c.strokeStyle='#fff8dc80';c.lineWidth=1.55;
  c.beginPath();c.arc(44,44,37,3.39,4.73);c.stroke();
  c.strokeStyle=red?'#ffa6c263':'#fff3a36d';c.lineWidth=3;
  c.beginPath();c.arc(44,44,35,.29,1.36);c.stroke();
  c.fillStyle='#fffdee99';c.beginPath();c.ellipse(26,23,7,2.8,-.61,0,TAU);c.fill();
  disk(c,38,15,1.7,'#fffce3');
  halo(c,30,19,17,10,'#fffcdfa9');halo(c,32,20,7,5,'#fffffac0');
  return c.canvas;
}
const balls=[makeSphere(0),makeSphere(1)];
function token(kind){
  const c=surface(192);c.translate(96,96);
  c.lineCap='round';c.lineJoin='round';
  function path(d,fill,edge,l=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.lineWidth=l;c.strokeStyle=edge;c.stroke(p)}
  }
  const metal=gradient(c.createLinearGradient(-57,0,57,0),['#a64b09','#ffc435','#fffad2','#ffd865','#b5570e','#ffe486']);
  function bow(y){
    c.save();c.translate(0,y);
    path('M0 0Q-35 -28 -34 1T0 0Q34 -28 34 1T0 0M-5 2L-24 30L-9 25L1 9L14 29L25 29L6 1Z','#d91939','#ffb891',2.5);
    disk(c,0,0,8,'#ff4853');disk(c,-2,-3,3,'#fff3c7');c.restore();
  }
  if(kind===0){
    disk(c,0,60,15,'#cf6816');disk(c,-3,56,9,'#ffe58b');
    path('M-61 48C-23 12 -58 -41 0 -47C58 -41 23 12 61 48Z',metal,'#ffe7a1',4);
    path('M-60 47Q0 31 60 47L63 57Q0 43 -63 57Z',metal,'#fff3ac',4);
    path('M-28 24Q-25 -21 -13 -27',null,'#fffbd4',6);bow(-51);
  }else if(kind===1){
    c.rotate(.31);
    const cane='M-27 74V-42C-27 -84 43 -83 43 -39V-26';
    path(cane,null,'#c28a71',32);path(cane,null,'#fffcdf',28);
    c.lineCap='butt';c.setLineDash([14,16]);path(cane,null,'#da0b2b',28);c.setLineDash([]);
    path('M-36 70V-39Q-36 -63 -12 -72',null,'#ffffffad',4);
  }else{
    c.strokeStyle='#075333';c.lineWidth=33;c.beginPath();c.arc(0,0,54,0,TAU);c.stroke();
    for(let i=0;i<22;i++){
      c.rotate(TAU/22);
      for(const side of [-1,1]){
        c.save();c.translate(54,0);c.rotate(-side*.76);
        path('M0 6Q-16 -8 0 -29Q14 -10 0 6',side===1?'#109359':'#39c572','#075e43',2);
        path('M0 0V-18',null,'#c1ed94',2);c.restore();
      }
      if(i%3===0)disk(c,56,0,7,i%2?'#ffd261':'#f32b37');
    }
    bow(-57);
  }
  return c.canvas;
}
const festive=[0,1,2].map(token);
function mistBank(){
  const c=surface(600,168);c.scale(3,3);
  const rng=randomFrom(761);
  for(let i=0;i<55;i++){
    const x=21+rng()*158,h=sin((x-20)*PI/160),y=34-h*(5+12*rng())+3*sin(.15*x);
    halo(c,x,y,11+17*rng(),3+8*rng(),'#8baccb49');
    halo(c,x,y-4,9+13*rng(),2+3*rng(),'#e0f6ff38');
  }
  halo(c,104,33,95,9,'#7593b386');halo(c,83,40,72,3,'#bed7e854');
  return c.canvas;
}
const cirrus=mistBank();



function snowGrain(){
  const b=surface(160),rand=randomFrom(904);
  for(let i=0;i<3900;i++){
    b.fillStyle=i%2?'#f1fdff54':'#2039573e';
    b.fillRect(rand()*160,rand()*160,.6+rand()*1.8,.5+rand()*1.2);
  }
  return b.canvas;
}
const snowFleck=snowGrain();
function driftFoot(c){
  halo(c,-9,0,56,8,'#031025c9');
  c.save();c.fillStyle=gradient(c.createLinearGradient(0,-5,0,5),['#87b4d7a8','#5e89ae5a','#29466700']);
  c.beginPath();c.moveTo(-42,3);c.quadraticCurveTo(-27,-5,-10,-2);c.quadraticCurveTo(4,1,13,-3);c.quadraticCurveTo(24,-6,42,3);c.lineTo(42,7);c.lineTo(-42,7);c.fill();c.restore();
}
function snowGuest(c,x,y,sz,scene){
  const t=(performance.now()-(scene.waveAt||-99999))*.001;
  const jump=smooth(t/.12)*(1-smooth((t-1.42)/.43));
  const rest=t>2.5&&!scene.reduced, cycle=scene.time%14;
  const brush=rest?smooth((cycle-8)/.55)*(1-smooth((cycle-9.22)/.64)):0;
  const glance=rest?sin(scene.time*1.9)*pow(max(0,sin(scene.time*.88)),4):smooth((t-1.54)/.19)*(1-smooth((t-2.03)/.25));
  const recoil=smooth(t/.16)*(1-smooth((t-.25)/.26));
  const beat=(u,d)=>Math.max(0,1-Math.abs(t-u)/d);
  const mouth=max(beat(.17,.17),beat(.71,.17),beat(1.07,.13),beat(1.42,.21));
  const lean=.11*jump+.081*recoil-.048*glance+.012*sin(scene.time*1.4);
  const coal='#192e40';
  function fill(d,col){c.fillStyle=col;c.fill(new Path2D(d))}
  function line(d,col,width){c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=width;c.stroke(new Path2D(d))}
  function snow(d,x,y,w,h){
    c.save();c.clip(new Path2D(d));
    c.fillStyle=gradient(c.createLinearGradient(x,y+h,x+w*.89,y),['#385977','#587b98','#88a7bf','#b5cdd7','#d9e8e6']);
    c.fillRect(x,y,w,h);
    c.drawImage(snowFleck,x,y,w,h);
    c.restore();
  }
  c.save();c.translate(x,y);c.scale(sz/158,sz/158);
  driftFoot(c);
  snow('M-22 -2Q-21 -14 -10 -12L0 -8L11 -12Q20 -12 21 -3L14 0L2 -2L-11 0Z',-24,-15,48,18);
  c.translate(-5*jump-3*recoil,-6-2*jump-5*recoil);c.rotate(lean);
  snow('M-20 -4Q-29 -12 -24 -27Q-21 -41 -8 -45Q8 -50 18 -39Q25 -32 24 -19Q27 -7 15 -3Q-6 2 -20 -4Z',-29,-51,58,55);
  fill('M-23 -12Q-8 -4 6 -11Q16 -15 24 -26Q23 -7 13 -5Q-13 2 -23 -12','#35587940');
  halo(c,-3,-39,26,10,'#193456af');
  snow('M-16 -38Q-24 -47 -17 -56Q-13 -63 0 -62Q16 -65 18 -52Q22 -41 8 -36Q-5 -32 -16 -38Z',-24,-66,48,36);
  halo(c,0,-59,18,8,'#152e489e');
  for(const [u,v,r] of [[-7,-47,4],[-10,-29,5],[-9,-15,4.7]]){
    c.save();c.translate(u,v);c.scale(r,r);c.rotate(v);
    fill('M-1 -.3L-.53 -.96L.53 -.87L1 -.13L.73 .74L-.25 1L-.92 .51Z',coal);
    line('M-.64 -.62L.08 -.84','#77919f',.19);c.restore();
  }
  function twig(side,angle){
    c.save();c.translate(side*13,-50);c.scale(side,1);c.rotate(angle);
    fill('M-2 -2L10 -5L18 -5L27 -1L34 -1L35 2L26 1L17 -2L11 -2L0 2Z','#372d2a');
    line('M1 -2L11 -4L18 -4L26 -1','#977756',.87);
    line('M31 0L36 -4L38 -9M33 0L39 1L43 -1M32 1L36 5L37 9M28 0L30 -6','#48372f',1.8);
    c.restore();
  }
  twig(-1,1.07-1.92*jump+.14*recoil);
  twig(1,1.34-2.18*jump-.19*recoil+brush*(1.22+.23*sin(cycle*14)));
  if(brush)for(let j=0;j<10;j++){
    const u=clip((cycle-8.49-.045*j)/.83);
    if(u>0&&u<1)disk(c,7+u*(12+2*j),-33+u*u*36-7*sin(u*PI+j*.27),1.5*(1-u),'#e4f7ff');
  }
  c.translate(0,-57);c.rotate(.12*jump-.17*glance+.023*sin(scene.time*1.6));
  line('M5 -57Q9 -79 -2 -88M5 -60Q11 -83 23 -78M4 -58Q-1 -79 -13 -73','#382e2d',1.7);
  snow('M-13 -3C-18 -11 -28 -27 -24 -38Q-18 -47 -15 -55Q-9 -66 3 -65Q21 -66 20 -42Q28 -38 27 -29Q25 -16 13 -6Q2 5 -13 -3Z',-29,-68,59,74);
  fill('M-22 -34Q-14 -26 -3 -26Q-12 -22 -19 -25Z','#6e8ca659');
  fill('M-13 -9Q0 -4 14 -12Q5 0 -8 -2Z','#4465854a');
  c.save();c.translate(2,-23);c.scale(1,.65+.62*mouth);
  fill('M-18 -7Q-2 2 19 -1Q7 17 -6 13Q-13 10 -18 -7Z','#23384a');
  fill('M-8 9Q-1 4 8 8Q1 14 -8 9Z','#995b61');
  fill('M0 -1L10 -1L9 6L2 6Z','#d1e0e2');c.restore();
  for(const dx of [-3,10]){
    c.save();c.translate(dx,-44);
    c.translate(0,-2*jump);line('M-6 -9Q0 -13 6 -10','#463933',2.15);c.translate(0,2*jump);
    const blink=1-.92*pow(max(0,cos(scene.time*1.37+.87*sin(scene.time*.85))),235)*(1-jump);
    c.scale(.94,blink*(1+.12*jump));
    fill('M-6 1C-7 -9 6 -11 6 0C7 9 -6 9 -6 1Z','#dbe6e7');
    line('M-6 0Q-2 -12 6 -3','#536678',1.12);
    disk(c,1-jump-2.4*glance,.8,3.7,coal);disk(c,2-jump-2.4*glance,-.5,.97,'#e4edf2');c.restore();
  }
  fill('M2 -32Q14 -21 24 -23L12 -20Q3 -23 2 -32','#44647c76');
  fill('M3 -34Q5 -42 12 -37Q23 -32 28 -25Q28 -21 19 -24Q6 -26 3 -34Z',gradient(c.createLinearGradient(12,-39,7,-27),['#eab174','#ca7135','#91401e']));
  line('M11 -36L9 -33M17 -32L16 -30','#834b2f91',.95);
  c.restore();
}

function snowFriends(c,w,h,g,scene){
  function friend(x,y,size,k){
    c.save();c.translate(x,y);c.scale(size/110,size/110);
    if(k===1)c.scale(-1,1);
    c.rotate((k-1)*.055);
    const facing=(x<w*.5?1:-1)*(k===1?-1:1);
    const scarf=['#99394a','#185652','#654c6d','#ac795e'][k],trim=['#ffda73','#ffefad','#ffc2cc','#ffefab'][k];
    const shape=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))};
    function stroke(d,col,n){c.strokeStyle=col;c.lineWidth=n;c.lineCap='round';c.stroke(new Path2D(d))}
    function ball(x,y,r){
      const light=gradient(c.createLinearGradient(x-facing*r,y+r,x+facing*r*.61,y-r),['#36516b','#577897','#83a5bb','#a6c1d1','#d2e1e3']);
      c.save();c.translate(x,y);c.scale(r,r);c.beginPath();
      for(let i=0;i<54;i++){
        const a=i*TAU/54,d=1+.018*cos(a*5+k)+.012*sin(11*a+y);
        c.lineTo(d*cos(a),d*sin(a)*.965);
      }
      c.closePath();c.clip();c.scale(1/r,1/r);c.translate(-x,-y);
      c.fillStyle=light;c.fillRect(x-r*1.1,y-r*1.1,2.2*r,2.2*r);
      c.drawImage(snowFleck,x-r,y-r,2*r,2*r);c.restore();
    }
    halo(c,0,-42,63,68,'#76cfff22');
    halo(c,0,-4,51,10,'#061425cf');halo(c,0,-2,42,6,'#9cd9fc99');
    {
      stroke('M-15 -41L-35 -51L-43 -69M-37 -55L-47 -57M-38 -59L-33 -65','#613a2d',3.6);
      stroke(k===0?'M19 -44L36 -51L45 -65M36 -51L46 -51':'M17 -40L39 -35L46 -40M39 -35L44 -30','#613a2d',3.6);
    }
    ball(0,-26,27);
    halo(c,0,-37,25,11,'#20395b9e');ball(0,-48,21);
    halo(c,0,-55,24,10,'#253354aa');
    const speck=randomFrom(807+k);
    for(let j=0;j<75;j++){
      const a=speck()*TAU,d=sqrt(speck())*24;
      disk(c,d*cos(a),-26+d*sin(a),.28+speck()*.54,j%3?'#ffffff88':'#8294ac5c');
    }
    driftFoot(c);
    for(let i=0;i<3;i++){disk(c,5+i,-43+i*13,3.1,'#23354a');disk(c,6+i,-44+i*13,.6,'#9badbc')}
    stroke('M-10 -59Q-8 -41 -18 -34',scarf,10);stroke('M-18 -41L-11 -37',trim,3);
    stroke('M-18 -59Q0 -52 17 -59',scarf,11);stroke('M-17 -62Q0 -56 16 -62',trim,2);
    for(let u=-13;u<16;u+=7)stroke('M'+u+' -60l-1 7',trim+'a6',1.7);
    c.translate(0,-74);c.rotate(k===2?.19:-.1);
    ball(0,0,19);halo(c,0,-11,19,7,'#35496a95');
    for(const dx of [-5,10]){disk(c,dx,-3,2.3,'#14223b');disk(c,dx+.6,-4,.7,'#fff')}
    disk(c,-11,3,3,'#ed929780');disk(c,13,3,2.7,'#ed929780');
    shape('M1 -1L22 2L1 5Z','#ef7318');stroke('M2 0L13 1','#ffbe54',1.7);
    for(let i=-2;i<=2;i++)disk(c,3+i*3.1,10-i*i*.92,1.26,'#2b3852');
    if(k===0){
      shape('M-17 -11L-20 -34H13L15 -11Z','#142338');
      stroke('M-15 -17L12 -17',scarf,6);stroke('M-24 -12H21','#122035',5);stroke('M-19 -34H10','#d8f0ff',3);
      stroke('M-23 -13Q-8 -15 19 -13','#d7efff',2);
      stroke('M-13 -31L-12 -21','#426482',2.7);disk(c,10,-18,3,trim);
    }else if(k===1){
      shape('M-19 -8Q-16 -34 4 -30Q18 -27 25 -13Q18 -18 16 -8Z','#9e3746');
      stroke('M-18 -10Q0 -14 18 -9','#fafaff',7);ball(25,-13,6);
    }else{
      stroke('M-19 -2C-24 -30 25 -30 18 -1',scarf,5);
      for(const dx of [-18,18]){disk(c,dx,-2,7,scarf);disk(c,dx,-3,4,trim)}
    }
    c.restore();
  }
  const z=min(w*.113,h*.137);
  if(scene){
    const x=w*(w<h?.172:.777),y=min(h-7,g+h*(w<h?.14:.103)),sz=min(w*.194,h*.178);
    snowGuest(c,x,y,sz,scene);
    if(!scene.target){
      const side=x>w*.5?-1:1;
      c.save();c.globalCompositeOperation='screen';c.globalAlpha*=smooth(scene.age/2)*(.65+.16*cos(scene.time*2.18));
      halo(c,x+side*sz*.125,y-sz*.42,sz*.23,sz*.45,'#ffc17b66');c.restore();
    }
    const el=scene.pal;
    el.style.width=max(44,sz*.55)+'px';el.style.height=max(44,sz)+'px';
    el.style.transform='translate('+x+'px,'+(y-sz*.5)+'px) translate(-50%,-50%)';
    return;
  }
  c.save();c.globalAlpha=.51;
  friend(w*.238,g+.013*h,z*.36,1);
  friend(w*.265,g+.016*h,z*.26,2);
  friend(w*.711,g+.011*h,z*.33,0);
  c.restore();
  c.save();c.globalAlpha=.83;
  friend(w*.091,g+.036*h,z*.56,0);
  c.globalAlpha=.75;
  friend(w*.886,g+.027*h,z*.51,1);
  friend(w*.928,g+.033*h,z*.39,2);
  c.restore();
}

// Khối lập phương quay quanh hai trục. Chỉ vẽ 3 mặt hướng về máy ảnh.
function cube(c,x,y,r,a,b) {
  const C=cos(a),S=sin(a),v=cos(b),u=sin(b),l=.79*r;
  const X=[C*l,S*u*l],Y=[0,v*l],Z=[S*l,-C*u*l];
  function face(A,B,D,k,shade) {
    const sign=k<0?-1:1, ox=x+D[0]*sign,oy=y+D[1]*sign;
    const glass=c.createLinearGradient(ox-r,oy-r,ox+r,oy+r);
    glass.addColorStop(0,'#ebffffcd');glass.addColorStop(.33,shade+'91');glass.addColorStop(.69,'#72cce152');glass.addColorStop(1,'#fff8cab5');
    c.fillStyle=glass;c.beginPath();
    c.moveTo(ox-A[0]-B[0],oy-A[1]-B[1]);c.lineTo(ox+A[0]-B[0],oy+A[1]-B[1]);
    c.lineTo(ox+A[0]+B[0],oy+A[1]+B[1]);c.lineTo(ox-A[0]+B[0],oy-A[1]+B[1]);c.closePath();c.fill();
    if(r>3){c.save();c.strokeStyle='#fff9d4c9';c.lineJoin='round';c.lineWidth=min(2,r*.19);c.stroke();
      c.beginPath();c.moveTo(ox-A[0]-B[0],oy-A[1]-B[1]);c.lineTo(ox+.23*A[0],oy+.23*A[1]);c.lineTo(ox-A[0]+B[0],oy-A[1]+B[1]);c.fillStyle='#d5ffff49';c.fill();c.restore()}
  }
  face(Y,Z,X,-S*v,S*C>0?'#f8b927':'#d38617');
  face(X,Z,Y,u,u*v>0?'#c87f14':'#ffed78');
  face(X,Y,Z,C*v,C*S>0?'#e5a019':'#ffcd41');
}
// Bake distant light and out-of-focus flakes once, separate from moving ornaments.
function winterLight(c,w,h,orbit){
  const rand=randomFrom(orbit?107:204);
  c.save();c.globalCompositeOperation='screen';
  halo(c,.18*w,.36*h,.39*w,.51*h,orbit?'#156e982e':'#1e81bd23');
  halo(c,.82*w,.44*h,.34*w,.45*h,orbit?'#197c9535':'#486ec622');
  halo(c,.52*w,.69*h,.33*w,.36*h,orbit?'#f6ab5016':'#fbc67912');
  const span=min(w,h);
  // Faint, distant curtains of light on either side of the focal point.
  for(const side of [-1,1]){
    c.save();c.translate(w*(side<0?.18:.82),h*(orbit?.39:.32));
    c.rotate(side*.38);
    halo(c,0,0,.19*w,.43*h,side<0?'#35c6bc1b':'#8585ef19');
    halo(c,.025*w,0,.058*w,.36*h,side<0?'#5affcf13':'#97caff14');
    c.restore();
  }
  for(let i=0;i<56;i++){
    const x=rand()*w,y=rand()*h;
    if(abs(x-w*.5)<w*.18||y<h*.12)continue;
    const r=span*(.003+.014*rand()**2);
    c.globalAlpha=.045+.075*rand();
    sprite(c,i%4?snow:gold,x,y,r*1.6);
    c.beginPath();c.arc(x,y,r,0,TAU);
    c.strokeStyle=i%4?'#a9effe':'#ffdfae';c.lineWidth=.65;c.stroke();
  }
  c.restore();
}
function orbitSky(w,h,cx,cy){
  const c=surface(w*.55,h*.55);
  c.scale(c.canvas.width/w,c.canvas.height/h);
  c.fillStyle='#020f1e';c.fillRect(0,0,w,h);
  halo(c,cx,cy,w*.61,h*.7,'#114560b0');
  halo(c,cx,cy,w*.52,h*.64,'#139b9130');
  const rand=randomFrom(311);
  c.save();c.translate(w*.5,h*.48);c.rotate(-.44);
  halo(c,0,0,w*.88,h*.24,'#51becc35');
  halo(c,0,0,w*.63,h*.084,'#c0f5e72c');
  for(let i=0;i<2300;i++){
    const x=(rand()-.5)*(w+h*.6),y=(rand()+rand()+rand()-1.5)*h*.146+sin(x*.009)*h*.023;
    disk(c,x,y,.4+rand()*.96,i%4?'#d5edff69':'#ffe1c999');
  }
  c.restore();
  winterLight(c,w,h,true);
  return c.canvas;
}
function landscape(w,h,d,ground) {
  const c=surface(w*d,h*d),rnd=randomFrom(78); c.scale(c.canvas.width/w,c.canvas.height/h);
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,h),['#02091b','#06162c','#092940','#0e3349','#020d20']);c.fillRect(0,0,w,h);
  halo(c,.5*w,h*.5,min(w*.73,h*.8),h*.72,'#12697650');
  halo(c,.51*w,h*.37,min(w*.68,h*.52),h*.52,'#8fe8fa23');
  for(let j=0;j<50;j++){
    const x=rnd(),y=rnd();halo(c,w*x,h*y,h*(.06+rnd()*.23),h*(.07+rnd()*.19),j%2?'#398cb809':'#00012012');
  }
  const area=min(1800000,w*h);
  for(let i=0;i<area/570;i++){
    const x=rnd()*w,y=rnd()*h,s=.25+pow(rnd(),6)*1.14;
    c.globalAlpha=.18+rnd()*.69;
    disk(c,x,y,s,i%6?'#e6f9ff':'#ffe3a0');
    if(i%36===0)sprite(c,i%5?white:sun,x,y,3+rnd()*8);
  }
  c.globalAlpha=1;

  for(let layer=0;layer<3;layer++){
    const spacing=(.006+layer*.005)*h;
    for(let x=-10;x<w+spacing;x+=spacing*(.22+.87*rnd())){
      const q=pow(abs(x/w-.5)*2,2.45);
      const y=ground+h*(.012*layer-.023)-h*q*.025;
      const high=h*(.014+rnd()*.025+q*(.035+rnd()*.105))*(1+layer*.27);
      c.fillStyle=['#12395477','#07263f8b','#02152cc7'][layer];
      c.beginPath();c.moveTo(x,y-high);
      for(let j=1;j<=13;j++){
        const yy=y-high+j*high/12, r=high*(.12+rnd()*.125)*j/13;
        c.lineTo(x-r,yy);c.lineTo(x-.36*r,yy-high*.016);
      }
      c.lineTo(x+high*.14,y+high*.08);
      for(let j=13;j>=1;j--){
        const yy=y-high+j*high/12, r=high*(.12+rnd()*.125)*j/13;
        c.lineTo(x+r,yy);c.lineTo(x+.36*r,yy-high*.016);
      }
      c.fill();
    }
  }
  halo(c,.5*w,ground-.025*h,w*.68,h*.165,'#86cbe851');
  // Moonlit ridges and individual fir boughs, baked only when viewport size changes.
  halo(c,w*.8,ground-h*.09,w*.29,h*.21,'#69bfef40');
  const fir=randomFrom(2026);
  for(const side of [-1,1]){
    for(let i=0;i<18;i++){
      const edge=(i+fir()*.8)/18;
      const x=side<0?edge*w*.235:w-edge*w*.235;
      const y=ground-h*.013;
      const height=h*(.064+.15*(1-edge))*(.58+.48*fir());
      c.save();c.translate(x,y);
      c.fillStyle='#061730';c.fillRect(-height*.011,-height,height*.022,height);
      for(let row=0;row<13;row++){
        const start=-height+row*height*.066;
        const width=height*(.023+.0105*row);
        for(const facing of [-1,1]){
          const reach=facing*width*(.87+.22*fir());
          c.beginPath();c.moveTo(0,start);
          c.quadraticCurveTo(reach*.5,start+height*.084,reach,start+height*.112);
          c.lineTo(reach*.65,start+height*.106);c.lineTo(reach*.79,start+height*.127);
          c.lineTo(0,start+height*.097);c.closePath();
          c.fillStyle=i%3===0?'#123956':row%2?'#092842':'#081d38';c.fill();
          if((i+(side>0?2:0))%4===1 && (row<4 || (row+i+facing)%5!==0)){
            const frost=height*(.025+.009*sin(row*13+i));
            c.beginPath();c.moveTo(0,start-height*.011);
            c.quadraticCurveTo(reach*.49,start+height*.071,reach*1.04,start+height*.108);
            c.quadraticCurveTo(reach*.88,start+height*.11+frost,reach*.62,start+height*.085+frost*.45);
            c.quadraticCurveTo(reach*.41,start+height*.081+frost,0,start+frost);
            c.fillStyle=facing===-side?'#97c9e7':'#527da8';c.fill();
            c.beginPath();c.moveTo(0,start-height*.01);
            c.quadraticCurveTo(reach*.48,start+height*.071,reach,start+height*.106);
            c.strokeStyle=facing===-side?'#e4f8ff':'#9bc5eb';c.lineWidth=max(.6,height*.007);c.stroke();
          }
          if(facing===-side&&fir()>.29){
            c.strokeStyle='rgba(153,211,243,'+(.19+.27*fir())+')';
            c.lineWidth=max(.48,height*.005);
            c.beginPath();c.moveTo(reach*.12,start+height*.019);
            c.quadraticCurveTo(reach*.52,start+height*.086,reach*.96,start+height*.108);c.stroke();
          }
        }
      }
      c.restore();
    }
  }
  for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w+4;x+=4){
      const u=x/w;
      c.lineTo(x,ground+h*(.009*sin(u*13+i*4)+.018*i-.043*pow(2*u-1,2)+.002*sin(u*26)));
    }
    c.lineTo(w,h);c.closePath();
    c.fillStyle=gradient(c.createLinearGradient(0,ground-.04*h,0,h),[['#9ccbea','#174567','#0b233b'],['#6298bb','#133553','#071a34'],['#204465','#102945','#06152e']][i]);
    c.fill();
  }
  halo(c,w*.81,ground+.023*h,w*.19,h*.051,'#b9eaff63');
  halo(c,w*.5,ground+.01*h,min(w*.55,h*.66),h*.076,'#90c2da7d');
  for(let i=0;i<area/450;i++){
    const x=rnd()*w,y=ground+rnd()*h*.14;c.fillStyle=i%2?'#f2feff29':'#000b310d';c.fillRect(x,y,rnd()*3+.4,rnd()+.3);
  }
  // Các chấm đèn ở lưng đồi rất xa, chỉ còn thấy vài điểm sáng vàng.
  for(let i=0;i<32;i++){
    const u=rnd()*.253+.04;
    const x=(i%2?u:1-u)*w;
    const y=ground-h*(.028+.052*(1-u*3)+.01*rnd());
    const r=min(1.3,h*.00135)*(.36+rnd()*.47);
    c.globalAlpha=.38+.43*rnd();
    sprite(c,gold,x,y,r*7);
    disk(c,x,y,r,'#fff4b6');
  }
  c.globalAlpha=1;
  winterLight(c,w,h,false);
  c.save();
  halo(c,w*.79,ground+h*.05,w*.21,h*.058,'#c6eaff42');
  for(let j=0;j<44;j++){
    const x=rnd()*w,y=ground+(h-ground)*rnd(),r=(.012+rnd()*.076)*w;
    c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y-r*.09,x+r,y);
    c.quadraticCurveTo(x,y-r*.037,x-r,y);
    c.fillStyle=j%3?'#daefff22':'#1d49702a';c.fill();
  }
  c.restore();
  const v=c.createRadialGradient(w/2,h/2,min(w,h)*.36,w/2,h/2,Math.hypot(w,h)*.55);
  v.addColorStop(0,'#00051200');v.addColorStop(1,'#00051794');c.fillStyle=v;c.fillRect(0,0,w,h);
  snowFriends(c,w,h,ground);
  return c.canvas;
}
// Phép chiếu dùng chung cho hạt, đồ trang trí và các ảnh đang trôi.
function camera(angle,pitch) {
  return {ca:cos(angle),sa:sin(angle),cp:cos(pitch),sp:sin(pitch)};
}
function project(camera,x,y,z,t) {
  const {ca,sa,cp,sp}=camera;
  const zz=z*ca-x*sa;
  t.x=x*ca+z*sa;t.y=y*cp-zz*sp;t.z=y*sp+zz*cp;
  t.zoom=1/(1.19-.53*t.z);
  return t;
}
// Từ một đám sương dưới chân cây, các hạt bay xoắn vào vị trí đích.
// Chiều cao, tốc độ và pha được lưu riêng để tránh lộ một mép ngang.
function makeField(n) {
  const r=randomFrom(8223),list=[];
  for(let i=0;i<n;i++) {
    const kind=i<163&&i%7===2?4+(i%3):i<163?(i%5===0?2:i%3===0?3:1):0;
    const u=kind?.101+.899*pow(r(),.60):sqrt(r());
    const rad=(.011+.318*pow(u,1.05))*(kind?.7+r()*.37:.18+.84*sqrt(r()));
    const a=kind?i*2.39996+r()*.52:r()*TAU;
    const d=pow(.03+.97*r(),.48)*(kind?1.33:1.48);
    const q=r()*2-1,theta=TAU*r(),rr=sqrt(1-q*q)*d;
    list.push({h:u,rad,co:cos(a),si:sin(a),key:r(),ph:r()*TAU,
      x:rr*cos(theta),y:q*d,z:rr*sin(theta),kind,b:pow(r(),3),
      size:kind>=4?(.028+r()*.009):kind?(.0065+r()*.0135):(.00103+r()**3*.00231),pop:.7+r()*.56});
  }
  // Rotate evenly spaced rings with the tree while retaining the original orbit coordinates.
  const rings=[2,3,3,4,5,6],slots=[.168,.322,.474,.623,.772,.916];
  let band=0,j=0,other=0;
  for(const item of list.slice(0,163)){
    let theta;
    if(item.kind>=4){
      const n=rings[band];
      item.h=slots[band]+.028*sin(j*2.37+band*.95);
      theta=TAU*(j+.21)/n+band*2.39996;
      item.kind=4+(j+band+Math.floor(band/2))%3;
      item.rad=.006+.273*item.h;
      if(++j===n){band++;j=0}
    }else{
      const q=(other+.5)/140;
      item.h=.085+.89*pow(q,.64);
      theta=other*2.399963+sin(other*4.74)*.075;
      item.rad=(.011+.316*pow(item.h,1.05))*(.74+.14*item.key);
      other++;
    }
    item.co=cos(theta);item.si=sin(theta);
  }
  return list;
}
const visitorWings=[...wings,wing('#49ffbb','#c1fff1'),wing('#ff7052','#ffe6be'),wing('#658cff','#dbe9ff')];
const visitorColors=['#ffbf25','#54edff','#ff89be','#d8aaff','#49ffbb','#ff7052','#658cff'];
function paintVisitors(c,scene){
  if(!scene.visitors.length)return;
  const now=performance.now();
  for(let i=scene.visitors.length-1;i>=0;i--){
    const b=scene.visitors[i],t=(now-b.start)*.001;
    if(t>=6.85){scene.visitors.splice(i,1);continue}
    const {size,k,phase,direction}=b,color=visitorColors[k];
    const flight=q=>{
      q=5*smooth(max(0,q-.22)/4.78);
      const u=q/5,swirl=min(scene.w*.115,76),lift=min(scene.h*.27,186);
      const dx=direction*(u*min(scene.w*.23,260)+swirl*(sin(q*1.84+phase)-sin(phase))*.66+15*sin(4*q));
      const dy=(b.y<lift+44?1:-1)*lift*u+22*(cos(q*2.7+phase)-cos(phase))+7*sin(q*5);
      const fold=(v,m)=>m-abs(((v%(2*m))+2*m)%(2*m)-m);
      return scene.reduced?[b.x,b.y]:[fold(b.x+dx,scene.w),fold(b.y+dy,scene.h)];
    };
        if(t>=5){
      const [bx,by]=flight(5),u=(t-5)/1.85;
      c.save();c.translate(bx,by);
      if(u<.14){c.globalAlpha=1-u/.14;sprite(c,white,0,0,size*.86)}
      for(let j=0;j<24;j++){
        const a=phase+j*2.4,dist=size*(.53+.65*sin(j*13)**2)*(1-pow(1-u,9));
        const px=cos(a)*dist+u*13*sin(7*u+j);
        const py=sin(a)*dist*.72+u*u*(105+60*cos(j*7)**2)+u*22;
        c.globalAlpha=(1-smooth((u-.48)/.52))*(.77+.23*cos(j+u*8));
        c.save();c.translate(px,py);c.rotate(a+u*2);
        if(j%3===0){
          c.strokeStyle='#ffffff';c.lineWidth=1.15;c.lineCap='round';
          c.beginPath();
          for(let n=0;n<6;n++){
            c.rotate(PI/3);c.moveTo(0,0);c.lineTo(0,-5);
            c.moveTo(-1.45,-4);c.lineTo(0,-2.55);c.lineTo(1.45,-4);
          }
          c.stroke();
        }else disk(c,0,0,1+j%3*.55,'#ffffff');
        sprite(c,snow,0,0,6);c.restore();
      }
      c.restore();continue;
    }
    const [x,y]=flight(t),fade=1-smooth((t-4.89)/.11);
    const flap=scene.reduced?.9:wingBeat(t,phase);
    c.save();
    for(let j=1;j<=22&&j*.031<t;j++){
      const [a,d]=flight(t-j*.031);
      c.globalAlpha=.68*fade*(1-j/23);
      disk(c,a+sin(j*63)*2.7,d+cos(j*17)*2.7,1.47-j*.052,color);
      if(j%5===0)sprite(c,gold,a,d,5);
    }
    c.translate(x,y);
    c.globalAlpha=fade;
    halo(c,0,0,size*.88,size*.85,color+'6e');
    c.save();
    const old=flight(max(0,t-.09));
    c.rotate(scene.reduced?0:.68*Math.tanh((x-old[0])*.12)+.11*sin(t*2+phase));
    const scale=size/264*(.55+.45*smooth(t/.14))*fade;
    c.scale(scale,scale);
    for(const side of [-1,1]){
      c.save();c.scale(side*flap,1);c.transform(1,-.22*(1-flap),0,1,0,0);
      c.drawImage(visitorWings[k],-4,-119);c.restore();
    }
    sprite(c,white,0,0,42);c.restore();
    c.restore();
  }
}
// The distant sleigh is drawn in local coordinates, behind the foreground snow.
const sledBody=new Path2D('M-25 -9 Q-29 -17 -20 -14 Q-14 -29 -6 -15 L-4 -10 Q3 -13 9 -6 Q19 0 22 -9 Q25 -12 27 -8 Q24 2 14 5 L-16 5 Q-25 4 -25 -9Z');
const santaCoat=new Path2D('M-9 -9 Q-8 -20 -2 -21 L4 -19 L9 -13 L17 -12 L18 -8 L7 -9 L1 -4Z');
const capPath=new Path2D('M-4 -24 Q-7 -32 -13 -28 Q-3 -37 5 -25Z');
const deerPath=new Path2D('M-10 -2 L-14 -6 L-12 -1 Q-12 4 -7 4 L3 3 Q8 3 10 -5 L11 -9 L16 -9 L17 -11 L12 -13 L8 -13 L5 -16 L6 -11 L4 -5 Q1 -3 -4 -4Z');
const antlers=new Path2D('M9 -12 Q7 -18 1 -18 L-2 -22 M4 -17 L3 -22 M7 -16 L8 -21 M11 -13 L11 -18 L8 -23 M11 -18 L15 -21');
const runners=new Path2D('M-29 7 Q-23 10 -15 9 L20 9 Q32 8 30 4 M-13 4 L-11 9 M12 4 L14 9');
function moonFlight(c,scene){
  const {w,h,time:t,mix:k}=scene;
  if(k>=.65){
    if(!scene.sleigh.hidden)scene.sleigh.hidden=true;
    return;
  }
  if(scene.sleigh.hidden)scene.sleigh.hidden=false;
  c.clearRect(0,0,280,220);
  c.save();c.translate(156,110);
  c.globalAlpha=(1-smooth(k/.65))*.91;
  const cloudX=148*sin(t*.105-1.34),veil=clip(1-abs(cloudX)/104);
  c.globalAlpha*=1-.23*veil;
  halo(c,0,0,106,106,'#86c9ff5e');
  halo(c,0,0,61,61,'#d8f5ff73');
  const moon=c.createRadialGradient(-12,-13,2,0,0,36);
  moon.addColorStop(0,'#fffbe8');moon.addColorStop(.84,'#e4f3ff');moon.addColorStop(1,'#acd8f8');
  disk(c,0,0,36,moon);
  for(const [x,y,r] of [[-21,-9,6],[-16,-16,3],[13,18,8],[21,10,4],[8,-20,5],[-6,23,3]])disk(c,x,y,r,'#6e98c416');
  c.save();
  c.globalAlpha*=.64*smooth((145-abs(cloudX))/69);
  c.drawImage(cirrus,cloudX-90,-34+5*sin(t*.26),176,47);
  c.globalAlpha*=.54;
  c.drawImage(cirrus,cloudX*.83-53,9+3*cos(t*.21),116,23);
  c.restore();
  const lap=(t+5)%33,away=smooth(clip((lap-25)/3)),back=smooth(clip((lap-29)/3.6));
  const visible=1-away+back;
  const a=.22*t,drift=28*sin(a-.5)+(lap<29?58*away:-55*(1-back));
  c.globalAlpha=.84*(1-smooth(k/.65))*visible;
  c.translate(drift,16+3*cos(t*.72)-drift*.13);c.rotate(-.16+.025*cos(a));
  if(scene.voiceButton){
    const {mx,my,u}=scene.santaBox,el=scene.voiceButton;
    el.disabled=visible<.36;el.style.pointerEvents=el.disabled?"none":"auto";
    el.style.width=max(64,158*u)+'px';el.style.height=max(44,53*u)+'px';
    el.style.transform='translate('+(mx+(drift-7)*u)+'px,'+(my+(7+3*cos(t*.72)-drift*.13)*u)+'px) translate(-50%,-50%) rotate(-12deg)';
  }
  const ink='#09182f';
  c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<31;i++){
    const q=(t*.38+i/31)%1;
    c.save();c.globalAlpha*=1-q;
    sprite(c,i%4?snow:gold,-75-q*59,13+q*8+sin(i*34+q*3)*(3+q*6),2+i%4);
    if(i%3===0)disk(c,-75-q*59,14+q*7+sin(i+q*6)*5,.74,'#fff1b3');c.restore();
  }
  c.save();c.translate(-57,6+1.4*sin(t*1.6));c.rotate(.032*cos(t*1.6));c.scale(.89,.89);
  const depthOffset=2.8+.7*sin(t*.59);
  const wool=gradient(c.createLinearGradient(-6,-25,4,-12),['#dce9f1','#93adc3','#53718e']);
  const bronze=gradient(c.createLinearGradient(-24,-6,26,4),['#806044','#d5ac6e','#78604b','#e4ba7b']);
  function wash(d,col){c.fillStyle=col;c.fill(new Path2D(d))}
  function brush(d,col,n){c.strokeStyle=col;c.lineWidth=n;c.stroke(new Path2D(d))}
  c.save();c.translate(depthOffset,-2.4);
  c.strokeStyle='#475063';c.lineWidth=1.45;c.stroke(runners);
  c.fillStyle='#20243a';c.fill(sledBody);c.restore();
  wash('M-25 -7Q-30 -17 -20 -20L-22 -25L-15 -23L-10 -25L-12 -19Q-2 -16 -6 -6Z',gradient(c.createLinearGradient(-22,-18,-10,-7),['#57726d','#294b4a','#172b3b']));
  brush('M-21 -20L-12 -19M-15 -19L-19 -13','#b09968',.94);
  c.save();c.translate(.62*sin(t*.6),.62*sin(t*1.6));
  const coat=gradient(c.createLinearGradient(3,-21,-4,-5),['#b46559','#923040','#492439','#25283e']);
  wash('M-13 -6Q-12 -17 -5 -21Q2 -23 6 -17L11 -12L18 -13L18 -8Q12 -6 7 -8L5 -3Z',coat);
  wash('M-10 -7Q-8 -16 -2 -19L-5 -11L3 -7Z','#602739');
  brush('M-7 -7Q-6 -13 -1 -16','#c789756b',.77);
  brush('M-10 -10Q-9 -17 -6 -19','#a9bac5',1.1);
  brush('M-5 -15Q-3 -9 6 -10','#682a3b',4);
  brush('M11 -13L12 -8',wool,2.3);
  wash('M12 -12Q15 -15 18 -12L16 -9L12 -9Z','#372d37');
  const waveTime=(performance.now()-(scene.santaAt||-10000))/1000;
  const wave=scene.reduced?0:smooth(waveTime/.35)*(1-smooth((waveTime-3.65)/.55));
  c.save();c.translate(0,-19);c.rotate(-.14*wave);c.translate(-2*wave,19);
  wash('M-4 -26Q4 -31 6 -24L8 -22L4 -20L-4 -20Z','#c48e6c');
  wash('M-15 -27Q-8 -37 -2 -32Q4 -31 6 -25L-5 -24Q-8 -31 -15 -27Z',coat);
  brush('M-13 -29Q-5 -36 1 -30','#dfb3a3',.75);
  brush('M-6 -25Q0 -28 6 -25',wool,2.7);
  disk(c,-15,-27,1.85,'#bcccd5');disk(c,4,-23.5,.74,ink);
  wash('M-6 -24Q-2 -20 2 -22Q5 -20 7 -22Q9 -18 5 -14L6 -12Q1 -14 -3 -12L-1 -15Q-8 -14 -10 -19Q-5 -18 -6 -24Z',wool);
  brush('M1 -21Q3 -22 6 -20M-4 -20Q-4 -17 -1 -17','#e3e9e5',.88);
  if(wave>.44)disk(c,-1,-23.5,.72*wave,ink);
  c.restore();
  if(wave>0){
    c.save();c.translate(-6,-16);c.rotate(wave*(1.53+.3*sin(waveTime*9)));
    brush('M0 0Q-5 3 -11 0L-16 1',coat,5);
    brush('M-14 -2L-14 4',wool,2.6);disk(c,-18,1,3.15,'#ae3440');disk(c,-17,-2,1.65,'#c13b3b');c.restore();
  }
  c.restore();
  brush('M15 -11Q26 -6 34 -9','#957b59',.78);
  const hull='M-28 -14Q-22 -17 -19 -12Q-15 -6 -5 -6L14 -6Q23 -6 24 -12Q32 -11 25 -3Q21 5 13 5H-16Q-23 4 -25 -7Z';
  wash(hull,gradient(c.createLinearGradient(0,-12,0,6),['#aa5954','#872f3c','#612839','#271f35']));
  brush('M-27 -14Q-23 -16 -19 -12Q-15 -6 -5 -6H14Q23 -6 24 -12',bronze,1.45);
  brush('M-19 -6Q-8 -2 18 -4M-16 2Q4 3 16 1','#392234b0',.91);
  brush('M-21 -4Q-13 1 0 0T22 -3','#c596637f',.72);
  brush('M-17 4L14 4Q21 3 25 -3','#bd915d',.98);
  c.strokeStyle=bronze;c.lineWidth=1.25;c.stroke(runners);
  halo(c,22,-7,10,9,'#ffb35677');disk(c,22,-7,1.2,'#ffe4a1');
  c.restore();
  let prevX=-47,prevY=-2+1.4*sin(t*1.6);
  for(let i=0;i<4;i++){
    const phase=t*4.46-i*.67+.19*sin(t*1.9+i);
    const x=-25+i*29,y=3-i*2.2+sin(phase)*1.65;
    c.strokeStyle='#b49b73';c.lineWidth=.79;
    c.beginPath();c.moveTo(prevX,prevY);c.quadraticCurveTo(x-15,y+5,x+5,y-2);c.stroke();
    prevX=x+6;prevY=y-3;
    c.save();c.translate(x,y);const depth=.86+.048*sin(t*.7-i*.9);c.scale(depth,depth);c.rotate(.07*cos(phase));
    c.fillStyle=gradient(c.createLinearGradient(0,-6,1,4),['#a59379','#825f4e','#503f40','#253349']);
    c.strokeStyle='#c6edff87';c.lineWidth=.88;
    c.stroke(deerPath);c.fill(deerPath);
    brush('M-10 -2Q-5 -5 2 -4L5 -7','#bdc8c9',.71);
    c.strokeStyle='#a3d8f46e';c.lineWidth=1.66;c.stroke(antlers);
    c.strokeStyle='#60321e';c.lineWidth=1.28;c.stroke(antlers);
    disk(c,10,-11.4,.92,ink);
    c.strokeStyle='#c9c4b587';c.lineWidth=.87;c.beginPath();c.moveTo(-9,2);c.quadraticCurveTo(6,5,9,-8);c.stroke();
    c.strokeStyle='#842f38';c.lineWidth=2.9;c.beginPath();c.moveTo(5,-6);c.lineTo(9,-4);c.stroke();
    c.strokeStyle='#b69764';c.lineWidth=1.24;c.beginPath();c.moveTo(5,-6);c.lineTo(9,-4);c.stroke();
    disk(c,9,-3,1,'#ffe591');
    for(const side of [-1,1])for(const leg of [-1,1]){
      const hip=leg===1?5:-8,p=phase+side*1.33+(leg<0?2.52:0);
      const knee=hip+leg*(2+2.7*cos(p)),ky=5+1.2*sin(p);
      const hoof=knee+leg*(2.4+3.6*cos(p-.64)),hy=9+1.35*sin(p-.7)-3*max(0,cos(p+.53));
      c.strokeStyle=side<0?'#323141':'#72574c';c.lineWidth=1.8;
      c.beginPath();c.moveTo(hip,1);c.lineTo(knee,ky);c.lineTo(hoof,hy);c.stroke();
      disk(c,hoof,hy,1.03,'#462230');
    }
    if(i===3){halo(c,17,-10,9,8,'#ff2400bb');sprite(c,pink,17,-10,5+sin(t*3));disk(c,17,-10,1.95,'#ff3131');disk(c,17.5,-10.6,.73,'#fff1cc')}
    c.restore();
  }
  c.restore();
}

function glade(c,scene){
  const {w,h,ground:g,time:t,mix:k}=scene;
  if(k>=.74)return;
  const alpha=1-smooth(k/.74);
  c.save();c.globalAlpha=alpha;
  const patterns=[[[0,0],[.22,.12],[.39,.05],[.55,.36],[.81,.28],[.88,.59],[.55,.36]],[[0,.5],[.25,.12],[.44,.62],[.71,.21],[1,.42]],[[0,.2],[.21,.51],[.43,.45],[.59,0],[.74,.46],[.43,.45]]];
  for(let j=0;j<3;j++){
    const unit=min(w*.135,h*.18);
    c.save();c.translate(w*[.065,.63,.23][j],h*[.24,.18,.095][j]);
    c.globalAlpha=alpha*(.61+.14*sin(t*.7+2*j));
    c.beginPath();
    for(const [u,v] of patterns[j])c.lineTo(u*unit,v*unit*.72);
    c.strokeStyle='#b0dafe55';c.lineWidth=.7;c.stroke();
    for(const [u,v] of patterns[j]){
      sprite(c,snow,u*unit,v*unit*.72,6);
      disk(c,u*unit,v*unit*.72,1.14,'#ebf8ff');
    }
    c.restore();
  }
  for(let lane=0;lane<4;lane++){
  const beat=t+.20*sin(t*1.48)-lane*.17,cycle=Math.floor(beat/1.46),q=beat-cycle*1.46,n=cycle*4+lane;
  if(cycle<0 || lane>=2+cycle%3)continue;
  if(q<.54){
    const u=q/.54,dx=min(w*.31,h*.58),dy=h*(.13+.12*((n*.38197)%1));
    const x=dx*.93+(w-dx)*(.08+.91*((n*.381966+.05)%1))-dx*u,y=h*(.025+.49*((n*.56984+.09)%1))+dy*u;
    c.globalAlpha=alpha*sin(Math.PI*u)*(lane===0?1:.68);
    const ray=c.createLinearGradient(x,y,x+.32*dx,y-.32*dy);
    ray.addColorStop(0,'#fffdeb');ray.addColorStop(1,'#bcfaff00');
    c.strokeStyle=ray;c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+.32*dx,y-.32*dy);c.stroke();
    sprite(c,snow,x,y,lane===0?12:8);
  }
  }
  for(let i=0;i<33;i++){
    const v=pow(.5+.5*sin(t*(.81+.12*(i%8))+i*21.25),5);
    c.globalAlpha=alpha*v*.81;
    sprite(c,snow,w*((i*.618+.04)%1),h*(.03+.62*((i*.731)%1)),5+11*v);
  }
  for(let i=0;i<36;i++){
    const glow=sin(t*(1.3+i%4*.25)+i*7.83);
    if(glow<.84)continue;
    const x=w*((i*.61803+.04)%1),y=g+(h-g)*(.18+.74*((i*.386)%1));
    c.globalAlpha=alpha*(glow-.84)*4;
    sprite(c,snow,x,y,5+i%7);
    c.fillStyle='#e6fbff';c.fillRect(x-2,y,4,.7);c.fillRect(x,y-2,.7,4);
  }
  c.globalAlpha=alpha;
  const scale=min(w*.00145,h*.00112);
  c.translate(w*(w<h?.115:.16),g-.008*h);c.scale(scale,scale);
  function shape(col,...pts){
    c.fillStyle=col;c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
    c.closePath();c.fill();
  }
  for(let i=0;i<8;i++){
    const u=(t*.18+i/8)%1;c.globalAlpha=alpha*.19*sin(Math.PI*u);
    halo(c,15-u*(19+10*sin(.43*t)+14*pow(max(0,sin(.57*t)),5)*sin(1.28*t))+4*sin(t+u*8),-44-u*49,5+11*u,9+8*u,'#def3ffdf');
  }
  c.globalAlpha=alpha;
  halo(c,0,1,67,11,'#071529da');
  c.fillStyle='#753d32';c.fillRect(12,-44,7,19);
  c.fillStyle='#e4f5ff';c.fillRect(11,-46,9,3);
  shape('#422834',-29,0,-29,-20,-12,-37,5,-20,5,0);
  c.fillStyle='#623a37';c.fillRect(5,-20,24,20);
  for(let j=0;j<5;j++){c.fillStyle='#281f35aa';c.fillRect(-29,-2-j*4,58,1)}
  shape('#89b7da',-12,-38,15,-38,34,-18,5,-18);
  shape('#e6f7ff',-35,-17,-13,-41,16,-41,34,-20,29,-20,14,-36,-10,-36,6,-19,2,-17,-12,-32,-30,-15);
  const hearth=.79+.10*sin(3.7*t)+.065*sin(6.1*t)+.045*cos(9.8*t);
  c.save();c.globalAlpha*=hearth;
  for(const x of [-20,12,22]){
    halo(c,x,-10,6+11*hearth,7+10*hearth,'#ff9e29cc');c.fillStyle='#ffe097';c.fillRect(x-3,-14,6,8);
    c.fillStyle='#894430';c.fillRect(x-.45,-14,.9,8);c.fillRect(x-3,-11,6,.8);
  }
  c.restore();
  c.fillStyle='#221c2d';c.fillRect(-9,-14,8,14);disk(c,-3,-7,.85,'#ffdc75');
  halo(c,-10,2,34+10*hearth,6+3*hearth,'#ffb76199');
  for(const x of [-20,12,22])halo(c,x,4,7,9,'#ffbb5660');
  for(const side of [-1,1]){
    c.save();c.translate(side*39,3);c.scale(1,side<0?1:.71);
    for(let j=0;j<8;j++){
      const y=-61+j*6,r=4+j*1.42,dx=(8-j)*.34*sin(t*1.23+side+j*.12);
      shape('#0b2840',dx,y,-r+dx,y+16,dx,y+13,r+dx,y+16);
      shape('#aed6eb',dx,y,-r+dx,y+13,dx,y+7,r+dx,y+13);
    }
    c.restore();
  }
  c.restore();
}

function winterDetails(c,o,p){
  const {time:t,w,h,ground:g,size:s,base:b,cx:x}=o;
  c.save();
  const home=w*(w<h?.115:.16),end=x-.17*s;
  for(let i=1;i<=18;i++){
    const u=i/19,d=i%2?1:-1;
    c.save();c.translate(home+(end-home)*u+sin(u*6)*w*.012,g+(b+.056*s-g)*u+(d*.003+.018*sin(u*PI))*h);
    c.rotate(.32*cos(u*PI)+d*.15);c.scale(.46+u,.46+u);
    c.beginPath();c.ellipse(0,0,min(w*.003,3.6),1.35,0,0,TAU);c.fillStyle='#9fd6ed70';c.fill();
    c.translate(0,-.8);c.beginPath();c.ellipse(0,0,min(w*.003,3.6),1.2,0,0,TAU);c.fillStyle='#071831ad';c.fill();c.restore();
  }
  c.globalAlpha*=smooth(p*6);
  halo(c,x,b+.059*s,.34*s,.049*s,'#75f5df58');
  for(const [dx,tint] of [[-.22,'#94ecff6a'],[-.147,'#ff685d78'],[-.09,'#80ffe470'],[.08,'#ff879073'],[.13,'#c7aaff77'],[.21,'#ffca5076']]){
    halo(c,x+dx*s,b+.054*s,.065*s,.021*s,tint);
  }
  for(let i=0;i<14;i++){
    const a=i*2.4+t*(.25+.02*(i%5)),u=x+s*(.31*cos(a)+.036*sin(t+i)),v=b-s*(.06+.09*sin(a*2+i)+.024*cos(t*1.5+i));
    c.save();c.globalAlpha*=.48+.39*sin(t*1.7+i*4);
    sprite(c,gold,u,v,10+i%7);disk(c,u,v,1.1,'#fff9b7');c.restore();
  }
  c.restore();
}
function rush(c,o,k){
  const {cx,cy,w,h}=o;
  c.save();c.globalAlpha=sin(k*PI)*.82;c.lineCap='round';
  for(let i=0;i<105;i++){
    const a=i*2.399,r=((k*1.14+i*.618)%1)**3,dx=cos(a)*w*.8,dy=sin(a)*h*.86;
    c.strokeStyle=i%3?'#baffeaac':'#ffde93cf';c.lineWidth=.5+2*r;
    c.beginPath();c.moveTo(cx+r*dx,cy+r*dy);c.lineTo(cx+r*dx*(1+.23*r),cy+r*dy*(1+.23*r));c.stroke();
  }
  c.restore();
}
class WinterScene {
  constructor(canvas) {
    this.canvas=canvas;this.c=canvas.getContext('2d');
    this.near=document.getElementById('near');this.fg=this.near.getContext('2d');
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pal=this.pal=document.createElement('button');
    pal.id='snowPal';pal.type='button';pal.setAttribute('aria-label','Chạm vào Olaf');
    pal.style.cssText='position:absolute;left:0;top:0;pointer-events:auto;z-index:5;border-radius:45%';
    document.getElementById('world').append(pal);
    // Fixed local MP3 rendered with CMU Flite AWB and custom timing and pitch.
    const line=new Audio();
    line.preload='auto';
    line.src='data:audio/mpeg;base64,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JkNNvZTLDL1VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//OCxDsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/84LEOwAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zgsQ7AAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQD4AoWAwYPfAzyPwNCjPwQi0DMY1/A1KPQMRC4MQ/hlASCAGIgR/gZACQGAwmCIBgYhAP/gABIBQMAZ//OCxDsAAANIAUAAAAB4EJxA1GU//8Da55AwAWgMqBoDJA+AwQMQMqicDJ4l///AWEQGIgEBh4EA3IAOBgBw8BCBAMPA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lUkbkSEspPN/2Kyy8HsyuE7r/JIURUuwaQpXV1V1ck4NIVVJuaj/WSVSRniYhGijbO/+LSyajZKRFVJ+o1NzSqwklUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//OCxOUqa2G8NHsSvVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/84LEOwAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zgsQ7AAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//OCxDsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
    let watch,alt;
    const finish=()=>{clearTimeout(watch);this.helloBusy=false;alt=null};
    line.onended=finish;
    line.onplaying=()=>{if(this.helloBusy)this.waveAt=performance.now()};
    this.stopGreeting=()=>{
      line.pause();
      if(alt)window.speechSynthesis?.cancel();
      finish();
    };
    pal.onclick=()=>{
      const now=performance.now();
      if(this.target||this.helloBusy||now-(this.waveAt||-99999)<2200||document.getElementById('santaVoice')?.hasAttribute('aria-busy'))return;
      this.waveAt=now;this.helloBusy=true;
      watch=setTimeout(this.stopGreeting,4800);
      line.currentTime=0;line.volume=1;
      line.play().catch(()=>{
        if(!this.helloBusy||this.target||!window.speechSynthesis||!window.SpeechSynthesisUtterance){finish();return}
        alt=new SpeechSynthesisUtterance("Hey! Don't touch me!");
        alt.lang='en-US';alt.rate=1.02;alt.pitch=1.22;alt.onend=alt.onerror=finish;
        speechSynthesis.speak(alt);
      });
    };
    this.age=0;this.time=0;this.mix=0;this.target=0;this.angle=.018;this.pitch=0;
    this.speed=0;this.pitchV=0;this.dragging=false;this.hot=false;
    this.tier=1;this.headroom=0;this.pressure=0;this.quality=.76;this.frameMean=1/60;this.adjustTime=0;this.cam=camera(0,0);
    this.cloud=makeField(12800);
    for(const p of this.cloud){p.cph=cos(p.ph);p.sph=sin(p.ph)}
    this.targets=[];this.pops=new Map();
    this.visitors=[];
    document.getElementById('world').addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||this.target||this.mix>.01||e.target.closest('#starSecret,#sound,#home,#orbit,#santaVoice,#snowPal'))return;
      const {x,y}=this.localPoint(e.clientX,e.clientY);
      const direction=x<this.w*.28?1:x>this.w*.72?-1:Math.random()<.5?-1:1;
      this.visitors.push({x,y,direction,start:performance.now(),phase:Math.random()*TAU,
        k:Math.floor(Math.random()*visitorWings.length),size:min(48,max(30,this.w*.057))*(.84+.22*Math.random())});
      if(this.visitors.length>24)this.visitors.shift();
    },true);
    const rnd=randomFrom(623);
    this.flakes=Array.from({length:850},()=>({x:rnd(),y:rnd(),phase:rnd()*TAU,
      depth:pow(rnd(),3),v:rnd(),r:rnd()}));
    this.resize();
  }
  resize(){
    const w=this.w=this.canvas.clientWidth,h=this.h=this.canvas.clientHeight;
    if(!w||!h)return;
    const cap=min(w<700?1620000:2850000,[1150000,1840000,2850000][this.tier]);
    const d=this.dpr=max(.78,min(sqrt(cap/(w*h)),[1.15,1.55,2.05][this.tier],max(this.tier===2?1.2:1,devicePixelRatio||1)));
    for(const canvas of [this.canvas,this.near]){
      if(canvas.width!==Math.ceil(w*d))canvas.width=Math.ceil(w*d);
      if(canvas.height!==Math.ceil(h*d))canvas.height=Math.ceil(h*d);
      canvas.getContext('2d').setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    }

    const upper=document.getElementById('title').getBoundingClientRect().bottom;
    const lower=document.getElementById('bottom').getBoundingClientRect().top;
    this.cx=w/2;this.cy=(upper+lower)*.5;
    this.base=lower-.021*h;
    this.size=min(w*1.16,max(h*.31,this.base-upper-h*.036));
    this.top=this.base-this.size;
    const ground=this.base-.043*this.size;
    // The fixed scenery keeps its own resolution even when particles scale down.
    const detail=min(2.2,max(1.25,devicePixelRatio||1),sqrt(3450000/(w*h)));
    const key=[w,h,detail,ground].join('/');
    if(this.landscapeKey!==key){
      this.landscapeKey=key;this.ground=ground;
      const bg=landscape(w,h,detail,ground);
      bg.setAttribute('aria-hidden','true');
      bg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      if(this.bg)this.bg.replaceWith(bg);else this.canvas.before(bg);
      this.bg=bg;
      if(!this.sleigh){
        this.sleigh=document.createElement('canvas');
        this.sleigh.setAttribute('aria-hidden','true');
        this.canvas.before(this.sleigh);
      }
      const compact=w/h<1.05;
      const u=min(w*(compact?.00143:.00094),h*.00146,1.6);
      const mx=w*.815;
      const my=compact?min(.30*h,max(this.top+.045*this.size,104+35*u)):max(.19*h,66+37*u);
      this.santaBox={mx,my,u};
      const tile=this.sleigh;
      tile.style.cssText='position:absolute;pointer-events:none;left:'+(mx-156*u)+'px;top:'+(my-110*u)+'px;width:'+280*u+'px;height:'+220*u+'px';
      const ratio=min(2.5,max(1.65,devicePixelRatio||1));
      tile.width=Math.ceil(280*u*ratio);tile.height=Math.ceil(220*u*ratio);
      this.moonCtx=tile.getContext('2d');
      this.moonCtx.setTransform(tile.width/280,0,0,tile.height/220,0,0);
    }
    this.center=(this.base+this.top)*.5;
    this.spanX=min(w*.48,h*.83);this.spanY=min(h*.491,w*.88);
    if(this.skyKey!==key){this.skyKey=key;this.orbitSky=orbitSky(w,h,this.cx,this.cy)}
    const divisor=[12,9,7][this.tier];
    this.bloom=surface(w/divisor,h/divisor);
    this.count=~~min(this.flakes.length,183+w*h/2020);
    const btn=document.getElementById('openTree');
    Object.assign(btn.style,{top:(this.top-.026*this.size)+'px',height:(this.size*1.06)+'px',width:(.84*this.size)+'px'});
    this.onResize?.();
  }
  fall(c,front) {
    const {w,h}=this,t=this.snowClock||0;
    c.save();
    const wind=14*sin(.43*t)+38*pow(max(0,sin(.57*t)),5)*sin(1.28*t)+6*sin(.91*t+.7);
    for(let i=0;i<this.count;i++){
      const f=this.flakes[i],z=f.depth;
      if(front!==(z>.86))continue;
      const drift=f.phase+t*(.45+f.v*.35);
      let x=f.x*w+(.35+z)*(wind+sin(drift)*17+4*cos(2.12*drift+f.phase)+t*(3+f.v*4))+this.mix*sin(this.angle+f.phase)*w*.06;
      x=((x+10)%(w+20)+w+20)%(w+20)-10;
      const y=(f.y*(h+30)+t*(11+z*32+13*f.v)+3*sin(drift*1.4))%(h+30)-15;
      const rad=(.35+f.r*.86+z*1.22)*min(1.2,max(.8,h/840));
      c.globalAlpha=(.51+.34*sin(drift*.81)**2)*(front?.86:1);
      if(z>.96){c.globalAlpha*=.75;sprite(c,snow,x,y,rad*(3.3+z));}
      else if(z<.18)disk(c,x,y,rad*.63,'#e2f6ff');
      else {disk(c,x,y,rad*.79,'#f6fcff');if(z>.36)sprite(c,snow,x,y,rad*1.82)}
    }
    c.restore();
  }
  // Hai dây sáng có cùng chiều cao với phần tán đang kết tụ.
  spiral(c,grow,front,silver) {
    const {size:s,top,cx,time:t}=this;
    const turns=silver?4.18:4.57,phase=(silver?2.55:-.2)+t*.255;
    const rad=(q)=>(.006+.365*pow(1-q,.98)+(silver?.038:0))*(.1+.9*smooth(q/.066));
    const cutoff=clip(grow),steps=~~(cutoff*760)+1;
    const path=new Path2D();
    let pen=false,tx=0,ty=0;
    for(let i=0;i<=steps;i++){
      const v=min(cutoff,i/760),a=v*TAU*turns+phase,
        r=s*rad(v),x=cx+cos(a)*r,y=top+s*(.947-.936*v)+sin(a)*r*.049;
      if(i===steps){tx=x;ty=y}
      if(front!==(sin(a)>-.026)){pen=false;continue}
      if(!pen)path.moveTo(x,y);else path.lineTo(x,y);pen=true;
      if(silver){
        if(i%2===0)disk(c,x+sin(i*32.6)*1.4,y+cos(i*19.8)*1.7,(.00085+.0016*(.5+.5*sin(i*2.67)))*s,'#e3ffffdf');
        if(i%13===0)sprite(c,mint,x,y,s*.007);
      }else{
        if(i%2===0)sprite(c,gold,x,y,s*(.011+.005*cos(i+t)));
        if(i%6===0){
          const pulse=pow(.5+.5*cos(TAU*(v*3-t*.56)),16);
          if(pulse>.14)sprite(c,sun,x,y,s*(.005+.016*pulse));
        }
        for(let j=0;j<2;j++){
          const n=i*12.12+j*188;
          disk(c,x+cos(n)*s*.006,y+sin(n*.82)*s*.007,s*(.00062+.00145*abs(sin(n))),'#ffec73c2');
        }
      }
    }
    c.save();c.lineJoin='round';c.lineCap='round';
    const strokes=silver?[[.001,'#ddffff55']]:[[.033,'#ffb40010'],[.018,'#ffbe002f'],[.009,'#ffcc16ab'],[.0048,'#ffeb57'],[.0017,'#fff9ba']];
    for(const [width,color] of strokes){c.strokeStyle=color;c.lineWidth=width*s;c.stroke(path)}
    if(front&&!silver){
      const r=(.078+.009*sin(t*2.67))*s;
      sprite(c,gold,tx,ty,r);sprite(c,sun,tx,ty,r*.56);
    }
    c.restore();
  }
  // Đuôi sáng đi cùng dây vàng, sau đó hạt bụi tách khỏi dây và rơi chậm.
  comet(c,p) {
    const {size:s,time:t,cx,top}=this;
    const age=(this.age-.46)*5.05/2.74;
    if(!p)return;
    const glow=1-smooth((age-4.6)/1.3);
    const sample=(v)=>{
      const a=v*TAU*4.57-.2+t*.31;
      const r=s*(.006+.365*pow(1-v,.98))*(.1+.9*smooth(v/.066));
      return [cx+cos(a)*r,top+s*(.947-.936*v)+sin(a)*r*.049];
    };
    const [x,y]=sample(p);
    c.save();
    c.globalCompositeOperation='lighter';
    if(glow>0){
      const rnd=randomFrom(8482);
      for(let j=0;j<172;j++){
        const q=(rnd()+t*.49)%1;
        const [xx,yy]=sample(max(0,p-.098*q));
        const angle=6.28*rnd()+.44*t;
        const d=s*(.002+q*q*.062)*rnd();
        c.globalAlpha=glow*(1-q)*.72;
        sprite(c,j%6?gold:sun,xx+cos(angle)*d,yy+sin(angle)*d+s*q*.033,s*(.003+rnd()*.014));
      }
      c.globalAlpha=glow;
      sprite(c,gold,x,y,s*.095);sprite(c,sun,x,y,s*.056);
    }
    const crest=smooth((p-.91)/.09);
    this.starPoint=crest>.84?{x,y}:null;
    if(crest){
      const flash=Math.exp(-(((age-5.14)/.42)**2));
      const pulse=.91+.08*cos(t*2.1)+flash*.51;
      c.globalAlpha=crest;
      halo(c,x,y,s*.092*pulse,s*.094*pulse,'#ffcc4f3b');
      halo(c,x,y,s*(.10+flash*.27),s*.002,'#ffe79b94');
      for(let j=0;j<3;j++){
        c.save();c.translate(x,y);c.rotate(j*PI/3+t*.088);
        halo(c,0,0,s*pulse*(j?.034:.055),s*.0026,'#ffe19582');c.restore();
      }
      // Continue the spiral into an airy constellation at its tip.
      c.save();
      c.translate(x,y);
      c.rotate(.035*sin(t*.72));
      const rnd=randomFrom(2412),R=s*.041*(1+.026*sin(t*2.1));
      const tips=Array.from({length:10},(_,j)=>{
        const a=j*PI/5-PI/2,d=R*(j%2?.455:1);
        return [cos(a)*d,sin(a)*d];
      });
      for(let j=0;j<10;j++){
        const a=tips[j],b=tips[(j+1)%10];
        for(let i=0;i<20;i++){
          const f=i/20,phase=rnd()*TAU;
          const glint=.5+.5*sin(phase+t*2.1);
          const d=R*(i%3?.077:.25);
          const xx=mix(a[0],b[0],f)+(rnd()-.5)*d;
          const yy=mix(a[1],b[1],f)+(rnd()-.5)*d;
          c.globalAlpha=crest*(.29+.47*glint);
          disk(c,xx,yy,max(.37,R*(.017+.033*rnd())),i%6?'#ffda78':'#d0fff8');
          if(i%3===0)sprite(c,i%9?gold:mint,xx,yy,R*(.14+.19*glint));
        }
        if(!(j%2)){
          c.globalAlpha=crest*(.37+.31*cos(j+t*2.4));
          sprite(c,sun,a[0],a[1],R*.4);
        }
      }
      for(let j=0;j<46;j++){
        const a=rnd()*TAU,d=R*(.22+rnd()*1.05);
        c.globalAlpha=crest*(.42+.38*sin(2*t+j));
        disk(c,d*cos(a),d*sin(a),max(.4,R*rnd()*.043),'#fffac7');
      }
      c.restore();
      sprite(c,sun,x,y,s*.020*pulse);
    }
    c.restore();
  }
  localPoint(clientX,clientY){
    const box=this.near.getBoundingClientRect();
    return {x:(clientX-box.left)*this.w/max(1,box.width),y:(clientY-box.top)*this.h/max(1,box.height)};
  }
  pickOrnament(clientX,clientY,touch,overButton){
    if(!this.target||this.mix<.56)return null;
    const {x,y}=this.localPoint(clientX,clientY);
    let best=null,bestGap=Infinity;
    // Priority follows actual layer and drawing order, then nearest edge for small misses.
    for(let i=this.targets.length-1;i>=0;i--){
      const item=this.targets[i];
      if(overButton&&!item.front)continue;
      const dx=x-item.x,dy=y-item.y;
      const gap=item.p.kind===3?max(abs(dx),abs(dy))-item.r*1.08:Math.hypot(dx,dy)-item.r*.94;
      if(overButton&&gap>0)continue;
      if(gap>max(touch?17:10,(touch?24:15)-item.r))continue;
      if(best&&best.front&&!item.front&&bestGap<=0)continue;
      if(gap<=0){
        if(!best||bestGap>0||item.front&&!best.front){best=item;bestGap=gap}
      }else if(gap<bestGap){best=item;bestGap=gap}
    }
    return best;
  }
  popOrnament(hit,clientX,clientY){
    if(!hit||!this.target||this.pops.has(hit.p))return false;
    const {x,y}=this.localPoint(clientX,clientY);
    this.pops.set(hit.p,{x,y,r:hit.r,start:performance.now()});
    return true;
  }
  drawBursts(c){
    if(!this.target){this.pops.clear();return}
    const now=performance.now();
    for(const [p,b] of this.pops){
      const age=(now-b.start)/1000;
      if(age>=1.68){this.pops.delete(p);continue}
      const u=age/1.68, spread=1-Math.exp(-age*6.8);
      const reach=min(90,max(43,b.r*4.5))*(this.reduced?.38:1);
      c.save();c.translate(b.x,b.y);
      if(age<.28){
        c.globalAlpha=.94*(1-age/.28);
        sprite(c,white,0,0,reach*.83);
        c.strokeStyle='#e2fbff';c.lineWidth=1.25;
        c.beginPath();c.arc(0,0,reach*spread*.48,0,TAU);c.stroke();
      }
      for(let j=0;j<27;j++){
        const a=j*2.4+p.ph,rad=reach*(.5+.56*sin(15.7+j*43.3)**2)*spread;
        const x=cos(a)*rad+u*10*sin(j+age*5);
        const y=sin(a)*rad*.92+u*u*(119+85*cos(j*7)**2)+u*30;
        c.save();c.translate(x,y);c.rotate(a+u*2.5);
        c.globalAlpha=(1-smooth((u-.54)/.46))*(.86+.14*cos(j+u*8));
        if((p.kind===1||p.kind===2)&&age<.47&&j%3===0){
          const h=5*(1-age/.47);
          c.beginPath();c.moveTo(-h,0);c.lineTo(0,-h*1.65);c.lineTo(h,.2*h);c.lineTo(0,h);c.closePath();
          c.fillStyle=j%2?'#a4e9ff':'#ffded9';c.fill();
          c.beginPath();c.moveTo(0,-h*1.65);c.lineTo(h,.2*h);c.lineTo(0,h);c.fillStyle='#fff';c.fill();
        }else if(j%2===0){
          c.scale(.72+.39*cos(j)**2,.72+.39*cos(j)**2);
          c.strokeStyle='#fff';c.lineWidth=1.35;c.lineCap='round';c.beginPath();
          for(let n=0;n<6;n++){
            c.rotate(PI/3);c.moveTo(0,0);c.lineTo(0,-6);
            c.moveTo(-1.8,-4.6);c.lineTo(0,-3);c.lineTo(1.8,-4.6);
          }
          c.stroke();
        }else disk(c,0,0,1.5+j%3*.4,'#fff');
        sprite(c,snow,0,0,9);c.restore();
      }
      c.restore();
    }
  }
  field(c,grow,k){
    this.targets.length=0;
    const {time:t,w,h,size:s,top,cx,cy,cam,spanX,spanY}=this;
    const count=~~((w*h<500000?7900:12800)*this.quality);
    const sx=sin(t*.57),cxp=cos(t*.57),sy=sin(t*.47),cyp=cos(t*.47);
    const bob=sin(t*.65),sway=cos(t*.65);
    const turn=t*.255,ct=cos(turn),st=sin(turn);
    const [back,over]=[[],[]], pos={},fg=this.fg;
    const out=k>0, fog=k===1;
    const palette=['#77efcd','#a3ffde','#63ffcf','#caffec','#d8fff7','#68dcbd','#fff9bf','#d3fffb'];
    const dust=['#c6fff1','#ffeeb0','#f0fff0','#c1dfbc','#d3ffee','#fffcd0','#dcffa8','#fcfef2'];
    const stretch=min(w,h);
    const density=1/Math.sqrt(this.quality);
    const glare=[];
    const entrance=grow*1.19;
    const trail=k>.94&&!this.viewerOpen?clip((Math.hypot(this.speed,this.pitchV)-.68)/2.3):0;
    for(let i=0;i<count;i++){
      const p=this.cloud[i],v=p.h;
      let x=0,y=0,z=0,r=0,f=1,alpha=1;
      if(!fog){
        // Mỗi hạt khởi hành lệch nhau một chút để tán hiện liên tục.
        const g=clip((entrance-(1-v)*.975-.083*p.key)/.235);
        if(!g)continue;
        const eased=1-(1-g)**3,fly=1-eased;
        const a=fly*(2.9+p.key*1.8);
        const ca=fly?cos(a+turn):ct,sa=fly?sin(a+turn):st;
        const rr=s*(p.rad*(1+fly*.52)+.135*fly*(.4+p.key));
        const depth=(p.si*ca+p.co*sa);
        z=rr*depth;
        x=cx+rr*(p.co*ca-p.si*sa)*(1+2.5*sin(k*PI));
        y=top+s*(.029+v*.896+fly*(.06+.14*p.key))+z*(p.kind>=4?.066:.115)+s*(p.kind?.0016:.003)*(p.sph*sway+p.cph*bob);
        if(k>0)y=cy+(y-cy)*(1+2.5*sin(k*PI));
        if(fly)y+=s*fly*.09*sin(p.ph+t*2);
        if(fly)y=min(y,this.base-s*(.005+fly*.025));
        r=p.size*s*(1+z/s*.29)*(.74+.26*eased);
        alpha=smooth(g*2.6)*(.79+.21*depth);
        if(p.kind)alpha*=smooth((g-.16)*2.3);
        if(p.kind){alpha*=.10+.9*smooth((depth+.62)*1.22); r*=p.kind>=4?.63+.235*v:.76+.205*v; }
      }
      if(out){
        if(!p.kind&&i%5===0&&k>.1)alpha*=1-smooth((k-.1)/.8);
        project(cam,p.x,p.y,p.z,pos);
        const m=fog?1:clip(k*p.pop+(1-p.pop)*k**3);
        const u=fog?1:1-(1-m)**3+.145*sin(PI*m);
        const d=min(1.39,pos.zoom)*(this.spaceZoom||1);
        x=mix(x,cx+pos.x*spanX*d+(sx*p.cph+cxp*p.sph)*7,u);
        y=mix(y,cy+pos.y*spanY*d+(cyp*p.cph-sy*p.sph)*7,u);
        z=mix(z,pos.z*s*.54,u);
        r=mix(r,stretch*p.size*.88*min(p.kind?1.29:1.47,d),u);
        if(p.kind&&this.retreat){
          x+=(x-cx)*.16*this.retreat;y+=(y-cy)*.16*this.retreat;
          r*=1-.38*this.retreat;
        }
        f=smooth((y/h-.11)*10)*smooth((1.01-y/h)*9);
        alpha=mix(alpha,min(1,.34+d*.46)*f*(p.kind?min(1,d*1.09):i%5===0?0:1),clip(u));
      }
      if(x<-38||x>w+38||y<-38||y>h+38||alpha<.035)continue;
      if(p.kind){
        if(out&&this.pops.has(p)){
          const phase=smooth((performance.now()-this.pops.get(p).start-1210)/420);
          if(!phase)continue;
          alpha*=phase;r*=phase;
        }

        const item={x,y,z,r,alpha,p};(z<0?back:over).push(item);continue;
      }
      const wave=pow(.5+.5*cos(v*15-t*2.18),8);
      const flick=(.6+.4*sin(t*(.94+p.key)+p.ph)**2)*(1+(1-k)*(.35*wave-.05));
      const bright=min(1,alpha*flick*(fog?1.16:1.24));
      const a=r*density*(.86+.27*flick)*(1.21-.21*k);
      const target=k>.5&&z>.32*s&&i%3===0?fg:c;
      target.globalAlpha=bright;
      target.fillStyle=(fog?dust:palette)[i%8];
      target.fillRect(x,y,a,a);
      if(!out&&i%39===0&&z>0&&v>.065&&a>.45){
        const dx=(x<cx?-1:1)*s*(.009+.009*p.key),dy=s*.009;
        c.globalAlpha=bright*.64;c.strokeStyle=i%2?'#85e2bc':'#fee7a3';c.lineWidth=min(1.25,a);
        c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);
        for(let n=1;n<=3;n++){
          const f=n*.23;
          c.moveTo(x+dx*f,y+dy*f);c.lineTo(x+dx*(f+.32),y+dy*(f-.16));
          c.moveTo(x+dx*f,y+dy*f);c.lineTo(x+dx*(f+.07),y+dy*(f+.48));
        }c.stroke();

        if(i%5!==0){
          const gust=(t+3.1*p.key+v*1.4)%11;
          const fall=this.reduced?0:smooth((gust-7.1)/1.55);
          const cover=1-fall+smooth((gust-8.8)/2.1);
          c.globalAlpha=bright*cover*.93;c.strokeStyle='#eefaff';c.lineWidth=min(2.6,a+1.1);
          c.beginPath();c.moveTo(x,y-1);c.quadraticCurveTo(x+dx*.41,y+dy*.17-1.4,x+dx*.96,y+dy*.87-1);c.stroke();
          if(fall>0&&fall<1)for(let j=0;j<3;j++){
            c.globalAlpha=bright*(1-fall);
            disk(c,x+dx*j*.4+fall*s*(.02+.016*j)+sin(t*5+j)*3,y+dy*j*.3+s*fall*fall*(.07+j*.032),1.52-j*.22,'#f3fcff');
          }
        }
      }
      if(trail&&i%13===0){
        target.globalAlpha=bright*trail*.65;target.strokeStyle='#cfefec';target.lineWidth=min(1.4,a);
        target.beginPath();target.moveTo(x,y);
        target.lineTo(x-this.speed*trail*6*(.65+p.key),y+this.pitchV*trail*8);target.stroke();
      }
      if(i%7===0||(!fog&&this.quality>.55&&i%6===0)){
        // Hạt sáng gồm lõi nhỏ và quầng mờ bao quanh.
        const spr=(i%4===0||fog&&p.key<.43)?gold:mint;
        target.globalAlpha=bright*.78;
        sprite(target,spr,x,y,a*(fog?4.6:4.87));
      }
      if(i%89===0&&p.b>.07)glare.push([x,y,a,bright,p.key]);
    }
    c.globalAlpha=1;fg.globalAlpha=1;
    const paint=(list)=>{
      list.sort((a,b)=>a.z-b.z);
      for(const {x,y,r,z,alpha,p} of list){
        const dst=k>.5&&z>s*.53&&Math.hypot(x-cx,y-cy)>stretch*.097?fg:c;
        dst.globalAlpha=min(1,alpha*(p.kind===2?1.22:1.16));
        const scale=1+(.012+.048*k)*sin(t*1.2+p.ph);
        if(k<.38&&r>2.2){
          const fade=1-smooth(k/.38),big=p.kind>=4;
          const side=x<cx?1:-1,hook=y-r*(big?.84:.91),root=hook-min(s*.022,r*.72);
          dst.save();dst.globalAlpha*=fade;
          sprite(dst,mint,x,hook,r*2.2);
          dst.strokeStyle='#fee5a2ce';dst.lineWidth=max(.55,min(1.1,r*.104));
          dst.beginPath();dst.moveTo(x,hook+1);dst.lineTo(x,root);dst.stroke();
          disk(dst,x,hook,max(.74,r*.128),'#ffe190');
          dst.translate(x,root);dst.scale(side,1);
          const len=min(s*.051,r*2.45);
          dst.strokeStyle='#6fe4bead';dst.lineWidth=.9;
          dst.beginPath();dst.moveTo(-len*.19,1);dst.quadraticCurveTo(len*.34,-len*.04,len,-len*.35);dst.stroke();
          for(let j=0;j<9;j++){
            const f=j/9,ax=f*len,ay=-len*f*f*.34;
            dst.strokeStyle=j%2?'#baffdfb8':'#51d7adbf';
            dst.beginPath();dst.moveTo(ax,ay);
            dst.lineTo(ax-len*.26,ay+len*(j%2?.21:-.115));dst.stroke();
          }
          sprite(dst,gold,0,0,min(11,r*.82));dst.restore();
        }
        if(k>=.56&&alpha>.035&&!this.pops.has(p))this.targets.push({x,y,z,r:r*scale,p,front:dst===fg});
        if(p.kind>=4){
          dst.save();dst.translate(x,y);dst.rotate((.075+.235*k)*sin(p.ph+t*1.04)+.12*cos(this.angle+p.ph));
          sprite(dst,festive[p.kind-4],0,0,r*scale*1.14);
          dst.restore();
          if(k<.38){dst.save();dst.globalAlpha*=.49*(1-smooth(k/.38));sprite(dst,mint,x-r*.47,y-r*.51,r*1.45);disk(dst,x-r*.48,y-r*.53,1.05,"#e0fff1");dst.restore()}
          continue;
        }
        if(p.kind===3)cube(dst,x,y,r*scale,p.ph+t*.31+this.angle,t*.25+2*p.ph+this.pitch);
        else {
          if(k>.6&&r>4){
            dst.save();dst.translate(x,y-r*scale*.92);dst.rotate(.12*sin(this.angle+p.ph));
            dst.lineWidth=min(1.6,r*.14);dst.strokeStyle='#fbe5af';dst.beginPath();dst.arc(0,-r*.32,r*.16,0,TAU);dst.stroke();
            dst.fillStyle='#ab8152';dst.fillRect(-r*.24,-r*.21,r*.48,r*.25);
            dst.fillStyle='#ffedb5';dst.fillRect(-r*.16,-r*.2,r*.14,r*.22);dst.restore();
          }
          sprite(dst,balls[p.kind-1],x,y,r*scale);
        }
        if(r>4&&p.kind!==3){
          if(k>.65&&r>6){
            const R=r*scale,sky=this.orbitSky;
            const u=.5+.32*sin(this.angle+x/w*2+p.ph),v=.5+.31*sin(this.pitch+y/h*2);
            dst.save();dst.translate(x,y);dst.scale(-R,R);dst.beginPath();dst.arc(0,0,.89,0,TAU);dst.clip();
            dst.globalAlpha*=.36;dst.globalCompositeOperation='screen';
            dst.drawImage(sky,sky.width*(u-.17),sky.height*(v-.17),sky.width*.34,sky.height*.34,-1,-1,2,2);
            dst.strokeStyle='#c8f8ff';dst.lineWidth=.095;dst.beginPath();dst.ellipse(.1-u*.23,.27,.94,.29,.23*(v-.5),.3,2.8);dst.stroke();
            dst.restore();
          }
          if(k>.65){dst.save();dst.strokeStyle='#fff9dfad';dst.lineWidth=min(1.5,r*.1);dst.beginPath();dst.arc(x,y,r*.81,3.55,4.74);dst.stroke();dst.restore()}
          const gleam=.24+.76*pow(.5+.5*cos(t*1.85+p.ph+this.angle),5);
          if(gleam>.12){
            dst.save();dst.globalAlpha*=gleam*.79;
            sprite(dst,p.kind===2?white:sun,x+r*.44*sin(this.angle+p.ph),y-r*.42*cos(this.pitch),r*1.24);dst.restore();
          }
        }
        if(p.kind!==2&&p.b>.62){dst.globalAlpha*=.64;sprite(dst,gold,x-r*.22,y-r*.45,r*2.04)}
      }
      c.globalAlpha=fg.globalAlpha=1;
    };
    paint(back);
    if(!fog){
      c.save();c.globalAlpha=(1-smooth(k*2.6))*smooth(grow*10);
      const g=1-grow;
      halo(c,cx,top+s*(.53+g*.36),s*.36,s*(.55-.35*g),'#4bddbd33');
      halo(c,cx,top+s*(.38+g*.5),s*.27,s*(.52-.29*g),'#b6fff83c');
      c.restore();
    }
    paint(over);
    for(const [x,y,r,b,q] of glare){
      const sparkle=pow(max(0,sin(t*(1.26+q*.62)+q*184)),7);
      c.globalAlpha=b*.62;sprite(c,q<.56?gold:mint,x,y,10*r);
      if(sparkle>.08){
        c.globalAlpha=b*sparkle*.88;
        sprite(c,q<.56?sun:white,x,y,min(23,6+8*r));
      }
    }
    c.globalAlpha=1;
  }
  update(dt) {
    const {c,w,h,fg}=this;
    this.age+=dt;
    if(!this.reduced&&!this.secret)this.snowClock=(this.snowClock||0)+dt;
    if(!this.reduced)this.time+=dt*(this.viewerOpen?.22:1);
    const focus=this.viewerOpen?1:0;
    this.retreat=mix(this.retreat||0,focus,this.reduced?1:1-Math.exp(-dt*7));
    if(abs(this.retreat-focus)<.002)this.retreat=focus;
    // Reduce optional detail first. Require several stable samples before changing backing resolution.
    if(dt>0&&!this.reduced&&(!this.throttled||dt>.049)){
      this.frameMean+=.085*(min(dt,.1)-this.frameMean);
      this.adjustTime+=dt;
      if(this.adjustTime>.45){
        this.adjustTime=0;
        const slow=this.frameMean>.023,fast=this.frameMean<.0188;
        if(slow)this.quality=max(.36,this.quality-.064);
        else if(fast)this.quality=min(w<700?.88:1,this.quality+.014);
        this.pressure=slow&&this.quality<.61?this.pressure+1:0;
        this.headroom=fast&&this.quality>.88?this.headroom+1:0;
        if(!this.dragging&&this.age>3.4&&(this.mix===0||this.mix===1)){
          const next=this.pressure>=3?max(0,this.tier-1):this.headroom>=12?min(2,this.tier+1):this.tier;
          if(next!==this.tier){
            this.tier=next;
            this.pressure=this.headroom=0;
            this.frameMean=1/55;
            this.resize();
          }
        }
      }
    }
    if(!this.dragging){
      const mx=Math.exp(-dt*3.08),my=Math.exp(-dt*3.55);
      this.angle+=this.speed*(1-mx)/3.08;this.pitch+=this.pitchV*(1-my)/3.55;
      this.speed*=mx;this.pitchV*=my;
      if(this.mix>.9&&!this.reduced)this.angle+=dt*(this.viewerOpen?.018:.081);
      this.idle=(this.idle||0)+dt;
    }else this.idle=0;
    this.cam=camera(this.angle,this.pitch);
    const dir=this.target>this.mix?1:-1;
    if(this.reduced)this.mix=this.target;
    else if(this.target!==this.mix)this.mix=clip(this.mix+dir*dt/(dir>0?1.34:1.2));
    const k=this.mix;
    const progress=this.reduced||k?1:clip((this.age-.46)/2.74);
    const p=.43*progress+.57*smooth(progress);
    fg.clearRect(0,0,w,h);c.clearRect(0,0,w,h);
    const {size:s,cx,cy,top}=this;
    if(k>0){
      c.save();c.globalAlpha=smooth(k/.74);
      const shiftX=.048*sin(this.angle*.55),shiftY=.045*sin(this.pitch*.54);
      c.drawImage(this.orbitSky,w*(shiftX-.055),h*(shiftY-.055),w*1.11,h*1.11);
      c.restore();
    }
    moonFlight(this.moonCtx,this);
    glade(c,this);
    this.pal.hidden=!!this.target||k>.04;
    if(k<.6){c.save();c.globalAlpha=1-smooth(k/.6);snowFriends(c,w,h,this.ground,this);c.restore()}
    if(k<.52){c.save();c.globalAlpha=1-smooth(k/.52);winterDetails(c,this,p);c.restore()}
    this.fall(c,false);
    if(k<.52){
      c.save();
      const rise=this.reduced||k?1:clip(this.age/.63);
      c.globalAlpha=(1-smooth(k/.52))*smooth(rise*3);
      c.translate(cx,this.base);
      c.scale(s,s);
      c.fillStyle='#16355188';
      c.beginPath();c.ellipse(0,.035,.109,.014,0,0,TAU);c.fill();
      if(rise<1){
        const edge=.078-.205*smooth(rise);
        c.beginPath();c.rect(-.4,edge,.8,.25);c.clip();
      }
      // Fixed seeds hold each point in place while its brightness changes.
      const seed=randomFrom(1225),clock=this.time,fade=c.globalAlpha;
      const dust=(x,y,r,color,phase)=>{
        c.globalAlpha=fade*(.4+.6*sin(phase+clock*1.8)**2);
        disk(c,x,y,r,color);
        c.globalAlpha=fade;
      };
      halo(c,0,-.017,.105,.13,'#ffc45d72');
      for(let i=0;i<400;i++){
        const v=seed(),y=.037-.125*v,x=(seed()-.5)*(.045+.026*pow(1-v,4));
        dust(x,y,.0006+.002*seed(),i%5===0?'#d4fff4':i%3?'#ffbb53':'#fff5bd',i);
        if(i%19===0)sprite(c,gold,x,y,.012);
      }
      for(let i=0;i<=140;i++){
        const q=i/140,a=q*TAU*2.8+clock*.65;
        const x=.034*cos(a),y=.034-.113*q+sin(a)*.005;
        dust(x,y,.0015,'#fff4b2',q*5);
        if(i%4===0)sprite(c,gold,x,y,.009);
      }
      halo(c,0,.036,.094,.013,'#a4fffaa1');
      function present(x,y,w,h,light,deep,ribbon,shine,tilt){
        c.save();c.translate(x,y);c.rotate(tilt);
        c.fillStyle='#10293c66';c.beginPath();c.ellipse(-w*.13,h*.08,w*.68,h*.155,0,0,TAU);c.fill();
        halo(c,0,h*.17,w*.65,h*.39,light+'56');
        halo(c,0,-h*.46,w*1.14,h*1.17,light+'99');
        halo(c,0,0,w*.82,h*.14,light+'86');
        c.fillStyle=deep+'92';c.fillRect(-w*.48,-h,w*.96,h);
        for(let i=0;i<155;i++){
          const px=(seed()-.5)*w*.96,py=-seed()*h;
          dust(px,py,.0006+.0018*seed(),i%7===0?shine:light,i+x*23);
        }
        const thread=(path,color,width)=>{
          c.lineJoin='round';c.lineCap='round';c.strokeStyle=color;
          c.globalAlpha=.22*fade;c.lineWidth=width*2.8;c.stroke(path);
          c.globalAlpha=fade;c.lineWidth=width;c.stroke(path);
        };
        const edge=new Path2D();
        edge.rect(-w*.47,-h*.8,w*.94,h*.8);edge.rect(-w*.52,-h,w*1.04,h*.2);
        thread(edge,light,.0028);
        const bow=new Path2D();
        bow.moveTo(0,0);bow.lineTo(0,-h);
        bow.moveTo(-.46*w,-.43*h);bow.lineTo(.46*w,-.43*h);
        for(const side of [1,-1]){
          const d=w*side;
          bow.moveTo(0,-h);
          bow.bezierCurveTo(.18*d,-h-.42*w,.57*d,-h-.03*w,0,-h);
          bow.quadraticCurveTo(.19*d,-h+.03*w,.23*d,-h+.17*w);
        }
        thread(bow,ribbon,.005);thread(bow,shine,.0019);
        for(let i=0;i<=22;i++){
          const v=i/22;
          dust((v-.5)*w,-h,.0016,shine,i*.4);
          dust(0,-v*h,.0016,shine,i*.4);
        }
        c.save();c.strokeStyle='#dff8ffd9';c.lineWidth=.003;c.lineCap='round';
        c.beginPath();c.moveTo(-w*.47,-h);c.quadraticCurveTo(-w*.29,-h-.004,-w*.1,-h);c.moveTo(w*.18,-h);c.lineTo(w*.44,-h-.001);c.stroke();c.restore();
        const pulse=.5+.5*sin(clock*2.3+x*37);
        sprite(c,gold,0,-h,.026);sprite(c,sun,0,-h,.017+.015*pulse);
        sprite(c,snow,.43*w,-.8*h,.011+.009*(1-pulse));
        c.restore();
      }
      present(-.264,.029,.046,.059,'#729aff','#25348a','#ffca53','#ffedbd',-.12);
      present(.263,.036,.049,.045,'#27caa5','#0a776c','#ffedf4','#ffffff',.09);
      present(-.147,.033,.087,.07,'#ee3848','#901134','#ffbf45','#fff6bd',-.06);
      present(-.222,.043,.062,.045,'#62d5fa','#2258b6','#fff1ca','#ffffff',.08);
      present(-.091,.052,.058,.049,'#4fd9ab','#086d61','#ffdf7b','#fff9d4',.06);
      present(.128,.031,.068,.079,'#a684f4','#5535a1','#ffdf76','#fff6cb',.04);
      present(.21,.042,.086,.056,'#ffb638','#c25516','#eb264a','#ffaaaa',-.04);
      present(-.183,.064,.054,.038,'#ffc767','#a95112','#ff5656','#fff9e0',.09);
      present(.165,.061,.067,.034,'#54cfff','#1956a6','#ffdb85','#fffbea',-.06);
      present(-.049,.061,.036,.031,'#ff8aab','#92265b','#f5fbff','#ffffff',-.08);
      present(.081,.051,.052,.041,'#ff7286','#b22347','#ffe4a0','#ffffff',-.08);
      c.restore();
    }
    if(k<.52){
      c.save();c.globalAlpha=(1-smooth(k/.52))*smooth(p*8);
      halo(c,cx,top+s*(.49+.42*(1-p)),s*.68,s*(.72-.43*(1-p)),'#6ddfe656');
      halo(c,cx,top+s*.947,s*.47,s*.077,'#78fabe43');
      halo(c,cx,top+s*1.022,s*.36,s*.049,'#ffc25e3a');
      halo(c,cx+s*.14*sin(2.18*this.time),top+s*.97,s*.165,s*.065,'#ffbb5a44');
      this.spiral(c,p,false,true);this.spiral(c,p,false,false);c.restore();
    }
    if(k>0&&k<1){
      c.save();
      c.globalAlpha=sin(k*PI)*.5;halo(c,cx,cy,w*.65,h*.76,'#fff4b9ac');c.restore();
    }
    if(p>0||k>0)this.field(c,p,k);
    if(k>0&&k<1)rush(c,this,k);
    if(k<.46){
      c.save();c.globalAlpha=(1-smooth(k/.46))*smooth(p*10);
      this.spiral(c,p,true,true);this.spiral(c,p,true,false);this.comet(c,p);c.restore();
      butterflies(c,this,p);
    }
    // Hòa lớp sáng thu nhỏ để tạo quầng nở mềm xung quanh điểm sáng.
    const bloom=this.bloom;
    bloom.clearRect(0,0,bloom.canvas.width,bloom.canvas.height);
    bloom.drawImage(this.canvas,0,0,bloom.canvas.width,bloom.canvas.height);
    c.save(); c.globalCompositeOperation='screen'; c.globalAlpha=.193-.085*k;
    c.drawImage(bloom.canvas,0,0,w,h); c.restore();
    this.fall(fg,true);this.drawBursts(fg);paintVisitors(fg,this);
    if(this.giftGlow&&k>.8){
      fg.save();fg.globalCompositeOperation='screen';fg.globalAlpha=this.giftGlow;
      halo(fg,cx,cy,s*.35,s*.27,'#ffc75289');
      for(const obj of this.targets){
        const d=Math.hypot(obj.x-cx,obj.y-cy);
        if(d>s*.43||obj.r<3)continue;
        fg.globalAlpha=this.giftGlow*(1-d/(s*.43));
        sprite(fg,gold,obj.x+(cx-obj.x)*.035,obj.y+(cy-obj.y)*.035,obj.r*2.25);
      }fg.restore();
    }
    this.onFrame?.(k);
  }
  project(x,y,z){return project(this.cam,x,y,z,{})}
}
window.WinterScene=WinterScene;
})();
