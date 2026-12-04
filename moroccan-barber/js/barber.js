import { barberById } from './config.js';
import { load, subscribe, barberStatus, nextOpening, dayLabel, hhmm, clock } from './store.js';
import { $, $$, reveals, stickyNav, demoDock } from './ui.js';
import { wireBookButtons } from './booking.js';

stickyNav(); reveals(); demoDock(); wireBookButtons();
const b = barberById(document.body.dataset.barber);

function paint() {
  const st = load();
  const s = barberStatus(st, b);
  $$(`[data-status="${b.id}"]`).forEach(p => { p.className = 'pill ' + s.state; p.innerHTML = `<i></i>${s.label}`; });
  const n = nextOpening(st, b.id);
  $('[data-next]').textContent = n ? `${dayLabel(n.date)} at ${hhmm(n.time)}` : 'Fully booked this week';
  const { dow } = clock();
  $$('.days span').forEach(d => d.classList.toggle('today', +d.dataset.day === dow));
}
paint(); subscribe(paint); setInterval(paint, 30000);

const bar = $('.mbar');
if (bar) addEventListener('scroll', () => bar.classList.toggle('show', scrollY > 300), { passive: true });
