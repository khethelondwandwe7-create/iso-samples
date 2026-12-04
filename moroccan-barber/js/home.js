import { BARBERS } from './config.js';
import { load, subscribe, barberStatus, waiting, queueEta, clock } from './store.js';
import { $, $$, reveals, stickyNav, demoDock } from './ui.js';
import { wireBookButtons } from './booking.js';

stickyNav(); reveals(); demoDock(); wireBookButtons();
// let the headline paint first, then build the 3D pole
setTimeout(() => import('./three-objects.js').then(m => m.mountPole($('#pole'))).catch(() => $('.pole-stage')?.classList.add('no3d')), 250);

const counters = new Map();
function count(el, to) {
  const from = counters.get(el) ?? 0; counters.set(el, to);
  if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to; return; }
  const t0 = performance.now();
  const f = now => { const k = Math.min(1, (now - t0) / 900); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

export function paintStatuses(st) {
  let free = 0;
  for (const b of BARBERS) {
    const s = barberStatus(st, b);
    if (s.state === 'free') free++;
    $$(`[data-status="${b.id}"]`).forEach(p => { p.className = 'pill ' + s.state; p.innerHTML = `<i></i>${s.label}`; });
  }
  return free;
}

function paint() {
  const st = load();
  const free = paintStatuses(st);
  const q = waiting(st);
  const eta = queueEta(st, { id: 'zzz', barberId: 'any', joinedAt: 1e9 }).eta;
  const set = (k, v) => $$(`[data-live="${k}"]`).forEach(el => typeof v === 'number' ? count(el, v) : (el.textContent = v));
  set('free', free); set('queue', q.length); set('wait', eta);
  set('wait2', eta ? `~${eta} min` : 'Straight in');
  set('nexttoken', `A-${String((st.seq.A || 0) + 1).padStart(2, '0')}`);
  const { dow } = clock();
  $$('.hours li').forEach(li => li.classList.toggle('today', +li.dataset.day === dow));
}
paint(); subscribe(paint); setInterval(paint, 30000);

const bar = $('.mbar');
if (bar) addEventListener('scroll', () => bar.classList.toggle('show', scrollY > innerHeight * .6), { passive: true });
