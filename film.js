(() => {
  'use strict';
  // Edit these paths to replace the media. Paths are relative to index.html.
  const MEDIA = {
    "audioSrc": "./love.mp3",
    "photoSrcs": ["./1.jpg", "./2.jpg", "./3.jpg", "./4.jpg", "./5.jpg",
      "./6.jpg", "./7.jpg", "./8.jpg", "./9.jpg", "./10.jpg"]
  };
  const INTRO_DURATION = 6.0; // Change this to move the explosion and song start.
  const W = 1920, H = 1080, FADE = 1.2;
  const $ = id => document.getElementById(id);
  const assetUrls = new Map();
  function asset(name) {
    const data = window.EMBEDDED_MEDIA?.[name];
    if (!data) return name;
    if (!assetUrls.has(name)) {
      const split=data.indexOf(','), mime=data.slice(5,data.indexOf(';'));
      const raw=atob(data.slice(split+1)), bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      assetUrls.set(name,URL.createObjectURL(new Blob([bytes],{type:mime})));
    }
    return assetUrls.get(name);
  }
  const canvas = $('film'), ctx = canvas.getContext('2d'), audio = $('audio');
  const lyrics = [
    'Я захожу с какой-то дурой в номер просто потому',
    'Что мне страшно оставаться одному',
    'Она хочет меня знать, разделить со мной уют',
    'Созерцаю красоту, она думает про семью',
    'Я думаю про братву, мы снова едем в Москву',
    'Чем выше, тем меньше тех, кто знает, как же я живу',
    'С траблами помогу, согрею, переведу',
    'Но только эти ноты я рад видеть всегда',
    'Шли бы вы в пизду, индустриальные создания',
    'У них даже клэпы, блять, одни на всю компанию',
    'Тайпят и продавливают свою катавасию',
    'Трогают мою родную своими грязными руками',
    'Гордятся углами, проёбывают тайминг',
    '808-й не в тон, блять, ты не уважаешь его',
    'По другую сторону все это разбирают',
    'Ставят оценки, оказывают на детей влияние',
    'Фрики узурпируют ТГ-каналы',
    'Можно продать всё что угодно, и неважно, чем оно пахнет',
    'Утром хочется драться, вечером просто плакать',
    'Жалуюсь и токсичу, я самый плохой подарок',
    'Но я тебя люблю, ведь ты была со мной в подвалах',
    'Старых и страшных зданий',
    'В разных городах, плеерах, универмагах',
    "На виниле, и в AirPods'ах",
    "В Яндекс, в Appl'e и в Spoti",
    'В колл-центре, в магнитоле',
    'Когда я был ещё офик',
    'В депрессивной метрохе',
    'С тобой залетали в топы',
    'С тобой хоронил родных',
    'С тобой смотрел закат на море',
    'И я тебя люблю', 'И я тебя люблю', 'И я тебя люблю'
  ];
  // Timings from the 119 second LRCLIB entry. Lines split in the supplied
  // text use proportional offsets within their original timestamp.
  const referenceTimes = [0, 3.53, 6.71, 10.23, 13.97, 17.65, 21.52, 25.22, 29.18, 32.99, 36.4, 39.93, 43.86, 47.56, 51.39, 54.62, 58.58, 61.78, 65.86, 69.53, 73.43, 76.74, 79.07, 81.95, 83.66, 86.19, 87.88, 90.16, 91.53, 93.44, 94.96, 99.1, 102.87, 107.03];
  const acts = [
    {tag:'ACT I · НАЧАЛО ИСТОРИИ', title:['Наша','история'], color:'112,153,226'},
    {tag:'ACT II · ИСКРА', title:['Та самая','искра'], color:'228,126,155'},
    {tag:'ACT III · НАШ ДОМ', title:['Тепло','вдвоём'], color:'228,161,99'},
    {tag:'ACT IV · 1 ГОД ВМЕСТЕ', title:['Один год','вместе'], color:'246,187,108'}
  ];
  const photos = [], backgrounds = [];
  let songDuration = 0, position = 0, playing = false, ready = false;
  let introEpoch = 0, lastPaint = 0, lastScene = -1, lastSoundTime = -1;
  let audioContext, quietTimer, noticeTimer;
  const duration = () => INTRO_DURATION + songDuration;
  function notify(message, persistent = false) {
    const el = $('notice');
    clearTimeout(noticeTimer);
    el.textContent = message; el.classList.add('show');
    if (!persistent) noticeTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }
  const clamp = (n,lo=0,hi=1) => Math.max(lo,Math.min(hi,n));
  const time = n => {
    n = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    return String(Math.floor(n/60)).padStart(2,'0') + ':' + String(n%60).padStart(2,'0');
  };
  function rounded(g,x,y,w,h,r) {
    r=Math.min(r,w/2,h/2); g.beginPath();
    g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
    g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
  }
  function cover(g,im,x,y,w,h,zoom=1,cx=.5,cy=.5) {
    const iw=im.naturalWidth || im.width, ih=im.naturalHeight || im.height;
    const scale=Math.max(w/iw,h/ih)*zoom, dw=iw*scale, dh=ih*scale;
    g.drawImage(im,x+(w-dw)*cx,y+(h-dh)*cy,dw,dh);
  }
  function heart(g,x,y,s,color) {
    g.save();g.translate(x,y);g.scale(s/20,s/20);g.fillStyle=color;g.beginPath();
    g.moveTo(0,8);g.bezierCurveTo(-3,4,-10,0,-10,-5);
    g.bezierCurveTo(-10,-11,-3,-12,0,-6);
    g.bezierCurveTo(3,-12,10,-11,10,-5);
    g.bezierCurveTo(10,0,3,4,0,8);g.fill();g.restore();
  }
  function text(g,str,x,y,font,color,align='left') {
    g.font=font;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y);
  }
  function wrap(g,str,width) {
    const result=[];let line='';
    for (const word of str.split(' ')) {
      const next=line ? line+' '+word : word;
      if(line && g.measureText(next).width>width){result.push(line);line=word;} else line=next;
    }
    if(line)result.push(line);return result;
  }
  function makeBackground(im) {
    const small=document.createElement('canvas');small.width=960;small.height=540;
    const g=small.getContext('2d');
    g.filter='blur(18px)';cover(g,im,-35,-35,1030,610,1.04);g.filter='none';
    return small;
  }
  function imageAt(src) {
    return new Promise(resolve => {
      const im=new Image();
      im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src;
    });
  }
  async function preload() {
    const audioReady = (async () => {
      let src=asset(MEDIA.audioSrc);
      if((location.protocol==='https:' || location.protocol==='http:') && !src.startsWith('blob:')) {
        const response=await fetch(src);
        if(!response.ok)throw new Error('Не удалось загрузить музыку');
        src=URL.createObjectURL(await response.blob());
      }
      await new Promise((resolve,reject) => {
        audio.addEventListener('canplay',resolve,{once:true});
        audio.addEventListener('error',()=>reject(new Error('Не удалось загрузить музыку')),{once:true});
        audio.src=src;audio.load();
      });
    })();
    const images = MEDIA.photoSrcs.map(async path => {
      const im=await imageAt(asset(path));
      if(!im)throw new Error('Не удалось загрузить '+path);
      return im;
    });
    const [loaded] = await Promise.all([Promise.all(images),audioReady]);
    loaded.forEach((im,i)=>{photos[i]=im;backgrounds[i]=makeBackground(im);});
    songDuration=audio.duration;
    if(!Number.isFinite(songDuration) || songDuration<=0)throw new Error('Не удалось определить длительность музыки');
    ready=true;
  }
  const actIndex = i => i<3 ? 0 : i<5 ? 1 : i<8 ? 2 : 3;
  function scene(i,progress,motion={}) {
    const im=photos[i];if(!im)return;
    const act=acts[actIndex(i)];
    ctx.drawImage(backgrounds[i],0,0,W,H);
    ctx.fillStyle='rgba(15,10,26,.68)';ctx.fillRect(0,0,W,H);
    let g=ctx.createRadialGradient(960,480,80,960,480,1050);
    g.addColorStop(0,'rgba('+act.color+',.22)');g.addColorStop(1,'rgba(14,8,25,.22)');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    g=ctx.createLinearGradient(0,0,W,0);
    g.addColorStop(0,'rgba(17,12,30,.68)');g.addColorStop(.36,'rgba(17,12,30,.16)');
    g.addColorStop(.65,'rgba(17,12,30,.16)');g.addColorStop(1,'rgba(17,12,30,.70)');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);

    // A portrait frame keeps the original composition visible on a wide screen.
    const x=684,y=30,w=552,h=984;
    ctx.save();
    ctx.globalAlpha*=motion.opacity ?? 1;
    ctx.translate(x+w/2+(motion.x||0),y+h/2+(motion.y||0));
    ctx.rotate(motion.rotation||0);ctx.scale(motion.scale||1,motion.scale||1);
    ctx.translate(-x-w/2,-y-h/2);
    ctx.save();ctx.shadowColor='rgba('+act.color+',.42)';ctx.shadowBlur=42;
    rounded(ctx,x,y,w,h,22);ctx.fillStyle='#2d2034';ctx.fill();ctx.restore();
    ctx.save();rounded(ctx,x,y,w,h,22);ctx.clip();
    const phase=i%3;
    const zoom=phase===0 ? 1.015+progress*.045 : phase===1 ? 1.06-progress*.045 : 1.035+progress*.025;
    cover(ctx,im,x,y,w,h,zoom,phase===2 ? .35+progress*.3 : .5,.5);
    ctx.restore();
    rounded(ctx,x,y,w,h,22);ctx.strokeStyle='rgba(255,233,212,.38)';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();

    // The chapter typography lives in the space beside the portrait.
    text(ctx,'S  ♥  A',100,85,'600 26px Arial','#f7c3cc');
    text(ctx,'SONYA × ANTON',100,128,'600 18px Arial','rgba(255,236,229,.72)');
    ctx.fillStyle='rgba(246,187,203,.8)';ctx.fillRect(100,310,42,3);
    text(ctx,act.tag,100,350,'600 19px Arial','#f5bac8');
    text(ctx,i===9?'1 YEAR':act.title[0],94,440,i===9?'500 76px Georgia':'500 88px Georgia','#fff2e7');
    text(ctx,i===9?'TOGETHER':act.title[1],94,530,i===9?'500 72px Georgia':'italic 88px Georgia','#f1c1cd');
    text(ctx,'23.12.2026',100,620,'500 26px Arial','rgba(255,236,229,.83)');
    text(ctx,String(i+1).padStart(2,'0')+' / 10',100,683,'600 19px Arial','rgba(255,236,229,.58)');
    for(let k=0;k<10;k++){
      ctx.fillStyle=k===i?'#f4bbca':'rgba(255,235,225,.22)';
      rounded(ctx,100+k*35,713,25,4,2);ctx.fill();
    }
    if(i===9){
      text(ctx,'С годовщиной, Антон ♥',100,765,'600 25px Arial','#f7d198');
      text(ctx,'И я тебя люблю.',100,803,'italic 25px Georgia','#fff1df');
    }
  }
  function phone(line,elapsed) {
    const portrait=window.matchMedia('(max-width:700px) and (orientation:portrait)').matches;
    const w=portrait?430:360,h=portrait?360:650;
    const x=portrait?745:1430,y=portrait?655:175;
    const header=portrait?84:128, font=portrait?28:24, lh=portrait?34:30;
    ctx.save();ctx.translate(x,y);
    ctx.shadowColor='#0009';ctx.shadowBlur=32;ctx.shadowOffsetY=14;
    rounded(ctx,0,0,w,h,portrait?28:42);ctx.fillStyle='#16121c';ctx.fill();
    ctx.shadowColor='transparent';ctx.strokeStyle='#b697aa';ctx.lineWidth=4;ctx.stroke();
    ctx.save();rounded(ctx,8,8,w-16,h-16,portrait?22:34);ctx.clip();
    const screen=ctx.createLinearGradient(0,0,w,h);
    screen.addColorStop(0,'#36283f');screen.addColorStop(1,'#1c1727');
    ctx.fillStyle=screen;ctx.fillRect(8,8,w-16,h-16);
    const top=portrait?12:42;
    if(!portrait){
      text(ctx,'9:41',25,26,'600 14px Arial','#f2dfe4');
      text(ctx,'▰',w-25,26,'600 14px Arial','#f2dfe4','right');
    }
    ctx.fillStyle='#2c2238';ctx.fillRect(8,top,w-16,header-top);
    const avatarY=(top+header)/2;
    ctx.fillStyle='#a36a83';ctx.beginPath();ctx.arc(43,avatarY,22,0,Math.PI*2);ctx.fill();
    heart(ctx,43,avatarY,20,'#f9d4d9');
    text(ctx,'Антон',76,avatarY-10,'600 25px Arial','#fff3eb');
    text(ctx,'в сети',76,avatarY+17,'500 15px Arial','#d2acc1');
    const bottom=h-(portrait?28:53), contentTop=header+12, maxW=w-54;
    function messageLayout(value) {
      ctx.font='600 '+font+'px Arial';
      const lines=wrap(ctx,value,maxW-32);
      const width=Math.min(maxW,Math.max(...lines.map(s=>ctx.measureText(s).width))+34);
      return {lines,width,height:27+lines.length*lh+13};
    }
    function message(value,bottomY,count,opacity) {
      const layout=messageLayout(value), left=w-19-layout.width, topY=bottomY-layout.height;
      ctx.save();ctx.globalAlpha*=opacity;
      rounded(ctx,left,topY,layout.width,layout.height,19);
      const bubble=ctx.createLinearGradient(left,topY,w,bottomY);
      bubble.addColorStop(0,'#f2b3c8');bubble.addColorStop(1,'#d78fae');
      ctx.fillStyle=bubble;ctx.fill();
      text(ctx,'Соня',left+16,topY+16,'600 14px Arial','#75445b');
      let remaining=count;
      layout.lines.forEach((s,j)=>{
        const part=s.slice(0,Math.max(0,remaining));
        if(part)text(ctx,part,left+16,topY+33+j*lh+lh/2,'600 '+font+'px Arial','#382036');
        remaining-=s.length+1;
      });
      if(count<value.length && Math.floor(elapsed*4)%2===0){
        let chars=count, row=0;
        for(let j=0;j<layout.lines.length;j++){
          row=j;if(chars<=layout.lines[j].length)break;
          chars-=layout.lines[j].length+1;
        }
        const part=layout.lines[row].slice(0,Math.max(0,chars));
        ctx.font='600 '+font+'px Arial';
        ctx.fillStyle='#75445b';ctx.fillRect(left+17+ctx.measureText(part).width,topY+35+row*lh,2,lh-5);
      }
      ctx.restore();return topY;
    }
    ctx.save();ctx.beginPath();ctx.rect(10,contentTop,w-20,bottom-contentTop);ctx.clip();
    if(line>=0) {
      const value=lyrics[line], count=Math.min(value.length,Math.floor(clamp(elapsed/.85)*value.length));
      let y=message(value,bottom,count,1)-12;
      for(let j=line-1;j>=0 && j>=line-2;j--){
        if(y-messageLayout(lyrics[j]).height<contentTop)break;
        y=message(lyrics[j],y,lyrics[j].length,.48)-10;
      }
    }
    ctx.restore();
    if(!portrait){
      rounded(ctx,20,h-41,w-40,28,14);ctx.fillStyle='#32243a';ctx.fill();
      text(ctx,'Сообщение',35,h-27,'400 13px Arial','#c1a8bb');
    }
    ctx.restore();
    if(!portrait){
      rounded(ctx,w/2-39,12,78,14,7);ctx.fillStyle='#16121c';ctx.fill();
      text(ctx,'НАШ ЧАТ',w/2,h+42,'600 17px Arial','rgba(249,212,221,.85)','center');
    }
    ctx.restore();
  }
  // Seeded particles make playback and recorded frames follow the same motion.
  let seed=173;
  function rand(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646;}
  const snow=Array.from({length:150},()=>[rand()*W,rand()*H,1+rand()*3,12+rand()*32,rand()*6.28]);
  const hearts=Array.from({length:30},()=>[rand()*W,rand()*H,12+rand()*18,18+rand()*30,rand()*6.28]);
  function effects(t) {
    for(const [x,y,r,s,phase] of snow){
      const yy=(y+t*s)%H,xx=(x+Math.sin(t*.6+phase)*20+W)%W;
      ctx.fillStyle='rgba(255,245,241,'+(.25+r*.12)+')';
      ctx.beginPath();ctx.arc(xx,yy,r,0,Math.PI*2);ctx.fill();
    }
    for(const [x,y,s,v,phase] of hearts){
      const yy=((y-t*v)%H+H)%H,xx=x+Math.sin(t*.7+phase)*25;
      const edge=clamp(Math.min(yy,H-yy)/100);
      heart(ctx,xx,yy,s,'rgba(255,151,186,'+(.36*edge)+')');
    }
  }
  const ease = n => { n=clamp(n);return 1-Math.pow(1-n,3); };
  function pop(g,amount,x,y,draw) {
    if(amount<=0)return;
    const p=clamp(amount), k=1+2.2*Math.pow(p-1,3)+1.2*Math.pow(p-1,2);
    g.save();g.globalAlpha*=clamp(p*3);g.translate(x,y);g.scale(.82+.18*k,.82+.18*k);
    g.translate(-x,-y);draw();g.restore();
  }
  function introBackdrop(t) {
    ctx.fillStyle='#100d19';ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(960,490,30,960,490,800);
    glow.addColorStop(0,'rgba(134,74,115,.36)');glow.addColorStop(.55,'rgba(62,37,70,.35)');
    glow.addColorStop(1,'rgba(16,13,25,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.strokeStyle='rgba(244,187,202,.055)';ctx.lineWidth=1;
    for(let r=330;r<850;r+=65){ctx.beginPath();ctx.arc(960,500,r,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
    text(ctx,'S  ♥  A',100,85,'600 26px Arial','#f4bbca');
    text(ctx,'SONYA × ANTON',100,128,'600 18px Arial','rgba(255,236,229,.72)');
    text(ctx,'ПЕРВОЕ СООБЩЕНИЕ',100,520,'500 19px Arial','#f4bbca');
    text(ctx,'23.12.2026',W-100,85,'500 20px Arial','rgba(255,236,229,.72)','right');
    ctx.save();ctx.globalAlpha=.42;effects(t);ctx.restore();
  }
  function chatBubble(x,y,w,h,label,outgoing,amount) {
    pop(ctx,amount,outgoing?x+w:x,y+h,()=>{
      rounded(ctx,x,y,w,h,23);ctx.fillStyle=outgoing?'#e9a8bf':'#2c2238';ctx.fill();
      ctx.font='600 24px Arial';const lines=wrap(ctx,label,w-34);
      lines.forEach((s,i)=>text(ctx,s,x+17,y+28+i*29,'600 24px Arial',outgoing?'#382036':'#fff3eb'));
    });
  }
  function chatIntro(t) {
    const enter=.65+.35*ease(t/.55);
    ctx.save();ctx.translate(960,540+(1-enter)*26);ctx.scale(.96+.04*enter,.96+.04*enter);
    ctx.globalAlpha*=enter;ctx.translate(-200,-385);
    ctx.shadowColor='#000a';ctx.shadowBlur=46;ctx.shadowOffsetY=18;
    rounded(ctx,0,0,400,770,46);ctx.fillStyle='#191321';ctx.fill();
    ctx.shadowColor='transparent';ctx.strokeStyle='#9b8199';ctx.lineWidth=4;ctx.stroke();
    ctx.save();rounded(ctx,10,10,380,750,37);ctx.clip();
    const screen=ctx.createLinearGradient(0,0,400,770);
    screen.addColorStop(0,'#251c30');screen.addColorStop(1,'#171321');
    ctx.fillStyle=screen;ctx.fillRect(10,10,380,750);
    text(ctx,'9:41',30,33,'600 15px Arial','#fff3eb');
    text(ctx,'▰',367,33,'600 15px Arial','#fff3eb','right');
    ctx.fillStyle='#2c2238';ctx.fillRect(10,56,380,85);
    ctx.fillStyle='#a16a85';ctx.beginPath();ctx.arc(53,99,24,0,Math.PI*2);ctx.fill();
    heart(ctx,53,99,22,'#f4bbca');
    text(ctx,'Антон',88,87,'600 26px Arial','#fff3eb');
    text(ctx,'в сети',88,118,'500 16px Arial','#d2acc1');
    text(ctx,'Сегодня',200,172,'500 16px Arial','#bca9ba','center');
    chatBubble(83,205,291,87,'Здравствуйте, ты пишешь сайты?',true,clamp((t-.38)/.42));
    const typing=clamp((t-1.36)/.22)*(1-clamp((t-2.22)/.18));
    if(typing>0){
      ctx.save();ctx.globalAlpha*=typing;
      rounded(ctx,25,315,88,48,22);ctx.fillStyle='#2c2238';ctx.fill();
      for(let j=0;j<3;j++){
        ctx.fillStyle='#e9a8bf';ctx.beginPath();ctx.arc(47+j*21,339+Math.sin(t*13-j*1.4)*4,4.5,0,Math.PI*2);ctx.fill();
      }
      text(ctx,'Антон печатает…',29,393,'500 16px Arial','#d2acc1');ctx.restore();
    }
    chatBubble(25,315,251,59,'Здравствуйте, нет.',false,clamp((t-2.3)/.42));
    rounded(ctx,27,703,346,40,20);ctx.fillStyle='#30253b';ctx.fill();
    text(ctx,'Сообщение',45,723,'400 16px Arial','#bca9ba');
    ctx.restore();
    rounded(ctx,155,15,90,15,8);ctx.fillStyle='#17111e';ctx.fill();
    ctx.restore();
  }
  function cameraIntro(t) {
    const p=clamp((t-3.5)/2.5), enter=ease((t-3.3)/.45);
    ctx.save();ctx.globalAlpha*=enter;ctx.translate(960,485);ctx.scale(.91+.09*enter,.91+.09*enter);
    ctx.shadowColor='rgba(244,151,192,.8)';ctx.shadowBlur=32;
    ctx.strokeStyle='rgba(244,187,202,.28)';ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(0,0,268,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#f4bbca';ctx.lineWidth=8;ctx.lineCap='round';
    ctx.beginPath();ctx.arc(0,0,268,-Math.PI/2,-Math.PI/2+Math.PI*2*p);ctx.stroke();
    ctx.shadowColor='transparent';ctx.save();
    ctx.beginPath();ctx.arc(0,0,253,0,Math.PI*2);ctx.clip();
    if(photos[0])cover(ctx,photos[0],-253,-253,506,506,1.03+p*.08,.5,.42);
    const light=ctx.createLinearGradient(-253,-253,253,253);
    light.addColorStop(0,'rgba(244,187,202,.15)');light.addColorStop(1,'rgba(16,13,25,.14)');
    ctx.fillStyle=light;ctx.fillRect(-253,-253,506,506);ctx.restore();ctx.restore();
    text(ctx,'● REC',960,173,'600 23px Arial','#f4bbca','center');
    text(ctx,'00:0'+Math.min(2,Math.floor(p*2)+1),960,210,'500 18px Arial','#fff3eb','center');
    text(ctx,'Запись видеосообщения…',960,802,'500 28px Arial','#fff3eb','center');
  }
  function intro(t) {
    const u=clamp(t/INTRO_DURATION)*6;
    introBackdrop(u);
    const transition=clamp((u-3.28)/.48);
    if(transition<1){
      ctx.save();ctx.globalAlpha=1-transition;
      ctx.translate(-transition*280,0);chatIntro(u);ctx.restore();
    }
    if(transition>0)cameraIntro(u);
  }
  const burstParticles=Array.from({length:95},()=>[rand()*Math.PI*2,180+rand()*730,3+rand()*10,rand()]);
  function burst(age) {
    if(age<0 || age>1.25)return;
    const p=clamp(age/1.25), wave=ease(p);
    ctx.save();ctx.globalAlpha=(1-p)*.8;ctx.lineWidth=8*(1-p)+1;
    ctx.strokeStyle='#f4bbca';ctx.shadowColor='#f4bbca';ctx.shadowBlur=30;
    ctx.beginPath();ctx.arc(960,500,80+wave*900,0,Math.PI*2);ctx.stroke();ctx.restore();
    for(const [a,v,s,k] of burstParticles){
      const x=960+Math.cos(a)*v*wave,y=500+Math.sin(a)*v*wave+70*p*p;
      ctx.save();ctx.globalAlpha=(1-p)*(1-p);
      if(k>.65)heart(ctx,x,y,s*2,'#f4bbca');
      else{ctx.fillStyle='#ffe1b4';ctx.beginPath();ctx.arc(x,y,s/2,0,Math.PI*2);ctx.fill();}
      ctx.restore();
    }
    if(age<.28){
      ctx.fillStyle='rgba(255,232,215,'+(.78*(1-age/.28))+')';ctx.fillRect(0,0,W,H);
    }
  }
  const flights=[
    {x:620,y:0,rotation:.18,scale:.78},
    {x:-620,y:0,rotation:-.18,scale:.78},
    {x:0,y:520,rotation:-.14,scale:.85},
    {x:0,y:-520,rotation:.14,scale:.85},
    {x:160,y:30,rotation:-.22,scale:1.38},
    {x:-160,y:-30,rotation:.22,scale:1.38}
  ];
  function flightMotion(index,p,exit=false) {
    const f=flights[(index-1)%flights.length], n=exit ? p : 1-ease(p);
    return {
      x:f.x*n*(exit?-1:1),y:f.y*n*(exit?-1:1),
      rotation:f.rotation*n*(exit?-1:1),
      scale:1+(f.scale-1)*n,opacity:exit?1-.65*p:1
    };
  }
  function scatterPhotos(index,p) {
    if(p<=0 || p>=1)return;
    const travel=ease(p),opacity=Math.sin(Math.PI*p)*.72;
    for(let k=0;k<3;k++){
      const im=photos[(index+9-k)%10], a=index*1.7+k*2.1;
      const x=960+Math.cos(a)*(90+travel*610);
      const y=500+Math.sin(a)*(80+travel*440);
      const w=86+travel*38,h=w*1.65;
      ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,y);
      ctx.rotate((k%2?1:-1)*(.1+travel*.5));
      ctx.shadowColor='#100815aa';ctx.shadowBlur=18;ctx.fillStyle='#f4bbca';
      rounded(ctx,-w/2-3,-h/2-3,w+6,h+6,7);ctx.fill();ctx.shadowColor='transparent';
      ctx.save();rounded(ctx,-w/2,-h/2,w,h,5);ctx.clip();cover(ctx,im,-w/2,-h/2,w,h);ctx.restore();
      ctx.restore();
    }
  }
  function render(t) {
    ctx.fillStyle='#160f21';ctx.fillRect(0,0,W,H);
    document.body.classList.toggle('intro',t<INTRO_DURATION);
    if(t<INTRO_DURATION || !ready){
      if(lastScene!==-1){lastScene=-1;$('ambient').style.backgroundImage='none';}
      intro(t);return;
    }
    const songTime=Math.max(0,t-INTRO_DURATION),dur=songDuration,slot=dur/10;
    const i=Math.min(9,Math.floor(clamp(songTime/dur)*10)),p=clamp((songTime-i*slot)/slot);
    if(i!==lastScene && photos[i]){
      lastScene=i;$('ambient').style.backgroundImage='url("'+photos[i].src+'")';
    }
    const age=songTime;
    ctx.save();
    if(age<.3){
      const shake=(1-age/.3)*6;
      ctx.translate(Math.sin(age*110)*shake,Math.cos(age*87)*shake);
    }
    if(age<.85){
      const zoom=1+.16*(1-ease(age/.85));
      ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);
    }
    const transition=i ? clamp((songTime-i*slot)/FADE) : 1;
    const alpha=ease(transition);
    if(alpha<1 && photos[i-1])scene(i-1,1,flightMotion(i,alpha,true));
    if(photos[i]){
      ctx.save();ctx.globalAlpha=alpha;scene(i,p,i ? flightMotion(i,transition) : {});ctx.restore();
    }
    if(i>0 && alpha<1){
      const leak=ctx.createRadialGradient(W*.83,H*.18,0,W*.83,H*.18,650);
      leak.addColorStop(0,'rgba(255,184,127,'+(.22*(1-alpha))+')');
      leak.addColorStop(1,'rgba(255,184,127,0)');
      ctx.fillStyle=leak;ctx.fillRect(0,0,W,H);
    }
    ctx.restore();
    effects(songTime);
    if(i>0 && transition<1)scatterPhotos(i,transition);
    // The ten prints fan out briefly as the first scene opens.
    if(age<.85){
      const p=clamp(age/.85), travel=ease(p);
      photos.forEach((im,k)=>{
        const a=k*Math.PI*2/10-.5, r=90+travel*740;
        ctx.save();ctx.globalAlpha=(1-p)*.85;ctx.translate(960+Math.cos(a)*r,500+Math.sin(a)*r*.58);
        ctx.rotate((k%2?1:-1)*travel*.32);
        const w=90+travel*55,h=w*1.65;
        ctx.fillStyle='#f4bbca';rounded(ctx,-w/2-3,-h/2-3,w+6,h+6,7);ctx.fill();
        ctx.save();rounded(ctx,-w/2,-h/2,w,h,5);ctx.clip();cover(ctx,im,-w/2,-h/2,w,h);ctx.restore();ctx.restore();
      });
    }
    burst(age);
    let line=-1,start=0;
    const scale=dur/119;
    for(let j=referenceTimes.length-1;j>=0;j--){
      if(songTime>=referenceTimes[j]*scale){line=j;start=referenceTimes[j]*scale;break;}
    }
    phone(line,Math.max(0,songTime-start));
  }
  let unlocked=false, starting=false, resumeAfterSeek=false, requestId=0;
  const cueTimes=[.38,2.3,3.5,6].map(t=>t*INTRO_DURATION/6);

  function enableCues() {
    try {
      const AudioCtx=window.AudioContext || window.webkitAudioContext;
      if(!AudioCtx)return;
      audioContext=audioContext || new AudioCtx();
      if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    } catch {}
  }
  function cue(index) {
    if(!audioContext || audioContext.state!=='running')return;
    const ac=audioContext, now=ac.currentTime, gain=ac.createGain();
    gain.connect(ac.destination);
    if(index===3) {
      const length=Math.floor(ac.sampleRate*.32), buffer=ac.createBuffer(1,length,ac.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
      const noise=ac.createBufferSource(), filter=ac.createBiquadFilter();
      noise.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(2200,now);
      filter.frequency.exponentialRampToValueAtTime(180,now+.3);
      noise.connect(filter);filter.connect(gain);
      gain.gain.setValueAtTime(.11,now);gain.gain.exponentialRampToValueAtTime(.001,now+.32);
      noise.start(now);noise.stop(now+.33);noise.onended=()=>{noise.disconnect();filter.disconnect();gain.disconnect();};
    } else {
      const osc=ac.createOscillator();osc.type='sine';osc.frequency.value=[690,530,410][index];
      osc.frequency.exponentialRampToValueAtTime([830,640,500][index],now+.09);
      osc.connect(gain);gain.gain.setValueAtTime(.001,now);
      gain.gain.exponentialRampToValueAtTime(.035,now+.015);
      gain.gain.exponentialRampToValueAtTime(.001,now+.12);
      osc.start(now);osc.stop(now+.13);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }
  }
  function updateControls() {
    $('elapsed').textContent=time(position);$('total').textContent=ready?time(duration()):'--:--';
    $('seek').value=ready?Math.round(position/duration()*1000):0;
    $('play').textContent=playing?'Ⅱ':'▶';$('play').setAttribute('aria-label',playing?'Пауза':'Воспроизвести');
    $('start').hidden=playing || !ready || starting;
    $('start').textContent=position>=duration() && ready?'▶ Смотреть снова':'▶ Смотреть';
    document.body.classList.toggle('playing',playing);
  }
  function pausePlayback() {
    requestId++;starting=false;playing=false;audio.pause();updateControls();revealControls();
  }
  async function beginPlayback() {
    if(!ready || starting)return;
    if(position>=duration())position=0;
    const id=++requestId;starting=true;updateControls();
    try {
      // Probe the same media element before the silent intro. A rejected play()
      // leaves the poster and its Watch button visible.
      if(position<INTRO_DURATION && !unlocked) {
        audio.currentTime=0;await audio.play();audio.pause();audio.currentTime=0;unlocked=true;
      } else if(position>=INTRO_DURATION) {
        audio.currentTime=position-INTRO_DURATION;await audio.play();unlocked=true;
      }
      if(id!==requestId)return;
      enableCues();
      if(position<INTRO_DURATION)introEpoch=performance.now()-position*1000;
      lastSoundTime=position===0?-0.01:position;
      playing=true;
    } catch {
      if(id===requestId){playing=false;audio.pause();}
    } finally {
      if(id===requestId){starting=false;updateControls();revealControls();}
    }
  }
  async function startSong() {
    const id=++requestId;playing=false;starting=true;position=INTRO_DURATION;
    try {
      audio.currentTime=0;await audio.play();
      if(id!==requestId){audio.pause();return;}
      unlocked=true;playing=true;
    } catch {
      if(id===requestId){
        playing=false;position=0;unlocked=false;lastSoundTime=-1;
        notify('Нажмите «Смотреть», чтобы начать клип');
      }
    }
    finally {if(id===requestId){starting=false;updateControls();}}
  }
  function tick(now) {
    if(playing) {
      if(position<INTRO_DURATION) {
        position=(now-introEpoch)/1000;
        if(position>=INTRO_DURATION)startSong();
      } else if(!audio.paused)position=INTRO_DURATION+audio.currentTime;
      cueTimes.forEach((t,i)=>{if(lastSoundTime<t && position>=t)cue(i);});
      lastSoundTime=position;
    }
    if(now-lastPaint>=32){render(position);updateControls();lastPaint=now;}
    requestAnimationFrame(tick);
  }
  function revealControls() {
    document.body.classList.remove('controls-hidden');clearTimeout(quietTimer);
    quietTimer=setTimeout(()=>{
      if(playing && !document.activeElement?.matches(':focus-visible'))document.body.classList.add('controls-hidden');
    },2800);
  }
  function userPlay() {enableCues();beginPlayback();}
  $('start').onclick=userPlay;
  $('play').onclick=()=>{if(playing)pausePlayback();else userPlay();};
  $('seek').addEventListener('input',()=>{
    if(!ready)return;
    const target=Number($('seek').value)/1000*duration();
    if(playing || starting){resumeAfterSeek=true;pausePlayback();}
    position=target;
    if(position>=INTRO_DURATION)audio.currentTime=Math.min(songDuration,position-INTRO_DURATION);
    else audio.currentTime=0;
    lastSoundTime=position;render(position);updateControls();
  });
  $('seek').addEventListener('change',()=>{
    if(resumeAfterSeek){resumeAfterSeek=false;userPlay();}
  });
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{notify('Полный экран недоступен в этом браузере');}
  };
  audio.addEventListener('ended',()=>{
    if(!ready)return;
    playing=false;position=duration();render(position);updateControls();revealControls();
  });
  document.addEventListener('pointermove',revealControls);
  document.addEventListener('pointerdown',revealControls);
  document.addEventListener('keydown',revealControls);
  audio.loop=false;
  render(0);requestAnimationFrame(tick);revealControls();
  preload().then(()=>beginPlayback()).catch(err=>{
    notify(err.message+'. Проверьте пути в film.js.',true);updateControls();
  });
})();
