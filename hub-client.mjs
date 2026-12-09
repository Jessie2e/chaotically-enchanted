import { mountInquiryForm, mountTestimonialForm, readEvents, readTestimonials } from './hub/hub-forms.mjs';

const endpoint = '/api/hub';
const text = (tag, value, className) => {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
};
const safeUrl = value => {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
  catch { return null; }
};
const eventDate = value => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
};
const eventTime = value => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value || '');
  if (!match) return value || '';
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2000, 0, 1, Number(match[1]), Number(match[2]))));
};
function renderEvents(events) {
  const list = document.querySelector('#events-list');
  list.replaceChildren();
  if (!events.length) { list.append(text('p', 'Check back for our next market date.', 'empty-state')); return; }
  events.forEach(event => {
    const card = text('article', '', 'event-card');
    const date = eventDate(event.date);
    const dateBlock = text('div', '', 'event-date');
    const dateLabel = text('time', '', 'event-date-label');
    if (date) {
      dateLabel.dateTime = event.date;
      dateLabel.append(
        text('span', new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(date), 'event-month'),
        text('span', new Intl.DateTimeFormat('en-US', { day: '2-digit', timeZone: 'UTC' }).format(date), 'event-day'),
        text('span', new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'UTC' }).format(date), 'event-year')
      );
    } else dateLabel.textContent = event.date || '';
    dateBlock.append(dateLabel);
    const content = text('div', '', 'event-content');
    if (event.time) content.append(text('p', eventTime(event.time), 'event-time'));
    content.append(text('h3', event.title || 'Upcoming event'));
    if (event.venue) content.append(text('p', event.venue, 'event-venue'));
    if (event.description) content.append(text('p', event.description, 'event-description'));
    const url = safeUrl(event.url);
    if (url) { const link = text('a', 'Event details'); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; content.append(link); }
    card.append(dateBlock, content);
    list.append(card);
  });
}
function renderTestimonials(testimonials) {
  const list = document.querySelector('#testimonials-list');
  list.replaceChildren();
  if (!testimonials.length) { list.append(text('p', 'Your story could be the first one shared here.', 'empty-state')); return; }
  testimonials.forEach(item => {
    const card = text('blockquote', '', 'testimonial-card');
    const rating = Number(item.rating);
    if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
      const stars = text('span', '★'.repeat(rating), 'testimonial-stars');
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', `${rating} out of 5 stars`);
      card.append(stars);
    }
    card.append(text('p', item.text || '', 'testimonial-quote'), text('cite', item.name || 'Customer', 'testimonial-name'));
    if (item.source) card.append(text('span', item.source, 'testimonial-source'));
    list.append(card);
  });
}
async function connectHub() {
  try {
    const [profileResponse, events, testimonials] = await Promise.all([fetch('./hub/hub-profile.json'), readEvents(endpoint), readTestimonials(endpoint)]);
    if (!profileResponse.ok) throw new Error('Profile unavailable');
    const profile = await profileResponse.json();
    if (profile.modules.reservations !== false) throw new Error('Unexpected reservation setting');
    renderEvents(events);
    renderTestimonials(testimonials);
    mountInquiryForm(document.querySelector('#inquiry-form'), profile, endpoint);
    mountTestimonialForm(document.querySelector('#testimonial-form'), profile, endpoint);
  } catch {
    // A static preview has no secret-backed server route. Keep forms closed until configured.
  }
}
connectHub();
