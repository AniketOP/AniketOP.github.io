/* Shared behavior: reveals, nav, command palette, hire dock, scroll story,
   live clock, count-ups, copy email, and the demo runner. */
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const EMAIL = 'aniketsinghkumar11@gmail.com';
  const RESUME = 'assets/Aniket_Kumar_Resume.pdf';

  const ready = () => root.classList.add('ready');
  requestAnimationFrame(() => requestAnimationFrame(ready));
  setTimeout(ready, 400); // in case frames are throttled (background tab)

  /* ---------- reveal once ---------- */
  const revealables = $$('[data-reveal], [data-observe], [data-countup]');
  const onVisible = (el) => {
    el.setAttribute('data-visible', '');
    if (el.hasAttribute('data-countup')) countUp(el);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { onVisible(e.target); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revealables.forEach((el) => io.observe(el));
  } else revealables.forEach(onVisible);
  setTimeout(() => revealables.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0 && !el.hasAttribute('data-visible')) onVisible(el);
  }), 2500);

  /* ---------- count-up (first sight only) ---------- */
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const end = Number(el.dataset.countup);
    const suffix = el.dataset.suffix || '';
    if (reduce) return;
    const dur = 1100, t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(end * ease(t)).toLocaleString('en-US') + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- line-draw lengths ---------- */
  $$('.draw path.line-after').forEach((p) => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));

  /* ---------- nav ---------- */
  const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  $$('.nav-links a').forEach((a) => {
    if (a.getAttribute('href').toLowerCase() === here) a.setAttribute('aria-current', 'page');
  });
  const nav = $('.nav');
  const menuBtn = $('.menu-btn');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const open = nav.toggleAttribute('data-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  /* ---------- copy email ---------- */
  const copyEmail = async () => { try { await navigator.clipboard.writeText(EMAIL); return true; } catch { return false; } };
  const bindCopy = (btn) => {
    let t;
    btn.addEventListener('click', async () => {
      if (!(await copyEmail())) { location.href = `mailto:${EMAIL}`; return; }
      btn.setAttribute('data-copied', '');
      const s = $('.sr-status', btn); if (s) s.textContent = 'Email copied to clipboard';
      clearTimeout(t);
      t = setTimeout(() => btn.removeAttribute('data-copied'), 1800);
    });
  };
  $$('[data-copy]').forEach(bindCopy);
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- live clock (New Delhi) ---------- */
  const clocks = $$('[data-clock]');
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
    const tickClock = () => clocks.forEach((c) => (c.textContent = `New Delhi · ${fmt.format(new Date())} IST`));
    tickClock();
    setInterval(tickClock, 15000);
  }

  /* ---------- toast ---------- */
  let toastEl, toastT;
  const toast = (msg) => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('data-injected', '');
      document.body.append(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.setAttribute('data-show', '');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.removeAttribute('data-show'), 1800);
  };

  /* ---------- command palette (Ctrl/⌘ K) ----------
     Opened by keyboard many times a day, so it opens instantly: no animation. */
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const COMMANDS = [
    { group: 'Go to', label: 'Home', hint: 'index', run: () => (location.href = 'index.html') },
    { group: 'Go to', label: 'Work · Amdocs, Vogueish', hint: 'work', run: () => (location.href = 'work.html') },
    { group: 'Go to', label: 'Projects · MeetAI, WebhookRelay, Billing', hint: 'projects', run: () => (location.href = 'projects.html') },
    { group: 'Go to', label: 'About · skills, education', hint: 'about', run: () => (location.href = 'about.html') },
    { group: 'Go to', label: 'Contact', hint: 'contact', run: () => (location.href = 'contact.html') },
    { group: 'Actions', label: 'Ask my résumé a question', hint: 'ai', run: () => (window.askResume ? window.askResume() : (location.href = 'index.html#ask-wrap')) },
    { group: 'Actions', label: 'Copy email address', hint: EMAIL, run: async () => toast((await copyEmail()) ? 'Email copied' : EMAIL) },
    { group: 'Actions', label: 'Download résumé (PDF)', hint: 'pdf', run: () => { const a = document.createElement('a'); a.href = RESUME; a.download = ''; a.click(); } },
    ...(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:' ? [{ group: 'Actions', label: 'Edit text on this page', hint: 'Ctrl Shift E', run: () => window.EditMode?.toggle() }] : []),
    { group: 'Links', label: 'GitHub', hint: 'AniketOP', run: () => window.open('https://github.com/AniketOP', '_blank', 'noopener') },
    { group: 'Links', label: 'LinkedIn', hint: 'aniket-k', run: () => window.open('https://www.linkedin.com/in/aniket-k-13287a256', '_blank', 'noopener') },
  ];
  const pal = document.createElement('dialog');
  pal.className = 'palette';
  pal.setAttribute('aria-label', 'Command menu');
  pal.setAttribute('data-injected', '');
  pal.innerHTML = `
    <div class="pal-box">
      <input class="pal-input" type="text" placeholder="Type a command or search…" aria-label="Search commands" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="pal-list">
      <ul class="pal-list" id="pal-list" role="listbox"></ul>
      <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
    </div>`;
  document.body.append(pal);
  const palInput = $('.pal-input', pal);
  const palList = $('.pal-list', pal);
  let palItems = [], palIdx = 0;
  const renderPal = () => {
    const q = palInput.value.trim().toLowerCase();
    palItems = COMMANDS.filter((c) => !q || (c.label + ' ' + c.hint + ' ' + c.group).toLowerCase().includes(q));
    if (q && !palItems.length) palItems = [{ group: 'Ask', label: `Ask my résumé: “${palInput.value.trim()}”`, hint: 'ai', run: () => (window.askResume ? window.askResume(palInput.value.trim()) : (location.href = 'index.html#ask-wrap')) }];
    palIdx = Math.min(palIdx, palItems.length - 1);
    palList.replaceChildren();
    let last = '';
    palItems.forEach((c, i) => {
      if (c.group !== last) {
        const g = document.createElement('li');
        g.className = 'pal-group'; g.textContent = c.group; g.setAttribute('role', 'presentation');
        palList.append(g); last = c.group;
      }
      const li = document.createElement('li');
      li.className = 'pal-item'; li.id = `pal-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === palIdx));
      li.innerHTML = `<span></span><span class="mono muted"></span>`;
      li.firstChild.textContent = c.label; li.lastChild.textContent = c.hint;
      li.addEventListener('pointermove', () => { if (palIdx !== i) { palIdx = i; sync(); } });
      li.addEventListener('click', () => exec(i));
      palList.append(li);
    });
    palInput.setAttribute('aria-activedescendant', `pal-${palIdx}`);
  };
  const sync = () => {
    $$('.pal-item', palList).forEach((li, i) => li.setAttribute('aria-selected', String(i === palIdx)));
    palInput.setAttribute('aria-activedescendant', `pal-${palIdx}`);
    $(`#pal-${palIdx}`)?.scrollIntoView({ block: 'nearest' });
  };
  const exec = (i) => { const c = palItems[i]; pal.close(); c?.run(); };
  const openPal = () => { palInput.value = ''; palIdx = 0; renderPal(); pal.showModal(); palInput.focus(); };
  palInput.addEventListener('input', () => { palIdx = 0; renderPal(); });
  palInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); palIdx = (palIdx + 1) % palItems.length; sync(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); palIdx = (palIdx - 1 + palItems.length) % palItems.length; sync(); }
    else if (e.key === 'Enter') { e.preventDefault(); exec(palIdx); }
  });
  pal.addEventListener('click', (e) => { if (e.target === pal) pal.close(); });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      pal.open ? pal.close() : openPal();
    }
    if (e.key === 'Escape' && nav?.hasAttribute('data-open')) {
      nav.removeAttribute('data-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus();
    }
  });
  // a visible trigger in the nav, for people who don't know the shortcut
  const navInner = $('.nav-inner');
  if (navInner) {
    const k = document.createElement('button');
    k.className = 'kbar-btn'; k.type = 'button';
    k.setAttribute('aria-label', 'Open command menu');
    k.setAttribute('data-injected', '');
    k.innerHTML = `<kbd>${isMac ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd>`;
    k.addEventListener('click', openPal);
    navInner.insertBefore(k, $('.nav-cta', navInner));
  }
  $$('footer kbd').forEach((kb, i) => { if (i === 0) kb.textContent = isMac ? '⌘' : 'Ctrl'; });

  /* ---------- hire dock ----------
     A translucent pill that rises from the bottom once the hero is gone and
     sinks back the same way when the page's own call to action is on screen. */
  if (!document.body.classList.contains('no-dock')) {
    const dock = document.createElement('aside');
    dock.className = 'dock';
    dock.setAttribute('aria-label', 'Hire Aniket');
    dock.setAttribute('data-injected', '');
    dock.innerHTML = `
      <span class="dock-status"><i></i>Open to AI roles</span>
      <button class="dock-btn dock-copy" type="button" data-copy-dock><span class="lbl"><span class="idle">Copy email</span><span class="done" aria-hidden="true">Copied ✓</span></span><span class="sr-only sr-status" role="status"></span></button>
      <a class="dock-btn dock-primary" href="${RESUME}" download>Résumé</a>`;
    document.body.append(dock);
    const copyBtn = $('.dock-copy', dock);
    copyBtn.classList.add('copy-btn');
    bindCopy(copyBtn);
    const end = $('.finale, .cta, .contact-hero, .footer');
    let past = false, atEnd = false;
    const update = () => dock.toggleAttribute('data-show', past && !atEnd);
    const onScroll = () => { past = scrollY > Math.min(700, innerHeight * 0.8); update(); };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (end) new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; update(); }).observe(end);
  }

  /* ---------- scroll story (home) ---------- */
  const story = $('.story');
  if (story) {
    const steps = $$('.step', story);
    const scenes = $$('.scene', story);
    const stage = $('.story-stage', story);
    const dots = $$('.story-progress i', story);
    const mq = matchMedia('(max-width: 960px)');
    let active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      steps.forEach((s, k) => s.toggleAttribute('data-active', k === i));
      scenes.forEach((s, k) => {
        s.toggleAttribute('data-active', k === i);
        s.toggleAttribute('data-paused', !mq.matches && k !== i);
      });
      dots.forEach((d, k) => d.toggleAttribute('data-on', k === i));
      dispatchEvent(new Event('stage:tick'));
    };
    const layout = () => {
      if (mq.matches) {
        steps.forEach((s, k) => s.append(scenes[k]));
        scenes.forEach((s) => s.removeAttribute('data-paused'));
      } else {
        scenes.forEach((s) => stage.insertBefore(s, $('.story-progress', stage)));
        const a = active; active = -1; setActive(Math.max(0, a));
      }
      dispatchEvent(new Event('stage:tick'));
    };
    const storyIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(Number(e.target.dataset.stepI)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => storyIO.observe(s));
    layout();
    setActive(0);
    mq.addEventListener('change', layout);
  }

  /* ---------- demo runner ----------
     A demo is a looping script. Time only passes while it is on screen, the
     tab is visible, and its scene isn't paused, so nobody walks in mid-story.
     Reduced motion shows the poster frame: the payoff, held still. */
  const runners = new Set();
  addEventListener('stage:tick', () => runners.forEach((r) => r()));
  window.Stage = function Stage(el, { script, poster }) {
    if (!el) return;
    if (reduce) { poster(); return; }
    let visible = false;
    const waiters = new Set();
    const live = () => visible && !document.hidden && !el.closest('[data-paused]');
    const tick = () => { if (live()) waiters.forEach((w) => w()); };
    runners.add(tick);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; tick(); }, { threshold: 0.25 }).observe(el);
    document.addEventListener('visibilitychange', tick);
    const gate = () => new Promise((res) => {
      if (live()) return res();
      const w = () => { waiters.delete(w); res(); };
      waiters.add(w);
    });
    const wait = async (ms) => {
      let left = ms;
      while (left > 0) {
        await gate();
        const start = performance.now();
        await new Promise((r) => setTimeout(r, Math.min(left, 120)));
        left -= performance.now() - start;
      }
    };
    (async () => { for (;;) { await gate(); await script(wait); } })();
  };

  /* ---------- for the curious ---------- */
  console.log('%cHi, fellow engineer 👋', 'font:600 14px system-ui');
  console.log(`This site is plain HTML, CSS and JS. The résumé assistant is BM25 retrieval in ~250 lines, no API calls.\nIf you're hiring for applied AI: ${EMAIL}`);
})();
