/* ==========================================================================
   Edit mode — for Aniket, on his own machine only.
   Ctrl/⌘ + Shift + E (or "Edit text on this page" in the Ctrl+K menu) turns
   every piece of static text into an editable field. Alt+click a link to
   change where it points. "Save" writes the changes straight into the HTML
   file in the project folder (Chrome/Edge ask for the folder once), or
   downloads the updated file in other browsers.
   It never loads on the live site.
   ========================================================================== */
(() => {
  const h = location.hostname;
  const LOCAL = location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.localhost');
  if (!LOCAL) return;

  const PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const KEY = `aniket-edits:${PAGE}`;
  const ON_KEY = 'aniket-editing';
  const root = document.documentElement;

  // Text the scripts rewrite at runtime can't be edited here: it would save the
  // animation's current frame. Demo content lives in assets/js/demos.js.
  const EXCLUDE = [
    '.ask-thread > :not(.ask-empty)', '.log', '.tx-lines', '[data-lane]', '.answer', '.status-line', '.elapsed', '.rec-time',
    '.composer-text', '.delivered', '.rate', '.breaker', '.endpoint .st', '.req-line', '[data-clock]',
    '#compose input', '#compose textarea', '.ghost', '.cmp-tip', '.cmp-meta', '.cmp-msg', '.cmp-status',
    '.sr-only', '.sr-status', '[data-injected]', 'script', 'style', 'svg', '.story-progress', '.lights', '.meter', '.skip',
  ].join(',');
  const INLINE = new Set(['SPAN', 'B', 'STRONG', 'EM', 'I', 'A', 'SUP', 'SUB', 'KBD', 'MARK', 'BR', 'SMALL', 'CODE', 'ABBR', 'S', 'U']);
  const MULTILINE = new Set(['P', 'LI', 'DD', 'TD', 'BLOCKQUOTE']);

  /* ---------- stable paths (ignore elements the scripts inject) ---------- */
  const injected = (n) => n.hasAttribute?.('data-injected');
  const kids = (n, tag) => [...n.children].filter((c) => c.tagName.toLowerCase() === tag && !injected(c));
  const pathOf = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const tag = n.tagName.toLowerCase();
      parts.unshift(`${tag}:${kids(n.parentElement, tag).indexOf(n)}`);
    }
    return parts.join('/');
  };
  const resolve = (doc, path) => {
    let n = doc.body;
    for (const part of path.split('/')) {
      const [tag, i] = part.split(':');
      n = kids(n, tag)[Number(i)];
      if (!n) return null;
    }
    return n;
  };

  /* ---------- storage of unsaved edits ---------- */
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const store = (e) => localStorage.setItem(KEY, JSON.stringify(e));
  let edits = load();

  /* ---------- find the editable text blocks ---------- */
  const isLeaf = (el) => {
    if (!el.textContent.trim()) return false;
    if (el.querySelector(EXCLUDE)) return false; // has live, script-driven text inside: edit its parts instead
    for (const d of el.querySelectorAll('*')) if (!INLINE.has(d.tagName)) return false;
    return true;
  };
  function collect() {
    const out = [];
    const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const walk = (el) => {
      if (el.matches(EXCLUDE)) return;
      if (isLeaf(el) && el.tagName !== 'BR') {
        // a block made only of styled pieces (headline lines, number + caption): edit each piece,
        // so retyping a whole word can't strip the piece's own styling
        if (!ownText(el) && el.children.length) [...el.children].forEach(walk);
        else out.push(el);
        return;
      }
      [...el.children].forEach(walk);
    };
    document.querySelectorAll('body > header, body > main, body > footer').forEach(walk);
    return out;
  }

  /* ---------- toolbar ---------- */
  const bar = document.createElement('div');
  bar.className = 'editbar';
  bar.setAttribute('data-injected', '');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Edit mode');
  bar.innerHTML = `
    <span class="eb-title"><i aria-hidden="true"></i>Editing <b>${PAGE}</b></span>
    <span class="eb-count mono"></span>
    <button type="button" class="eb-btn eb-undo">Discard</button>
    <button type="button" class="eb-btn eb-save">Save to file</button>
    <button type="button" class="eb-btn eb-done">Done</button>
    <span class="eb-hint mono">Click text to edit · Alt+click a link to change its URL · Ctrl+K to switch page</span>`;
  const count = bar.querySelector('.eb-count');
  const saveBtn = bar.querySelector('.eb-save');
  const say = (msg, bad) => {
    count.textContent = msg;
    count.toggleAttribute('data-bad', !!bad);
  };
  const refreshCount = () => {
    const n = Object.keys(edits).length;
    say(n ? `${n} unsaved change${n === 1 ? '' : 's'}` : 'No changes yet');
    saveBtn.disabled = !n;
  };

  /* ---------- turning it on and off ---------- */
  let active = false;
  let blocks = [];
  const originals = new WeakMap();

  function record(el, patch) {
    const path = pathOf(el);
    const prev = edits[path] || { tag: el.tagName.toLowerCase() };
    edits[path] = { ...prev, ...patch };
    store(edits);
    el.setAttribute('data-edited', '');
    refreshCount();
  }

  // innerHTML without anything the page's scripts added at runtime
  const countAttrs = (n) => {
    const m = n.textContent.trim().match(/^([\d,]+)(.*)$/);
    if (m) { n.setAttribute('data-countup', m[1].replace(/,/g, '')); n.setAttribute('data-suffix', m[2]); }
    else { n.removeAttribute('data-countup'); n.removeAttribute('data-suffix'); }
  };
  const clean = (el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('[data-visible], [data-done], [data-copied]').forEach((n) => ['data-visible', 'data-done', 'data-copied'].forEach((a) => n.removeAttribute(a)));
    c.querySelectorAll('.sr-status').forEach((n) => (n.textContent = ''));
    c.querySelectorAll('[data-countup]').forEach(countAttrs);
    c.querySelectorAll('font').forEach((f) => f.replaceWith(...f.childNodes));
    c.querySelectorAll('[style]').forEach((n) => { if (/color|font|background/i.test(n.getAttribute('style'))) n.removeAttribute('style'); });
    const orig = originals.get(el) ?? '';
    const lead = orig.match(/^\s*/)[0], trail = orig.match(/\s*$/)[0];
    return lead + c.innerHTML.trim() + trail;
  };

  function onInput(e) {
    const el = e.currentTarget;
    const patch = { html: clean(el) };
    const masked = el.closest('.masked');
    if (masked && masked !== el) record(masked, { aria: masked.textContent.replace(/\s+/g, ' ').trim() });
    else if (masked) patch.aria = el.textContent.replace(/\s+/g, ' ').trim();
    if (el.hasAttribute('data-countup')) {
      const m = el.textContent.trim().match(/^([\d,]+)(.*)$/);
      patch.count = m ? { n: m[1].replace(/,/g, ''), suffix: m[2] } : null;
    }
    record(el, patch);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.currentTarget.blur(); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey && MULTILINE.has(e.currentTarget.tagName)) document.execCommand('insertLineBreak');
      else e.currentTarget.blur();
    }
    if (e.key === ' ' && e.currentTarget.tagName === 'BUTTON') { e.preventDefault(); document.execCommand('insertText', false, ' '); }
  }
  function onPaste(e) {
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
  }
  // While editing, links and buttons in the page shouldn't fire.
  function swallow(e) {
    if (!active || bar.contains(e.target) || e.target.closest('[data-injected]')) return;
    const link = e.target.closest('a');
    if (link && e.altKey) {
      e.preventDefault(); e.stopPropagation();
      const url = prompt('Link address', link.getAttribute('href') || '');
      if (url != null && url !== link.getAttribute('href')) {
        link.setAttribute('href', url);
        record(link, { attrs: { ...(edits[pathOf(link)]?.attrs || {}), href: url } });
      }
      return;
    }
    if (e.target.closest('a, button, label')) { e.preventDefault(); e.stopPropagation(); }
  }

  function applyStored(doc) {
    for (const [path, e] of Object.entries(edits)) {
      const n = resolve(doc, path);
      if (!n || n.tagName.toLowerCase() !== e.tag) continue;
      if (e.html != null) n.innerHTML = e.html;
      if (e.aria) n.setAttribute('aria-label', e.aria);
      if (e.count !== undefined) {
        if (e.count) { n.setAttribute('data-countup', e.count.n); n.setAttribute('data-suffix', e.count.suffix); }
        else { n.removeAttribute('data-countup'); n.removeAttribute('data-suffix'); }
      }
      if (e.attrs) Object.entries(e.attrs).forEach(([k, v]) => n.setAttribute(k, v));
      if (doc === document) n.setAttribute('data-edited', '');
    }
  }

  function enable() {
    if (active) return;
    active = true;
    root.setAttribute('data-editing', '');
    sessionStorage.setItem(ON_KEY, '1');
    // show everything in its final state: no hidden reveals, no counters mid-count
    document.querySelectorAll('[data-reveal], [data-observe]').forEach((el) => el.setAttribute('data-visible', ''));
    document.querySelectorAll('[data-countup]').forEach((el) => {
      el.dataset.done = '1';
      el.textContent = Number(el.dataset.countup).toLocaleString('en-US') + (el.dataset.suffix || '');
    });
    root.classList.add('ready');
    applyStored(document);
    blocks = collect();
    blocks.forEach((el) => {
      if (!originals.has(el)) originals.set(el, el.innerHTML);
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('data-editable', '');
      el.spellcheck = true;
      el.addEventListener('input', onInput);
      el.addEventListener('keydown', onKey);
      el.addEventListener('paste', onPaste);
    });
    document.body.append(bar);
    refreshCount();
  }

  function disable() {
    if (!active) return;
    active = false;
    root.removeAttribute('data-editing');
    sessionStorage.removeItem(ON_KEY);
    blocks.forEach((el) => {
      el.removeAttribute('contenteditable');
      el.removeAttribute('data-editable');
      el.removeEventListener('input', onInput);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('paste', onPaste);
    });
    bar.remove();
  }

  /* ---------- saving back to the HTML file ---------- */
  const idb = (mode, fn) => new Promise((res, rej) => {
    const open = indexedDB.open('aniket-edit', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => rej(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', mode);
      const req = fn(tx.objectStore('kv'));
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    };
  });
  async function folder() {
    let dir = await idb('readonly', (s) => s.get('dir')).catch(() => null);
    if (dir) {
      const ok = (await dir.queryPermission({ mode: 'readwrite' })) === 'granted' || (await dir.requestPermission({ mode: 'readwrite' })) === 'granted';
      if (!ok) dir = null;
    }
    if (!dir) {
      dir = await window.showDirectoryPicker({ id: 'aniket-portfolio', mode: 'readwrite' });
      await idb('readwrite', (s) => s.put(dir, 'dir'));
    }
    return dir;
  }

  /* ---------- surgical splice ----------
     A small scanner walks the original file, tracks the same element paths
     as pathOf(), and records where each edited element's tag and content sit.
     Only those character ranges are replaced; the rest of the file is left
     exactly as written (formatting, line endings, attribute style). */
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const RAW = new Set(['script', 'style', 'title', 'textarea']);
  function locate(src, wanted) {
    const found = new Map();
    const stack = [];          // { tag, path, counts, tagStart, tagEnd }
    let inBody = false;
    let i = 0;
    while (i < src.length) {
      const lt = src.indexOf('<', i);
      if (lt < 0) break;
      if (src.startsWith('<!--', lt)) { const e = src.indexOf('-->', lt + 4); i = e < 0 ? src.length : e + 3; continue; }
      if (src[lt + 1] === '!' || src[lt + 1] === '?') { i = src.indexOf('>', lt) + 1 || src.length; continue; }
      // find the end of the tag, skipping quoted attribute values
      let j = lt + 1, q = null;
      for (; j < src.length; j++) {
        const ch = src[j];
        if (q) { if (ch === q) q = null; }
        else if (ch === '"' || ch === "'") q = ch;
        else if (ch === '>') break;
      }
      const raw = src.slice(lt, j + 1);
      const closing = raw[1] === '/';
      const tag = (raw.match(/^<\/?\s*([a-zA-Z][\w:-]*)/) || [])[1]?.toLowerCase();
      i = j + 1;
      if (!tag) continue;
      if (closing) {
        for (let k = stack.length - 1; k >= 0; k--) {
          if (stack[k].tag === tag) {
            const el = stack[k];
            if (wanted.has(el.path)) found.set(el.path, { tag, tagStart: el.tagStart, tagEnd: el.tagEnd, innerStart: el.tagEnd, innerEnd: lt });
            stack.length = k;
            break;
          }
        }
        if (tag === 'body') inBody = false;
        continue;
      }
      if (tag === 'body') { inBody = true; stack.push({ tag, path: '', counts: {}, tagStart: lt, tagEnd: i, body: true }); continue; }
      let path = null;
      if (inBody) {
        const parent = stack[stack.length - 1];
        parent.counts[tag] = (parent.counts[tag] ?? -1) + 1;
        path = (parent.body ? '' : parent.path + '/') + `${tag}:${parent.counts[tag]}`;
      }
      const selfClosing = /\/\s*>$/.test(raw) || VOID.has(tag);
      if (selfClosing) continue;
      if (RAW.has(tag)) {
        const end = src.toLowerCase().indexOf(`</${tag}`, i);
        if (path && wanted.has(path)) found.set(path, { tag, tagStart: lt, tagEnd: i, innerStart: i, innerEnd: end });
        i = end < 0 ? src.length : end;
        continue;
      }
      stack.push({ tag, path: path ?? '', counts: {}, tagStart: lt, tagEnd: i });
    }
    return found;
  }
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  function setAttr(open, name, value) {
    const re = new RegExp(`(\\s${name})(\\s*=\\s*("[^"]*"|'[^']*'|[^\\s>]+))?(?=[\\s/>])`, 'i');
    if (value == null) return open.replace(re, '');
    const attr = ` ${name}="${esc(value)}"`;
    return re.test(open) ? open.replace(re, attr) : open.replace(/\s*\/?>$/, (m) => attr + m);
  }
  function render(src) {
    const eol = src.includes('\r\n') ? '\r\n' : '\n';
    const loc = locate(src, new Set(Object.keys(edits)));
    const ops = [];
    let skipped = 0;
    for (const [path, e] of Object.entries(edits)) {
      const L = loc.get(path);
      if (!L || L.tag !== e.tag || L.innerEnd < 0) { skipped++; continue; }
      if (e.html != null) ops.push({ start: L.innerStart, end: L.innerEnd, text: e.html.replace(/\r?\n/g, eol) });
      let open = src.slice(L.tagStart, L.tagEnd);
      const before = open;
      if (e.aria) open = setAttr(open, 'aria-label', e.aria);
      if (e.count !== undefined) {
        open = setAttr(open, 'data-countup', e.count ? e.count.n : null);
        open = setAttr(open, 'data-suffix', e.count ? e.count.suffix : null);
      }
      if (e.attrs) Object.entries(e.attrs).forEach(([k, v]) => (open = setAttr(open, k, v)));
      if (open !== before) ops.push({ start: L.tagStart, end: L.tagEnd, text: open });
    }
    ops.sort((a, b) => b.start - a.start);
    let out = src;
    for (const op of ops) out = out.slice(0, op.start) + op.text + out.slice(op.end);
    return { out, skipped };
  }

  async function save() {
    if (!Object.keys(edits).length) return;
    saveBtn.disabled = true;
    say('Saving…');
    try {
      const src = await (await fetch(`${PAGE}?edit-source=${Date.now()}`, { cache: 'no-store' })).text();
      const { out: html, skipped } = render(src);
      const missing = { length: skipped };

      if ('showDirectoryPicker' in window) {
        const dir = await folder();
        let file;
        try { file = await dir.getFileHandle(PAGE); }
        catch {
          await idb('readwrite', (s) => s.delete('dir'));
          throw new Error(`That folder has no ${PAGE}. Choose the Personal_Resume folder.`);
        }
        const w = await file.createWritable();
        await w.write(html);
        await w.close();
        say(missing.length ? `Saved to ${PAGE} · ${missing.length} change(s) skipped` : `Saved to ${PAGE} ✓`);
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        a.download = PAGE;
        a.click();
        say(`Downloaded ${PAGE}. Replace the file in your project with it.`);
      }
      edits = {};
      store(edits);
      document.querySelectorAll('[data-edited]').forEach((n) => n.removeAttribute('data-edited'));
      saveBtn.disabled = true;
    } catch (err) {
      if (err?.name === 'AbortError') { refreshCount(); return; }
      say(err.message || 'Couldn’t save.', true);
      saveBtn.disabled = false;
    }
  }

  bar.querySelector('.eb-save').addEventListener('click', save);
  bar.querySelector('.eb-done').addEventListener('click', () => {
    if (Object.keys(edits).length && !confirm('You have unsaved changes. They’ll stay in this browser until you save or discard them. Leave edit mode?')) return;
    disable();
  });
  bar.querySelector('.eb-undo').addEventListener('click', () => {
    if (!Object.keys(edits).length || !confirm('Discard all unsaved changes on this page?')) return;
    edits = {};
    store(edits);
    location.reload();
  });

  document.addEventListener('click', swallow, true);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      active ? bar.querySelector('.eb-done').click() : enable();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && active) { e.preventDefault(); save(); }
  });

  window.EditMode = { enable, disable, toggle: () => (active ? bar.querySelector('.eb-done').click() : enable()), preview: (src) => render(src) };

  // stay in edit mode across pages in this tab
  if (sessionStorage.getItem(ON_KEY) === '1' || new URLSearchParams(location.search).has('edit')) {
    root.setAttribute('data-editing', '');
    addEventListener('DOMContentLoaded', enable);
    if (document.readyState !== 'loading') enable();
  }
})();
