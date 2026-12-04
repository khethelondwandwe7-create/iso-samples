// Shared bits for every page: scroll reveals, sticky nav, toasts, the demo
// switcher used during the pitch, and small helpers.
import { resetDemo } from './store.js';

export const ROOT = new URL('../', import.meta.url).href;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function reveals(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv:not(.in)', root).forEach(el => io.observe(el));
}

export function stickyNav() {
  const nav = $('.nav'); if (!nav) return;
  const f = () => nav.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', f, { passive: true }); f();
}

let host;
export function toast(msg, ms = 3200) {
  host ??= Object.assign(document.body.appendChild(document.createElement('div')), { className: 'toast-host' });
  const t = host.appendChild(Object.assign(document.createElement('div'), { className: 'toast', textContent: msg }));
  setTimeout(() => { t.style.transition = '.4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 400); }, ms);
}

export function demoDock() {
  if (new URLSearchParams(location.search).has('clean')) return;
  const d = document.createElement('nav');
  d.className = 'demo-dock'; d.setAttribute('aria-label', 'Demo screens');
  const link = (href, label, note) => `<li><a href="${ROOT}${href}">${label}<small>${note}</small></a></li>`;
  d.innerHTML = `<button type="button" aria-expanded="false">Demo screens</button><ul>
    ${link('index.html', 'Public website', 'clients')}
    ${link('barbers/thabo.html', 'A barber\'s page', 'Google')}
    ${link('queue.html', 'Walk-in queue', 'QR')}
    ${link('tv.html', 'TV board', 'in shop')}
    ${link('app.html', 'Barber app', 'phones')}
    ${link('owner.html', 'Owner screen', 'عربي')}
    <hr><li><button type="button" data-reset>Reset demo data<small style="color:rgba(245,236,221,.45)">↺</small></button></li></ul>`;
  document.body.appendChild(d);
  const btn = d.querySelector('button');
  btn.onclick = () => { const o = d.classList.toggle('open'); btn.setAttribute('aria-expanded', o); };
  d.querySelector('[data-reset]').onclick = () => { resetDemo(); toast('Demo data reset'); d.classList.remove('open'); };
  document.addEventListener('click', e => { if (!d.contains(e.target)) d.classList.remove('open'); });
}

export const waLink = (phoneIntl, text) => `https://wa.me/${phoneIntl || ''}?text=${encodeURIComponent(text)}`;

export const ICON = {
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M12 1.5l2.6 3.2 4-.8.8 4 3.1 2.6-3.1 2.6-.8 4-4-.8L12 22.5l-2.6-3.2-4 .8-.8-4L1.5 12l3.1-2.6.8-4 4 .8z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm0-21.6A11.8 11.8 0 0 0 1.9 18L.2 24l6.2-1.6A11.8 11.8 0 1 0 12 .2z"/></svg>',
  pin: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  scissors: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
};
