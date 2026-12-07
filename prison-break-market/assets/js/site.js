/* Prison Break Market — shared UI: header, footer, live hours, cards, map, week board, motion. */
(function () {
  const { market, sheds, vendors, kinds, cats, img } = PB;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY3 = DAYS.map((d) => d.slice(0, 3));
  const shedById = Object.fromEntries(sheds.map((s) => [s.id, s]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- time (always Johannesburg) ---------- */
  // ?now=2026-12-12T11:00 lets you preview any moment; it sticks for the browser tab.
  const qNow = new URLSearchParams(location.search).get('now');
  if (qNow) sessionStorage.setItem('pb-now', qNow);
  if (qNow === 'live') sessionStorage.removeItem('pb-now');
  function nowSA() {
    const fake = sessionStorage.getItem('pb-now');
    const d = fake && fake !== 'live' ? new Date(fake + ':00+02:00') : new Date();
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(d).map((p) => [p.type, p.value]));
    const day = DAY3.indexOf(parts.weekday);
    return { day, h: (+parts.hour % 24) + +parts.minute / 60, fake: !!fake };
  }
  function fmtH(h) {
    const hr = Math.floor(h), m = Math.round((h - hr) * 60);
    const ap = hr >= 12 ? 'pm' : 'am', h12 = ((hr + 11) % 12) + 1;
    return h12 + (m ? ':' + String(m).padStart(2, '0') : '') + ap;
  }
  function status(shed, t = nowSA()) {
    if (!shed.hours) return { state: 'event', label: shed.hoursText, short: shed.hoursText };
    const today = shed.hours[t.day];
    if (today && t.h >= today[0] && t.h < today[1]) {
      const left = today[1] - t.h;
      return { state: left <= 1 ? 'closing' : 'open', label: (left <= 1 ? 'Closing soon · until ' : 'Open now · until ') + fmtH(today[1]), short: 'Open', until: today[1] };
    }
    if (today && t.h < today[0]) return { state: 'closed', label: 'Opens today at ' + fmtH(today[0]), short: 'Opens ' + fmtH(today[0]) };
    for (let i = 1; i <= 7; i++) {
      const d = (t.day + i) % 7, hrs = shed.hours[d];
      if (hrs) return { state: 'closed', label: 'Closed · opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' ' + fmtH(hrs[0]), short: 'Opens ' + (i === 1 ? 'tomorrow' : DAY3[d]) };
    }
    return { state: 'closed', label: 'Closed', short: 'Closed' };
  }
  function marketStatus(t = nowSA()) {
    const open = sheds.filter((s) => ['open', 'closing'].includes(status(s, t).state));
    if (open.length) return { open: true, count: open.length, label: `Open now · ${open.length} shed${open.length > 1 ? 's' : ''} trading` };
    // next opening anywhere
    let best = null;
    for (let i = 0; i <= 7 && !best; i++) {
      const d = (t.day + i) % 7;
      const opens = sheds.map((s) => s.hours && s.hours[d]).filter(Boolean).map((h) => h[0]).filter((o) => i > 0 || o > t.h);
      if (opens.length) best = { i, d, h: Math.min(...opens) };
    }
    const when = best ? (best.i === 0 ? 'today ' : best.i === 1 ? 'tomorrow ' : DAYS[best.d] + ' ') + fmtH(best.h) : '';
    return { open: false, count: 0, label: 'Closed now · opens ' + when };
  }

  /* ---------- helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const telHref = (p) => 'tel:+27' + p.replace(/\D/g, '').replace(/^0/, '');
  const waHref = (p, text = '') => 'https://wa.me/27' + p.replace(/\D/g, '').replace(/^0/, '') + (text ? '?text=' + encodeURIComponent(text) : '');
  const initials = (n) => n.replace(/^The /, '').split(/\s+/).filter((w) => /\w/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  function vendorCard(v, opts = {}) {
    const s = shedById[v.shed], st = status(s);
    const media = v.img
      ? `<img src="${img(v.img, 700)}" alt="${esc(v.name)}" loading="lazy">`
      : `<div class="ph"><span>${esc(initials(v.name))}</span></div>`;
    return `<a class="vcard" href="vendor.html?v=${v.id}" data-vendor="${v.id}">
      <div class="vcard-media">${media}<span class="tag-shed">Shed ${pad(s.no)}</span></div>
      <div class="vcard-body">
        <div class="vcard-top"><span class="dot dot-${st.state}"></span><span class="muted small">${esc(s.short)} · ${esc(st.short)}</span></div>
        <h3>${esc(v.name)}</h3>
        <p>${esc(v.blurb)}</p>
        ${opts.noCats ? '' : `<div class="chips">${v.cats.slice(0, 2).map((c) => `<span class="chip">${esc(cats[c])}</span>`).join('')}</div>`}
      </div></a>`;
  }

  /* ---------- logo ---------- */
  const logoSVG = `<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="37" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M11 6v28M20 6v28" stroke="currentColor" stroke-width="3.2"/><path d="M29 6v11c0 3 5 5 6 9" stroke="var(--signal)" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M29 34v-6" stroke="var(--signal)" stroke-width="3.2" stroke-linecap="round"/></svg>`;

  /* ---------- header / footer ---------- */
  const NAV = [
    ['sheds.html', 'The Sheds'], ['directory.html', 'Directory'], ['visit.html', 'Plan a visit'],
    ['events.html', 'Events & Hire'], ['trade.html', 'Trade with us'],
  ];
  function header() {
    const here = location.pathname.split('/').pop() || 'index.html';
    const ms = marketStatus();
    const el = document.createElement('header');
    el.className = 'hdr';
    el.innerHTML = `<div class="hdr-in">
      <a class="logo" href="index.html" aria-label="Prison Break Market home">${logoSVG}<span class="logo-type"><b>Prison Break</b><i>Market · Glenferness</i></span></a>
      <nav class="nav" aria-label="Main">${NAV.map(([h, l]) => `<a href="${h}" class="${here === h || (here === 'shed.html' && h === 'sheds.html') || (here === 'vendor.html' && h === 'directory.html') ? 'on' : ''}">${l}</a>`).join('')}</nav>
      <a class="pill-status ${ms.open ? 'is-open' : ''}" href="visit.html#hours"><span class="dot dot-${ms.open ? 'open' : 'closed'}"></span><span>${esc(ms.label)}</span></a>
      <button class="burger" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button>
    </div>
    <div class="drawer" hidden>
      <nav>${[['index.html', 'Home'], ...NAV].map(([h, l], i) => `<a href="${h}"><small>${pad(i + 1)}</small>${l}</a>`).join('')}</nav>
      <div class="drawer-foot"><span class="dot dot-${ms.open ? 'open' : 'closed'}"></span> ${esc(ms.label)}<br><a href="${market.phoneHref}">${market.phone}</a></div>
    </div>`;
    document.body.prepend(el);
    const burger = $('.burger', el), drawer = $('.drawer', el);
    burger.addEventListener('click', () => {
      const open = drawer.hidden;
      drawer.hidden = !open; burger.setAttribute('aria-expanded', open);
      document.documentElement.classList.toggle('menu-open', open);
    });
    let last = 0;
    addEventListener('scroll', () => {
      const y = scrollY;
      el.classList.toggle('scrolled', y > 40);
      el.classList.toggle('hide', y > 400 && y > last && !document.documentElement.classList.contains('menu-open'));
      last = y;
    }, { passive: true });
  }
  function footer() {
    const el = document.createElement('footer');
    el.className = 'ftr';
    el.innerHTML = `<div class="wrap">
      <div class="ftr-hero">
        <p class="eyebrow">Wednesday to Sunday · Free entry</p>
        <h2 class="display">Can you escape<br>the <em>ordinary?</em></h2>
        <form class="news" onsubmit="event.preventDefault();this.classList.add('done');this.querySelector('button').textContent='You\\'re on the list';">
          <label for="news-email">Market news, new vendors and events. Once a month, no spam.</label>
          <div class="news-row"><input id="news-email" type="email" required placeholder="you@email.com"><button class="btn btn-signal">Subscribe</button></div>
        </form>
      </div>
      <div class="ftr-cols">
        <div><h4>Visit</h4><p>${esc(market.address)}<br>${esc(market.area)}</p><p><a class="link" href="${market.maps}" target="_blank" rel="noopener">Get directions ↗</a></p></div>
        <div><h4>Explore</h4>${[['index.html', 'Home'], ...NAV].map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</div>
        <div><h4>The sheds</h4>${sheds.map((s) => `<a href="shed.html?s=${s.id}"><span class="mono">${pad(s.no)}</span> ${esc(s.short)}</a>`).join('')}</div>
        <div><h4>Talk to us</h4><a href="${market.phoneHref}">${market.phone}</a><a href="mailto:${market.email}">${market.email}</a><p class="muted small">${esc(market.office)}</p>
          <div class="socials"><a href="${market.instagram}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg></a><a href="${market.facebook}" target="_blank" rel="noopener" aria-label="Facebook"><svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3c-2.8 0-4 1.8-4 4.3V10H7v4h3v7h4v-7h3l1-4h-4V8.6c0-.4.3-.6.6-.6z" fill="currentColor"/></svg></a></div></div>
      </div>
      <div class="ftr-base"><span>© ${new Date().getFullYear()} Prison Break Market</span><span>Concept redesign · not the official website</span></div>
      <div class="ftr-giant" aria-hidden="true">PRISON BREAK</div>
    </div>`;
    document.body.append(el);
  }

  /* ---------- illustrated site plan ---------- */
  // Illustrative layout (not to scale): ramps for sheds 1, 2, 3, 5 face the parking.
  const PLAN = {
    9: [70, 40, 190, 86], 10: [280, 40, 190, 86], 11: [490, 40, 210, 86],
    4: [70, 160, 190, 116], 6: [280, 150, 270, 126], 7: [570, 160, 190, 116], 8: [780, 170, 150, 106],
    1: [70, 340, 200, 120], 2: [290, 340, 240, 120], 3: [550, 340, 210, 120], 5: [780, 340, 150, 120],
  };
  function planSVG(opts = {}) {
    const t = nowSA();
    const blocks = sheds.map((s) => {
      const [x, y, w, h] = PLAN[s.no], st = status(s, t);
      return `<g class="pl-shed ${opts.highlight === s.id ? 'hl' : ''}" data-shed="${s.id}" data-kind="${s.kind}" tabindex="0" role="link" aria-label="Shed ${s.no}: ${esc(s.name)}, ${esc(st.label)}">
        <rect class="pl-shadow" x="${x + 6}" y="${y + 8}" width="${w}" height="${h}" rx="6"/>
        <rect class="pl-roof" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>
        <rect class="pl-ribs" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>
        <text class="pl-no" x="${x + 16}" y="${y + 44}">${pad(s.no)}</text>
        <text class="pl-name" x="${x + 16}" y="${y + h - 18}">${esc(s.short.toUpperCase())}</text>
        <circle class="pl-dot dot-${st.state}" cx="${x + w - 18}" cy="${y + 18}" r="6"/>
      </g>`;
    }).join('');
    return `<svg class="plan" viewBox="0 0 1000 640" role="img" aria-label="Illustrated site plan of the eleven sheds">
      <defs>
        <pattern id="ribs" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0V9" stroke="rgba(255,255,255,.07)" stroke-width="3"/></pattern>
        <pattern id="grass" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="rgba(120,160,100,.35)"/></pattern>
        <pattern id="bays" width="34" height="60" patternUnits="userSpaceOnUse"><path d="M0 0V60" stroke="rgba(255,255,255,.16)" stroke-width="2"/></pattern>
      </defs>
      <rect class="pl-ground" x="0" y="0" width="1000" height="640" rx="18"/>
      <rect x="720" y="40" width="210" height="86" rx="40" fill="url(#grass)" class="pl-lawn"/>
      <text class="pl-label" x="825" y="88" text-anchor="middle">THE LAWN · SCULPTURES</text>
      <rect class="pl-path" x="40" y="294" width="920" height="26" rx="13"/>
      <text class="pl-label" x="500" y="312" text-anchor="middle">INNER MAIN PATH</text>
      <rect class="pl-park" x="70" y="500" width="860" height="66" rx="8"/>
      <rect x="70" y="500" width="860" height="66" rx="8" fill="url(#bays)"/>
      <text class="pl-label" x="500" y="538" text-anchor="middle">PARKING · RAMPS TO SHEDS 01 02 03 05</text>
      ${[170, 410, 655, 855].map((x) => `<path class="pl-ramp" d="M${x - 14} 498 L${x} 466 L${x + 14} 498"/>`).join('')}
      <rect class="pl-road" x="0" y="590" width="1000" height="50"/>
      <path d="M0 615H1000" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="18 16"/>
      <text class="pl-label pl-road-t" x="980" y="610" text-anchor="end">MACMILLAN ROAD</text>
      <g class="pl-gate"><rect x="20" y="520" width="34" height="70" rx="4"/><path d="M27 528v54M37 528v54M47 528v54"/><text class="pl-label" x="37" y="510" text-anchor="middle">GATE</text></g>
      ${blocks}
    </svg>`;
  }
  function mountPlan(root, { onSelect, highlight } = {}) {
    root.innerHTML = planSVG({ highlight });
    $$('.pl-shed', root).forEach((g) => {
      const go = () => (onSelect ? onSelect(g.dataset.shed, g) : (location.href = 'shed.html?s=' + g.dataset.shed));
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), go()));
      if (onSelect) g.addEventListener('mouseenter', () => onSelect(g.dataset.shed, g, true));
    });
  }

  /* ---------- week board ---------- */
  function mountWeek(root) {
    const t = nowSA();
    const order = [2, 3, 4, 5, 6, 0, 1];
    const START = 8, END = 22, span = END - START;
    root.innerHTML = `<div class="wk-tabs" role="tablist">${order.map((d) => `<button role="tab" data-d="${d}" class="${d === t.day ? 'today' : ''}"><b>${DAY3[d]}</b><small>${d === t.day ? 'Today' : sheds.filter((s) => s.hours && s.hours[d]).length + ' open'}</small></button>`).join('')}</div>
      <div class="wk-board"><div class="wk-axis">${Array.from({ length: span / 2 + 1 }, (_, i) => `<span style="left:${(i * 2 / span) * 100}%">${fmtH(START + i * 2)}</span>`).join('')}</div><div class="wk-rows"></div><div class="wk-now" hidden><span>Now</span></div></div>`;
    const rows = $('.wk-rows', root), now = $('.wk-now', root);
    function show(d) {
      $$('.wk-tabs button', root).forEach((b) => b.setAttribute('aria-selected', +b.dataset.d === d));
      rows.innerHTML = sheds.map((s) => {
        const h = s.hours ? s.hours[d] : null;
        const bar = h
          ? `<div class="wk-bar k-${s.kind}" style="left:${((h[0] - START) / span) * 100}%;width:${((h[1] - h[0]) / span) * 100}%"><span>${fmtH(h[0])} – ${fmtH(h[1])}</span></div>`
          : `<div class="wk-none">${s.hours ? 'Closed' : esc(s.hoursText)}</div>`;
        return `<a class="wk-row" href="shed.html?s=${s.id}"><span class="wk-name"><i>${pad(s.no)}</i>${esc(s.short)}</span><div class="wk-track">${bar}</div></a>`;
      }).join('');
      const isToday = d === t.day && t.h >= START && t.h <= END;
      now.hidden = !isToday;
      if (isToday) now.style.left = `calc(var(--wk-label) + (100% - var(--wk-label)) * ${(t.h - START) / span})`;
      if (window.gsap && !reduce) gsap.from($$('.wk-bar', rows), { scaleX: 0, transformOrigin: 'left', duration: 0.7, ease: 'power3.out', stagger: 0.04 });
    }
    $$('.wk-tabs button', root).forEach((b) => b.addEventListener('click', () => show(+b.dataset.d)));
    show(t.day);
  }

  /* ---------- motion ---------- */
  function bars(direction, done) {
    const o = $('.bars');
    if (!o || !window.gsap || reduce) return done && done();
    const b = $$('i', o);
    if (direction === 'out') {
      gsap.set(o, { visibility: 'visible' });
      gsap.fromTo(b, { scaleY: 1 }, { scaleY: 0, transformOrigin: 'bottom', duration: 0.55, ease: 'power3.inOut', stagger: 0.035, onComplete: () => gsap.set(o, { visibility: 'hidden' }) });
    } else {
      gsap.set(o, { visibility: 'visible' });
      gsap.fromTo(b, { scaleY: 0 }, { scaleY: 1, transformOrigin: 'top', duration: 0.42, ease: 'power3.in', stagger: 0.03, onComplete: done });
    }
  }
  function motion() {
    const ov = document.createElement('div');
    ov.className = 'bars'; ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = '<i></i>'.repeat(8);
    document.body.append(ov);
    bars('out');
    addEventListener('pageshow', (e) => e.persisted && bars('out'));
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || /^(tel|mailto):/.test(a.href) || (url.pathname === location.pathname && url.hash)) return;
      e.preventDefault();
      bars('in', () => (location.href = a.href));
    });

    if (!window.gsap) { $$('[data-reveal]').forEach((n) => (n.style.opacity = 1)); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !reduce) {
      const lenis = new Lenis({ lerp: 0.11 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      window.__lenis = lenis;
    }
    if (reduce) { gsap.set('[data-reveal]', { opacity: 1 }); return; }
    // word-split headings
    $$('[data-split]').forEach((h) => {
      h.innerHTML = h.innerHTML.split(/(<br>|\s+)/).map((w) => (w === '<br>' ? w : /^\s+$/.test(w) || !w ? w : `<span class="w"><span>${w}</span></span>`)).join('');
      gsap.from($$('.w > span', h), { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.05, scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%',
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
    });
    $$('[data-parallax]').forEach((el) => {
      gsap.fromTo(el, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: el.parentElement, scrub: true } });
    });
    $$('[data-count]').forEach((el) => {
      const to = +el.dataset.count, o = { v: 0 };
      gsap.to(o, { v: to, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => (el.textContent = Math.round(o.v) + (el.dataset.suffix || '')) });
    });
    // tilt
    $$('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, { rotateY: x * 8, rotateX: -y * 8, duration: 0.5, ease: 'power2.out', transformPerspective: 900 });
      });
      card.addEventListener('pointerleave', () => gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.7, ease: 'elastic.out(1,.5)' }));
    });
  }

  function demoClock() {
    const t = nowSA();
    if (!t.fake) return;
    const b = document.createElement('a');
    b.className = 'demo-clock'; b.href = '?now=live';
    b.textContent = `Preview time: ${DAYS[t.day]} ${fmtH(t.h)} · back to live`;
    document.body.append(b);
  }

  window.PBUI = { $, $$, DAYS, DAY3, shedById, nowSA, fmtH, status, marketStatus, esc, pad, telHref, waHref, vendorCard, mountPlan, mountWeek, initials, reduce };

  document.addEventListener('DOMContentLoaded', () => {
    header(); footer(); demoClock();
    document.dispatchEvent(new CustomEvent('pb:ready'));
    motion();
  });
})();
