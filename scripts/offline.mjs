import {build,projectRoot,outputRoot} from './build.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
await build({requireImages:true});
const out=resolve(projectRoot,'offline');
await mkdir(resolve(out,'publications'),{recursive:true});
const licenses=await Promise.all(['outfit','dm-sans'].map(name=>readFile(resolve(outputRoot,'assets/fonts/'+name+'-OFL.txt'),'utf8')));
for (const page of ['index.html','publications/index.html']) {
  let text=await readFile(resolve(outputRoot,page),'utf8');
  const paths=new Set([...text.matchAll(/(?:href="|src="|url\()((?:\.\.\/)?assets\/[A-Za-z0-9_.\/-]+)/g)].map(m=>m[1]));
  for(const file of paths){
    const data=await readFile(resolve(outputRoot,page,'..',file),'base64');
    const type=file.endsWith('mp3')?'audio/mpeg':file.endsWith('woff2')?'font/woff2':file.endsWith('svg')?'image/svg+xml':file.endsWith('jpg')?'image/jpeg':'image/png';
    // Absolute Open Graph URLs must still point to the public image.
    for(const prefix of ['href="','src="','url(']){
      text=text.replaceAll(prefix+file,prefix+'data:'+type+';base64,'+data);
    }
  }
  await writeFile(resolve(out,page),text.replace('<style>','<style>/*'+licenses.join('\n')+'*/\n'));
}
