// Test lip articulation against this recording, including instrumental bars.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const score=JSON.parse(read('score.json'));
const sample=runInNewContext('('+read('singing.js')+')')(score);
const anchors=[29.09,32.57,36.11,56.06,83.89,111.59,152.71,180.41,208.25,236.34,260.49];
const poses=anchors.map(t=>sample(t+.15));
for(const [i,t] of anchors.entries()){
  assert.ok(score.tracks.keys.some(([s])=>Math.abs(t-s)<.04),'Lost piano alignment at '+t);
  assert.ok(poses[i].open>.17,'Missed phrase at '+t);
}
assert.ok(sample(29.26).round>.7&&sample(29.68).wide>.6,'Mouth shape stuck');
assert.ok(sample(31.04).open>.6&&sample(31.98).open===0,'First release');
assert.ok(sample(263.42).open>.4&&sample(263.95).open===0,'Last release');
const still=sample(0);
for(const [start,end] of [[0,29.08],[138.96,152.70],[263.94,score.duration]]){
  for(let t=start;t<end;t+=1/60)assert.deepEqual(sample(t),still,'Instrumental motion at '+t);
}
let prev=still,breaths=0;
for(let i=1;i<=Math.ceil(score.duration*60);i++){
  const pose=sample(i/60);
  for(const [key,limit] of Object.entries({open:.12,round:.18,wide:.16,energy:.04})){
    assert.ok(pose[key]>=0&&pose[key]<=1,'Invalid '+key+' at '+i/60);
    assert.ok(Math.abs(pose[key]-prev[key])<limit,'Sudden '+key+' at '+i/60);
  }
  if(pose.open<.02&&prev.open>=.02)breaths++;
  prev=pose;
}
assert.ok(breaths>35&&breaths<80,'Unexpected breath rate');
assert.deepEqual(anchors.map(t=>sample(t+.15)),poses,'Pose depends on seek history');
console.log('Singing checks passed. '+anchors.length+' entrances, '+breaths+' releases, 3 instrumental rests.');
