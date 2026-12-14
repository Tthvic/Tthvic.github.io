function concert(score){
  const panel=document.querySelector('.concert');
  const find=s=>panel.querySelector(s);
  const audio=find('audio'), ask=find('.overture'), accept=find('.accept'), glass=find('.music-glass');
  const nowPlaying=find('.now-playing'), cover=find('.song-cover'), toggle=find('.transport');
  const track=find('.track'), progress=find('input'), time=find('time'), close=find('.music-close');
  const stage=document.querySelector('.ensemble'), levels=[...cover.querySelectorAll('i')];
  const footer=document.querySelector('.song-link'), status=document.querySelector('.music-announcement');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width:1199px), (max-height:510px)');
  const cast={};
  const orange=document.querySelector('.sky [data-friend="orange"]');
  window.dispatchEvent(new CustomEvent('concert:cast',{detail:cast}));
  if(!audio.canPlayType?.('audio/mpeg'))return;
  const label=(button,text)=>{button.setAttribute('aria-label',text);button.title=text};
  const pausePage=()=>document.hidden||document.querySelector('dialog[open]');
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const {sin,PI,exp,max,min}=Math;
  const clamp=t=>max(0,min(1,t));
  const inviteKey='qing-tian:invited';
  const solo=find('.messenger').getContext('2d');
  let mode='off', playing=false, busy=false, generation=0, frame=0, lastDraw=0;
  let inviteTimer, expireTimer, foldTimer, remaining=22000, since=0, idle=0;
  let invited=false, pin=false, origin=null, keyStart=false;
  try{invited=sessionStorage.getItem(inviteKey)==='yes'}catch{}
  const group=[];
  const animate=(el,frames,options)=>!reduce.matches&&el.animate?.(frames,options);
  let soloist=null;
  function remember(){
    invited=true;
    clearTimeout(inviteTimer);
    try{sessionStorage.setItem(inviteKey,'yes')}catch{}
  }
  function waitToAsk(){
    if(invited||mode!=='off')return;
    clearTimeout(inviteTimer);
    const t=performance.now();
    if(since)remaining=max(0,remaining-(t-since));
    since=0;
    if(pausePage())return;
    since=t;
    inviteTimer=setTimeout(()=>{
      if(pausePage()||performance.now()<idle||document.getSelection()?.toString()||
         orange?.matches(':active,:focus-visible')||document.querySelector('.loupe-rig:not([hidden])')){
        remaining=1200;since=0;waitToAsk();return;
      }
      remember();
      origin=document.activeElement;
      show('ask');
      status.textContent='A song while you read? Play Qing Tian by Lazypianist, or dismiss the invitation.';
      expireTimer=setTimeout(function retire(){
        if(mode!=='ask'||busy)return;
        if(panel.contains(document.activeElement)||panel.matches(':hover')||pausePage())expireTimer=setTimeout(retire,5000);
        else finish();
      },18000);
    },remaining);
  }
  function foldSoon(){
    clearTimeout(foldTimer);
    if(pin||mode!=='full')return;
    foldTimer=setTimeout(()=>{
      if(mode==='full'&&!pin&&!progress.matches(':focus')&&!panel.querySelector(':focus-visible'))show('mini');
    },narrow.matches?6000:9500);
  }
  function show(next){
    const old=mode;
    const morph=!reduce.matches&&old!=='off'&&next!=='off'&&old!==next;
    const oldRect=morph?glass.getBoundingClientRect():null;
    mode=next;
    panel.dataset.state=next;
    panel.hidden=next==='off';
    const active=next==='full'||next==='mini';
    if(next==='ask'){
      // The orange stays at the invitation spot even if the reader scrolls.
      const gap=max(0,document.body.getBoundingClientRect().bottom-innerHeight);
      panel.style.setProperty('--invitation-gap',gap+'px');
    }
    if(orange)orange.inert=next==='ask';
    ask.hidden=next!=='ask';
    nowPlaying.hidden=!active;
    track.hidden=next!=='full';
    stage.hidden=!active||!group.length;
    cover.setAttribute('aria-expanded',String(next==='full'));
    label(cover,next==='full'?'Minimize player':'Expand player');
    label(close,active?'Stop music':'Not now');
    if(old==='off'||old==='ask'&&active){
      animate(glass,[
        {opacity:0,transform:'translateY(13px) scale(.93)'},
        {opacity:1,transform:'translateY(-1px) scale(1.008)',offset:.76},
        {opacity:1,transform:'none'}
      ],{duration:490,easing:'cubic-bezier(.2,.77,.28,1)'});
    }else if(morph&&active){
      const box=glass.getBoundingClientRect();
      const options={duration:440,easing:'cubic-bezier(.2,.84,.24,1)'};
      const offset=(from,to)=>'translate('+(from.left-to.left+(from.width-to.width)/2)+'px,'+
        (from.top-to.top+(from.height-to.height)/2)+'px)';
      animate(glass,[{transform:offset(oldRect,box)+' scale('+oldRect.width/box.width+','+oldRect.height/box.height+')'},
        {transform:'none'}],options);
      if(next==='full')animate(track,[{opacity:0},{opacity:1}],{duration:210,delay:150,fill:'backwards'});
    }
    if(next==='ask'&&cast.paint){
      cast.paint(solo,'orange',{gx:narrow.matches ? .58 : 0,gy:narrow.matches ? -.15 : .43,joy:1,lean:.075});
      accessories(solo,'host',0,0,0);
      animate(find('.messenger'),[{transform:'translateY(5px) rotate(-13deg)'},{transform:'translateY(-4px) rotate(7deg)',offset:.6},{transform:'none'}],
        {duration:660,easing:'ease-out'});
    }
    if(next==='full')foldSoon();
  }
  function controls(){
    const on=!audio.paused&&!audio.ended;
    panel.toggleAttribute('data-running',on);
    label(toggle,on?'Pause music':'Resume music');
    label(footer,on?'Pause music':mode==='mini'||mode==='full'?'Resume music':'Play Qing Tian by Lazypianist');
    accept.setAttribute('aria-busy',String(busy));
  }
  function updateTime(){
    const seconds=audio.currentTime;
    const duration=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:score.duration;
    progress.max=duration;
    progress.value=seconds;
    progress.style.setProperty('--at',100*seconds/duration+'%');
    time.textContent=clock(seconds);
    progress.setAttribute('aria-valuetext',clock(seconds)+' of '+clock(duration));
  }
  function finish({failed=false}={}){
    generation++;
    const focus=panel.contains(document.activeElement)||stage.contains(document.activeElement);
    const wasPlaying=mode==='full'||mode==='mini';
    clearTimeout(expireTimer);clearTimeout(foldTimer);
    playing=busy=pin=false;
    cancelAnimationFrame(frame);frame=0;
    if(!audio.paused)audio.pause();
    if(audio.readyState)audio.currentTime=0;
    if(wasPlaying)cast.gather?.(false);
    soloist=null;
    for(const member of group){
      member.hello=-Infinity;
      member.el.getAnimations?.().forEach(animation=>animation.cancel());
    }
    show('off');
    seatObserver.disconnect();
    anchor=null;
    panel.after(stage);
    if(failed){
      show('ask');
      ask.querySelector('strong').textContent='Couldn’t play the song.';
      ask.querySelector('span').textContent='Tap Play to try again.';
      status.textContent='Audio unavailable. Tap Play to try again.';
    }else status.textContent=wasPlaying?'The music has stopped.':'';
    controls();
    if(focus)(failed?accept:origin?.isConnected&&!origin.closest('[hidden]')?origin:footer).focus({preventScroll:true});
  }
  function start(){
    if(busy)return;
    const ticket=++generation;
    remember();
    clearTimeout(expireTimer);
    if(mode==='off')origin=document.activeElement;
    keyStart=accept.matches(':focus-visible');
    busy=true;
    // Keep play() on the user gesture. There is no network request before consent.
    if(!audio.getAttribute('src')||audio.error){
      audio.src=audio.dataset.src;
      audio.volume=.52;
    }
    const attempt=audio.play();
    controls();
    attempt.catch(error=>{
      if(ticket!==generation)return;
      if(error.name==='AbortError'){busy=false;controls();return}
      finish({failed:true});
    });
  }
  function stopOrPlay(){
    if(!audio.paused){audio.pause();return}
    start();
  }
  function sound(){
    if(audio.paused)return;
    const opening=mode==='off'||mode==='ask';
    busy=false;playing=true;
    if(opening){
      const host=mode==='ask'?find('.messenger').getBoundingClientRect():null;
      show('full');
      cast.gather?.(true);
      placeStage();
      assemble(host);
      if(keyStart)toggle.focus({preventScroll:true});
    }
    status.textContent='Playing Qing Tian by Lazypianist.';
    controls();updateTime();draw();
  }
  function freeze(){
    playing=false;
    cancelAnimationFrame(frame);frame=0;
    if(mode==='full'||mode==='mini')draw();
  }
  audio.addEventListener('playing',sound);
  audio.addEventListener('waiting',freeze);
  audio.addEventListener('pause',()=>{
    busy=false;
    if(!panel.hidden&&!audio.ended){
      freeze();controls();
      status.textContent='Music paused.';
    }
  });
  audio.addEventListener('ended',()=>finish());
  audio.addEventListener('error',()=>{if(audio.error&&mode!=='off'&&!busy)finish({failed:true})});
  audio.addEventListener('timeupdate',updateTime);
  audio.addEventListener('loadedmetadata',updateTime);
  audio.addEventListener('seeking',()=>{soloist=null;freeze()});
  audio.addEventListener('seeked',()=>{
    if(stage.hidden)return;
    playing=!audio.paused&&audio.readyState>=3;
    draw();
  });
  progress.addEventListener('input',()=>{
    audio.currentTime=Number(progress.value);
    updateTime();
  });
  progress.addEventListener('focus',()=>clearTimeout(foldTimer));
  progress.addEventListener('blur',foldSoon);
  cover.onclick=()=>{pin=mode==='mini';show(pin?'full':'mini')};
  toggle.onclick=stopOrPlay;
  accept.onclick=start;
  footer.onclick=stopOrPlay;
  close.onclick=()=>finish();
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||mode==='off'||pausePage())return;
    if(mode==='full'){pin=false;show('mini');cover.focus({preventScroll:true})}
    else finish();
  });
  window.addEventListener('scroll',()=>{
    idle=performance.now()+1000;
    if(mode==='full'&&!pin&&!progress.matches(':focus')&&!panel.querySelector(':focus-visible'))show('mini');
  },{passive:true});

  // Choose a document location only when the song starts. The player can
  // collapse on scroll, but the performers stay with this section or paper.
  let anchor=null, stageVisible=true;
  const seatObserver=new MutationObserver(()=>{
    if(anchor?.hidden){
      anchor=document.querySelector('#publications');
      mountStage();
    }
  });
  function placeStage(){
    const lake=footer.closest('footer');
    if(lake.getBoundingClientRect().top<innerHeight*.68){
      anchor=lake;
    }else{
      let best=Infinity;
      for(const section of document.querySelectorAll('.intro,#news,#publications,.paper:not([hidden])')){
        if(narrow.matches&&section.matches('.intro'))continue;
        const box=section.getBoundingClientRect();
        const center=box.top+(narrow.matches?0:section.id==='publications'?82:box.height*.5);
        const distance=Math.abs(center-innerHeight*.45);
        if(distance<best){best=distance;anchor=section}
      }
    }
    mountStage();
  }
  function mountStage(){
    seatObserver.disconnect();
    if(!anchor)return;
    if(narrow.matches&&anchor.matches('.intro'))anchor.after(stage);
    else if(narrow.matches&&anchor.matches('#news,#publications'))anchor.before(stage);
    else anchor.prepend(stage);
    if(anchor.matches('.paper'))seatObserver.observe(anchor,{attributes:true,attributeFilter:['hidden']});
    stageVisible=true;
  }
  narrow.addEventListener('change',mountStage);
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
    stageVisible=entry.isIntersecting;
    if(stageVisible&&!playing)draw();
  },{rootMargin:'90px'}).observe(stage);

  // All four parts use the same media clock, including after seeks and stalls.
  function after(events,t){
    let a=0,b=events.length;
    while(a<b){
      const mid=(a+b)>>1;
      if(events[mid][0]<=t)a=mid+1;else b=mid;
    }
    return a;
  }
  function envelope(voice,t,decay){
    const events=score.tracks[voice], end=after(events,t);
    let peak=0,note=60,swing=0,bounce=0;
    const chord=[];
    for(let i=end-1;i>=0&&t-events[i][0]<decay*5;i--){
      const [start,level,pitch]=events[i],dt=t-start;
      const energy=level*(1-exp(-dt/.012))*exp(-dt/decay);
      if(energy>peak){peak=energy;note=pitch}
      // A short compression, then a weight-dependent return to rest.
      const u=dt/decay;
      const spring=level*u*exp(1-u);
      bounce=max(bounce,spring);
      swing+=spring*(pitch%2?1:-1);
      if(voice==='keys'&&energy>.12)chord.push(pitch);
    }
    return {peak,note,chord,swing:Math.tanh(swing),bounce};
  }
  function member(name,kind,voice,side,decay){
    const el=document.createElement('button');
    el.type='button';el.className='musician';
    label(el,'Greet '+name);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=360;canvas.setAttribute('aria-hidden','true');
    el.append(canvas);stage.querySelector('.'+side).append(el);
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const part={el,ctx,kind,voice,decay,phase:group.length,hello:-Infinity};
    group.push(part);
    el.onclick=()=>{
      const start=performance.now();
      part.hello=start;
      if(playing&&!reduce.matches){
        const t=audio.currentTime, notes=score.tracks.keys;
        const next=notes[after(notes,t+.12)]?.[0];
        if(next!=null)soloist={phase:part.phase,start:t,answer:next};
      }
      animate(el,[{transform:'none'},{transform:'translateY(3px) scale(1.07,.89)',offset:.14},
        {transform:'translateY(-10px) rotate(-6deg)',offset:.48},{transform:'none'}],
        {duration:480,easing:'ease-in-out'});
      draw();
    };
  }
  if(cast.paint){
    member('the little orange on piano','orange','keys','west',.115);
    member('the sunset cloud on bass','cloud','bass','west',.205);
    member('Tide keeping time','tide','accents','east',.105);
    member('Moon on melody','moon','melody','east',.16);
  }else find('.messenger').hidden=true;
  function assemble(host){
    for(const {el,kind,phase} of group){
      const home=kind==='orange'&&host?host:document.querySelector('[data-friend="'+kind+'"]').getBoundingClientRect();
      const dest=el.getBoundingClientRect();
      const x=dest.left+dest.width/2,y=dest.top+dest.height/2;
      const sign=phase<2?-1:1;
      const travel=home.bottom>0&&home.top<innerHeight;
      const dx=travel?home.left+home.width/2-x:sign*(narrow.matches?100:195);
      const dy=travel?home.top+home.height/2-y:42;
      const frames=[];
      for(let i=0;i<=36;i++){
        const t=i/36, back=(1-t)**2, bounce=absBounce(t), size=.75+.25*(1-back);
        frames.push({opacity:clamp(t*6),transform:
          'translate('+(dx*back)+'px,'+(dy*back-bounce)+'px) rotate('+(sign*back*20)+'deg) scale('+size+')'});
      }
      animate(el,frames,{duration:850+phase*65,delay:phase*77,fill:'backwards'});
    }
    function absBounce(t){return Math.abs(sin(t*PI*2))*(1-t)*38}
  }
  // Instruments live in the same 120-unit drawing space as each face.
  function accessories(g,voice,hit,swing,ready,attack){
    g.save();
    const ink='#272a46', bright='#fbfaff', gold='#ffbc55';
    g.lineCap='round';g.lineJoin='round';
    const line=(points,color,width)=>{
      g.beginPath();g.moveTo(...points[0]);
      for(const point of points.slice(1))g.lineTo(...point);
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    };
    const ellipse=(x,y,w,h,color)=>{
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill();
    };
    const box=(x,y,w,h,r,color)=>{
      g.beginPath();
      if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);
      g.fillStyle=color;g.fill();
    };
    if(voice==='keys'||voice==='host'){
      // A padded band sits behind the leaf. Two ivory pads stay clear of the eyes.
      const tilt=voice==='host' ? .075 : swing*(.042+ready*.055);
      g.save();g.translate(60,100-4*hit);g.rotate(tilt);g.scale(1+.075*hit,1-.114*hit);g.translate(-60,-100);
      g.beginPath();g.moveTo(13,60);g.bezierCurveTo(11,30,29,14,54,15);
      g.moveTo(76,17);g.bezierCurveTo(98,23,107,39,107,60);
      g.strokeStyle=ink;g.lineWidth=6;g.stroke();
      for(const x of [15,105]){
        box(x-7,49,14,30,7,ink);box(x-4,52,8,23,4,'#6d6c90');
        box(x-3,52,5,13,3,'#bebed9');
      }
      g.restore();
      if(voice==='keys'){
        g.translate(61,98+hit*2);
        box(-36,-9,72,24,6,ink);box(-35,-10,70,20,5,'#494e6e');
        const pressed=attack?.chord.map(n=>n%12)??[];
        [0,2,4,5,7,9,11].forEach((pitch,n)=>box(-32+n*9.3,-5,8.5,13,1.6,pressed.includes(pitch)?gold:bright));
        for(const [n,pitch] of [[1,1],[2,3],[4,6],[5,8],[6,10]])
          box(-35+n*9.3,-6,5,8,1.2,pressed.includes(pitch)?gold:ink);
      }
    }else if(voice==='bass'){
      g.translate(59,95-hit*3);g.rotate(-.49+swing*.04-hit*.09);
      // Upright neck, curved body and a string displaced by the pluck.
      box(-11,-5,71,11,4,ink);box(48,-8,18,17,6,'#a96047');
      for(const x of [53,61])for(const y of [-8,8])ellipse(x,y,2.7,3.4,gold);
      ellipse(-23,0,19,16,'#883957');ellipse(-8,0,13,14,'#883957');
      ellipse(-23,-2,18,15,'#ff8a4f');ellipse(-8,-2,12,13,'#ff9b55');
      ellipse(-15,-1,7,7,ink);box(-30,-8,4,14,2,'#723954');
      for(const y of [-2,2])line([[-27,y],[-14,y+hit*3],[60,y]],'#ffdd9e',1.35);
      if(hit>.13)ellipse(46-clamp((attack.note-29)/22)*34,-1,3,3,'#fff0b0');
      line([[-36,0],[-34,-5],[-31,-7]],'#fff3cf',2.4);
    }else if(voice==='accents'){
      // A splash blooms on the stronger attacks and fades with the sound.
      g.translate(57,100);
      const swell=attack?.bounce??0;
      g.globalAlpha=clamp(swell*1.1);
      g.beginPath();g.ellipse(0,0,24+27*swell,3+4*swell,0,0,2*PI);
      g.strokeStyle='#39cacc';g.lineWidth=2.4;g.stroke();
      for(const side of [-1,1]){
        ellipse(side*(32+11*swell),-3-24*swell,3,4.5,'#2abed2');
        ellipse(side*(38+15*swell),-12*swell,2,2.5,gold);
      }
    }else{
      // Two flecks of moonlight become a beamed eighth note.
      const high=attack?clamp((attack.note-58)/26):0;
      g.translate(71+5*swing,31-hit*(4+high*12));
      g.rotate(-.09+swing*.09);
      const note=document.documentElement.dataset.theme==='dark'?'#fff1d2':ink;
      line([[0,0],[0,-18],[20,-21],[20,-3]],note,4.2);
      line([[1,-15],[19,-18]],note,2.4);
      ellipse(-4,0,6.5,5,note);ellipse(16,-3,6.5,5,note);
      if(hit>.1){
        g.globalAlpha=hit;
        line([[33,-11],[33,1]],gold,2.5);line([[28,-5],[38,-5]],gold,2.5);
      }
    }
    g.restore();
  }
  function draw(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    if(stage.hidden||pausePage())return;
    const t=audio.currentTime, now=performance.now(), motion=!reduce.matches&&playing;
    if(soloist&&(!motion||t<soloist.start||t-soloist.answer>.65))soloist=null;
    for(const {ctx,kind,phase,hello,voice,decay} of group){
      const attack=motion?envelope(voice,t,decay):null;
      const hit=clamp((attack?.peak??0)*1.68);
      levels[phase].style.height=(2+hit*10)+'px';
      if(!stageVisible)continue;
      const ready=attack?.bounce??0, swing=attack?.swing??0;
      const wink=reduce.matches?0:clamp(1-(now-hello)/680);
      const towards=phase%2===0?1:-1;
      const pose={
        gx:towards*(.28+swing*.36),gy:.13+hit*(phase===3?-.5:.48),joy:.86,
        lean:swing*(.06+ready*.08)+(phase===1 ? -.09 : phase===2 ? .06 : 0)*hit,
        flex:.05*ready-hit*.15,lift:ready*[6,4,10,7][phase]-hit*2,
        accent:ready*.21+hit*.68,shut:!playing?1:phase===2?clamp((hit-.7)*3):0,
        wink:clamp(wink*2)
      };
      if(soloist&&phase!==soloist.phase){
        const side=Math.sign(soloist.phase-phase);
        const turn=clamp((t-soloist.start)/.18)*clamp(1-(t-soloist.answer)/.6);
        const echo=sin(PI*clamp((t-soloist.answer)/.42));
        pose.gx+=(side*.97-pose.gx)*turn;
        pose.gy-=.42*turn;
        pose.lean+=side*.11*turn;
        pose.lift+=echo*(Math.floor(phase/2)===Math.floor(soloist.phase/2)?10:4);
        pose.accent+=echo*.42;
      }
      cast.paint(ctx,kind,pose);
      accessories(ctx,voice,hit,swing,ready,attack);
    }
    if(motion)frame=requestAnimationFrame(step);
  }
  function step(ts){
    frame=0;
    if(ts-lastDraw>=31){lastDraw=ts;draw()}
    else frame=requestAnimationFrame(step);
  }
  function visibility(){
    waitToAsk();
    if(pausePage()){
      cancelAnimationFrame(frame);frame=0;
    }else draw();
  }
  document.addEventListener('visibilitychange',visibility);
  const dialogs=new MutationObserver(visibility);
  for(const dialog of document.querySelectorAll('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  reduce.addEventListener('change',draw);
  window.addEventListener('glass:theme',draw);
  footer.hidden=false;
  waitToAsk();
}
