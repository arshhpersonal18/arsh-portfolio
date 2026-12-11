
(function () {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(hover: none), (pointer: coarse)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced) root.classList.add('reduced');

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => [...(c || document).querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  
  if (reduced) {
    root.classList.add('loaded');
  } else {
    // Intro loader: once per browser session, not on every page navigation.
    let seen = false;
    try { seen = sessionStorage.getItem('portfolio_seen') === '1'; } catch (_) {}
    if (seen) {
      root.classList.add('loaded');
    } else {
      try { sessionStorage.setItem('portfolio_seen', '1'); } catch (_) {}
      const arrive = () => setTimeout(() => root.classList.add('loaded'), 500);
      if (document.readyState === 'complete') arrive();
      else addEventListener('load', arrive, { once: true });
      setTimeout(() => root.classList.add('loaded'), 2600);
    }
  }

  
  const toastIcons = {
    success: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>',
    error: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>',
    info: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/></svg>',
  };

  const toastsBox = $('.toasts');

  function showToast({ title, message = '', type = 'info', duration = 4200 }) {
    if (!toastsBox) return;
    const el = document.createElement('div');
    el.className = 'toast toast--' + type;
    el.innerHTML =
      '<span class="toast-icon">' + (toastIcons[type] || toastIcons.info) + '</span>' +
      '<span class="toast-body"><span class="toast-title"></span>' +
      (message ? '<span class="toast-msg"></span>' : '') + '</span>' +
      '<button class="toast-close" aria-label="Dismiss notification">' +
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

    el.querySelector('.toast-title').textContent = title;
    if (message) el.querySelector('.toast-msg').textContent = message;

    toastsBox.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));

    let killed = false;
    const kill = () => {
      if (killed) return;
      killed = true;
      el.classList.remove('is-in');
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 600);
    };
    el.querySelector('.toast-close').addEventListener('click', kill);
    if (duration > 0) setTimeout(kill, duration);
  }

  window.showToast = showToast;

  
  function splitWords(el) {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(' ').forEach((word, i) => {
      const mask = document.createElement('span');
      mask.className = 'w';
      mask.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'wi';
      inner.textContent = word;
      inner.style.setProperty('--i', i);
      mask.appendChild(inner);
      
      el.appendChild(mask);
      el.appendChild(document.createTextNode(' '));
    });
  }
  $$('[data-split]').forEach(splitWords);

  
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });

  $$('[data-reveal], [data-split]').forEach((el) => io.observe(el));

  
  const cio = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      cio.unobserve(e.target);
      const el = e.target;
      const end = parseFloat(el.dataset.count);
      if (reduced) { el.textContent = end; continue; }
      const t0 = performance.now();
      const dur = 1500;
      (function tick(t) {
        const k = clamp((t - t0) / dur, 0, 1);
        const ease = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(end * ease);
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => cio.observe(el));

  
  $$('.skill-card').forEach((card) => {
    $$('.bar-fill', card).forEach((fill, i) => {
      fill.style.setProperty('--level', (parseFloat(fill.dataset.level) || 50) / 100);
      fill.style.setProperty('--i', i);
    });
  });

  
  const nav = $('#site-nav');
  const navLinks = $$('.nav-link');
  const pill = $('.nav-pill');
  const burger = $('#burger');
  const mobileMenu = $('#mobile-menu');

  // Multipage: the current page's link carries aria-current="page" in the HTML.
  const activeLink = navLinks.find((a) => a.hasAttribute('aria-current')) || navLinks[0] || null;

  function movePill() {
    const navCollapsed = matchMedia('(max-width: 860px)').matches;
    if (!pill || !activeLink || coarse || navCollapsed) return;
    pill.style.width = activeLink.offsetWidth + 'px';
    pill.style.transform = 'translateY(-50%) translateX(' + activeLink.offsetLeft + 'px) scaleX(1)';
    pill.classList.add('is-set');
  }

  document.fonts && document.fonts.ready.then(() => { movePill(); measure(); });
  addEventListener('resize', () => { movePill(); measure(); }, { passive: true });

  
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.setAttribute('aria-hidden', String(!open));
    if (open) {
      const first = mobileMenu.querySelector('a');
      setTimeout(() => first && first.focus(), 300);
    } else {
      burger.focus();
    }
  }
  if (burger && mobileMenu) {
    burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    $$('a', mobileMenu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); return; }
      if (e.key === 'Tab') {
        const focusables = $$('a, button', mobileMenu);
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
      }
    });
  }

  
  const state = { target: scrollY, smooth: scrollY, max: 1, lastScrolled: null };

  function measure() {
    state.max = Math.max(1, root.scrollHeight - innerHeight);
  }
  addEventListener('scroll', () => { state.target = scrollY; }, { passive: true });
  addEventListener('resize', measure, { passive: true });
  measure();

  const pins = $$('[data-pin]').map((sec) => ({
    sec,
    stage: $('[data-pin-stage]', sec),
    track: $('[data-pin-track]', sec),
  }));

  function updatePins() {
    if (coarse) return; 
    for (const p of pins) {
      const r = p.sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const total = r.height - innerHeight;
      const prog = clamp(-r.top / total, 0, 1);
      const dist = p.track.scrollWidth - p.stage.clientWidth;
      p.track.style.transform = 'translate3d(' + (-dist * prog).toFixed(1) + 'px,0,0)';
    }
  }

  const timelines = $$('[data-timeline]');
  function updateTimelines() {
    for (const el of timelines) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const tp = clamp((innerHeight * 0.78 - r.top) / r.height, 0, 1);
      el.style.setProperty('--tp', tp.toFixed(4));
    }
  }

  const pxEls = $$('[data-parallax]').map((el) => ({
    el, speed: parseFloat(el.dataset.parallax) || 0.2, current: 0,
  }));
  function updateParallax() {
    for (const px of pxEls) {
      const r = px.el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const mid = r.top + r.height / 2 - innerHeight / 2;
      px.current = lerp(px.current, mid * px.speed, 0.12);
      px.el.style.transform = 'translate3d(0,' + px.current.toFixed(1) + 'px,0)';
    }
  }

  function updateNavScrolled() {
    const on = scrollY > 30;
    if (on !== state.lastScrolled) {
      state.lastScrolled = on;
      nav && nav.classList.toggle('is-scrolled', on);
    }
  }

  
  const cursorDot = $('.cursor-dot');
  const cursorRing = $('.cursor-ring');
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2, active: false };
  const cursorOn = finePointer && !reduced && !!cursorDot && !!cursorRing;
  if (cursorOn) root.classList.add('cursor-on');

  if (cursorOn) {
    addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });
    const HOT = 'a, button, input, textarea, [data-bubble], [data-tilt], .nav-link';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(HOT)) cursorRing.classList.add('is-active');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(HOT)) cursorRing.classList.remove('is-active');
    });
  }

  function updateCursor() {
    if (!cursorOn) return;
    cursorDot.style.transform = 'translate3d(' + (mouse.x - 3) + 'px,' + (mouse.y - 3) + 'px,0)';
    mouse.rx = lerp(mouse.rx, mouse.x, 0.16);
    mouse.ry = lerp(mouse.ry, mouse.y, 0.16);
    const s = cursorRing.classList.contains('is-active') ? 29 : 19;
    cursorRing.style.transform = 'translate3d(' + (mouse.rx - s) + 'px,' + (mouse.ry - s) + 'px,0)';
  }

  
  const lens = $('#lens');
  const magnifyZone = $('[data-magnify]');
  const lensState = { on: false, x: 0, y: 0, tx: 0, ty: 0, scale: 1.9, size: 220 };

  if (lens && magnifyZone && finePointer && !reduced) {
    const lensContent = $('.lens-content', lens);
    const setupClone = () => {
      lensContent.innerHTML = magnifyZone.innerHTML;
      lensContent.style.width = magnifyZone.offsetWidth + 'px';
    };
    document.fonts && document.fonts.ready.then(setupClone);
    setupClone();
    addEventListener('resize', setupClone, { passive: true });

    magnifyZone.addEventListener('pointerenter', () => {
      lensState.on = true;
      lens.classList.add('is-visible');
    });
    magnifyZone.addEventListener('pointermove', (e) => {
      const r = magnifyZone.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      lensState.tx = e.clientX;
      lensState.ty = e.clientY;
      if (!lensState.on) { lensState.x = e.clientX; lensState.y = e.clientY; }
      const s = lensState.scale, L = lensState.size;
      lensContent.style.transform =
        'translate(' + (L / 2 - x * s) + 'px,' + (L / 2 - y * s) + 'px) scale(' + s + ')';
    });
    magnifyZone.addEventListener('pointerleave', () => {
      lensState.on = false;
      lens.classList.remove('is-visible');
    });
  }

  function updateLens() {
    if (!lensState.on) return;
    lensState.x = lerp(lensState.x, lensState.tx, 0.22);
    lensState.y = lerp(lensState.y, lensState.ty, 0.22);
    const L = lensState.size;
    lens.style.left = (lensState.x - L / 2) + 'px';
    lens.style.top = (lensState.y - L / 2) + 'px';
  }

  
  const bubbles = $$('[data-bubble]').map((el) => ({
    el, anchor: el.parentElement,
    dx: 0, dy: 0, vx: 0, vy: 0,
    dragging: false, grabX: 0, grabY: 0,
    phase: Math.random() * Math.PI * 2,
  }));

  bubbles.forEach((b) => {
    const rect = () => b.anchor.getBoundingClientRect();
    b.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.el.setPointerCapture(e.pointerId);
      b.dragging = true;
      b.el.classList.add('is-drag');
      const r = rect();
      b.grabX = e.clientX - (r.left + r.width / 2 + b.dx);
      b.grabY = e.clientY - (r.top + r.height / 2 + b.dy);
      b.vx = 0; b.vy = 0;
    });
    b.el.addEventListener('pointermove', (e) => {
      if (!b.dragging) return;
      const r = rect();
      const nx = e.clientX - b.grabX - (r.left + r.width / 2);
      const ny = e.clientY - b.grabY - (r.top + r.height / 2);
      b.vx = (nx - b.dx) * 0.4;
      b.vy = (ny - b.dy) * 0.4;
      b.dx = nx; b.dy = ny;
    });
    const release = () => { b.dragging = false; b.el.classList.remove('is-drag'); };
    b.el.addEventListener('pointerup', release);
    b.el.addEventListener('pointercancel', release);
  });

  function updateBubbles(t) {
    for (const b of bubbles) {
      if (!b.dragging) {
        
        const ix = Math.sin(t * 0.0006 + b.phase) * 10;
        const iy = Math.cos(t * 0.0005 + b.phase * 1.4) * 14;

        
        let px = 0, py = 0;
        if (mouse.active && !coarse) {
          const r = b.anchor.getBoundingClientRect();
          const cx = r.left + r.width / 2 + b.dx;
          const cy = r.top + r.height / 2 + b.dy;
          const size = b.el.offsetWidth || 100;
          const range = size / 2 + 80;
          const dx = cx - mouse.x, dy = cy - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < range && d > 0.01) {
            const f = 1 - d / range;
            px = (dx / d) * f * 52;
            py = (dy / d) * f * 52;
          }
        }

        b.vx += (ix + px - b.dx) * 0.016;
        b.vy += (iy + py - b.dy) * 0.016;
        b.vx *= 0.9; b.vy *= 0.9;
        b.dx += b.vx; b.dy += b.vy;
      }
      b.el.style.transform = 'translate3d(' + b.dx.toFixed(1) + 'px,' + b.dy.toFixed(1) + 'px,0)';
    }
  }

  
  if (finePointer && !reduced) {
    $$('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.32;
        const y = (e.clientY - r.top - r.height / 2) * 0.32;
        btn.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  
  if (finePointer && !reduced) {
    $$('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 7;
        card.style.transform = 'perspective(800px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  
  $$('[data-ripple]').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      const r = btn.getBoundingClientRect();
      const span = document.createElement('span');
      span.className = 'ripple';
      const size = Math.max(r.width, r.height);
      span.style.width = span.style.height = size + 'px';
      span.style.left = (e.clientX - r.left - size / 2) + 'px';
      span.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(span);
      span.addEventListener('animationend', () => span.remove());
    });
  });

  
  const form = $('#contact-form');
  if (form) {
    const setError = (input, msg) => {
      const field = input.closest('.field');
      field.classList.toggle('invalid', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      field.querySelector('.field-error').textContent = msg || '';
    };
    ['cf-name', 'cf-email', 'cf-msg'].forEach((id) => {
      const input = $('#' + id);
      input.addEventListener('input', () => setError(input, ''));
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#cf-name'), email = $('#cf-email'), msg = $('#cf-msg');
      let bad = null;

      if (!name.value.trim()) { setError(name, 'Tell me your name — I like knowing who I build for.'); bad = bad || name; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { setError(email, 'That email doesn\u2019t look quite right.'); bad = bad || email; }
      if (msg.value.trim().length < 10) { setError(msg, 'Give me at least a sentence to dream on.'); bad = bad || msg; }

      if (bad) {
        bad.focus();
        showToast({ type: 'error', title: 'Almost there', message: 'A couple of fields need attention.' });
        return;
      }

      const btn = $('.btn-send', form);
      btn.classList.add('sending');
      btn.disabled = true;
      const firstName = name.value.trim().split(' ')[0];
      const payload = { name: name.value.trim(), email: email.value.trim(), message: msg.value.trim() };

      // 1) Try the database first (contact_messages table + anon insert policy).
      let delivered = false;
      const cfg = window.PORTFOLIO_CONFIG || {};
      if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
        try {
          const res = await fetch(cfg.supabaseUrl + '/rest/v1/contact_messages', {
            method: 'POST',
            headers: {
              'apikey': cfg.supabaseAnonKey,
              'Authorization': 'Bearer ' + cfg.supabaseAnonKey,
              'Content-Type': 'application/json',
              'Prefer': 'return=minimal',
            },
            body: JSON.stringify(payload),
          });
          delivered = res.ok;
        } catch (_) { delivered = false; }
      }

      btn.classList.remove('sending');
      btn.disabled = false;

      if (delivered) {
        form.reset();
        showToast({
          type: 'success',
          title: 'Message received',
          message: 'Thanks, ' + firstName + ' — I usually reply within 24 hours.',
          duration: 5200,
        });
        return;
      }

      // 2) Fallback: hand the message to the visitor's mail app, prefilled.
      const emailLink = document.querySelector('.js-dyn-email-link');
      const to = ((emailLink && emailLink.getAttribute('href')) || '').replace(/^mailto:/, '') || 'hello@arshitgautam.dev';
      const subject = encodeURIComponent('Portfolio enquiry — ' + payload.name);
      const body = encodeURIComponent(payload.message + '\n\n— ' + payload.name + '\n' + payload.email);
      window.location.href = 'mailto:' + to + '?subject=' + subject + '&body=' + body;
      showToast({
        type: 'info',
        title: 'Opening your mail app',
        message: 'The message is prefilled — press send and it lands in my inbox.',
        duration: 5600,
      });
    });
  }

  
  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; }
      catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (_) {}
        ta.remove();
      }
      showToast(ok
        ? { type: 'success', title: 'Copied', message: text + ' is on your clipboard.' }
        : { type: 'error', title: 'Couldn\u2019t copy', message: 'Your browser blocked it — the address is right there though.' });
    });
  });

  
  $$('[data-cv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cv = [
        'ARSHIT GAUTAM — CREATIVE DEVELOPER & DESIGNER',
        'hello@arshitgautam.dev · India · available worldwide',
        '',
        'PROFILE',
        'Creative developer crafting immersive web experiences in pure',
        'HTML, CSS and JavaScript — interfaces where light, motion and',
        'physics make digital software feel tangible and alive.',
        '',
        'JOURNEY & MILESTONES (2026)',
        '2026 — Present   Exploring New Opportunities & Collaborative Roles',
        '2026             Shipped Core Projects: Cricscore Pro, SatyaSetu, MovieBox,',
        '                 GamesHUB, A-invoice, and SoundBox.',
        '2026             Full-Stack Foundations: Cloud APIs, Database Architecture,',
        '                 Supabase, and Canvas 2D interaction engines.',
        '2026             Started Development Journey with raw web craft.',
        '',
        'CORE SKILLS & TECHNOLOGIES',
        'Languages:      JavaScript (ES2024), TypeScript, HTML5, CSS3',
        'Interactive:    Canvas 2D, Web Animation, Web Audio, SVG, Physics Simulation',
        'Design:         UI/UX Design, Figma, Glassmorphic Systems, Responsive Layouts',
        'Systems & Data: Supabase, REST APIs, Git, Performance Optimization, WCAG',
      ].join('\n');

      const blob = new Blob([cv], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'Arshit-Gautam-CV.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      showToast({ type: 'success', title: 'CV downloaded', message: 'Arshit-Gautam-CV.txt saved to your device.' });
    });
  });

  
  const CASE_STUDIES = {
    'cricscore-pro': {
      title: 'Cricscore Pro',
      category: 'apps',
      year: '2026',
      status: 'Shipped',
      short: 'A high-speed cricket scoring and match-management application built for instantaneous ball-by-ball score tracking and tournament analytics.',
      tags: ['Web App', 'JavaScript', 'Local Storage', 'Responsive UI'],
      features: [
        'Instantaneous ball-by-ball score recording with undo/redo capability',
        'Dynamic run rate, required run rate, and player strike-rate calculations',
        'Comprehensive tournament management with auto-generated fixtures and tables',
        'Offline-first persistence preserving state across browser reloads'
      ],
      challenges: 'Handling rapid score inputs during high-stress live sports events while guaranteeing zero state corruption and zero interface stutter.',
      solutions: 'Architected an event-sourced match state machine with immutable score snapshots and instant local recovery pipelines.',
      takeaways: 'Streamlined input layouts and tactile keyboard shortcuts drastically reduce operator error in live data collection apps.',
      liveUrl: '',
      githubUrl: ''
    },
    'satyasetu': {
      title: 'SatyaSetu',
      category: 'web',
      year: '2026',
      status: 'Shipped',
      short: 'A public-interest information and portal platform prioritizing accessible typography, high contrast, and responsive reliability.',
      tags: ['Web Design', 'Responsive UI', 'JavaScript', 'Accessibility'],
      features: [
        'Strict WCAG 2.1 AAA accessible contrast ratios and readable font hierarchies',
        'Low-bandwidth performance footprint under 25kB initial CSS/JS payload',
        'Semantic HTML5 structure with comprehensive ARIA landmark attributes',
        'Fluid responsive layout scaling from 320px smartphones to 4K displays'
      ],
      challenges: 'Delivering authoritative content gracefully to users on low-powered mobile devices over unstable 2G/3G connections.',
      solutions: 'Adopted zero-dependency vanilla CSS architecture, semantic DOM structuring, and asynchronous font hydration with system font fallbacks.',
      takeaways: 'Accessibility and performance are two sides of the same coin; building for constraints yields an exceptional experience for all users.',
      liveUrl: '',
      githubUrl: ''
    },
    'moviebox': {
      title: 'MovieBox',
      category: 'web',
      year: '2026',
      status: 'Shipped',
      short: 'A movie discovery web application integrating external media databases with debounced search, genre exploration, and detailed modal overlays.',
      tags: ['API Integration', 'Responsive UI', 'JavaScript', 'CSS Grid'],
      features: [
        'Live debounced search with instant visual feedback and predictive suggestions',
        'Dynamic modal views with cast details, trailers, and ratings breakdowns',
        'Responsive poster grids utilizing CSS Grid auto-fit and clamp sizing',
        'Client-side caching layer avoiding redundant network API requests'
      ],
      challenges: 'Preventing cumulative layout shift (CLS) and managing image loading latency across hundreds of third-party movie poster assets.',
      solutions: 'Implemented intrinsic aspect-ratio wrappers with glassmorphic skeleton shimmer loaders and responsive srcset image negotiation.',
      takeaways: 'Optimistic UI rendering combined with smooth skeleton placeholders creates the psychological perception of zero-latency loading.',
      liveUrl: '',
      githubUrl: ''
    },
    'gameshub': {
      title: 'GamesHUB',
      category: 'ui-ux',
      year: '2026',
      status: 'Shipped',
      short: 'A gaming portal and discovery catalog featuring an editorial dark glass aesthetic, platform filters, and micro-interactions.',
      tags: ['UI Design', 'Responsive', 'JavaScript', 'Glassmorphism'],
      features: [
        'Sleek glassmorphic card layouts with custom border highlights and soft glows',
        'Multi-axis game filtering by platform, release era, and genre',
        'Keyboard-accessible card navigation with visible high-contrast focus rings',
        'Subtle 3D perspective tilt reactions on desktop pointer movements'
      ],
      challenges: 'Maintaining 60fps rendering while displaying multiple glass-filtered surfaces with complex backdrop filters.',
      solutions: 'Utilized layered semi-transparent alpha tints and hardware-accelerated CSS transforms rather than deeply nested backdrop-blur filters.',
      takeaways: 'Visual polish must be backed by strict performance profiling; controlled subtlety beats aggressive GPU-heavy effects every time.',
      liveUrl: '',
      githubUrl: ''
    },
    'a-invoice': {
      title: 'A-invoice',
      category: 'apps',
      year: '2026',
      status: 'Shipped',
      short: 'A modern invoice and billing application prototype featuring cloud authentication, automated tax calculations, and PDF export.',
      tags: ['Firebase', 'AI Features', 'Web App', 'PDF Generation'],
      features: [
        'Real-time subtotal, discount, and multi-tier tax computation engine',
        'Dynamic line-item manipulation with drag reordering and unit presets',
        'Client directory integration with quick-fill contact and currency metadata',
        'Clean client-side print and vector PDF generation with tailored styling'
      ],
      challenges: 'Handling precision currency math in JavaScript floating-point arithmetic while ensuring crisp print document exports.',
      solutions: 'Built an integer-cents fixed-point calculation helper and created a dedicated print media stylesheet that strips interactive chrome.',
      takeaways: 'Business tools feel exponentially more enjoyable when designed with the care, speed, and feedback of consumer products.',
      liveUrl: '',
      githubUrl: ''
    },
    'soundbox': {
      title: 'SoundBox',
      category: 'apps',
      year: '2026',
      status: 'Shipped',
      short: 'A music and audio player interface concept exploring playlists, audio playback controls, cloud data sync, and dynamic artwork accents.',
      tags: ['Firebase', 'Music UI', 'Android + Web', 'Web Audio'],
      features: [
        'Fluid playback timeline scrubber with precise seek preview and buffering feedback',
        'Queue and playlist management with shuffle, repeat, and volume control',
        'Dynamic ambient backdrop that softly extracts tones from the active track artwork',
        'Responsive hybrid layout optimized for both desktop web and mobile viewports'
      ],
      challenges: 'Synchronizing interactive scrubbers and elapsed time displays with audio buffer events without creating jitter or UI lockups.',
      solutions: 'Separated audio time updates from visual rendering using an interpolated requestAnimationFrame progress loop with Web Audio API nodes.',
      takeaways: 'Audio-visual synchronization creates deep immersion; decoupling media logic from visual rendering preserves high frame rates.',
      liveUrl: '',
      githubUrl: ''
    }
  };

  
  window.PORTFOLIO_CASE_STUDIES = CASE_STUDIES;

  const projectModalBackdrop = $('#project-details-dialog');
  let lastActiveCard = null;

  function openProjectModal(id) {
    if (!projectModalBackdrop) return;
    const data = CASE_STUDIES[id] || {
      title: id.replace(/-/g, ' ').toUpperCase(),
      year: '2026',
      status: 'Shipped',
      short: 'Comprehensive case study and project breakdown.',
      tags: ['Web', 'Craft'],
      features: ['Modern web architecture', 'High-performance interactions'],
      challenges: 'Engineering constraints and responsiveness.',
      solutions: 'Tailored vanilla web solutions and clean architecture.',
      takeaways: 'Key technical insights and practical experience.',
      liveUrl: '',
      githubUrl: ''
    };

    $('#modal-project-title').textContent = data.title;
    $('#modal-project-year').textContent = data.year || '2026';
    $('#modal-project-status').textContent = data.status || 'Shipped';
    $('#modal-project-short').textContent = data.short;

    const tagsList = $('#modal-project-tags');
    tagsList.innerHTML = (data.tags || []).map(t => `<li>${t}</li>`).join('');

    const sections = $('#modal-project-sections');
    const featuresHtml = (data.features || []).map(f => `<li style="margin-bottom:6px;padding-left:14px;position:relative;"><span style="position:absolute;left:0;color:var(--faint);">•</span>${f}</li>`).join('');

    sections.innerHTML = `
      <div class="modal-section-block">
        <h4 class="modal-section-title">Key Highlights</h4>
        <ul class="modal-section-desc" style="list-style:none;">${featuresHtml}</ul>
      </div>
      <div class="modal-section-block">
        <h4 class="modal-section-title">Technical Architecture &amp; Challenges</h4>
        <p class="modal-section-desc">${data.challenges}</p>
      </div>
      <div class="modal-section-block">
        <h4 class="modal-section-title">Solutions &amp; Key Takeaways</h4>
        <p class="modal-section-desc">${data.solutions} ${data.takeaways}</p>
      </div>
    `;

    const liveBtn = $('#modal-project-live');
    const gitBtn = $('#modal-project-github');
    // Only surface action links that point somewhere real — no placeholder URLs.
    const realUrl = (u) => !!u && u !== '#' &&
      !/^https?:\/\/(www\.)?(arshitgautam\.dev|github\.com)\/?$/i.test(u);
    if (liveBtn) {
      const u = data.liveUrl || '';
      liveBtn.style.display = realUrl(u) ? '' : 'none';
      if (realUrl(u)) liveBtn.href = u;
    }
    if (gitBtn) {
      const u = data.githubUrl || '';
      gitBtn.style.display = realUrl(u) ? '' : 'none';
      if (realUrl(u)) gitBtn.href = u;
    }

    projectModalBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';

    const closeBtn = $('#project-modal-close');
    if (closeBtn) setTimeout(() => closeBtn.focus(), 150);
  }

  function closeProjectModal() {
    if (!projectModalBackdrop) return;
    projectModalBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastActiveCard && typeof lastActiveCard.focus === 'function') {
      lastActiveCard.focus();
    }
  }

  
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-project]');
    if (trigger) {
      e.preventDefault();
      const id = trigger.dataset.openProject;
      lastActiveCard = trigger.closest('.project-card') || trigger;
      openProjectModal(id);
      return;
    }
    const card = e.target.closest('.project-card');
    if (card && !e.target.closest('a[href^="http"], button[data-ripple]')) {
      const id = card.dataset.projectId;
      if (id) {
        lastActiveCard = card;
        openProjectModal(id);
      }
    }
  });

  
  if (projectModalBackdrop) {
    const closeBtn = $('#project-modal-close');
    const closeAction = $('#modal-project-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeProjectModal);
    if (closeAction) closeAction.addEventListener('click', closeProjectModal);
    projectModalBackdrop.addEventListener('click', (e) => {
      if (e.target === projectModalBackdrop) closeProjectModal();
    });
  }

  
  const filterBtns = $$('.project-filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      const filter = btn.dataset.filter;
      const cards = $$('.project-card');
      cards.forEach(card => {
        const cat = (card.dataset.category || 'other').toLowerCase();
        const matches = filter === 'all' || cat === filter;
        card.classList.toggle('is-filtered-out', !matches);
      });
      
      measure();
    });
  });

  
  function scrollToTarget(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const navH = 72;
    const top = target.getBoundingClientRect().top + window.scrollY;

    const offset = id === 'projects' ? top : Math.max(0, top - navH);
    window.scrollTo({
      top: offset,
      behavior: reduced ? 'auto' : 'smooth'
    });
    if (history.pushState) history.pushState(null, '', '#' + id);
  }

  /* Multipage navigation — scroll when the target is on this page,
     otherwise jump to the page (with an optional section hash). */
  const PAGES = {
    home:    { file: 'index.html' },
    work:    { file: 'work.html',    hash: 'projects' },
    about:   { file: 'about.html' },
    sandbox: { file: 'sandbox.html' },
    contact: { file: 'contact.html' },
  };

  function currentPageFile() {
    const path = decodeURIComponent(location.pathname.split('/').pop() || '');
    return path || 'index.html';
  }

  function goPage(key) {
    const p = PAGES[key];
    if (!p) return;
    if (currentPageFile() === p.file) {
      if (p.hash && document.getElementById(p.hash)) scrollToTarget(p.hash);
      else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    } else {
      location.href = p.file + (p.hash ? '#' + p.hash : '');
    }
  }
  window.goPage = goPage;

  
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;

    // Same-page anchor: smooth scroll.
    if (href.charAt(0) === '#') {
      const target = document.getElementById(href.slice(1));
      if (target) {
        e.preventDefault();
        scrollToTarget(href.slice(1));
        if (document.body.classList.contains('menu-open')) setMenu(false);
      }
      return;
    }

    // Same-page file link (e.g. "Work" while already on work.html): scroll, don't reload.
    const hashIdx = href.indexOf('#');
    const file = hashIdx === -1 ? href : href.slice(0, hashIdx);
    const hash = hashIdx === -1 ? '' : href.slice(hashIdx + 1);
    if (file === currentPageFile()) {
      e.preventDefault();
      if (hash && document.getElementById(hash)) scrollToTarget(hash);
      else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      if (document.body.classList.contains('menu-open')) setMenu(false);
    }
  });

  
  function handleUrlHash() {
    if (location.hash && location.hash.length > 1) {
      const hash = location.hash.slice(1);
      setTimeout(() => scrollToTarget(hash), 150);
    }
  }
  window.addEventListener('hashchange', handleUrlHash);
  if (document.readyState === 'complete') handleUrlHash();
  else window.addEventListener('load', handleUrlHash);

  
  const sandboxCanvas = $('#sandbox-canvas');
  if (sandboxCanvas) {
    const sCtx = sandboxCanvas.getContext('2d');
    const sDpr = Math.min(window.devicePixelRatio || 1, 2);
    let sW = 0, sH = 0;
    let sNodes = [];
    let sRunning = false;
    let sRafId = 0;
    let sPaused = false;
    let sForceAttract = true;
    let sDrawLines = true;
    let sVisualMode = 'constellation'; 
    let sMouse = { x: -9999, y: -9999, active: false };
    let sLastTime = performance.now();
    let sFpsCounter = 0;
    let sFpsTime = performance.now();
    const fpsBadge = $('#sb-fps');

    function resizeSandbox() {
      if (!sandboxCanvas.parentElement) return;
      sW = sandboxCanvas.parentElement.clientWidth;
      sH = sandboxCanvas.parentElement.clientHeight;
      sandboxCanvas.width = sW * sDpr;
      sandboxCanvas.height = sH * sDpr;
      sCtx.setTransform(sDpr, 0, 0, sDpr, 0, 0);
      initSandboxNodes();
    }

    function initSandboxNodes() {
      sNodes = [];
      const count = document.body.classList.contains('perf-mode')
        ? (sW < 600 ? 24 : 45)
        : (sW < 600 ? 40 : 85);

      for (let i = 0; i < count; i++) {
        sNodes.push({
          x: Math.random() * sW,
          y: Math.random() * sH,
          vx: (Math.random() - 0.5) * 0.9,
          vy: (Math.random() - 0.5) * 0.9,
          r: Math.random() * 2 + 1.2,
          hue: Math.random() * 40 - 20,
          energy: Math.random(),
          pulsePhase: Math.random() * Math.PI * 2
        });
      }
    }

    function sandboxLoop(t) {
      if (!sRunning) return;
      sRafId = requestAnimationFrame(sandboxLoop);
      if (sPaused) return;

      
      sFpsCounter++;
      if (t - sFpsTime >= 1000) {
        if (fpsBadge) fpsBadge.textContent = sFpsCounter + ' FPS';
        sFpsCounter = 0;
        sFpsTime = t;
      }

      sCtx.clearRect(0, 0, sW, sH);

      const maxDist = sVisualMode === 'neural' ? 140 : 100;
      const isPerfMode = document.body.classList.contains('perf-mode');

      
      for (const n of sNodes) {
        n.x += n.vx;
        n.y += n.vy;

        
        if (n.x < 0 || n.x > sW) n.vx *= -1;
        if (n.y < 0 || n.y > sH) n.vy *= -1;

        
        if (sMouse.active) {
          const dx = sMouse.x - n.x;
          const dy = sMouse.y - n.y;
          const dist = Math.hypot(dx, dy);
          const range = 180;
          if (dist < range && dist > 1) {
            const force = (1 - dist / range) * (sForceAttract ? 0.08 : -0.18);
            n.vx += (dx / dist) * force;
            n.vy += (dy / dist) * force;
          }
        }

        
        n.vx *= 0.985;
        n.vy *= 0.985;
      }

      
      if (sDrawLines && !isPerfMode) {
        sCtx.lineWidth = sVisualMode === 'quantum' ? 0.9 : 0.6;
        for (let i = 0; i < sNodes.length; i++) {
          for (let j = i + 1; j < sNodes.length; j++) {
            const a = sNodes[i], b = sNodes[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            if (dist < maxDist) {
              const alpha = (1 - dist / maxDist) * (sVisualMode === 'quantum' ? 0.35 : 0.18);
              if (sVisualMode === 'quantum') {
                sCtx.strokeStyle = `rgba(180, 210, 255, ${alpha.toFixed(3)})`;
              } else if (sVisualMode === 'neural') {
                sCtx.strokeStyle = `rgba(140, 230, 200, ${alpha.toFixed(3)})`;
              } else {
                sCtx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
              }
              sCtx.beginPath();
              sCtx.moveTo(a.x, a.y);
              sCtx.lineTo(b.x, b.y);
              sCtx.stroke();
            }
          }
        }
      }

      
      for (const n of sNodes) {
        sCtx.beginPath();
        sCtx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        if (sVisualMode === 'quantum') {
          sCtx.fillStyle = 'rgba(210, 230, 255, 0.85)';
        } else if (sVisualMode === 'neural') {
          sCtx.fillStyle = 'rgba(100, 240, 180, 0.85)';
        } else {
          sCtx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        }
        sCtx.fill();
      }
    }

    
    sandboxCanvas.addEventListener('pointermove', (e) => {
      const r = sandboxCanvas.getBoundingClientRect();
      sMouse.x = e.clientX - r.left;
      sMouse.y = e.clientY - r.top;
      sMouse.active = true;
    });
    sandboxCanvas.addEventListener('pointerleave', () => {
      sMouse.active = false;
      sMouse.x = -9999; sMouse.y = -9999;
    });

    
    const forceBtn = $('#sb-force-btn');
    const forceLabel = $('#sb-force-label');
    if (forceBtn && forceLabel) {
      forceBtn.addEventListener('click', () => {
        sForceAttract = !sForceAttract;
        forceLabel.textContent = sForceAttract ? 'Attract' : 'Repel';
        showToast({ type: 'info', title: 'Sandbox Force', message: `Mouse force mode: ${sForceAttract ? 'Attract' : 'Repel'}` });
      });
    }

    const linesBtn = $('#sb-lines-btn');
    const linesLabel = $('#sb-lines-label');
    if (linesBtn && linesLabel) {
      linesBtn.addEventListener('click', () => {
        sDrawLines = !sDrawLines;
        linesLabel.textContent = sDrawLines ? 'On' : 'Off';
      });
    }

    const modeSelect = $('#sb-visual-mode');
    if (modeSelect) {
      modeSelect.addEventListener('change', (e) => {
        sVisualMode = e.target.value;
      });
    }

    const playBtn = $('#sb-play-btn');
    const playLabel = $('#sb-play-label');
    if (playBtn && playLabel) {
      playBtn.addEventListener('click', () => {
        sPaused = !sPaused;
        playLabel.textContent = sPaused ? 'Play' : 'Pause';
      });
    }

    const resetBtn = $('#sb-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        initSandboxNodes();
        showToast({ type: 'info', title: 'Sandbox', message: 'Nodes reset to initial state.' });
      });
    }

    
    const sandboxObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (!sRunning) {
            sRunning = true;
            sRafId = requestAnimationFrame(sandboxLoop);
          }
        } else {
          sRunning = false;
          cancelAnimationFrame(sRafId);
        }
      }
    }, { threshold: 0.1 });
    sandboxObserver.observe(sandboxCanvas.parentElement);

    window.addEventListener('resize', resizeSandbox);
    window.addEventListener('portfolio:perf-mode', resizeSandbox);
    resizeSandbox();
  }

  
  function initPerformanceMode() {
    const saved = localStorage.getItem('portfolio_perf_mode');
    const shouldEnable = saved === 'true';

    function setPerfMode(active) {
      document.body.classList.toggle('perf-mode', active);
      localStorage.setItem('portfolio_perf_mode', active ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent('portfolio:perf-mode', { detail: { active } }));

      $$('#perf-toggle-btn, #mobile-perf-toggle-btn').forEach(btn => {
        btn.classList.toggle('is-active', active);
      });

      showToast({
        type: 'info',
        title: active ? 'Performance Mode Enabled' : 'Performance Mode Disabled',
        message: active ? 'Reduced blur, simplified animations, optimized rendering.' : 'Full fidelity effects and ambient depth active.',
        duration: 3500
      });
    }

    if (shouldEnable) document.body.classList.add('perf-mode');

    $$('#perf-toggle-btn, #mobile-perf-toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const current = document.body.classList.contains('perf-mode');
        setPerfMode(!current);
      });
    });

    window.togglePerformanceMode = () => {
      const current = document.body.classList.contains('perf-mode');
      setPerfMode(!current);
    };
  }
  initPerformanceMode();

  
  function initCommandPalette() {
    const paletteBackdrop = $('#command-palette-dialog');
    const searchInput = $('#cmd-search-input');
    const resultsContainer = $('#cmd-results');
    if (!paletteBackdrop || !searchInput || !resultsContainer) return;

    const COMMANDS = [
      { id: 'nav-home', label: 'Go to Home', group: 'Navigation', icon: '<path d="M3 11l9-8 9 8M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10"/>', action: () => goPage('home') },
      { id: 'nav-work', label: 'Go to Selected Work', group: 'Navigation', icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>', action: () => goPage('work') },
      { id: 'nav-about', label: 'Go to About & Skills', group: 'Navigation', icon: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', action: () => goPage('about') },
      { id: 'nav-sandbox', label: 'Go to Creative Sandbox', group: 'Navigation', icon: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2L19 19M19 5l-2.8 2.8M7.8 16.2L5 19"/>', action: () => goPage('sandbox') },
      { id: 'nav-contact', label: 'Go to Contact', group: 'Navigation', icon: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>', action: () => goPage('contact') },

      { id: 'act-copy-email', label: 'Copy Email Address', group: 'Actions', icon: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>', action: async () => {
        const btn = document.querySelector('.js-copy-email-btn');
        if (btn) { btn.click(); return; }
        const link = document.querySelector('.js-dyn-email-link');
        const email = ((link && link.getAttribute('href')) || '').replace(/^mailto:/, '') || 'hello@arshitgautam.dev';
        try {
          await navigator.clipboard.writeText(email);
          showToast({ type: 'success', title: 'Copied', message: email + ' is on your clipboard.' });
        } catch (_) {
          showToast({ type: 'error', title: 'Couldn\u2019t copy', message: 'Your browser blocked it — the address is on the contact page.' });
        }
      }},
      { id: 'act-open-email', label: 'Send Email', group: 'Actions', icon: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>', action: () => {
        const link = document.querySelector('.js-dyn-email-link');
        const email = ((link && link.getAttribute('href')) || '').replace(/^mailto:/, '') || 'hello@arshitgautam.dev';
        window.location.href = 'mailto:' + email;
      }},
      { id: 'act-download-cv', label: 'Download Resume / CV', group: 'Actions', icon: '<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>', action: () => {
        const btn = document.querySelector('[data-cv]');
        if (btn) btn.click();
        else location.href = 'about.html';
      }},
      { id: 'act-perf', label: 'Toggle Performance Mode', group: 'Preferences', icon: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>', action: () => {
        if (window.togglePerformanceMode) window.togglePerformanceMode();
      }},
      { id: 'act-admin', label: 'Open Admin CMS Panel', group: 'System', icon: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', action: () => {
        window.location.href = 'admin.html';
      }}
    ];

    let selectedIndex = 0;
    let filteredCommands = [...COMMANDS];

    function renderCommandResults() {
      resultsContainer.innerHTML = '';
      if (!filteredCommands.length) {
        resultsContainer.innerHTML = '<div style="padding:24px;text-align:center;color:var(--faint);font-size:0.85rem;">No commands found.</div>';
        return;
      }

      let currentGroup = '';
      filteredCommands.forEach((cmd, i) => {
        if (cmd.group !== currentGroup) {
          currentGroup = cmd.group;
          const groupEl = document.createElement('div');
          groupEl.className = 'cmd-group-label';
          groupEl.textContent = currentGroup;
          resultsContainer.appendChild(groupEl);
        }

        const item = document.createElement('div');
        item.className = 'cmd-item' + (i === selectedIndex ? ' is-selected' : '');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', i === selectedIndex ? 'true' : 'false');
        item.innerHTML = `
          <div class="cmd-item-left">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${cmd.icon}</svg>
            <span>${cmd.label}</span>
          </div>
          <span class="cmd-shortcut-tag">${cmd.group === 'Navigation' ? 'Jump' : 'Action'}</span>
        `;
        item.addEventListener('click', () => {
          cmd.action();
          closePalette();
        });
        resultsContainer.appendChild(item);
      });
    }

    function openPalette() {
      paletteBackdrop.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      searchInput.value = '';
      filteredCommands = [...COMMANDS];
      selectedIndex = 0;
      renderCommandResults();
      setTimeout(() => searchInput.focus(), 120);
    }

    function closePalette() {
      paletteBackdrop.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.toLowerCase().trim();
      filteredCommands = COMMANDS.filter(c => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
      selectedIndex = 0;
      renderCommandResults();
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % Math.max(1, filteredCommands.length);
        renderCommandResults();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length);
        renderCommandResults();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
          closePalette();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      }
    });

    paletteBackdrop.addEventListener('click', (e) => {
      if (e.target === paletteBackdrop) closePalette();
    });

    const triggerBtn = $('#cmd-trigger-btn');
    if (triggerBtn) triggerBtn.addEventListener('click', openPalette);

    window.openCommandPalette = openPalette;
    window.closeCommandPalette = closePalette;
  }
  initCommandPalette();

  
  let gPrefixTime = 0;
  window.addEventListener('keydown', (e) => {
    
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable)) {
      if (e.key === 'Escape') {
        active.blur();
        closeProjectModal();
        if (window.closeCommandPalette) window.closeCommandPalette();
      }
      return;
    }

    
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.openCommandPalette) window.openCommandPalette();
      return;
    }

    
    if (e.key === 'Escape') {
      closeProjectModal();
      if (window.closeCommandPalette) window.closeCommandPalette();
      return;
    }

    
    if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      if (window.openCommandPalette) window.openCommandPalette();
      return;
    }

    
    const now = performance.now();
    if (e.key.toLowerCase() === 'g') {
      gPrefixTime = now;
      return;
    }

    if (now - gPrefixTime < 1000) {
      const k = e.key.toLowerCase();
      if (k === 'h') { e.preventDefault(); goPage('home'); }
      else if (k === 'w' || k === 'p') { e.preventDefault(); goPage('work'); }
      else if (k === 'a') { e.preventDefault(); goPage('about'); }
      else if (k === 's' || k === 'x') { e.preventDefault(); goPage('sandbox'); }
      else if (k === 'c') { e.preventDefault(); goPage('contact'); }
      gPrefixTime = 0;
    }
  });

  
  const konamiSeq = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let konamiIndex = 0;
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === konamiSeq[konamiIndex]) {
      konamiIndex++;
      if (konamiIndex === konamiSeq.length) {
        konamiIndex = 0;
        showToast({
          type: 'success',
          title: '✦ Secret Unlocked',
          message: 'Konami sequence detected! You have an eye for detail.',
          duration: 6000
        });
        document.body.classList.add('konami-glow');
        setTimeout(() => document.body.classList.remove('konami-glow'), 4000);
      }
    } else {
      konamiIndex = 0;
    }
  });

  console.log(
    '%cHey 👋\nYou\'re probably curious how this site works.\nBuilt with curiosity, code, and way too many browser tabs.\n\nPortfolio 2.0 · Arshit Gautam',
    'color: #f4f4f6; font-size: 13px; font-weight: 500; background: #0b0b10; padding: 12px 16px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.15); line-height: 1.6;'
  );

  /* ================= Footer year ================= */
  const yearEl = $('#footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ================= The loop ================= */
  if (!reduced) {
    let navInit = false;
    (function engine(t) {
      state.smooth += (state.target - state.smooth) * 0.1;
      if (Math.abs(state.target - state.smooth) < 0.1) state.smooth = state.target;
      root.style.setProperty('--scroll-p', (state.smooth / state.max).toFixed(4));

      updateNavScrolled();
      updatePins();
      updateTimelines();
      if (!coarse) updateParallax();
      updateBubbles(t || 0);
      updateLens();
      updateCursor();

      if (!navInit) { navInit = true; movePill(); }
      requestAnimationFrame(engine);
    })(0);
  } else {
    
    timelines.forEach((el) => el.style.setProperty('--tp', '1'));
    updateNavScrolled();
  }
})();

/* ============================================================
   PORTFOLIO DYNAMIC DATA LOADER (Supabase)
   Runs after the main app IIFE. Loads dynamic content from
   Supabase if configured, silently falls back to static HTML.
   ============================================================ */
(function () {
  'use strict';

  const CFG = window.PORTFOLIO_CONFIG || {};
  const SUPABASE_URL  = CFG.supabaseUrl     || '';
  const SUPABASE_ANON = CFG.supabaseAnonKey || '';
  if (!SUPABASE_URL || !SUPABASE_ANON) return; 

  const arrowSvg = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
  const ORDERED_TABLES = ['projects', 'skills', 'portfolio_stats', 'social_links'];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  async function sbGet(table, query = '') {
    
    
    const order = ORDERED_TABLES.includes(table) ? 'order=display_order.asc' : '';
    const qs = [order, query].filter(Boolean).join('&');
    try {
      const res = await fetch(
        SUPABASE_URL + '/rest/v1/' + table + (qs ? '?' + qs : ''),
        { headers: { 'apikey': SUPABASE_ANON, 'Authorization': 'Bearer ' + SUPABASE_ANON } }
      );
      if (!res.ok) return [];
      return res.json();
    } catch { return []; }
  }

  
  function projectCardHtml(p, i) {
    const desc = p.short_desc || p.full_desc || '';
    const tags = (p.technologies || []).map(t => `<li>${esc(t)}</li>`).join('');
    const rawUrl = p.project_url || p.github_url || '';
    const url = /^https?:\/\/(www\.)?(arshitgautam\.dev|github\.com)\/?$/i.test(rawUrl) ? '' : rawUrl;
    const projectId = p.slug || (p.name || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const category = (p.category || 'other').toLowerCase();

    // Register the case study so the modal can open for this project.
    if (window.PORTFOLIO_CASE_STUDIES) {
      window.PORTFOLIO_CASE_STUDIES[projectId] = {
        title: p.name,
        category: category,
        year: p.year || '2026',
        status: p.status || 'Shipped',
        short: desc,
        tags: p.technologies || ['Engineering'],
        features: p.features || [desc],
        challenges: p.challenges || 'Architectural performance optimization and clean responsiveness.',
        solutions: p.solutions || 'Engineered modular components with robust state handling.',
        takeaways: p.takeaways || 'Precision craft and performance-first architecture elevate user engagement.',
        liveUrl: p.project_url || '',
        githubUrl: p.github_url || ''
      };
    }

    const link = url
      ? `<a class="project-link slabo-13px-regular" href="${esc(url)}" target="_blank" rel="noopener noreferrer">View project ${arrowSvg}</a>`
      : `<button class="project-link slabo-13px-regular" type="button" data-open-project="${esc(projectId)}">View case study ${arrowSvg}</button>`;

    return `<article class="project-card glass" data-category="${esc(category)}" data-project-id="${esc(projectId)}" tabindex="0">
      <span class="project-index caacupe-one-regular" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div class="project-body">
        <p class="project-year slabo-13px-regular">${esc(p.year || '')}</p>
        <h3 class="project-title caacupe-one-regular">${esc(p.name)}</h3>
        <p class="project-desc slabo-13px-regular">${esc(desc)}</p>
        <ul class="project-tags slabo-13px-regular" aria-label="Technologies">${tags}</ul>
        <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-top:1.25rem;">
          ${link}
          ${url ? `<button class="project-link slabo-13px-regular" type="button" data-open-project="${esc(projectId)}" style="background:none;border:none;padding:0;cursor:pointer;color:var(--faint);">Deep dive →</button>` : ''}
        </div>
      </div>
    </article>`;
  }

  function renderProjects(projects) {
    const track = document.querySelector('#projects .pin-track');
    if (!track || !projects.length) return;
    const cards = projects.map(projectCardHtml);
    cards.push(`<div class="project-end">
      <p class="project-end-title caacupe-one-regular">Next: your project?</p>
      <a class="btn btn-primary" href="contact.html" data-ripple><span class="btn-label">Start a conversation</span></a>
    </div>`);
    track.innerHTML = cards.join('');
  }

  function renderFeatured(projects) {
    const grid = document.querySelector('#featured-work .work-grid');
    if (!grid || !projects.length) return;
    const featured = projects.filter((p) => p.featured);
    const picked = (featured.length ? featured : projects).slice(0, 3);
    grid.innerHTML = picked.map(projectCardHtml).join('');
  }

  
  const CATEGORY_GLYPHS = {
    Engineering: '<path d="M8 6l-5 6 5 6M16 6l5 6-5 6M13 4l-2 16"/>',
    Frontend:    '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 9h18M8 21h8"/>',
    Interactive: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2L19 19M19 5l-2.8 2.8M7.8 16.2L5 19"/>',
    Design:      '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>',
    Backend:     '<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>',
    Tools:       '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4 2.6-2.6z"/>',
    Other:       '<rect x="3" y="3" width="18" height="18" rx="3"/>',
  };

  function renderSkills(skills) {
    const grid = document.querySelector('.skills-grid');
    if (!grid || !skills.length) return;
    
    const groups = [];
    const byCat = {};
    skills.forEach(s => {
      const cat = s.category || 'Other';
      if (!byCat[cat]) { byCat[cat] = []; groups.push(cat); }
      byCat[cat].push(s);
    });
    grid.innerHTML = groups.map((cat, gi) => {
      const glyph = CATEGORY_GLYPHS[cat] || CATEGORY_GLYPHS.Other;
      const bars = byCat[cat].map(s => `
        <li class="bar">
          <span class="bar-row"><span class="bar-name slabo-13px-regular">${esc(s.name)}</span><span class="bar-pct slabo-13px-regular">${esc(s.level)}</span></span>
          <span class="bar-track"><span class="bar-fill" style="--level:${(s.level || 0) / 100};transform:scaleX(${(s.level || 0) / 100});"></span></span>
        </li>`).join('');
      return `<article class="skill-card glass in" style="--i:${gi}">
        <header class="skill-card-head">
          <span class="skill-glyph" aria-hidden="true">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg>
          </span>
          <h3 class="skill-title caacupe-one-regular">${esc(cat)}</h3>
        </header>
        <ul class="skill-bars">${bars}</ul>
      </article>`;
    }).join('');
  }

  async function loadPortfolioData() {
    
    const [projects, skills, stats, socialLinks, contactInfo, siteSettings] = await Promise.all([
      sbGet('projects', 'enabled=eq.true'),
      sbGet('skills', 'enabled=eq.true'),
      sbGet('portfolio_stats', 'visible=eq.true'),
      sbGet('social_links', 'enabled=eq.true'),
      sbGet('contact_info'),
      sbGet('site_settings'),
    ]);

    
    // Render into whichever containers exist on the current page.
    if (projects && projects.length) { renderProjects(projects); renderFeatured(projects); }
    if (skills && skills.length) renderSkills(skills);

    
    if (stats && stats.length) {
      stats.forEach(stat => {
        const countEl = document.querySelector(`[data-dyn-count="${stat.stat_key}"]`);
        const sufEl   = document.querySelector(`[data-dyn-suffix="${stat.stat_key}"]`);
        const labelEl = document.querySelector(`[data-dyn-label="${stat.stat_key}"]`);
        if (countEl) {
          countEl.dataset.count = stat.value;
          
          const end = parseFloat(stat.value);
          const t0 = performance.now();
          const dur = 1500;
          (function tick(t) {
            const k = Math.min((t - t0) / dur, 1);
            const ease = 1 - Math.pow(1 - k, 4);
            countEl.textContent = Math.round(end * ease);
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        }
        if (sufEl) sufEl.textContent = stat.suffix || '';
        if (labelEl) labelEl.textContent = stat.label;
      });
    }

    
    if (socialLinks && socialLinks.length) {
      const list = document.getElementById('dyn-social-list');
      if (list) {
        list.innerHTML = socialLinks.map(link =>
          `<li><a class="social-link slabo-13px-regular" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.display_name)} ${arrowSvg}</a></li>`
        ).join('');
      }
    }

    
    if (contactInfo && contactInfo[0]) {
      const info = contactInfo[0];
      if (info.email) {
        const emailLinks = document.querySelectorAll('.js-dyn-email-link');
        const copyBtns   = document.querySelectorAll('.js-copy-email-btn');
        emailLinks.forEach(link => {
          link.href = 'mailto:' + info.email;
          link.innerHTML = esc(info.email).replace('@', '@<wbr>');
        });
        copyBtns.forEach(btn => {
          btn.dataset.copy = info.email;
        });
      }
      
      const heading = document.querySelector('#contact .section-title');
      const sub     = document.querySelector('#contact .section-sub');
      if (heading && info.heading) heading.textContent = info.heading;
      if (sub && info.description) sub.textContent = info.description;
    }

    
    if (siteSettings && siteSettings.length) {
      const settings = {};
      siteSettings.forEach(s => { settings[s.setting_key] = s.value; });
      
      const statusChip = document.querySelector('.status-chip');
      if (statusChip && settings.availability_status) {
        const dot = statusChip.querySelector('.status-dot');
        statusChip.textContent = '';
        if (dot) statusChip.appendChild(dot);
        statusChip.appendChild(document.createTextNode(' ' + settings.availability_status));
      }
      
      
      
      if (settings.github_url) {
        document.querySelectorAll('.social-list a[href*="github.com"]').forEach(a => {
          a.href = settings.github_url;
        });
      }
      
      if (settings.portfolio_name) {
        document.title = document.title.replace(/^Arshit Gautam/, settings.portfolio_name);
      }
    }
  }

  
  if (document.readyState === 'complete') {
    setTimeout(loadPortfolioData, 100);
  } else {
    window.addEventListener('load', () => setTimeout(loadPortfolioData, 100), { once: true });
  }
})();
