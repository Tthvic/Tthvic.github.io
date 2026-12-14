// Choose a different light on each visit, while keeping the water interactive.
(() => {
  const photo=document.querySelector('footer img.lake');
  const scenes=[['morning',photo.src],['sunset',photo.dataset.duskSrc],['night',photo.dataset.nightSrc]];
  const key='jiasen-lake-view';
  let last;
  try{last=localStorage.getItem(key)}catch{}
  const choices=scenes.filter(([id])=>id!==last);
  const [id,src]=choices[Math.floor(Math.random()*choices.length)];
  photo.parentElement.dataset.lake=id;
  if(id!=='morning'){
    photo.addEventListener('error',()=>{
      photo.parentElement.dataset.lake='morning';
      photo.src=scenes[0][1];
    },{once:true});
    photo.src=src;
  }
  try{localStorage.setItem(key,id)}catch{}
})();
