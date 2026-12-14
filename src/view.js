(() => {
  const find = selector => document.querySelector(selector);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mast = find('.mast');
  const group = find('.mast-inner');
  const nav = find('.tabs');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link=>find(link.hash));
  const slider = find('.slider');
  const theme = find('.theme');
  const back = find('.back-top');
  const end = find('#contact');
  const portrait = find('.portrait');
  const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));

  function labelTheme() {
    const night = root.dataset.theme === 'dark';
    const label = 'Switch to ' + (night ? 'light' : 'dark') + ' mode';
    theme.setAttribute('aria-label',label);
    theme.title=label;
    find('meta[name="theme-color"]').content=night?'#101113':'#ffffff';
    window.dispatchEvent(new Event('glass:theme'));
  }
  theme.hidden=false;
  labelTheme();
  theme.onclick=()=>{
    const update=()=>{
      root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
      try { localStorage.setItem('jiasen-theme',root.dataset.theme) } catch {}
      labelTheme();
    };
    if(!document.startViewTransition || reduced.matches){update();return}
    const box=theme.getBoundingClientRect();
    const x=box.left+box.width*.5, y=box.top+box.height*.5;
    const end=Math.ceil(Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)));
    const circle=r=>'circle('+r+'px at '+x+'px '+y+'px)';
    const transition=document.startViewTransition(update);
    transition.ready.then(()=>{
      root.animate({clipPath:[circle(16),circle(end)]},
        {pseudoElement:'::view-transition-new(root)',duration:565,easing:'cubic-bezier(.32,.08,.17,1)',fill:'both'})
        .finished.catch(()=>{});
    }).catch(()=>{});
  };

  let current, pending, gesture, frame, settle, lastAnchor=-1, suppressClick=false;
  const moveSelection=(link)=>{
    if(current&&current!==link&&!reduced.matches&&!nav.hasAttribute('data-drag')){
      slider.animate([{scale:'1 1'},{scale:'1.20 .91',offset:.3},{scale:'.97 1.03',offset:.71},{scale:'1 1'}],
        {duration:440,easing:'ease-out'});
    }
    if(current!==link) {
      current?.removeAttribute('aria-current');
      link.setAttribute('aria-current','location');
      current=link;
    }
    slider.style.width=link.offsetWidth+'px';
    slider.style.transform='translateX('+link.offsetLeft+'px)';
  };
  function arrange(force=false){
    frame=0;
    const y=scrollY, h=innerHeight, last=root.scrollHeight-h;
    const tail=end.getBoundingClientRect().top;
    const pic=portrait.getBoundingClientRect();
    const target=document.getElementById(location.hash.slice(1));
    let i=0;
    for (let n=1;n<sections.length;n++) {
      if (sections[n].getBoundingClientRect().top<=Math.min(136,h*.3)) i=n;
    }
    if(last>0 && (last-y<6 || tail<h*.43)) i=links.length-1;
    if(target?.matches('.paper') && lastAnchor>=0 && Math.abs(y-lastAnchor)<3)
      i=sections.indexOf(find('#publications'));
    const active=pending||links[i];
    if(!gesture?.dragging && (active!==current||force)) moveSelection(active);
    mast.classList.toggle('scrolled',y>18);
    mast.classList.toggle('over-image',pic.top<58&&pic.bottom>2);
    group.classList.toggle('compact',y>185 && tail>h*.51 && !nav.matches(':focus-within'));
    back.hidden=y<Math.min(420,h*.6);
  }
  function queue(){if(!frame) frame=requestAnimationFrame(()=>arrange())}
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',()=>arrange(true));
  if('ResizeObserver' in window) new ResizeObserver(()=>arrange(true)).observe(document.body);
  document.fonts.ready.then(()=>arrange(true));
  arrange(true);

  function stopTracking(){
    pending=null;clearTimeout(settle);queue();
  }
  for(const evt of ['wheel','touchstart','keydown']) window.addEventListener(evt,stopTracking,{passive:true});
  function follow(link,paper){
    pending=link;
    moveSelection(link);
    clearTimeout(settle);
    settle=setTimeout(()=>{
      if(paper)lastAnchor=scrollY;
      stopTracking();
    },reduced.matches?40:880);
  }
  nav.addEventListener('click',e=>{
    if(suppressClick && e.isTrusted && e.detail){suppressClick=false;e.preventDefault();return}
    const link=e.target.closest('a');
    if(link&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey) follow(link);
  });
  back.addEventListener('click',()=>follow(links[0]));
  document.addEventListener('click',e=>{
    const a=e.target.closest('.headline-list a');
    if(!a)return;
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const paper=find(a.hash);
    if(a.closest('dialog'))a.closest('dialog').close();
    follow(links.find(l=>l.hash==='#publications'),paper);
    paper.classList.remove('arrival');
    requestAnimationFrame(()=>requestAnimationFrame(()=>paper.classList.add('arrival')));
    paper.addEventListener('animationend',()=>paper.classList.remove('arrival'),{once:true});
  });

  // Keep native vertical scrolling when swiping across the section control.
  nav.addEventListener('pointerdown',e=>{
    if(e.button||!e.isPrimary)return;
    suppressClick=false;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  nav.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    if(!gesture.dragging){
      const dx=Math.abs(e.clientX-gesture.x);
      if(Math.abs(e.clientY-gesture.y)>dx+4){gesture=null;return}
      if(dx<6)return;
      nav.setPointerCapture(e.pointerId);
      gesture.dragging=true;
      nav.dataset.drag='';
    }
    const r=nav.getBoundingClientRect();
    const x=(e.clientX-r.left)*nav.offsetWidth/r.width;
    const distance=l=>Math.abs(l.offsetLeft+l.offsetWidth/2-x);
    const hit=links.reduce((a,b)=>distance(a)<distance(b)?a:b);
    for(const link of links)link.toggleAttribute('data-hovered',link===hit);
    gesture.link=hit;
    const w=hit.offsetWidth;
    slider.style.width=w+'px';
    slider.style.transform='translateX('+clamp(x-w/2,3,nav.clientWidth-w-3)+'px)';
  });
  function finish(e){
    if(gesture?.id!==e.pointerId)return;
    const g=gesture;
    gesture=null;
    if(!g.dragging)return;
    delete nav.dataset.drag;
    links.forEach(l=>l.removeAttribute('data-hovered'));
    const bounds=nav.getBoundingClientRect();
    if(e.type==='pointerup'&&e.clientY>bounds.top-28&&e.clientY<bounds.bottom+28){
      suppressClick=true;
      g.link.click();
      setTimeout(()=>{suppressClick=false},360);
    }
    arrange(true);
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture']) nav.addEventListener(event,finish);
  nav.addEventListener('pointerleave',()=>{if(!gesture?.dragging)gesture=null});
  for(const el of document.querySelectorAll('.floating')){
    const light=e=>{
      if(reduced.matches)return;
      const rect=el.getBoundingClientRect();
      el.style.setProperty('--mx',e.clientX-rect.x+'px');
      el.style.setProperty('--my',e.clientY-rect.y+'px');
    };
    el.addEventListener('pointermove',light,{passive:true});
    el.addEventListener('pointerdown',light,{passive:true});
  }

  const copy=find('.copy'),status=copy.querySelector('span');
  let reset;
  copy.hidden=false;
  copy.addEventListener('click',async()=>{
    clearTimeout(reset);
    let copied=false;
    try{await navigator.clipboard.writeText(copy.dataset.address);copied=true}catch{
      const field=document.createElement('textarea');
      field.value=copy.dataset.address;
      field.style.cssText='position:fixed;inset:0 auto auto 0;opacity:0';
      document.body.append(field);field.select();
      try{copied=document.execCommand('copy')}catch{}
      field.remove();copy.focus({preventScroll:true});
    }
    status.textContent=copied?'Copied!':'Try Email';
    reset=setTimeout(()=>{status.textContent='Copy email'},1800);
  });
})();
