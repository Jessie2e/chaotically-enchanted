const nav = document.querySelector('.site-header nav');
const navControl = document.querySelector('.nav-next');
const navAtEnd = () => nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 4;
navControl.addEventListener('click', () => nav.scrollBy({ left: navAtEnd() ? -220 : 220, behavior: 'smooth' }));
nav.addEventListener('scroll', () => {
  const atEnd = navAtEnd();
  navControl.textContent = atEnd ? '‹' : '›';
  navControl.setAttribute('aria-label', atEnd ? 'Show previous navigation links' : 'Show more navigation links');
}, { passive: true });

const filters = document.querySelectorAll('[data-filter]');
const cards = document.querySelectorAll('.product-card');
function filterCollection(category) {
  if (!cards.length) return;
  let count = 0;
  cards.forEach(card => {
    card.hidden = category !== 'all' && card.dataset.category !== category;
    if (!card.hidden) count++;
  });
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
  document.querySelector('#product-count').textContent = `${count} ${count === 1 ? 'piece' : 'pieces'} to explore`;
}
filters.forEach(button => button.addEventListener('click', () => filterCollection(button.dataset.filter)));

document.querySelectorAll('.product-gallery').forEach(gallery => {
  const track = gallery.querySelector('.gallery-track');
  const slides = track.querySelectorAll('img');
  const status = gallery.querySelector('.gallery-status');
  const index = () => Math.round(track.scrollLeft / track.clientWidth) || 0;
  function move(direction) {
    const next = (index() + direction + slides.length) % slides.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: 'instant' });
  }
  gallery.querySelectorAll('button').forEach(button => button.addEventListener('click', () => move(Number(button.dataset.direction))));
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
  track.addEventListener('scroll', () => { status.textContent = `${index() + 1} / ${slides.length}`; }, { passive: true });
});

const featured = document.querySelector('.featured-track');
if (featured) {
  const slides = [...featured.children];
  const pause = document.querySelector('#featured-pause');
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let stopped = prefersReducedMotion.matches;
  let programmatic = false;
  const status = document.querySelector('#featured-status');
  function goTo(index) {
    current = (index + slides.length) % slides.length;
    programmatic = true;
    featured.scrollTo({ left: slides[current].offsetLeft - slides[0].offsetLeft, behavior: current === 0 || prefersReducedMotion.matches ? 'instant' : 'smooth' });
    status.textContent = `${current + 1} of ${slides.length}`;
    setTimeout(() => { programmatic = false; }, 550);
  }
  document.querySelectorAll('.featured-controls [data-step]').forEach(button => button.addEventListener('click', () => goTo(current + Number(button.dataset.step))));
  pause.addEventListener('click', () => {
    stopped = !stopped;
    pause.textContent = stopped ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed', String(stopped));
  });
  if (stopped) { pause.textContent = 'Play'; pause.setAttribute('aria-pressed', 'true'); }
  prefersReducedMotion.addEventListener('change', event => {
    if (event.matches) { stopped = true; pause.textContent = 'Play'; pause.setAttribute('aria-pressed', 'true'); }
  });
  featured.addEventListener('scroll', () => {
    if (programmatic) return;
    const step = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
    current = Math.min(slides.length - 1, Math.max(0, Math.round(featured.scrollLeft / step)));
    status.textContent = `${current + 1} of ${slides.length}`;
  }, { passive: true });
  featured.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); goTo(current + (event.key === 'ArrowRight' ? 1 : -1)); }
  });
  setInterval(() => {
    if (!stopped && !featured.matches(':hover') && !featured.contains(document.activeElement) && !document.hidden) goTo(current + 1);
  }, 4500);
}

const socialLinks = document.querySelector('#social-links');
if (socialLinks) {
  const safeUrl = value => { try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; } catch { return null; } };
  const el = (tag, value) => { const node = document.createElement(tag); node.textContent = value; return node; };
  fetch(window.CE_SITE_CONFIG?.socialContentUrl || 'data/site-content.json').then(response => response.json()).then(content => {
    (Array.isArray(content.socialLinks) ? content.socialLinks : []).forEach(item => {
      const url = safeUrl(item.url); if (!url || !item.label) return;
      const link = el('a', ''); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      if (item.icon === 'instagram') {
        link.className = 'social-instagram';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
        svg.innerHTML = '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>';
        link.append(svg, el('span', item.label));
      } else link.textContent = item.label + ' ↗';
      socialLinks.append(link);
    });
    const posts = document.querySelector('#social-posts');
    (Array.isArray(content.socialPosts) ? content.socialPosts : []).filter(item => item.approved === true).forEach(item => {
      const card = el('article', ''); card.className = 'entry-card'; card.append(el('h3', item.title || 'From our community'), el('p', item.summary || ''));
      const url = safeUrl(item.url); if (url) { const link = el('a', 'View post ↗'); link.href = url; card.append(link); }
      posts.append(card);
    });
  }).catch(() => {});
}
