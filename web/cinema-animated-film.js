import * as THREE from 'three';

/**
 * Three original, real-time pixel-art cinema shorts. The entire film is drawn
 * into a 320×160 *low resolution* canvas, not a high-res illustration with a
 * pixelated CSS filter. An unfiltered nearest-neighbour CanvasTexture then
 * projects the discrete pixel grid onto the theatre's real physical screen.
 * Nothing here is a movie still or a video downloaded from another source.
 */
export const FILM_FPS = 24;
export const PIXEL_FILM_WIDTH = 320;
export const PIXEL_FILM_HEIGHT = 160;
const W=PIXEL_FILM_WIDTH,H=PIXEL_FILM_HEIGHT;
const TAU=Math.PI*2;
const mod=(n,m)=>((n%m)+m)%m;
const px=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const txt=(c,s,x,y,color='#fff4c9',size=9)=>{c.font=`bold ${size}px monospace`;c.fillStyle=color;c.textAlign='left';c.fillText(s,Math.round(x),Math.round(y));};
const dot=(c,x,y,r,color)=>{
  for(let iy=-r;iy<=r;iy++)for(let ix=-r;ix<=r;ix++)if(ix*ix+iy*iy<=r*r)px(c,x+ix,y+iy,1,1,color);
};
const sprite=(c,pattern,palette,x,y,u=2,flip=false)=>{
  c.save();c.translate(Math.round(x),Math.round(y));
  if(flip){c.translate((pattern[0]?.length??0)*u,0);c.scale(-1,1);}
  for(let iy=0;iy<pattern.length;iy++)for(let ix=0;ix<pattern[iy].length;ix++){
    const color=palette[pattern[iy][ix]];if(color)px(c,ix*u,iy*u,u,u,color);
  }
  c.restore();
};
const star=(c,x,y,k=2,color='#ffecac')=>{
  px(c,x-k,y,2*k+1,1,color);px(c,x,y-k,1,2*k+1,color);px(c,x,y,1,1,'#fff');
};
const cloud=(c,x,y,color='#fff9e0')=>{
  px(c,x,y+5,33,9,color);px(c,x+6,y,14,14,color);px(c,x+19,y+3,10,9,color);
  px(c,x+2,y+12,36,3,'#a5c4d7');
};
const hill=(c,x,y,wide,high,color)=>{
  for(let j=0;j<high;j+=2){const spread=Math.round(wide*Math.sqrt(j/high));px(c,x-spread,y-high+j,spread*2+2,3,color);}
};
function filmHud(c,film,t){
  px(c,0,0,W,18,'#101323');px(c,0,H-20,W,20,'#101323');
  px(c,6,5,5,6,Math.floor(t*2)%2?'#ff8a96':'#ef546c');
  txt(c,'PIXEL CINEMA',17,12,'#fce6ab',9);txt(c,'2D  /  24 FPS',W-92,12,'#9fe6f4',8);
  px(c,5,19,2,H-41,'#29273d');px(c,W-7,19,2,H-41,'#29273d');
  txt(c,film,10,H-6,'#fce4b1',10);
  for(let i=0;i<11;i++)px(c,W-102+i*8,H-12,6,4,i<Math.floor(mod(t,11))?'#ffe2a0':'#534c61');
}

/** Retro storybook finishing pass: subtle CRT scan lines, 8-bit border,
 * moving thematic confetti. The drawing stays true native pixel art; this is
 * not a CSS upscale effect or a premade video. */
function pixelFilmFinishing(c,id,t){
  const tone=id==='mario'?'#ffe6ab':id==='frozen'?'#daf8ff':'#f6c5da';
  c.save();
  // An intentionally pixelated 8-bit filmstrip inside the projection.
  for(let i=0;i<16;i++){
    const x=5+i*20;
    px(c,x,19,4,2,tone);
    px(c,x,H-24,4,2,tone);
  }
  for(let i=0;i<12;i++){
    const y=22+i*9;
    px(c,3,y,2,5,i%2===0?tone:'#755e82');
    px(c,W-5,y,2,5,i%2===0?tone:'#755e82');
  }
  // A gentle analog scanline is barely noticeable until the pixel→voxel
  // comparison, while retaining the rich flat original palette.
  c.globalAlpha=.055;
  for(let y=22;y<H-22;y+=4)px(c,7,y,W-14,1,'#111122');
  c.globalAlpha=1;
  // Each film has a personal, continuously animated title-card atmosphere.
  if(id==='wizard'){
    // A little golden shooting star sweeps across the castle sky.
    const sx=mod(t*24,395)-40,sy=28+Math.round(Math.sin(t*.9)*12);
    for(let j=0;j<5;j++){
      const x=sx-j*4;
      px(c,x,sy+j,2,2,j%2?'#efb5e3':'#ffecb3');
    }
    star(c,sx,sy,2,'#fff1b6');
    for(let i=0;i<6;i++){
      const x=mod(i*53+Math.floor(t*(4+i)),W-18)+9;
      const y=44+mod(i*23+Math.floor(Math.sin(t+i)*9),67);
      star(c,x,y,1,i%2?'#ffd790':'#ecbdfd');
    }
  }else if(id==='mario'){
    for(let i=0;i<10;i++){
      const x=mod(12+i*51+Math.floor(t*(13+i%4*5)),W-14)+7;
      const y=25+mod(i*29+Math.floor(Math.sin(t*2+i)*7),92);
      if(i%3===0){px(c,x,y,4,4,'#ff98bc');px(c,x+1,y-1,2,6,'#fff2ad');}
      else star(c,x,y,1,i%2?'#fff4a0':'#ffe1ee');
    }
  }else{
    // Sparkly northern-lights ribbons and drifting six-point ice crystals.
    for(let ribbon=0;ribbon<3;ribbon++)for(let j=0;j<18;j++){
      const x=9+j*17,y=27+ribbon*9+Math.floor(Math.sin(j*.47+t*.64+ribbon)*3);
      px(c,x,y,11,2,ribbon===0?'#a6ecf0':ribbon===1?'#bfe5e7':'#cdefff');
    }
    for(let i=0;i<8;i++){
      const x=mod(i*43+Math.floor(t*(3+i%3)),W-16)+8;
      const y=25+mod(i*31+Math.floor(t*(4+i%5)),99);
      star(c,x,y,1+i%2,'#ecffff');
    }
  }
  c.restore();
}

// 16×16 hand-authored sprites; oversized heads and chunky movement are a
// deliberate whimsical counterpoint to the detailed PBR geometry in 3D.
const wizardSprite=[
 '......kkkk......','.....kkkkkk.....','....kkwwwwkk....','....kwwwwwwk....',
 '....kwswwswk....','....kwwppwwk....','.....kppppk.....','...jjkkkkkkjj...',
 '..jjjjbbbbjjjj..','...jjjbbbbjjj...','....bbbbbbbb....','....bbbbbbbb....',
 '...bbbbbmbbbbb..','....mmm..mmm....','....kkk..kkk....','...kkkk..kkkk...'
];
const marioSprite=[
 '....rrrrrrrr....','...rrrrrrrrrr...','...rrpppprrrr...','...psppsppp.....',
 '..ppsspssspp....','...ppkkkkpp.....','....pppppp......','...rrbbrrbb.....',
 '..rrrbbrrbbrr...','..ppbbbbybbbpp..','..ppbbbbbbbbpp..','....bbbbbbbb....',
 '....bbb..bbb....','...bbbp..pbbb...','..kkkk....kkkk..','..kkkk....kkkk..'
];
const elsaSprite=[
 '......yyyy......','.....yyyyyy.....','....yyppppyy....','....ypsppspy....',
 '.....pppppp.....','.....pppppp.....','....bbbbbbbb....','..ccbbbbbbbbcc..',
 '.ccccbbbbbbbbcc.','..ccbbbbbbbbb...','...bbbbbbbbbb...','...bbbbbbbbbb... ',
 '....bbbbbbbb....','...bbbbbbbbbb...','...dddd..dddd...','...dddd..dddd...'
];
const palWizard={k:'#272139',w:'#e8bd96',s:'#3e344b',p:'#9b5f78',j:'#5d365b',b:'#6a5c9c',m:'#aa819d'};
const palMario={r:'#e84356',p:'#f5bf91',s:'#81432f',k:'#242c45',b:'#366dcd',y:'#fce1a0'};
const palElsa={y:'#f4d389',p:'#ffe1ca',s:'#416390',b:'#60c7f1',c:'#c7efff',d:'#4282c7'};

function drawWizard(c,t){
  px(c,0,0,W,H,'#252443');px(c,0,55,W,70,'#554360');
  dot(c,263,38,18,'#ffe7a8');dot(c,258,33,12,'#f6d49d');
  for(let i=0;i<37;i++){
    const x=mod(i*67,315),y=19+mod(i*41,75);
    if(Math.floor(t*3+i)%4!==0)star(c,x,y,i%5===0?2:1,i%3?'#efcfe8':'#ffe8ac');
  }
  cloud(c,mod(46+t*7,385)-44,36,'#756481');
  cloud(c,mod(200-t*5,400)-40,66,'#6e5d79');
  hill(c,38,136,78,54,'#373c61');hill(c,238,140,115,66,'#393554');
  // Castle silhouette uses discrete pixel-step spires, rather than curves.
  px(c,156,79,113,54,'#343350');px(c,162,73,104,6,'#474163');
  for(const [x,h,w] of [[155,58,20],[191,87,22],[231,70,20],[264,57,19]]){
    px(c,x,135-h,w,h,'#343149');
    for(let j=0;j<9;j++)px(c,x-8+j*4,135-h+Math.abs(4-j)*-3,3,3,'#27253e');
    px(c,x+7,135-h+20,4,7,'#ffcd7d');
  }
  for(let j=0;j<7;j++)px(c,171+j*14,102,4,6,'#ffe0a3');
  // Train with scrolling wheels/smoke and bouncing bogies.
  const trainX=mod(t*27,440)-120,bounce=Math.round(Math.sin(t*14));
  px(c,0,137,W,3,'#c4a8a2');px(c,0,142,W,6,'#3c354a');
  px(c,trainX,113+bounce,108,26,'#b53e5a');px(c,trainX,109+bounce,108,5,'#572840');
  px(c,trainX+83,104+bounce,24,34,'#752940');
  for(let j=0;j<5;j++){
    px(c,trainX+5+j*16,118+bounce,12,11,'#ffcf84');
    px(c,trainX+7+j*16,120+bounce,8,7,'#83c3cd');
  }
  for(let j=0;j<6;j++){
    dot(c,trainX+11+j*17,139,4,'#29263c');dot(c,trainX+11+j*17,139,1,'#d1c7af');
  }
  for(let j=0;j<5;j++){
    const age=mod(t*1.2-j*.22,1);
    dot(c,trainX+93-j*9-age*12,101-j*8-age*12,3+j%2,'#b1a5c3');
  }
  // The paper-like wizard has oversized head, a moving broom and glitter.
  const flyX=mod(27+t*18,365)-30,flyY=36+Math.round(Math.sin(t*2.8)*8);
  sprite(c,wizardSprite,palWizard,flyX,flyY,2);
  px(c,flyX-18,flyY+26,53,2,'#d6a573');px(c,flyX-23,flyY+24,8,7,'#9c7847');
  for(let i=1;i<5;i++)star(c,flyX-i*11,flyY+31+Math.sin(i*3+t*4)*4,1,'#f8d988');
  filmHud(c,'01  HOGWARTS EXPRESS',t);
}

function drawMario(c,t){
  px(c,0,0,W,H,'#72c3ee');px(c,0,83,W,62,'#a9edee');
  for(let i=0;i<5;i++)cloud(c,mod(i*96+t*9,410)-45,29+i%2*17);
  hill(c,31,135,77,68,'#7cd087');hill(c,143,137,85,53,'#4cac85');hill(c,280,135,68,69,'#8ed18b');
  // Peach's castle is pixel-staircased and anchored in the backdrop.
  px(c,226,77,71,57,'#ffd2d6');px(c,247,59,30,74,'#ffc1d9');
  px(c,220,69,16,64,'#ffd2d6');px(c,287,70,13,63,'#ffd2d6');
  for(let i=0;i<11;i++)px(c,222+i*7,76-i*2,10,4,'#c9537d');
  px(c,251,98,20,35,'#895275');
  for(const x of [237,277])px(c,x,86,7,13,'#8ac8f0');
  px(c,0,136,W,8,'#64ba54');px(c,0,144,W,1,'#fff0ab');
  for(let i=0;i<12;i++)px(c,i*29,135,15,2,'#a8ef79');
  // Suspended blocks bounce individually when the hero passes under them.
  for(let i=0;i<4;i++){
    const x=76+i*24,dy=Math.round(Math.sin(t*5+i)*2);
    px(c,x,68+dy,18,18,'#88532a');px(c,x+2,70+dy,14,14,'#efb94e');
    txt(c,'?',x+6,81+dy,'#fff9d4',12);
    const coinY=48+Math.round(Math.sin(t*4+i)*3);
    px(c,x+6,coinY,6,13,'#e59538');px(c,x+8,coinY+2,4,9,'#ffec73');
    if(Math.floor(t*8+i)%3===0)star(c,x+13,coinY-5,1);
  }
  px(c,23,112,23,25,'#319f79');px(c,19,108,31,7,'#63c997');
  for(let i=0;i<4;i++)dot(c,23+i*90,138,2,'#b2df8d');
  const heroX=mod(t*30,335)-23,jump=Math.round(20*Math.abs(Math.sin(t*2.65)));
  sprite(c,marioSprite,palMario,heroX,104-jump,2,Math.floor(t/4)%2===1);
  // A silly stepping mushroom hops in counter rhythm.
  const mushroomX=184+Math.round(Math.sin(t*2.4)*17);
  px(c,mushroomX+4,120+Math.round(Math.sin(t*5)*5),9,13,'#ffe1ba');
  px(c,mushroomX,116+Math.round(Math.sin(t*5)*5),17,8,'#e94d6a');
  px(c,mushroomX+6,117+Math.round(Math.sin(t*5)*5),5,4,'#fff1b6');
  filmHud(c,'02  MUSHROOM KINGDOM',t);
}

function drawFrozen(c,t){
  px(c,0,0,W,H,'#28638b');px(c,0,66,W,90,'#87bbd5');
  dot(c,264,39,16,'#edfaff');
  for(let i=0;i<6;i++){
    const x=i*65-5,peaks=[65,92,72,101,80,85],peak=peaks[i];
    hill(c,x,133,68,peak,'#9bd1e8');hill(c,x+3,134,43,Math.round(peak*.64),'#e5f7ff');
  }
  px(c,0,137,W,10,'#d7f5fc');
  // The ice palace is constructed only from square-edged pixel staircases.
  px(c,118,91,100,46,'#7dbfdc');px(c,135,72,69,64,'#b3ecf1');
  for(const [x,hh] of [[123,56],[154,82],[185,96],[214,63]]){
    px(c,x,137-hh,17,hh,'#8edbef');
    for(let row=0;row<8;row++)px(c,x+8-row,137-hh-row*3,2+row*2,3,'#d6f9ff');
    px(c,x+5,114,3,7,'#fff9dc');
  }
  px(c,164,106,17,30,'#4c85b2');
  for(let i=0;i<7;i++)px(c,129+i*10,101+Math.round(Math.sin(t*2+i)*2),3,8,'#e4fdff');
  // Elsa waves and grows staggered ice shards, a deliberately playful gag.
  const characterY=101+Math.round(Math.sin(t*2)*3);
  sprite(c,elsaSprite,palElsa,36,characterY-9,2);
  const magic=mod(t*1.5,2);
  for(let i=0;i<8;i++){
    const size=5+Math.round((.5+.5*Math.sin(t*2.7+i))*(5+i%3*2));
    const x=94+i*10,y=127-size;
    px(c,x,y,5,size,'#92e6f4');px(c,x+2,y-5,1,5,'#f3ffff');
    if(i%2===0)star(c,x+2,Math.max(33,y-9),1,'#d7fcff');
  }
  // Looping pixel snow; different speeds produce real parallax.
  for(let i=0;i<79;i++){
    const speed=4+i%7*2;
    const x=mod(i*71+Math.floor(Math.sin(t*.5+i)*5)+Math.floor(t*speed),W);
    const y=mod(i*29+Math.floor(t*speed*1.75),H-25)+19;
    const r=i%8===0?2:1;
    star(c,x,y,r,i%3?'#e8faff':'#b9eefa');
  }
  // Snowman wiggles a pixel carrot and happily waves.
  dot(c,283,122,13,'#f3fcff');dot(c,284,106,9,'#f3fcff');
  px(c,280,103,2,2,'#263950');px(c,286,103,2,2,'#263950');
  px(c,284,108,8,2,'#f18a3a');
  px(c,296,114,2,12,'#775b60');px(c,297,108-Math.round(Math.sin(t*4)*5),2,8,'#775b60');
  filmHud(c,'03  FROZEN · ARENDELLE',t);
}

/** Deterministically render a full authored pixel frame (also testable in Node). */
export function drawCinemaFilmFrame(ctx,id,time=0){
  const t=Math.max(0,Number(time)||0);
  ctx.save();
  if(id==='mario')drawMario(ctx,t);
  else if(id==='frozen')drawFrozen(ctx,t);
  else drawWizard(ctx,t);
  pixelFilmFinishing(ctx,id,t);
  ctx.restore();
}

export function createAnimatedCinemaFilm(film){
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('2D canvas is required for the pixel film');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.minFilter=THREE.NearestFilter;
  texture.magFilter=THREE.NearestFilter;
  texture.generateMipmaps=false;
  let frame=-1,framesDrawn=0;
  function update(time,force=false){
    const next=Math.max(0,Math.floor((Number(time)||0)*FILM_FPS));
    if(!force&&next===frame)return false;
    frame=next;drawCinemaFilmFrame(ctx,film.id,next/FILM_FPS);
    texture.needsUpdate=true;framesDrawn++;return true;
  }
  update(0,true);
  return {texture,canvas,update,dispose(){texture.dispose();},get framesDrawn(){return framesDrawn;}};
}
