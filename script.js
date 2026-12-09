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
function filterCollection(category) {
  const cards = document.querySelectorAll('.product-card');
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

function initializeProductGalleries() {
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
}

const featured = document.querySelector('.featured-track');
function initializeFeaturedCarousel() {
if (featured && featured.children.length) {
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
}

const storeUrl = 'https://chaoticallyenchanted.bigcartel.com/';
const productFeedUrl = 'https://api.bigcartel.com/chaoticallyenchanted/products.json';
const make = (tag, className, value) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value != null) node.textContent = value;
  return node;
};
const productCategory = product => {
  const slugs = (product.categories || []).map(category => category.permalink);
  if (slugs.includes('press-on-nails')) return 'nails';
  if (slugs.includes('beauty')) return 'beauty';
  return 'accessories';
};
const productLink = product => /^\/product\/[a-z0-9-]+$/.test(product.url || '') ? new URL(product.url, storeUrl).href : null;
const productImage = product => {
  const url = product.images?.[0]?.secure_url;
  return typeof url === 'string' && url.startsWith('https://assets.bigcartel.com/') ? url : null;
};
const money = amount => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
const availability = product => !Array.isArray(product.options) || !product.options.length || product.options.some(option => option.sold_out !== true);
function renderProducts(products) {
  const grid = document.querySelector('.product-grid');
  if (grid) {
    grid.replaceChildren();
    products.forEach(product => {
      const card = make('article', 'product-card');
      card.dataset.category = productCategory(product);
      const images = (product.images || []).map(image => image.secure_url).filter(url => typeof url === 'string' && url.startsWith('https://assets.bigcartel.com/'));
      const photo = make('div', images.length > 1 ? 'product-gallery' : '');
      if (images.length > 1) {
        photo.setAttribute('role', 'region');
        photo.setAttribute('aria-roledescription', 'carousel');
        photo.setAttribute('aria-label', `${product.name} photos`);
        const track = make('div', 'gallery-track');
        track.tabIndex = 0;
        track.setAttribute('aria-label', `Browse ${product.name} photos`);
        images.forEach((url, index) => {
          const image = make('img');
          image.src = url;
          image.alt = `${product.name} photo ${index + 1}`;
          image.loading = 'lazy';
          image.decoding = 'async';
          track.append(image);
        });
        const controls = make('div', 'gallery-controls');
        const previous = make('button', '', '←');
        previous.type = 'button';
        previous.dataset.direction = '-1';
        previous.setAttribute('aria-label', `Previous ${product.name} photo`);
        const next = make('button', '', '→');
        next.type = 'button';
        next.dataset.direction = '1';
        next.setAttribute('aria-label', `Next ${product.name} photo`);
        const status = make('span', 'gallery-status', `1 / ${images.length}`);
        status.setAttribute('aria-live', 'polite');
        controls.append(previous, status, next);
        photo.append(track, controls);
      } else {
        const image = make('img');
        image.src = images[0];
        image.alt = product.name;
        image.loading = 'lazy';
        image.decoding = 'async';
        photo.append(image, make('span', '', product.categories?.[0]?.name || 'Collection'));
      }
      const details = make('div');
      details.append(make('h3', '', product.name));
      if (product.description) details.append(make('p', '', product.description.replace(/<[^>]*>/g, ' ').trim()));
      const footer = make('div');
      const variedPrices = product.options?.some(option => Number(option.price) !== Number(product.price));
      footer.append(make('span', 'product-price', availability(product) ? `${variedPrices ? 'From ' : ''}${money(product.price)}` : 'Sold out'));
      const link = make('a', '', 'View listing ↗');
      link.href = productLink(product);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      footer.append(link);
      details.append(footer);
      card.append(photo, details);
      grid.append(card);
    });
    filterCollection('all');
    initializeProductGalleries();
    document.querySelector('.shop-collection-note').textContent = 'Products, prices and availability come directly from our Big Cartel store. Select a piece to purchase there.';
  }
  if (featured) {
    featured.replaceChildren();
    const chosen = products.filter(product => availability(product) && productImage(product)).slice(0, 6);
    chosen.forEach(product => {
      const card = make('article', 'featured-card');
      const image = make('img');
      image.src = productImage(product);
      image.alt = product.name;
      image.loading = 'lazy';
      const link = make('a', '', 'View listing ↗');
      link.href = productLink(product);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      card.append(image, make('h3', '', product.name), link);
      featured.append(card);
    });
    document.querySelector('.featured-section .collection-note').textContent = 'A glimpse of what’s in the official store right now.';
    document.querySelector('.featured-controls').hidden = chosen.length === 0;
    initializeFeaturedCarousel();
  }
}
function showStoreFallback() {
  const grid = document.querySelector('.product-grid');
  if (grid) {
    grid.replaceChildren();
    const message = make('p', 'empty-state', 'The collection is available at our official store.');
    const link = make('a', '', 'Browse the official store ↗');
    link.href = storeUrl;
    message.append(' ', link);
    grid.append(message);
    document.querySelector('#product-count').textContent = 'Visit our official store';
    document.querySelector('.collection-controls').hidden = true;
  }
  if (featured) {
    featured.replaceChildren();
    const link = make('a', 'featured-store-fallback', 'Browse the official store ↗');
    link.href = storeUrl;
    featured.append(link);
    document.querySelector('.featured-controls').hidden = true;
  }
}
if (document.querySelector('.product-grid') || featured) {
  fetch(productFeedUrl, { credentials: 'omit' })
    .then(response => { if (!response.ok) throw new Error('Product feed unavailable'); return response.json(); })
    .then(data => {
      if (!Array.isArray(data)) throw new Error('Invalid product feed');
      const products = data.filter(product => product.status === 'active' && !product.has_password_protection && productLink(product) && productImage(product) && Number.isFinite(Number(product.price)) && product.name);
      if (!products.length) throw new Error('No public products');
      renderProducts(products);
    })
    .catch(showStoreFallback);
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
