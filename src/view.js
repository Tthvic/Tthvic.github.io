const backTop = document.querySelector('.back-top');
function updateBackTop() {
  backTop.hidden = document.querySelector('footer').offsetTop < 2 * window.innerHeight;
}
updateBackTop();
window.addEventListener('resize', updateBackTop);
if ('ResizeObserver' in window) new ResizeObserver(updateBackTop).observe(document.body);

const viewer = document.querySelector('#viewer');
const big = viewer.querySelector('img');
const box = viewer.querySelector('.figure-area');
if (typeof viewer.showModal === 'function') {
  for (const figure of document.querySelectorAll('.figure')) {
    figure.setAttribute('aria-haspopup','dialog');
    figure.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      big.classList.remove('large');
      big.src = figure.href;
      big.alt = figure.querySelector('img').alt;
      viewer.querySelector('#figure-label').textContent = figure.closest('article').querySelector('h3').textContent;
      viewer.showModal();
      box.scrollTo(0,0);
    });
  }
  viewer.querySelector('button').onclick = () => viewer.close();
  viewer.onclick = event => { if (event.target === viewer) viewer.close() };
  big.onclick = event => {
    const rect = big.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const zoom = big.classList.toggle('large');
    box.scrollTo(zoom ? big.width*x - box.clientWidth/2 : 0, zoom ? big.height*y - box.clientHeight/2 : 0);
  };
}
