// Run after node scripts/offline.mjs. Read-only, with no network or browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, runInNewContext } from 'node:vm';

const read = (path, encoding='utf8') => readFileSync(new URL('../'+path,import.meta.url),encoding);
const [profile,papers,news,scholar,stars] = ['profile','publications','news','scholar','stars']
  .map(file=>JSON.parse(read('content/'+file+'.json')));
const html = read('dist/index.html'), offline = read('offline/index.html');
const decode = s=>s.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const plain = s=>decode(s.replace(/<[^>]*>/g,'')).trim();
const attr = (tag,name)=>decode(tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1] ?? '');
const links = block=>[...block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([,attrs,body])=>({
  href:attr(attrs,'href'), kind:attr(attrs,'class'), hidden:/\shidden\b/.test(attrs), label:plain(body), attrs
}));
const valid = n=>Number.isSafeInteger(n) && n>=0;
const fmt = n=>n.toLocaleString('en-US');
const has = (s,part)=>assert.ok(s.includes(part),'Missing '+part.slice(0,100));

// An equivalent offline page must contain every asset byte-for-byte, including
// alternate lake views, full-size figures, the favicon and both web fonts.
const assets = new Set(Array.from(html.matchAll(/(?:href="|src="|url\()(((?:\.\.\/)?assets\/)[\w./-]+)/g),m=>m[1]));
let restored = offline.replace(/<style>\/\*[\s\S]*?\*\/\r?\n/,'<style>');
for (const path of assets) {
  const data = read('dist/'+path,'base64');
  assert.ok(data && data===read(path,'base64'),'Invalid built asset '+path);
  const type = {jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp',mp3:'audio/mpeg'}[path.split('.').pop()];
  const uri='data:'+type+';base64,'+data;
  assert.ok(type && restored.includes(uri),'Missing embedded asset '+path);
  restored=restored.replaceAll(uri,path);
}
assert.ok(restored===html,'Stale offline copy or missing asset. Run node scripts/offline.mjs first.');
for(const folder of ['dist','offline']) {
  for (const path of ['index.html','publications/index.html']) {
    const page=read(folder+'/'+path);
    assert.ok(!/\{\{[A-Z_]+\}\}|<script\b[^>]*\bsrc=/.test(page),'Unresolved slot or external script in '+path);
    const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.ok(scripts.length,'No inline JS in '+path);
    scripts.forEach(([,js],i)=>new Script(js,{filename:folder+'/'+path+'#script-'+i}));
  }
}
assert.ok(!/(?:\bsrc="|<link(?! rel="canonical")[^>]*href="|url\()["']?(?:assets\/|https?:\/\/)/i.test(offline),'Offline assets require a network or file path');
has(html,'<link rel="canonical" href="'+profile.siteUrl+'">');
has(html,'<meta property="og:image" content="'+new URL('assets/'+profile.avatar,profile.siteUrl).href+'">');
assert.doesNotMatch(html,/<meta[^>]*noindex/i);

// The Scholar total covers the entire profile. Only public, non-fork repos
// contribute to the GitHub snapshot. Either total can exceed the sum on view.
assert.ok(valid(scholar.total) && valid(stars.total));
assert.ok(Object.values(stars.repos).every(valid));
assert.equal(stars.total,Object.values(stars.repos).reduce((a,b)=>a+b,0));
const markup=html.replace(/<(script|style)>[\s\S]*?<\/\1>/g,'');
has(markup,'<title>'+profile.name+'</title>');
has(markup,'>UCAS</a>');
has(markup,'href="mailto:'+profile.email+'"');
assert.match(markup,/<a class="mark round" href="#about"[^>]*>\s*<canvas class="iris"/);
assert.ok(html.includes(read('src/identity.js').trim()),'Missing particle mark logic');
assert.ok(!/show-figures|id="playground"|data-mode="(flow|orbit|chimes)"|new AudioContext/.test(html),'Removed controls found in generated site');
assert.doesNotMatch(plain(markup),/speech disorders|first author|second author|selected publications|bibtex|university of chinese academy of sciences/i);
assert.ok(!plain(markup).includes(profile.email),'Email exposed in visible text');
const allLinks=links(markup);
for(const [kind,url,data,label] of [
  ['scholar-total',profile.scholar,scholar,'Citations'],
  ['star-total',profile.github+'?tab=repositories',stars,'GitHub stars']
]){
  const metric=allLinks.find(l=>l.kind===kind);
  assert.equal(metric?.href,url);
  assert.equal(metric.label,label+' '+fmt(data.total));
  has(metric.attrs,data.checked);
}
for(const id of news.flatMap(row=>row.papers??[]))has(markup,'href="#'+id+'"');
const articles=[...markup.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)].filter(([,a])=>attr(a,'class').split(' ').includes('paper'));
assert.equal(articles.length,papers.length);
const tags=p=>p.topic.split('|').filter(Boolean);
const citations=p=>scholar.papers[p.id]?.count??0;
const repoStars=p=>stars.repos[p.code?.match(/^https?:\/\/github\.com\/([^/]+\/[^/?#]+)/i)?.[1].toLowerCase()]??0;
const ranked=[...papers].sort((a,b)=>citations(b)-citations(a)||repoStars(b)-repoStars(a)
  ||b.year-a.year||(a.order??999)-(b.order??999)||a.title.localeCompare(b.title));
assert.deepEqual(articles.map(([,a])=>attr(a,'id')),ranked.map(p=>p.id),'Publication order');
for(const [id,topic] of Object.entries({'gs-mark':'AI Security',drgw:'AI Security','model-lineage':'AI Security','hologram-streaming':'Multimedia'})){
  assert.ok(papers.some(p=>p.id===id && tags(p).includes(topic)),id+' must be in '+topic);
}
let unavailable=0;
for(const p of papers){
  const article=articles.find(([,a])=>attr(a,'id')===p.id);
  assert.ok(article && p.topic?.trim(),'Missing paper or topic for '+p.id);
  const [,attrs,block]=article;
  assert.equal(attr(attrs,'data-topic'),p.topic);
  assert.equal(attr(attrs,'data-citations'),String(citations(p)));
  assert.equal(attr(attrs,'data-stars'),String(repoStars(p)));
  has(plain(block),p.title);
  has(plain(block),p.venue);
  has(block,'src="assets/'+p.image+'"');
  for(const [role,mark] of [['equal','*'],['corresponding','†']]){
    assert.equal(block.split('<sup>'+mark+'</sup>').length-1,p.authors.filter(a=>a[role]).length,p.id+' '+role);
  }
  const refs=links(block);
  assert.equal(refs.find(l=>l.label==='Paper')?.href,p.paper);
  assert.equal(refs.find(l=>l.label==='Code')?.href,p.code);
  const citation=scholar.papers[p.id], cite=refs.find(l=>l.kind==='metric citations');
  assert.equal(cite?.href,citation?.url);
  if(citation){
    assert.equal(new URL(cite.href).origin,'https://scholar.google.com');
    assert.ok(valid(citation.count) && citation.count<=scholar.total);
    assert.equal(cite.label,fmt(citation.count));
    assert.equal(attr(cite.attrs,'aria-label'),'Cited by '+citation.count+' on Google Scholar for '+p.title);
    has(block,'icon-quotes');
    has(cite.attrs,scholar.checked);
  }
  const star=refs.find(l=>l.kind==='metric stars');
  if(!p.code || new URL(p.code).hostname!=='github.com'){assert.ok(!star);continue}
  const repo=new URL(p.code).pathname.split('/').slice(1,3).join('/');
  const name=repo.toLowerCase(), count=stars.repos[name];
  assert.equal(star?.href,'https://github.com/'+repo+'/stargazers');
  assert.equal(attr(star.attrs,'data-repo'),name);
  assert.equal(star.hidden,!valid(count),name+' star visibility');
  assert.equal(star.label,valid(count)?fmt(count):'',name+' fallback');
  if(!valid(count))unavailable++;
}

// Exercise the actual topic buttons in a minimal offline DOM, including All.
const rows=articles.map(([,a])=>({id:attr(a,'id'),dataset:{topic:attr(a,'data-topic')}}));
const buttons=[], noop=()=>{};
const topics={addEventListener:noop,append(el){if(el.tag==='button')buttons.push(el)}};
const strip={querySelector:()=>topics,scrollTo:noop};
const document={
  querySelectorAll:()=>rows,querySelector:s=>s==='.topic-strip'?strip:null,
  createElement:tag=>({tag,dataset:{},style:{},setAttribute:noop,append(label,n){this.label=label;this.count=Number(n.textContent)}}),
  addEventListener:noop,fonts:{ready:Promise.resolve()}
};
const filter=read('src/papers.js').trim();
assert.ok(html.includes(filter),'Outdated script in built page');
runInNewContext(filter,{document,window:{addEventListener:noop},matchMedia:()=>({matches:true}),location:{protocol:'file:'}});
assert.equal(buttons.length,new Set(papers.flatMap(tags)).size+1);
for(const b of [...buttons.slice(1),buttons[0]]){
  b.onclick();
  const topic=b.dataset.topic;
  assert.equal(b.label,topic||'All');
  assert.equal(b.count,papers.filter(p=>!topic||tags(p).includes(topic)).length);
  assert.ok(rows.every(p=>p.hidden===!!(topic&&!tags(p.dataset).includes(topic))),b.label);
  assert.deepEqual(rows.filter(p=>!p.hidden).map(p=>p.id),ranked.filter(p=>!topic||tags(p).includes(topic)).map(p=>p.id));
}

// Synthetic ties: cached stars, then a live refresh while a topic is selected.
const children=[['a',8,0],['b',5,1],['c',5,2],['d',5,3],['e',1,4]].map(([id,citations,tieOrder])=>
  ({id,dataset:{topic:id==='b'?'Other':'Test',citations,stars:0,tieOrder}}));
const list={children,insertBefore(row,before){
  children.splice(children.indexOf(row),1);
  children.splice(children.indexOf(before),0,row);
}};
const starLinks=children.slice(1).map(row=>({dataset:{repo:'owner/'+row.id},closest:()=>row,querySelector:()=>({}),setAttribute:noop}));
const total={href:'https://github.com/owner',dataset:{checked:'2020-01-01'},querySelector:()=>({})};
const online={...document,querySelector:s=>({'.papers':list,'.star-total':total,'.topic-strip':strip})[s],
  querySelectorAll:s=>s==='.stars[data-repo]'?starLinks:children};
const cache={at:Date.now()-3600000,repos:{'owner/c':2,'owner/d':10,'owner/e':100}};
const fresh=[['b',12],['c',4],['d',4],['e',100]].map(([id,stargazers_count])=>
  ({full_name:'Owner/'+id,stargazers_count,fork:false,private:false}));
const fetch=async()=>({ok:true,json:async()=>fresh,headers:{get:()=>null}});
buttons.length=0;
runInNewContext(filter,{document:online,window:{fetch,addEventListener:noop},matchMedia:()=>({matches:true}),
  location:{protocol:'https:'},localStorage:{getItem:()=>JSON.stringify(cache),setItem:noop},URL,fetch,AbortSignal,setInterval:noop});
const visible=()=>children.filter(row=>!row.hidden).map(row=>row.id).join('');
assert.equal(visible(),'adcbe');
buttons.find(b=>b.label==='Test').onclick();
assert.equal(visible(),'adce');
await new Promise(resolve=>setImmediate(resolve));
assert.equal(visible(),'acde');
buttons[0].onclick();
assert.equal(visible(),'abcde');
console.log('Website checks passed. '+articles.length+' papers, '+(buttons.length-1)+' topics, '+assets.size+' inline assets, '+unavailable+' unavailable star counts hidden.');
