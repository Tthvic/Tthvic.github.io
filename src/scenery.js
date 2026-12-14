// Four little pieces of the lake landscape. Coordinates are local to a 120 × 120 drawing.
// Gradient stops belong to the contour they shade, independent of the page layout.
(() => {
  const layer=document.querySelector('.sky');
  if(!layer||!window.Path2D)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {min,max,PI,random,round}=Math;
  const clamp=(x,a,b)=>max(a,min(b,x)), pick=(a,b)=>a+(b-a)*random();
  const $=selector=>document.querySelector(selector);
  const paper=$('main.wrap'), shore=$('footer'), photo=$('.portrait-view');
  const news=$('.updates .news-popper'), strip=$('.topic-strip'), topics=$('.topics');
  const rect=el=>el.getBoundingClientRect();
  const {sin,abs,hypot,exp}=Math;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const arch=x=>{x=clamp(x,0,1);return 4*x*(1-x)};
  const pathCache=new Map();
  function paint(p) {
    const {ctx:g,kind,state:v}=p;
    const dark=document.documentElement.dataset.theme==='dark';
    const path=(d,fill)=>{
      if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
      g.fillStyle=fill;
      g.fill(pathCache.get(d));
    };
    const stroke=(d,color,width)=>{
      if(!pathCache.has(d))pathCache.set(d,new Path2D(d));
      g.lineCap='round';g.lineJoin='round';
      g.strokeStyle=color;g.lineWidth=width;g.stroke(pathCache.get(d));
    };
    const oval=(x,y,rx,ry,c)=>{
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fillStyle=c;g.fill();
    };
    const color=(gradient,stops)=>{
      stops.forEach((c,i)=>gradient.addColorStop(i/(stops.length-1),c));
      return gradient;
    };
    const linear=(x,y,u,w,...stops)=>color(g.createLinearGradient(x,y,u,w),stops);
    const glow=(x,y,r,...stops)=>color(g.createRadialGradient(x,y,0,x,y,r),stops);
    const honey=(x,y,r)=>{
      oval(x,y,r,r,glow(x-r*.26,y-r*.42,r*1.48,'#fff3a6','#ffba35','#ff7622'));
      oval(x-r*.32,y-r*.41,r*.23,r*.18,'#fffade');
    };
    // Eyes move first. The expression and the mass of the body catch up separately.
    const ink='#231c32';
    function face(x,y,gap,angle){
      const {gx,gy,joy,alert,shut,wink}=v;
      g.save();
      g.translate(x+gx*5.5,y+gy*3.8);g.rotate(angle+gx*.035);
      for(const side of [-1,1]){
        g.save();
        g.translate(gap*side,side*gx*1.05);
        const closed=clamp(shut+(side===1?wink:0),0,1);
        if(closed>.89){
          stroke(joy>.36?'M-6 2Q0 -6.4 6 2':'M-6 -1Q0 4.8 6 -1',ink,3);
        }else{
          const r=9.95+alert*.95;
          g.scale(1,1-closed);
          // Mask a moving pupil with the actual lid, including the lazy half blink.
          g.beginPath();g.ellipse(0,0,r,r,0,0,2*PI);
          g.fillStyle='#fffefa';g.fill();g.clip();
          const px=gx*4.6-side*1.05,py=gy*4.1+.4;
          oval(px,py,6.1,6.3,ink);
          oval(px-1.85,py-2.1,1.18,1.18,'#ffffffac');
        }
        g.restore();
      }
      if(kind==='orange'&&v.glasses>.01){
        g.save();
        g.globalAlpha=v.glasses;
        g.translate(0,(1-v.glasses)*9);
        for(const sign of [-1,1]){
          g.save();
          g.scale(sign,1);
          path('M2 -6 Q3 -12 15 -12 Q29 -12 29 -5 Q29 12 16 12 Q3 12 2 -6Z','#ffecc324');
          stroke('M2 -6 Q3 -12 15 -12 Q29 -12 29 -5 Q29 12 16 12 Q3 12 2 -6Z M29 -5 L34 -7',ink,3.1);
          stroke('M20 -7L23 -4','#ffffffd9',1.8);
          g.restore();
        }
        stroke('M-2 -4Q0 -6 2 -4',ink,3.1);
        g.restore();
      }
      if(alert>.48||kind==='tide'&&joy<.3)oval(0,12,2.9,3.1,ink);
      else if(joy>.28)stroke('M-4 11Q0 16.5 4 11',ink,2.35);
      g.restore();
    }
    // Allow a 30-unit bleed for the leaf, flying beads and a raised crest.
    g.setTransform(2,0,0,2,60,60);g.clearRect(-30,-30,180,180);
    g.save();
    g.translate(60,101);
    g.globalAlpha=clamp(1-v.lift*.022,.2,1);
    g.scale(1,.12);
    oval(0,0,44,44,glow(0,0,44,dark?'#0b101b66':'#45345e36','#25254100'));
    g.restore();
    g.save();
    g.translate(60,100-v.lift);
    if(kind==='orange'){g.translate(0,-41);g.rotate(v.roll);g.translate(0,41)}
    g.rotate(v.lean+(p.tilt||0));
    g.scale(1-v.flex*.71,1+v.flex);
    g.translate(-60,-100);
    if(kind==='orange'){
      // One whole mandarin. Its leaf lags a little behind the rolling fruit.
      oval(60,60,43,41,glow(32,29,79,'#fff28f','#ffbd33','#ff8a24','#ff6951','#ef5884'));
      oval(60,60,43,41,glow(91,99,63,'#ff4d93a8','#ff656300'));
      oval(32,42,3.4,3,'#fff8d290');
      g.save();
      g.translate(60,24);
      g.rotate(-.04+v.accent*.46-v.roll*.22);
      stroke('M0 0Q0 -5 -4 -9','#6f812f',4.1);
      path('M-1 -2Q4 -23 32 -16C31 -4 15 6 -1 -2Z',
        linear(6,-21,16,4,'#cbef78','#82d654','#28ae73','#0d9473'));
      path('M0 -2Q10 -12 27 -14Q14 -12 1 0Z','#f2ffa982');
      g.restore();
      face(60,62,10.15,-.01);
    }else if(kind==='cloud'){
      // A small bank of pink evening cloud with the sun just behind it.
      if(!v.toss)honey(84+v.accent*3,39-16*v.accent,15.3);
      path('M27 90C3 90 -1 60 20 53C24 35 37 27 53 27C70 27 80 36 84 49C114 43 126 82 99 89C81 94 45 94 27 90Z',
        linear(35,29,62,98,'#ffcc9e','#ff95a5','#fa74b7','#c377ee','#928aff'));
      path('M27 90C3 90 -1 60 20 53C24 35 37 27 53 27C70 27 80 36 84 49C114 43 126 82 99 89C81 94 45 94 27 90Z',
        glow(100,56,48,'#ffbdabd9','#ff8dd100'));
      face(56,65,10.35,.02);
    }else if(kind==='tide'){
      // A low breaking wave. The hollow of the crest stays open at every size.
      path('M11 81C28 69 19 44 46 27C62 16 91 16 102 36C110 51 97 62 86 54C78 47 74 50 76 57C79 70 109 69 110 84C111 107 82 99 61 98C35 98 6 107 7 90Q7 85 11 81Z',
        linear(30,29,77,106,'#9df3eb','#50dfd0','#23b7ce','#487bd7'));
      path('M22 68C31 39 45 23 65 21C85 19 104 30 104 44C102 32 80 26 65 37C55 44 46 57 22 68Z',
        linear(70,20,50,66,'#c6fff599','#70ecd335','#97fbe200'));
      path('M83 57C93 68 103 71 107 78C97 70 87 74 78 59C70 44 85 41 91 50Q86 47 83 52Z','#298cc540');
      path('M10 91C24 103 39 82 66 92C87 99 94 95 110 84C110 103 90 101 64 98Q17 103 10 91Z','#c0f6ff88');
      oval(28-v.accent*11,34-v.accent*19,5.6,5.6,'#61d6cf');
      honey(39-v.accent*7,18-v.accent*21,5.6);
      face(53,70,10.3,-.045);
    }else{
      // A resting crescent holding its light just above the lake.
      path('M63 14C32 7 8 33 11 62C14 95 46 109 77 97C94 90 104 74 106 62Q108 51 98 57C74 72 49 57 51 38Q52 27 65 21Q74 17 63 14Z',
        linear(20,20,72,104,'#e6c5fe','#b695ff','#847ef2','#6e87da'));
      path('M48 19Q11 30 20 72Q9 35 39 21Z','#fff8fb9c');
      path('M50 35C36 68 69 84 103 63C76 70 49 59 50 35Z','#7759d25c');
      if(!v.toss)honey(80+v.accent*5,42-v.accent*13,12);
      face(42,69,10.1,.27);
    }
    g.restore();
  }

  const friends=[...layer.querySelectorAll('.resident')].map(el=>{
    const kind=el.dataset.friend;
    const state={gx:pick(-.5,.5),gy:0,shut:kind==='moon'?1:0,lean:0,lift:0,flex:0,
      accent:0,alert:0,joy:0,wink:0,roll:0,toss:false};
    const ctx=el.querySelector('canvas').getContext('2d');
    return {el,ctx,kind,state,visible:false,lastVisit:-Infinity,dx:0,dy:0,lookX:state.gx,lookY:0,lag:pick(1,1.32),tilt:0};
  });
  if(friends.length!==4||friends.some(p=>!p.ctx))return;
  const [orange,cloud,tide,moon]=friends;
  const pair=[orange,cloud];
  const heading=$('h1');
  const nameRange=document.createRange();
  nameRange.selectNodeContents(heading.firstChild);
  // Use the rendered English name. The Chinese line moves below it on small screens.
  function fruitSeat(atName,rest){
    const box=atName?orange.nameBox:orange.photoBox;
    const left=atName?orange.size*.54:max(box.width*.59,cloud.d+orange.size*.55);
    const right=max(left,box.width-orange.size*.54);
    return {x:box.left+left+rest*(right-left),y:box.top-orange.size*.5};
  }
  function cloudSeat(fraction){
    const box=orange.photoBox;
    const left=box.left+cloud.d*.58;
    const right=box.left+box.width*.59-orange.size*.5-cloud.d*.49;
    return left+max(0,right-left)*fraction;
  }
  function land(){
    const seat=fruitSeat(orange.atName,orange.rest);
    locate(orange,seat.x,seat.y,orange.size);
  }
  const bead=$('.sun-bead'), droplet=$('.sea-drop');
  let lake, root;
  function locate(p,x,y,d){
    p.x=x-root.left;p.y=y-root.top;p.d=d;
    p.el.style.setProperty('--size',d+'px');
    p.el.style.left=round(p.x-max(40,d)/2)+'px';
    p.el.style.top=round(p.y-max(40,d)/2)+'px';
    p.el.hidden=false;
  }
  // All four anchors belong to the document. No measuring, chasing or pinning on scroll.
  function arrange(){
    root=rect(layer);
    lake=rect(shore);
    const pic=rect(photo), content=rect(paper);
    const mobile=pic.width<142, compact=pic.width<200;
    const fruit=mobile?42:compact?49:55;
    orange.size=fruit;
    orange.photoBox=pic;
    const label=rect(heading), text=nameRange.getBoundingClientRect();
    const letterHeight=Math.min(label.height,text.height);
    orange.nameBox={left:text.left,width:text.width,top:label.top+letterHeight*.135};
    const puff=mobile?42:compact?49:54;
    cloud.d=puff;
    cloud.rest??=pick(.4,.85);
    locate(cloud,cloudSeat(cloud.rest),pic.top-puff*.27,puff);
    orange.rest??=pick(.32,.72);
    orange.atName??=false;
    land();

    // The wave rests against the right end of the rail. A little spray marks each choice.
    const tabs=rect(strip), legend=$('.legend')&&rect($('.legend'));
    const end=legend&&legend.top<tabs.bottom?legend.left:content.right;
    const room=end-tabs.right;
    const size=mobile?40:50;
    if(tabs.width&&room>=size-2){
      locate(tide,tabs.right+size*.5-1,tabs.bottom-size*.36,size);
    }else{
      const head=rect($('#publications-title')), link=rect($('.scholar-link'));
      const gap=(link.top>head.bottom?content.right:link.left)-head.right;
      if(gap>=46)locate(tide,head.right+min(30,gap/2),head.top+head.height/2-2,40);
      else locate(tide,lake.left+lake.width*.23,lake.top+lake.height*.18,43);
    }
    // The crescent floats above the reflecting water, well away from the contact controls.
    const radius=clamp(lake.width*.048,53,69);
    const offset=clamp(lake.width*.28,87,345);
    locate(moon,lake.left+lake.width/2+offset,lake.top+lake.height*.293,radius);
    for(const p of friends)paint(p);
  }

  const now=()=>performance.now();
  let inConcert=false;
  const blocked=()=>inConcert||reduced.matches||document.hidden||!!$('dialog[open]');
  const available=p=>p.visible&&!p.borrowed;
  const sample=list=>list[Math.floor(random()*list.length)];
  let frame=0,timer=0,lastTime=0,lastScroll=-Infinity,restUntil=0,last,ball,pointer;
  function schedule(){
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function plan(soon=false){
    clearTimeout(timer);
    if(blocked()||!friends.some(available))return;
    timer=setTimeout(wake,max(soon?pick(560,940):pick(1700,3450),restUntil-now()));
  }
  // One initiator. A neighbour may pay attention without taking its own turn.
  function wake(){
    if(blocked())return;
    const pool=friends.filter(p=>available(p)&&!p.hover&&!p.hold);
    if(!pool.length||drag){plan();return}
    const t=now();
    if(t<restUntil||friends.some(p=>p.event||p.borrowed)||document.getSelection()?.toString().length){
      plan(true);return;
    }
    const fresh=pool.filter(p=>!p.seen);
    const others=pool.filter(p=>p!==last);
    const p=fresh.includes(orange)?orange:sample(fresh.length?fresh:others.length?others:pool);
    const idle=t-p.lastVisit;
    const first=!p.seen;
    // After a few exchanges they settle into smaller glances until someone returns.
    const quiet=t-activity>16500;
    let choices=quiet?['blink','glance','glance','rest']:['blink','glance','stretch'];
    if(p===orange){
      if(t-p.lastHop>(quiet?25000:11000)&&idle>3000)choices.push('hop','hop');
      if(!quiet)choices.push('roll','wander');
    }else if(p===cloud){
      if(!quiet)choices.push('wander','peek');
      if(!quiet&&pair.every(available)&&t-lastRally>15000&&orange.atName)choices.push('pass');
    }else if(p===tide&&!quiet)choices.push('ripple','bubble');
    else choices.push(quiet?'rest':'float');
    const next=sample(choices.filter(k=>k!==p.previous));
    const kind=first?(p===orange?'hop':p===cloud?'peek':p===tide?'ripple':'glance'):next;
    if(kind==='pass')passSun();
    else{
      act(p,kind);
      if(pair.includes(p)&&!['blink','rest'].includes(kind)&&(kind==='hop'||random()<.64))watch(p);
    }
    p.previous=kind;
    last=p;plan();
  }
  function clearPose(p){
    Object.assign(p.state,{lean:0,flex:0,accent:0,joy:0,wink:0,roll:0,toss:false,
      alert:0,shut:p===moon?1:0});
  }
  function finish(p){
    const e=p.event;
    if(p===orange&&e){
      if(e.crossing){
        if(e.progress>=.5){p.atName=!p.atName;p.rest=e.to}
      }else p.rest=e.current;
      land();
    }
    if(p===cloud&&e&&e.kind==='wander'){
      p.rest=e.current;
      locate(p,cloudSeat(p.rest),orange.photoBox.top-p.d*.27,p.d);
    }
    if(p===tide)droplet.hidden=true;
    if(p===moon&&e?.kind==='drop')bead.hidden=true;
    p.el.style.transform='';
    p.dx=p.dy=0;
    p.event=null;
    clearPose(p);
  }
  let activity=now(),lastRally=-Infinity;
  orange.lastHop=-Infinity;
  function act(p,kind,extra={}){
    if(p.event)finish(p);
    p.seen=true;
    p.lastVisit=now();
    const crossing=kind==='hop';
    const from=p.rest||0;
    const to=crossing?(p.atName?pick(.24,.93):pick(.04,.96)):
      kind==='wander'?(from>.5?pick(.01,.34):pick(.66,.99)):from;
    const dx=crossing?fruitSeat(!orange.atName,to).x-root.left-p.x:0;
    const duration=crossing?clamp(650+abs(dx)*1.24,770,1130):
      kind==='blink'?pick(155,235):kind==='glance'?pick(520,780):kind==='drop'?1660:
      kind==='rest'?pick(950,1450):kind==='choose'?845:pick(780,1180);
    const e=p.event={kind,begin:p.lastVisit,from,to,current:from,progress:0,crossing,duration,
      dir:Math.sign(dx)||sample([-1,1]),energy:pick(.79,1),...extra};
    if(crossing)p.lastHop=p.lastVisit;
    schedule();
    return e;
  }
  function watch(who){
    const p=who===orange?cloud:orange;
    if(!available(p)||p.hold||p.hover||p.event?.direct)return;
    const delay=pick(97,208);
    act(p,'watch',{who,begin:now()+delay,duration:who.event.duration+pick(50,210)-delay});
  }
  function move(p,x,y){
    p.dx=x;p.dy=y;
    p.el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
  }
  function beadAt(el,x,y,scale){
    el.hidden=false;
    el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+scale+')';
  }
  // Golden bead drops into the actual water surface, and springs back into the crescent.
  function toss(e,v,u){
    const a=clamp((u-.1)/.4,0,1), b=clamp((u-.5)/.45,0,1);
    const x=moon.x+moon.d/6, y=moon.y-moon.d*.15;
    const dx=e.shoreX;
    const dy=lake.top-root.top+lake.height*.595-y;
    v.toss=u>.1&&u<.95;
    if(!v.toss){bead.hidden=true;return}
    const t=u<.5?a:1-b;
    const size=moon.d/60;
    beadAt(bead,x+dx*smooth(t),y+dy*t*t-arch(t)*20,size*(1-.4*t));
    if(u>=.5&&!e.splashed){
      e.splashed=true;
      shore.dispatchEvent(new CustomEvent('lake:drop',{detail:{x:x+dx-(lake.left-root.left),y:lake.height*.595}}));
    }
  }
  function spray(e,u){
    if(!e.target||abs(tide.y-e.target.y)>72)return;
    const t=clamp((u-.09)/.86,0,1);
    const x=tide.x-.12*tide.d,y=tide.y+.17*tide.d;
    const dx=e.target.x-x,dy=e.target.y-y;
    // Round the lower corner first, then skim beneath the controls, clear of their labels.
    const v=smooth((t-.09)/.84);
    const arc=abs(dy)<23?3:0;
    beadAt(droplet,x+dx*v,y+dy*smooth(t/.29)+arch(v)*arc,
      min(1,t*7,(1-t)*9)*(1+.27*sin(PI*v)));
  }
  // The cloud's sun is the ball. Solve its two arcs against the current landing spot.
  function passSun(){
    if(!pair.every(available)||moon.event?.kind==='drop'||pair.some(p=>p.hold))return;
    for(const p of pair)finish(p);
    const span=orange.x-cloud.x;
    const duration=clamp(960+span*1.56,1010,1530);
    ball={begin:now(),duration,span,arc:clamp(span*.105,9,24),x:cloud.x,y:cloud.y};
    lastRally=ball.begin;
    for(const p of pair)act(p,'catch',{duration,begin:ball.begin,direct:true});
  }
  function endPass(){
    if(!ball)return;
    ball=null;
    bead.hidden=true;
    for(const p of pair){finish(p);paint(p)}
  }
  function passFrame(t){
    const u=clamp((t-ball.begin)/ball.duration,0,1);
    if(u>=1){endPass();return}
    const fly=clamp((u-.1)/.77,0,1);
    const f=1-abs(2*fly-1);
    const start=cloud.x+cloud.d*.2,end=orange.x+orange.d*.065;
    const y=cloud.y-cloud.d*.175;
    const top=orange.y-orange.d*.242;
    ball.x=start+(end-start)*f;
    ball.y=y+(top-y)*f-ball.arc*arch(f);
    const visible=u>.1&&u<.87;
    if(visible)beadAt(bead,ball.x,ball.y,cloud.d/48*(1-.17*arch(f)));
    else bead.hidden=true;
    cloud.state.toss=visible;
    const close=arch((u-.423)/.15),catchSun=arch((u-.79)/.16);
    orange.state.roll=-.16*arch(u/.48)+.16*arch((u-.48)/.48);
    orange.state.flex=.095*arch((u-.19)/.275)-close*.16;
    orange.state.accent=-.53*close+.88*arch((u-.5)/.21)-.28*arch((u-.71)/.18);
    orange.state.shut=close;
    orange.state.joy=smooth((u-.5)*5)*(1-smooth((u-.85)/.15));
    cloud.state.flex=-.14*arch(u/.12)+.19*arch((u-.11)/.19)-.19*catchSun;
    cloud.state.lean=.17*arch(u/.4)-.08*catchSun;
    cloud.state.alert=arch((u-.15)/.58);
    cloud.state.shut=catchSun;
    cloud.state.joy=catchSun;
    const jump=arch((u-.11)/.32);
    move(cloud,5*jump,-8*jump);
  }
  const at=p=>({x:p.x+p.dx,y:p.y+p.dy});
  function pointAt(p,pos){
    const dx=pos.x-p.x-p.dx,dy=pos.y-p.y-p.dy;
    const d=max(20,hypot(dx,dy));
    p.lookX=dx/d;p.lookY=dy/d;
  }
  // Different inertia for the eyes and the silhouette. One last frame parks each gaze.
  function focus(p,dt){
    const v=p.state;
    const k=1-exp(-dt/(40*p.lag));
    v.gx+=(p.lookX-v.gx)*k;v.gy+=(p.lookY-v.gy)*k;
    const target=p.event?0:p.lookX*.093;
    p.tilt+=(target-p.tilt)*(1-exp(-dt/(113*p.lag)));
    if(abs(p.lookX-v.gx)+abs(p.lookY-v.gy)<.009&&abs(target-p.tilt)<.002){
      v.gx=p.lookX;v.gy=p.lookY;p.tilt=target;
      return false;
    }
    return true;
  }
  function action(p,e,u){
    const {kind,dir,energy}=e, v=p.state;
    const peak=sin(PI*u)**2;
    const open=smooth(u*6)*(1-smooth((u-.73)/.27));
    v.shut=p===moon?1-open:0;
    v.joy=0;
    if(kind==='land'){
      const t=clamp(u/.65,0,1),hop=arch((u-.66)/.27);
      const f=1-(1-t)**1.5;
      e.progress=f;
      e.current=e.from+(e.to-e.from)*f;
      move(p,e.x+e.dx*f,e.y+e.dy*t*t-arch(t)*(3+abs(e.push)*3)-hop*3);
      v.flex=.1*arch(t)-.17*arch((u-.6)/.14)-.06*arch((u-.9)/.1);
      v.roll=e.spin*(1-f)-hop*.13;
      v.accent=-e.push*.4*arch(t)+hop*.43;
      v.shut=arch((u-.57)/.18);v.joy=arch((u-.53)/.47);
    }else if(kind==='watch'){
      pointAt(p,at(e.who));
      const echo=arch((u-.52)/.37);
      v.lean=p.lookX*.14*peak;
      v.flex=echo*.105-arch((u-.38)/.17)*.06;
      v.joy=echo;
      v.alert=arch(u/.6);
      v.accent=echo*.56;
      v.shut=arch((u-.74)/.15);
    }else if(kind==='blink'||kind==='rest'){
      v.shut=p===moon?(kind==='blink'?1-peak:1):kind==='blink'?peak:open;
      v.flex=kind==='rest'?-peak*.109:-peak*.026;
      v.accent=-peak*.37;
      v.lean=dir*.093*peak;
    }else if(kind==='glance'||kind==='host'||kind==='cheer'){
      const cheer=kind==='cheer';
      if(e.target)pointAt(p,e.target);
      else if(kind==='glance'){p.lookX=dir*.92;p.lookY=.32*dir}
      v.lean=p.lookX*peak*.14;v.alert=peak;
      v.shut=p===moon?1-open:arch((u-.73)/.18);
      v.accent=peak*energy;
      v.flex=peak*.085;
      if(cheer){
        const pop=arch((u-.14)/.48)+.52*arch((u-.66)/.3);
        v.shut=clamp(pop*1.3,0,1);
        v.flex=.12*pop-.15*(arch(u/.16)+arch((u-.58)/.13));
        v.joy=pop;v.alert=0;
        move(p,6*pop,-10*pop);
      }
    }else if(kind==='startle'||kind==='stroke'||kind==='stretch'){
      const friendly=kind==='stroke';
      const jump=arch((u-.14)/.52);
      v.flex=-.16*arch(u/.17)+jump*.135-.115*arch((u-.61)/.16);
      v.lean=dir*peak*(friendly? .16:-.19);
      v.accent=sin(u*PI*3)*.72*peak;
      v.alert=friendly?0:jump;
      v.joy=friendly?open:arch((u-.56)/.44);
      if(friendly)v.shut=open;
      else v.wink=arch((u-.68)/.24);
      move(p,dir*(friendly?2:5)*jump,-(friendly?3:7)*jump);
    }else if(p===orange){
      const air=clamp((u-.15)/.56,0,1),flight=arch(air),bounce=arch((u-.745)/.165);
      const progress=e.progress=air*(1+(1-air)*(air-.5)*.68);
      const to=fruitSeat(e.crossing?!p.atName:p.atName,e.to);
      e.current=e.from+(e.to-e.from)*progress;
      const dx=to.x-root.left-p.x,dy=to.y-root.top-p.y;
      const spin=Math.sign(dx)||dir;
      const height=e.crossing?clamp(abs(dx)*.084,8,p.d<=42?10:16):kind==='roll'?2:6;
      move(p,dx*progress,dy*progress-height*flight-bounce*(e.crossing?4:1));
      p.lookX=spin*(1-smooth((u-.73)*4)*1.72);p.lookY=.56*sin(PI*(air-.5));
      v.roll=spin*(kind==='roll'?sin(PI*2*u)*.58:flight*.34-bounce*.185);
      v.flex=-.19*arch(u/.16)+.10*flight-.17*arch((u-.68)/.11)-.05*arch((u-.9)/.1);
      v.accent=sin(PI*4*u)*peak*energy;
      v.shut=arch((u-.65)/.16);
      v.alert=flight;v.joy=bounce;
    }else if(p===cloud){
      if(kind==='wander'){
        e.current=e.from+(e.to-e.from)*smooth(u);
        move(p,cloudSeat(e.current)-cloudSeat(e.from),-peak*8);
        p.lookX=Math.sign(e.to-e.from);p.lookY=-.22;
      }else{
        pointAt(p,at(orange));
        move(p,5*peak,-peak*5);
        v.shut=arch((u-.18)/.55);
      }
      v.accent=kind==='peek'?-peak:peak*.63;
      v.flex=.11*sin(PI*3*u)*peak;v.lean=.14*peak*p.lookX;v.joy=peak;
    }else if(p===tide){
      const surge=kind==='ripple'?arch((u-.05)/.38)+arch((u-.5)/.38)*.82:arch((u-.12)/.66);
      v.flex=-.17*arch(u/.16)+surge*.18-.11*arch((u-.76)/.18);
      v.lean=-surge*.19;
      if(e.target)pointAt(p,e.target);
      else{p.lookX=-.76;p.lookY=-.6}
      v.accent=surge*energy*(kind==='bubble'?1.74:1);
      v.shut=arch((u-.69)/.17);v.joy=surge;
      move(p,6*peak,-surge*(kind==='ripple'?9:5));
      spray(e,u);
    }else{
      v.lean=sin(2*PI*u)*peak*.255;v.joy=peak;
      if(kind==='drop'){
        p.lookY=peak;p.lookX=Math.sign(e.shoreX)*.7;
        toss(e,v,u);
      }else{
        v.accent=1.35*peak;
        move(p,peak*13*dir,-peak*10);
      }
    }
  }
  // Keep a drag on the clear strip above the portrait and the name. On release
  // the horizontal velocity picks a plausible seat; gravity finishes the throw.
  let drag;
  function grab(e){
    if(e.pointerId==null||e.isPrimary===false)return;
    orange.el.setPointerCapture?.(e.pointerId);
    const start=now();
    drag={id:e.pointerId,x:e.clientX,last:e.clientX,time:start,velocity:0,active:false};
    if(e.pointerType==='touch')study(true);
  }
  function pull(e){
    if(!drag||e.pointerId!==drag.id||blocked())return;
    const dx=e.clientX-drag.x;
    if(!drag.active&&abs(dx)<5)return;
    const p=orange,t=now(),dt=max(6,t-drag.time);
    drag.velocity=clamp(.32*drag.velocity+.68*(e.clientX-drag.last)/dt,-1.6,1.6);
    drag.last=e.clientX;drag.time=t;drag.active=true;
    const left=fruitSeat(false,0),right=fruitSeat(true,1);
    const goal=clamp(p.x+root.left+dx,left.x,right.x);
    const f=(goal-left.x)/max(1,right.x-left.x);
    const lift=4+min(6,abs(drag.velocity)*4);
    move(p,goal-root.left-p.x,left.y+(right.y-left.y)*f-root.top-p.y-lift);
    p.lookX=clamp(dx/36,-1,1);p.lookY=.33;
    p.state.roll=.32*clamp(dx/58,-1,1);
    if(available(cloud)&&!cloud.hold)pointAt(cloud,at(p));
    schedule();
  }
  function releaseFruit(e){
    if(!drag||drag.id!==e.pointerId)return;
    const grab=drag,p=orange;
    drag=null;
    if(e.pointerType==='touch')study(false);
    if(!grab.active)return;
    p.ignoreClick=true;
    if(e.type==='pointercancel'||blocked()){stop(p);return}
    const fling=grab.velocity*exp(-(now()-grab.time)/80);
    const projected=p.x+p.dx+root.left+fling*106;
    const photoEnd=fruitSeat(false,1).x,nameStart=fruitSeat(true,0).x;
    const atName=projected>(photoEnd+nameStart)*.5;
    const left=fruitSeat(atName,0),right=fruitSeat(atName,1);
    const to=clamp((projected-left.x)/max(1,right.x-left.x),0,1);
    const end=fruitSeat(atName,to);
    const dx=end.x-root.left-p.x-p.dx,dy=end.y-root.top-p.y-p.dy;
    act(p,'land',{direct:true,crossing:atName!==p.atName,to,dx,dy,x:p.dx,y:p.dy,
      spin:p.state.roll,push:fling,duration:clamp(370+abs(dx)*1.55,400,720)});
    p.lastHop=now();
    watch(p);
  }
  function tick(t){
    frame=0;
    if(blocked()){settle();return}
    const dt=clamp(t-lastTime,1,34);
    lastTime=t;
    let more=false;
    if(ball)passFrame(t);
    for(const p of friends){
      if(!available(p))continue;
      const e=p.event,v=p.state;
      if(e){
        const u=clamp((t-e.begin)/e.duration,0,1);
        if(u>=1)finish(p);
        else if(e.kind==='catch'&&ball)pointAt(p,ball);
        else if(t>=e.begin)action(p,e,u);
      }
      const lunar=p===moon&&!p.event&&!p.hold;
      let wakeMoon=false;
      if(p.hold){
        const pulling=p===orange&&drag?.active;
        v.flex=pulling? .09:-.18;v.shut=pulling?0:.72;v.joy=pulling?0:1;
        v.alert=pulling?1:0;v.accent=pulling?-.48*p.lookX:-.3;
      }
      if(pointer&&!p.hold&&!(p.event&&['catch','watch','hop','drop','choose','cheer','land'].includes(p.event.kind))){
        const near=hypot(pointer.x-p.x,pointer.y-p.y);
        if(near<max(320,p.d*8.9)&&t-pointer.t<1220){
          pointAt(p,pointer);
          if(lunar&&near<180)wakeMoon=true;
        }
      }
      if(lunar){
        const lid=wakeMoon? .13:1;
        if(abs(lid-v.shut)>.01){
          v.shut+=(lid-v.shut)*(1-exp(-dt/62));
          p.dirty=more=true;
        }else v.shut=lid;
      }
      const framesLeft=focus(p,dt);
      const read=p===orange&&p.reading&&!p.event?.crossing&&!ball?1:0;
      const glasses=v.glasses??0;
      v.glasses=abs(read-glasses)<.02?read:glasses+(read-glasses)*(1-exp(-dt/58));
      const wearing=glasses!==v.glasses;
      if(p.event||framesLeft||wearing)more=true;
      if(e||framesLeft||p.dirty||wearing||p.hold)paint(p);
      p.dirty=framesLeft;
    }
    if(more)schedule();
  }
  function stop(p){
    if(p===orange)drag=null;
    clearTimeout(p.visit);clearTimeout(p.study);clearTimeout(p.winkTimer);
    if(ball&&pair.includes(p))endPass();
    finish(p);
    p.hover=p.hold=p.reading=p.dirty=false;
    p.tilt=p.state.glasses=0;
    p.lookX=p.state.gx=0;p.lookY=p.state.gy=0;
    paint(p);
  }
  function settle(){
    cancelAnimationFrame(frame);frame=0;pointer=null;clearTimeout(forget);
    for(const p of friends)if(p.visible||p.event||p.hold)stop(p);
  }
  function hush(){
    const t=now();
    if(t-lastScroll>95||frame||pointer)settle();
    lastScroll=t;
    restUntil=t+600;
  }
  function attention(p){
    if(blocked()||!available(p))return false;
    clearTimeout(p.visit);
    if(pair.includes(p)&&ball)endPass();
    activity=now();restUntil=activity+2200;
    plan();
    return true;
  }
  function greet(p){
    if(document.hidden||$('dialog[open]')||!available(p))return;
    if(reduced.matches){
      p.state.shut=0;p.state.wink=1;paint(p);
      clearTimeout(p.winkTimer);
      p.winkTimer=setTimeout(()=>{clearPose(p);paint(p)},650);
      return;
    }
    if(!attention(p))return;
    if(p===cloud&&available(orange)&&!orange.hold&&moon.event?.kind!=='drop'){
      passSun();
    }else if(p===orange){
      act(p,'hop',{direct:true});
      watch(p);
    }else if(p===moon){
      // The moon and the cloud share a single golden light.
      endPass();
      // A recent glance across the water sets the direction of the throw.
      const edge=lake.left-root.left;
      const aim=pointer&&now()-pointer.t<1150?pointer.x-p.x:p.lookX*lake.width*.12;
      const range=min(125,lake.width*.14);
      const dx=abs(aim)>23?clamp(aim,-range,range):pick(-range,-range*.32);
      act(p,'drop',{direct:true,shoreX:clamp(dx,edge+18-p.x,edge+lake.width-p.x-26)});
    }else if(p===tide){
      const tab=$('.topics button[aria-pressed="true"]');
      if(tab)choose(tab);
      else act(p,'ripple');
    }else act(p,'cheer');
  }
  // Only the page surface and its four small buttons can attract their attention.
  // Coordinates are temporary document positions. There is no pointer listener on window.
  let forget;
  function lookAway(){
    clearTimeout(forget);
    if(!pointer)return;
    pointer=null;
    if(blocked())return;
    for(const p of friends){
      if(!available(p)||p.hold||p.event)continue;
      p.lookX=p===cloud? .67:p===orange?-.43:0;
      p.lookY=p===orange? .31:0;
      p.dirty=true;
      schedule();
    }
  }
  function notice(event){
    if(event.pointerType==='touch'||event.buttons||event.isPrimary===false||blocked()||
       now()-lastScroll<130||!friends.some(available))return;
    const t=now();
    const x=event.clientX+(window.scrollX||0),y=event.clientY+window.scrollY;
    const prev=pointer;
    pointer={x,y,t};
    let watching=false;
    for(const p of friends){
      if(!available(p))continue;
      const distance=hypot(x-p.x,y-p.y);
      if(distance>max(320,p.d*8.9))continue;
      watching=true;
      if(distance>108||!prev||t-prev.t>98||p.event||p.hold||t-p.lastVisit<1300)continue;
      const speed=hypot(x-prev.x,y-prev.y)/max(6,t-prev.t);
      if(speed>1.25&&hypot(prev.x-p.x,prev.y-p.y)>distance+7){
        act(p,'startle',{dir:Math.sign(x-p.x)||1,duration:570});
        restUntil=t+1050;
        break;
      }
    }
    clearTimeout(forget);
    if(watching){
      forget=setTimeout(lookAway,1270);
      schedule();
    }else lookAway();
  }
  for(const surface of [paper,shore,layer]){
    surface.addEventListener('pointermove',notice,{passive:true});
    surface.addEventListener('pointerleave',lookAway);
  }
  function study(active){
    clearTimeout(orange.study);
    if(!active){
      if(orange.reading){orange.reading=false;if(!blocked())schedule()}
      return;
    }
    orange.study=setTimeout(()=>{
      if(!available(orange)||blocked())return;
      orange.reading=true;
      schedule();
    },430);
  }
  for(const p of friends){
    if(p===orange)p.el.addEventListener('pointermove',pull);
    const release=e=>{
      if(!p.hold)return;
      p.hold=false;
      if(p===orange&&drag&&e){
        releaseFruit(e);
        if(p.event)return;
      }
      clearPose(p);p.dirty=true;
      if(!blocked())schedule();
    };
    p.el.addEventListener('pointerdown',e=>{
      if(e.button>0||e.isPrimary===false||!attention(p))return;
      finish(p);p.hold=true;p.ignoreClick=false;
      if(p===orange)grab(e);
      schedule();
    });
    p.el.addEventListener('pointerup',release);
    p.el.addEventListener('pointercancel',release);
    p.el.addEventListener('lostpointercapture',()=>{
      if(p.hold){stop(p);plan()}
    });
    p.el.addEventListener('pointerenter',e=>{
      if(e.pointerType==='touch'||blocked()||!available(p))return;
      p.hover=true;activity=now();
      if(p===orange)study(true);
      clearTimeout(p.visit);
      p.visit=setTimeout(()=>{
        if(p.hold||p.event||!p.hover||!available(p)||blocked())return;
        act(p,'stroke',{duration:610,dir:Math.sign(p.lookX)||1});
        if(pair.includes(p))watch(p);
      },210);
    });
    p.el.addEventListener('pointerleave',()=>{
      if(!(p===orange&&drag))release();
      p.hover=false;clearTimeout(p.visit);
      if(p===orange)study(false);
    });
    p.el.addEventListener('click',e=>{
      if(p.ignoreClick&&e.detail){p.ignoreClick=false;return}
      release();greet(p);
    });
  }
  function center(el){
    const b=rect(el);
    return {x:b.left+b.width/2+(window.scrollX||0),y:b.top+b.height/2+window.scrollY};
  }
  function host(el,p,read=false){
    if(!el)return;
    function enter(){
      if(blocked()||!available(p)||now()-lastScroll<210)return;
      if(read)study(true);
      clearTimeout(p.visit);
      p.visit=setTimeout(()=>{
        if(p.event||p.hold||blocked()||!available(p)||now()-p.lastVisit<750)return;
        activity=now();
        act(p,'host',{target:center(el),duration:715});
      },155);
    }
    function leave(){clearTimeout(p.visit);if(read)study(false)}
    el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')enter()});
    el.addEventListener('pointerleave',leave);
    el.addEventListener('focus',()=>{if(el.matches(':focus-visible'))enter()});
    el.addEventListener('blur',leave);
  }
  host(photo,cloud);host(heading,orange,true);host($('.totals'),orange,true);
  host(news,cloud);host(strip,tide);host($('.copy'),moon);
  window.addEventListener('news:celebrate',()=>{
    const p=available(cloud)?cloud:available(tide)?tide:null;
    if(!p||!attention(p))return;
    act(p,'cheer',{target:news?center(news):null,duration:925,direct:true});
    if(p===cloud)watch(p);
  });
  function choose(tab){
    if(!attention(tide))return;
    const b=rect(tab);
    act(tide,'choose',{target:{x:b.left+b.width/2-root.left,y:b.bottom-root.top+5},direct:true});
  }
  // Lend one offscreen resident. Pose is sampled by the lens's own animation clock.
  let previousHelper;
  window.addEventListener('lens:borrow',({detail})=>{
    if(blocked())return;
    const ctx=detail.canvas.getContext('2d');
    const away=friends.filter(p=>!p.visible&&!p.event&&!p.borrowed);
    if(!ctx||!away.length)return;
    const p=sample(away.length>1?away.filter(o=>o!==previousHelper):away);
    previousHelper=p;
    p.borrowed=true;
    p.el.style.opacity='0';p.el.style.pointerEvents='none';
    detail.pose=(t,gx,gy)=>{
      if(!p.borrowed)return;
      const effort=arch((t-.02)/.15),proud=arch((t-.53)/.22);
      const state={...p.state,gx,gy,shut:max(effort,proud),joy:proud,
        alert:arch((t-.12)/.38),glasses:1,accent:.7*sin(PI*t*3),wink:arch((t-.74)/.18)};
      paint({ctx,kind:p.kind,state});
    };
    detail.release=()=>{
      p.borrowed=false;p.el.style.opacity='';p.el.style.pointerEvents='';
      if(p.visible&&!blocked())plan();
    };
  });
  function sync(){settle();plan(true)}
  // The music director borrows the same drawings and returns the four residents
  // to their document anchors when the song ends, even after a layout change.
  window.addEventListener('concert:cast',({detail})=>{
    detail.paint=(ctx,kind,pose)=>paint({ctx,kind,state:{
      gx:0,gy:0,shut:0,lean:0,lift:0,flex:0,accent:0,alert:0,joy:0,wink:0,roll:0,...pose
    }});
    detail.gather=active=>{
      if(inConcert===active)return;
      inConcert=active;
      layer.inert=active;
      sync();
    };
  });
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const p=friends.find(o=>o.el===entry.target);
        p.visible=entry.isIntersecting&&entry.intersectionRatio>=.65;
        if(!p.visible)stop(p);
      }
      plan(friends.some(p=>p.visible&&!p.seen));
    },{threshold:[0,.65],rootMargin:'-42px 0px 0px'});
    for(const p of friends)observer.observe(p.el);
  }else for(const p of friends)p.visible=true;
  const dialogs=new MutationObserver(sync);
  for(const dialog of document.querySelectorAll('dialog'))dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});

  function reflow(){
    // Preserve an in-progress reaction when only the list height changes.
    const oldWidth=root?.width;
    if(oldWidth&&oldWidth!==rect(layer).width)settle();
    arrange();
    plan(friends.some(p=>p.visible&&!p.seen));
  }
  if('ResizeObserver' in window){
    const resize=new ResizeObserver(reflow);
    for(const block of [paper,shore,photo,heading,news,strip,$('.intro'),$('.updates'),$('.pub-tools'),$('.papers')])if(block)resize.observe(block);
  }else window.addEventListener('resize',reflow);

  const filter=new MutationObserver(()=>{
    reflow();
    const tab=$('.topics button[aria-pressed="true"]');
    if(tide.visible&&tab)choose(tab);
  });
  if(topics)filter.observe(topics,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  window.addEventListener('scroll',hush,{passive:true});
  window.addEventListener('glass:theme',()=>friends.forEach(paint));
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  document.fonts.ready.then(reflow);
  reflow();
})();
