(() => {
  const view = document.querySelector('#viewer');
  if (!view?.showModal) return;
  const find = selector => view.querySelector(selector);
  const stage = find('.figure-area'), image = find('.figure-sheet'), picture = find('.figure-sheet img');
  const caption = find('.caption'), veil = find('.veil'), tools = find('.viewer-tools');
  const close = find('.caption button'), zoom = find('.zoom-btn'), dock = find('.dock');
  const label = find('#figure-label'), counter = find('#fig-index');
  const portrait = document.querySelector('.portrait-view');
  const allFigures = [...document.querySelectorAll('a.figure')];
  let figures=allFigures, pads;
  const resources = document.createElement('div');
  resources.className = 'resources';
  caption.insertBefore(resources,close);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = () => !reduce.matches && typeof image.animate === 'function';
  const root = document.documentElement;
  const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
  const wrap = i => (i + figures.length) % figures.length;
  const source = i => i < 0 ? portrait : figures[i];
  const ease = 'cubic-bezier(.19,.82,.21,1)';
  const neutral = () => ({x:0,y:0,k:1});
  const transform = p => 'translate3d('+p.x+'px,'+p.y+'px,0) scale('+p.k+')';
  const pointers = new Map();
  let index, layout, origin, closing = false, pose = neutral();
  let drag, pinch, turn, hideTimer;

  function wake() {
    clearTimeout(hideTimer);
    view.removeAttribute('data-quiet');
    if (pose.k>1.01) {
      hideTimer=setTimeout(() => {
        if (!view.open || pose.k<=1.01 || pointers.size || tools.querySelector(':focus-visible')) return;
        view.setAttribute('data-quiet','');
      },1600);
    }
  }
  function state() {
    const large = pose.k>1.01;
    view.toggleAttribute('data-large',large);
    zoom.setAttribute('aria-pressed',String(large));
    zoom.setAttribute('aria-label',large?'Zoom out':'Zoom in');
    zoom.title=large?'Fit to screen (−)':'Zoom in (+)';
    wake();
  }
  function bounds(i) {
    const thumb=source(i).querySelector('img');
    const naturalWidth=thumb.naturalWidth || +thumb.getAttribute('width') || thumb.width || 1;
    const aspect=naturalWidth/(thumb.naturalHeight || +thumb.getAttribute('height') || thumb.height || 1);
    const padding=innerHeight<500?10:19;
    const top=caption.getBoundingClientRect().bottom+padding;
    const bottom=tools.getBoundingClientRect().top-padding;
    const width=Math.min(view.clientWidth*(innerWidth<720 ? .95 : .9),
      Math.max(65,bottom-top)*aspect, Math.max(1024,naturalWidth));
    const height=width/aspect;
    return {w:width,h:height,cx:view.clientWidth/2,cy:(top+bottom)/2,top,bottom};
  }
  function fit() {
    layout=bounds(index);
    const {w:width,h:height}=layout;
    Object.assign(image.style,{width:width+'px',height:height+'px',
      left:layout.cx-width/2+'px',top:layout.cy-height/2+'px'});
  }
  function limit(p) {
    const dx=Math.max(0,(layout.w*p.k-view.clientWidth)/2+12);
    const dy=Math.max(0,(layout.h*p.k-layout.bottom+layout.top)/2);
    return {x:clamp(p.x,-dx,dx),y:clamp(p.y,-dy,dy),k:p.k};
  }
  function thumbnail() {
    const thumb=source(index).querySelector('img');
    const r=thumb.getBoundingClientRect();
    if (r.bottom<0 || r.top>=innerHeight || !r.width) return {transform:'translateY(14px) scale(.95)',opacity:0};
    return {transform:transform({x:r.left+r.width/2-layout.cx, y:r.top+r.height/2-layout.cy,k:r.width/layout.w}),opacity:1};
  }
  function cancel(el) {
    el.getAnimations?.().forEach(a=>a.cancel());
  }
  // Rebase onto the exact displayed transform when a gesture interrupts a transition.
  function freeze() {
    if (!image.getAnimations?.().length) return;
    const matrix=new DOMMatrix(getComputedStyle(image).transform);
    cancel(image);
    pose={x:matrix.m41,y:matrix.m42,k:matrix.a};
    image.style.transform=transform(pose);
  }
  function place(next,ms=0) {
    const from=ms && canAnimate()?getComputedStyle(image).transform:null;
    if(ms) cancel(image);
    pose=next;
    image.style.transform=transform(pose);
    if (from) image.animate([{transform:from},{transform:transform(pose)}],{duration:ms,easing:ease});
  }
  function shade(value,ms=0) {
    const from=ms && canAnimate()?getComputedStyle(veil).opacity:null;
    if(ms) cancel(veil);
    veil.style.opacity=value;
    if(from) veil.animate([{opacity:from},{opacity:value}],{duration:ms,easing:ease});
  }
  function settle(next=neutral()) {
    view.removeAttribute('data-pull');
    place(next,280);shade(1,210);state();
  }
  function toggleZoom(x=layout.cx,y=layout.cy) {
    if(closing) return;
    finishTurn();
    if(pose.k>1.01) { settle();return }
    const k=innerWidth<720?2.7:2;
    settle(limit({x:(layout.cx-x)*(k-1), y:(layout.cy-y)*(k-1),k}));
  }

  const padFor=new Map();
  for(const figure of allFigures){
    const pad=document.createElement('button');
    const thumb=figure.querySelector('img').cloneNode();
    thumb.removeAttribute('width');thumb.removeAttribute('height');thumb.alt='';
    pad.type='button';
    pad.setAttribute('aria-label','View '+figure.closest('article').querySelector('h3').textContent);
    pad.append(thumb);
    pad.onclick=()=>{const n=figures.indexOf(figure);if(n>=0)moveTo(n,Math.sign(n-targetIndex()))};
    padFor.set(figure,pad);
  }
  function select(i) {
    index=i;
    const link=source(i), paper=link.closest('article'), small=link.querySelector('img');
    const title=paper?.querySelector('h3 a')?.textContent || document.title;
    const venue=paper?.querySelector('.venue')?.textContent || '';
    const single=i===-1;
    view.toggleAttribute('data-portrait',single);
    view.removeAttribute('data-pull');
    for(const item of [dock,find('.prev'),find('.next')]) item.hidden=single || figures.length<2;
    label.textContent=title;
    counter.hidden=single;
    counter.textContent=single?'':(i+1)+' / '+figures.length+' · '+venue;
    const links=[...(paper?.querySelectorAll('.links a:not(.metric)') || [])];
    resources.replaceChildren(...links.map(a=>{
      const copy=a.cloneNode(true);
      copy.title=a.textContent.trim();
      return copy;
    }));
    resources.hidden=!links.length;
    pads.forEach((pad,n)=>n===i?pad.setAttribute('aria-current','true'):pad.removeAttribute('aria-current'));
    if(!dock.hidden) {
      const pad=pads[i];
      dock.scrollTo({left:pad.offsetLeft-(dock.clientWidth-pad.offsetWidth)/2,behavior:reduce.matches?'instant':'smooth'});
    }
    picture.alt=small.alt; picture.src=link.href;
    cancel(image);fit();place(neutral());shade(1,200);state();
  }
  // Lay out the incoming figure at its own native aspect ratio. Both images
  // share a travelling edge, with a small gap so diagrams never overprint.
  function startTurn(to,dir) {
    const incoming=source(to).querySelector('img').cloneNode();
    incoming.loading='eager';incoming.draggable=false;incoming.alt='';
    incoming.setAttribute('aria-hidden','true');
    const end=bounds(to);
    Object.assign(incoming.style,{width:end.w+'px',height:end.h+'px',
      left:end.cx-end.w/2+'px',top:end.cy-end.h/2+'px'});
    stage.append(incoming);
    view.setAttribute('data-turn','');
    turn={incoming,to,dir,end,p:0,commit:false,
      travel:(layout.w+end.w)/2+clamp(view.clientWidth*.019,10,24)};
    renderTurn(0);
  }
  function renderTurn(p) {
    turn.p=p;
    const {incoming,dir,travel}=turn;
    const perspective=Math.max(1050,travel*2.2);
    function slide(el,d,x,y,k) {
      const depth=Math.abs(d);
      const fade=clamp((depth-.14)/.86,0,1);
      el.style.opacity=1-fade*fade*(3-2*fade);
      el.style.transform='translate3d('+(travel*d+x)+'px,'+y+'px,0) perspective('+
        perspective+'px) rotateY('+(-d*8)+'deg) scale('+(k*(1-.10*depth))+')';
      el.style.filter=depth<.22?'none':'blur('+(2.1*(depth-.22)**2)+'px)';
    }
    // Zoomed or partially opening views ease back to their rest position.
    const retain=(1-p)**5;
    slide(image,-dir*p,pose.x*retain,pose.y*retain,1+(pose.k-1)*retain);
    slide(incoming,dir*(1-p),0,0,1);
  }
  function finishTurn(commit=turn?.commit) {
    if(!turn)return;
    const {to,incoming,frame,end,p}=turn;
    cancelAnimationFrame(frame);
    turn=null;
    incoming.remove();view.removeAttribute('data-turn');
    image.style.opacity=image.style.filter='';
    image.style.transform=transform(pose);
    if(!commit)return;
    select(to);
    // A change in caption line count can slightly shift the final center.
    if(canAnimate() && p>.9 && Math.abs(end.cy-layout.cy)>.5) {
      const start={x:0,y:end.cy-layout.cy,k:end.w/layout.w};
      image.animate([{transform:transform(start)},{transform:transform(pose)}],{duration:145,easing:ease});
    }
  }
  function animateTurn(commit,button=false) {
    const t=turn, start=performance.now(), from=t.p, end=commit?1:0;
    cancelAnimationFrame(t.frame);
    t.commit=commit;
    const duration=button?415:95+260*Math.abs(end-from);
    function tick(now){
      if(turn!==t)return;
      const u=clamp((now-start)/duration,0,1);
      if(u===1 || !canAnimate()) {
        const next=t.pending;
        finishTurn();
        if(next)moveTo(next.i,next.dir);
        return;
      }
      const advance=button?1-(1-u)**3*(1+3*u):1-(1-u)**2.45;
      renderTurn(from+(end-from)*advance);
      t.frame=requestAnimationFrame(tick);
    }
    t.frame=requestAnimationFrame(tick);
  }
  const targetIndex=()=>turn?.pending?.i ?? (turn?.commit?turn.to:index);
  function moveTo(i,direction) {
    if(closing || pointers.size || index<0 || figures.length<2 || i===targetIndex())return;
    if(turn){
      // Keep a single pending destination when keys repeat. A reversal can
      // start immediately from the exact current offset in either direction.
      turn.pending=null;
      if(i===index || i===turn.to) {
        if(turn.commit!==(i===turn.to))animateTurn(i===turn.to);
      } else turn.pending={i,dir:direction};
      return;
    }
    if(!canAnimate()){select(i);return}
    freeze();
    startTurn(i,direction);
    animateTurn(true,true);
  }
  function step(dir) {
    if(index>=0 && figures.length>1)moveTo(wrap(targetIndex()+dir),dir);
  }
  function openAt(chosen) {
    if(view.open) return;
    // Snapshot the current topic and ranking for this browsing session.
    figures=[...document.querySelectorAll('.paper:not([hidden]) a.figure')];
    const i=chosen===portrait?-1:figures.indexOf(chosen);
    if(i<0 && chosen!==portrait)return;
    pads=figures.map(figure=>padFor.get(figure));
    dock.replaceChildren(...pads);
    origin=source(i);
    root.style.setProperty('--viewer-gutter',(innerWidth-root.clientWidth)+'px');
    view.showModal();
    select(i);
    if(canAnimate()){
      image.animate([thumbnail(),{transform:transform(pose),opacity:1}],{duration:390,easing:ease});
      for(const el of [veil,tools,caption]) {
        cancel(el);
        el.animate([{opacity:0},{opacity:1}],{duration:el===veil?240:350,easing:ease});
      }
    }
    close.focus({preventScroll:true});
  }
  function resetPointers() { drag=pinch=null;pointers.clear() }
  function dismiss() {
    if(!view.open||closing)return;
    finishTurn();
    closing=true;
    const finish=()=>{
      view.close();
      clearTimeout(hideTimer);
      resetPointers();
      root.style.removeProperty('--viewer-gutter');
      for(const el of [image,veil,tools,caption]) cancel(el);
      for(const key of ['data-pull','data-large','data-quiet'])view.removeAttribute(key);
      origin.focus({preventScroll:true});
      closing=false;
    };
    if(!canAnimate()){finish();return}
    freeze();
    const animation=image.animate([{transform:transform(pose),opacity:1},thumbnail()],
      {duration:265,easing:'cubic-bezier(.3,.1,.17,1)',fill:'forwards'});
    for(const el of [veil,tools,caption]) {
      const alpha=getComputedStyle(el).opacity;
      cancel(el);
      el.animate([{opacity:alpha},{opacity:0}],{duration:248,easing:ease,fill:'forwards'});
    }
    animation.finished.then(finish,finish);
  }
  [portrait,...allFigures].forEach(link=>{
    if(!link)return;
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();openAt(link);
    });
  });
  find('.prev').onclick=()=>step(-1);
  find('.next').onclick=()=>step(1);
  // Momentum events belong to the same two-finger swipe.
  let wheelTime=-Infinity, wheelDistance=0, wheelLocked=false;
  stage.addEventListener('wheel',e=>{
    if(closing || pointers.size || index<0 || figures.length<2 || pose.k>1.01 ||
       e.ctrlKey || e.metaKey || Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
    e.preventDefault();
    if(e.timeStamp-wheelTime>155){wheelDistance=0;wheelLocked=false}
    wheelTime=e.timeStamp;
    if(wheelLocked)return;
    wheelDistance+=e.deltaX*(e.deltaMode===1?16:e.deltaMode===2?view.clientWidth:1);
    if(Math.abs(wheelDistance)>48){wheelLocked=true;step(Math.sign(wheelDistance))}
  },{passive:false});
  close.onclick=dismiss;
  zoom.onclick=()=>toggleZoom();
  view.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  view.addEventListener('keydown',e=>{
    wake();
    if(closing||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='ArrowRight')step(1);
    else if(e.key==='ArrowLeft')step(-1);
    else if(['0','-'].includes(e.key)){finishTurn();settle()}
    else if(['+','='].includes(e.key)){if(pose.k<=1.01)toggleZoom()}
    else return;
    e.preventDefault();
  });
  view.addEventListener('focusin',wake);
  view.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!pointers.size)wake()},{passive:true});
  window.addEventListener('resize',()=>{
    if(!view.open || closing)return;
    finishTurn();resetPointers();cancel(image);fit();settle();
  });
  function pair() {
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  stage.addEventListener('pointerdown',e=>{
    if(closing||e.button!==0||pointers.size>=2)return;
    const onImage=image.contains(e.target) || e.target===turn?.incoming;
    finishTurn();
    wake();
    stage.setPointerCapture(e.pointerId);
    const point={x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,point);
    if(pointers.size===2) {
      freeze();cancel(veil);shade(1);view.removeAttribute('data-pull');
      pinch={...pair(),pose};drag=null;
    } else {
      drag={...point,onImage,t:e.timeStamp,mode:null};
    }
  });
  stage.addEventListener('pointermove',e=>{
    if(closing||!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch) {
      const center=pair(), k=clamp(pinch.pose.k*center.d/pinch.d,1,5), factor=k/pinch.pose.k;
      place(limit({k,
        x:center.x-layout.cx-(pinch.x-layout.cx-pinch.pose.x)*factor,
        y:center.y-layout.cy-(pinch.y-layout.cy-pinch.pose.y)*factor}));
      view.toggleAttribute('data-large',k>1.01);
      return;
    }
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.mode) {
      if(Math.hypot(dx,dy)<5)return;
      freeze();cancel(veil);
      drag.base=pose;
      drag.mode=pose.k>1.01?'pan':Math.abs(dx)>Math.abs(dy)?'swipe':'pull';
      if(drag.mode==='pull')view.setAttribute('data-pull','');
    }
    const base=drag.base;
    if(drag.mode==='pan') {
      place(limit({x:base.x+dx,y:base.y+dy,k:base.k}));
    } else if(drag.mode==='swipe') {
      if(index<0||figures.length<2){place({...base,x:base.x+dx*.2});return}
      if(!canAnimate())return;
      const dir=-Math.sign(dx);
      if(turn && turn.dir!==dir){finishTurn(false);drag.peak=0}
      if(!dir)return;
      if(!turn)startTurn(wrap(index+dir),dir);
      renderTurn(clamp(Math.abs(dx)/turn.travel,0,1));
      drag.peak=Math.max(drag.peak||0,Math.abs(dx));
    } else {
      const pull=clamp(dy/view.clientHeight,0,.7);
      place({x:base.x+dx*.22,y:base.y+dy*(dy<0 ? .18 : .94),k:base.k*(1-.5*pull)});
      shade(1-1.35*pull);
    }
  });
  function release(e){
    if(!pointers.delete(e.pointerId)||closing)return;
    const cancelled=e.type==='pointercancel'||e.type==='lostpointercapture';
    if(pinch) {
      pinch=null;
      if(pose.k<1.04) settle(); else state();
      const remaining=pointers.values().next().value;
      drag=remaining?{...remaining,t:e.timeStamp,base:pose,mode:'pan'}:null;
      return;
    }
    if(!drag)return;
    const last=drag;drag=null;
    const dx=e.clientX-last.x,dy=e.clientY-last.y,ms=Math.max(1,e.timeStamp-last.t);
    if(turn && last.mode==='swipe') {
      const d=-dx*turn.dir;
      const reversed=last.peak-d>Math.max(28,layout.w*.07);
      const commit=!cancelled && !(reversed && turn.p<.65) &&
        (d>Math.min(turn.travel*.24,145) || (d>28 && d/ms>.42));
      animateTurn(commit);
      return;
    }
    if(cancelled) { settle(last.mode==='pan'?limit(pose):neutral());return }
    if(last.mode==='swipe' && index>=0 && figures.length>1 && Math.abs(dx)>Math.min(innerWidth*.2,100,Math.max(30,ms*.55))) {
      moveTo(wrap(index-Math.sign(dx)),-Math.sign(dx));
    } else if(last.mode==='pull' && dy>Math.min(view.clientHeight*.18,120,Math.max(52,ms*.63))) dismiss();
    else if(!last.mode && !last.onImage) dismiss();
    else if(!last.mode) toggleZoom(e.clientX,e.clientY);
    else if(last.mode==='pan')state();
    else settle();
  }
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(kind,release);
})();
