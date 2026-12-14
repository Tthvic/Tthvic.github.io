// Resolve a pose directly from the recording time. Reading a different part of
// the song or returning from a background tab needs no accumulated frame state.
function pianoMotion(score){
  const {PI,sin,cos,min,max,exp}=Math;
  const clamp=x=>min(1,max(0,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const {keys}=score.tracks;
  const first=keys[0][0], last=keys.at(-1)[0];
  const beats=[first];
  let period=.45, cursor=0;
  // Follow the pianist's tempo. Pass over subdivisions and hold the pulse
  // through missing beats rather than initiating a gesture with every note.
  while(beats.at(-1)<score.duration+2.5){
    const expected=beats.at(-1)+period;
    while(cursor+1<keys.length&&keys[cursor+1][0]<=expected)cursor++;
    const behind=keys[cursor][0]-expected;
    const ahead=(keys[cursor+1]?.[0]??Infinity)-expected;
    const nearest=ahead < -behind ? ahead : behind;
    const delta=Math.abs(nearest)<.12?nearest:0;
    beats.push(expected+.44*delta);
    period=min(.47,max(.41,period+.083*delta));
  }
  function pulse(t){
    let lo=0,hi=beats.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(beats[mid]<=t)lo=mid;else hi=mid;
    }
    const bar=lo-lo%4;
    return bar+4*(t-beats[bar])/(beats[bar+4]-beats[bar]);
  }
  function after(events,t){
    let lo=0,hi=events.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(events[mid][0]<=t)lo=mid+1;else hi=mid;
    }
    return lo;
  }
  // A broad, symmetric window gives the body time to anticipate a phrase.
  // A separate, causal fade lights the keys and the pool of light above them.
  function dynamics(events,t,keyboard){
    let power=0,light=0,pitch=0,previous=-1;
    const chord=keyboard?new Float32Array(12):null;
    for(let i=after(events,t-1.35);i<events.length;i++){
      const [at,level,note]=events[i],age=t-at;
      if(age < -1.35)break;
      const weight=level*level*(.5+.5*cos(PI*age/1.35));
      const glow=age>0?level*ease(age/.16)*ease(1-age/1.05):0;
      if(chord){
        const key=note%12;
        chord[key]=max(chord[key],level*ease(age/.07)*ease(1-age/.5));
      }
      if(at===previous)continue;
      previous=at;
      power+=weight;
      pitch+=weight*note;
      light+=glow;
    }
    return {energy:1-exp(-power*.74),light:1-exp(-light*1.15),pitch:(pitch+3)/(.05+power),chord};
  }
  function sample(t,voice,phase){
    const {energy,light,pitch,chord}=dynamics(score.tracks[voice],t,voice==='keys');
    const beat=pulse(t);
    const fade=ease((t-first)/1.25)*ease((last+1.9-t)/1.9);
    const arc=PI/4*beat-phase*.32;
    const weight=fade*(.34+.66*energy);
    const swing=sin(arc)*weight;
    const rise=(.5-.5*cos(2*arc-.6))*weight;
    const direction=phase%2===0?1:-1;
    const pose={
      gx:direction*.24+sin(arc+.35)*weight*.23,
      gy:.09+rise*(phase===3?-.23:.16),joy:.86,
      lean:swing*[.09,.12,.1,.13][phase],
      flex:(rise-.5*weight)*.036,
      lift:rise*[3.2,4.8,3.8,5.4][phase],
      accent:.26*weight+.18*sin(arc-.45)*weight,
      shut:0
    };
    // A single soft highlight travels across the group over two sways.
    const focus=(.5+.5*cos(PI*beat/8-phase*PI/2))**3;
    return {pose,swing,rise,light,pitch,chord,glow:fade*(.23+.28*light+.45*focus)};
  }
  return {sample,nextNote:t=>keys[after(keys,t)]?.[0]};
}
