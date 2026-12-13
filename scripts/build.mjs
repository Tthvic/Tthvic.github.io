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
  const [profile, publications, sources, template, styles, behavior] = await Promise.all([
    readFile(resolve(projectRoot, 'content/profile.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'content/publications.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'content/asset-sources.json'), 'utf8').then(JSON.parse),
    readFile(resolve(projectRoot, 'src/page.html'), 'utf8'),
    readFile(resolve(projectRoot, 'src/styles.css'), 'utf8'),
    readFile(resolve(projectRoot, 'src/view.js'), 'utf8')
  ]);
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
    if (paper.code) externalUrl(paper.code);
    paper.hasImage = paper.image ? await exists(localAsset(paper.image)) : false;
    if (requireImages && !paper.hasImage) throw new Error(`Missing publication image: ${paper.id}`);
  }
  publications.sort((a, b) => b.year - a.year || (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title));
  const updatedDates = [profile.updatedAt, ...publications.map(paper => paper.updatedAt)].filter(Boolean);
  for (const date of updatedDates) if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error(`Invalid updatedAt: ${date}`);
  const updated = updatedDates.sort().at(-1);
  if (!updated) throw new Error('Add an updatedAt date to the profile.');
  const updatedLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(updated + 'T00:00:00Z'));
  const icons = {
    zoom: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
    paper: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 20"/>',
    scholar: '<path d="m2 9 10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',
    github: '<path d="M9 22v-3.6c-3.5 1-4-1.5-4-1.5-.5-1.3-1.4-1.8-1.4-1.8M15 22v-3.8c0-1-.3-1.7-.9-2.2 3.1-.4 6.4-1.5 6.4-7a5.4 5.4 0 0 0-1.5-3.8 5.2 5.2 0 0 0-.2-3.5s-1.2-.4-3.9 1.4a14 14 0 0 0-5.8 0C6.4 1.3 5.2 1.7 5.2 1.7A5.2 5.2 0 0 0 5 5.2 5.4 5.4 0 0 0 3.5 9c0 5.5 3.3 6.6 6.4 7-.6.5-.9 1.2-.9 2.2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'
  };
  const icon = name => `<svg class="icon icon-${name}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
  const outLink = (url, label, symbol, context) => `<a href="${externalUrl(url)}" target="_blank" rel="noopener noreferrer"${context ? ` aria-label="${escapeHtml(label)} for ${escapeHtml(context)}"` : ''}>${symbol ? icon(symbol) : ''}${escapeHtml(label)}</a>`;
  function authorMarkup(author, i, authors) {
    const marks = (author.equal ? '<sup>*</sup>' : '') + (author.corresponding ? '<sup>†</sup>' : '');
    const name = escapeHtml(author.name) + marks;
    const label = profile.authorNames.includes(author.name) ? `<strong>${name}</strong>` : name;
    return `<span>${label}${i < authors.length - 1 ? ',' : ''}</span>`;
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
    return `<article class="paper${paper.hasImage ? '' : ' text-only'}" id="${escapeHtml(paper.id)}">
      ${figure}
      <div class="paper-copy">
        <p class="venue">${escapeHtml(paper.venue)}</p>
        <h3>${outLink(paper.paper, paper.title)}</h3>
        <p class="authors">${paper.authors.map(authorMarkup).join(' ')}</p>
        ${paper.summary ? `<p class="summary">${escapeHtml(paper.summary)}</p>` : ''}
        <div class="links">${outLink(paper.paper,'Paper','paper',paper.title)}${paper.code ? outLink(paper.code,'Code','code',paper.title) : ''}</div>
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
  const favicon = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M8 30 10 10" stroke="#e77730" stroke-width="6" stroke-linecap="round"/><path d="M20 32 32 13" stroke="#126b57" stroke-width="6" stroke-linecap="round"/><path d="M29 39 42 32" stroke="#4177ba" stroke-width="6" stroke-linecap="round"/></svg>');

  function renderPage() {
    const bio = `<section class="bio" aria-labelledby="about"><h2 id="about">About me</h2>
        ${profile.bio.map(p=>`<p>${escapeHtml(p)}</p>`).join('')}
      </section>`;
    const values = {
      TITLE: escapeHtml(profile.name),
      NAME: escapeHtml(profile.name), ROLE: escapeHtml(profile.role), AFFILIATION: escapeHtml(profile.affiliation),
      AFFILIATION_LOGO: profile.affiliationLogo ? `<img src="assets/${escapeHtml(profile.affiliationLogo)}" width="25" height="25" alt="">` : '',
      DESCRIPTION: escapeHtml(profile.description), FAVICON: escapeHtml(favicon), AVATAR: escapeHtml(profile.avatar),
      PAGE_URL: externalUrl(profile.siteUrl),
      AVATAR_URL: externalUrl(new URL('assets/' + profile.avatar, profile.siteUrl).href),
      CONTACT: `<a class="mail" href="mailto:${escapeHtml(profile.email)}">${icon('mail')}Email</a>
        ${outLink(profile.scholar,'Google Scholar','scholar')}
        ${outLink(profile.github,'GitHub','github')}
        ${profile.cv ? outLink(profile.cv,'CV','paper') : ''}`,
      BIO: bio,
      NOTES:legend(publications), PAPERS:publications.map(paperMarkup).join(''),
      UPDATED_ISO:updated, UPDATED_LABEL:updatedLabel,
      STYLES: styles, BEHAVIOR:behavior
    };
    return template.replace(/\{\{([A-Z_]+)\}\}/g, (_,key)=>{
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
