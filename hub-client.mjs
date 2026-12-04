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
function renderEvents(events) {
  const list = document.querySelector('#events-list');
  list.replaceChildren();
  if (!events.length) { list.append(text('p', 'No upcoming events have been announced.', 'empty-state')); return; }
  events.forEach(event => {
    const card = text('article', '', 'entry-card');
    card.append(text('p', [event.date, event.time].filter(Boolean).join(' · '), 'entry-meta'), text('h3', event.title || 'Upcoming event'), text('p', event.venue || ''), text('p', event.description || ''));
    const url = safeUrl(event.url);
    if (url) { const link = text('a', 'Event details ↗'); link.href = url; card.append(link); }
    list.append(card);
  });
}
function renderTestimonials(testimonials) {
  const list = document.querySelector('#testimonials-list');
  list.replaceChildren();
  if (!testimonials.length) { list.append(text('p', 'Customer stories are coming soon.', 'empty-state')); return; }
  testimonials.forEach(item => {
    const card = text('blockquote', '', 'entry-card');
    card.append(text('p', item.text || ''), text('cite', item.name || 'Customer'));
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
