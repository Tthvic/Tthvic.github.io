(() => {
  const papers=[...document.querySelectorAll('.papers .paper')];
  const strip=document.querySelector('.topic-strip');
  const topics=strip.querySelector('.topics');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const counts=new Map();
  for(const {dataset:{topic}} of papers)for(const tag of topic.split('|').filter(Boolean))counts.set(tag,(counts.get(tag)||0)+1);
  if(!counts.size)return;
  const tab=document.createElement('span');
  tab.className='topic-pill';
  tab.setAttribute('aria-hidden','true');
  topics.append(tab);
  const entries=[['',papers.length],...[...counts].sort(([a,n],[b,m])=>m-n||a.localeCompare(b))];
  let selected;
  function position() {
    tab.style.width=selected.offsetWidth+'px';
    tab.style.transform='translateX('+selected.offsetLeft+'px)';
  }
  function select(button,animate=true) {
    if(button===selected)return;
    selected?.setAttribute('aria-pressed','false');
    selected=button;
    button.setAttribute('aria-pressed','true');
    const topic=button.dataset.topic;
    for(const p of papers)p.hidden=!!topic&&!p.dataset.topic.split('|').includes(topic);
    if(animate&&!reduce.matches) {
      const visible=document.querySelectorAll('.papers .paper:not([hidden])');
      visible.forEach((p,i)=>{
        if(p.getBoundingClientRect().top>innerHeight+100)return;
        p.animate([{opacity:.28,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
          {duration:290,delay:Math.min(i,4)*32,easing:'cubic-bezier(.21,.7,.24,1)',fill:'backwards'});
      });
    }
    position();
    const left=button.offsetLeft+(button.offsetWidth-strip.clientWidth)/2;
    strip.scrollTo({left,behavior:!animate||reduce.matches?'instant':'smooth'});
  }
  const buttons=entries.map(([topic,n])=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.topic=topic;
    button.setAttribute('aria-pressed','false');
    const count=document.createElement('span');
    count.textContent=n;
    button.append(topic||'All',count);
    button.onclick=()=>select(button);
    topics.append(button);
    return button;
  });
  strip.hidden=false;
  select(buttons[0],false);
  document.fonts.ready.then(position);
  if(window.ResizeObserver)new ResizeObserver(position).observe(topics);
  else window.addEventListener('resize',position);
  topics.addEventListener('keydown',e=>{
    const i=buttons.indexOf(e.target);
    const k={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[e.key];
    if(k==null||i<0)return;
    e.preventDefault();
    const target=buttons[(k+buttons.length)%buttons.length];
    target.focus({preventScroll:true});
    select(target);
  });
  function reveal(hash) {
    const p=document.getElementById(hash.slice(1));
    if(!p?.hidden||!papers.includes(p))return false;
    select(buttons[0],false);
    return true;
  }
  document.addEventListener('click',event=>{
    const a=event.target.closest('.headline-list a');
    if(a&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)reveal(a.hash);
  },true);
  window.addEventListener('hashchange',()=>{
    if(reveal(location.hash))document.getElementById(location.hash.slice(1)).scrollIntoView();
  });
})();

// The account and each project use the same paginated snapshot, including when
// a previously unavailable repository becomes public. Keep the build on errors.
(() => {
  const total=document.querySelector('.star-total');
  if(!total||!window.fetch||location.protocol==='file:') return;
  const owner=new URL(total.href).pathname.split('/')[1].toLowerCase();
  const key='stars:v1:'+owner, interval=10*60*1000;
  const links=[...document.querySelectorAll('.stars[data-repo]')];
  const list=document.querySelector('.papers');
  const number=n=>n.toLocaleString('en-US');
  let next=0, busy=false;
  function rankPapers(){
    // Move existing rows, including filtered-out ones, without resetting the active topic.
    const rows=[...list.children].sort(({dataset:a},{dataset:b})=>
      b.citations-a.citations || b.stars-a.stars || a.tieOrder-b.tieOrder);
    rows.forEach((row,i)=>{
      if(list.children[i]!==row)list.insertBefore(row,list.children[i]);
    });
  }
  function render({repos,at}){
    if(!repos||!Number.isFinite(at)||at<Date.parse(total.dataset.checked+'T00:00:00+08:00')||at>Date.now()+60000)return;
    const values=Object.values(repos);
    if(!values.length||!values.every(n=>Number.isSafeInteger(n)&&n>=0))return;
    const stamp=new Date(at).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'});
    total.querySelector('b').textContent=number(values.reduce((n,m)=>n+m,0));
    total.title='Public non-fork repositories · Checked '+stamp;
    for(const link of links) {
      if(!link.dataset.repo.startsWith(owner+'/'))continue;
      const n=repos[link.dataset.repo];
      link.hidden=!Number.isInteger(n);
      link.closest('.paper').dataset.stars=link.hidden?0:n;
      if(link.hidden)continue;
      link.querySelector('span').textContent=number(n);
      link.title='GitHub stars · Checked '+stamp;
      link.setAttribute('aria-label',number(n)+' GitHub stars for '+link.dataset.repo);
    }
    rankPapers();
    next=at+interval;
  }
  async function refresh(){
    if(document.hidden||busy||next>Date.now())return;
    busy=true;
    try{
      const repos={};
      for(let page=1;;page++){
        const endpoint='https://api.github.com/users/'+encodeURIComponent(owner)+'/repos?type=owner&per_page=100&page='+page;
        const res=await fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
        if(!res.ok)throw new Error('GitHub '+res.status);
        const list=await res.json();
        if(!Array.isArray(list))throw new Error('Invalid response');
        for(const row of list){
          const repo=row.full_name.toLowerCase();
          if(!repo.startsWith(owner+'/')||!Number.isSafeInteger(row.stargazers_count))throw new Error('Incomplete data');
          if(row.fork===false&&row.private===false)repos[repo]=row.stargazers_count;
        }
        if(!/rel="next"/.test(res.headers.get('link')||''))break;
      }
      if(!Object.keys(repos).length)throw new Error('No data');
      const update={repos,at:Date.now()};
      render(update);
      try{localStorage.setItem(key,JSON.stringify(update))}catch{}
    }catch{next=Date.now()+interval}
    finally{busy=false}
  }
  try{render(JSON.parse(localStorage.getItem(key)))}catch{}
  refresh();
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,60000);
})();
