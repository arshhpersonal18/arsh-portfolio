
(function () {
  'use strict';

  
  const CFG = window.PORTFOLIO_CONFIG || {};
  const SUPABASE_URL     = CFG.supabaseUrl     || '';
  const SUPABASE_ANON    = CFG.supabaseAnonKey || '';
  const EDGE_BASE        = CFG.edgeBase        || SUPABASE_URL;
  const EDGE_FN_URL      = EDGE_BASE ? EDGE_BASE + '/functions/v1/verify-admin' : '';
  const DEMO_MODE        = !SUPABASE_URL || !SUPABASE_ANON;

  
  let monitorTimer = null;

  async function checkSupabaseHealth() {
    const dot = $('#sb-status-dot');
    const text = $('#sb-status-text');
    const latencyEl = $('#sb-latency');
    if (!dot || !text || !latencyEl) return;

    if (DEMO_MODE) {
      dot.className = 'sb-status-dot offline';
      text.textContent = 'Local / Demo Mode';
      latencyEl.textContent = '0ms';
      return;
    }

    
    if (document.hidden) return;

    const t0 = performance.now();
    try {
      
      const res = await fetch(`${SUPABASE_URL}/rest/v1/site_settings?limit=1`, {
        method: 'GET',
        headers: {
          'apikey': SUPABASE_ANON,
          'Authorization': `Bearer ${SUPABASE_ANON}`
        },
        cache: 'no-store'
      });
      const t1 = performance.now();
      const latency = Math.round(t1 - t0);

      if (res.ok) {
        latencyEl.textContent = `${latency}ms`;
        if (latency < 200) {
          dot.className = 'sb-status-dot online';
          text.textContent = 'Connected (Fast)';
        } else if (latency < 600) {
          dot.className = 'sb-status-dot slow';
          text.textContent = 'Connected (Normal)';
        } else {
          dot.className = 'sb-status-dot slow';
          text.textContent = 'High Latency';
        }
      } else {
        dot.className = 'sb-status-dot error';
        text.textContent = `Error ${res.status}`;
        latencyEl.textContent = `${latency}ms`;
      }
    } catch (err) {
      dot.className = 'sb-status-dot offline';
      text.textContent = 'Offline / Unreachable';
      latencyEl.textContent = 'timeout';
    }
  }

  function initSupabaseMonitor() {
    checkSupabaseHealth();
    if (monitorTimer) clearInterval(monitorTimer);
    monitorTimer = setInterval(checkSupabaseHealth, 30000);

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkSupabaseHealth();
    });
  }

  
  async function sbFetch(path, opts = {}) {
    if (DEMO_MODE) throw new Error('Supabase not configured');
    const url = SUPABASE_URL + '/rest/v1/' + path;
    const res = await fetch(url, {
      ...opts,
      headers: {
        'apikey': SUPABASE_ANON,
        'Authorization': 'Bearer ' + SUPABASE_ANON,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(opts.headers || {}),
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || 'Supabase error');
    }
    return res.json();
  }

  
  async function edgeFetch(subPath, body) {
    if (!EDGE_FN_URL) throw new Error('Edge function not configured');
    const url = subPath ? EDGE_FN_URL + '/' + subPath : EDGE_FN_URL;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        
        
        
        ...(SUPABASE_ANON ? { 'apikey': SUPABASE_ANON, 'Authorization': 'Bearer ' + SUPABASE_ANON } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(data.error || 'Edge function error');
    return data;
  }

  
  const DEMO_KEY = 'ag_admin_demo_data';
  function demoGet(table) {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      const store = raw ? JSON.parse(raw) : {};
      return store[table] || [];
    } catch { return []; }
  }
  function demoSet(table, rows) {
    try {
      const raw = localStorage.getItem(DEMO_KEY);
      const store = raw ? JSON.parse(raw) : {};
      store[table] = rows;
      localStorage.setItem(DEMO_KEY, JSON.stringify(store));
    } catch {}
  }
  function demoInit() {
    if (localStorage.getItem(DEMO_KEY)) return;
    const store = {
      projects: [
        { id: uid(), name: 'Aurora', short_desc: 'Realtime analytics for a fintech startup — 40k events a minute rendered at a steady 60fps.', full_desc: '', image_url: '', project_url: '', github_url: '', technologies: ['Canvas 2D','WebSocket','UI Engineering'], category: 'Engineering', featured: true, display_order: 1, year: 2025, enabled: true },
        { id: uid(), name: 'Glasshouse', short_desc: 'Slow-commerce storefront for a pottery studio. Frosted-glass stages lifted conversion by 34%.', full_desc: '', image_url: '', project_url: '', github_url: '', technologies: ['E-commerce','Motion','A/B Testing'], category: 'Design', featured: true, display_order: 2, year: 2025, enabled: true },
        { id: uid(), name: 'Waveform', short_desc: 'An audio-reactive visual instrument in the browser — FFT pipelines feeding a particle field.', full_desc: '', image_url: '', project_url: '', github_url: '', technologies: ['Web Audio','Particles','Creative Coding'], category: 'Interactive', featured: true, display_order: 3, year: 2024, enabled: true },
      ],
      skills: [
        { id: uid(), name: 'JavaScript (ES2024)', category: 'Engineering', level: 95, display_order: 1, enabled: true, icon_svg: '' },
        { id: uid(), name: 'CSS Architecture',    category: 'Engineering', level: 93, display_order: 2, enabled: true, icon_svg: '' },
        { id: uid(), name: 'HTML / Semantics',    category: 'Engineering', level: 97, display_order: 3, enabled: true, icon_svg: '' },
        { id: uid(), name: 'Animation & Motion',  category: 'Interactive', level: 94, display_order: 4, enabled: true, icon_svg: '' },
        { id: uid(), name: 'UI / Visual Design',  category: 'Design',      level: 90, display_order: 5, enabled: true, icon_svg: '' },
      ],
      portfolio_stats: [
        { id: uid(), stat_key: 'years_crafting',   label: 'Years crafting',   value: 1, suffix: '+', visible: true, display_order: 1 },
        { id: uid(), stat_key: 'projects_shipped', label: 'Projects shipped', value: 4, suffix: '',  visible: true, display_order: 2 },
        { id: uid(), stat_key: 'happy_clients',    label: 'Happy clients',    value: 2, suffix: '',  visible: true, display_order: 3 },
      ],
      contact_info: [
        { id: uid(), email: 'hello@arshitgautam.dev', heading: "Let's build something impossible.", description: 'A project, a role, or just a wild idea — my inbox is open.', phone: '', location: 'India, working worldwide', availability: 'Open to freelance & full-time' }
      ],
      social_links: [
        { id: uid(), platform: 'GitHub',   display_name: 'GitHub',     url: 'https://github.com/',   username: '@arshitgautam', enabled: true, display_order: 1, icon_svg: '' },
        { id: uid(), platform: 'LinkedIn', display_name: 'LinkedIn',   url: 'https://linkedin.com/', username: 'arshitgautam',  enabled: true, display_order: 2, icon_svg: '' },
        { id: uid(), platform: 'Twitter',  display_name: 'X / Twitter',url: 'https://x.com/',        username: '@arshitgautam', enabled: true, display_order: 3, icon_svg: '' },
      ],
      site_settings: [
        { id: uid(), setting_key: 'portfolio_name',    value: 'Arshit Gautam' },
        { id: uid(), setting_key: 'github_url',        value: 'https://github.com/' },
        { id: uid(), setting_key: 'availability_status', value: 'Available for select projects' },
      ],
      articles: [
        {
          id: uid(),
          title: 'Engineering High-FPS Visual Interfaces in 2026',
          slug: 'engineering-high-fps-visual-interfaces',
          category: 'engineering',
          read_time: '6 min read',
          excerpt: 'Architectural techniques for decoupling physics, visual rendering loops, and DOM updates in modern JavaScript web applications.',
          content: 'Building modern interactive web applications often introduces high contention between state changes and rendering loops. By decoupling calculation pipelines from requestAnimationFrame ticks and leveraging hardware-accelerated transforms, we achieve buttery smooth 60fps+ fidelity without framework bloat.',
          tags: ['Performance', 'Canvas 2D', 'JavaScript', 'Creative Tech'],
          published: true
        }
      ]
    };
    localStorage.setItem(DEMO_KEY, JSON.stringify(store));
  }
  function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }

  
  const SESSION_KEY = 'ag_admin_token';
  function getToken() { return sessionStorage.getItem(SESSION_KEY); }
  function setToken(t) { sessionStorage.setItem(SESSION_KEY, t); }
  function clearToken() { sessionStorage.removeItem(SESSION_KEY); }

  
  let isAuthed = false;

  async function verifySession() {
    const token = getToken();
    if (!token) return false;
    if (DEMO_MODE) return token === 'demo-token';
    try {
      const data = await edgeFetch('validate', { token });
      return !!data.valid;
    } catch { return false; }
  }

  async function login(password) {
    if (DEMO_MODE) {
      
      
      
      const digest = await sha256('ag.portfolio.v1:' + password);
      if (digest === 'e0388eeed2b85778b4469fa7b75c3ae8e7eef5d54b024d05fa09a6e7f08bf62a') {
        setToken('demo-token');
        return true;
      }
      throw new Error('Incorrect password');
    }
    const data = await edgeFetch('', { password });
    setToken(data.token);
    return true;
  }

  async function sha256(text) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function logout() {
    const token = getToken();
    if (token && !DEMO_MODE) {
      try { await edgeFetch('logout', { token }); } catch {}
    }
    clearToken();
    isAuthed = false;
  }

  
  
  
  const ORDERED_TABLES = ['projects', 'skills', 'portfolio_stats', 'social_links'];

  async function fetchTable(table) {
    if (DEMO_MODE) return demoGet(table);
    const token = getToken();
    if (token) {
      
      
      try {
        const result = await edgeFetch('read', { token, table });
        const rows = Array.isArray(result.data) ? result.data : [];
        if (ORDERED_TABLES.includes(table)) {
          rows.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
        }
        return rows;
      } catch (e) {
        
        
        if (/unauthorized/i.test(e.message)) clearToken();
      }
    }
    const query = ORDERED_TABLES.includes(table) ? 'order=display_order.asc' : '';
    return sbFetch(table + (query ? '?' + query : ''));
  }

  async function writeRow(table, operation, payload, id, filters) {
    if (DEMO_MODE) {
      const rows = demoGet(table);
      if (operation === 'insert') {
        const row = { ...payload, id: uid() };
        demoSet(table, [...rows, row]);
        return row;
      } else if (operation === 'update') {
        const updated = rows.map(r => r.id === id ? { ...r, ...payload } : r);
        demoSet(table, updated);
        return updated.find(r => r.id === id);
      } else if (operation === 'delete') {
        demoSet(table, rows.filter(r => r.id !== id));
        return null;
      } else if (operation === 'upsert') {
        const existing = rows.find(r => r.id === payload.id);
        if (existing) {
          const updated = rows.map(r => r.id === payload.id ? { ...r, ...payload } : r);
          demoSet(table, updated);
        } else {
          demoSet(table, [...rows, { ...payload, id: payload.id || uid() }]);
        }
        return payload;
      }
      return null;
    }
    const token = getToken();
    const result = await edgeFetch('write', { token, table, operation, data: payload, id, filters });
    return result.data;
  }

  
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => [...(c || document).querySelectorAll(s)];

  
  function toast(type, title, msg, duration = 4200) {
    const box = $('#admin-toasts');
    if (!box) return;
    const icons = {
      success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>`,
      error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg>`,
      info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/></svg>`,
      warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l9.5 16H2.5L12 2z"/><path d="M12 9v5M12 17.5v.01"/></svg>`,
    };
    const el = document.createElement('div');
    el.className = `admin-toast toast-${type}`;
    el.innerHTML = `<div class="toast-icon-wrap">${icons[type] || icons.info}</div>
      <div class="toast-body"><div class="toast-title">${title}</div>${msg ? `<div class="toast-msg">${msg}</div>` : ''}</div>
      <button class="toast-dismiss" aria-label="Dismiss"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    box.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
    const kill = () => {
      el.classList.remove('is-in'); el.classList.add('is-out');
      setTimeout(() => el.remove(), 500);
    };
    el.querySelector('.toast-dismiss').addEventListener('click', kill);
    if (duration > 0) setTimeout(kill, duration);
  }

  
  let confirmResolve = null;
  let currentRequiredPhrase = null;

  function confirm(title, message, requiredPhrase = null) {
    return new Promise(resolve => {
      confirmResolve = resolve;
      currentRequiredPhrase = requiredPhrase ? String(requiredPhrase).trim().toUpperCase() : null;
      const modal = $('#confirm-modal');
      $('#confirm-title').textContent = title;
      $('#confirm-message').textContent = message;

      const phraseBox = $('#confirm-phrase-box');
      const phraseInput = $('#confirm-phrase-input');
      const targetPhraseSpan = $('#confirm-target-phrase');
      const yesBtn = $('#confirm-yes');

      if (currentRequiredPhrase) {
        if (phraseBox) phraseBox.style.display = 'block';
        if (targetPhraseSpan) targetPhraseSpan.textContent = currentRequiredPhrase;
        if (phraseInput) {
          phraseInput.value = '';
          phraseInput.focus();
        }
        if (yesBtn) yesBtn.disabled = true;
      } else {
        if (phraseBox) phraseBox.style.display = 'none';
        if (yesBtn) {
          yesBtn.disabled = false;
          yesBtn.focus();
        }
      }

      modal.classList.add('is-open');
    });
  }

  
  let currentPanel = 'dashboard';
  function navigate(panelId) {
    $$('.admin-panel').forEach(p => p.classList.remove('is-active'));
    $$('.sidebar-link').forEach(l => l.classList.remove('is-active'));
    const panel = $('#panel-' + panelId);
    if (panel) panel.classList.add('is-active');
    const link = $('[data-panel="' + panelId + '"]');
    if (link) link.classList.add('is-active');
    currentPanel = panelId;
    
    const titles = {
      dashboard: 'Dashboard', projects: 'Projects', skills: 'Skills',
      articles: 'Articles & Case Studies',
      stats: 'Portfolio Stats', contact: 'Contact Information',
      social: 'Social Links', settings: 'Settings',
    };
    const topTitle = $('#topbar-title');
    if (topTitle) topTitle.textContent = titles[panelId] || 'Admin';
    
    loadPanelData(panelId);
    
    closeSidebar();
  }

  
  function openSidebar() {
    const sb = $('.admin-sidebar');
    const ov = $('.sidebar-overlay');
    sb && sb.classList.add('is-open');
    ov && ov.classList.add('is-open');
  }
  function closeSidebar() {
    const sb = $('.admin-sidebar');
    const ov = $('.sidebar-overlay');
    sb && sb.classList.remove('is-open');
    ov && ov.classList.remove('is-open');
  }

  
  function animateCount(el, end, suffix = '') {
    const start = 0;
    const dur = 1200;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min((t - t0) / dur, 1);
      const ease = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(start + (end - start) * ease) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  
  async function loadDashboard() {
    const projectsData = await fetchTable('projects').catch(() => []);
    const skillsData   = await fetchTable('skills').catch(() => []);
    const statsData    = await fetchTable('portfolio_stats').catch(() => []);
    const socialData   = await fetchTable('social_links').catch(() => []);

    const cards = [
      { id: 'dc-projects', num: projectsData.filter(p => p.enabled).length, suffix: '', label: 'Total Projects' },
      { id: 'dc-skills',   num: skillsData.filter(s => s.enabled).length,   suffix: '', label: 'Total Skills' },
      { id: 'dc-social',   num: socialData.filter(s => s.enabled).length,   suffix: '', label: 'Social Links' },
    ];
    
    statsData.forEach(s => {
      cards.push({ id: 'dc-stat-' + s.stat_key, num: s.value, suffix: s.suffix || '', label: s.label });
    });

    renderDashboardCards(cards);
  }

  function renderDashboardCards(cards) {
    const grid = $('#dash-cards');
    if (!grid) return;
    grid.innerHTML = '';
    const icons = {
      'Total Projects': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`,
      'Total Skills':   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
      'Social Links':   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
      'Years crafting': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
      'Projects shipped':`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
      'Happy clients':  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    };
    const fallbackIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/></svg>`;
    cards.forEach((card, i) => {
      const el = document.createElement('div');
      el.className = 'dash-card glass';
      el.style.animationDelay = (i * 0.06) + 's';
      el.innerHTML = `<div class="dash-card-icon">${icons[card.label] || fallbackIcon}</div>
        <span class="dash-card-num" id="${card.id}">0${card.suffix}</span>
        <span class="dash-card-label">${card.label}</span>`;
      grid.appendChild(el);
      const numEl = el.querySelector('.dash-card-num');
      animateCount(numEl, card.num, card.suffix);
    });
  }

  
  let projectsList = [];
  let editingProjectId = null;

  async function loadProjects() {
    const container = $('#projects-list');
    if (!container) return;
    container.innerHTML = '<div class="admin-loader"><div class="admin-loader-spin"></div>Loading projects…</div>';
    try {
      projectsList = await fetchTable('projects');
      renderProjects(projectsList);
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><p class="empty-state-title">Failed to load</p><p class="empty-state-msg">${e.message}</p></div>`;
    }
  }

  function renderProjects(list) {
    const container = $('#projects-list');
    if (!container) return;
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-state-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg></div><p class="empty-state-title">No projects yet</p><p class="empty-state-msg">Add your first project to get started.</p></div>`;
      return;
    }
    container.innerHTML = '';
    [...list].sort((a,b) => (a.display_order||0) - (b.display_order||0)).forEach((project, i) => {
      const el = document.createElement('div');
      el.className = 'admin-list-item glass';
      el.style.animationDelay = (i * 0.04) + 's';
      el.dataset.id = project.id;
      el.draggable = true;
      el.innerHTML = `
        <div class="item-drag-handle">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
        </div>
        <span class="item-index">${String(i+1).padStart(2,'0')}</span>
        <div class="item-info">
          <div class="item-name">${escHtml(project.name)}</div>
          <div class="item-meta">${escHtml(project.category || '')} · ${project.year || ''} ${project.featured ? '· ⭐ Featured' : ''}</div>
          <div class="item-tags">${(project.technologies||[]).slice(0,3).map(t => `<span class="item-tag">${escHtml(t)}</span>`).join('')}</div>
        </div>
        <div class="item-status">
          <span class="status-dot ${project.enabled ? '' : 'off'}"></span>
          <span class="status-label">${project.enabled ? 'Live' : 'Hidden'}</span>
        </div>
        <div class="item-actions">
          <button class="action-btn" data-edit-project="${project.id}" title="Edit" aria-label="Edit ${project.name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn danger" data-delete-project="${project.id}" title="Delete" aria-label="Delete ${project.name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>`;
      container.appendChild(el);
      setupDragHandlers(el, 'projects');
    });
  }

  function openProjectForm(project = null) {
    editingProjectId = project ? project.id : null;
    const form = $('#project-form-container');
    const formTitle = $('#project-form-title');
    if (!form) return;
    formTitle.textContent = project ? 'Edit Project' : 'Add Project';
    
    const fields = ['name','short_desc','full_desc','image_url','project_url','github_url','category','year','display_order'];
    fields.forEach(f => {
      const el = $(`#pf-${f.replace('_','-')}`);
      if (el) el.value = project ? (project[f] || '') : '';
    });
    const featured = $('#pf-featured');
    if (featured) featured.checked = project ? !!project.featured : false;
    const enabled = $('#pf-enabled');
    if (enabled) enabled.checked = project ? (project.enabled !== false) : true;
    
    const techWrap = $('#pf-tech-wrap');
    if (techWrap) {
      renderTagInput(techWrap, project ? (project.technologies || []) : [], 'e.g. React');
    }
    form.classList.add('is-open');
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function closeProjectForm() {
    const form = $('#project-form-container');
    if (form) form.classList.remove('is-open');
    editingProjectId = null;
  }

  async function saveProject() {
    const name = $('#pf-name')?.value.trim();
    if (!name) { toast('error', 'Missing field', 'Project name is required.'); return; }
    const techWrap = $('#pf-tech-wrap');
    const technologies = getTags(techWrap);
    const payload = {
      name,
      short_desc:    $('#pf-short-desc')?.value.trim() || '',
      full_desc:     $('#pf-full-desc')?.value.trim() || '',
      image_url:     $('#pf-image-url')?.value.trim() || '',
      project_url:   $('#pf-project-url')?.value.trim() || '',
      github_url:    $('#pf-github-url')?.value.trim() || '',
      category:      $('#pf-category')?.value || 'Other',
      year:          parseInt($('#pf-year')?.value) || new Date().getFullYear(),
      display_order: parseInt($('#pf-display-order')?.value) || 0,
      featured:      $('#pf-featured')?.checked || false,
      enabled:       $('#pf-enabled')?.checked !== false,
      technologies,
    };
    try {
      if (editingProjectId) {
        await writeRow('projects', 'update', payload, editingProjectId);
        toast('success', 'Project updated', `"${name}" has been saved.`);
      } else {
        await writeRow('projects', 'insert', payload);
        toast('success', 'Project added', `"${name}" is now live.`);
      }
      closeProjectForm();
      await loadProjects();
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  async function deleteProject(id) {
    const project = projectsList.find(p => p.id === id);
    const ok = await confirm('Delete Project', `Are you sure you want to delete "${project?.name || 'this project'}"? This cannot be undone.`, 'DELETE');
    if (!ok) return;
    try {
      await writeRow('projects', 'delete', null, id);
      toast('success', 'Project deleted', `"${project?.name}" has been removed.`);
      await loadProjects();
    } catch (e) {
      toast('error', 'Delete failed', e.message);
    }
  }

  
  let skillsList = [];
  let editingSkillId = null;

  async function loadSkills() {
    const container = $('#skills-list');
    if (!container) return;
    container.innerHTML = '<div class="admin-loader"><div class="admin-loader-spin"></div>Loading skills…</div>';
    try {
      skillsList = await fetchTable('skills');
      renderSkills(skillsList);
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><p class="empty-state-title">Failed to load</p><p class="empty-state-msg">${e.message}</p></div>`;
    }
  }

  function renderSkills(list, filterCategory = 'All') {
    const container = $('#skills-list');
    if (!container) return;
    const filtered = filterCategory === 'All' ? list : list.filter(s => s.category === filterCategory);
    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-state-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg></div><p class="empty-state-title">No skills found</p></div>`;
      return;
    }
    container.innerHTML = '';
    [...filtered].sort((a,b) => (a.display_order||0) - (b.display_order||0)).forEach((skill, i) => {
      const el = document.createElement('div');
      el.className = 'admin-list-item glass';
      el.style.animationDelay = (i * 0.03) + 's';
      el.dataset.id = skill.id;
      el.draggable = true;
      el.innerHTML = `
        <div class="item-drag-handle">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
        </div>
        <span class="item-index">${String(i+1).padStart(2,'0')}</span>
        <div class="item-info">
          <div class="item-name">${escHtml(skill.name)}</div>
          <div class="item-meta">${escHtml(skill.category)}</div>
        </div>
        <div class="item-level-wrap">
          <div class="item-level-track"><div class="item-level-fill" style="width:${skill.level}%"></div></div>
          <span class="item-level-num">${skill.level}%</span>
        </div>
        <div class="item-status">
          <span class="status-dot ${skill.enabled ? '' : 'off'}"></span>
          <span class="status-label">${skill.enabled ? 'Enabled' : 'Disabled'}</span>
        </div>
        <div class="item-actions">
          <button class="action-btn" data-edit-skill="${skill.id}" aria-label="Edit ${skill.name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn danger" data-delete-skill="${skill.id}" aria-label="Delete ${skill.name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>`;
      container.appendChild(el);
      setupDragHandlers(el, 'skills');
    });
  }

  function openSkillForm(skill = null) {
    editingSkillId = skill ? skill.id : null;
    const form = $('#skill-form-container');
    const formTitle = $('#skill-form-title');
    if (!form) return;
    formTitle.textContent = skill ? 'Edit Skill' : 'Add Skill';
    const fields = ['name','category','level','display_order'];
    fields.forEach(f => {
      const el = $(`#sf-${f.replace('_','-')}`);
      if (el) el.value = skill ? (skill[f] || '') : (f === 'level' ? 80 : '');
    });
    const enabled = $('#sf-enabled');
    if (enabled) enabled.checked = skill ? (skill.enabled !== false) : true;
    form.classList.add('is-open');
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function closeSkillForm() {
    const form = $('#skill-form-container');
    if (form) form.classList.remove('is-open');
    editingSkillId = null;
  }

  async function saveSkill() {
    const name = $('#sf-name')?.value.trim();
    if (!name) { toast('error', 'Missing field', 'Skill name is required.'); return; }
    const payload = {
      name,
      category:      $('#sf-category')?.value || 'Engineering',
      level:         parseInt($('#sf-level')?.value) || 80,
      display_order: parseInt($('#sf-display-order')?.value) || 0,
      enabled:       $('#sf-enabled')?.checked !== false,
    };
    try {
      if (editingSkillId) {
        await writeRow('skills', 'update', payload, editingSkillId);
        toast('success', 'Skill updated', `"${name}" has been saved.`);
      } else {
        await writeRow('skills', 'insert', payload);
        toast('success', 'Skill added', `"${name}" is now active.`);
      }
      closeSkillForm();
      await loadSkills();
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  async function deleteSkill(id) {
    const skill = skillsList.find(s => s.id === id);
    const ok = await confirm('Delete Skill', `Remove "${skill?.name || 'this skill'}" permanently?`, 'DELETE');
    if (!ok) return;
    try {
      await writeRow('skills', 'delete', null, id);
      toast('success', 'Skill removed', `"${skill?.name}" has been deleted.`);
      await loadSkills();
    } catch (e) {
      toast('error', 'Delete failed', e.message);
    }
  }

  
  let articlesList = [];
  let editingArticleId = null;

  async function loadArticles() {
    const container = $('#articles-list');
    if (!container) return;
    container.innerHTML = '<div class="admin-loader"><div class="admin-loader-spin"></div>Loading articles…</div>';
    try {
      articlesList = await fetchTable('articles');
      renderArticles(articlesList);
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><p class="empty-state-title">Failed to load</p><p class="empty-state-msg">${e.message}</p></div>`;
    }
  }

  function renderArticles(list) {
    const container = $('#articles-list');
    if (!container) return;
    if (!list.length) {
      container.innerHTML = `<div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <p class="empty-state-title">No articles yet</p>
        <p class="empty-state-msg">Publish engineering reflections, performance guides, or technical architecture deep dives.</p>
        <button class="btn btn-primary btn-sm" onclick="document.getElementById('add-article-btn').click()">Add First Article</button>
      </div>`;
      return;
    }
    container.innerHTML = '';
    list.forEach((art, i) => {
      const el = document.createElement('div');
      el.className = 'admin-list-item glass';
      el.style.animationDelay = (i * 0.04) + 's';
      const tags = (art.tags || []).map(t => `<span class="item-tag">${escHtml(t)}</span>`).join('');
      el.innerHTML = `
        <span class="item-index">${String(i + 1).padStart(2, '0')}</span>
        <div class="item-info">
          <div class="item-name">${escHtml(art.title)}</div>
          <div class="item-meta">${escHtml(art.category || 'engineering')} · ${escHtml(art.read_time || '5 min read')} · /${escHtml(art.slug || '')}</div>
          <div class="item-tags" style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap;">${tags}</div>
        </div>
        <div class="item-status">
          <span class="status-dot ${art.published !== false ? '' : 'off'}"></span>
          <span class="status-label">${art.published !== false ? 'Published' : 'Draft'}</span>
        </div>
        <div class="item-actions">
          <button class="action-btn" data-edit-article="${art.id}" aria-label="Edit ${art.title}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn danger" data-delete-article="${art.id}" aria-label="Delete ${art.title}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>`;
      container.appendChild(el);
    });
  }

  function openArticleForm(article = null) {
    editingArticleId = article ? article.id : null;
    const form = $('#article-form-wrap');
    const formTitle = $('#article-form-title');
    if (!form) return;
    formTitle.textContent = article ? 'Edit Article' : 'Add Article';
    $('#art-title').value = article ? (article.title || '') : '';
    $('#art-slug').value = article ? (article.slug || '') : '';
    $('#art-category').value = article ? (article.category || 'engineering') : 'engineering';
    $('#art-read-time').value = article ? (article.read_time || '') : '5 min read';
    $('#art-excerpt').value = article ? (article.excerpt || '') : '';
    $('#art-content').value = article ? (article.content || '') : '';
    const pub = $('#art-published');
    if (pub) pub.checked = article ? (article.published !== false) : true;

    const tagsWrap = $('#art-tags-wrap');
    if (tagsWrap) {
      renderTagInput(tagsWrap, article ? (article.tags || []) : [], 'e.g. Architecture');
    }

    form.style.display = 'block';
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function closeArticleForm() {
    const form = $('#article-form-wrap');
    if (form) form.style.display = 'none';
    editingArticleId = null;
  }

  async function saveArticle() {
    const title = $('#art-title')?.value.trim();
    let slug = $('#art-slug')?.value.trim();
    if (!title) { toast('error', 'Missing field', 'Article title is required.'); return; }
    if (!slug) {
      slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    const tagsWrap = $('#art-tags-wrap');
    const tags = getTags(tagsWrap);
    const payload = {
      title,
      slug,
      category:   $('#art-category')?.value || 'engineering',
      read_time:  $('#art-read-time')?.value.trim() || '5 min read',
      excerpt:    $('#art-excerpt')?.value.trim() || '',
      content:    $('#art-content')?.value.trim() || '',
      tags,
      published:  $('#art-published')?.checked !== false,
    };
    try {
      if (editingArticleId) {
        await writeRow('articles', 'update', payload, editingArticleId);
        toast('success', 'Article updated', `"${title}" has been saved.`);
      } else {
        await writeRow('articles', 'insert', payload);
        toast('success', 'Article added', `"${title}" has been published.`);
      }
      closeArticleForm();
      await loadArticles();
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  async function deleteArticle(id) {
    const art = articlesList.find(a => a.id === id);
    const ok = await confirm('Delete Article', `Permanently delete "${art?.title || 'this article'}"?`, 'DELETE');
    if (!ok) return;
    try {
      await writeRow('articles', 'delete', null, id);
      toast('success', 'Article deleted', `"${art?.title}" removed.`);
      await loadArticles();
    } catch (e) {
      toast('error', 'Delete failed', e.message);
    }
  }

  
  let statsList = [];

  async function loadStats() {
    const container = $('#stats-cards');
    if (!container) return;
    container.innerHTML = '<div class="admin-loader"><div class="admin-loader-spin"></div>Loading stats…</div>';
    try {
      statsList = await fetchTable('portfolio_stats');
      renderStatsCards(statsList);
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><p class="empty-state-title">Failed to load</p><p class="empty-state-msg">${e.message}</p></div>`;
    }
  }

  function renderStatsCards(list) {
    const container = $('#stats-cards');
    if (!container) return;
    container.innerHTML = '';
    list.forEach((stat, i) => {
      const card = document.createElement('div');
      card.className = 'stat-edit-card glass';
      card.style.animationDelay = (i * 0.08) + 's';
      card.dataset.id = stat.id;
      card.innerHTML = `
        <div class="stat-preview-num" id="stat-preview-${stat.id}">${stat.value}${stat.suffix || ''}</div>
        <div class="stat-preview-label">${escHtml(stat.label)}</div>
        <div class="stat-card-controls">
          <div class="stat-row">
            <label>Value</label>
            <input type="number" class="stat-value-input" value="${stat.value}" data-stat-id="${stat.id}" min="0" max="9999">
          </div>
          <div class="stat-row">
            <label>Label</label>
            <input type="text" class="stat-label-input" value="${escHtml(stat.label)}" data-stat-id="${stat.id}" placeholder="e.g. Projects shipped">
          </div>
          <div class="stat-row">
            <label>Suffix</label>
            <input type="text" class="stat-suffix-input" value="${escHtml(stat.suffix||'')}" data-stat-id="${stat.id}" placeholder="e.g. +" style="max-width:60px">
          </div>
          <div class="stat-toggle-row">
            <span class="stat-toggle-label">Visible on portfolio</span>
            <label class="toggle-wrap">
              <label class="toggle">
                <input type="checkbox" class="stat-visible-toggle" data-stat-id="${stat.id}" ${stat.visible ? 'checked' : ''}>
                <span class="toggle-track"></span>
              </label>
            </label>
          </div>
          <button class="btn btn-ghost btn-sm save-stat-btn" data-stat-id="${stat.id}">Save changes</button>
        </div>`;
      container.appendChild(card);
    });

    
    if (!container._previewBound) {
      container._previewBound = true;
      container.addEventListener('input', e => {
      const id = e.target.dataset.statId;
      if (!id) return;
      const preview = $(`#stat-preview-${id}`);
      if (!preview) return;
      const valInput = $(`.stat-value-input[data-stat-id="${id}"]`);
      const sufInput = $(`.stat-suffix-input[data-stat-id="${id}"]`);
      if (valInput && sufInput) {
        preview.textContent = (valInput.value || 0) + (sufInput.value || '');
      }
      });
    }
  }

  async function saveStat(statId) {
    const stat = statsList.find(s => s.id === statId);
    const valEl   = $(`.stat-value-input[data-stat-id="${statId}"]`);
    const labelEl = $(`.stat-label-input[data-stat-id="${statId}"]`);
    const sufEl   = $(`.stat-suffix-input[data-stat-id="${statId}"]`);
    const visEl   = $(`.stat-visible-toggle[data-stat-id="${statId}"]`);
    if (!valEl || !labelEl) return;
    const payload = {
      value:   parseInt(valEl.value) || 0,
      label:   labelEl.value.trim(),
      suffix:  sufEl ? sufEl.value.trim() : '',
      visible: visEl ? visEl.checked : true,
    };
    try {
      await writeRow('portfolio_stats', 'update', payload, statId);
      toast('success', 'Stat saved', `"${payload.label}" updated.`);
      await loadStats();
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  
  async function loadContact() {
    const container = $('#contact-form-wrap');
    if (!container) return;
    try {
      const data = await fetchTable('contact_info');
      const info = data[0] || {};
      const fields = ['email','heading','description','phone','location','availability'];
      fields.forEach(f => {
        const el = $(`#ci-${f.replace('_','-')}`);
        if (el) el.value = info[f] || '';
      });
    } catch (e) {
      toast('error', 'Load failed', e.message);
    }
  }

  async function saveContact() {
    const payload = {};
    const fields = ['email','heading','description','phone','location','availability'];
    fields.forEach(f => {
      const el = $(`#ci-${f.replace('_','-')}`);
      if (el) payload[f] = el.value.trim();
    });
    if (!payload.email) { toast('error', 'Missing field', 'Email is required.'); return; }
    try {
      const data = await fetchTable('contact_info');
      const existing = data[0];
      if (existing) {
        await writeRow('contact_info', 'update', payload, existing.id);
      } else {
        await writeRow('contact_info', 'insert', payload);
      }
      toast('success', 'Contact info saved', 'Your contact information has been updated.');
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  
  let socialList = [];
  let editingSocialId = null;

  async function loadSocial() {
    const container = $('#social-list');
    if (!container) return;
    container.innerHTML = '<div class="admin-loader"><div class="admin-loader-spin"></div>Loading social links…</div>';
    try {
      socialList = await fetchTable('social_links');
      renderSocial(socialList);
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><p class="empty-state-title">Failed to load</p></div>`;
    }
  }

  function renderSocial(list) {
    const container = $('#social-list');
    if (!container) return;
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><p class="empty-state-title">No social links yet</p></div>`;
      return;
    }
    container.innerHTML = '';
    [...list].sort((a,b) => (a.display_order||0) - (b.display_order||0)).forEach((link, i) => {
      const el = document.createElement('div');
      el.className = 'admin-list-item glass';
      el.style.animationDelay = (i * 0.04) + 's';
      el.dataset.id = link.id;
      el.draggable = true;
      el.innerHTML = `
        <div class="item-drag-handle"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></div>
        <span class="item-index">${String(i+1).padStart(2,'0')}</span>
        <div class="social-platform-icon">${getSocialIcon(link.platform)}</div>
        <div class="item-info">
          <div class="item-name">${escHtml(link.display_name)}</div>
          <div class="item-meta">${escHtml(link.username || link.url || '')}</div>
        </div>
        <div class="item-status">
          <span class="status-dot ${link.enabled ? '' : 'off'}"></span>
          <span class="status-label">${link.enabled ? 'Enabled' : 'Disabled'}</span>
        </div>
        <div class="item-actions">
          <button class="action-btn" data-edit-social="${link.id}" aria-label="Edit ${link.display_name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-btn danger" data-delete-social="${link.id}" aria-label="Delete ${link.display_name}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>`;
      container.appendChild(el);
      setupDragHandlers(el, 'social_links');
    });
  }

  function getSocialIcon(platform) {
    const icons = {
      GitHub:   `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>`,
      LinkedIn: `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`,
      Twitter: `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
      X: `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
      Instagram:`<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>`,
      YouTube:  `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>`,
      Discord:  `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.113 18.102.127 18.115a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/></svg>`,
      Dribbble: `<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.395-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.017-8.04 6.39 1.73 1.358 3.94 2.166 6.29 2.166 1.42 0 2.77-.29 4-.806zm-9.3-2.218c.24-.403 3.11-5.134 8.396-6.813.16-.05.32-.1.49-.138-.31-.7-.646-1.39-1.006-2.06C9.748 8.095 4.617 7.928 4.188 7.924L4.175 8c0 2.16.787 4.14 2.078 5.68zM4.43 6.165c.44.013 4.882.078 9.207-1.504-1.574-2.8-3.267-5.158-3.524-5.507C7.516 0.55 5.59 2.156 4.43 6.165zm7.39-6.165c.263.36 1.997 2.724 3.55 5.583 3.387-1.267 4.818-3.187 4.99-3.425C18.47 1.107 15.42 0 12.12 0h-.3z"/></svg>`,
    };
    const def = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="16" height="16" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
    return icons[platform] || def;
  }

  function openSocialForm(social = null) {
    editingSocialId = social ? social.id : null;
    const form = $('#social-form-container');
    const formTitle = $('#social-form-title');
    if (!form) return;
    formTitle.textContent = social ? 'Edit Social Link' : 'Add Social Link';
    const fields = ['platform','display-name','url','username','display-order'];
    fields.forEach(f => {
      const el = $(`#sl-${f}`);
      const key = f.replace('-','_');
      if (el) el.value = social ? (social[key] || '') : '';
    });
    const enabled = $('#sl-enabled');
    if (enabled) enabled.checked = social ? (social.enabled !== false) : true;
    form.classList.add('is-open');
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function closeSocialForm() {
    const form = $('#social-form-container');
    if (form) form.classList.remove('is-open');
    editingSocialId = null;
  }

  async function saveSocial() {
    const platform = $('#sl-platform')?.value.trim();
    const url = $('#sl-url')?.value.trim();
    if (!platform || !url) { toast('error', 'Missing fields', 'Platform and URL are required.'); return; }
    const payload = {
      platform,
      display_name:  $('#sl-display-name')?.value.trim() || platform,
      url,
      username:      $('#sl-username')?.value.trim() || '',
      display_order: parseInt($('#sl-display-order')?.value) || 0,
      enabled:       $('#sl-enabled')?.checked !== false,
    };
    try {
      if (editingSocialId) {
        await writeRow('social_links', 'update', payload, editingSocialId);
        toast('success', 'Social link updated', `"${payload.display_name}" saved.`);
      } else {
        await writeRow('social_links', 'insert', payload);
        toast('success', 'Social link added', `"${payload.display_name}" is now live.`);
      }
      closeSocialForm();
      await loadSocial();
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  async function deleteSocial(id) {
    const link = socialList.find(s => s.id === id);
    const ok = await confirm('Remove Social Link', `Remove "${link?.display_name || 'this link'}" permanently?`, 'DELETE');
    if (!ok) return;
    try {
      await writeRow('social_links', 'delete', null, id);
      toast('success', 'Social link removed', 'The link has been deleted.');
      await loadSocial();
    } catch (e) {
      toast('error', 'Delete failed', e.message);
    }
  }

  
  async function loadSettings() {
    try {
      const data = await fetchTable('site_settings');
      data.forEach(s => {
        const el = $(`[data-setting="${s.setting_key}"]`);
        if (el) el.value = s.value;
      });
    } catch (e) {
      toast('error', 'Load failed', e.message);
    }
  }

  async function saveSetting(key) {
    const el = $(`[data-setting="${key}"]`);
    if (!el) return;
    const value = el.value.trim();
    try {
      const data = await fetchTable('site_settings');
      const existing = data.find(s => s.setting_key === key);
      if (existing) {
        await writeRow('site_settings', 'update', { value }, existing.id);
      } else {
        await writeRow('site_settings', 'insert', { setting_key: key, value });
      }
      toast('success', 'Setting saved', `"${key.replace(/_/g,' ')}" has been updated.`);
    } catch (e) {
      toast('error', 'Save failed', e.message);
    }
  }

  async function changePassword() {
    const newPw   = $('#pw-new')?.value;
    const confirm2 = $('#pw-confirm')?.value;
    if (!newPw || newPw.length < 6) { toast('error', 'Weak password', 'Password must be at least 6 characters.'); return; }
    if (newPw !== confirm2) { toast('error', 'Mismatch', 'Passwords do not match.'); return; }
    if (DEMO_MODE) { toast('info', 'Demo mode', 'Password change not available in demo mode.'); return; }
    try {
      
      
      await edgeFetch('change', { token: getToken(), newPassword: newPw });
      clearToken();
      toast('success', 'Password changed', 'Please sign in with your new password.');
      setTimeout(() => window.location.reload(), 1400);
    } catch (e) {
      toast('error', 'Change failed', e.message);
    }
  }

  
  let dragSrc = null;
  function setupDragHandlers(el, table) {
    el.addEventListener('dragstart', e => {
      dragSrc = el;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    el.addEventListener('dragend', () => {
      dragSrc = null;
      el.classList.remove('dragging');
      $$('.drag-over').forEach(d => d.classList.remove('drag-over'));
    });
    el.addEventListener('dragover', e => {
      e.preventDefault();
      if (el !== dragSrc) el.classList.add('drag-over');
    });
    el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
    el.addEventListener('drop', async e => {
      e.preventDefault();
      el.classList.remove('drag-over');
      if (!dragSrc || dragSrc === el) return;
      const parent = el.parentNode;
      const items = [...parent.querySelectorAll('.admin-list-item')];
      const fromIdx = items.indexOf(dragSrc);
      const toIdx   = items.indexOf(el);
      if (fromIdx < toIdx) {
        parent.insertBefore(dragSrc, el.nextSibling);
      } else {
        parent.insertBefore(dragSrc, el);
      }
      
      const newOrder = [...parent.querySelectorAll('.admin-list-item')].map((item, i) => ({
        id: item.dataset.id, display_order: i + 1
      }));
      try {
        await Promise.all(newOrder.map(({ id, display_order }) =>
          writeRow(table, 'update', { display_order }, id)
        ));
        toast('success', 'Order saved', 'New order has been saved.');
      } catch (e) {
        toast('error', 'Reorder failed', e.message);
      }
    });
  }

  
  function renderTagInput(wrap, tags, placeholder = 'Add…') {
    wrap._tags = [...tags];
    wrap.innerHTML = '';
    wrap._tags.forEach(t => addTagChip(wrap, t));
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'tag-real-input';
    input.placeholder = placeholder;
    wrap.appendChild(input);
    input.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ',') && input.value.trim()) {
        e.preventDefault();
        const val = input.value.trim().replace(/,/g,'');
        if (val && !wrap._tags.includes(val)) {
          wrap._tags.push(val);
          addTagChip(wrap, val);
        }
        input.value = '';
      }
      if (e.key === 'Backspace' && !input.value && wrap._tags.length) {
        const last = wrap._tags.pop();
        const chips = wrap.querySelectorAll('.tag-chip');
        if (chips.length) chips[chips.length - 1].remove();
      }
    });
    wrap.addEventListener('click', () => input.focus());
  }

  function addTagChip(wrap, tag) {
    const chip = document.createElement('span');
    chip.className = 'tag-chip';
    chip.innerHTML = `${escHtml(tag)}<button class="tag-chip-remove" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    chip.querySelector('.tag-chip-remove').addEventListener('click', () => {
      wrap._tags = wrap._tags.filter(t => t !== tag);
      chip.remove();
    });
    const input = wrap.querySelector('.tag-real-input');
    if (input) wrap.insertBefore(chip, input);
    else wrap.appendChild(chip);
  }

  function getTags(wrap) {
    return wrap ? (wrap._tags || []) : [];
  }

  
  function escHtml(str) {
    return String(str || '')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  
  function loadPanelData(panelId) {
    switch (panelId) {
      case 'dashboard': loadDashboard(); break;
      case 'projects':  loadProjects();  break;
      case 'skills':    loadSkills();    break;
      case 'articles':  loadArticles();  break;
      case 'stats':     loadStats();     break;
      case 'contact':   loadContact();   break;
      case 'social':    loadSocial();    break;
      case 'settings':  loadSettings();  break;
    }
  }

  
  function startClock() {
    const el = $('#topbar-time');
    if (!el) return;
    const update = () => {
      const now = new Date();
      el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    update();
    setInterval(update, 1000);
  }

  
  function setupPwStrength() {
    const input = $('#pw-new');
    const fill  = $('.pw-strength-fill');
    if (!input || !fill) return;
    input.addEventListener('input', () => {
      const pw = input.value;
      let score = 0;
      if (pw.length >= 8) score++;
      if (/[A-Z]/.test(pw)) score++;
      if (/[0-9]/.test(pw)) score++;
      if (/[^A-Za-z0-9]/.test(pw)) score++;
      const pct = score * 25;
      fill.style.width = pct + '%';
      fill.className = 'pw-strength-fill ' + (score <= 1 ? 'weak' : score <= 3 ? 'medium' : 'strong');
    });
  }

  
  async function init() {
    if (DEMO_MODE) demoInit();

    const loginModal = $('#login-modal');
    const adminApp   = $('#admin-app');
    const demoFlag   = $('#demo-mode-flag');

    
    const valid = await verifySession();
    if (valid) {
      showApp();
    }

    
    const loginBtn  = $('#login-submit');
    const loginInput = $('#login-password');
    const loginError = $('#login-error');
    const loginEye  = $('#login-eye');

    if (loginEye && loginInput) {
      loginEye.addEventListener('click', () => {
        const show = loginInput.type === 'password';
        loginInput.type = show ? 'text' : 'password';
        loginEye.innerHTML = show
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      });
    }

    async function doLogin() {
      const pw = loginInput?.value || '';
      if (!pw) return;
      loginBtn && (loginBtn.disabled = true);
      loginBtn && loginBtn.classList.add('is-loading');
      loginError && (loginError.textContent = '');
      try {
        await login(pw);
        showApp();
      } catch (e) {
        if (loginInput) {
          loginInput.classList.add('shake');
          setTimeout(() => loginInput.classList.remove('shake'), 600);
        }
        if (loginError) loginError.textContent = e.message || 'Incorrect password. Please try again.';
      } finally {
        loginBtn && (loginBtn.disabled = false);
        loginBtn && loginBtn.classList.remove('is-loading');
      }
    }

    loginBtn?.addEventListener('click', doLogin);
    loginInput?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });

    function showApp() {
      isAuthed = true;
      loginModal && loginModal.classList.add('is-hidden');
      adminApp && adminApp.classList.add('is-auth');
      if (DEMO_MODE && demoFlag) demoFlag.style.display = 'flex';
      navigate('dashboard');
      startClock();
      setupPwStrength();
      initSupabaseMonitor();
    }

    
    $$('[data-panel]').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        navigate(link.dataset.panel);
      });
    });

    
    $('#sidebar-toggle')?.addEventListener('click', openSidebar);
    $('.sidebar-overlay')?.addEventListener('click', closeSidebar);

    
    $$('[data-logout]').forEach(btn => {
      btn.addEventListener('click', async () => {
        await logout();
        window.location.reload();
      });
    });

    
    const confirmModal = $('#confirm-modal');
    const phraseInput = $('#confirm-phrase-input');
    const confirmYesBtn = $('#confirm-yes');

    phraseInput?.addEventListener('input', () => {
      if (!currentRequiredPhrase) return;
      const typed = phraseInput.value.trim().toUpperCase();
      if (confirmYesBtn) confirmYesBtn.disabled = typed !== currentRequiredPhrase;
    });

    phraseInput?.addEventListener('keydown', e => {
      if (e.key === 'Enter' && confirmYesBtn && !confirmYesBtn.disabled) {
        confirmYesBtn.click();
      }
    });

    confirmYesBtn?.addEventListener('click', () => {
      if (confirmResolve) confirmResolve(true);
      confirmModal?.classList.remove('is-open');
    });
    $('#confirm-no')?.addEventListener('click', () => {
      if (confirmResolve) confirmResolve(false);
      confirmModal?.classList.remove('is-open');
    });
    $('#confirm-close')?.addEventListener('click', () => {
      if (confirmResolve) confirmResolve(false);
      confirmModal?.classList.remove('is-open');
    });

    
    $('#add-article-btn')?.addEventListener('click', () => openArticleForm());
    $('#art-cancel')?.addEventListener('click', closeArticleForm);
    $('#art-save')?.addEventListener('click', saveArticle);

    document.addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-article]');
      if (editBtn) {
        const id = editBtn.dataset.editArticle;
        const art = articlesList.find(a => a.id === id);
        if (art) openArticleForm(art);
      }
      const delBtn = e.target.closest('[data-delete-article]');
      if (delBtn) deleteArticle(delBtn.dataset.deleteArticle);
    });

    
    $('#add-project-btn')?.addEventListener('click', () => openProjectForm());
    $('#pf-cancel')?.addEventListener('click', closeProjectForm);
    $('#pf-save')?.addEventListener('click', saveProject);

    document.addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-project]');
      if (editBtn) {
        const id = editBtn.dataset.editProject;
        const project = projectsList.find(p => p.id === id);
        if (project) openProjectForm(project);
      }
      const delBtn = e.target.closest('[data-delete-project]');
      if (delBtn) deleteProject(delBtn.dataset.deleteProject);
    });

    
    $('#add-skill-btn')?.addEventListener('click', () => openSkillForm());
    $('#sf-cancel')?.addEventListener('click', closeSkillForm);
    $('#sf-save')?.addEventListener('click', saveSkill);

    document.addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-skill]');
      if (editBtn) {
        const skill = skillsList.find(s => s.id === editBtn.dataset.editSkill);
        if (skill) openSkillForm(skill);
      }
      const delBtn = e.target.closest('[data-delete-skill]');
      if (delBtn) deleteSkill(delBtn.dataset.deleteSkill);
    });

    
    $$('.skills-filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        $$('.skills-filter-chip').forEach(c => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        renderSkills(skillsList, chip.dataset.category || 'All');
      });
    });

    
    document.addEventListener('click', e => {
      const saveBtn = e.target.closest('.save-stat-btn');
      if (saveBtn) saveStat(saveBtn.dataset.statId);
    });

    
    $('#contact-save-btn')?.addEventListener('click', saveContact);

    
    $('#add-social-btn')?.addEventListener('click', () => openSocialForm());
    $('#sl-cancel')?.addEventListener('click', closeSocialForm);
    $('#sl-save')?.addEventListener('click', saveSocial);

    document.addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-social]');
      if (editBtn) {
        const link = socialList.find(s => s.id === editBtn.dataset.editSocial);
        if (link) openSocialForm(link);
      }
      const delBtn = e.target.closest('[data-delete-social]');
      if (delBtn) deleteSocial(delBtn.dataset.deleteSocial);
    });

    
    $$('[data-save-setting]').forEach(btn => {
      btn.addEventListener('click', () => saveSetting(btn.dataset.saveSetting));
    });

    
    $('#change-pw-btn')?.addEventListener('click', changePassword);

    
    $('#projects-search')?.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      const filtered = q ? projectsList.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.short_desc||'').toLowerCase().includes(q) ||
        (p.category||'').toLowerCase().includes(q)
      ) : projectsList;
      renderProjects(filtered);
    });

    
    $('#skills-search')?.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      const filtered = q ? skillsList.filter(s =>
        s.name.toLowerCase().includes(q) ||
        (s.category||'').toLowerCase().includes(q)
      ) : skillsList;
      renderSkills(filtered);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
