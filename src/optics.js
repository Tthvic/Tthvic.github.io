// Generate a signed two-channel normal field for the rounded edge of each
// lens. Backdrop filtering only: the icons and typography remain sharp.
(() => {
  const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const profiles=one('.profiles');
  for(const link of profiles.querySelectorAll('a')){
    const land=()=>{
      profiles.style.setProperty('--icon-size',link.offsetWidth+'px');
      profiles.style.setProperty('--icon-x',link.offsetLeft-5+'px');
    };
    for(const event of ['pointerenter','focus'])link.addEventListener(event,land);
  }
  function lenses() {
    if(!window.ResizeObserver || !window.SVGFEImageElement || !CSS.supports('backdrop-filter','url(#test) blur(1px)'))return;
    // Safari and Firefox get the simpler, native blur.
    if(!/Chrome|Chromium|Edg\//.test(navigator.userAgent))return;
    const svg=(name,attrs)=>{
      const node=document.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      return node;
    };
    const defs=svg('svg',{'aria-hidden':'true',width:0,height:0,style:'position:absolute;pointer-events:none;overflow:hidden'});
    document.body.append(defs);
    const cache=new Map();
    function create(w,h,r){
      const id='lens-'+w+'-'+h+'-'+r;
      if(cache.has(id))return id;
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      const map=ctx.createImageData(w,h), rim=Math.min(10,r*.5);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const dx=x+.5-Math.max(r,Math.min(x+.5,w-r));
        const dy=y+.5-Math.max(r,Math.min(y+.5,h-r));
        const d=Math.hypot(dx,dy);
        const depth=Math.max(0,Math.min(1,(r-d)/rim));
        const bend=-Math.pow(1-depth,2)*114/(d||1);
        const p=(y*w+x)*4;
        map.data[p]=128+dx*bend;
        map.data[p+1]=128+dy*bend;
        map.data[p+2]=128;map.data[p+3]=255;
      }
      ctx.putImageData(map,0,0);
      const filter=svg('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
      filter.append(svg('feImage',{href:canvas.toDataURL(),width:'100%',height:'100%',preserveAspectRatio:'none',result:'normals'}),
        svg('feDisplacementMap',{in:'SourceGraphic',in2:'normals',scale:21,xChannelSelector:'R',yChannelSelector:'G'}));
      defs.append(filter);
      cache.set(id,filter);
      return id;
    }
    const observer=new ResizeObserver(entries=>{
      for(const {target} of entries) {
        const w=target.offsetWidth,h=target.offsetHeight;
        if(!h||!w||Math.max(w,h)>640)continue;
        const radius=parseFloat(getComputedStyle(target).borderTopLeftRadius);
        const id=create(w,h,Math.min(w/2,h/2,radius||h/2));
        if(!id)continue;
        target.style.setProperty('--refract','url(#'+id+')');
        target.classList.add('optical');
      }
      const used=new Set(all('.optical').map(el=>el.style.getPropertyValue('--refract')));
      for(const [id,filter] of cache)if(!used.has('url(#'+id+')')){filter.remove();cache.delete(id)}
    });
    all('.floating').forEach(el=>observer.observe(el));
  }
  lenses();

  // A single hand-off, timer and frame clock shared across all paper thumbnails.
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const ease=n=>{n=clamp(n,0,1);return n*n*(3-2*n)};
  const swell=n=>{n=clamp(n,0,1);return 4*n*(1-n)};
  const translate=(x,y)=>'translate('+x+'px,'+y+'px)';
  let current,rig,lens,enlarged,helper,gripBar,delay,raf,lastDelivery=-Infinity;
  const blocked=()=>!fine.matches||reduce.matches||innerWidth<=595||document.hidden||one('dialog[open]');
  function putDown(){
    const request=current?.request;
    if(!request)return;
    current.request=null;
    helper.hidden=gripBar.hidden=true;
    request.release();
  }
  function hide(){
    if(!current)return;
    clearTimeout(delay);
    cancelAnimationFrame(raf);
    raf=0;
    if(rig)rig.hidden=true;
    putDown();
    current=null;
  }
  function mount(){
    if(!rig){
      rig=document.createElement('span');
      rig.className='loupe-rig';
      rig.setAttribute('aria-hidden','true');
      lens=document.createElement('span');lens.className='loupe';
      enlarged=document.createElement('img');enlarged.alt='';enlarged.draggable=false;
      helper=document.createElement('canvas');helper.width=helper.height=360;
      gripBar=document.createElement('span');gripBar.className='loupe-handle';
      lens.append(enlarged);rig.append(gripBar,lens,helper);
    }
    const {a,thumb}=current;
    enlarged.src=thumb.currentSrc||thumb.src;
    a.parentNode.append(rig);
    rig.hidden=false;
    helper.hidden=gripBar.hidden=true;
  }
  function open(){
    if(!current||blocked()||!current.a.matches(':hover'))return hide();
    mount();
    current.start=performance.now();
    if(current.start-lastDelivery>1600){
      const request={canvas:helper};
      window.dispatchEvent(new CustomEvent('lens:borrow',{detail:request}));
      if(request.release){
        current.request=request;
        lastDelivery=current.start;
        helper.hidden=gripBar.hidden=false;
      }
    }
    // Draw immediately so no previous pose appears while waiting for the next frame.
    draw(current.start);
  }
  function draw(now){
    raf=0;
    if(!current||blocked())return hide();
    const {a,thumb,x,y,start,request}=current;
    const b=thumb.getBoundingClientRect(), f=a.parentNode.getBoundingClientRect();
    const radius=lens.offsetWidth/2;
    if(!radius||!b.width)return hide();
    const cx=clamp(x,radius+6,Math.min(document.documentElement.clientWidth-6,b.right+18)-radius);
    const cy=clamp(y,65+radius,Math.max(65+radius,innerHeight-radius-6));
    const k=clamp(thumb.naturalWidth/b.width,2.05,3.15);
    const elapsed=Math.max(0,now-start), p=clamp(elapsed/1030,0,1);
    let size=1, alpha=1, tx=0, ty=0, sx=x, sy=y;

    if(request){
      // Start at the outer edge. The glass, sampled image and grip all approach
      // a live pointer target on the same curve and settle before the helper lets go.
      if(!current.origin)current.origin={
        x:Math.max(55,b.left+18),
        y:clamp(b.bottom-18,cy-48,cy+65),
        side:cy+radius+56>innerHeight?-1:1
      };
      const origin=current.origin, travel=ease((p-.09)/.43);
      const push=swell((p-.09)/.43), load=swell(p/.17), land=swell((p-.48)/.13);
      const breath=swell((p-.58)/.19), leave=ease((p-.74)/.26);
      tx=(origin.x-cx)*(1-travel);
      ty=(origin.y-cy)*(1-travel)-push*19+load*3+land*1.2;
      size=.27+.73*ease((p-.14)/.39)+.023*land;
      alpha=ease(p/.10);
      sx=x+(origin.x-x)*(1-travel);
      sy=y+(origin.y-y)*(1-travel)-push*19;
      const rim=radius*size-3;
      const grip=1-ease((p-.61)/.19);
      const reach=rim+32+18*leave;
      const ax=-clamp((cx+tx-23)/reach,.2,.88);
      const ay=origin.side*Math.sqrt(1-ax*ax);
      const bx=tx+ax*rim, by=ty+ay*rim;
      const px=tx+ax*reach, py=ty+ay*reach+3*land-8*swell((p-.74)/.26);
      const tilt=Math.atan2(ay,ax);
      gripBar.style.transform=translate(bx,by)+' rotate('+tilt+'rad) scaleX('+grip+')';
      gripBar.style.opacity=alpha*grip;
      const flex=.12*load-.06*push+.1*land-.045*breath;
      const scale=1-.42*leave;
      helper.style.transform=translate(px,py)+' rotate('+(.16*push-.09*load-.1*leave)+'rad) scale('+
        (scale*(1+flex*.63))+','+(scale*(1-flex))+')';
      helper.style.opacity=alpha*(1-leave);
      const distance=Math.hypot(tx-px,ty-py)||1;
      request.pose?.(p,(tx-px)/distance,(ty-py)/distance);
      if(p>=1)putDown();
    }else if(elapsed<175){
      alpha=ease(elapsed/175);
      size=.65+.35*alpha;
    }
    rig.style.left=cx-f.left+'px';
    rig.style.top=cy-f.top+'px';
    lens.style.opacity=alpha;
    lens.style.transform=translate(tx,ty)+' scale('+size+')';
    enlarged.style.width=b.width*k+'px';
    enlarged.style.transform=translate(radius-(sx-b.left)*k,radius-(sy-b.top)*k);
    // The thumbnail itself scales for 400 ms on hover. After that the lens is event-driven.
    if(current.request||elapsed<225)raf=requestAnimationFrame(draw);
  }
  for(const a of all('.figure')){
    const thumb=a.querySelector('img');
    a.addEventListener('pointerenter',e=>{
      hide();
      if(!thumb||blocked()||e.pointerType==='touch'||e.buttons)return;
      current={a,thumb,x:e.clientX,y:e.clientY};
      delay=setTimeout(open,185);
    });
    a.addEventListener('pointermove',e=>{
      if(current?.a!==a)return;
      if(e.buttons||e.pointerType==='touch')return hide();
      current.x=e.clientX;current.y=e.clientY;
      if(current.start!=null&&!raf)raf=requestAnimationFrame(draw);
    });
    for(const type of ['pointerleave','pointerdown','pointercancel','blur']){
      a.addEventListener(type,()=>{if(current?.a===a)hide()});
    }
  }
  for(const type of ['resize','scroll','pagehide','blur'])window.addEventListener(type,hide,{passive:true});
  document.addEventListener('visibilitychange',hide);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
  document.addEventListener('click',hide,true);
  fine.addEventListener('change',hide);
  reduce.addEventListener('change',hide);
  const dialogs=new MutationObserver(()=>{if(current&&one('dialog[open]'))hide()});
  for(const dialog of all('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});

  // Windows often shows regional indicators as letters.
  const flags={
    '🇪🇸':'<svg class="country" viewBox="0 0 38 26" role="img" aria-label="Spain"><path fill="#c12335" d="M0 0h38v26H0z"/><path fill="#ffc928" d="M0 6.5h38v13H0z"/><path fill="#bc3842" d="M8 10h6v5q-3 4-6 0zm1-2h4v1H9z"/><path stroke="#fff" stroke-width="1.1" d="M7 10v7m8-7v7m-4-6v4"/></svg>',
    '🇦🇪':'<svg class="country" viewBox="0 0 38 26" role="img" aria-label="United Arab Emirates"><path fill="#fff" d="M0 0h38v26H0z"/><path fill="#079552" d="M0 0h38v8.67H0z"/><path fill="#111" d="M0 17.33h38V26H0z"/><path fill="#ed253c" d="M0 0h10v26H0z"/></svg>'
  };
  for(const p of all('.updates li p')){
    if(/🇪🇸|🇦🇪/.test(p.textContent))p.innerHTML=p.innerHTML
      .replace(/\((?:🇪🇸|🇦🇪) [^<()]+\)/gu,place=>'<span class="location">'+place+'</span>')
      .replace(/🇪🇸|🇦🇪/gu,s=>flags[s]);
  }
  const older=one('.updates details'),sheet=one('#archive');
  if(!older||!sheet?.showModal)return;
  const history=one('.history');
  let year,group;
  for(const source of all('.updates .headline-list li')){
    const row=source.cloneNode(true);
    const time=row.querySelector('time'), label=time.dateTime.slice(0,4);
    if(year!==label){
      year=label;
      const h=document.createElement('h3');
      h.textContent=year;
      group=document.createElement('ul');group.className='headline-list';
      history.append(h,group);
    }
    time.textContent=time.textContent.replace(label,'').trim();
    if(!time.textContent)row.classList.add('no-month');
    group.append(row);
  }
  const more=document.createElement('button');
  more.className='news-open';more.type='button';more.textContent='All news';
  more.setAttribute('aria-haspopup','dialog');more.setAttribute('aria-controls','archive');
  older.replaceWith(more);
  const close=sheet.querySelector('button');
  let pull, exiting;
  const motion=()=>matchMedia('(max-width:595px)').matches?'translateY(108%)':'translateY(32px) scale(.93)';
  more.onclick=()=>{
    document.documentElement.style.setProperty('--scroll-gap',innerWidth-document.documentElement.clientWidth+'px');
    sheet.showModal();
    sheet.scrollTop=0;
    if(!reduce.matches)sheet.animate([{transform:motion(),opacity:.2},{transform:'none',opacity:1}],
      {duration:390,easing:'cubic-bezier(.19,.86,.24,1)'});
  };
  const done=()=>{
    if(exiting)return;
    if(reduce.matches){sheet.close();return}
    exiting=true;
    sheet.animate([{transform:getComputedStyle(sheet).transform},{transform:motion(),opacity:0}],
      {duration:220,easing:'ease-out'}).finished.then(()=>{sheet.close();exiting=false});
  };
  sheet.onclose=()=>{sheet.style.transform='';pull=null};
  close.onclick=done;
  sheet.oncancel=e=>{e.preventDefault();done()};
  sheet.onclick=e=>{
    const b=sheet.getBoundingClientRect();
    if(e.target===sheet && (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))done();
  };
  const handle=sheet.querySelector('header');
  handle.onpointerdown=e=>{
    if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
    pull={y:e.clientY,id:e.pointerId};
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove=e=>{
    if(e.pointerId===pull?.id)sheet.style.transform='translateY('+Math.max(0,e.clientY-pull.y)+'px)';
  };
  const release=e=>{
    if(e.pointerId!==pull?.id)return;
    if(e.type==='pointerup' && e.clientY-pull.y>70)done();
    else{
      const from=sheet.style.transform;
      sheet.style.transform='';
      if(from&&!reduce.matches)sheet.animate([{transform:from},{transform:'none'}],{duration:230,easing:'ease-out'});
    }
    pull=null;
  };
  handle.onpointercancel=handle.onpointerup=release;
})();
