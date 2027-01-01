// WHSF Trust Trail learner activity. Test 1 -> Spot -> Verify -> Create -> Amplify -> Test 2 -> results.
// Works offline: progress stays in this browser. With a class code, only the code, a random number and the test
// answers are sent (trust_trail_submit). What learners write in the Create mission never leaves the device.
(() => {
  const root = document.querySelector('[data-trust-trail]');
  const D = window.TRUST_TRAIL;
  if (!root || !D) return;
  const API = 'https://ophymlgqnfilgxsuzcuz.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh';
  const STEPS = [['test1', 'Test 1'], ['spot', 'Spot'], ['verify', 'Verify'], ['create', 'Create'], ['amplify', 'Amplify'], ['test2', 'Test 2']];

  const el = (tag, props = {}, kids = []) => {
    const n = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
    });
    kids.forEach((c) => c && n.append(c));
    return n;
  };
  const memory = {};
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return memory[k] ?? d; } };
  const save = (k, v) => { memory[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keep going in memory */ } };
  const uuid = () => {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
  const rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const shuffled = () => { const a = [...Array(10).keys()]; for (let i = 9; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cleanCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

  const fresh = (code = '') => ({ step: 'start', code, attempt: uuid(), first: rand(2) ? 'A' : 'B', order: { test1: shuffled(), test2: shuffled() }, answers: { test1: [], test2: [] }, at: 0, draft: {} });
  let s = load('whsf-trust-trail', null);
  if (!s || !s.step || !s.order) s = fresh();
  const keep = () => save('whsf-trust-trail', s);
  const linkCode = cleanCode((location.hash.match(/^#code=([A-Za-z0-9]+)/) || [])[1]);
  if (linkCode && s.step === 'start') { s.code = linkCode; keep(); }

  const formOf = (test) => (test === 'test1' ? s.first : s.first === 'A' ? 'B' : 'A');
  const score = (test) => D.tests[formOf(test)].filter((p, i) => s.answers[test][i] === p.ok).length;
  const asText = (test) => D.tests.A.map((_, i) => (s.answers[test][i] ? 'T' : 'F')).join('');

  // ---- sending results (queued, so it works after a lesson with no internet)
  async function rpc(name, body) {
    const res = await fetch(API + name, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }
  let sending = false; let again = false;
  async function flush() {
    if (sending) { again = true; return; }
    sending = true;
    try {
      do {
        again = false;
        for (const item of load('whsf-trust-trail-queue', []).filter((q) => !q.failed)) {
          let out;
          try { out = await rpc('trust_trail_submit', { p_code: item.code, p_attempt: item.attempt, p_first: item.first, p_pre: item.pre, p_post: item.post || null }); }
          catch { continue; }
          const now = load('whsf-trust-trail-queue', []);
          save('whsf-trust-trail-queue', out === 'saved'
            ? now.filter((q) => q.attempt !== item.attempt || (q.post && !item.post))
            : now.map((q) => (q.attempt === item.attempt ? { ...q, failed: out } : q)));
        }
      } while (again);
    } finally { sending = false; paintSync(); }
  }
  function queue(post) {
    if (!s.code) return;
    const item = { code: s.code, attempt: s.attempt, first: s.first, pre: asText('test1'), post: post ? asText('test2') : null };
    save('whsf-trust-trail-queue', [...load('whsf-trust-trail-queue', []).filter((q) => q.attempt !== s.attempt), item]);
    flush();
  }
  const FAILED = { bad_code: 'The class code was not recognised, so this result was not added to a group. Tell your facilitator.', closed: 'This class code is closed, so this result was not added. Tell your facilitator.', full: 'This group is full, so this result was not added. Tell your facilitator.', invalid: 'This result could not be added. Tell your facilitator.' };
  function paintSync() {
    const box = root.querySelector('[data-tt-sync]');
    if (!box || !s.code) return;
    const q = load('whsf-trust-trail-queue', []);
    const mine = q.find((x) => x.attempt === s.attempt);
    const waiting = q.filter((x) => !x.failed).length;
    box.textContent = mine?.failed ? FAILED[mine.failed] || FAILED.invalid
      : waiting ? `${waiting} result${waiting > 1 ? 's are' : ' is'} saved on this device. Open this page again with internet to send ${waiting > 1 ? 'them' : 'it'}.`
        : 'Your test answers were added to your group, without your name.';
  }
  window.addEventListener('online', flush);

  // ---- layout
  const go = (step) => { s.step = step; s.at = 0; keep(); render(true); };
  const btn = (text, onclick, kind = 'primary') => el('button', { type: 'button', class: `tt-btn tt-btn-${kind}`, text, onclick });
  function progress() {
    const i = STEPS.findIndex(([k]) => k === s.step);
    if (i < 0) return null;
    return el('ol', { class: 'tt-progress', 'aria-label': 'Your progress' }, STEPS.map(([, name], n) => el('li', { class: n < i ? 'is-done' : n === i ? 'is-now' : '', 'aria-current': n === i ? 'step' : null, text: name })));
  }
  function screen(kids, moveFocus) {
    root.replaceChildren(...[progress(), ...kids].filter(Boolean));
    if (moveFocus) {
      const h = root.querySelector('h1, h2');
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      root.scrollIntoView({ block: 'start' });
    }
  }
  // One question with feedback. `done` runs when the learner moves on.
  function choice(item, done, nextText = 'Next') {
    const out = el('div', { class: 'tt-feedback', role: 'status' });
    const buttons = item.a.map((t, i) => el('button', { type: 'button', class: 'tt-option', text: t, onclick: () => {
      buttons.forEach((b, n) => { b.disabled = true; if (n === item.ok) b.classList.add('is-right'); });
      if (i !== item.ok) buttons[i].classList.add('is-wrong');
      const next = btn(nextText, done);
      out.replaceChildren(el('p', {}, [el('strong', { text: i === item.ok ? 'Yes. ' : `Not quite. The best answer is: ${item.a[item.ok]} ` }), item.why]), next);
      next.focus();
    } }));
    return el('div', { class: 'tt-question' }, [el('h3', { text: item.q }), el('div', { class: 'tt-options' }, buttons), out]);
  }

  // ---- screens
  function start(f) {
    const input = el('input', { id: 'tt-code', type: 'text', value: s.code, maxlength: '8', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-describedby': 'tt-code-help' });
    const note = el('p', { class: 'tt-note', role: 'status' });
    const begin = btn('Start the trail', async () => {
      const code = cleanCode(input.value);
      if (input.value.trim() && code.length !== 6) { note.textContent = 'A class code has 6 letters and numbers. Check it, or leave the box empty.'; input.focus(); return; }
      if (code) {
        begin.disabled = true; note.textContent = 'Checking the code…';
        let ok = true;
        try { ok = await rpc('trust_trail_check_code', { p_code: code }); } catch { /* offline: checked when results are sent */ }
        begin.disabled = false;
        if (!ok) { note.textContent = 'We do not recognise that code. Check it with your facilitator, or leave the box empty.'; input.focus(); return; }
      }
      s = fresh(code); go('test1');
    });
    const offline = el('p', { class: 'tt-small', 'data-tt-offline': '' });
    screen([
      el('h1', { text: 'Trust Trail' }),
      el('p', { class: 'tt-lead', text: 'Can you tell what to trust online? Take a short test, complete four missions, then see how much you improved.' }),
      el('ul', { class: 'tt-list' }, [
        el('li', { text: 'It takes about 40 minutes. You can stop and come back on the same device.' }),
        el('li', { text: 'It is free, and we do not ask for your name, age or email.' }),
        el('li', { text: 'If you are under 18, do this with a teacher, parent or guardian.' })
      ]),
      el('div', { class: 'tt-field' }, [el('label', { for: 'tt-code', text: 'Class code (optional)' }), input, el('p', { id: 'tt-code-help', class: 'tt-small', text: 'Your facilitator gives you this. With a code, your test answers join your group’s total. Without one, nothing is sent.' })]),
      note, begin, offline
    ], f);
    offlineReady();
  }
  async function offlineReady() {
    try {
      if (!('serviceWorker' in navigator) || !('caches' in window)) return;
      await navigator.serviceWorker.ready;
      const src = document.querySelector('script[src*="trust-trail.js"]').src;
      if (!(await caches.match(src)) || !(await caches.match(location.pathname))) return;
      const p = root.querySelector('[data-tt-offline]');
      if (p) p.textContent = 'Saved on this device. You can now use it without internet.';
    } catch { /* not available */ }
  }

  function test(name, f) {
    const posts = D.tests[formOf(name)];
    const i = s.order[name][s.at];
    const answer = (v) => {
      s.answers[name][i] = v;
      if (s.at < 9) { s.at += 1; keep(); render(true); return; }
      if (name === 'test1') { queue(false); go('spot'); } else { queue(true); go('done'); }
    };
    screen([
      el('h2', { text: `Post ${s.at + 1} of 10` }),
      s.at === 0 ? el('p', { text: name === 'test1' ? 'Read each post and decide if you would trust it. Do not look anything up. You will see the answers at the end.' : 'Ten new posts. Use what you learned, and do not look anything up.' }) : null,
      el('figure', { class: 'tt-post' }, [el('figcaption', { text: posts[i].from }), el('blockquote', { text: posts[i].text })]),
      el('div', { class: 'tt-answers' }, [btn('I trust it', () => answer(true), 'choice'), btn('False or misleading', () => answer(false), 'choice')])
    ], f);
  }

  function spot(f) {
    const r = D.spot[s.at]; const picked = new Set(); const need = r.parts.filter((p) => p.sign).length;
    const out = el('div', { class: 'tt-feedback', role: 'status' });
    const parts = r.parts.map((p, i) => el('button', { type: 'button', class: 'tt-option', 'aria-pressed': 'false', text: p.text, onclick: (e) => {
      if (picked.has(i)) picked.delete(i); else picked.add(i);
      e.currentTarget.setAttribute('aria-pressed', String(picked.has(i)));
    } }));
    const check = btn('Check my answers', () => {
      if (!picked.size) { out.textContent = 'Choose at least one line first.'; return; }
      const found = r.parts.filter((p, i) => p.sign && picked.has(i)).length;
      const extra = r.parts.filter((p, i) => !p.sign && picked.has(i)).length;
      parts.forEach((b, i) => { b.disabled = true; if (r.parts[i].sign) b.classList.add('is-sign'); });
      const next = btn(s.at < D.spot.length - 1 ? 'Next message' : 'Go to Verify', () => { if (s.at < D.spot.length - 1) { s.at += 1; keep(); render(true); } else go('verify'); });
      out.replaceChildren(
        el('p', {}, [el('strong', { text: `You found ${found} of ${need} warning signs.` }), extra ? ` You also chose ${extra} line${extra > 1 ? 's' : ''} that ${extra > 1 ? 'are' : 'is'} normal in an honest message.` : '']),
        el('ul', { class: 'tt-list' }, r.parts.filter((p) => p.sign).map((p) => el('li', {}, [el('strong', { text: `${p.text} ` }), p.why]))), next);
      check.remove(); next.focus();
    });
    screen([
      el('h2', { text: 'Mission 1: Spot' }),
      el('p', { text: `Message ${s.at + 1} of ${D.spot.length}. Choose every line that is a warning sign.` }),
      el('h3', { text: r.title }), el('div', { class: 'tt-options' }, parts), check, out
    ], f);
  }

  function verify(f) {
    screen([
      el('h2', { text: 'Mission 2: Verify' }),
      el('p', { text: `Question ${s.at + 1} of ${D.verify.length}. Choose the best way to check.` }),
      choice(D.verify[s.at], () => { if (s.at < D.verify.length - 1) { s.at += 1; keep(); render(true); } else go('create'); }, s.at < D.verify.length - 1 ? 'Next question' : 'Go to Create')
    ], f);
  }

  function create(f) {
    if (s.at === 0) {
      screen([el('h2', { text: 'Mission 3: Create' }), el('p', { text: 'You will write a short correction that people will believe.' }), choice(D.create.opening, () => { s.at = 1; keep(); render(true); }, 'Write my correction')], f);
      return;
    }
    const field = (key, label, rows) => {
      const t = el('textarea', { id: `tt-${key}`, rows, maxlength: '300' }); t.value = s.draft[key] || '';
      t.addEventListener('input', () => { s.draft[key] = t.value; keep(); });
      return el('div', { class: 'tt-field' }, [el('label', { for: `tt-${key}`, text: label }), t]);
    };
    const note = el('p', { class: 'tt-note', role: 'status' });
    screen([
      el('h2', { text: 'Write your correction' }),
      el('p', {}, ['This rumour is going round your school: ', el('strong', { text: D.create.rumour })]),
      el('p', { text: 'You checked, and found out:' }),
      el('ul', { class: 'tt-list' }, D.create.facts.map((t) => el('li', { text: t }))),
      field('truth', 'What is true?', 2), field('check', 'How do you know? Say what you checked.', 2), field('source', 'Where can people check for themselves?', 1),
      el('p', { class: 'tt-small', text: 'Use your own words. This is practice: it stays on this device and is not sent to anyone. If you ever use AI to help write a post, check it and say so.' }),
      note,
      btn('Finish my correction', () => {
        const missing = ['truth', 'check', 'source'].find((k) => (s.draft[k] || '').trim().length < 5);
        if (missing) { note.textContent = 'Write a few words in each box.'; root.querySelector(`#tt-${missing}`).focus(); return; }
        go('amplify');
      })
    ], f);
  }

  function card() {
    const c = el('canvas', { width: 1080, height: 1080 }); const x = c.getContext('2d');
    x.fillStyle = '#fbf8f3'; x.fillRect(0, 0, 1080, 1080); x.fillStyle = '#7b2142'; x.fillRect(0, 0, 1080, 24);
    x.font = '700 76px Inter, Arial, sans-serif'; x.fillText('Before I share, I…', 80, 170);
    const wrap = (text, y) => {
      let line = '';
      text.split(' ').forEach((w) => { if (x.measureText(`${line}${w}`).width > 820 && line) { x.fillText(line, 170, y); y += 58; line = ''; } line += `${w} `; });
      x.fillText(line, 170, y); return y;
    };
    let y = 300;
    D.amplify.card.forEach((t, i) => { x.fillStyle = '#7b2142'; x.font = '700 60px Inter, Arial, sans-serif'; x.fillText(String(i + 1), 80, y); x.fillStyle = '#221a1e'; x.font = '500 46px Inter, Arial, sans-serif'; y = wrap(t, y) + 110; });
    x.fillStyle = '#62565b'; x.font = '500 34px Inter, Arial, sans-serif'; x.fillText('WHSF MIL Lab · worldhsfoundation.org/mil-lab.html', 80, 1000);
    return c;
  }
  function amplify(f) {
    if (s.at === 0) {
      screen([el('h2', { text: 'Mission 4: Amplify' }), el('p', { text: 'Good information only helps if it reaches people, kindly.' }), choice(D.amplify.question, () => { s.at = 1; keep(); render(true); }, 'See my share card')], f);
      return;
    }
    const note = el('p', { class: 'tt-note', role: 'status' });
    const pick = el('fieldset', { class: 'tt-pick' }, [el('legend', { text: 'Who will you show this to first?' }), ...D.amplify.people.map((p) => {
      const r = el('input', { type: 'radio', name: 'tt-who', value: p, checked: s.draft.who === p });
      r.addEventListener('change', () => { s.draft.who = p; keep(); });
      return el('label', {}, [r, p]);
    })]);
    screen([
      el('h2', { text: 'Your share card' }),
      el('p', { text: 'These four habits are yours to pass on. Save the picture and share it, or read it out loud to someone.' }),
      el('div', { class: 'tt-card' }, [el('h3', { text: 'Before I share, I…' }), el('ol', {}, D.amplify.card.map((t) => el('li', { text: t })))]),
      btn('Save as a picture', () => card().toBlob((b) => {
        const a = el('a', { href: URL.createObjectURL(b), download: 'whsf-before-i-share.png' });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }), 'outline'),
      pick, note,
      btn('Take the second test', () => { if (!s.draft.who) { note.textContent = 'Choose who you will show it to.'; return; } go('test2'); })
    ], f);
  }

  function done(f) {
    const before = score('test1'); const after = score('test2'); const diff = after - before;
    const line = diff > 0 ? `You got ${diff} more right than at the start.` : diff === 0 ? (after === 10 ? 'Full marks both times.' : 'You scored the same both times. Look at the answers below to see which posts fooled you.') : 'Your second score was lower this time. That happens: the posts were different. Look at the answers below.';
    const review = (test, title) => el('details', { class: 'tt-review' }, [el('summary', { text: title }), el('ol', {}, D.tests[formOf(test)].map((p, i) => {
      const right = s.answers[test][i] === p.ok;
      return el('li', {}, [el('p', { text: p.text }), el('p', { class: right ? 'tt-right' : 'tt-wrong', text: `${p.ok ? 'Trustworthy' : 'False or misleading'}. You were ${right ? 'right' : 'wrong'}.` }), el('p', { text: p.why })]);
    }))]);
    screen([
      el('h2', { text: 'You finished the Trust Trail' }),
      el('dl', { class: 'tt-scores' }, [el('div', {}, [el('dt', { text: 'First test' }), el('dd', { text: `${before}/10` })]), el('div', {}, [el('dt', { text: 'Second test' }), el('dd', { text: `${after}/10` })])]),
      el('p', { class: 'tt-lead', text: line }),
      s.code ? el('p', { class: 'tt-note', role: 'status', 'data-tt-sync': '', text: 'Sending your answers…' }) : null,
      review('test1', 'Answers to the first test'), review('test2', 'Answers to the second test'),
      el('div', { class: 'tt-actions' }, [
        btn('Next learner on this device', () => { s = fresh(s.code); go('start'); }),
        el('a', { class: 'tt-btn tt-btn-outline', href: 'mil-lab.html#take-part', text: 'Join the MIL Lab' })
      ])
    ], f);
    flush();
  }

  function render(moveFocus = false) {
    const views = { start, spot, verify, create, amplify, done };
    if (s.step === 'test1' || s.step === 'test2') test(s.step, moveFocus); else (views[s.step] || start)(moveFocus);
    if (s.step !== 'start' && s.step !== 'done') root.append(el('button', { type: 'button', class: 'tt-restart', text: 'Start again from the beginning', onclick: () => { s = fresh(s.code); go('start'); } }));
  }
  render();
  flush();
})();
