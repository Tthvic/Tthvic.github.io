// Optional local refresh. Never fetch during the site build or in a reader's browser.
import { readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import http from 'node:http';

const content = name => new URL('../content/' + name + '.json', import.meta.url);
const load = async name => JSON.parse(await readFile(content(name), 'utf8'));
const origin = 'https://scholar.google.com';

async function getPage(url) {
  // Use the Windows system proxy and trust store. No browser cookies or authentication.
  if (process.platform === 'win32') {
    const command = [
      "$ErrorActionPreference='Stop'",
      '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)',
      '$r=Invoke-WebRequest -UseBasicParsing -Uri $env:PROFILE_URL -TimeoutSec 15 -MaximumRedirection 0',
      '[Console]::Write($r.Content)'
    ].join(';');
    const result = await promisify(execFile)('powershell.exe', [
      '-NoLogo','-NoProfile','-NonInteractive','-Command',command
    ], { windowsHide:true, timeout:20000, maxBuffer:4000000, env:{...process.env, PROFILE_URL:url.href} });
    return result.stdout;
  }
  http.setGlobalProxyFromEnv?.();
  const response = await fetch(url, {signal:AbortSignal.timeout(15000), redirect:'error'});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.text();
}

const text = html => html.replace(/<[^>]*>/g, '').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').trim();
const key = title => title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
function number(value) {
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) throw new Error('Unexpected citation count');
  const count = Number(value.replaceAll(',',''));
  if (!Number.isSafeInteger(count)) throw new Error('Invalid citation count');
  return count;
}

function snapshot(html, user, publications) {
  const stats = html.match(/<td\b[^>]*class="gsc_rsb_std"[^>]*>([\s\S]*?)<\/td>/i);
  if (!stats) throw new Error('No Scholar statistics found. Check the public profile or try later.');
  const total = number(text(stats[1]));
  const matches = new Map();
  for (const [row] of html.matchAll(/<tr\b[^>]*class="gsc_a_tr"[^>]*>[\s\S]*?<\/tr>/gi)) {
    const links = [...row.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
    const title = links.find(([,attrs])=>/\bgsc_a_at\b/.test(attrs));
    if (!title) continue;
    const url = new URL(text(title[1].match(/href="([^"]+)"/)?.[1] || ''), origin);
    const article = url.searchParams.get('citation_for_view') || '';
    if (!article.startsWith(user+':') || url.origin!==origin || url.pathname!=='/citations') continue;
    const name = key(text(title[2]));
    const paper = publications.find(p => p.scholarId ? article===user+':'+p.scholarId : key(p.title)===name);
    if (!paper) continue;
    if (matches.has(paper.id)) throw new Error('Ambiguous Scholar match for '+paper.id);
    const cited = links.find(([,attrs])=>/\bgsc_a_ac\b/.test(attrs));
    const href = cited?.[1].match(/href="([^"]*)"/)?.[1];
    if (!cited || href===undefined) throw new Error('Missing citation cell for '+paper.id);
    const label = text(cited[2]);
    // The empty link is Scholar's explicit zero-citations state.
    const count = !href && !label ? 0 : number(label);
    let target = url;
    if (count) {
      target = new URL(text(href),origin);
      if (target.origin!==origin || target.pathname!=='/scholar' || !/^\d+$/.test(target.searchParams.get('cites')))
        throw new Error('Unexpected citation URL for '+paper.id);
    }
    target.searchParams.set('hl','en');
    matches.set(paper.id, {count, url:target.href});
  }
  const papers = Object.fromEntries(publications.filter(p=>!p.scholarPending||matches.has(p.id)).map(({id}) => {
    if (!matches.has(id)) throw new Error('Missing Scholar match for '+id+'. Check title or scholarId.');
    return [id,matches.get(id)];
  }));
  if (!matches.size || [...matches.values()].some(p=>p.count>total)) throw new Error('Inconsistent Scholar data');
  const checked = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
  return {checked,total,papers};
}

try {
  const [profile,publications] = await Promise.all([load('profile'),load('publications')]);
  const user = new URL(profile.scholar).searchParams.get('user');
  if (!/^[\w-]{12}$/.test(user)) throw new Error('Invalid Scholar profile ID');
  const url = new URL('/citations?user='+user+'&hl=zh-CN'+(publications.length>18?'&pagesize=100':''),origin);
  const data = snapshot(await getPage(url),user,publications);
  const file = content('scholar');
  const temporary = new URL('scholar.'+process.pid+'.tmp', file);
  try {
    await writeFile(temporary, JSON.stringify(data,null,2)+'\n');
    await rename(temporary,file);
  } finally {
    await unlink(temporary).catch(()=>{});
  }
  console.log('Scholar checked '+data.checked+' — '+data.total+' total citations, '+Object.keys(data.papers).length+' papers matched.');
} catch (error) {
  console.error('Scholar refresh failed. Existing data preserved. '+(error.stderr || error.message).trim().slice(0,210));
  process.exitCode=1;
}
