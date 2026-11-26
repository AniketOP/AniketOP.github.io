/* Faux-product demos. Each tells one story in a few beats and loops. */
(() => {
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const hide = (el) => el.setAttribute('data-hidden', '');
  const show = (el) => el.removeAttribute('data-hidden');

  /* ======================================================================
     RAG: a question is typed and sent, the retriever pulls three chunks,
     the answer streams with citations, sources land last.
     ====================================================================== */
  const rag = $('#rag-demo');
  if (rag) {
    const Q = 'Which jackets go with the linen trousers I bought last week?';
    const ANSWER = [
      ['An ', ''], ['unstructured cotton blazer', 'mark'], [' in sand or navy', ''], ['1', 'sup'],
      [' works best. Linen wants soft, breathable layers rather than structured wool', ''], ['2', 'sup'],
      ['. Your trousers are the ecru cut from order A-2291', ''], ['3', 'sup'],
      [', so go one shade darker on top.', ''],
    ];
    const composer = $('.composer-text', rag);
    const bubble = $('.q-bubble', rag);
    const status = $('.status-line', rag);
    const statusText = $('.status-text', rag);
    const chunks = $$('.chunk', rag);
    const answer = $('.answer', rag);
    const sources = $('.sources', rag);
    const latency = $('.latency', rag);
    const placeholder = composer.textContent;

    const renderAnswer = (chars) => {
      answer.replaceChildren();
      let n = chars;
      for (const [text, kind] of ANSWER) {
        if (n <= 0) break;
        const part = text.slice(0, n);
        n -= text.length;
        if (kind) {
          const node = document.createElement(kind);
          node.textContent = part;
          answer.append(node);
        } else answer.append(part);
      }
      if (chars < total) {
        const c = document.createElement('span');
        c.className = 'caret';
        answer.append(c);
      }
    };
    const total = ANSWER.reduce((s, [t]) => s + t.length, 0);

    const reset = () => {
      [bubble, status, ...chunks, sources, latency].forEach(hide);
      chunks.forEach((c) => c.style.setProperty('--v', 0));
      status.classList.remove('done');
      answer.replaceChildren();
      composer.textContent = placeholder;
      composer.classList.add('muted');
    };
    const poster = () => {
      [bubble, status, ...chunks, sources, latency].forEach(show);
      chunks.forEach((c) => c.style.setProperty('--v', c.dataset.score));
      status.classList.add('done');
      statusText.textContent = 'Retrieved 3 of 48,210 chunks · 41 ms';
      renderAnswer(total);
    };

    reset();
    Stage(rag, {
      poster,
      script: async (wait) => {
        reset();
        await wait(900);
        // type the question into the composer
        composer.classList.remove('muted');
        for (let i = 1; i <= Q.length; i++) {
          composer.textContent = Q.slice(0, i);
          await wait(i % 9 === 0 ? 70 : 28);
        }
        await wait(380);
        // send: composer clears, bubble arrives
        composer.textContent = placeholder;
        composer.classList.add('muted');
        show(bubble);
        await wait(500);
        statusText.textContent = 'Embedding query';
        show(status);
        await wait(700);
        statusText.textContent = 'Searching 48,210 vectors';
        await wait(800);
        for (const c of chunks) {
          show(c);
          await wait(90);
          c.style.setProperty('--v', c.dataset.score);
          await wait(160);
        }
        status.classList.add('done');
        statusText.textContent = 'Retrieved 3 of 48,210 chunks · 41 ms';
        await wait(700);
        // stream the answer
        for (let i = 1; i <= total; i += 2) {
          renderAnswer(i);
          await wait(22);
        }
        renderAnswer(total);
        await wait(300);
        show(sources);
        await wait(260);
        show(latency);
        await wait(5200); // payoff holds
        // reset with a visible cause: the thread clears as a unit
        [bubble, status, ...chunks, sources, latency].forEach(hide);
        answer.style.transition = 'opacity 360ms var(--ease-out)';
        answer.style.opacity = 0;
        await wait(420);
        answer.style.opacity = '';
        answer.replaceChildren();
      },
    });
  }

  /* ======================================================================
     Agent audit: a LangGraph-style agent walks 15 Linux hosts,
     flags two misconfigurations, and writes the report.
     ====================================================================== */
  const agent = $('#agent-demo');
  if (agent) {
    const nodes = $$('.node', agent);
    const hosts = $$('.host', agent);
    const log = $('.log', agent);
    const elapsed = $('.elapsed', agent);
    const FLAGS = {
      6: 'PermitRootLogin yes in /etc/ssh/sshd_config',
      11: 'auditd inactive, CIS 4.1.1.2',
    };
    const CHECKS = ['sshd_config', 'pam.d', 'auditd', 'firewalld', 'umask', 'sudoers'];

    const line = (html) => {
      const d = document.createElement('div');
      d.innerHTML = html;
      log.append(d);
      while (log.children.length > 7) log.firstElementChild.remove();
    };
    const setNode = (i) => nodes.forEach((n, k) => {
      n.classList.toggle('active', k === i);
      n.classList.toggle('done', k < i || i === -2);
    });
    const reset = () => {
      setNode(-1);
      hosts.forEach((h) => (h.className = 'host'));
      log.replaceChildren();
      elapsed.textContent = '00:00';
    };
    const clock = (m) => (elapsed.textContent = `${String(Math.floor(m)).padStart(2, '0')}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`);

    const poster = () => {
      setNode(-2);
      hosts.forEach((h, i) => (h.className = 'host ' + (FLAGS[i] ? 'flag' : 'pass')));
      line('<span class="k">plan</span> 15 hosts · 6 control families');
      line('<span class="w">flag</span> lnx-07 · ' + FLAGS[6]);
      line('<span class="w">flag</span> lnx-12 · ' + FLAGS[11]);
      line('<span class="ok">report</span> 13 pass · 2 findings · ticket drafted');
      elapsed.textContent = '35:00';
    };

    reset();
    Stage(agent, {
      poster,
      script: async (wait) => {
        reset();
        await wait(700);
        setNode(0);
        line('<span class="k">plan</span> load CIS benchmark · 15 hosts · 6 control families');
        await wait(1100);
        setNode(1);
        for (let i = 0; i < hosts.length; i++) {
          const h = hosts[i];
          h.className = 'host scan';
          line(`<span class="k">inspect</span> ${h.dataset.name} · ${CHECKS[i % CHECKS.length]}`);
          clock((i + 1) * 2.1);
          await wait(240);
          if (FLAGS[i]) {
            setNode(2);
            h.className = 'host flag';
            line(`<span class="w">flag</span> ${h.dataset.name} · ${FLAGS[i]}`);
            await wait(900);
            setNode(1);
          } else {
            h.className = 'host pass';
          }
          await wait(120);
        }
        setNode(3);
        clock(35);
        line('<span class="ok">report</span> 13 pass · 2 findings · ticket drafted');
        await wait(900);
        setNode(-2);
        await wait(4200);
      },
    });
  }

  /* ======================================================================
     Webhooks: events stream through the dispatcher; one endpoint goes down,
     retries back off 1s → 4s → 16s, the breaker opens, one event lands in
     the DLQ, the breaker half-opens and recovers.
     ====================================================================== */
  const pipe = $('#pipe-demo');
  if (pipe) {
    const topic = $('[data-lane="topic"]', pipe);
    const outcome = $('[data-lane="outcome"]', pipe);
    const crm = $('[data-endpoint="crm"]', pipe);
    const breaker = $('.breaker', pipe);
    const delivered = $('.delivered', pipe);
    const rate = $('.rate', pipe);
    const ENDPOINTS = ['acme', 'billing', 'crm'];
    let count = 1_284_310;
    let seq = 0x4a1f;

    const evt = (label, cls = '', right = '') => {
      const d = document.createElement('div');
      d.className = `evt enter ${cls}`;
      d.innerHTML = `<span>${label}</span><span>${right}</span>`;
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove('enter')));
      return d;
    };
    const push = (lane, node, max = 4) => {
      lane.insertBefore(node, lane.children[1] || null);
      while (lane.children.length > max + 1) lane.lastElementChild.remove();
    };
    const setBreaker = (s) => {
      breaker.dataset.state = s;
      $('.st', breaker).textContent = s;
      crm.classList.toggle('down', s === 'open');
      crm.classList.toggle('half', s === 'half-open');
      $('.st', crm).textContent = s === 'closed' ? '200' : s === 'open' ? '503' : 'probe';
    };
    const bump = () => {
      count += 1180 + Math.floor(Math.random() * 90);
      delivered.textContent = count.toLocaleString('en-US');
      rate.textContent = (1200 + Math.floor(Math.random() * 60)).toLocaleString('en-US') + '/s';
    };
    const clearLanes = () => {
      [topic, outcome].forEach((l) => { while (l.children.length > 1) l.lastElementChild.remove(); });
    };
    const id = () => 'evt_' + (seq++).toString(16);

    const deliverOne = async (wait, to = ENDPOINTS[seq % 2]) => {
      const e = id();
      push(topic, evt(e, '', to));
      await wait(260);
      push(outcome, evt(e, 'ok', '200'));
      bump();
    };

    const poster = () => {
      clearLanes();
      push(topic, evt('evt_4a2c', '', 'crm'));
      push(topic, evt('evt_4a2b', '', 'acme'));
      push(outcome, evt('evt_4a2c', 'dead', 'DLQ'));
      push(outcome, evt('evt_4a2c', 'retry', '480s'));
      push(outcome, evt('evt_4a2c', 'retry', '240s'));
      push(outcome, evt('evt_4a2b', 'ok', '200'));
      setBreaker('open');
      delivered.textContent = count.toLocaleString('en-US');
      rate.textContent = '1,214/s';
    };

    setBreaker('closed');
    Stage(pipe, {
      poster,
      script: async (wait) => {
        clearLanes();
        setBreaker('closed');
        for (let i = 0; i < 6; i++) { await deliverOne(wait); await wait(260); }
        // crm starts failing
        const bad = id();
        push(topic, evt(bad, '', 'crm'));
        await wait(320);
        crm.classList.add('down');
        $('.st', crm).textContent = '503';
        for (const delay of ['30s', '60s', '120s', '240s', '480s']) {
          push(outcome, evt(bad, 'retry', delay));
          await wait(delay === '480s' ? 1000 : 520);
          if (delay === '120s') { setBreaker('open'); }
          await deliverOne(wait, 'acme');
        }
        push(outcome, evt(bad, 'dead', 'DLQ'));
        await wait(1600);
        await deliverOne(wait, 'billing');
        await wait(500);
        setBreaker('half-open');
        await wait(1200);
        setBreaker('closed');
        for (let i = 0; i < 3; i++) { await deliverOne(wait, ENDPOINTS[i]); await wait(280); }
        await wait(2400);
      },
    });
  }

  /* ======================================================================
     MeetAI: a lecture plays, Whisper's transcript streams in line by line
     with the speaker lit, then the summary lands with the action items.
     ====================================================================== */
  const meet = $('#meet-demo');
  if (meet) {
    const lines = $('.tx-lines', meet);
    const tiles = $$('.tile', meet);
    const summary = $('.summary', meet);
    const recTime = $('.rec-time', meet);
    const SCRIPT = [
      [0, 'Prof. Rao', 'Today we look at how the learning rate changes gradient descent.'],
      [0, 'Prof. Rao', 'Too large and the loss bounces around. Too small and training crawls.'],
      [2, 'Sneha', 'Is that why we used a scheduler in the last lab?'],
      [0, 'Prof. Rao', 'Exactly. Assignment 3 is due Friday, and Monday’s quiz covers chapters 4 and 5.'],
    ];
    const speak = (who) => tiles.forEach((t, i) => t.classList.toggle('speaking', i === who));
    const addLine = (who, name, text) => {
      const row = document.createElement('div');
      row.className = 'tx-line';
      row.innerHTML = `<span class="tx-who"></span><span class="tx-text"></span>`;
      row.firstChild.textContent = name;
      lines.append(row);
      while (lines.children.length > 4) lines.firstElementChild.remove();
      return row.lastChild;
    };
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const reset = () => { lines.replaceChildren(); hide(summary); speak(0); recTime.textContent = '00:00'; };
    const poster = () => {
      reset();
      SCRIPT.slice(1).forEach(([w, n, t]) => (addLine(w, n, t).textContent = t));
      show(summary);
      speak(-1);
      recTime.textContent = '41:12';
    };
    reset();
    Stage(meet, {
      poster,
      script: async (wait) => {
        reset();
        let sec = 0;
        await wait(600);
        for (const [who, name, text] of SCRIPT) {
          speak(who);
          const out = addLine(who, name, text);
          const words = text.split(' ');
          for (let i = 1; i <= words.length; i++) {
            out.textContent = words.slice(0, i).join(' ');
            await wait(85);
          }
          sec += 6 + Math.floor(Math.random() * 4);
          recTime.textContent = fmt(sec);
          await wait(450);
        }
        speak(-1);
        recTime.textContent = '41:12';
        await wait(500);
        show(summary);
        await wait(5200);
        hide(summary);
        await wait(400);
      },
    });
  }

  /* ======================================================================
     Tenancy: a request from tenant B reaches for tenant A's rows and the
     row-level policy refuses it; its own rows come back.
     ====================================================================== */
  const ten = $('#tenancy-demo');
  if (ten) {
    const tenants = $$('.tenant', ten);
    const req = $('.req-line', ten);
    const poster = () => {
      tenants[1].classList.add('focus');
      tenants[0].classList.add('blocked');
      req.textContent = 'GET /tenants/palm-grove/invoices  →  403 tenant mismatch';
    };
    Stage(ten, {
      poster,
      script: async (wait) => {
        tenants.forEach((t) => t.classList.remove('focus', 'blocked'));
        req.textContent = 'session: tenant=green-acres · role=ADMIN';
        await wait(1000);
        tenants[1].classList.add('focus');
        await wait(900);
        req.textContent = 'GET /tenants/palm-grove/invoices';
        await wait(900);
        tenants[0].classList.add('blocked');
        req.textContent = 'GET /tenants/palm-grove/invoices  →  403 tenant mismatch';
        await wait(2200);
        tenants[0].classList.remove('blocked');
        req.textContent = 'GET /tenants/green-acres/invoices  →  200 · 42 invoices';
        await wait(2600);
      },
    });
  }
})();
