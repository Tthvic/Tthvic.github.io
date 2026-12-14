// Run after node scripts/offline.mjs. No decoder, browser or network required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { readFileSync } from 'node:fs';

const read = (path, encoding) => readFileSync(new URL('../'+path,import.meta.url),encoding);
const path = 'assets/qing-tian.mp3';
const audio = read(path);
const score = JSON.parse(read('src/score.json','utf8'));

// Count samples in complete MPEG Layer III frames, including variable bitrates.
function measure(bytes) {
  let pos=0, end=bytes.length, frames=0, seconds=0;
  if(bytes.toString('ascii',0,3)==='ID3'){
    assert.ok(end>=10,'Truncated ID3v2 header');
    let size=0;
    for(const n of bytes.subarray(6,10)){
      assert.ok(n<128,'Invalid ID3v2 size');
      size=size*128+n;
    }
    pos=10+size+(bytes[3]===4 && (bytes[5]&16) ? 10 : 0);
  }
  if(end>=128 && bytes.toString('ascii',end-128,end-125)==='TAG')end-=128;
  const mpeg1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
  const mpeg2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
  while(pos<end){
    assert.ok(pos+4<=end,'Truncated frame header at byte '+pos);
    const h=bytes.readUInt32BE(pos), version=(h>>>19)&3;
    const kbps=(version===3?mpeg1:mpeg2)[(h>>>12)&15];
    const hz=[44100,48000,32000][(h>>>10)&3]/[4,0,2,1][version];
    assert.ok((h>>>21)===2047 && ((h>>>17)&3)===1 && version!==1 && kbps && hz,
      'Invalid MPEG Layer III frame at byte '+pos);
    const samples=version===3?1152:576, padding=(h>>>9)&1;
    pos+=Math.floor(samples*kbps*1000/(8*hz))+padding;
    assert.ok(pos<=end,'Truncated MPEG Layer III frame '+frames);
    seconds+=samples/hz;
    frames++;
  }
  assert.ok(frames && seconds>0,'No complete audio frames');
  return {seconds,frames};
}

const {seconds,frames}=measure(audio);
assert.equal(score.sha256,createHash('sha256').update(audio).digest('hex'),'Regenerate cues for the current MP3');
// Encoded frames include encoder delay and padding removed by the decoder.
assert.ok(Number.isFinite(score.duration) && Math.abs(seconds-score.duration)<.15,'Audio and score durations differ');
for(const name of ['keys','bass','accents','melody']){
  const events=score.tracks?.[name];
  assert.ok(Array.isArray(events) && events.length,'Missing track '+name);
  let previous=0;
  for(const [i,event] of events.entries()){
    const label=name+'['+i+']';
    assert.ok(Array.isArray(event) && event.length===3,'Expected [seconds, intensity, MIDI pitch] in '+label);
    const [time,level,note]=event;
    assert.ok(Number.isInteger(note) && note>=29 && note<=90,'Invalid pitch in '+label);
    if(name==='bass')assert.ok(note<=54,'Out of bass range in '+label);
    if(name==='melody')assert.ok(note>=57,'Out of melody range in '+label);
    assert.ok(Number.isFinite(time) && time>=previous && time<=score.duration,'Invalid onset in '+label);
    assert.ok(Number.isFinite(level) && level>0 && level<=1,'Invalid intensity in '+label);
    previous=time;
  }
}
// Independently measured key attacks in this performance, from opening to coda.
const attacks=[.428,.888,1.348,1.801,2.26,14.683,32.579,98.501,128.685,196.798,274.167,276.693];
for(const at of attacks){
  assert.ok(score.tracks.keys.some(([time])=>Math.abs(time-at)<=.035),'Missing piano attack near '+at+'s');
}
// Check motion over the whole performance, including dense runs and the coda.
const motion=runInNewContext('('+read('src/music-motion.js','utf8')+')')(score);
const fps=60;
for(const [phase,voice] of ['keys','bass','accents','melody'].entries()){
  const frame=t=>motion.sample(t,voice,phase);
  const target=frame(98.501);
  let prev=frame(0),crossings=0,peak=0;
  assert.equal(prev.glow,0);
  for(let n=1;n<=Math.floor(score.duration*fps);n++){
    const curr=frame(n/fps);
    assert.ok(Math.abs(curr.pose.lean-prev.pose.lean)<.006,'Sudden tilt in '+voice);
    assert.ok(Math.abs(curr.pose.lift-prev.pose.lift)<.25,'Sudden lift in '+voice);
    assert.ok(Math.abs(curr.glow-prev.glow)<.06,'Flashing light in '+voice);
    if((prev.pose.lean<0)!==(curr.pose.lean<0))crossings++;
    peak=Math.max(peak,curr.glow);
    prev=curr;
  }
  assert.ok(crossings>145&&crossings<180,'Expected a slow sway in '+voice);
  assert.ok(peak>.65&&prev.glow===0&&prev.pose.lift===0,'Check resting pose and lights in '+voice);
  assert.deepEqual(frame(98.501),target,'Motion depends on previous playback position');
}
const web=read('dist/index.html','utf8'), offline=read('offline/index.html','utf8');
assert.ok(read('dist/'+path).equals(audio),'Built audio differs from the original');
assert.ok(web.includes('data-src="'+path+'"'),'Missing local audio URL');
assert.ok(web.includes(score.sha256) && offline.includes(score.sha256),'Built page contains stale cues');
assert.ok(!offline.includes(path),'Offline page still references the external MP3');
const embedded=offline.match(/["']data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)["']/);
assert.ok(embedded && Buffer.from(embedded[1],'base64').equals(audio),'Missing or mismatched offline audio');
console.log('Score checks passed. '+frames+' MP3 frames, '+seconds.toFixed(2)+' encoded seconds, '+attacks.length+' reference attacks.');
