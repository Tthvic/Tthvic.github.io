// Offline lifecycle check. Simulate browser clocks, not a pixel renderer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const source = read('scenery.js');
const names = [...read('page.html').matchAll(/<button\b[^>]*data-friend="([^"]+)"[^>]*>\s*<canvas\b([^>]*)/g)];
assert.equal(names.length,4);

function target(props={}) {
  const handlers = new Map();
  return Object.assign(props,{
    addEventListener(type,fn) {
      if(!handlers.has(type))handlers.set(type,new Set());
      handlers.get(type).add(fn);
    },
    dispatchEvent(event) {
      for(const fn of handlers.get(event.type)||[])fn({...event,target:this,currentTarget:this});
      return true;
    },
    emit(type,props={}) {
      this.dispatchEvent({type,...props});
    }
  });
}
function style(){
  return {setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]},removeProperty(k){delete this[k]}};
}
function box(left=300,top=100,width=820,height=200){
  return target({style:style(),dataset:{},matches:()=>false,clientWidth:width,clientHeight:height,
    offsetWidth:width,offsetHeight:height,offsetLeft:left,offsetTop:top,
    getBoundingClientRect:()=>({left,top,width,height,right:left+width,bottom:top+height})});
}
function simulatedHeading(){
  const english='Jiasen Li ';
  const text={...box(558,125,200,58),nodeType:3,nodeValue:english,textContent:english,length:english.length};
  const span={...box(774,147,72,24),nodeType:1,textContent:'李佳森'};
  const h1={...box(558,125,575,58),nodeType:1,firstChild:text,childNodes:[text,span],
    querySelector:s=>s==='span'?span:null};
  function createRange(){
    let node=text;
    const select=target=>{node=target===h1?text:target};
    return {selectNodeContents:select,selectNode:select,setStart:select,setEnd:()=>{},setEndBefore:()=>{},
      getBoundingClientRect:()=>node.getBoundingClientRect(),getClientRects:()=>[node.getBoundingClientRect()]};
  }
  return {text,span,h1,createRange};
}
async function test(seed,mode='idle'){
  let now=0, serial=0, paints=0;
  const frames=new Map(), timers=new Map(), intersections=new Map(), mutations=new Map();
  const reduce=target({matches:false}), dialog={open:false};
  const drawing={};
  const residents=names.map(([,friend,attrs])=>{
    const record=drawing[friend]={paints:0,pupilX:undefined};
    const context=new Proxy({},{
      get(obj,k){
        return obj[k] ??= (...args)=>{
          if(k==='clearRect'){paints++; record.paints++}
          // Sample the pupil in its own local coordinates, independent of body movement.
          if(k==='ellipse'&&Math.abs(args[2]-6.1)<.5)record.pupilX=args[0];
          if(/Gradient$/.test(k))return {addColorStop(){}};
          for(const arg of args)if(typeof arg==='number'&&!Number.isFinite(arg))assert.fail('Nonfinite drawing argument at '+k);
        };
      }
    });
    const canvas={style:style(),width:+attrs.match(/width="(\d+)"/)[1],
      height:+attrs.match(/height="(\d+)"/)[1],getContext:()=>context};
    const el=box(115,160,66,66);
    return Object.assign(el,{dataset:{friend},hidden:true,querySelector:s=>s==='canvas'?canvas:null});
  });
  const layer=box(0,0,1440,2050);
  layer.querySelectorAll=()=>residents;
  const heading=simulatedHeading();
  const blocks={'.sky':layer,'main.wrap':box(304,100,832,1540),footer:box(0,1640,1440,410),
    h1:heading.h1,'h1 span':heading.span,'.mast-inner':box(304,15,832,44),
    '.updates':box(304,340,832,200),'.works':box(304,580,832,1060),
    '.portrait-view':box(304,122,218,218),'.profiles a':box(344,296,45,34),
    '.updates .news-tools':box(304,348,180,34),'.updates .news-popper':box(397,348,38,34),'.topic-strip':box(304,610,380,40),
    '.legend':box(864,620,270,24),'.sun-bead':{...box(),hidden:true},'.sea-drop':{...box(),hidden:true},
    '.topics button[aria-pressed="true"]':box(304,610,80,40)};
  const document=target({
    hidden:false,documentElement:{dataset:{}},fonts:{ready:Promise.resolve()},getSelection:()=>null,
    createRange:heading.createRange,
    querySelector:s=>s==='dialog[open]'?(dialog.open?dialog:null):(blocks[s]??=box()),
    querySelectorAll:s=>s==='dialog'?[dialog]:s.includes('resident')?residents:[blocks[s]??=box(304,670,832,180)]
  });
  const math=Object.create(Math);
  math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const window=target({
    Math:math,document,innerHeight:900,innerWidth:1440,performance:{now:()=>now},scrollY:0,devicePixelRatio:1,
    Node:{TEXT_NODE:3,ELEMENT_NODE:1},
    CustomEvent:class {constructor(type,options){this.type=type;this.detail=options?.detail}},
    matchMedia:q=>q.includes('reduced-motion')?reduce:target({matches:/fine|hover/.test(q)}),Path2D:class {},
    MutationObserver:class {constructor(cb){this.observe=el=>mutations.set(el,cb)}},
    IntersectionObserver:class {constructor(cb){this.observe=el=>intersections.set(el,cb)}},
    requestAnimationFrame(fn){frames.set(++serial,fn);return serial},
    cancelAnimationFrame:id=>frames.delete(id),
    setTimeout(fn,ms=0){timers.set(++serial,{fn,at:now+ms});return serial},
    clearTimeout:id=>timers.delete(id)
  });
  window.window=window;
  runInNewContext(source,window,{filename:'scenery.js'});
  await document.fonts.ready;
  assert.ok(residents.every(el=>!el.hidden),'All four characters should be placed');
  function visible(el,on){
    intersections.get(el)([{target:el,isIntersecting:on,intersectionRatio:on?1:0}]);
  }
  for(const el of intersections.keys())visible(el,true);
  function tick(){
    now+=1000/60;
    const before=paints;
    for(const [id,t] of [...timers])if(t.at<=now&&timers.delete(id))t.fn();
    const batch=[...frames.values()];
    frames.clear();
    for(const fn of batch)fn(now);
    return {running:batch.length>0,painted:paints>before};
  }
  // Allow a layout frame, then look for both a visible reaction and genuine quiet.
  for(let i=0;i<3;i++)tick();
  const orange=residents.find(el=>el.dataset.friend==='orange');
  const pose=()=>{
    const css=orange.style;
    const r=Math.max(40,parseFloat(css.getPropertyValue('--size')))/2;
    const shift=css.transform?.match(/translate(?:3d)?\(\s*([-\d.]+)px,\s*([-\d.]+)px/);
    const x=parseFloat(css.left)+r+Number(shift?.[1]||0),y=parseFloat(css.top)+r+Number(shift?.[2]||0);
    assert.ok(Number.isFinite(x+y),'Invalid orange position');
    return {x,y};
  };
  const portrait=blocks['.portrait-view'].getBoundingClientRect(), title=heading.text.getBoundingClientRect();
  const anchorAt=({x,y})=>[portrait,title].find(rect=>x>=rect.left&&x<=rect.right&&y<=rect.top&&y>=rect.top-40);
  const main=blocks['main.wrap'];
  function move(x,y=122,pointerType='mouse',host=main){
    host.emit('pointermove',{pointerType,isPrimary:true,buttons:0,clientX:x,clientY:y,pageX:x,pageY:y+window.scrollY});
  }
  const moon=residents.find(el=>el.dataset.friend==='moon');
  const cloud=residents.find(el=>el.dataset.friend==='cloud');
  const drops=[];
  blocks.footer.addEventListener('lake:drop',event=>drops.push(event.detail));
  if(mode==='drag'){
    const point=(type,x)=>orange.emit(type,{button:0,clientX:x,clientY:100,pointerId:1,pointerType:'mouse'});
    for(const dest of [title,portrait]){
      const start=pose().x,end=dest.left+dest.width*.8;
      point('pointerdown',start);
      for(let i=1;i<=16;i++){
        point('pointermove',start+(end-start)*i/16);
        tick();
      }
      assert.ok(Math.abs(pose().x-end)<3,'Orange lost a dragged pointer');
      point('pointerup',end);
      orange.emit('click',{detail:1});
      for(let i=0;i<88;i++)tick();
      assert.equal(anchorAt(pose()),dest,'A drag fired a second click');
    }
    point('pointerdown',pose().x);
    point('pointermove',title.left);
    point('pointercancel',title.left);
    tick();
    assert.equal(anchorAt(pose()),portrait,'Interrupted drag should return to the portrait');
    reduce.matches=true;
    reduce.emit('change');
    visible(cloud,false);
    const before=drawing.cloud.paints;
    cloud.emit('click');
    for(let i=0;i<50;i++)tick();
    assert.equal(drawing.cloud.paints,before,'An offscreen button repainted in reduced motion');
    return;
  }
  if(mode==='pass'){
    const bead=blocks['.sun-bead'];
    const next=n=>{for(let i=0;i<n;i++)tick()};
    function click(el){
      el.emit('pointerdown',{button:0,pointerType:'mouse'});
      tick();
      el.emit('pointerup',{button:0,pointerType:'mouse'});
      el.emit('click');
    }
    function height(){
      const transform=bead.style.transform?.match(/translate(?:3d)?\(\s*([-\d.]+)px,\s*([-\d.]+)px/);
      assert.ok(!bead.hidden&&transform,'Expected a visible bead in flight');
      return Number(transform[2]);
    }
    const lakeTop=blocks.footer.getBoundingClientRect().top;
    for(let i=0;i<3;i++){
      click(cloud);
      next(19);
      assert.ok(height()<portrait.top,'Cloud pass should stay near the portrait');
    }
    click(moon);
    next(23);
    assert.ok(height()>lakeTop,'The moon should take the bead when it interrupts a pass');
    click(cloud);
    for(let i=0;i<90;i++){
      tick();
      if(!bead.hidden)assert.ok(height()>lakeTop,'Cloud took the bead during a moon drop');
    }
    assert.equal(drops.length,1,'The interrupted exchange should create only one lake drop');
    assert.equal(bead.hidden,true,'Bead left visible after a drop');
    click(cloud);
    next(20);
    assert.ok(height()<portrait.top,'Expected a new cloud pass after the moon drop');
    reduce.matches=true;
    reduce.emit('change');
    assert.equal(bead.hidden,true,'Enabling reduced motion should stop a pass');
    for(const el of [cloud,moon,orange])click(el);
    for(let i=0;i<90;i++)assert.ok(!tick().running,'Reduced motion restarted a pass animation');
    assert.equal(bead.hidden,true,'Reduced motion started a new pass');
    assert.equal(drops.length,1,'Reduced motion caused another lake drop');
    reduce.matches=false;
    reduce.emit('change');
    click(cloud);
    next(20);
    assert.ok(height()<portrait.top,'Cloud pass did not resume after reduced motion was disabled');
    next(100);
    assert.equal(bead.hidden,true,'Cloud did not reclaim the bead after recovery');
    return;
  }
  // Compare two fresh runs within the same interval, before the first autonomous reaction.
  if(mode==='footer'){
    for(const el of residents)if(el!==moon)visible(el,false);
    window.scrollY=1140;
    const before=drawing.moon.paints;
    move(983,630,'mouse',blocks.footer);
    for(let i=0;i<18;i++)tick();
    const left=drawing.moon.pupilX;
    move(1150,630,'mouse',blocks.footer);
    for(let i=0;i<12;i++)tick();
    assert.ok(drawing.moon.paints>before&&left<drawing.moon.pupilX,'Footer gaze lost its pointer after scrolling');
    const last=drawing.moon.paints;
    blocks.footer.emit('pointerleave',{pointerType:'mouse'});
    for(let i=0;i<16;i++)tick();
    assert.ok(drawing.moon.paints>last,'Moon should react when the pointer leaves');
    return;
  }
  if(['left','right','touch','news'].includes(mode)){
    const before=paints, cloudBefore=drawing.cloud.paints;
    const x=mode==='left'?340:520;
    if(mode==='news')window.emit('news:celebrate');
    else move(x,122,mode==='touch'?'touch':'mouse');
    for(let i=0;i<21;i++)tick();
    if(mode==='touch')assert.equal(paints,before,'Touch must not cause a mouse gaze reaction');
    else if(mode==='news')assert.ok(drawing.cloud.paints>cloudBefore+1,'No cloud reaction to News');
    else assert.ok(paints>before,'Mouse did not prompt a repaint');
    return drawing.orange.pupilX;
  }
  if(mode==='busy'){
    for(let i=0;i<96;i++){
      move(i%2?340:520);
      if(i%25===0)orange.emit('click');
      tick();
    }
    main.emit('pointerleave',{pointerType:'mouse'});
    let quiet=0;
    for(let i=0;i<360&&quiet<12;i++)quiet=tick().running?0:quiet+1;
    assert.ok(quiet>=12&&anchorAt(pose()),'Repeated pointer input did not settle');
    for(const el of intersections.keys())visible(el,false);
    tick();
    const offscreen=paints;
    for(let i=0;i<300;i++){
      if(i%12===0){
        move(i%24?340:520);
        move(1065,1720,'mouse',blocks.footer);
      }
      tick();
    }
    assert.equal(paints,offscreen,'Off-screen residents reacted to pointer movement');
    assert.equal(frames.size,0,'Animation still scheduled off-screen');
    return;
  }
  if(mode==='jump'){
    assert.equal(anchorAt(pose()),portrait,'Initial position must be on the portrait');
    for(const end of [title,portrait]){
      const start=pose(), travel=[];
      const cloudBefore=drawing.cloud.paints;
      orange.emit('click');
      let resting=0;
      for(let i=0;i<240&&resting<12;i++){
        const {running}=tick();
        const point=pose();
        const stopped=point.x===travel.at(-1)?.x&&point.y===travel.at(-1)?.y;
        resting=!running&&anchorAt(point)===end&&stopped?resting+1:0;
        travel.push(point);
      }
      const stop=travel.at(-1);
      if(end===title)assert.ok(drawing.cloud.paints>cloudBefore+1,'No cloud response to the first orange click');
      assert.ok(resting>=12,'A single click should land and settle over '+(end===portrait?'the portrait':'the name'));
      assert.equal(anchorAt(stop),end,'Landing did not reach the intended height');
      assert.ok(travel.some(p=>p.x>portrait.right&&p.x<title.left),'Orange should cross the space between anchors');
      assert.ok(travel.some(p=>p.y<Math.min(start.y,stop.y)-4),'Expected a jump arc');
    }
    reduce.matches=true;
    reduce.emit('change');
    const still=pose();
    orange.emit('click');
    for(let i=0;i<240;i++){
      assert.ok(!tick().running,'Reduced motion must prevent a jump');
      assert.deepEqual(pose(),still,'Orange moved with reduced motion enabled');
    }
    return;
  }
  let moving=0, silent=0, longest=0, bursts=0, switches=0, anchor=anchorAt(pose());
  for(let i=0;i<1797;i++){
    const {running,painted}=tick();
    if(!running){
      const resting=anchorAt(pose());
      assert.ok(resting,'Orange left in midair between animations');
      if(anchor!==resting)switches++;
      anchor=resting;
    }
    if(running&&silent>0)bursts++;
    if(painted)moving++;
    silent=running?0:silent+1;
    longest=Math.max(longest,silent);
    if(i===596)assert.ok(moving>1,'No animated reaction during the first ten seconds');
  }
  assert.ok(bursts>=6,'Too few autonomous actions in 30 seconds');
  assert.ok(switches>0,'Orange never hopped between anchors in 30 seconds');
  assert.ok(longest>=15,'No sustained pause between animation frames');
  console.log('30s idle sample: '+bursts+' bursts, '+switches+' orange jumps, '+(moving/60).toFixed(1)+'s animated, longest pause '+(longest/60).toFixed(1)+'s.');
  moon.emit('click');
  for(let i=0;i<180;i++)tick();
  assert.equal(drops.length,1,'Clicking the moon should drop one bead');
  const {width,height}=blocks.footer.getBoundingClientRect();
  const [{x,y}]=drops;
  assert.ok(x>=0&&x<width&&y>=height/2&&y<height,'Bead must reach the water');
  assert.equal(blocks['.sun-bead'].hidden,true,'Bead should return to the moon');
  for(const [label,set] of [
    ['dialog',v=>{dialog.open=v;mutations.get(dialog)?.([{target:dialog,attributeName:'open'}])}],
    ['hidden document',v=>{document.hidden=v;document.emit('visibilitychange')}],
    ['reduced motion',v=>{reduce.matches=v;reduce.emit('change')}]
  ]){
    moon.emit('click');
    orange.emit('click');
    for(let i=0;i<24;i++)tick();
    set(true);
    tick(); // A synchronous final reset of the pose is permitted.
    const before=paints;
    const parked=pose();
    assert.ok(anchorAt(parked),'Orange must be parked while blocked by '+label);
    move(355);
    move(1070,350);
    for(let i=0;i<1800;i++)assert.ok(!tick().running,'Frame loop while blocked by '+label);
    assert.equal(paints,before,'Unexpected redraw while blocked by '+label);
    assert.deepEqual(pose(),parked,'Orange moved while blocked by '+label);
    assert.equal(drops.length,1,'Interrupted moon animation splashed while blocked by '+label);
    set(false);
  }
}
for(const seed of [31,617,9901]){
  await test(seed);
  await test(seed,'jump');
  const left=await test(seed,'left'),right=await test(seed,'right');
  assert.ok(left<right,'Orange gaze should shift right when the mouse moves right');
  for(const mode of ['drag','touch','news','busy','pass','footer'])await test(seed,mode);
}
console.log('Resident activity, gaze, paired responses, jumps, lake drops and motion guards passed with three random seeds.');
