// All coordinates are in the 1080px artwork. The original image stays in
// place, including the green background, chalk marks and loose hair strands.
function portraitPerformance(sample,reduce){
  const art=document.querySelector('.portrait-art'), view=document.querySelector('#viewer');
  const photo=art.querySelector('img'), sheet=view.querySelector('.figure-sheet');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const enlarged=()=>view.open&&view.hasAttribute('data-portrait');
  let inView=true,active=false,entrance,patch,exitTimer;
  const visible=()=>inView||enlarged();
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(inView&&active&&reduce.matches)draw(0,performance.now());
  }).observe(art);

  function surface(size){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    return canvas;
  }
  // The viewer moves the image and this layer as one sheet during pinch,
  // pan and zoom. Neither canvas receives pointer events.
  function overlay(parent){
    const canvas=surface(1);
    canvas.className='portrait-song';
    canvas.setAttribute('aria-hidden','true');
    parent.append(canvas);
    return canvas;
  }
  const thumbnail=overlay(art), large=overlay(sheet);
  const brush=(ctx,d,color,width)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.stroke(new Path2D(d));
  };
  // Prepaint the handheld microphone once. The woven grille, ring and cable
  // share a single pivot, so the fine ink lines don't crawl between frames.
  function microphone(){
    const canvas=surface(560), g=canvas.getContext('2d');
    g.translate(80,90);
    g.lineCap='round';g.lineJoin='round';
    const ink='#382929';
    const fill=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))};
    const line=(d,c,w)=>brush(g,d,c,w);
    const metal=g.createLinearGradient(0,-27,0,27);
    ['#342e37','#625e60','#45404a','#2c272f','#292326'].forEach((c,i)=>metal.addColorStop(i/4,c));
    const handle='M29 -28 Q88 -29 251 -18 L263 -14 L264 12 L252 17 Q128 24 33 27Z';
    fill(handle,metal);line(handle,ink,5);
    line('M66 -19L237 -13','#ccc3ae',3.4);
    line('M73 -12L176 -11','#9c9892',2.4);
    line('M61 -25Q75 0 62 25',ink,18);
    line('M62 -25Q73 0 63 25','#f39939',9);
    line('M63 -19L66 -12','#fff0ac',4);
    line('M77 -24Q90 0 78 24','#221e23',4);
    line('M126 -4L151 -4','#1d1925',14);
    line('M127 -5L139 -5','#e0caae',6);
    line('M244 -16L245 16','#a6a295',3);
    line('M261 -2L279 -2',ink,19);
    line('M262 -5L274 -5','#8d7971',3);
    const grille='M-61 0C-62 -35 -34 -62 0 -61C37 -60 60 -34 61 -2C62 35 33 62 -1 60C-36 61 -60 35 -61 0Z';
    const silver=g.createRadialGradient(-30,-32,4,0,0,67);
    silver.addColorStop(0,'#fff5d9');silver.addColorStop(.38,'#cabca9');
    silver.addColorStop(.75,'#938783');silver.addColorStop(1,'#5c5455');
    fill(grille,silver);
    g.save();g.clip(new Path2D(grille));
    g.rotate(.76);
    for(let i=-63;i<=63;i+=9){
      line('M'+i+' -64 Q'+(i*1.45)+' 0 '+i+' 64','#342931ad',3);
      line('M-64 '+i+' Q0 '+(i*1.45)+' 64 '+i,'#43353cba',2.8);
    }
    g.restore();
    line(grille,ink,5.2);
    line('M3 -60Q-19 0 4 60',ink,10);
    line('M2 -59Q-19 0 4 58','#c6b8a5',5);
    line('M-55 -11Q-51 -37 -26 -48','#fff2c9',4.2);
    line('M-54 5L-52 12','#ffedc9',3);
    return canvas;
  }
  // Work in a small coordinate frame parallel to the sketch's eye line.
  // Borrow the unmarked paper just below the smile. The fully opaque core
  // covers both inked ends, with a feather confined to the surrounding skin.
  function paper(){
    const tile=surface(180), pen=tile.getContext('2d');
    pen.translate(90,90);
    pen.lineCap='round';
    for(let r=22;r>=13;r-=1){
      pen.globalAlpha=(23-r)/10;
      brush(pen,'M-61 0L61 0','#000',2*r);
    }
    pen.globalAlpha=1;
    pen.globalCompositeOperation='source-in';
    pen.rotate(-.217);
    pen.drawImage(photo,-505,-727,1080,1080);
    return tile;
  }
  function lips(g,{open,round,wide}){
    g.save();
    g.translate(510,694);g.rotate(.217);
    patch??=paper();
    g.drawImage(patch,-90,-90);
    // Width and height move separately, so a rounded vowel can actually
    // close its corners. At rest the pen leaves a short, relaxed seam.
    const w=36+7*wide-14*round;
    const h=open*39, upper=-h*.28, lower=h*.72;
    const edge=.15+open*1.5;
    const rim=w*(.8+.19*round);
    const shade=g.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'#b364414f');shade.addColorStop(1,'#dc855400');
    g.save();g.translate(0,lower+7);g.scale(w*.62,3.8);
    g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
    const seam=new Path2D();
    seam.moveTo(-w,edge);
    seam.bezierCurveTo(-rim,upper+1.7,-w*.45,upper-.45,-w*.21,upper+.09);
    seam.bezierCurveTo(-w*.08,upper+.32,-w*.06,upper+1.45,w*.1,upper+.88);
    seam.bezierCurveTo(w*.39,upper-.2,rim,upper+.5,w,edge-.55);
    if(h>1.5){
      const cavity=new Path2D(seam);
      cavity.bezierCurveTo(rim+.07*w,lower*.73,w*.48,lower+.6,1,lower+.65);
      cavity.bezierCurveTo(-w*.48,lower+1,-rim-.05*w,lower*.68,-w,edge);
      const tone=g.createLinearGradient(0,upper,0,lower+1);
      tone.addColorStop(0,'#492418');tone.addColorStop(.52,'#743523');
      tone.addColorStop(1,'#a9543e');
      g.save();g.globalAlpha=clamp((h-1.5)/3);
      g.fillStyle=tone;g.fill(cavity);
      g.save();g.clip(cavity);
      // A single soft arc of reflected light under the lip, lost as it rounds.
      g.globalAlpha*=clamp((h-6)/9)*(1-round);
      g.strokeStyle='#ffedcd';g.lineWidth=Math.min(8,h*.34);
      g.beginPath();g.moveTo(-w*.84,upper-.1);
      g.quadraticCurveTo(0,upper+3.6,w*.85,upper-.4);g.stroke();
      g.restore();
      g.strokeStyle='#743820';g.lineWidth=1.6;g.stroke(cavity);
      g.restore();
    }
    g.strokeStyle='#512d22';g.lineWidth=2.1;g.stroke(seam);
    g.restore();
  }
  let mic;
  function start(){
    if(active)return;
    active=true;
    clearTimeout(exitTimer);
    entrance=null;
    mic??=microphone();
    if(thumbnail.width===1)thumbnail.width=thumbnail.height=540;
    for(const c of [thumbnail,large])c.classList.add('performing');
  }
  function stop(){
    if(!active)return;
    active=false;
    for(const c of [thumbnail,large]){
      // Drop the singing mouth before dissolving the mic. A crossfade
      // between two lip shapes would reveal the old smile through the new.
      if(c.width>1)c.getContext('2d')?.clearRect(390,610,195,175);
      c.classList.remove('performing');
    }
    exitTimer=setTimeout(()=>{
      if(active)return;
      for(const c of [thumbnail,large])c.width=c.height=1;
      patch=null;
    },420);
  }
  function draw(t,now){
    if(!active||!visible()||!photo.naturalWidth)return;
    const canvas=enlarged()?large:thumbnail;
    if(canvas===large&&canvas.width===1)canvas.width=canvas.height=1080;
    const g=canvas.getContext('2d');
    if(!g)return;
    entrance??=now;
    const u=reduce.matches?1:clamp((now-entrance)/590);
    const voice=reduce.matches?{open:0,energy:0}:sample(t);
    const breath=voice.energy;
    g.setTransform(canvas.width/1080,0,0,canvas.height/1080,0,0);
    g.clearRect(0,0,1080,1080);g.lineCap='round';g.lineJoin='round';
    if(!reduce.matches)lips(g,voice);
    // A low arc in from the right, directly into the gap beside the lips.
    g.save();
    const travel=(1-u)**3;
    g.translate(645+548*travel-8*breath,733+235*travel-43*Math.sin(Math.PI*u)-5*breath);
    g.rotate(.382+.45*travel-.035*breath);
    brush(g,'M271 -1C387 -12 372 73 495 68S580 142 605 180','#332831',9);
    brush(g,'M275 -4C386 -15 371 70 496 65','#7b6a65',2);
    g.drawImage(mic,-80,-90);
    g.restore();
  }
  return {start,stop,draw,enlarged,visible};
}
