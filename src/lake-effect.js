// Draw only the disturbed surface over the original lake. No graphics context until first contact.
(() => {
  const photo = document.querySelector('footer img.lake');
  if (!photo) return;
  const shore = photo.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const drops = [], radial = new Float32Array(192);
  let canvas, ctx, base, frame, slope, w, h, raf, last = -Infinity, lastX, lastY;

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    drops.length = 0;
    if (canvas) canvas.hidden = true;
  }

  photo.addEventListener('load',()=>{stop();base=null});

  function sample(rect) {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'lake';
      canvas.setAttribute('aria-hidden','true');
      canvas.style.cssText = 'inset:50% 0 0;height:50%;object-fit:fill;mask:none;pointer-events:none';
      ctx = canvas.getContext('2d', {willReadFrequently:true});
      photo.after(canvas);
    }
    // The photographed waterline lies halfway down. Reproduce the photo's cover crop.
    w = canvas.width = Math.ceil(rect.width);
    h = canvas.height = Math.ceil(rect.height / 2);
    const scale = Math.max(w/photo.naturalWidth, 2*h/photo.naturalHeight);
    const iw = photo.naturalWidth*scale, ih = photo.naturalHeight*scale;
    const align = parseFloat(getComputedStyle(photo).objectPosition) / 100;
    ctx.drawImage(photo,(w-iw)*align,-ih/2,iw,ih);
    base = ctx.getImageData(0,0,w,h).data;
    frame = ctx.createImageData(w,h);
    slope = new Float32Array(w*h);
  }

  function draw(now) {
    while (drops.length && now - drops[0].start > 1700) drops.shift();
    if (!drops.length || document.hidden || reduced.matches || document.querySelector('dialog[open]')) return stop();
    slope.fill(0);
    // A short wave packet. Its rings flatten in perspective near the horizon.
    for (const drop of drops) {
      const {x, y, start, energy} = drop;
      const t = Math.max(0, (now-start)/1700);
      const depth = .5 + .5*y/h, ratio = .38 * depth;
      const radius = 12 + 235 * t * (1.25-.25*t) * depth;
      const width = 6 + radius*.098, extent = Math.ceil(radius+width*2);
      const strength = energy*Math.max(0,1-t*(energy>1.5?1:1.85))**2;
      if (strength < .004) continue;
      for (let i=0;i<radial.length;i++) {
        const d = (i - 96) * .5;
        radial[i] = Math.sin(d*.32)*Math.exp(-d*d/(width*width))*strength;
      }
      const x0 = Math.max(0, x-extent), x1 = Math.min(w-1,x+extent);
      const y0 = Math.max(0, Math.floor(y-extent*ratio)), y1 = Math.min(h-1, Math.ceil(y+extent*ratio));
      for (let row=y0;row<=y1;row++) {
        const dy = (row-y)/ratio;
        for (let col=x0;col<=x1;col++) {
          const dx = col-x;
          const dist = Math.sqrt(dx*dx + dy*dy);
          const offset = Math.round((dist-radius)*2)+96;
          if (offset<0 || offset>=radial.length) continue;
          slope[row*w+col] += radial[offset]*(.72+.28*dy/(dist+1));
        }
      }
    }

    // Refract nearby scanlines and catch a little sky light along each crest.
    const pixels = frame.data;
    pixels.fill(0);
    for (let i=0;i<slope.length;i++) {
      if (Math.abs(slope[i]) < .004) continue;
      const row = Math.floor(i/w);
      const s = Math.tanh(slope[i]) * Math.min(1,row/10);
      const dy = Math.max(-row, Math.min(h-row-1, s*6.8));
      const low = Math.floor(dy), f = dy-low, p = 4*i, a = p+low*w*4;
      const b = f>0 ? a+w*4 : a;
      const reflection = s>0 ? s*(42+s*67) : s*45;
      pixels[p] = base[a]*(1-f)+base[b]*f+reflection*.81;
      pixels[p+1] = base[a+1]*(1-f)+base[b+1]*f+reflection*.93;
      pixels[p+2] = base[a+2]*(1-f)+base[b+2]*f+reflection;
      pixels[p+3] = 255 * Math.min(1,Math.abs(s)*13);
    }
    ctx.putImageData(frame,0,0);
    canvas.hidden = false;
    raf = requestAnimationFrame(draw);
  }

  function disturb(e) {
    if (!e.isPrimary || reduced.matches || !photo.naturalWidth || e.target.closest('a,button')) return;
    const rect = photo.getBoundingClientRect();
    const x = Math.round(e.clientX-rect.left);
    const y = Math.round(e.clientY-rect.top-rect.height/2);
    if (y<1 || y>=rect.height/2) return;
    const press = e.type === 'pointerdown';
    const start = performance.now();
    if (!press && (start-last<100 || (start-last<470 && Math.hypot(x-lastX,y-lastY)<20))) return;
    splash(rect,x,y,press?2.4:1.12,start);
    last = start; lastX = x; lastY = y;
  }
  function splash(rect,x,y,energy,start=performance.now()){
    if (!base || w!==Math.ceil(rect.width) || h!==Math.ceil(rect.height/2)) {
      try { sample(rect); } catch {
        canvas?.remove();
        for (const event of ['pointerdown','pointermove']) shore.removeEventListener(event,disturb);
        return;
      }
    }
    drops.push({x,y,start,energy});
    if (drops.length>14) drops.shift();
    if (!raf) raf = requestAnimationFrame(draw);
  }
  for (const event of ['pointerdown','pointermove']) shore.addEventListener(event,disturb,{passive:true});
  shore.addEventListener('lake:drop',e=>{
    if(reduced.matches||document.hidden||!photo.naturalWidth||document.querySelector('dialog[open]'))return;
    const rect=photo.getBoundingClientRect();
    const x=Math.round(e.detail.x), y=Math.round(e.detail.y-rect.height/2);
    if(x<0||x>=rect.width||y<0||y>=rect.height/2)return;
    splash(rect,x,y,3);
    last=performance.now(); lastX=x; lastY=y;
  });
  let visible=false, timer;
  function breathe(){
    clearTimeout(timer);
    if(!visible||reduced.matches||document.hidden||document.querySelector('dialog[open]')){stop();return}
    if(photo.naturalWidth && performance.now()-last>2500){
      const rect=photo.getBoundingClientRect();
      const x=rect.width*(Math.random()>.5 ? .21 : .79)+Math.random()*rect.width*.06;
      splash(rect,Math.floor(x),Math.floor(rect.height*(.1+Math.random()*.25)),1.6);
    }
    timer=setTimeout(breathe,5000+Math.random()*5300);
  }
  document.addEventListener('visibilitychange',breathe);
  reduced.addEventListener('change',breathe);
  window.addEventListener('resize',stop,{passive:true});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible=entry.intersectionRatio>=.55;
      breathe();
    },{threshold:[0,.55,.65]}).observe(shore);
  }
})();
