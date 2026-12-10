// Shared page setup: offline support (sw.js) and tap-to-zoom on ticket photos.
export function setup() {
  navigator.serviceWorker?.register('sw.js');
  const css = document.createElement('style');
  css.textContent = 'img.zoom{position:fixed!important;inset:0;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;' +
    'object-fit:contain;background:rgba(0,0,0,.92);border-radius:0;z-index:99;cursor:zoom-out}' +
    '.photo,#img,#ticket img{cursor:zoom-in}';
  document.head.append(css);
  addEventListener('click', e => { if (e.target.matches('img.photo, #img, #ticket img')) e.target.classList.toggle('zoom'); });
}
