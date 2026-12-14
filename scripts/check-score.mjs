// Run after node scripts/offline.mjs. No decoder, browser or network required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path, encoding) => readFileSync(new URL('../'+path,import.meta.url),encoding);
const path = 'assets/after-the-rain.mp3';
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
assert.ok(Number.isFinite(score.bpm) && score.bpm>0,'Invalid score BPM');
for(const name of ['keys','bass','drums','melody']){
  const events=score.tracks?.[name];
  assert.ok(Array.isArray(events),'Missing track '+name);
  const notes=score.notes?.[name];
  assert.ok(notes?.length && notes.length===events.length,'Missing notes in '+name);
  let previous=0;
  for(const [i,event] of events.entries()){
    const label=name+'['+i+']';
    assert.ok(Array.isArray(event) && event.length===2,'Expected [seconds, intensity] in '+label);
    const [time,level]=event;
    const note=notes[i];
    assert.ok(name==='drums'?['hat','kick','rim'].includes(note):Number.isInteger(note)&&note>=0&&note<=127,
      'Unknown note in '+label);
    assert.ok(Number.isFinite(time) && time>=previous && time<=seconds,'Invalid onset in '+label);
    assert.ok(Number.isFinite(level) && level>=0 && level<=1,'Invalid intensity in '+label);
    previous=time;
  }
}
const web=read('dist/index.html','utf8'), offline=read('offline/index.html','utf8');
assert.ok(read('dist/'+path).equals(audio),'Built audio differs from the original');
assert.ok(/["']assets\/after-the-rain\.mp3["']/.test(web),'Missing local audio URL');
assert.ok(!offline.includes(path),'Offline page still references the external MP3');
const embedded=offline.match(/["']data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)["']/);
assert.ok(embedded && Buffer.from(embedded[1],'base64').equals(audio),'Missing or mismatched offline audio');
console.log('Score checks passed. '+frames+' MP3 frames, '+seconds.toFixed(2)+' encoded seconds, '+score.bpm+' BPM.');
