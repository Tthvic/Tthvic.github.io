import { renderExtras } from './extras.mjs';
import { readFile, writeFile, mkdir, cp, access } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const outputRoot = resolve(projectRoot, 'dist');
const assetRoot = resolve(projectRoot, 'assets');

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function externalUrl(value) {
  const parsed = new URL(value);
  if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error(`Unsupported link: ${value}`);
  return escapeHtml(value);
}

function localAsset(value) {
  if (!value || value.includes('\\')) throw new Error(`Invalid asset path: ${value}`);
  const path = resolve(assetRoot, value);
  if (!path.startsWith(assetRoot + sep)) throw new Error(`Asset outside assets/: ${value}`);
  return path;
}

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

export async function build({ requireImages = false } = {}) {
  const [profile, publications, news, sources, template, styles, behavior, scenery, additional, extraStyles, viewerMarkup, viewerJs, viewerCss] = await Promise.all([
    readFile(resolve(projectRoot, 'content/profile.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'content/publications.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'content/news.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'content/asset-sources.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'src/page.html'), 'utf8'),
    readFile(resolve(projectRoot, 'src/styles.css'), 'utf8'),
    readFile(resolve(projectRoot, 'src/view.js'), 'utf8'),
    readFile(resolve(projectRoot, 'src/scenery.js'), 'utf8'),
    readFile(resolve(projectRoot, 'content/extras.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'src/extras.css'), 'utf8'),
    readFile(resolve(projectRoot, 'src/viewer.html'), 'utf8'),
    readFile(resolve(projectRoot, 'src/viewer.js'), 'utf8'),
    readFile(resolve(projectRoot, 'src/viewer.css'), 'utf8')
  ]);
  const [stars,scholar] = await Promise.all(['stars','scholar'].map(file=>
    readFile(resolve(projectRoot,'content',file+'.json'),'utf8').then(JSON.parse)));
  const modules = await Promise.all(['optics.js','lake-effect.js','landscapes.js','identity.js','papers.js','celebrate.js','controls.css','celebrate.css']
    .map(file=>readFile(resolve(projectRoot,'src',file),'utf8')));
  const controlsCss=modules.splice(-2).join('\n');
  const [music, musicCss, concert, score, motion, singing, portrait] = await Promise.all(
    ['music.html','music.css','music.js','score.json','music-motion.js','singing.js','portrait-performance.js']
      .map(file=>readFile(resolve(projectRoot,'src',file),'utf8')));
  if (!await exists(localAsset('qing-tian.mp3'))) throw new Error('Missing music track');
  if (!profile.name || !profile.email || !Array.isArray(profile.bio)) throw new Error('Incomplete profile.');
  if (!await exists(localAsset(profile.avatar))) throw new Error('Missing profile avatar.');
  if (profile.affiliationLogo && !await exists(localAsset(profile.affiliationLogo))) throw new Error('Missing affiliation logo.');
  if (profile.cv) externalUrl(profile.cv);
  const seen = new Set();
  for (const paper of publications) {
    if (!paper.id || seen.has(paper.id)) throw new Error(`Missing or duplicate publication id: ${paper.id}`);
    seen.add(paper.id);
    if (!paper.title || !Number.isInteger(paper.year) || !paper.authors?.length) throw new Error(`Incomplete publication: ${paper.id}`);
    if (!paper.authors.some(author => profile.authorNames.includes(author.name))) throw new Error(`Your name is missing from ${paper.id}.`);
    externalUrl(paper.paper);
    if (paper.code) {
      externalUrl(paper.code);
      const url = new URL(paper.code);
      const [owner, name] = url.pathname.split('/').filter(Boolean);
      if (url.hostname === 'github.com' && owner && name) {
        paper.github = { owner, name, repo: (owner + '/' + name).toLowerCase() };
      }
    }
    paper.citations = scholar.papers[paper.id]?.count ?? 0;
    paper.stars = paper.github && stars.repos[paper.github.repo];
    paper.hasImage = paper.image ? await exists(localAsset(paper.image)) : false;
    if (requireImages && !paper.hasImage) throw new Error(`Missing publication image: ${paper.id}`);
  }
  // Preserve the editorial order for ties, even after a live GitHub refresh.
  publications.sort((a, b) => b.year - a.year || (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title));
  publications.forEach((paper, i) => { paper.tieOrder = i; });
  publications.sort((a, b) => b.citations - a.citations || (b.stars ?? 0) - (a.stars ?? 0));
  const updatedDates = [profile.updatedAt, ...news.map(item => item.updatedAt), ...publications.map(paper => paper.updatedAt)].filter(Boolean);
  for (const date of updatedDates) if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error(`Invalid updatedAt: ${date}`);
  const updated = updatedDates.sort().at(-1);
  if (!updated) throw new Error('Add an updatedAt date to the profile.');
  const updatedLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(updated + 'T00:00:00Z'));
  const icons = {
    quotes: '<path d="M10.5 4.5C5.3 5.4 2.6 9.5 2.6 14.4c0 3.1 1.6 5.1 4.5 5.1 2.4 0 4.1-1.8 4.1-4.2 0-2.6-1.9-4.3-4.6-4.2.5-1.9 1.8-3.3 4.3-4.4Zm10.5 0c-5.2.9-7.9 5-7.9 9.9 0 3.1 1.6 5.1 4.5 5.1 2.4 0 4.1-1.8 4.1-4.2 0-2.6-1.9-4.3-4.6-4.2.5-1.9 1.8-3.3 4.3-4.4Z"/>',
    star: '<path d="m12 2.4 3.06 6.27 6.93 1.01-5 4.88 1.18 6.89L12 18.21l-6.17 3.24 1.18-6.89-5-4.88 6.93-1.01Z"/>',
    zoom: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
    paper: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 20"/>',
    scholar: '<path d="m2 9 10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',
    github: '<path d="M12 1C5.92 1 1 5.94 1 12.04c0 4.88 3.15 9.01 7.53 10.47.55.1.75-.24.75-.53v-2.05c-3.07.66-3.72-1.31-3.72-1.31-.5-1.28-1.22-1.61-1.22-1.61-.99-.69.08-.67.08-.67 1.1.07 1.69 1.14 1.69 1.14.98 1.69 2.58 1.2 3.21.91.1-.71.38-1.2.7-1.47-2.45-.28-5.01-1.23-5.01-5.46 0-1.21.43-2.2 1.13-2.97-.11-.28-.49-1.4.11-2.92 0 0 .93-.3 3.03 1.13a10.48 10.48 0 0 1 5.51 0c2.1-1.43 3.03-1.13 3.03-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.76 1.13 2.97 0 4.24-2.57 5.18-5.02 5.45.4.35.74 1.02.74 2.05v3.02c0 .29.2.64.76.53A11.05 11.05 0 0 0 23 12.04C23 5.94 18.08 1 12 1Z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'
  };
  const icon = name => `<svg class="icon icon-${name}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
  const outLink = (url, label, symbol, context) => `<a href="${externalUrl(url)}" target="_blank" rel="noopener noreferrer"${context ? ` aria-label="${escapeHtml(label)} for ${escapeHtml(context)}"` : ` aria-label="${escapeHtml(label)}"`}>${symbol ? icon(symbol) : ''}${escapeHtml(label)}</a>`;
  function authorMarkup(author, i, authors) {
    const marks = (author.equal ? '<sup>*</sup>' : '') + (author.corresponding ? '<sup>†</sup>' : '');
    const name = escapeHtml(author.name) + marks;
    const label = profile.authorNames.includes(author.name) ? `<strong>${name}</strong>` : name;
    return `<span>${label}${i < authors.length - 1 ? ',' : ''}</span>`;
  }

  const format=n=>n.toLocaleString('en-US');
  const newTab=' target="_blank" rel="noopener noreferrer"';
  const metrics=`<a class="scholar-total" href="${externalUrl(profile.scholar)}"${newTab} title="All Google Scholar citations · Checked ${escapeHtml(scholar.checked)}">${icon('scholar')}Citations <b>${format(scholar.total)}</b></a>
    <a class="star-total" href="${externalUrl(profile.github+'?tab=repositories')}"${newTab} data-checked="${escapeHtml(stars.checked)}" title="Public non-fork repositories · Checked ${escapeHtml(stars.checked)}">${icon('star')}GitHub stars <b>${format(stars.total)}</b></a>`;
  function metricsFor(paper) {
    const parts=[];
    const citation=scholar.papers[paper.id];
    if(citation) {
      parts.push(`<a class="metric citations" href="${externalUrl(citation.url)}"${newTab} title="Google Scholar · Checked ${escapeHtml(scholar.checked)}" aria-label="Cited by ${citation.count} on Google Scholar for ${escapeHtml(paper.title)}">${icon('quotes')}<span>${format(citation.count)}</span></a>`);
    }
    if(paper.github){
      const {owner,name,repo}=paper.github;
      const count=paper.stars;
      parts.push(`<a class="metric stars" data-repo="${escapeHtml(repo)}" href="${externalUrl('https://github.com/'+owner+'/'+name+'/stargazers')}"${newTab} title="GitHub stars · Checked ${escapeHtml(stars.checked)}" aria-label="GitHub stars for ${escapeHtml(name)}"${Number.isInteger(count)?'':' hidden'}>${icon('star')}<span>${Number.isInteger(count)?format(count):''}</span></a>`);
    }
    return parts.length?'<div class="indicators">'+parts.join('')+'</div>':'';
  }
  function paperMarkup(paper) {
    const source = sources[paper.id];
    const [w,h] = source?.image === paper.image ? source?.dimensions ?? [] : [];
    const size = Number.isInteger(w) && Number.isInteger(h) ? ` width="${w}" height="${h}"` : '';
    const title = escapeHtml(paper.title);
    const figure = paper.hasImage ? `<a class="figure" href="assets/${escapeHtml(paper.image)}" aria-label="Enlarge figure for ${title}">
          <img src="assets/${escapeHtml(paper.image)}" alt="${escapeHtml(paper.imageAlt || paper.title)}"${size} loading="lazy" decoding="async">
          ${icon('zoom')}
        </a>` : '';
    return `<article class="paper${paper.hasImage ? '' : ' text-only'}" id="${escapeHtml(paper.id)}" data-topic="${escapeHtml(paper.topic)}" data-citations="${paper.citations}" data-stars="${paper.stars ?? 0}" data-tie-order="${paper.tieOrder}">
      <div class="paper-aside">${figure}${metricsFor(paper)}</div>
      <div class="paper-copy">
        <h3>${outLink(paper.paper, paper.title)} <span class="venue">${escapeHtml(paper.venue)}</span></h3>
        <p class="authors">${paper.authors.map(authorMarkup).join(' ')}</p>
        <div class="links">${outLink(paper.paper,'Paper','paper',paper.title)}${paper.code?outLink(paper.code,'Code','github',paper.title):''}</div>
        ${paper.summary ? `<p class="summary">${escapeHtml(paper.summary)}</p>` : ''}
      </div>
    </article>`;
  }
  function legend(papers) {
    const authors = papers.flatMap(p => p.authors);
    const labels = [];
    if (authors.some(a => a.equal)) labels.push('<span><sup>*</sup> Equal contribution</span>');
    if (authors.some(a => a.corresponding)) labels.push('<span><sup>†</sup> Corresponding author</span>');
    return labels.length ? `<p class="legend">${labels.join(' ')}</p>` : '';
  }

  const schoolIcon=profile.affiliationLogo ? `<img src="assets/${escapeHtml(profile.affiliationLogo)}" width="25" height="25" alt="">` : '';
  // Each **venue** maps to the corresponding paper id, in order. Omit papers for ordinary emphasis.
  function newsMarkup(){
    const limit=5;
    const items=[...news].sort((a,b)=>b.date.localeCompare(a.date)).map(item=>{
      const refs=item.papers ?? [];
      for(const id of refs) if(!seen.has(id))throw new Error('Unknown paper in news: '+id);
      if(!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(item.date)) throw new Error('News requires YYYY-MM or YYYY');
      const [year,month]=item.date.split('-');
      const stamp=month ? 'Jan. Feb. Mar. Apr. May June July Aug. Sep. Oct. Nov. Dec.'.split(' ')[Number(month)-1]+' '+year : year;
      let n=0;
      const message=escapeHtml(item.text).replace(/\*\*(.+?)\*\*/g,(_,label)=>{
        if(!refs.length&&label===escapeHtml(profile.affiliation))
          return '<a class="ucas" href="https://www.ucas.ac.cn/"'+newTab+'>'+schoolIcon+label+'</a>';
        if(!refs.length)return '<strong>'+label+'</strong>';
        if(!refs[n])throw new Error('No corresponding paper id for '+label);
        return '<a href="#'+escapeHtml(refs[n++])+'">'+label+'</a>';
      });
      if(n!==refs.length)throw new Error('Unused paper link in news for '+item.date);
      return '<li><time datetime="'+item.date+'">'+stamp+'</time><p>'+message+'</p></li>';
    });
    const list=rows=>'<ul class="headline-list">'+rows.join('')+'</ul>';
    const older=items.length>limit?'<details><summary><span>All news</span><span>Show less</span></summary>'+list(items.slice(limit))+'</details>':'';
    return list(items.slice(0,limit))+older;
  }

  function renderPage() {
    const bio = `<div class="bio">
        ${profile.bio.map(p=>`<p>${escapeHtml(p)}</p>`).join('')}
      </div>`;
    const values = {
      TITLE: escapeHtml(profile.name),
      NAME: escapeHtml(profile.name), NAME_ZH: escapeHtml(profile.nameZh), INSTITUTE: escapeHtml(profile.institute), NEWS: newsMarkup(), ROLE: escapeHtml(profile.role), AFFILIATION: escapeHtml(profile.affiliation),
      AFFILIATION_LOGO: schoolIcon,
      DESCRIPTION: escapeHtml(profile.description), AVATAR: escapeHtml(profile.avatar),
      PAGE_URL: externalUrl(profile.siteUrl),
      AVATAR_URL: externalUrl(new URL('assets/' + profile.avatar, profile.siteUrl).href),
      CONTACT: `<a class="mail" aria-label="Email" href="mailto:${escapeHtml(profile.email)}">${icon('mail')}Email</a>
        ${outLink(profile.scholar,'Google Scholar','scholar')}
        ${outLink(profile.github,'GitHub','github')}
        ${profile.cv ? outLink(profile.cv,'CV','paper') : ''}`,
      BIO: bio, EMAIL: escapeHtml(profile.email), SCHOLAR: externalUrl(profile.scholar), GITHUB: externalUrl(profile.github),
      SCHOLAR_ICON:icon('scholar'), METRICS:metrics, NOTES:legend(publications), PAPERS:publications.map(paperMarkup).join(''),
      UPDATED_ISO:updated, UPDATED_LABEL:updatedLabel,
      MUSIC:music, CONCERT:`(${concert.trim()})(${JSON.stringify(JSON.parse(score)).replaceAll('<','\\u003c')},${motion.trim()},${singing.trim()},${portrait.trim()});`,
      STYLES: [styles,extraStyles,viewerCss,controlsCss,musicCss].join('\n'), BEHAVIOR:[behavior,viewerJs,...modules].join('\n'), SCENERY:scenery, EXTRAS:renderExtras(additional), VIEWER:viewerMarkup
    };
    const page = news.length ? template : template.replace(/<a href="#news">News<\/a>/, '').replace(/<section class="updates wrap"[\s\S]*?<\/section>/, '');
    return page.replace(/\{\{([A-Z_]+)\}\}/g, (_,key)=>{
      if (!(key in values)) throw new Error(`Unknown template slot: ${key}`);
      return values[key];
    });
  }
  // Keep old publications bookmarks, including links to individual papers.
  const publicationsRedirect = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(profile.name)}</title>
  <link rel="canonical" href="${externalUrl(profile.siteUrl)}#publications">
  <script>location.replace('../' + (location.hash || '#publications'))</script>
  <noscript><meta http-equiv="refresh" content="0; url=../#publications"></noscript>
</head>
<body><a href="../#publications">Publications</a></body>
</html>`;
  await mkdir(resolve(outputRoot, 'publications'), { recursive: true });
  await cp(assetRoot, resolve(outputRoot, 'assets'), { recursive: true });
  await Promise.all([
    writeFile(resolve(outputRoot, 'index.html'), renderPage()),
    writeFile(resolve(outputRoot, 'publications/index.html'), publicationsRedirect),
    writeFile(resolve(outputRoot, '.nojekyll'), '')
  ]);
  return {publications: publications.length, images: publications.filter(p=>p.hasImage).length, updated};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await build({ requireImages: process.argv.includes('--require-images') });
  console.log(`Built homepage: ${result.publications} papers, ${result.images} images. Last updated ${result.updated}.`);
}
