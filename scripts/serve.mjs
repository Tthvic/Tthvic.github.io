import { createServer } from 'node:http';
import { watch } from 'node:fs';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { projectRoot, outputRoot } from './build.mjs';

// Re-import the builder only when the template logic on disk actually changes.
async function build(){
  const {mtimeMs}=await stat(resolve(projectRoot,'scripts/build.mjs'));
  const builder=await import('./build.mjs?version='+mtimeMs);
  return builder.build();
}

await build();
const clients = new Set();
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.mp3':'audio/mpeg' };
const refreshScript = '<script>const previewUpdates = new EventSource("/__preview_events"); previewUpdates.onmessage = () => location.reload();</script>';
const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); response.end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname); }
  catch { response.writeHead(400); response.end('Invalid URL'); return; }
  if (pathname === '/__preview_events') {
    response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    response.write(': connected\n\n'); clients.add(response); request.on('close', () => clients.delete(response)); return;
  }
  let path = resolve(outputRoot, '.' + pathname);
  if (path !== outputRoot && !path.startsWith(outputRoot + sep)) { response.writeHead(403); response.end('Forbidden'); return; }
  try {
    if ((await stat(path)).isDirectory()) path = resolve(path, 'index.html');
    let content = await readFile(path);
    const type = types[extname(path)] || 'application/octet-stream';
    // Safari probes media with a short range request before playback.
    if (type==='audio/mpeg') {
      response.setHeader('Accept-Ranges','bytes');
      const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range??'');
      if(range){
        const start=Number(range[1]), end=Math.min(content.length-1,Number(range[2]||Infinity));
        if(start>end){
          response.writeHead(416,{'Content-Range':'bytes */'+content.length}); response.end(); return;
        }
        const headers={'Content-Type':type,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${content.length}`};
        response.writeHead(206,headers);
        response.end(request.method==='HEAD'?undefined:content.subarray(start,end+1)); return;
      }
      response.setHeader('Content-Length',content.length);
    }
    if (type.startsWith('text/html')) content = Buffer.from(content.toString().replace('</body>', refreshScript + '</body>'));
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch { response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); response.end('Page not found.'); }
});

let timer;
let building = false;
let pending = false;
async function rebuild() {
  if (building) { pending = true; return; }
  building = true;
  try {
    const result = await build();
    console.log(`Updated preview: ${result.images}/${result.publications} paper images.`);
    for (const client of clients) client.write('data: updated\n\n');
  } catch (error) { console.error(`Preview update failed: ${error.message}`); }
  finally { building = false; if (pending) { pending = false; await rebuild(); } }
}
const watchers = ['content', 'src', 'assets', 'scripts'].map(directory => watch(resolve(projectRoot, directory), { recursive: true }, () => {
  clearTimeout(timer); timer = setTimeout(rebuild, 180);
}));
server.on('error', error => { console.error(error.message); process.exitCode = 1; for (const watcher of watchers) watcher.close(); });
server.listen(4173, '127.0.0.1', async () => {
  await mkdir(resolve(projectRoot, '.sites-runtime'), { recursive: true });
  await writeFile(resolve(projectRoot, '.sites-runtime/local-preview.json'), JSON.stringify({ pid: process.pid, url: 'http://127.0.0.1:4173/', projectRoot }, null, 2));
  console.log('Local: http://127.0.0.1:4173/');
  console.log('Content and style changes refresh this preview automatically.');
});
function shutdown() {
  for (const watcher of watchers) watcher.close();
  for (const client of clients) client.end();
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Refresh Scholar independently of reader requests, at most once per day.
// Visiting the site never sends any reader data to Scholar.
async function refreshIfDue(){
  try{
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
    const {checked}=JSON.parse(await readFile(resolve(projectRoot,'content/scholar.json'),'utf8'));
    if(checked!==today)await import('./refresh-stats.mjs?day='+today);
  }catch(error){console.warn('Continuing with cached statistics.',error.message)}
}
refreshIfDue();
setInterval(refreshIfDue,60*60*1000).unref();
