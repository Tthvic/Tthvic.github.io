// Run manually or from the preview server. A failure never clears the last good snapshot.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const run=source=>new Promise(resolve=>{
  const script=fileURLToPath(new URL('./refresh-'+source+'.mjs',import.meta.url));
  const child=spawn(process.execPath,[script],{windowsHide:true,stdio:'inherit'});
  child.on('error',e=>{console.warn(e.message);resolve(false)});
  child.on('close',code=>resolve(code===0));
});
const results=await Promise.all(['stars','scholar'].map(run));
if(!results.every(Boolean))process.exitCode=1;
