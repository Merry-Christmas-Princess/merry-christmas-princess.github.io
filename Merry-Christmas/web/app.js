(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const ui=$('world'), orbit=$('orbit'), photos=$('photos'), mail=$('envelope');
  const audio=$('music'), musicButton=$('sound'), begin=$('begin'), treeBtn=$('openTree');
  const viewer=$('viewer'), letter=$('letter'), full=$('full'), print=$('print');
  const {sin,cos,min,max,PI,abs,pow}=Math;
  const clamp=x=>max(0,min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const text=window.THIEP||{};
  const title=text.tieuDe||'Merry Christmas';
  document.title=title;
  if(title.toLowerCase()!=='merry christmas'){
    const heading=document.querySelector('h1');
    heading.textContent=title.normalize("NFC");heading.classList.add('custom');
  }
  $('begin').textContent=text.goiY||'Chạm vào cây thông';
  $('envelope').querySelector('span').textContent=text.nhanThu||'Mở thư';
  $('dedication').textContent=text.dongPhu||'';
  $('guide').textContent=text.xemAnh||'Kéo để xoay · Chạm để mở';
  $('salute').textContent=text.moDau||'Gửi cậu,';
  $('message').textContent=text.noiDung||'Giáng sinh an lành nhé!';
  $('signature').textContent=text.chuKy||'';
  const media=window.getChristmasMedia();
  let audioWanted=true, noSong=false, timeout;
  function announce(msg) {
    clearTimeout(timeout);$('notice').textContent=msg;$('notice').hidden=false;
    timeout=setTimeout(()=>$('notice').hidden=true,3200);
  }
  function audioState(){
    const playing=!audio.paused&&!audio.ended;
    musicButton.setAttribute('aria-pressed',String(playing));
    musicButton.title=playing?'Tạm dừng nhạc':'Bật nhạc';
    musicButton.setAttribute('aria-label',musicButton.title);
  }
  function startSong(explicit=false){
    if(noSong){if(explicit)announce('Chưa có bài nhạc phát được trong thư mục nhac.');return}
    if(!audio.src||!audio.paused||!audioWanted)return;
    audio.play().catch(e=>{
      audioState();
      if(explicit&&e.name!=='AbortError')announce('Chưa phát được nhạc. Hãy thử tệp MP3.');
    });
  }
  audio.addEventListener('play',audioState);audio.addEventListener('pause',audioState);
  audio.addEventListener('error',()=>{noSong=true;audioState()});
  musicButton.onclick=()=>{
    if(audio.paused){audioWanted=true;startSong(true)}
    else{audioWanted=false;audio.pause()}
  };
  // Sau khi trình duyệt từ chối autoplay, thử lại đồng bộ trong thao tác đầu.
  ['pointerdown','touchend','click','keydown'].forEach(name=>document.addEventListener(name,e=>{
    if(!musicButton.contains(e.target))startSong();
  },{capture:true,passive:true}));
  const gloss=document.createElement('style');
  gloss.textContent='.card::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent calc(var(--shine) - 19%),#ffffff2e var(--shine),transparent calc(var(--shine) + 16%))}#viewer::backdrop{backdrop-filter:blur(9px);background:#050e2180}';
  document.head.append(gloss);
  const scene=new WinterScene($('sky'));

  const santa=scene.voiceButton=document.createElement('button');
  santa.id='santaVoice';santa.type='button';santa.setAttribute('aria-label','Nghe lời chúc của ông già Noel');
  santa.style.cssText='position:absolute;left:0;top:0;z-index:6;pointer-events:auto;border-radius:40%;touch-action:manipulation';
  ui.append(santa);
  // metaepitome, Freesound 331333, CC0.
  const greeting=new Audio();
  greeting.preload='none';
  greeting.src='https://cdn.freesound.org/previews/331/331333_1053041-lq.mp3';
  let bellCtx,voicing=false,stopWatch,loadWatch,utterance;
  function quietSanta(){
    if(!voicing)return;
    voicing=false;clearTimeout(stopWatch);clearTimeout(loadWatch);
    greeting.pause();audio.volume=scene.helloBusy?.15:.52;
    if(utterance){utterance=null;window.speechSynthesis?.cancel()}
    santa.removeAttribute('aria-busy');
  }
  function saySanta(){
    if(!voicing||utterance)return;
    clearTimeout(loadWatch);greeting.pause();
    if(!window.speechSynthesis){announce('Ho ho ho! Merry Christmas!');quietSanta();return}
    const u=utterance=new SpeechSynthesisUtterance('Ho, ho, ho! Merry Christmas!');
    const voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));
    u.voice=voices.find(v=>/Daniel|David|George|Guy|Arthur|James|Aaron/i.test(v.name))||voices[0]||null;
    u.lang=u.voice?.lang||'en-GB';u.pitch=.69;u.rate=.84;
    u.onend=u.onerror=()=>{if(utterance===u){utterance=null;quietSanta()}};
    speechSynthesis.speak(u);
  }
  greeting.onended=quietSanta;
  greeting.onplaying=()=>{clearTimeout(loadWatch);if(!voicing||utterance)greeting.pause()};
  greeting.onerror=saySanta;
  santa.onclick=()=>{
    if(voicing||scene.helloBusy||scene.target)return;
    voicing=true;audio.volume=.15;
    scene.santaAt=performance.now();
    santa.setAttribute('aria-busy','true');
    stopWatch=setTimeout(quietSanta,10500);
    try{
      const ac=bellCtx||(bellCtx=new (window.AudioContext||window.webkitAudioContext)());
      ac.resume().catch(()=>{});
      for(const [freq,delay] of [[784,0],[1174.66,.115],[1568,.27],[2349,.35]]){
        const osc=ac.createOscillator(),amp=ac.createGain(),start=ac.currentTime+delay;
        osc.frequency.value=freq;amp.gain.setValueAtTime(.0001,start);
        amp.gain.exponentialRampToValueAtTime(.031,start+.012);
        amp.gain.exponentialRampToValueAtTime(.0001,start+1.7);
        osc.connect(amp).connect(ac.destination);osc.start(start);osc.stop(start+1.72);
      }
    }catch{}
    loadWatch=setTimeout(saySanta,2200);
    greeting.playbackRate=.96;greeting.currentTime=0;greeting.play().catch(saySanta);
  };
  let cards=[],current=0,dimensions,closed=false;
  media.then(data=>{
    noSong=!data.song;
    if(data.song){audio.src=data.song;audio.volume=.52;startSong()}
    for(const src of data.photos){
      const card=document.createElement('button'), image=new Image();
      card.type='button';card.className='card';card.style.background='linear-gradient(135deg,#fffefa,#f1e7d8)';card.style.outline='1px solid #fff2bfbd';card.style.boxShadow='0 6px 14px #020c249e,0 0 12px #ffe7af69,inset 0 0 7px #ae855331';
      card.setAttribute('aria-label','Xem ảnh '+(cards.length+1));
      image.alt='';image.draggable=false;image.decoding='async';
      image.fetchPriority=cards.length<2?'auto':'low';
      image.addEventListener('error',()=>{
        cards=cards.filter(c=>c!==card);card.remove();
        if(viewer.open&&!cards.length)viewer.close();
      });
      image.dataset.original=src;
      image.addEventListener('load',()=>{
        if(image.naturalWidth<640||image.src.startsWith('blob:')||/\.gif(\?|$)/i.test(src))return;
        const thumb=()=>{
          if(!image.naturalWidth)return;
          const copy=document.createElement('canvas'),ratio=480/max(image.naturalWidth,image.naturalHeight);
          copy.width=Math.round(image.naturalWidth*ratio);copy.height=Math.round(image.naturalHeight*ratio);
          const c=copy.getContext('2d');c.imageSmoothingQuality='high';
          c.drawImage(image,0,0,copy.width,copy.height);
          copy.toBlob(blob=>{
            if(!blob||!image.isConnected)return;
            const url=URL.createObjectURL(blob),preview=new Image();
            preview.onload=()=>{image.src=url};
            preview.onerror=()=>URL.revokeObjectURL(url);preview.src=url;
          },'image/webp',.92);
        };
        if(window.requestIdleCallback)requestIdleCallback(thumb,{timeout:5000});else setTimeout(thumb,1700+cards.indexOf(card)*250);
      },{once:true});
      card.append(image);photos.append(card);cards.push(card);image.src=src;
      if(image.decode&&cards.length<=2)image.decode().catch(()=>{});
      card.addEventListener('click',e=>{if(e.detail===0||!dragged)showPhoto(card)});
    }
  });
  // Các tấm ảnh có tọa độ riêng trong cùng không gian với hạt sáng.
  // x, y, z, góc nghiêng trên mặt ảnh, góc xoay dọc, độ phóng đại
  const memory=[
    [ .39,-.335, .64, 23,-17,1.04],
    [-.46, .409, .81,-16,  6,1.06],
    [-.34,-.175,-.72,  9, 47, .91],
    [ .92, .026, .09,-32, 68, .99],
    [-.99,-.292, .08, 32,-53, .94],
    [ .42, .51, -.38,-23, 12, .92]
  ];
  const parcel=mail.querySelector('.parcel');
  const sides=[];
  const hood=document.createElement('div');
  hood.style.cssText='font:inherit;position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none';
  parcel.append(hood);
  let unveiling=false,sequence=0;
  function panel(w,h,transform,paint,edge='none'){
    const el=document.createElement('i');
    el.style.cssText='position:absolute;display:block;left:50%;top:50%;width:'+w+'em;height:'+h+'em;transform:translate(-50%,-50%) '+transform+';background:'+paint+';box-shadow:'+edge+';backface-visibility:hidden';
    (h===.58||w===.684?parcel:hood).append(el);
    return el;
  }
  const silk='linear-gradient(90deg,#ba6513,#ffcc52 18%,#fff3b2 40%,#ffc03b 76%,#b1580b) center/20% 100% no-repeat';
  const crossBand='linear-gradient(#bd6811,#ffe693 44%,#e89618) center/100% 18% no-repeat';
  const velvet='radial-gradient(circle,#ffdd9838 8%,transparent 11%) 0 0/.16em .16em,linear-gradient(135deg,#df3446,#ac092b 49%,#700e23)';
  const rim='inset 0 0 0 .009em #ffbb63';
  for(let face=0;face<4;face++){
    const rot='rotateY('+face*90+'deg) ';
    const body=panel(.686,.58,rot+'translate3d(0,.10em,.34em)',silk+','+crossBand+',linear-gradient(#520017aa,transparent 19%),'+velvet,rim);
    const lid=panel(.744,.148,rot+'translate3d(0,-.254em,.37em)',silk+',linear-gradient(#ff4855,#ad0024)',rim);
    const lining=panel(.686,.58,rot+'translate3d(0,.10em,.337em) rotateY(180deg)','linear-gradient(#ffe29a 0 3%,#8a1832 4%,#400b20 92%)','inset 0 0 .05em #280415');
    panel(.744,.148,rot+'translate3d(0,-.254em,.367em) rotateY(180deg)','linear-gradient(#711127,#af2436 91%,#ffce72)');
    sides.push([body,lid]);
  }
  const cap=panel(.742,.742,'translateY(-.328em) rotateX(90deg)',silk+','+crossBand+','+velvet,rim);
  panel(.684,.684,'translateY(.386em) rotateX(90deg)','radial-gradient(ellipse,#ffcc79,#933049 58%,#44051a)',rim);
  panel(.742,.742,'translateY(-.326em) rotateX(-90deg)','#740e23',rim);
  panel(.684,.684,'translateY(.389em) rotateX(-90deg)',silk+','+crossBand+',#ab0c28',rim);
  // Four curved loops built from tangent strips of gold ribbon.
  for(let k=0;k<4;k++){
    const pt=a=>[.155*(1-Math.cos(a)), -.35-.083*(1-Math.cos(a))-.081*sin(a)];
    for(let j=0;j<16;j++){
      const [x,y]=pt(j*PI/8),[u,v]=pt((j+1)*PI/8);
      const turn=Math.atan2(v-y,u-x);
      const strip=panel(Math.hypot(u-x,v-y)+.008,.105,'rotateY('+(k*90+18)+'deg) translate3d('+(x+u)/2+'em,'+(y+v)/2+'em,0) rotateZ('+turn+'rad) rotateX(90deg)','linear-gradient(#ffb626,#fff2a7 45%,#f29c14 86%,#ffe07c)');
      strip.style.backfaceVisibility='visible';
      strip.style.filter='brightness('+(.84+.23*Math.cos(turn))+')';
    }
  }
  for(let k=0;k<4;k++){
    const knot=panel(.147,.145,'translateY(-.41em) rotateY('+k*45+'deg)','radial-gradient(circle at 38% 28%,#fffdd8,#ffcd47 44%,#ba580e)');
    knot.style.borderRadius='50%';knot.style.backfaceVisibility='visible';
  }
  let lastYaw=Infinity,lastPitch=Infinity;
  function turnGift(yaw,pitch){
    if(abs(yaw-lastYaw)<.0006&&abs(pitch-lastPitch)<.0006)return;
    lastYaw=yaw;lastPitch=pitch;
    parcel.style.transform='rotateX('+pitch+'rad) rotateY('+yaw+'rad)';
    sides.forEach(([body,lid],i)=>{
      const a=yaw+i*PI/2;
      const light=.82+.28*pow(max(0,cos(a-.52)*cos(pitch+.3)),9)+.27*cos(a)*cos(pitch)-.22*sin(a)+.1*cos(a)*sin(pitch);
      body.style.filter=lid.style.filter='brightness('+light.toFixed(2)+')';
    });
    cap.style.filter='brightness('+(.97-.18*sin(pitch)).toFixed(2)+')';
  }
  function computeLayout(){
    const {w,h}=scene;
    const width=min(w*.195,h*.119,147), mailW=(1.3*4/9)*min(w*.187,h*.103,118);
    dimensions={width,mailW};
    mail.style.width=mail.style.height=Math.max(44,mailW)+'px';
    parcel.style.fontSize=mailW+'px';
    ui.style.setProperty('--card',width+'px');ui.style.setProperty('--mail',mailW+'px');
  }
  scene.onResize=computeLayout;computeLayout();
  function place(el,x,y,z,scale,spin,turn,tilt=0) {
    el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) perspective(780px) rotateZ('+spin+'deg) rotateY('+turn+'deg) rotateX('+tilt+'deg) scale('+scale+')';
    el.style.zIndex=String(25+Math.round(z*11));
  }
  let ducked=false;
  function frame(k) {
    if(!greetingDone&&(scene.age>=3.29||scene.target)){
      greetingDone=true;
      if(!scene.target)startDedication();
    }
    if(dedication)dedication(performance.now());
    const gleamTime=(performance.now()-(scene.liftAt||-10000))/1000;
    scene.giftGlow=unveiling?sin(PI*clamp(gleamTime/.79)):0;
    const talking=!!scene.helloBusy&&!scene.target;
    ducked=talking;
    if(!audio.paused){
      const end=audio.duration-audio.currentTime;
      const edge=audio.duration>3?ease(min(audio.currentTime/.38,end/.55)):1;
      const desired=((talking||voicing)?.15:.52)*edge;
      const gap=desired-audio.volume;
      if(abs(gap)>.0005)audio.volume+=gap*(edge<1?.46:.18);
    }

    if(!k && !scene.target){orbit.hidden=true;return}
    const {cx,cy,angle,time:t,w,h,spanX,spanY}=scene;
    const pitch=Math.asin(sin(scene.pitch));
    const {width,mailW}=dimensions;
    const openTime=t-(scene.opened||0);
    const layout=cards.map((el,i)=>{
      const [xx,yy,zz,spin0,turn0,mag]=memory[i],ph=i*5.46;
      const p=scene.project(xx+.056*sin(openTime*.55+ph),yy+.036*sin(openTime*.76+i),zz+.055*cos(openTime*.68-i));
      p.zoom=min(1.4,p.zoom)*(scene.spaceZoom||1);
      const scale=min(1.32,(.11+.92*p.zoom)*mag);
      const size=width*scale;
      const start=clamp((k-.061-i*.019)/.874);
      const bloom=1-pow(1-start,3)+.117*sin(PI*start);
      // Cùng góc nhìn với các hạt, giữ mép ảnh trong tầm chạm.
      let x=cx+p.x*p.zoom*spanX,y=cy+p.y*p.zoom*spanY*.91;
      const margin=size*.81;
      x=max(margin,min(w-margin,x));y=max(cy-(h-cy)*.78+margin*.51,min(h*.934-margin,y));
      const spin=spin0+13*sin(ph+openTime*.62)+17*sin(angle+i*.5)+pitch*14;
      const rawTilt=sin(ph+openTime*.73)*22-pitch*25;
      const turn=turn0+23*sin(openTime*.6+ph)+angle*57.296;
      const screen=cos(turn*PI/180);
      let yaw=Math.acos(min(1,max(.19,abs(screen))))*180/PI;
      yaw*=Math.sign(sin(turn*PI/180)*screen);
      const tilt=rawTilt*ease(abs(screen)*3.7);
      const face=el.matches(':hover')&&!scene.dragging&&matchMedia('(hover:hover)').matches;
      return {el,x,y,z:p.z,scale,size,spin,tilt,yaw,bloom,start,face};
    });
    // Giữ vùng bấm vào phong thư và tâm mỗi ảnh ngay cả khi các ảnh lướt qua nhau.
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<layout.length;i++){
        const a=layout[i];
        for(let j=-1;j<i;j++){
          const b=layout[j];
          const dx=a.x-(b?b.x:cx),dy=a.y-(b?b.y:cy);
          const distance=Math.hypot(dx,dy)||.001;
          const limit=b?(a.size+b.size)*.556:mailW*.72+a.size*.69;
          if(distance>=limit)continue;
          const push=(limit-distance)*(b?.49:1);
          a.x+=dx/distance*push;a.y+=dy/distance*push;
          if(b){b.x-=dx/distance*push;b.y-=dy/distance*push}
        }
        a.x=max(a.size*.78,min(w-a.size*.78,a.x));a.y=max(a.size*.68+h*.145,min(h*.934-a.size*.65,a.y));
      }
    }
    layout.forEach(({el,x,y,z,scale,spin,tilt,yaw,bloom,start,face},i)=>{
      el.style.opacity=String(ease(start*3)*min(1,.94+.1*z));
      const fold=(1-min(1,bloom))*(i%2?-1:1);
      const focus=el.focusRatio=(el.focusRatio||0)+((face?1:0)-(el.focusRatio||0))*(scene.reduced?1:.18);
      const shown=max(.01,scale*bloom)*(1+.1*focus)*(1-.29*(scene.retreat||0));
      const softness=clamp(-z*.84)*(1-focus);
      el.style.filter=softness>.07?'blur('+softness.toFixed(2)+'px)':'none';
      el.style.setProperty('--shine',Math.round(48+64*sin(angle+i*1.73+t*.19))+'%');
      // Project the bounding sphere so a tilted photo stays inside the viewport.
      const radius=width*shown*.798;
      const pad=min(min(w,h)*.49,6+radius/Math.sqrt(max(.5,1-(radius/780)**2)));
      const px=max(pad,min(w-pad,cx+(x-cx)*bloom));
      const py=max(pad,min(h-pad,cy+(y-cy)*bloom));
      place(el,px,py,z,shown,spin*(1-.85*focus)+fold*82,yaw*(1-.94*focus)+fold*204,tilt*(1-.93*focus));
    });
    const env=ease((k-.34)/.52);
    mail.style.opacity=String(env);
    if(!unveiling)turnGift(angle-.52+(1-env)*2.1,scene.pitch-.35);
    if(!unveiling)mail.style.filter='drop-shadow(0 0 '+(10+4*sin(t*2))+'px #ffd58888)';
    place(mail,cx,cy-6+sin(t*1.56)*3,2,env*(1-.32*(scene.retreat||0))*(1+.012*sin(t*1.55)),sin(t*.79)*3,0,0);
    orbit.inert=k<.56||!scene.target;
  }
  // The dedication plays once, just after the star lights up.
  let greetingDone=false,dedication;
  function startDedication(){
    const caption=document.createElement('canvas');
    caption.setAttribute('role','img');
    caption.setAttribute('aria-label','Quà Noel cho Thanh Trúc nhá :))');
    caption.style.cssText='position:absolute;pointer-events:none;z-index:4';
    ui.append(caption);
    const small=scene.w<700||scene.w<scene.h;
    const width=Math.round(min(540,scene.w*(small?.42:.355)));
    const fontSize=min(52,width*(small?.157:.119));
    const rows=small?['Quà Noel cho','Thanh Trúc','nhá :))']:['Quà Noel cho','Thanh Trúc nhá :))'];
    const height=Math.ceil(fontSize*(rows.length*1.38+2.3));
    const density=min(2,devicePixelRatio||1);
    caption.width=Math.round(width*density);caption.height=Math.round(height*density);
    const ctx=caption.getContext('2d'),stencil=document.createElement('canvas');
    stencil.width=width;stencil.height=height;
    const pen=stencil.getContext('2d');
    function writeLines(g){
      g.textAlign='center';g.textBaseline='middle';
      rows.forEach((str,i)=>{
        const size=fontSize*(i===1?1:.81);
        g.font='italic '+(i===1?'bold ':'')+size+'px Georgia, "Times New Roman",serif';
        g.fillStyle=i===1?'#fff0b3':'#fff9e7';
        g.fillText(str,width/2,fontSize*(1.21+i*1.35),width*.94);
      });
    }
    writeLines(pen);
    const rgba=pen.getImageData(0,0,width,height).data,stars=[];
    const stride=width<230?1:2;
    for(let y=0;y<height;y+=stride)for(let x=0;x<width;x+=stride){
      if(rgba[4*(y*width+x)+3]>94)stars.push({x,y,ph:Math.random()*PI*2,q:Math.random()});
    }
    ctx.scale(density,density);
    const start=performance.now(),flakes=treeSnow.getAnimations({subtree:true});
    flakes.forEach(a=>a.pause());scene.secret=true;
    const shade=document.createElement('div');
    shade.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3;background:#01112c';
    ui.insertBefore(shade,caption);
    const stop=()=>{
      caption.remove();shade.remove();scene.secret=false;flakes.forEach(a=>a.play());dedication=null;
    };
    dedication=now=>{
      const t=(now-start)/1000;
      if(scene.target||t>=7.3){stop();return}
      const enter=scene.reduced?1:ease(t/1.15),out=ease((t-5.35)/1.85);
      const left=scene.w*(small?.007:.031);
      const top=small?max(6,scene.top-fontSize*2.45):scene.top+scene.size*.32-height*.47;
      const ratio=min(1,scene.w*(scene.w<scene.h?.42:.36)/width);
      Object.assign(caption.style,{left:left+'px',top:top+'px',width:width*ratio+'px',height:height*ratio+'px'});
      shade.style.opacity=String(.35*enter*(1-out));
      ctx.clearRect(0,0,width,height);
      ctx.save();ctx.globalAlpha=enter*(1-ease(out*2.9))*.87;
      ctx.shadowColor='#ffc066';ctx.shadowBlur=9;writeLines(ctx);ctx.restore();
      if(scene.reduced)return;
      for(const b of stars){
        const scatter=1-ease((t-.38*b.q)/.86);
        const u=ease((out-.23*b.q)/.77);
        const px=b.x+scatter*34*cos(b.ph)+u*11*sin(t*2+b.ph);
        const py=b.y-scatter*(10+26*b.q)+u*u*(height*.53+30*b.q);
        ctx.globalAlpha=(1-u)*(.65+.31*sin(t*3.3+b.ph))*(1-scatter*.85);
        ctx.fillStyle=u>.1?'#fff':b.q>.47?'#fffde0':'#ffda85';
        const r=(stride===1?.8:1.36)+b.q*.43;
        ctx.fillRect(px,py,r,r);
        if(b.q>.981&&sin(t*3.3+b.ph)>.73){ctx.fillRect(px-2,py,6,.82);ctx.fillRect(px,py-2,.82,6)}
      }
    };
  }
  const treeSnow=document.createElement('div');
  treeSnow.className='tree-snow';
  treeSnow.setAttribute('aria-hidden','true');
  treeSnow.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3;transition:opacity .42s';
  ui.append(treeSnow);
  if(!scene.reduced){
    const total=innerWidth<600?7:12;
    for(let i=0;i<total;i++){
      const star=document.createElement('span');
      star.textContent=i%3?'❄':'❅';
      const x=4+(i+.25)*92/total, size=12+(i*7%13), duration=12500+(i*1319%8300);
      star.style.cssText='position:absolute;top:-32px;color:#e5faff;text-shadow:0 0 7px #80dcff;font-family:Arial,sans-serif;line-height:1;left:'+x+'%;font-size:'+size+'px;opacity:'+(.38+.08*(i%5));
      treeSnow.append(star);
      const phase=i*2.4,sway=12+(i%4)*4,turn=i%2?1:-1;
      const frames=Array.from({length:49},(_,j)=>{
        const u=j/48,a=u*PI*2;
        const x=sway*(sin(a*1.56+phase)+.32*sin(3.4*a+phase)) + 9*sin(a+.4);
        const y=100*u+1.1*sin(1.86*a+phase);
        const spin=i*31+turn*(u*142+23*sin(1.7*a+phase));
        return {transform:'translate3d('+x+'px,calc('+y+'dvh + '+u*78+'px),0) rotate('+spin+'deg) scaleX('+(.82+.17*cos(a*2+phase))+')'};
      });
      star.animate(frames,{duration,delay:-duration*((.08+i*.618034)%1),iterations:Infinity});
    }
  }
  scene.onFrame=frame;
  function change(open) {
    if(Boolean(scene.target)===open)return;
    soundFor('wind'); fingers.clear();pinch=null;scene.spaceZoom=1;
    if(!open){sequence++;unveiling=false;hood.getAnimations().forEach(a=>a.cancel())}
    santa.hidden=open;if(open){quietSanta();scene.stopGreeting?.()}
    treeSnow.style.opacity=open?"0":"1";
    scene.target=Number(open);scene.age=10;
    if(!open){for(const f of flakes)f.remove();flakes.clear()}
    scene.dragging=false;drag=null;dragged=false;orbit.classList.remove('moving');
    scene.speed=0;scene.pitchV=0;scene.hot=false;
    if(open){
      orbit.inert=true;orbit.hidden=false;
      scene.angle=0;scene.pitch=0;scene.opened=scene.time;scene.idle=0;
    }
    treeBtn.hidden=begin.hidden=open;
    $('home').hidden=$('guide').hidden=!open;
    computeLayout();
    if(open)$('home').focus({preventScroll:true});else treeBtn.focus({preventScroll:true});
  }
  treeBtn.onclick=begin.onclick=()=>change(true);
  $('home').onclick=()=>change(false);
  for(const el of [treeBtn,begin]){
    el.onpointerenter=()=>{scene.hot=true};
    el.onpointerleave=()=>{scene.hot=false};
  }
  let drag=null,dragged=false,popped=false;
  // Keep the snow in the active layer, including a newly opened photo or letter.
  const flakes=new Set();
  function scatter(x,y,trail=false,treeTap=false){
    if(scene.reduced||(!treeTap&&(!scene.target||scene.mix<.55)))return;
    const layer=viewer.open?viewer:letter.open?letter:ui;
    const box=layer.getBoundingClientRect();
    x=(x-box.left)*layer.clientWidth/Math.max(1,box.width);
    y=(y-box.top)*layer.clientHeight/Math.max(1,box.height);
    const n=trail?2:12, phase=Math.random()*2*PI;
    const radius=min(1,max(.68,scene.w/650));
    for(let i=0;i<n;i++){
      if(flakes.size>=54) {
        const oldest=flakes.values().next().value;
        oldest.remove();flakes.delete(oldest);
      }
      const flake=document.createElement('span');
      flake.className='orbit-snow';
      flake.setAttribute('aria-hidden','true');
      flake.textContent=i%3===0?'❅':'❄';
      const size=(trail?9+Math.random()*8:12+Math.random()*11)*radius;
      const a=phase+(i+Math.random()*.45)*2*PI/n;
      const r=(trail?12+Math.random()*25:45+Math.random()*55)*radius;
      const dx=cos(a)*r,dy=sin(a)*r-(trail?7:13);
      const spin=(Math.random()-.5)*300;
      flake.style.cssText='position:absolute;z-index:200;pointer-events:none;user-select:none;line-height:1;font-family:Arial,sans-serif;left:'+x+'px;top:'+y+'px;font-size:'+size+'px;color:'+(i%2?'#f4fdff':'#abefff')+';text-shadow:0 0 5px #85e9ff,0 0 10px #61caff;will-change:transform,opacity';
      layer.append(flake);flakes.add(flake);
      const pose=(u,fall,s)=>'translate(-50%,-50%) translate('+(dx*u)+'px,'+(dy*u+fall)+'px) rotate('+(spin*u)+'deg) scale('+s+')';
      const anim=flake.animate([
        {transform:pose(0,0,.28),opacity:.45},
        {transform:pose(.63,0,1),opacity:.98,offset:.28},
        {transform:pose(.91,9,.91),opacity:.78,offset:.62},
        {transform:pose(1,trail?33:39,.35),opacity:0}
      ],{duration:(trail?490:670)+Math.random()*210,easing:'linear'});
      anim.onfinish=anim.oncancel=()=>{flake.remove();flakes.delete(flake)};
    }
  }
  ui.addEventListener('pointerdown',e=>{
    if(scene.pal.contains(e.target)||santa.contains(e.target)||scene.target||scene.mix>.01||!e.isPrimary||e.button!==0||musicButton.contains(e.target)||$('home').contains(e.target))return;
    scatter(e.clientX,e.clientY,false,true);
  },true);
  orbit.addEventListener('click',e=>{
    if(e.detail&&popped){popped=false;e.stopImmediatePropagation();e.preventDefault()}
  },true);

  let snowAt=-Infinity;
  const fingers=new Map();
  let pinch=null;
  orbit.style.touchAction='none';
  function separation(){
    const [a,b]=fingers.values();
    return max(12,Math.hypot(a.x-b.x,a.y-b.y));
  }
  orbit.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||!scene.target)return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size>=2){
      pinch={span:separation(),zoom:scene.spaceZoom||1};
      drag=null;dragged=true;popped=false;scene.dragging=true;
      scene.speed=scene.pitchV=0;orbit.classList.add('moving');
      e.target.setPointerCapture(e.pointerId);
    }
  },true);
  orbit.addEventListener('pointermove',e=>{
    const pt=fingers.get(e.pointerId);
    if(!pt)return;
    pt.x=e.clientX;pt.y=e.clientY;
    if(pinch&&fingers.size>=2)scene.spaceZoom=max(.72,min(1.32,pinch.zoom*separation()/pinch.span));
  },true);
  function liftFinger(e){
    if(!fingers.delete(e.pointerId)||!pinch)return;
    if(fingers.size===0){pinch=null;scene.dragging=false;orbit.classList.remove('moving')}
    else if(fingers.size>=2)pinch={span:separation(),zoom:scene.spaceZoom};
  }
  for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,liftFinger,true);
  window.addEventListener('blur',()=>{
    fingers.clear();pinch=null;drag=null;scene.dragging=false;orbit.classList.remove('moving');
  });
  orbit.addEventListener('pointerdown',e=>{
    if(pinch)return;
    if(drag||!e.isPrimary||e.button!==0)return;
    dragged=false;
    popped=false;
    const touch=e.pointerType!=='mouse',overButton=!!e.target.closest('button');
    const hit=scene.pickOrnament(e.clientX,e.clientY,touch,overButton);
    drag={hit,touch,overButton,id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,startX:e.clientX,startY:e.clientY};
    // Gắn bắt con trỏ vào phần tử được chạm để một cú bấm vẫn đến ảnh đó.
    e.target.setPointerCapture(e.pointerId);
  });
  orbit.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!dragged&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<(drag.touch?10:6))return;
    if(!dragged){
      dragged=true;scene.dragging=true;scene.speed=0;scene.pitchV=0;
      orbit.classList.add('moving');
    }
    if(e.timeStamp-snowAt>=42){
      scatter(e.clientX,e.clientY,true);
      snowAt=e.timeStamp;
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const da=dx*4.3/scene.w,dp=dy*3.3/scene.h;
    const dt=max(9,e.timeStamp-drag.t)*.001;
    scene.angle+=da; scene.pitch+=dp;
    const blend=1-Math.exp(-dt*28);
    scene.speed+=(max(-3.7,min(3.7,da/dt))-scene.speed)*blend;
    scene.pitchV+=(max(-1.7,min(1.7,dp/dt))-scene.pitchV)*blend;
    drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
  });

  let fxLimiter,noiseBuffer,lastChime=-1;
  function soundFor(kind,x=innerWidth/2){
    const now=performance.now();
    if(!audioWanted||document.hidden||now-lastChime<55)return;
    lastChime=now;
    try{
      const ac=bellCtx||(bellCtx=new (window.AudioContext||window.webkitAudioContext)());
      if(ac.state==='suspended')ac.resume().catch(()=>{});
      if(!fxLimiter){
        fxLimiter=ac.createDynamicsCompressor();
        fxLimiter.threshold.value=-7;fxLimiter.knee.value=5;fxLimiter.ratio.value=12;
        fxLimiter.attack.value=.002;fxLimiter.release.value=.14;
        fxLimiter.connect(ac.destination);
      }
      const bus=ac.createGain();
      bus.gain.value=(kind===5||kind===6||kind==='card')?2.05:1.65;
      if(ac.createStereoPanner){
        const pan=ac.createStereoPanner();pan.pan.value=clamp(x/innerWidth)*1.35-.675;
        bus.connect(pan);pan.connect(fxLimiter);
      }else bus.connect(fxLimiter);
      const t=ac.currentTime+.007;
      function tone(f,d,v,delay=0,end=f){
        const osc=ac.createOscillator(),amp=ac.createGain(),a=t+delay;
        osc.frequency.setValueAtTime(f,a);osc.frequency.exponentialRampToValueAtTime(end,a+d);
        amp.gain.setValueAtTime(.0001,a);amp.gain.exponentialRampToValueAtTime(v,a+.005);
        amp.gain.exponentialRampToValueAtTime(.0001,a+d);
        osc.connect(amp).connect(bus);osc.start(a);osc.stop(a+d+.01);
      }
      function rustle(f,d,v,delay=0){
        if(!noiseBuffer){
          noiseBuffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*.7),ac.sampleRate);
          const samples=noiseBuffer.getChannelData(0);
          for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
        }
        const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),a=t+delay;
        src.buffer=noiseBuffer;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=.76;
        gain.gain.setValueAtTime(.0001,a);gain.gain.linearRampToValueAtTime(v,a+d*.15);
        gain.gain.exponentialRampToValueAtTime(.0001,a+d);
        src.connect(filter).connect(gain).connect(bus);src.start(a);src.stop(a+d);
      }
      switch(kind){
        case 'wind':rustle(430,.63,.108);rustle(880,.49,.054,.095);rustle(1550,.31,.025,.19);break;
        case 1:case 2:{
          const root=kind===1?1318.51:987.77;
          tone(root,.48,.112);tone(root*2.52,.24,.044);tone(root*1.5,.33,.053,.055);break;
        }
        case 3:tone(524,.14,.16,0,370);tone(1060,.09,.066);rustle(1150,.06,.09);break;
        case 4:
          for(const [f,d,v] of [[659,1.56,.125],[663,1.3,.05],[1318,.95,.071],[1751,.58,.04],[2670,.29,.026]])tone(f,d,v);
          tone(329.6,1.15,.043,.025);break;
        case 5:rustle(3900,.095,.18);tone(1950,.082,.08,0,970);tone(2420,.11,.065,.075,1540);break;
        case 6:for(let j=0;j<4;j++)rustle(1700+j*490,.19,.15,j*.046);tone(1568,.39,.04,.11);break;
        case 'card':rustle(2400,.073,.19);tone(810,.046,.09,0,425);rustle(1380,.12,.17,.084);break;
        case 'gift':tone(330,.18,.13,0,165);rustle(1740,.27,.14,.22);
          [659,830.61,987.77,1318.51].forEach((f,i)=>tone(f,.71,.083,.39+.081*i));break;
      }
    }catch{}
  }
  function release(e) {
    if(!drag||e.pointerId!==drag.id)return;
    if(!dragged&&e.type==='pointerup'){
      popped=scene.popOrnament(drag.hit,drag.startX,drag.startY);
      if(popped)soundFor(drag.hit.p.kind,drag.startX);
      if(!popped){
        const {startX,startY}=drag;
        requestAnimationFrame(()=>scatter(startX,startY));
      }
    }
    if(dragged){
      const coast=scene.reduced?0:1-ease((e.timeStamp-drag.t-18)/105);
      scene.speed*=coast;scene.pitchV*=coast;
    }
    drag=null;scene.dragging=false;orbit.classList.remove('moving');
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])orbit.addEventListener(name,release);
  function zoom(node,from,closing=false) {
    const a=from.getBoundingClientRect(),z=node.getBoundingClientRect();
    const x=a.left-z.left+(a.width-z.width)/2,y=a.top-z.top+(a.height-z.height)/2;
    const transform=getComputedStyle(node).transform;
    const first={opacity:.45,transform:'translate('+x+'px,'+y+'px) scale('+min(.8,a.width/z.width)+') rotate(-8deg) rotateY(30deg)'};
    const last={opacity:1,transform:transform==='none'?'translate(0,0)':transform};
    return node.animate(closing?[last,first]:[first,last],{duration:scene.reduced?1:closing?265:580,easing:'cubic-bezier(.2,.8,.21,1)',fill:'none'}).finished;
  }
  function setPhoto(index,animate) {
    if(!cards.length)return;
    if(animate)soundFor('card');
    const before=current;current=(index+cards.length)%cards.length;
    const orig=cards[current].querySelector('img');
    full.src=orig.dataset.original||orig.src;full.alt='Ảnh kỷ niệm '+(current+1);
    $('count').textContent=(current+1)+' / '+cards.length;
    $('pager').hidden=cards.length<2;
    if(animate&&!scene.reduced)print.animate([{opacity:.5,translate:(index>before?50:-50)+'px 0'},{opacity:1,translate:'0 0'}],{duration:290,easing:'ease-out'});
  }

  const note=$('message'),prose=note.textContent;
  let writing=0;
  function finishNote(){
    cancelAnimationFrame(writing);writing=0;note.textContent=prose;
  }
  function beginNote(){
    if(scene.reduced||!prose)return;
    const chars=Array.from(prose),start=performance.now()+260;
    const step=min(29,8200/chars.length);
    let last=-1;
    function draw(now){
      const n=max(0,Math.floor((now-start)/step));
      if(n>=chars.length){finishNote();return}
      if(last!==n){note.textContent=chars.slice(0,n).join('');last=n}
      writing=requestAnimationFrame(draw);
    }
    note.textContent='';writing=requestAnimationFrame(draw);
  }
  $('paper').addEventListener('click',finishNote);
  $('paper').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')finishNote()});
  function glitter(layer,x,y,hearts){
    if(scene.reduced)return;
    for(let j=0;j<18;j++){
      const e=document.createElement('span'),a=j*2.4,r=42+((j*37)%99);
      e.textContent=hearts&&j%3===0?'♥':'✦';
      e.setAttribute('aria-hidden','true');
      e.style.cssText='position:fixed;pointer-events:none;z-index:9999;left:'+x+'px;top:'+y+'px;color:'+(hearts&&j%3===0?'#ff8198':'#fff2bf')+';font-size:'+(9+j%5*2)+'px;text-shadow:0 0 8px #ffc96e';
      layer.append(e);
      const dx=cos(a)*r,dy=hearts?-r:sin(a)*r;
      const anim=e.animate([{opacity:0,transform:'scale(.3)'},{offset:.2,opacity:1},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(1.25) rotate('+sin(a)*35+'deg)'}],{duration:580+j%5*60,easing:'ease-out'});
      anim.onfinish=anim.oncancel=()=>e.remove();
    }
  }
  function showPhoto(card) {
    if(unveiling)return;
    const rect=card.getBoundingClientRect();
    if(viewer.open||letter.open||!cards.includes(card))return;
    soundFor('card',rect.left+rect.width/2);
    setPhoto(cards.indexOf(card),false);viewer.showModal();zoom(print,card);glitter(viewer,rect.left+rect.width/2,rect.top+rect.height/2,false);
  }
  mail.addEventListener('click',async e=>{
    if(e.detail&&dragged)return;
    if(unveiling||viewer.open||letter.open||!scene.target)return;
    soundFor('gift');
    const seq=++sequence;
    if(!scene.reduced){
      unveiling=true;
      const rect=mail.getBoundingClientRect();
      const approach=parcel.animate([{transform:parcel.style.transform},{transform:'rotateX(-.29rad) rotateY(-.43rad) scale(1.84)'}],{duration:410,easing:'ease-out',fill:'forwards'});
      await approach.finished;
      if(seq!==sequence){approach.cancel();return}
      scene.liftAt=performance.now();
      const lift=hood.animate([{transform:'translateY(0)'},{transform:'translateY(-.68em) rotateZ(-16deg)',offset:.63},{transform:'translateY(-.54em) rotateZ(-10deg)'}],{duration:780,easing:'ease-out',fill:'forwards'});
      mail.animate([{filter:'none'},{filter:'drop-shadow(0 0 19px #ffe99e)'},{filter:'none'}],{duration:780});
      glitter(document.body,rect.left+rect.width/2,rect.top+rect.height*.41,true);
      try{await lift.finished}catch{return}finally{approach.cancel();lift.cancel();if(seq===sequence)unveiling=false}
    }
    if(seq!==sequence||!scene.target||viewer.open||letter.open)return;
    letter.showModal();beginNote();$('paper').scrollTop=0;zoom($('paper'),mail);
  });
  const step=d=>setPhoto(current+d,true);
  $('prior').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  let touch;
  print.style.touchAction='none';
  print.addEventListener('touchcancel',()=>{touch=null});
  print.addEventListener('touchstart',e=>touch=e.touches.length===1?e.touches[0]:null,{passive:true});
  print.addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(dy>max(52,min(92,innerHeight*.085))&&dy>abs(dx)*1.32){dismiss(viewer);return}
    if(abs(dx)>36&&abs(dx)>abs(dy))step(dx>0?-1:1);
  },{passive:true});
  async function dismiss(dlg) {
    if(closed||!dlg.open)return;closed=true;
    const photo=dlg===viewer;if(!photo)finishNote();
    try{await zoom(photo?print:$('paper'),photo?cards[current]:mail,true)}finally{dlg.close();closed=false}
  }
  for(const dlg of [viewer,letter]){
    dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss(dlg)});
    dlg.querySelector('.close').onclick=()=>dismiss(dlg);
    dlg.addEventListener('click',e=>{if(e.target.classList.contains('stage'))dismiss(dlg)});
  }
  document.addEventListener('keydown',e=>{
    if(viewer.open){
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')step(e.key==='ArrowRight'?1:-1);
      return;
    }
    if(letter.open||!scene.target)return;
    if(e.key==='Escape')change(false);
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')scene.angle+=e.key==='ArrowRight'?.25:-.25;
  });
  let last=performance.now(),resizeFrame=0;
  function fit(){
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{scene.resize();scene.update(0)});
  }
  if(window.ResizeObserver)new ResizeObserver(fit).observe(ui);
  window.addEventListener('resize',fit);document.fonts.ready.then(fit);
  let activeAt=performance.now();
  const wake=()=>{activeAt=performance.now()};
  for(const ev of ['pointerdown','keydown','pointerup','visibilitychange'])document.addEventListener(ev,wake,true);
  document.addEventListener('visibilitychange',()=>{last=performance.now()});
  function tick(now){
    if(!document.hidden){
      scene.throttled=!scene.dragging&&scene.target===scene.mix&&!unveiling&&!scene.helloBusy&&(viewer.open||letter.open||now-activeAt>12500);
      const interval=viewer.open||letter.open?40:30;
      if(scene.throttled&&now-last<interval-1){requestAnimationFrame(tick);return}
      const dt=min(.10,(now-last)/1000);
      if(!scene.reduced||scene.dragging||scene.target!==scene.mix||now-last>150){
        scene.viewerOpen=viewer.open;scene.update(max(0,dt)); last=now;
      }
    }else last=now;
    requestAnimationFrame(tick);
  }
  scene.update(0);requestAnimationFrame(tick);
})();
