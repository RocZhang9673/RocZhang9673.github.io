// The comments run on Disqus, as on the current blog. Disqus is heavy and comes from another site,
// so nothing is asked of it until the reader is close to the end of the page.
const box = document.getElementById('disqus_thread'), note = box.previousElementSibling, dark = matchMedia('(prefers-color-scheme: dark)');
let slow;

function config() {
  const { url, id, title } = box.dataset;
  this.page.url = url; this.page.identifier = id; this.page.title = title;
  this.language = 'en';
  this.callbacks.onReady = [() => { clearTimeout(slow); note.hidden = true; }];
}
function lost() {
  clearTimeout(slow);
  const again = Object.assign(document.createElement('button'), { className: 'btn', type: 'button', textContent: 'Try again' });
  again.addEventListener('click', load);
  note.replaceChildren('The comments did not load. They run on Disqus, which some networks block.', again);
}
function load() {
  note.replaceChildren('Loading the comments');
  window.disqus_config = config;
  const s = Object.assign(document.createElement('script'), { src: `https://${box.dataset.site}.disqus.com/embed.js`, onerror: () => { s.remove(); lost(); } });
  s.dataset.timestamp = Date.now();
  document.head.append(s);
  slow = setTimeout(lost, 15000); // a blocked address often never answers
}
new IntersectionObserver((seen, watch) => { if (seen.some(s => s.isIntersecting)) { watch.disconnect(); load(); } }, { rootMargin: '600px 0px' }).observe(box.parentElement);
// It chooses its colours once, so it has to start over when the page turns dark or light.
dark.addEventListener('change', () => window.DISQUS?.reset({ reload: true, config }));
