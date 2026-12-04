// Demo data layer. Everything lives in localStorage and is shared between tabs
// with BroadcastChannel, so the booking page, barber app, TV board and owner
// screen update each other live on one device. The real product swaps this
// file for a Supabase adapter (same function names) so it works across phones.

import { SHOP, BARBERS, SERVICES, serviceById, barberById } from './config.js';

const KEY = 'mb-booking-demo-v1';
const TZ = 'Africa/Johannesburg';
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('mb-booking-demo') : null;
const listeners = new Set();
const DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/* ---------- time ---------- */
function sastParts(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
  }).formatToParts(d).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, dow: DOW[p.weekday], mins: (+p.hour % 24) * 60 + +p.minute };
}

// If the shop is closed when the demo is opened (say at night), the demo runs
// on a "shop clock" that starts at 11:40 and ticks, so it never looks dead.
let seedingEpoch = null;
export function clock() {
  const real = sastParts();
  const [o, c] = SHOP.hours[real.dow];
  if (real.mins >= o * 60 && real.mins < c * 60 - 30) return { ...real, demo: false };
  const epoch = seedingEpoch ?? raw()?.demoEpoch ?? Date.now();
  const mins = Math.min(11 * 60 + 40 + Math.floor((Date.now() - epoch) / 60000), c * 60 - 45);
  return { ...real, mins, demo: true };
}

export const addDays = (date, n) => {
  const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const dowOf = date => new Date(date + 'T12:00:00Z').getUTCDay();
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const dayLabel = (date, today = clock().date) => {
  const diff = daysBetween(today, date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
};

/* ---------- persistence ---------- */
function raw() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function write(st) { localStorage.setItem(KEY, JSON.stringify(st)); }

let resetDone = false;
export function load() {
  const today = sastParts().date;
  let st = raw();
  const wantReset = !resetDone && new URLSearchParams(location.search).has('reset');
  resetDone = true;
  if (!st || st.date !== today || wantReset) {
    st = seed(today);
    write(st);
  }
  return st;
}

function mutate(fn, event) {
  const st = load();
  const out = fn(st);
  write(st);
  const msg = { ...event, at: Date.now() };
  chan?.postMessage(msg);
  listeners.forEach(l => l(msg));
  return out;
}

export function subscribe(fn) {
  listeners.add(fn);
  const h = e => fn(e.data);
  chan?.addEventListener('message', h);
  return () => { listeners.delete(fn); chan?.removeEventListener('message', h); };
}

export function resetDemo() {
  const st = seed(sastParts().date);
  write(st);
  const msg = { type: 'reset', at: Date.now() };
  chan?.postMessage(msg); listeners.forEach(l => l(msg));
}

/* ---------- helpers ---------- */
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const uid = () => Math.random().toString(36).slice(2, 10);
const code = () => 'MB-' + Array.from({ length: 4 }, () => ALPH[Math.floor(Math.random() * ALPH.length)]).join('');
export const intlPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '27' + d.slice(1) : d; };
export const shortName = n => { const [f, l] = String(n).trim().split(/\s+/); return l ? `${f} ${l[0].toUpperCase()}.` : f; };
const letterFor = id => id === 'any' ? 'A' : barberById(id).name[0];

export function worksAt(b, date, mins) {
  if (!b.days.includes(dowOf(date))) return false;
  const [, close] = SHOP.hours[dowOf(date)];
  const end = Math.min(b.end, close);
  return mins === undefined ? true : mins >= b.start * 60 && mins < end * 60;
}
export const barberEnd = (b, date) => Math.min(b.end, SHOP.hours[dowOf(date)][1]) * 60;

/* ---------- reads ---------- */
const live = s => s !== 'noshow' && s !== 'cancelled' && s !== 'left';

export function itemsFor(st, barberId, date) {
  const today = clock().date;
  const b = st.bookings.filter(x => x.barberId === barberId && x.date === date).map(x => ({ ...x, kind: 'booking' }));
  const q = date === today ? st.queue.filter(x => x.assigned === barberId && x.status !== 'waiting').map(x => ({ ...x, kind: 'walkin', date, time: x.startedAt ?? x.joinedAt })) : [];
  return [...b, ...q].sort((a, z) => a.time - z.time);
}

export function chairOf(st, barberId) {
  return st.bookings.find(x => x.barberId === barberId && x.status === 'chair')
    || st.queue.find(x => x.assigned === barberId && x.status === 'chair') || null;
}

export function barberStatus(st, b) {
  const { date, mins } = clock();
  if (!worksAt(b, date, mins)) {
    const back = nextWorkday(b, date);
    return { state: 'off', label: worksAt(b, date) && mins < b.start * 60 ? `In at ${hhmm(b.start * 60)}` : `Back ${back}` };
  }
  const cur = chairOf(st, b.id);
  if (cur) {
    const left = Math.max(3, (cur.startedAt ?? cur.time) + serviceById(cur.serviceId).mins - mins);
    return { state: 'busy', label: `In the chair · ~${left} min`, left, current: cur };
  }
  return { state: 'free', label: 'Free now', left: 0 };
}

function nextWorkday(b, date) {
  for (let i = 1; i < 8; i++) { const d = addDays(date, i); if (b.days.includes(dowOf(d))) return i === 1 ? 'tomorrow' : new Date(d + 'T12:00:00Z').toLocaleDateString('en-ZA', { weekday: 'long', timeZone: 'UTC' }); }
  return 'soon';
}

export function slotsFor(st, barberId, date, serviceId) {
  const b = barberById(barberId);
  if (!worksAt(b, date)) return [];
  const svc = serviceById(serviceId);
  const { date: today, mins: now } = clock();
  const taken = st.bookings.filter(x => x.barberId === barberId && x.date === date && live(x.status))
    .map(x => [x.time, x.time + serviceById(x.serviceId).mins]);
  if (date === today) {
    const cur = chairOf(st, barberId);
    if (cur) taken.push([now, (cur.startedAt ?? cur.time) + serviceById(cur.serviceId).mins]);
  }
  const out = [];
  let t = b.start * 60;
  if (date === today) t = Math.max(t, Math.ceil((now + 20) / 30) * 30);
  for (; t + svc.mins <= barberEnd(b, date); t += 30) {
    if (!taken.some(([s, e]) => t < e && t + svc.mins > s)) out.push(t);
  }
  return out;
}

// Union of slots across the team, for "first available".
export function anySlots(st, date, serviceId) {
  const map = new Map();
  for (const b of BARBERS) for (const t of slotsFor(st, b.id, date, serviceId)) if (!map.has(t)) map.set(t, b.id);
  return [...map.entries()].sort((a, z) => a[0] - z[0]).map(([time, barberId]) => ({ time, barberId }));
}

export function nextOpening(st, barberId, serviceId = 'gents') {
  const { date } = clock();
  for (let i = 0; i < 8; i++) {
    const d = addDays(date, i); const s = slotsFor(st, barberId, d, serviceId);
    if (s.length) return { date: d, time: s[0] };
  }
  return null;
}

export function waiting(st) { return st.queue.filter(x => x.status === 'waiting').sort((a, z) => a.joinedAt - z.joinedAt); }

// Walks the line in order, handing each person to the barber who frees up
// first (or their chosen barber), to estimate when this person sits down.
export function queueEta(st, item) {
  const avg = SHOP.avgCutMins;
  const { date, mins } = clock();
  const working = BARBERS.filter(b => worksAt(b, date, mins));
  const free = Object.fromEntries(working.map(b => { const s = barberStatus(st, b); return [b.id, s.state === 'busy' ? s.left : 0]; }));
  const line = waiting(st).filter(x => x.id !== item.id && (x.joinedAt < item.joinedAt || (x.joinedAt === item.joinedAt && x.id < item.id)));
  const take = x => {
    const ids = x.barberId === 'any' ? Object.keys(free) : (x.barberId in free ? [x.barberId] : []);
    if (!ids.length) return null;
    const id = ids.reduce((m, k) => free[k] < free[m] ? k : m);
    const at = free[id]; free[id] += avg; return at;
  };
  let ahead = 0;
  for (const x of line) { if (x.barberId === 'any' || item.barberId === 'any' || x.barberId === item.barberId) ahead++; take(x); }
  const eta = take(item);
  return { ahead, eta: eta ?? 0, position: ahead + 1, closed: eta === null };
}

export function clientKey(name, phone) { const p = intlPhone(phone); return p || 'n:' + name.toLowerCase(); }

export function clientHistory(st, cid) { return st.history.filter(h => h.cid === cid).sort((a, z) => z.date.localeCompare(a.date)); }

export function dueForCut(st, barberId) {
  const { date } = clock();
  const upcoming = new Set(st.bookings.filter(x => x.date >= date && (x.status === 'booked' || x.status === 'chair')).map(x => x.cid));
  return st.clients
    .filter(c => c.barberId === barberId && !upcoming.has(c.cid))
    .map(c => {
      const h = clientHistory(st, c.cid); const last = h[0];
      if (!last) return null;
      const since = daysBetween(last.date, date);
      return { ...c, last, since, overdue: since - c.cadence, visits: h.length };
    })
    .filter(x => x && x.overdue >= -2)
    .sort((a, z) => z.overdue - a.overdue);
}

export function todayTotals(st) {
  const { date } = clock();
  const done = [...st.bookings.filter(x => x.date === date && x.status === 'done'), ...st.queue.filter(x => x.status === 'done')];
  return {
    cuts: done.length,
    takings: done.reduce((s, x) => s + serviceById(x.serviceId).price, 0),
    bookings: st.bookings.filter(x => x.date === date && x.status !== 'cancelled').length,
    walkins: st.queue.filter(x => x.status !== 'left').length,
    noshows: st.bookings.filter(x => x.date === date && x.status === 'noshow').length,
    waiting: waiting(st).length,
    perBarber: Object.fromEntries(BARBERS.map(b => [b.id, done.filter(x => (x.barberId === b.id && !x.assigned) || x.assigned === b.id).length])),
  };
}

/* ---------- writes ---------- */
export function addBooking({ barberId, serviceId, date, time, name, phone, source = 'online' }) {
  return mutate(st => {
    const bk = { id: uid(), code: code(), barberId, serviceId, date, time, name: name.trim(), phone: phone.trim(), cid: clientKey(name, phone), status: 'booked', source, createdAt: Date.now() };
    st.bookings.push(bk);
    if (!st.clients.find(c => c.cid === bk.cid)) st.clients.push({ cid: bk.cid, name: bk.name, phone: bk.phone, barberId, cadence: 21 });
    return bk;
  }, { type: 'booking', barberId });
}

export function setBooking(id, patch) {
  return mutate(st => {
    const bk = st.bookings.find(x => x.id === id); if (!bk) return null;
    if (patch.status === 'chair') { finishChair(st, bk.barberId); patch.startedAt = clock().mins; }
    if (patch.status === 'done' && bk.status !== 'done') st.history.push({ date: bk.date, barberId: bk.barberId, serviceId: bk.serviceId, cid: bk.cid, time: bk.time });
    Object.assign(bk, patch); return bk;
  }, { type: 'update', barberId: null });
}

export function joinQueue({ barberId = 'any', name, phone, serviceId = 'gents' }) {
  return mutate(st => {
    const L = letterFor(barberId);
    st.seq[L] = (st.seq[L] || 0) + 1;
    const item = { id: uid(), token: `${L}-${String(st.seq[L]).padStart(2, '0')}`, barberId, assigned: null, serviceId, name: name.trim(), phone: (phone || '').trim(), cid: clientKey(name, phone), status: 'waiting', joinedAt: clock().mins };
    st.queue.push(item);
    return item;
  }, { type: 'queue', barberId });
}

export function leaveQueue(id) {
  return mutate(st => { const q = st.queue.find(x => x.id === id); if (q && q.status === 'waiting') q.status = 'left'; }, { type: 'queue' });
}

function finishChair(st, barberId) {
  const cur = chairOf(st, barberId);
  if (!cur) return;
  cur.status = 'done';
  st.history.push({ date: clock().date, barberId, serviceId: cur.serviceId, cid: cur.cid, time: cur.startedAt ?? cur.time });
}

// Barber taps "Next": finishes whoever is in the chair, then takes a booking that
// is due, otherwise the longest-waiting walk-in for them (or for anyone).
export function callNext(barberId) {
  let called = null;
  const r = mutate(st => {
    finishChair(st, barberId);
    const { date, mins } = clock();
    const due = st.bookings.filter(x => x.barberId === barberId && x.date === date && x.status === 'booked' && x.time <= mins + 10).sort((a, z) => a.time - z.time)[0];
    if (due) { due.status = 'chair'; due.startedAt = mins; called = { ...due, kind: 'booking' }; return called; }
    const next = waiting(st).find(x => x.barberId === barberId || x.barberId === 'any');
    if (next) { next.status = 'chair'; next.assigned = barberId; next.startedAt = mins; called = { ...next, kind: 'walkin' }; }
    return called;
  }, { type: 'update', barberId });
  if (r) { const msg = { type: 'called', barberId, token: r.token || r.code, name: shortName(r.name), kind: r.kind, at: Date.now() }; chan?.postMessage(msg); listeners.forEach(l => l(msg)); }
  return r;
}

export function finishCurrent(barberId) {
  return mutate(st => finishChair(st, barberId), { type: 'update', barberId });
}

export function saveNote(cid, text) {
  return mutate(st => { st.notes[cid] = text; }, { type: 'note' });
}

/* ---------- seed ---------- */
function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

const FIRST = ['Mpho', 'Sipho', 'Tumelo', 'Bongani', 'Lerato', 'Neo', 'Karabo', 'Themba', 'Kabelo', 'Ayanda', 'Lindani', 'Jabu', 'Tshepo', 'Musa', 'Dumisani', 'Vusi', 'Kamogelo', 'Sandile', 'Lebo', 'Mandla', 'Siya', 'Thato', 'Ofentse', 'Kgosi', 'Nkosi', 'Junior', 'Andile', 'Bheki', 'Lethabo', 'Omar', 'Yusuf', 'Daniel', 'Ryan', 'Ahmed', 'Mohau', 'Teboho', 'Zola', 'Xolani', 'Bonga', 'Kagiso'];
const LAST = 'MKDNTZSBLPRV';
const NOTES = [
  'No.1 on the sides, soft line-up. Hates the clipper near the ears.',
  'Waves client. Brush 20 min before, keep the top long. Ask about matric.',
  'Sensitive skin: no alcohol aftershave. Uses the balm.',
  'Always books Saturday morning. Brings his son (kids cut).',
  'Beard: keep the length, sharp cheek line, hot towel every time.',
  'Likes a hard part on the left. Tips well.',
];

function seed(date) {
  const R = rng('mb' + date);
  const pick = a => a[Math.floor(R() * a.length)];
  seedingEpoch = Date.now();
  const now = clock().mins;
  const st = { v: 1, date, demoEpoch: seedingEpoch, seq: {}, bookings: [], queue: [], history: [], clients: [], notes: {}, heat: [] };
  const tok = L => { st.seq[L] = (st.seq[L] || 0) + 1; return `${L}-${String(st.seq[L]).padStart(2, '0')}`; };
  const svcW = ['gents', 'gents', 'gents', 'gents', 'kids', 'beard', 'gents', 'head', 'pension', 'face'];

  // regular clients with a preferred barber and a usual gap between cuts
  for (let i = 0; i < 90; i++) {
    const b = BARBERS[i % BARBERS.length];
    const name = `${FIRST[i % FIRST.length]} ${LAST[Math.floor(R() * LAST.length)]}.`;
    const c = { cid: 'c' + i, name, phone: '', demo: true, barberId: b.id, cadence: pick([14, 21, 21, 28]) };
    st.clients.push(c);
    let ago = Math.floor(R() * (c.cadence + 24));
    while (ago < 63) {
      let d = addDays(date, -ago);
      for (let k = 0; k < 6 && !b.days.includes(dowOf(d)); k++) d = addDays(d, -1);
      if (ago > 0) st.history.push({ date: d, barberId: b.id, serviceId: pick(svcW), cid: c.cid, time: (9 + Math.floor(R() * 8)) * 60 });
      ago += c.cadence + Math.floor(R() * 7) - 3;
    }
  }
  st.clients.slice(0, 36).forEach((c, i) => { if (i % 2 === 0) st.notes[c.cid] = NOTES[(i / 2) % NOTES.length]; });

  // busy-hour heat map for the owner (visits per hour, average week)
  const hourW = [3, 5, 8, 9, 7, 6, 6, 8, 9, 7];
  const dayW = [5, 4, 4, 5, 6, 9, 12];
  st.heat = dayW.map((dw, d) => hourW.map((hw, h) => {
    const [o, c] = SHOP.hours[d]; const hr = 8 + h;
    if (hr < o || hr >= c) return null;
    return Math.round(dw * hw / 6 + R() * 2.5 + (d === 5 && hr >= 15 ? 4 : 0));
  }));

  // today, relative to the clock
  const regulars = st.clients.filter((c, i) => i % 3 !== 0);
  const dow = dowOf(date);
  const working = BARBERS.filter(b => worksAt(b, date));
  working.forEach((b, bi) => {
    let t = b.start * 60;
    const nowCut = Math.min(now, barberEnd(b, date));
    while (t + 30 <= nowCut - 25) {
      const c = pick(regulars);
      if (R() < .55) {
        st.bookings.push({ id: uid(), code: code(), barberId: b.id, serviceId: pick(svcW), date, time: t, name: c.name, phone: '', cid: c.cid, demo: true, status: R() < .1 ? 'noshow' : 'done', source: R() < .7 ? 'online' : 'phone', createdAt: 0 });
      } else {
        st.queue.push({ id: uid(), token: tok(b.name[0]), barberId: b.id, assigned: b.id, serviceId: pick(svcW), name: c.name, phone: '', cid: c.cid, demo: true, status: 'done', joinedAt: t - 15, startedAt: t });
      }
      t += 30 + (R() < .3 ? 15 : 0);
    }
    if (worksAt(b, date, now) && bi % 4 !== 3) {
      const c = pick(regulars);
      const started = now - 4 - Math.floor(R() * 16);
      if (R() < .5) st.bookings.push({ id: uid(), code: code(), barberId: b.id, serviceId: 'gents', date, time: Math.floor(started / 30) * 30, startedAt: started, name: c.name, phone: '', cid: c.cid, demo: true, status: 'chair', source: 'online', createdAt: 0 });
      else st.queue.push({ id: uid(), token: tok(b.name[0]), barberId: b.id, assigned: b.id, serviceId: pick(['gents', 'beard', 'kids']), name: c.name, phone: '', cid: c.cid, demo: true, status: 'chair', joinedAt: started - 12, startedAt: started });
    }
  });

  // upcoming bookings today and over the next week
  for (let dd = 0; dd < 7; dd++) {
    const d = addDays(date, dd);
    BARBERS.filter(b => worksAt(b, d)).forEach(b => {
      const n = dd === 0 ? 3 + Math.floor(R() * 2) : 2 + Math.floor(R() * 4);
      for (let k = 0; k < n; k++) {
        const free = slotsFor(st, b.id, d, 'gents');
        if (!free.length) break;
        const c = pick(regulars);
        st.bookings.push({ id: uid(), code: code(), barberId: b.id, serviceId: pick(svcW), date: d, time: pick(free), name: c.name, phone: '', cid: c.cid, demo: true, status: 'booked', source: R() < .75 ? 'online' : 'phone', createdAt: 0 });
      }
    });
  }

  // walk-in queue right now
  if (working.some(b => worksAt(b, date, now))) {
    const targets = ['any', 'lwazi', 'any', 'thabo', 'lwazi', 'kagiso', 'any'].filter(id => id === 'any' || worksAt(barberById(id), date, now));
    targets.slice(0, 5 + Math.floor(R() * 2)).forEach((id, i, arr) => {
      const c = pick(regulars);
      st.queue.push({ id: uid(), token: tok(letterFor(id)), barberId: id, assigned: null, serviceId: pick(svcW), name: c.name, phone: '', cid: c.cid, demo: true, status: 'waiting', joinedAt: now - (arr.length - i) * 6 });
    });
  }
  void dow;
  seedingEpoch = null;
  return st;
}

export { BARBERS, SERVICES, SHOP, serviceById, barberById };
