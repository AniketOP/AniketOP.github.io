/* ==========================================================================
   Email composer with a small writing assistant.
   - Ghost-text suggestions as you type (Tab or → to accept, Esc to dismiss)
   - Instant suggestions from a phrase model of recruiter emails, filled with
     the company and role fields
   - A live checklist of what a good first email covers
   - Sends through the visitor's own mail app or Gmail; nothing is stored
     anywhere except a local draft in this browser.
   ========================================================================== */
(() => {
  const root = document.getElementById('compose');
  if (!root) return;
  const EMAIL = 'aniketsinghkumar11@gmail.com';
  const DRAFT_KEY = 'aniket-compose-draft';

  const $ = (s) => root.querySelector(s);
  const f = {
    name: $('[name="from-name"]'),
    company: $('[name="company"]'),
    role: $('[name="role"]'),
    subject: $('[name="subject"]'),
    body: $('[name="body"]'),
  };
  const ghost = $('.ghost');
  const hint = $('.cmp-hint');
  const acceptBtn = $('.cmp-accept');
  const status = $('.cmp-status');
  const checks = [...root.querySelectorAll('[data-check]')];
  const tip = $('.cmp-tip');
  const meta = $('.cmp-meta');

  /* ---------- phrase model ---------- */
  const v = () => ({
    company: f.company.value.trim(),
    role: f.role.value.trim(),
    name: f.name.value.trim(),
  });
  const fill = (s) => {
    const { company, role, name } = v();
    return s
      .replace(/\{at_company\}/g, company ? ` at ${company}` : '')
      .replace(/\{company\}/g, company || 'our team')
      .replace(/\{role\}/g, role || 'AI engineer')
      .replace(/\{name_line\}/g, name ? `\n${name}` : '')
      .replace(/\{i_am\}/g, name ? `I'm ${name}` : "I'm");
  };
  const SENTENCES = {
    greet: ['Hi Aniket,\n\n', 'Hello Aniket,\n\n', 'Dear Aniket,\n\n'],
    intro: [
      '{i_am}, a recruiter{at_company}, and I came across your portfolio.',
      'I came across your portfolio and was impressed by your work on RAG and LangGraph agents.',
      "{i_am} and I'm hiring for a {role} role{at_company}.",
      "{i_am}, and I lead the AI team{at_company}. We're growing.",
    ],
    role: [
      "I'm reaching out about the {role} position on our team{at_company}.",
      "We're looking for an AI engineer with experience in RAG, LLM agents and Python backends.",
      'Your experience with LangChain, LangGraph and Azure OpenAI is a strong match for what we need.',
      "We have a freelance project involving an LLM-powered chatbot and I think you'd be a great fit.",
      "I'm working on a project and would love your help with the AI side of it.",
    ],
    praise: [
      'Your work on the compliance agents at Amdocs stood out to me.',
      'Cutting a 4-hour audit to 35 minutes is exactly the kind of impact we look for.',
      'The résumé assistant on your site was a great touch.',
    ],
    ask: [
      'Would you be open to a quick call this week?',
      'Would you be available for a 30-minute call this week or next?',
      'Could you share your availability for an interview?',
      'Are you currently open to full-time opportunities?',
      'What would be your earliest joining date?',
      'Would you be open to relocating for this role?',
      'Please let me know a few times that work for you.',
      "I've attached the job description for your reference.",
      'Our interview process has three rounds: a screening call, a technical interview and a final round with the team.',
    ],
    close: ['Looking forward to hearing from you.', 'Thanks for your time, and I look forward to hearing from you.'],
    sign: ['\n\nBest regards,{name_line}', '\n\nThanks,{name_line}', '\n\nCheers,{name_line}'],
  };
  const FLOW = ['greet', 'intro', 'role', 'praise', 'ask', 'close', 'sign'];
  const PRESENT = {
    greet: /^\s*(hi|hello|hey|dear)\b/i,
    intro: /\b(i'm|i am|my name|this is|came across|i lead|i work)\b/i,
    role: /\b(role|position|opening|opportunit|project|freelance|contract|looking for)\w*/i,
    praise: /\b(stood out|impress|great touch|impact|loved|liked your)\w*/i,
    ask: /\b(call|chat|interview|availability|available|schedule|joining|open to)\b|\?/i,
    close: /\b(looking forward|hear from you|thanks for your time)\b/i,
    sign: /\b(regards|sincerely|cheers|best,|thanks,)\s*/i,
  };
  const all = () => FLOW.flatMap((cat) => SENTENCES[cat].map((s) => ({ cat, s: fill(s) })));

  function localSuggest(text) {
    // the sign-off ends the email: nothing more to suggest
    if (/\n\s*(best regards|regards|sincerely|cheers|thanks|best),?\s*(\n.*)?$/i.test(text)) return '';
    // what's typed of the current sentence
    const m = text.match(/(?:^|[.!?\n]\s*)([^.!?\n]*)$/);
    const frag = m ? m[1] : text;
    const lowerFrag = frag.toLowerCase();
    const sentences = all();

    // 1) the sentence being typed matches the start of a known one
    if (frag.trim().length >= 2) {
      const hit = sentences.find(({ s }) => {
        const t = s.replace(/^\s+/, '');
        return t.toLowerCase().startsWith(lowerFrag) && t.length > frag.length;
      });
      if (hit) return hit.s.replace(/^\s+/, '').slice(frag.length);
      // 2) the last two words appear inside a known sentence: continue from there
      const words = lowerFrag.trim().split(/\s+/);
      if (words.length >= 2 && /\s$/.test(frag) === false) {
        const tail = words.slice(-2).join(' ');
        const own = `${v().name} ${v().company}`.toLowerCase();
        if (own.trim() && own.includes(tail)) return '';
        for (const { s } of sentences) {
          const i = s.toLowerCase().indexOf(tail);
          if (i > 0 && /\s/.test(s[i - 1])) {
            const rest = s.slice(i + tail.length);
            if (rest.trim()) return rest;
          }
        }
      }
      return '';
    }

    // 3) between sentences: propose the next part of a good email
    const present = new Set(FLOW.filter((cat) => PRESENT[cat].test(text)));
    const next = FLOW.find((cat) => !present.has(cat));
    if (!next) return '';
    if (next === 'greet' && text.trim()) return '';
    const pick = SENTENCES[next].map(fill).find((s) => !text.includes(s.trim()));
    if (!pick) return '';
    if (next === 'greet' || next === 'sign') return pick.replace(/^\s+/, text.trim() ? '\n\n' : '');
    const sep = !text || /\s$/.test(text) ? '' : ' ';
    return sep + pick;
  }

  /* ---------- ghost text ---------- */
  let suggestion = '';
  const caretAtEnd = () => f.body.selectionStart === f.body.value.length && f.body.selectionEnd === f.body.value.length;

  const paint = () => {
    ghost.replaceChildren(document.createTextNode(f.body.value));
    if (suggestion) {
      const s = document.createElement('span');
      s.className = 'ghost-text';
      s.textContent = suggestion;
      ghost.append(s);
    }
    ghost.append(document.createTextNode('​'));
    ghost.scrollTop = f.body.scrollTop;
    root.toggleAttribute('data-suggesting', !!suggestion);
  };
  const autosize = () => {
    f.body.style.height = 'auto';
    f.body.style.height = Math.max(220, f.body.scrollHeight) + 'px';
  };

  function refresh() {
    const text = f.body.value;
    suggestion = document.activeElement === f.body && caretAtEnd() ? localSuggest(text) : '';
    paint();
  }


  function accept(wordOnly = false) {
    if (!suggestion) return false;
    let take = suggestion;
    if (wordOnly) { const m = suggestion.match(/^\s*\S+\s?/); take = m ? m[0] : suggestion; }
    f.body.value += take;
    f.body.setSelectionRange(f.body.value.length, f.body.value.length);
    autosize();
    save();
    update();
    refresh();
    return true;
  }

  f.body.addEventListener('input', () => { autosize(); save(); update(); refresh(); });
  f.body.addEventListener('focus', refresh);
  f.body.addEventListener('click', refresh);
  f.body.addEventListener('blur', () => { suggestion = ''; paint(); });
  f.body.addEventListener('scroll', () => (ghost.scrollTop = f.body.scrollTop));
  f.body.addEventListener('keydown', (e) => {
    if (!suggestion) return;
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); accept(); }
    else if (e.key === 'ArrowRight' && caretAtEnd()) { e.preventDefault(); accept(e.ctrlKey || e.metaKey ? false : true); }
    else if (e.key === 'Escape') { suggestion = ''; paint(); }
  });
  f.body.addEventListener('keyup', (e) => { if (['ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) refresh(); });
  acceptBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); accept(); f.body.focus(); });

  /* ---------- subject: suggested from role / company ---------- */
  const subjectHint = () => {
    const { company, role } = v();
    if (role && company) return `${role} role at ${company}`;
    if (role) return `${role} opportunity`;
    if (company) return `Opportunity at ${company}`;
    return 'Opportunity for an AI engineer';
  };
  const refreshSubject = () => (f.subject.placeholder = `${subjectHint()}  (Tab to use)`);
  f.subject.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey && !f.subject.value) { e.preventDefault(); f.subject.value = subjectHint(); save(); }
  });
  [f.company, f.role, f.name].forEach((i) => i.addEventListener('input', () => { refreshSubject(); save(); update(); }));
  f.subject.addEventListener('input', save);

  /* ---------- templates ---------- */
  const TEMPLATES = {
    interview: () => fill(`Hi Aniket,\n\n{i_am}, a recruiter{at_company}. I came across your portfolio and was impressed by your work on RAG and LangGraph agents.\n\nWe'd like to invite you to interview for the {role} role. Could you share your availability for a 30-minute call this week or next?\n\nLooking forward to hearing from you.\n\nBest regards,{name_line}`),
    job: () => fill(`Hi Aniket,\n\n{i_am} and I'm hiring for a {role} role{at_company}. Your experience with LangChain, LangGraph and Azure OpenAI is a strong match for what we need.\n\nAre you currently open to full-time opportunities? Would you be open to a quick call this week?\n\nThanks,{name_line}`),
    freelance: () => fill(`Hi Aniket,\n\n{i_am}. We have a freelance project involving an LLM-powered chatbot and I think you'd be a great fit.\n\nWould you be open to a quick call this week to talk through the scope?\n\nCheers,{name_line}`),
    hello: () => fill(`Hi Aniket,\n\nI came across your portfolio and really liked the résumé assistant on your site. `),
  };
  const SUBJECTS = { interview: () => `Interview: ${subjectHint()}`, job: subjectHint, freelance: () => 'Freelance AI project', hello: () => 'Hello from your portfolio' };
  root.querySelectorAll('[data-template]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.template;
    if (f.body.value.trim() && !confirm('Replace your current draft with this template?')) return;
    f.body.value = TEMPLATES[k]();
    if (!f.subject.value) f.subject.value = SUBJECTS[k]();
    autosize(); save(); update();
    f.body.focus();
    f.body.setSelectionRange(f.body.value.length, f.body.value.length);
    refresh();
  }));

  /* ---------- checklist ---------- */
  const TIPS = {
    who: 'Say who you are and where you work, so Aniket knows who’s writing.',
    what: 'Mention the role or project you have in mind.',
    next: 'Ask for a clear next step, like a call or an interview slot.',
    sign: 'Sign off with your name.',
  };
  function update() {
    const t = f.body.value;
    const { name, company } = v();
    const done = {
      who: PRESENT.intro.test(t) || (name && company && t.includes(name)),
      what: PRESENT.role.test(t) || (!!v().role && t.includes(v().role)),
      next: PRESENT.ask.test(t),
      sign: PRESENT.sign.test(t),
    };
    checks.forEach((c) => c.toggleAttribute('data-done', !!done[c.dataset.check]));
    const missing = Object.keys(done).find((k) => !done[k]);
    tip.textContent = !t.trim() ? 'Start typing, or pick a template above.' : missing ? TIPS[missing] : 'Looks ready to send.';
    root.toggleAttribute('data-ready', !missing && !!t.trim());
    const words = t.trim() ? t.trim().split(/\s+/).length : 0;
    meta.textContent = words ? `${words} word${words === 1 ? '' : 's'} · ~${Math.max(1, Math.round(words / 200 * 60))}s read` : '0 words';
  }

  /* ---------- local draft ---------- */
  function save() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ n: f.name.value, c: f.company.value, r: f.role.value, s: f.subject.value, b: f.body.value }));
    } catch {}
  }
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (d) { f.name.value = d.n || ''; f.company.value = d.c || ''; f.role.value = d.r || ''; f.subject.value = d.s || ''; f.body.value = d.b || ''; }
  } catch {}

  /* ---------- send ---------- */
  const msg = $('.cmp-msg');
  const payload = () => {
    const subject = f.subject.value.trim() || subjectHint();
    let body = f.body.value.trim();
    return { subject, body };
  };
  const guard = () => {
    if (f.body.value.trim().split(/\s+/).length < 3) {
      msg.textContent = 'Write a few words first.';
      f.body.focus();
      return false;
    }
    msg.textContent = '';
    return true;
  };
  $('.cmp-send').addEventListener('click', () => {
    if (!guard()) return;
    const { subject, body } = payload();
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    msg.textContent = 'Opening your email app…';
  });
  $('.cmp-gmail').addEventListener('click', () => {
    if (!guard()) return;
    const { subject, body } = payload();
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank', 'noopener');
  });
  const copyBtn = $('.cmp-copy');
  copyBtn.addEventListener('click', async () => {
    if (!guard()) return;
    const { subject, body } = payload();
    try {
      await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subject}\n\n${body}`);
      copyBtn.setAttribute('data-copied', '');
      setTimeout(() => copyBtn.removeAttribute('data-copied'), 1600);
    } catch { msg.textContent = 'Copy failed. Select the text and copy it manually.'; }
  });
  $('.cmp-clear').addEventListener('click', () => {
    if (!f.body.value.trim() || confirm('Clear the whole draft?')) {
      Object.values(f).forEach((i) => (i.value = ''));
      localStorage.removeItem(DRAFT_KEY);
      autosize(); update(); refreshSubject(); refresh();
    }
  });


  refreshSubject();
  autosize();
  update();
  paint();
})();
