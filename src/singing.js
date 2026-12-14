// Broad vowel shapes timed to the piano arrangement of Qing Tian. Times are
// in seconds on the local recording. The rests intentionally skip piano fills.
function singing(score){
  const {min,max}=Math, unit=v=>min(1,max(0,v));
  const ease=v=>{ v=unit(v); return v*v*(3-2*v) };
  const mix=(a,b,v)=>a+(b-a)*v;
  // Aperture, lip rounding, lateral stretch. A dot is a lip closure.
  const shapes={
    '.':[0,0,0], a:[.88,.04,.48], e:[.56,.05,.58], i:[.27,0,.82],
    o:[.71,.85,.02], u:[.34,.92,0], n:[.18,.16,.09], v:[.41,.24,.24]
  };
  const frames=[];
  function pose(t,key,gain=1){
    const [open,round,wide]=shapes[key];
    frames.push([t,open*gain,round,wide]);
  }
  // Each group describes a connected vocal gesture. An offset can be a
  // held vowel or a quick consonant. Repeated sections share articulation.
  function line(start,end,keys,offsets,strength=1){
    const length=end-start;
    if(keys.length!==offsets.length||start<frames.at(-1)?.[0]||offsets.at(-1)>=length)
      throw new Error('Invalid singing phrase at '+start);
    pose(start,'.');
    for(let i=0;i<keys.length;i++){
      const key=keys[i], at=start+offsets[i], next=start+(offsets[i+1]??length);
      const gap=next-at;
      const attack=min(.125,gap*.39);
      pose(at+attack,key,strength);
      if(gap>.39){
        // Relax into a held note. Narrow slightly before another syllable.
        const release=i===keys.length-1?min(.29,gap*.42):.16;
        pose(next-release,key,strength*.89);
        if(i<keys.length-1&&keys[i+1]!=='.')pose(next-.024,key,strength*.56);
      }
    }
    pose(end,'.');
  }
  // First verse, including the short solfège passage.
  line(29.09,31.61,'uievua',[0,.44,.88,1.29,1.62,1.82],.83);
  line(32.57,35.27,'ouuaieo',[0,.44,.87,1.32,1.72,2.02,2.39],.78);
  line(36.11,38.71,'oeviu',[0,.43,.86,1.32,1.78],.84);
  line(39.62,42.44,'uieiaoea',[0,.43,.87,1.29,1.72,2.01,2.29,2.58],.88);
  line(42.64,45.46,'eooioia',[0,.46,.88,1.28,1.73,2.15,2.56],.81);
  line(45.62,49.11,'oaiviiavia',[0,.21,.45,.9,1.32,1.74,2.13,2.37,2.64,3.04],.8);
  line(49.48,52.56,'uievaveo',[0,.43,.86,1.28,1.72,2.15,2.55,2.9],.84);
  line(52.87,55.86,'oaiaaeio',[0,.42,.81,1.16,1.46,1.82,2.17,2.52],.88);

  function bridge(b){
    const [a,c,d,e,f,g,h,i,j,finish]=b;
    line(a,c-.05,'eioeave',[0,.24,.47,.68,.91,1.28,1.67],.81);
    line(c,d-.05,'aoeave',[0,.22,.43,.69,.93,1.26],.84);
    line(d,e-.05,'oieaie',[0,.22,.42,.66,.89,1.23],.79);
    line(e,f-.04,'oe.aie',[0,.23,.44,.67,.91,1.24],.84);
    line(f,g-.04,'iieue',[0,.23,.46,.72,1.24],.87);
    line(g,h-.67,'oaaie',[0,.41,.81,1.07,1.34],.9);
    line(h,i-.68,'.eaoiueiouo',[0,.21,.43,.86,1.31,1.73,2.14,2.57,3.04,3.8,4.31],.85);
    line(i,j-.04,'oaauie',[0,.22,.45,.69,.91,1.21],.8);
    line(j,finish,'ieeiaia',[0,.4,.84,1.26,1.71,2.12,2.96],.89);
  }
  bridge([56.06,58.20,59.91,61.59,63.40,65.08,69.11,75.16,76.9,81.92]);

  function chorus([a,b,c,d,e,f,g,h,end]){
    line(a,b-.35,'uaeveoioiu',[0,.23,.87,1.72,2.59,3.02,3.46,3.9,4.32,4.73]);
    line(b,c-1.08,'a.e.iueeaao.ie',[0,.4,.79,1.07,1.29,1.71,2.13,2.56,3.42,3.87,4.28,4.72,5.16,5.6]);
    line(c,d-.47,'aioouoaiee',[0,.42,.86,1.74,2.58,3.02,3.46,3.89,4.34,4.79]);
    line(d,e-.48,'eoaieaeaueo.aie',[0,.43,.84,1.26,1.73,2.14,2.57,3.01,3.45,3.88,4.31,4.76,5.08,5.49,5.94],.94);
    line(e,f-.43,'oeoeoueaiu',[0,.44,.87,1.73,2.59,3.03,3.46,3.89,4.31,4.72]);
    line(f,g-.91,'a.ieeiaiuoae',[0,.44,.88,1.32,1.74,2.17,2.6,3.0,3.43,3.86,4.74,5.58]);
    line(g,h-.5,'aouioeaaie',[0,.42,.85,1.72,2.56,3.02,3.43,3.86,4.3,4.73],.97);
    line(h,end,'auieouiaio.a.a',[0,.44,.88,1.32,1.73,2.14,2.57,3.02,3.47,3.9,4.42,4.78,5.63,6.01],.95);
  }
  chorus([83.89,89.47,97.65,104.12,111.59,117.15,125.24,131.59,138.96]);
  // The second verse enters after the instrumental break.
  bridge([152.71,154.84,156.53,158.26,159.99,161.74,165.76,171.91,173.38,178.42]);
  chorus([180.41,186.01,194.21,200.63,208.25,214.31,222.14,228.66,235.95]);
  // Shorter, more connected gestures in the double-time ending.
  const coda=[236.34,239.89,243.35,246.84,250.26,253.8,257.1,260.49,263.94];
  ['uaeeoioiu','aeuieaoie','aioouaiev','eoaeauo.ie','oeoeoaiu','aeiaiuoae','aouioeaie','auioaio.a'].forEach((keys,i)=>{
    const start=coda[i],end=coda[i+1]-.11;
    line(start,end,keys,Array.from(keys,(_,j)=>(end-start)*j/(keys.length+.48)),.73);
  });

  // Smooth over neighbouring mouth poses, always sampled from media time.
  // Consonants can close the lips without snapping between vowel outlines.
  const atRest={open:0,round:0,wide:0,energy:0};
  return t=>{
    if(t<frames[0][0]||t>=frames.at(-1)[0]||t>=score.duration||
       (t>=138.96&&t<152.71))return atRest;
    let lo=0,hi=frames.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(frames[mid][0]<=t)lo=mid;else hi=mid;
    }
    let open=0,round=0,wide=0;
    for(let i=-4;i<=4;i++){
      const p=t+i*.024;
      let k=lo;
      while(k>0&&frames[k][0]>p)k--;
      while(k<frames.length-2&&frames[k+1][0]<=p)k++;
      const a=frames[k],b=frames[k+1],u=ease((p-a[0])/(b[0]-a[0]));
      const weight=(5-Math.abs(i))/25;
      open+=weight*mix(a[1],b[1],u);
      round+=weight*mix(a[2],b[2],u);
      wide+=weight*mix(a[3],b[3],u);
    }
    const energy=ease((t-29.09)/.74)*ease((138.96-t)/.8)+
      ease((t-152.71)/.72)*ease((263.83-t)/.94);
    return {open,round,wide,energy};
  };
}
