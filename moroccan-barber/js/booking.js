// The booking sheet: barber → service → time → details → brass token.
import { BARBERS, SERVICES, SHOP, photo, priceLabel, barberById, serviceById } from './config.js';
import { load, clock, addDays, dowOf, dayLabel, hhmm, slotsFor, anySlots, barberStatus, addBooking, worksAt } from './store.js';
import { $, $$, esc, ICON, ROOT, waLink } from './ui.js';

const ME = 'mb-me';
let el, S, coin;

const STEPS = ['barber', 'service', 'time', 'details', 'done'];
const TITLES = { barber: 'Choose your barber', service: 'What are we doing?', time: 'Pick a time', details: 'Your details', done: 'You\'re booked' };

function build() {
  el = document.createElement('div');
  el.className = 'bk';
  el.innerHTML = `<div class="bk-scrim" data-close></div>
  <section class="bk-sheet" role="dialog" aria-modal="true" aria-labelledby="bk-title">
    <div class="bk-grab" aria-hidden="true"></div>
    <header class="bk-head">
      <button class="bk-icon" data-back aria-label="Back">${ICON.back}</button>
      <div><div class="bk-steps" aria-hidden="true">${STEPS.slice(0, 4).map(() => '<i></i>').join('')}</div><h2 id="bk-title"></h2></div>
      <button class="bk-icon" data-close aria-label="Close">${ICON.close}</button>
    </header>
    <div class="bk-body"></div>
    <footer class="bk-foot"></footer>
  </section>`;
  document.body.appendChild(el);
  $$('[data-close]', el).forEach(b => b.onclick = close);
  $('[data-back]', el).onclick = back;
  addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('open')) close(); });
}

export function openBooking(opts = {}) {
  if (!el) build();
  const me = JSON.parse(localStorage.getItem(ME) || '{}');
  S = { barberId: opts.barberId || null, serviceId: opts.serviceId || null, date: null, time: null, name: me.name || '', phone: me.phone || '', fixed: !!opts.barberId };
  S.step = S.barberId ? 'service' : 'barber';
  el.classList.add('open');
  document.documentElement.style.overflow = 'hidden';
  render();
}

function close() {
  el.classList.remove('open');
  document.documentElement.style.overflow = '';
}

function back() {
  const order = S.fixed ? STEPS.slice(1) : STEPS;
  const i = order.indexOf(S.step);
  if (i <= 0 || S.step === 'done') return close();
  go(order[i - 1], -1);
}

function go(step, dir = 1) {
  S.step = step;
  const body = $('.bk-body', el);
  body.style.setProperty('--dir', dir);
  body.classList.remove('slide'); void body.offsetWidth; body.classList.add('slide');
  render();
}

function render() {
  const st = load();
  $('#bk-title', el).textContent = S.step === 'service' && S.fixed ? `Book with ${barberById(S.barberId).name}` : TITLES[S.step];
  const idx = STEPS.indexOf(S.step);
  $$('.bk-steps i', el).forEach((d, i) => d.classList.toggle('on', i <= idx));
  $('.bk-steps', el).style.visibility = S.step === 'done' ? 'hidden' : '';
  $('[data-back]', el).style.visibility = (S.step === 'done' || (S.step === 'barber') || (S.fixed && S.step === 'service')) ? 'hidden' : '';
  el.dataset.step = S.step;
  const body = $('.bk-body', el), foot = $('.bk-foot', el);
  foot.innerHTML = '';
  body.scrollTop = 0;

  if (S.step === 'barber') {
    body.innerHTML = `<p class="bk-sub">Every barber has their own chair and their own diary.</p>
    <div class="bk-barbers">
      <button class="bk-b any" data-b="any"><span class="bk-av star">${ICON.star}</span><b>First available</b><small>Fastest chair</small></button>
      ${BARBERS.map(b => { const s = barberStatus(st, b); return `<button class="bk-b" data-b="${b.id}"><span class="bk-av"><img src="${photo(b.photo, 200)}" alt="" style="object-position:${b.pos}"></span><b>${b.name}</b><small>${esc(b.title)}</small><span class="dot ${s.state}"></span></button>`; }).join('')}
    </div>`;
    $$('[data-b]', body).forEach(btn => btn.onclick = () => { S.barberId = btn.dataset.b; go('service'); });
  }

  if (S.step === 'service') {
    const b = S.barberId !== 'any' ? barberById(S.barberId) : null;
    body.innerHTML = `${b ? `<div class="bk-who"><img src="${photo(b.photo, 160)}" alt="" style="object-position:${b.pos}"><div><b>${b.name}</b><small>${esc(b.title)}</small></div>${S.fixed ? '' : '<button class="bk-link" data-change>Change</button>'}</div>` : `<div class="bk-who"><span class="bk-av star sm">${ICON.star}</span><div><b>First available</b><small>We'll put you with whoever is free</small></div><button class="bk-link" data-change>Change</button></div>`}
    <div class="bk-services">${SERVICES.map(s => `<button class="bk-s${S.serviceId === s.id ? ' on' : ''}" data-s="${s.id}"><span><b>${s.name}</b><small>${s.mins} min</small></span><em>${priceLabel(s)}</em></button>`).join('')}</div>`;
    $('[data-change]', body)?.addEventListener('click', () => go('barber', -1));
    $$('[data-s]', body).forEach(btn => btn.onclick = () => { S.serviceId = btn.dataset.s; S.date = null; S.time = null; go('time'); });
  }

  if (S.step === 'time') {
    const today = clock().date;
    const days = Array.from({ length: 10 }, (_, i) => addDays(today, i));
    const avail = d => S.barberId === 'any' ? anySlots(st, d, S.serviceId) : slotsFor(st, S.barberId, d, S.serviceId).map(time => ({ time, barberId: S.barberId }));
    if (!S.date) S.date = days.find(d => avail(d).length) || today;
    const slots = avail(S.date);
    const groups = [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]];
    body.innerHTML = `<div class="bk-days" role="tablist">${days.map(d => {
      const n = avail(d).length; const off = S.barberId !== 'any' && !worksAt(barberById(S.barberId), d);
      const lab = dayLabel(d, today); const dt = new Date(d + 'T12:00:00Z');
      return `<button role="tab" class="bk-d${d === S.date ? ' on' : ''}" data-d="${d}" ${n ? '' : 'disabled'}><small>${lab === 'Today' || lab === 'Tomorrow' ? lab : dt.toLocaleDateString('en-ZA', { weekday: 'short', timeZone: 'UTC' })}</small><b>${dt.getUTCDate()}</b><i>${off ? 'Off' : n ? n + ' open' : 'Full'}</i></button>`;
    }).join('')}</div>
    ${slots.length ? groups.map(([g, a, z]) => { const xs = slots.filter(x => x.time >= a && x.time < z); return xs.length ? `<h4 class="bk-g">${g}</h4><div class="bk-slots">${xs.map(x => `<button class="bk-t${S.time === x.time ? ' on' : ''}" data-t="${x.time}" data-bb="${x.barberId}">${hhmm(x.time)}</button>`).join('')}</div>` : ''; }).join('')
      : `<div class="bk-empty">Fully booked on this day.<br><a href="${ROOT}queue.html">Join today's walk-in queue instead</a></div>`}
    <p class="bk-note">${ICON.clock} ${serviceById(S.serviceId).name} · ${serviceById(S.serviceId).mins} min · ${priceLabel(serviceById(S.serviceId))}</p>`;
    $$('[data-d]', body).forEach(btn => btn.onclick = () => { S.date = btn.dataset.d; S.time = null; render(); });
    $$('[data-t]', body).forEach(btn => btn.onclick = () => { S.time = +btn.dataset.t; S.slotBarber = btn.dataset.bb; go('details'); });
    $('.bk-d.on', body)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  if (S.step === 'details') {
    const b = barberById(S.slotBarber || S.barberId); const s = serviceById(S.serviceId);
    body.innerHTML = `<div class="bk-summary">
      <img src="${photo(b.photo, 200)}" alt="" style="object-position:${b.pos}">
      <div><b>${s.name} with ${b.name}</b><span>${dayLabel(S.date)} · ${hhmm(S.time)}</span><span>${priceLabel(s)} · pay in the shop</span></div></div>
    <form class="bk-form" novalidate>
      <label><span>Your name</span><input name="name" autocomplete="name" placeholder="e.g. Mpho Khumalo" value="${esc(S.name)}" required></label>
      <label><span>WhatsApp number</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="082 123 4567" value="${esc(S.phone)}" required></label>
      <p class="bk-fine">${b.name} gets your booking straight away. We only use your number for reminders about this booking.</p>
      <p class="bk-err" role="alert"></p>
    </form>`;
    foot.innerHTML = `<button class="btn btn-red btn-block" data-confirm>Confirm booking</button>`;
    const form = $('form', body);
    const submit = e => {
      e?.preventDefault();
      const name = form.name.value.trim(), phone = form.phone.value.trim();
      const digits = phone.replace(/\D/g, '');
      if (name.length < 2) return showErr('Please add your name.');
      if (digits.length < 9 || digits.length > 12) return showErr('Please add a WhatsApp number we can reach you on.');
      S.name = name; S.phone = phone;
      localStorage.setItem(ME, JSON.stringify({ name, phone }));
      const fresh = load();
      const barberId = S.barberId === 'any' ? S.slotBarber : S.barberId;
      if (!slotsFor(fresh, barberId, S.date, S.serviceId).includes(S.time)) { showErr('Someone just took that slot. Pick another time.'); return setTimeout(() => go('time', -1), 900); }
      S.booking = addBooking({ barberId, serviceId: S.serviceId, date: S.date, time: S.time, name, phone });
      go('done');
    };
    const showErr = m => { $('.bk-err', body).textContent = m; };
    form.onsubmit = submit;
    $('[data-confirm]', foot).onclick = submit;
  }

  if (S.step === 'done') {
    const bk = S.booking; const b = barberById(bk.barberId); const s = serviceById(bk.serviceId);
    body.innerHTML = `<div class="bk-done">
      <div class="bk-coin"><canvas aria-label="Your booking token ${bk.code}"></canvas></div>
      <h3>See you ${dayLabel(bk.date).toLowerCase() === 'today' ? 'today' : dayLabel(bk.date)}, ${esc(bk.name.split(' ')[0])}.</h3>
      <p class="bk-code">Booking code <b>${bk.code}</b></p>
      <ul class="bk-facts"><li>${ICON.scissors}<span>${s.name} with ${b.name}</span></li><li>${ICON.clock}<span>${dayLabel(bk.date)} at ${hhmm(bk.time)} · ${s.mins} min</span></li><li>${ICON.pin}<span>${SHOP.address}, North Riding</span></li></ul>
      <p class="bk-buzz"><span></span>${b.name}'s phone just buzzed with your booking.</p>
    </div>`;
    foot.innerHTML = `<button class="btn btn-brass" data-ics>${ICON.cal} Add to calendar</button><a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Jackal Creek Corner, Boundary Rd, North Riding')}" target="_blank" rel="noopener">${ICON.pin} Directions</a>`;
    $('[data-ics]', foot).onclick = () => ics(bk, b, s);
    import('./three-objects.js').then(async m => { coin = await m.mountCoin($('canvas', body), { code: bk.code, line: `${b.name.toUpperCase()} · ${hhmm(bk.time)}` }); coin?.flip(); }).catch(() => $('.bk-coin', body).classList.add('no3d'));
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([30, 40, 30]);
  }
}

function ics(bk, b, s) {
  const [y, m, d] = bk.date.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, 0, bk.time - 120));
  const end = new Date(start.getTime() + s.mins * 60000);
  const f = t => t.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Moroccan Barber//Booking//EN', 'BEGIN:VEVENT', `UID:${bk.code}@moroccanbarber`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`, `SUMMARY:${s.name} with ${b.name} (Moroccan Barber)`, `LOCATION:${SHOP.address}\\, ${SHOP.area.replace(/,/g, '\\,')}`, `DESCRIPTION:Booking ${bk.code}. Need to move it? WhatsApp ${SHOP.phoneDisplay}.`, 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Haircut in 1 hour', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: `moroccan-barber-${bk.code}.ics` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function wireBookButtons(root = document) {
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-book]');
    if (!t) return;
    e.preventDefault();
    openBooking({ barberId: t.dataset.book || null });
  });
}

void waLink; void dowOf;
