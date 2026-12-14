function concert(score,pianoMotion,singing,portraitPerformance){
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
  const {sin,PI,max,min}=Math;
  const piano=pianoMotion(score);
  const singer=portraitPerformance(singing(score),reduce);
  const pausedVisuals=()=>document.hidden||(!singer.enlarged()&&pausePage());
  const clamp=t=>max(0,min(1,t));
  const inviteKey='qing-tian:invited';
  const solo=find('.messenger').getContext('2d');
  let mode='off', playing=false, busy=false, generation=0, frame=0, lastDraw=0;
  let inviteTimer, expireTimer, foldTimer, remaining=22000, since=0, idle=0;
  let invited=false, pin=false, origin=null, keyStart=false;
  let scrubbing=false,hold=false,blendStart=-Infinity;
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
  // Only the controls change contrast when they pass over the landscape.
  const lake=footer.closest('footer');
  function contrast(){
    if(panel.hidden)return;
    const water=lake.getBoundingClientRect(),box=panel.getBoundingClientRect();
    panel.toggleAttribute('data-lake',box.top+box.height*.5>water.top+water.height*.43);
  }
  if(window.ResizeObserver){
    const sizes=new ResizeObserver(contrast);
    sizes.observe(panel);
    sizes.observe(document.body);
  }
  window.addEventListener('resize',contrast);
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
    contrast();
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
      accessories(solo,'host');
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
    singer.stop();
    scrubbing=hold=false;
    blendStart=-Infinity;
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
    singer.start();
    if(opening){
      hold=false;
      blendStart=-Infinity;
      const host=mode==='ask'?find('.messenger').getBoundingClientRect():null;
      show('full');
      cast.gather?.(true);
      placeStage();
      assemble(host);
      if(keyStart)toggle.focus({preventScroll:true});
    }
    status.textContent='Playing Qing Tian by Lazypianist.';
    controls();updateTime();
    if(!opening)blendPose();
    draw();
  }
  function blendPose(){
    if(!hold||scrubbing||audio.seeking)return;
    hold=false;
    blendStart=performance.now();
    for(const member of group)member.from=member.last;
  }
  function freeze(){
    playing=false;
    cancelAnimationFrame(frame);frame=0;
    hold=true;
  }
  audio.addEventListener('playing',sound);
  audio.addEventListener('waiting',freeze);
  audio.addEventListener('pause',()=>{
    busy=false;
    singer.stop();
    if(!panel.hidden&&!audio.ended){
      freeze();controls();draw();
      status.textContent='Music paused.';
    }
  });
  audio.addEventListener('ended',()=>finish());
  audio.addEventListener('error',()=>{if(audio.error&&mode!=='off'&&!busy)finish({failed:true})});
  audio.addEventListener('timeupdate',updateTime);
  audio.addEventListener('loadedmetadata',updateTime);
  audio.addEventListener('seeking',()=>{
    soloist=null;
    if(mode==='mini'||mode==='full')freeze();
  });
  function resumeAtCursor(){
    if(mode!=='mini'&&mode!=='full')return;
    playing=!audio.paused&&audio.readyState>=3;
    if(playing)blendPose();
    draw();
  }
  audio.addEventListener('seeked',resumeAtCursor);
  progress.addEventListener('pointerdown',event=>{
    scrubbing=true;
    hold=true;
    progress.setPointerCapture(event.pointerId);
  });
  progress.addEventListener('lostpointercapture',()=>{
    scrubbing=false;
    if(!audio.seeking)resumeAtCursor();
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
    else if(mode==='full'||mode==='mini')contrast();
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

  function member(name,kind,voice,side){
    const el=document.createElement('button');
    el.type='button';el.className='musician';
    label(el,'Greet '+name);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=360;canvas.setAttribute('aria-hidden','true');
    const light=document.createElement('span');
    light.className='stage-light';light.setAttribute('aria-hidden','true');
    el.dataset.kind=kind;
    el.append(light,canvas);stage.querySelector('.'+side).append(el);
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const part={el,ctx,kind,voice,light,phase:group.length,hello:-Infinity};
    group.push(part);
    el.onclick=()=>{
      const start=performance.now();
      part.hello=start;
      if(playing&&!reduce.matches){
        const t=audio.currentTime,next=piano.nextNote(t+.22);
        if(next!=null)soloist={phase:part.phase,start:t,answer:next};
      }
      animate(el,[{transform:'none'},{transform:'translateY(1px) scale(1.025,.97)',offset:.14},
        {transform:'translateY(-5px) rotate(-4deg)',offset:.48},{transform:'none'}],
        {duration:740,easing:'ease-in-out'});
      draw();
    };
  }
  if(cast.paint){
    member('the little orange on piano','orange','keys','west');
    member('the sunset cloud on bass','cloud','bass','west');
    member('Tide keeping time','tide','accents','east');
    member('Moon on melody','moon','melody','east');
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
        const t=i/36, back=(1-t)**2, bounce=sin(PI*t)*24, size=.75+.25*(1-back);
        frames.push({opacity:clamp(t*6),transform:
          'translate('+(dx*back)+'px,'+(dy*back-bounce)+'px) rotate('+(sign*back*20)+'deg) scale('+size+')'});
      }
      animate(el,frames,{duration:850+phase*65,delay:phase*77,fill:'backwards'});
    }
  }
  // Instruments live in the same 120-unit drawing space as each face.
  function accessories(g,voice,pose,cue){
    g.save();
    // The instruments share the character's pivot and follow the same arc.
    if(pose){
      g.translate(60,100-pose.lift);
      g.rotate(pose.lean);
      g.scale(1-pose.flex*.71,1+pose.flex);
      g.translate(-60,-100);
    }
    const {light=0,rise=0,swing=0,pitch=60,chord}=cue??{};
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
      g.save();
      if(voice==='host'){g.translate(60,100);g.rotate(.075);g.translate(-60,-100)}
      g.beginPath();g.moveTo(13,60);g.bezierCurveTo(11,30,29,14,54,15);
      g.moveTo(76,17);g.bezierCurveTo(98,23,107,39,107,60);
      g.strokeStyle=ink;g.lineWidth=6;g.stroke();
      for(const x of [15,105]){
        box(x-7,49,14,30,7,ink);box(x-4,52,8,23,4,'#6d6c90');
        box(x-3,52,5,13,3,'#bebed9');
      }
      g.restore();
      if(voice==='keys'){
        g.translate(61,98+rise);
        box(-36,-9,72,24,6,ink);box(-35,-10,70,20,5,'#494e6e');
        const key=(note,x,y,w,h,r,color)=>{
          box(x,y,w,h,r,color);
          if(chord?.[note]){
            g.globalAlpha=clamp(chord[note]*1.45);
            box(x,y,w,h,r,gold);
            g.globalAlpha=1;
          }
        };
        [0,2,4,5,7,9,11].forEach((note,n)=>key(note,-32+n*9.3,-5,8.5,13,1.6,bright));
        for(const [n,note] of [[1,1],[2,3],[4,6],[5,8],[6,10]])
          key(note,-35+n*9.3,-6,5,8,1.2,ink);
      }
    }else if(voice==='bass'){
      g.translate(59,95-rise);g.rotate(-.49+swing*.03-rise*.055);
      // Upright neck, curved body and a string displaced by the pluck.
      box(-11,-5,71,11,4,ink);box(48,-8,18,17,6,'#a96047');
      for(const x of [53,61])for(const y of [-8,8])ellipse(x,y,2.7,3.4,gold);
      ellipse(-23,0,19,16,'#883957');ellipse(-8,0,13,14,'#883957');
      ellipse(-23,-2,18,15,'#ff8a4f');ellipse(-8,-2,12,13,'#ff9b55');
      ellipse(-15,-1,7,7,ink);box(-30,-8,4,14,2,'#723954');
      for(const y of [-2,2])line([[-27,y],[-14,y+light*2],[60,y]],'#ffdd9e',1.35);
      g.globalAlpha=light;
      ellipse(46-clamp((pitch-29)/22)*34,-1,3,3,'#fff0b0');
      g.globalAlpha=1;
      line([[-36,0],[-34,-5],[-31,-7]],'#fff3cf',2.4);
    }else if(voice==='accents'){
      // A quiet reflection opens at the waterline, under the moving crest.
      g.translate(57,102+pose.lift);
      g.rotate(-pose.lean);
      g.globalAlpha=.22+light*.5;
      g.beginPath();g.ellipse(0,0,33+15*rise,3+2*rise,0,0,2*PI);
      g.strokeStyle='#39cacc';g.lineWidth=2.1;g.stroke();
    }else{
      // Two flecks of moonlight become a beamed eighth note.
      const high=clamp((pitch-58)/26);
      g.translate(71+4*swing,26-rise*(4+high*6));
      g.rotate(-.09+swing*.09);
      const note=document.documentElement.dataset.theme==='dark'?'#fff1d2':ink;
      line([[0,0],[0,-18],[20,-21],[20,-3]],note,4.2);
      line([[1,-15],[19,-18]],note,2.4);
      ellipse(-4,0,6.5,5,note);ellipse(16,-3,6.5,5,note);
      if(light>0){
        g.globalAlpha=light;
        line([[33,-11],[33,1]],gold,2.5);line([[28,-5],[38,-5]],gold,2.5);
      }
    }
    g.restore();
  }
  function draw(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    if((mode!=='mini'&&mode!=='full')||pausedVisuals()||(!audio.paused&&(scrubbing||hold)))return;
    const t=audio.currentTime, now=performance.now(), motion=!reduce.matches&&playing;
    const blend=motion?clamp((now-blendStart)/420):1;
    const mix=blend*blend*(3-2*blend);
    if(playing)singer.draw(t,now);
    if(singer.enlarged()){
      if(motion)frame=requestAnimationFrame(step);
      return;
    }
    if(soloist&&(!motion||t<soloist.start||t-soloist.answer>.84))soloist=null;
    for(const member of group){
      const {ctx,kind,phase,hello,voice,light}=member;
      const cue=motion?piano.sample(t,voice,phase):null;
      levels[phase].style.transform='scaleY('+(.2+(cue?.light??0))+')';
      if(!stageVisible)continue;
      const pose=cue?.pose??{gx:phase%2===0 ? .24 : -.24,gy:.09,joy:.86,
        lean:0,flex:0,lift:0,accent:0,shut:playing?0:1};
      if(mix<1&&member.from){
        const from=member.from;
        for(const key of ['gx','gy','lean','flex','lift','accent','shut'])
          pose[key]=from.pose[key]+(pose[key]-from.pose[key])*mix;
        for(const key of ['swing','rise','glow','light'])
          cue[key]=from[key]+(cue[key]-from[key])*mix;
      }
      light.style.opacity=(cue?.glow??0).toFixed(3);
      member.last=cue??{pose,swing:0,rise:0,glow:0,light:0};
      pose.wink=reduce.matches?0:clamp(1-(now-hello)/680);
      if(soloist&&phase!==soloist.phase){
        const side=Math.sign(soloist.phase-phase);
        const turn=clamp((t-soloist.start)/.33)*clamp(1-(t-soloist.answer)/.8);
        const echo=sin(PI*clamp((t-soloist.answer)/.78))**2;
        pose.gx+=(side*.97-pose.gx)*turn;
        pose.gy-=.42*turn;
        pose.lean+=side*.06*turn;
        pose.lift+=echo*(Math.floor(phase/2)===Math.floor(soloist.phase/2)?4:2);
        pose.accent+=echo*.18;
      }
      cast.paint(ctx,kind,pose);
      accessories(ctx,voice,pose,cue);
    }
    if(motion)frame=requestAnimationFrame(step);
  }
  function step(ts){
    frame=0;
    if(ts-lastDraw>=(stageVisible||singer.visible()?14:49)){lastDraw=ts;draw()}
    else frame=requestAnimationFrame(step);
  }
  function visibility(){
    waitToAsk();
    if(pausedVisuals()){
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
