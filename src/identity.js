// A wave around an ellipse, seen from a slowly changing angle.
(() => {
  const canvas=document.querySelector('.iris'), ctx=canvas?.getContext('2d');
  if(!ctx)return;
  const button=canvas.parentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let t=.22, hover=0, aim=0, last, raf=0;
  const points=Array.from({length:84},(_,i)=>{
    const a=i*2*Math.PI/84;
    return {a,x:17.6*Math.cos(a),y:8.2*Math.sin(a),z:7.8*Math.sin(a*2)};
  });
  function draw(){
    const dark=document.documentElement.dataset.theme==='dark';
    ctx.setTransform(3,0,0,3,72,72);
    ctx.clearRect(-24,-24,48,48);
    ctx.rotate(-.38+.15*Math.sin(t*.76));
    const phase=t+.13*Math.sin(t*2);
    const u=Math.cos(phase),v=Math.sin(phase),light=Math.floor(t*14)%points.length;
    const color=dark?'#edf6ff':'#041329';
    let sun;
    ctx.fillStyle=color;
    for(const [i,{a,x,y,z}] of points.entries()){
      const depth=(z*u-y*v+13)/26;
      const py=y*u+z*v;
      for(let j=-3;j<=3;j++){
        const thick=(1+hover*.46)*j;
        const dx=thick*Math.cos(a)*.85,dy=thick*(.4+Math.cos(a-phase)*.92);
        const px=x+dx,sy=py+dy;
        if(i===light&&j===0)sun=[px,sy];
        ctx.globalAlpha=(1-Math.abs(j)*.157)*(.23+.79*depth);
        ctx.beginPath();ctx.arc(px,sy,.37+depth*.51,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
    ctx.fillStyle='#ff9a26';
    ctx.beginPath();ctx.arc(...sun,1.64,0,Math.PI*2);ctx.fill();
  }
  function frame(now){
    raf=0;
    if(!last)last=now;
    const dt=Math.min(.065,(now-last)/1000);
    if(dt>.029){
      hover+=(aim-hover)*(1-Math.exp(-9*dt));
      t+=dt*(.52+hover*1.1);
      draw();last=now;
    }
    raf=requestAnimationFrame(frame);
  }
  function sync(){
    cancelAnimationFrame(raf);
    last=0;
    if(document.hidden||document.querySelector('dialog[open]'))return;
    if(reduce.matches){t=.22;hover=0}
    draw();
    if(!reduce.matches)raf=requestAnimationFrame(frame);
  }
  button.addEventListener('pointerenter',()=>aim=1);
  button.addEventListener('pointerleave',()=>aim=0);
  button.addEventListener('blur',()=>aim=0);
  reduce.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('glass:theme',sync);
  const observer=new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']});
  sync();
})();
