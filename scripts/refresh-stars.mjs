// Refresh the fallback for offline pages and visitors without a live API response.
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const cache = new URL('../content/stars.json', import.meta.url);
const account = 'Tthvic';
const owner = account.toLowerCase();

async function publicRepos() {
  const repos = new Map();
  const seen = new Set();
  for (let page = 1; ; page++) {
    const endpoint = new URL('https://api.github.com/users/' + account + '/repos');
    endpoint.search = new URLSearchParams({ type: 'owner', per_page: '100', page: String(page) });
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Jiasen-Li-homepage' },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      const limited = response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0';
      throw new Error('GitHub HTTP ' + response.status + (limited ? ' (rate limit reached)' : ''));
    }
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length) throw new Error('Unexpected or empty repository list');
    for (const row of rows) {
      const name = row.full_name?.toLowerCase();
      const stars = row.stargazers_count;
      if (!name?.startsWith(owner + '/') || seen.has(name) || typeof row.fork !== 'boolean'
          || row.private !== false || !Number.isSafeInteger(stars) || stars < 0) {
        throw new Error('Incomplete or duplicated public repository data');
      }
      seen.add(name);
      if (!row.fork) repos.set(name, stars);
    }
    if (!/rel="next"/.test(response.headers.get('link') ?? '')) break;
  }
  if (!repos.size) throw new Error('No public non-fork repositories found');
  return Object.fromEntries([...repos].sort(([a], [b]) => a.localeCompare(b)));
}

async function refresh() {
  const repos = await publicRepos();
  const checked = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const total = Object.values(repos).reduce((sum, count) => sum + count, 0);
  const data = JSON.stringify({ checked, total, repos }, null, 2) + '\n';
  const previous = await readFile(cache, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (data !== previous) {
    // Replace atomically only after all pages have been read and validated.
    const temp = new URL('.stars-' + randomUUID() + '.tmp', cache);
    try {
      await writeFile(temp, data, { flag: 'wx' });
      await rename(temp, cache);
    } catch (error) {
      await unlink(temp).catch(() => {});
      throw error;
    }
  }
  console.log(checked + ' — ' + total + ' stars across ' + Object.keys(repos).length + ' public non-fork repositories.');
}

refresh().catch(error => {
  console.error('Star snapshot unchanged. ' + error.message + (error.cause?.code ? ' (' + error.cause.code + ')' : ''));
  process.exitCode = 1;
});
