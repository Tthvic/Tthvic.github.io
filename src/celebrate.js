// Short, local bursts only on request. Never change the links in the story.
(() => {
  const news=document.querySelector('.updates');
  if(!news)return;
  const archive=document.querySelector('#archive');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#ff9543','#ffc53d','#f57898','#9770f6','#2dc7bd','#429aff'];
  const pick=(a,b)=>a+Math.random()*(b-a);
  let current;

  function stop(){
    if(!current)return;
    cancelAnimationFrame(current.raf);
    clearTimeout(current.timer);
    current.bounce?.cancel();
    current.canvas.remove();
    current=null;
  }

  function celebrate(button,small){
    const host=button.closest('dialog')||news;
    if(document.hidden||host===news&&document.querySelector('dialog[open]'))return;
    stop();
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const b=button.getBoundingClientRect(), r=host.getBoundingClientRect();
    const scale=small? .63:1;
    const cx=b.left+b.width/2-r.left-host.clientLeft+host.scrollLeft+(small?0:3);
    const cy=b.top+b.height/2-r.top-host.clientTop+host.scrollTop-(small?0:3);
    const x=Math.max(-r.left,cx-94*scale,host===news?-Infinity:0);
    const y=Math.max(cy-130*scale,host===news?-Infinity:0);
    const width=Math.min(host.clientWidth-x,216*scale);
    const height=Math.min(host.scrollHeight-y,200*scale);
    if(width<1||height<1)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.ceil(width*ratio);
    canvas.height=Math.ceil(height*ratio);
    canvas.className='news-sparks';
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='left:'+x+'px;top:'+y+'px;width:'+width+'px;height:'+height+'px';
    host.append(canvas);
    ctx.scale(ratio,ratio);
    const run=current={canvas};
    if(host===news)window.dispatchEvent(new Event('news:celebrate'));

    // Spread initial velocity in a fan and damp horizontal motion as the paper falls.
    const pieces=Array.from({length:small?13:25},(_,i)=>{
      const angle=pick(-.76,1.03);
      const speed=pick(188,345);
      return {vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed,
        twist:pick(-10,10),phase:pick(0,6),life:pick(.66,1),lag:pick(0,.065),
        color:colors[i%colors.length],type:i%6};
    });
    function draw(time,still){
      ctx.clearRect(0,0,width,height);
      for(const part of pieces){
        const t=time-part.lag;
        if(t<0||t>part.life)continue;
        const drift=part.vx*(1-Math.exp(-3*t))/3;
        const fall=t*(304*t-part.vy);
        const spin=part.phase+part.twist*t;
        ctx.save();
        ctx.translate(cx-x,cy-y);
        const k=scale*(still? .39:1);
        ctx.scale(k,k);
        ctx.translate(drift+8*t*Math.sin(spin),fall);
        ctx.rotate(spin);
        ctx.globalAlpha=Math.min(1,(part.life-t)*4);
        ctx.fillStyle=ctx.strokeStyle=part.color;
        if(part.type===0){
          ctx.beginPath();
          for(let j=0;j<4;j++){ctx.moveTo(0,-5);ctx.quadraticCurveTo(0,0,5,0);ctx.lineTo(0,0);ctx.rotate(Math.PI/2)}
          ctx.fill();
        }else if(part.type===1){
          ctx.beginPath();ctx.moveTo(-2,-5);ctx.bezierCurveTo(6,-3,-6,3,2,5);
          ctx.lineWidth=2;ctx.lineCap='round';ctx.stroke();
        }else if(part.type===2){
          ctx.beginPath();ctx.arc(0,0,1.8,0,2*Math.PI);ctx.fill();
        }else{
          ctx.scale(.28+.72*Math.abs(Math.cos(spin*1.6)),1);
          ctx.fillRect(-1.9,-3.6,3.8,7.2);
        }
        ctx.restore();
      }
    }
    if(reduce.matches){
      draw(.24,true);
      run.timer=setTimeout(stop,600);
      return;
    }
    if(!small)run.bounce=button.querySelector('svg').animate([
      {transform:'scale(.83) rotate(6deg)'},{transform:'scale(1.19) rotate(-13deg)',offset:.35},
      {transform:'scale(.99) rotate(2deg)',offset:.74},{transform:'scale(1)'}
    ],{duration:410,easing:'ease-out'});
    const start=performance.now();
    function frame(now){
      if(current!==run)return;
      if(host===archive&&!archive.open||host===news&&document.querySelector('dialog[open]'))return stop();
      const t=(now-start)/(small?760:970);
      if(t>1.07)return stop();
      draw(t,false);
      run.raf=requestAnimationFrame(frame);
    }
    run.raf=requestAnimationFrame(frame);
  }

  function install(host){
    const title=host?.querySelector('h2');
    if(!title)return;
    const group=document.createElement('div');
    group.className='news-tools';
    title.before(group);
    const pop=document.createElement('button');
    pop.className='news-popper';pop.type='button';
    pop.setAttribute('aria-label','Celebrate the news');
    pop.innerHTML=`<svg viewBox="0 0 32 32" aria-hidden="true">
      <path fill="#ffbc39" d="M3 28 8.6 12.8l10.8 10.8L4.2 29Q2.5 29.6 3 28Z"/>
      <path fill="#ff7663" d="M5 22.4 6.2 19q2 4.9 7 6.9l-3.3 1.2A11 11 0 0 1 5 22.4Zm2.2-6.1L8.6 13 19 23.6l-3 1.1a15 15 0 0 1-8.8-8.4Z"/>
      <ellipse cx="14" cy="18" rx="8.25" ry="3.7" fill="#ffd464" transform="rotate(45 14 18)"/>
      <ellipse cx="14" cy="18" rx="6.6" ry="2.25" fill="#ae4b54" transform="rotate(45 14 18)"/>
      <g stroke-width="2.35" stroke-linecap="round" fill="none">
        <path stroke="#745ce5" d="M14 15Q18 11 15 8T16 3"/>
        <path stroke="#21b9b3" d="M18.5 18.3Q22.7 14 25 16.6T30 15"/>
        <path stroke="#f5759f" d="m20.2 12 2-2.1"/>
      </g>
      <path fill="#ffb331" d="M26 1q.8 4.3 5 5-4.2.8-5 5-.8-4.2-5-5 4.3-.7 5-5"/>
      <circle fill="#f5759f" cx="7.3" cy="6.8" r="2"/>
      <circle fill="#4095ee" cx="25.7" cy="24" r="1.8"/>
    </svg>`;
    pop.addEventListener('click',()=>celebrate(pop,false));
    group.append(title,pop);
    for(const time of host.querySelectorAll('.headline-list time')){
      if(!time.textContent.trim())continue;
      const date=document.createElement('button');
      date.type='button';date.className='news-date';
      date.textContent=time.textContent;
      date.setAttribute('aria-label',date.textContent+' · Celebrate this news');
      date.addEventListener('click',()=>celebrate(date,true));
      time.replaceChildren(date);
    }
  }
  install(news);
  if(archive?.querySelector('.history li'))install(archive);
  archive?.addEventListener('close',stop);
  reduce.addEventListener('change',stop);
  document.addEventListener('visibilitychange',stop);
  window.addEventListener('resize',stop,{passive:true});
})();
