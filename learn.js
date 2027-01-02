// WHSF Learn (learn.html): short courses with a test before and after, and certificates anyone can check.
// Progress stays in this browser. With a class code, test answers are sent without a name (learn_submit).
// For a certificate, the name is sent once to make the check; the database keeps only a one-way hash of it.
// To add a course: add a content file like learn-digital-safety.js and its answer keys in the database (learn_key).
(() => {
  const root = document.querySelector('[data-learn]');
  const COURSES = window.WHSF_COURSES || [];
  if (!root || !COURSES.length) return;
  const API = 'https://ophymlgqnfilgxsuzcuz.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh'; // public browser key, same as the rest of the site
  const PASS = 7;

  const el = (tag, props = {}, kids = []) => {
    const n = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') n.textContent = v; else if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
    });
    [].concat(kids).forEach((c) => c && n.append(c));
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
  const btn = (text, onclick, kind = '') => el('button', { type: 'button', class: `tt-btn ${kind}`, text, onclick });
  const link = (text, href, kind = '') => el('a', { class: `tt-btn ${kind}`, href, text });
  const actions = (...kids) => el('div', { class: 'tt-actions' }, kids);
  const cleanCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const niceDate = (d) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));

  async function rpc(name, body) {
    const res = await fetch(API + name, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }

  // ---- progress, one record per course
  const fresh = (code = '') => ({ attempt: uuid(), first: crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'A' : 'B', code, test1: [], test2: [], pre: '', post: '', best: '', lessons: {}, mine: [], theirs: [], cert: null });
  const stateOf = (c) => ({ ...fresh(), ...load(`whsf-learn-${c.id}`, null) });
  const states = Object.fromEntries(COURSES.map((c) => [c.id, stateOf(c)]));
  const keep = (c) => save(`whsf-learn-${c.id}`, states[c.id]);
  COURSES.forEach(keep);
  const formOf = (s, test) => (test === 'test1' ? s.first : s.first === 'A' ? 'B' : 'A');
  const score = (c, test, answers) => c.tests[formOf(states[c.id], test)].filter((q, i) => Number(answers[i]) === q.ok).length;
  const lessonsDone = (c) => c.lessons.every((l) => states[c.id].lessons[l.n]);
  const projectDone = (c) => { const s = states[c.id]; return s.mine.length >= 3 && s.theirs.length >= c.project.theirs.length; };
  const passed = (c) => Boolean(states[c.id].best);

  // ---- class results wait here until there is internet
  const QUEUE = 'whsf-learn-queue';
  let sending = false; let again = false;
  async function flush() {
    if (sending) { again = true; return; }
    sending = true;
    try {
      do {
        again = false;
        for (const q of load(QUEUE, []).filter((x) => !x.failed)) {
          let out;
          try { out = await rpc('learn_submit', { p_course: q.course, p_attempt: q.attempt, p_code: q.code, p_first: q.first, p_pre: q.pre, p_post: q.post }); }
          catch { continue; }
          const now = load(QUEUE, []);
          save(QUEUE, out === 'saved' ? now.filter((x) => x.attempt !== q.attempt || (x.post && !q.post)) : now.map((x) => (x.attempt === q.attempt ? { ...x, failed: out } : x)));
        }
      } while (again);
    } finally { sending = false; paintSync(); }
  }
  function queue(c) {
    const s = states[c.id];
    if (!s.code) return;
    save(QUEUE, [...load(QUEUE, []).filter((x) => x.attempt !== s.attempt), { course: c.id, attempt: s.attempt, code: s.code, first: s.first, pre: s.pre, post: s.post || null }]);
    flush();
  }
  const FAILED = { bad_code: 'The class code was not recognised, so this result was not added to a class. Tell your teacher.', closed: 'This class code is closed, so this result was not added. Tell your teacher.', full: 'This class is full, so this result was not added. Tell your teacher.', invalid: 'This result could not be added to the class. Tell your teacher.' };
  function syncLine(s) {
    const mine = load(QUEUE, []).find((x) => x.attempt === s.attempt);
    return mine?.failed ? FAILED[mine.failed] || FAILED.invalid : mine ? 'Saved on this device. Open this page with internet to send it to your class.' : 'Added to your class, without your name.';
  }
  function paintSync() { const box = root.querySelector('[data-sync]'); if (box) box.textContent = syncLine(states[box.dataset.sync]); }
  window.addEventListener('online', flush);

  // ---- drawing
  function screen(title, kids, { back, page } = {}) {
    const h = el('h1', { text: title, tabindex: '-1' });
    root.replaceChildren(...[back ? el('a', { class: 'ln-back', href: back[1], text: `‹ ${back[0]}` }) : null, h, ...[].concat(kids)].filter(Boolean));
    document.title = `${page || title} | WHSF Learn`;
    return h;
  }
  const toTop = () => { const h = root.querySelector('h1'); h.focus({ preventScroll: true }); window.scrollTo(0, 0); };

  function steps(c) {
    const s = states[c.id];
    return [
      { id: 'test1', title: 'First test', text: 'Ten questions. It is fine not to know the answers yet.', done: Boolean(s.pre), open: true },
      ...c.lessons.map((l) => ({ id: String(l.n), title: `Lesson ${l.n}: ${l.title}`, text: l.lead, done: Boolean(s.lessons[l.n]), open: Boolean(s.pre) })),
      { id: 'project', title: c.project.title, text: c.project.lead, done: projectDone(c), open: lessonsDone(c) },
      { id: 'test2', title: 'Last test', text: `Ten new questions. You need ${PASS} out of 10 for the certificate.`, done: passed(c), open: lessonsDone(c) && projectDone(c) },
      { id: 'certificate', title: 'Your certificate', text: 'Add your name, then download it.', done: Boolean(s.cert), open: passed(c) }
    ];
  }

  function home() {
    screen('Learn a skill that protects you', [
      el('p', { class: 'tt-lead', text: 'Free short courses from WHSF. Learn on your phone, practise, and earn a certificate anyone can check.' }),
      el('ul', { class: 'ln-courses' }, COURSES.map((c) => {
        const all = steps(c); const n = all.filter((x) => x.done).length;
        return el('li', {}, [
          el('img', { src: 'assets/home/girls-in-ai-africa.jpg', alt: 'WHSF mentor guiding three learners at a laptop and desktop computer', width: '776', height: '516' }),
          el('div', {}, [el('h2', { text: c.title }), el('p', { text: c.lead }), el('p', { class: 'tt-small', text: `${c.time}. ${c.lessons.length} lessons.` }),
            link(n === all.length ? 'Open the course' : n ? `Continue (${n} of ${all.length} done)` : 'See the course', `#${c.id}`)])
        ]);
      })),
      el('div', { class: 'ma-cols' }, [
        el('section', {}, [el('h2', { text: 'Your privacy' }), el('p', { text: 'There is no account. Your progress and notes stay on this device. We do not keep your name, even for the certificate.' })]),
        el('section', {}, [el('h2', { text: 'More free learning' }), el('ul', { class: 'ma-list' }, [
          ['MIL Lab web app', 'mil-app.html', 'Check posts and learn to spot false news'], ['WHSF Forum', 'forum.html', 'Jobs, grants, mentors and events']
        ].map(([t, h, d]) => el('li', {}, el('a', { href: h }, [el('strong', { text: t }), el('span', { text: d })]))))])
      ])
    ], { page: 'Free courses' });
  }

  function outline(c) {
    const s = states[c.id]; const all = steps(c); const next = all.find((x) => !x.done);
    const results = el('div');
    screen(c.title, [
      el('p', { class: 'tt-lead', text: c.lead }),
      next ? link(s.pre ? `Continue: ${next.title}` : 'Start with the first test', `#${c.id}/${next.id}`) : link('Open your certificate', `#${c.id}/certificate`),
      s.pre ? null : el('div', {}, [el('h2', { text: 'You will learn to' }), el('ul', { class: 'tt-list' }, c.learn.map((t) => el('li', { text: t })))]),
      el('h2', { text: 'Your steps' }),
      el('ol', { class: 'ln-steps' }, all.map((x) => {
        const inside = [el('strong', { text: x.title }), el('span', { text: x.text })];
        return el('li', { class: x.done ? 'is-done' : x === next ? 'is-next' : '' }, [x.open ? el('a', { href: `#${c.id}/${x.id}` }, inside) : el('div', {}, inside), x.done ? el('b', { text: 'Done' }) : null]);
      })),
      results,
      el('h2', { text: 'About this course' }),
      el('p', { text: `${c.time}. It works without internet after you open it once; you need internet only to get the certificate.` }),
      el('p', {}, ['This is a pilot version. Tell us what to improve at ', el('a', { href: 'mailto:info@worldhsfoundation.org', text: 'info@worldhsfoundation.org' }), '.']),
      el('details', { class: 'tt-review' }, [el('summary', { text: 'Sources and further reading' }), el('ul', { class: 'tt-list' }, c.sources.map(([t, h]) => el('li', {}, el('a', { href: h, target: '_blank', rel: 'noopener', text: t }))))]),
      s.pre ? el('button', { type: 'button', class: 'tt-restart', text: 'Start again on this device', onclick: (e) => {
        const box = el('div', { class: 'tt-feedback', role: 'alert' }, [el('p', { text: 'This clears your answers, your progress and your certificate from this device. Download the certificate first if you need it.' }),
          actions(btn('Clear and start again', () => { states[c.id] = fresh(); keep(c); route(); }), btn('Keep my progress', () => { box.replaceWith(again2); again2.focus(); }, 'tt-btn-outline'))]);
        const again2 = e.currentTarget; again2.replaceWith(box);
      } }) : null
    ], { back: ['All courses', '#home'] });
    rpc('learn_public_results', { p_course: c.id }).then((d) => {
      if (!d?.finished || !results.isConnected) return;
      results.replaceChildren(el('h2', { text: 'What learners gained' }), el('p', { text: `${d.finished} learners in ${d.groups} ${d.groups === 1 ? 'class' : 'classes'} finished both tests. The average score went from ${d.before} to ${d.after} out of 10. Each test has different questions.` }));
    }).catch(() => { /* results are optional */ });
  }

  // ---- tests
  function classCode(c, start) {
    const s = states[c.id];
    const input = el('input', { id: 'tt-code', maxlength: '8', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: s.code || load('whsf-learn-code', '') || null });
    const note = el('p', { class: 'tt-note', role: 'alert' });
    const begin = async () => {
      const code = cleanCode(input.value); note.textContent = '';
      if (code) {
        if (code.length !== 6) { note.textContent = 'A class code has six letters and numbers. Check it, or leave it empty.'; input.focus(); return; }
        try { if (!(await rpc('trust_trail_check_code', { p_code: code }))) { note.textContent = 'We do not know this class code. Check it with your teacher, or leave it empty.'; input.focus(); return; } }
        catch { /* no internet: the code is checked when the result is sent */ }
      }
      s.code = code; keep(c); start();
    };
    return [
      el('p', { class: 'tt-lead', text: 'Answer what you would really do. This shows your starting point, so you can see what you gain.' }),
      el('div', { class: 'tt-field' }, [el('label', { for: 'tt-code', text: 'Class code (only if your teacher gave you one)' }), input, el('p', { class: 'tt-small', text: 'With a code, your answers are added to your class without your name.' }), note]),
      btn('Begin the test', begin)
    ];
  }
  function test(c, which, started) {
    const s = states[c.id]; const last = which === 'test2'; const qs = c.tests[formOf(s, which)]; const back = [c.title, `#${c.id}`];
    const name = last ? 'Last test' : 'First test';
    if (!last && s.pre) return screen(name, [el('p', { class: 'tt-lead', text: `You finished this test. Your starting score is ${score(c, 'test1', s.pre)} out of 10.` }), el('p', { text: 'You will see the questions again only in the lessons, so that the last test is fair.' }), link('Back to your steps', `#${c.id}`)], { back });
    if (last && passed(c) && !started) return testResult(c);
    if (!started && !s[which].length) {
      return screen(name, last ? [el('p', { class: 'tt-lead', text: `Ten new questions. You need ${PASS} out of 10 to pass. You can try again if you need to.` }), btn('Begin the test', () => { test(c, which, true); toTop(); })] : classCode(c, () => { test(c, which, true); toTop(); }), { back });
    }
    const i = s[which].length; const q = qs[i];
    const next = btn(i === 9 ? 'Finish the test' : 'Next question', () => {
      s[which].push(picked); keep(c);
      if (s[which].length < 10) { test(c, which, true); toTop(); return; }
      const done = s[which].join(''); s[which] = [];
      if (last) { if (!s.post) s.post = done; if (score(c, 'test2', done) >= PASS) s.best = done; s.latest = done; } else s.pre = done;
      keep(c); if (!last || s.post === done) queue(c);
      testResult(c, which); toTop();
    });
    next.disabled = true; let picked = null;
    const options = q.a.map((a, n) => el('button', { type: 'button', class: 'tt-option', 'aria-pressed': 'false', text: a, onclick: () => { picked = n; options.forEach((o, k) => o.setAttribute('aria-pressed', String(k === n))); next.disabled = false; } }));
    screen(q.q, [el('p', { class: 'ln-count', text: `${name}: question ${i + 1} of 10` }), el('div', { class: 'ln-bar', 'aria-hidden': 'true' }, el('i', { style: `width:${i * 10}%` })), el('div', { class: 'tt-options', role: 'group', 'aria-label': 'Answers' }, options), next], { back, page: `${name}, question ${i + 1}` }).className = 'ln-question';
  }
  function testResult(c, which = 'test2') {
    const s = states[c.id]; const back = [c.title, `#${c.id}`];
    const sync = s.code ? el('p', { class: 'tt-small', 'data-sync': c.id, text: syncLine(s) }) : null;
    if (which === 'test1') return screen('First test finished', [el('p', { class: 'tt-lead', text: `Your starting score is ${score(c, 'test1', s.pre)} out of 10.` }), el('p', { text: 'We will compare it with your score at the end.' }), sync, link('Start lesson 1', `#${c.id}/1`)], { back });
    const answers = s.best || s.latest || s.post; const now = score(c, 'test2', answers); const ok = now >= PASS; const qs = c.tests[formOf(s, 'test2')];
    const missed = [...new Set(qs.filter((q, i) => Number(answers[i]) !== q.ok).map((q) => q.lesson))];
    return screen(ok ? 'You passed' : 'Not yet', [
      el('dl', { class: 'tt-scores' }, [['First test', score(c, 'test1', s.pre)], ['Last test', now]].map(([t, n]) => el('div', {}, [el('dt', { text: t }), el('dd', { text: `${n}/10` })]))),
      sync,
      ok ? link(s.cert ? 'Open your certificate' : 'Get your certificate', `#${c.id}/certificate`) : el('div', {}, [
        el('p', { text: `You need ${PASS} out of 10. Look at ${missed.length === 1 ? 'this lesson' : 'these lessons'} again, then retry when you are ready.` }),
        el('ul', { class: 'tt-list' }, missed.map((n) => el('li', {}, el('a', { href: `#${c.id}/${n}`, text: `Lesson ${n}: ${c.lessons[n - 1].title}` })))),
        btn('Try the last test again', () => { test(c, 'test2', true); toTop(); })]),
      ok ? el('details', { class: 'tt-review' }, [el('summary', { text: 'See the answers' }), el('ol', { class: 'tt-list' }, qs.map((q, i) => el('li', {}, [el('p', {}, el('strong', { text: q.q })), el('p', { class: Number(answers[i]) === q.ok ? 'tt-right' : 'tt-wrong', text: Number(answers[i]) === q.ok ? 'You were right' : `Best answer: ${q.a[q.ok]}` }), el('p', { text: q.why })])))]) : null
    ], { back });
  }

  // ---- lessons: reading parts, a practice, a quick question, one action for today
  const para = (part) => [
    ...(part.p || []).map((t) => el('p', { text: t })),
    part.list ? el('ul', { class: 'tt-list' }, part.list.map((t) => el('li', { text: t }))) : null,
    part.example ? el('p', { class: 'ln-example', text: part.example }) : null,
    part.note ? el('p', { text: part.note }) : null,
    part.links ? el('ul', { class: 'ma-list' }, part.links.map(([t, h, d]) => el('li', {}, el('a', { href: h, target: '_blank', rel: 'noopener' }, [el('strong', { text: t }), el('span', { text: d })])))) : null
  ].filter(Boolean);
  function practice(x, done) {
    const out = el('p', { class: 'tt-note', role: 'status' }); let left;
    const finish = () => { if (left.size) return; out.textContent = 'Practice finished.'; done(); };
    if (x.items && x.yes) { // two choices per line
      left = new Set(x.items.keys());
      return [el('ul', { class: 'ln-sort' }, x.items.map(([text, ok, why], i) => {
        const note = el('p', { class: 'ln-why', role: 'status' });
        const choose = [[x.yes, 1], [x.no, 0]].map(([t, v]) => el('button', { type: 'button', class: 'tt-option', text: t, 'aria-label': `${t}: ${text}`, onclick: (e) => {
          choose.forEach((b) => { b.disabled = true; }); e.currentTarget.classList.add(v === ok ? 'is-right' : 'is-wrong');
          note.replaceChildren(el('strong', { text: v === ok ? 'Yes. ' : `Better: ${ok ? x.yes : x.no}. ` }), why); left.delete(i); finish();
        } }));
        return el('li', {}, [el('p', { class: 'ln-item', text }), el('div', { class: 'ln-two' }, choose), note]);
      })), out];
    }
    left = new Set(x.items.map((it, i) => (it[1] ? i : -1)).filter((i) => i >= 0));
    return [el('p', { text: x.intro }), el('ul', { class: 'ln-message' }, x.items.map(([text, sign, why], i) => {
      const note = el('p', { class: 'ln-why', role: 'status' });
      return el('li', {}, [el('button', { type: 'button', class: 'tt-option', text, onclick: (e) => { e.currentTarget.disabled = true; e.currentTarget.classList.add(sign ? 'is-sign' : 'is-plain'); note.replaceChildren(el('strong', { text: sign ? 'Warning sign. ' : 'Not a warning sign. ' }), why); left.delete(i); if (sign) finish(); } }), note]);
    })), out];
  }
  function lesson(c, l, at = 0) {
    const s = states[c.id]; const total = l.parts.length + 2; const back = [c.title, `#${c.id}`];
    const move = (n) => { lesson(c, l, n); toTop(); };
    const head = [el('p', { class: 'ln-count', text: `Lesson ${l.n}, part ${at + 1} of ${total}` }), el('div', { class: 'ln-bar', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.round((at / total) * 100)}%` }))];
    const prev = at ? btn('Back', () => move(at - 1), 'tt-btn-outline') : null;
    const page = `Lesson ${l.n}: ${l.title}`;
    if (at < l.parts.length) {
      const part = l.parts[at];
      screen(at ? part.h : l.title, [...head, at ? null : el('p', { class: 'tt-lead', text: l.lead }), at ? null : el('h2', { text: part.h }), ...para(part), actions(prev, btn('Next', () => move(at + 1)))], { back, page });
    } else if (at === l.parts.length) {
      const x = l.sort || l.spot; const next = btn('Next', () => move(at + 1)); next.disabled = !s.lessons[l.n];
      screen(x.title, [...head, ...practice(x, () => { next.disabled = false; }), actions(prev, next)], { back, page });
    } else {
      const q = l.quiz; const out = el('div', { class: 'tt-feedback', role: 'status' }); const following = c.lessons[l.n];
      const options = q.a.map((a, n) => el('button', { type: 'button', class: 'tt-option', text: a, onclick: (e) => {
        if (n !== q.ok) { e.currentTarget.classList.add('is-wrong'); e.currentTarget.disabled = true; out.replaceChildren(el('p', { text: 'Not quite. Try another answer.' })); return; }
        options.forEach((b) => { b.disabled = true; }); e.currentTarget.classList.add('is-right'); s.lessons[l.n] = true; keep(c);
        out.replaceChildren(el('p', {}, [el('strong', { text: 'Yes. ' }), q.why]), el('p', {}, [el('strong', { text: 'Do this today: ' }), l.today]),
          link(following ? `Lesson ${following.n}: ${following.title}` : 'Go to the project', `#${c.id}/${following ? following.n : 'project'}`));
      } }));
      screen('Quick question', [...head, el('p', { class: 'tt-lead', text: q.q }), el('div', { class: 'tt-options' }, options), out, actions(prev)], { back, page });
    }
  }

  function project(c) {
    const s = states[c.id]; const p = c.project;
    const note = el('p', { class: 'tt-note', role: 'status' }); const next = link('Go to the last test', `#${c.id}/test2`);
    const paint = () => { const ok = projectDone(c); note.textContent = ok ? 'Project finished. Well done.' : p.need; next.hidden = !ok; };
    const ticks = (title, list, key) => el('fieldset', { class: 'tt-pick' }, [el('legend', { text: title }), ...list.map((t, i) => el('label', {}, [el('input', { type: 'checkbox', checked: s[key].includes(i), onchange: (e) => { s[key] = e.target.checked ? [...s[key], i] : s[key].filter((x) => x !== i); keep(c); paint(); } }), el('span', { text: t })]))]);
    screen(p.title, [el('p', { class: 'tt-lead', text: p.lead }), ticks('On my own phone', p.mine, 'mine'), ticks('With another person', p.theirs, 'theirs'), note, next], { back: [c.title, `#${c.id}`] });
    paint();
  }

  // ---- certificate: drawn on the device, so the picture with the name is never uploaded
  async function draw(c, cert) {
    const k = el('canvas', { width: '1600', height: '1130' }); const g = k.getContext('2d'); const mid = 800;
    const font = (size, weight = 400) => { g.font = `${weight} ${size}px Inter, "Segoe UI", system-ui, Arial, sans-serif`; };
    const line = (text, y, size, weight, colour) => { g.fillStyle = colour; let n = size; do { font(n, weight); n -= 2; } while (g.measureText(text).width > 1320 && n > 20); g.fillText(text, mid, y); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1600, 1130);
    g.fillStyle = '#7b2142'; g.fillRect(0, 0, 1600, 26); g.fillRect(0, 1104, 1600, 26);
    g.fillStyle = '#f2b72f'; g.fillRect(0, 26, 1600, 7); g.fillRect(0, 1097, 1600, 7);
    const logo = new Image(); logo.src = 'assets/whsf-logo.jpg';
    try { await logo.decode(); g.drawImage(logo, mid - 65, 78, 130, 130); } catch { /* the certificate is valid without the logo */ }
    g.textAlign = 'center';
    line('World Humanitarian Support Foundation', 260, 32, 600, '#4a3a42');
    line('Certificate of completion', 360, 66, 700, '#7b2142');
    line('This certifies that', 440, 30, 400, '#4a3a42');
    line(cert.name, 535, 76, 700, '#1d1519');
    g.fillStyle = '#e3d3da'; g.fillRect(mid - 420, 568, 840, 3);
    line('completed the WHSF Learn course', 635, 30, 400, '#4a3a42');
    line(c.title, 712, 54, 700, '#7b2142');
    line(`Six online lessons, a practical project and a final test passed with at least ${PASS} out of 10`, 772, 27, 400, '#4a3a42');
    line(`Issued ${niceDate(cert.date)}`, 842, 29, 600, '#1d1519');
    line(`Certificate number  ${cert.code}`, 962, 36, 700, '#1d1519');
    line('Check it at worldhsfoundation.org/certificate', 1016, 27, 400, '#4a3a42');
    return k;
  }
  function certificate(c) {
    const s = states[c.id]; const back = [c.title, `#${c.id}`];
    if (!s.cert) {
      const name = el('input', { id: 'ln-name', maxlength: '60', autocomplete: 'name' });
      const agree = el('input', { type: 'checkbox', id: 'ln-agree' });
      const note = el('p', { class: 'tt-note', role: 'alert' });
      const make = btn('Make my certificate', async () => {
        const typed = name.value.trim().replace(/\s+/g, ' '); note.textContent = '';
        if (typed.length < 2) { note.textContent = 'Type your full name.'; name.focus(); return; }
        if (!agree.checked) { note.textContent = 'Please tick the box first.'; agree.focus(); return; }
        make.disabled = true; make.textContent = 'Making your certificate…';
        try {
          const d = await rpc('learn_certificate', { p_course: c.id, p_attempt: s.attempt, p_first: s.first, p_pre: s.pre, p_post: s.post, p_final: s.best, p_name: typed });
          if (d.code) { s.cert = { code: d.code, date: d.issued_on, name: typed }; keep(c); if (location.hash === `#${c.id}/certificate`) { certificate(c); toTop(); } return; }
          note.textContent = { name: 'Use letters only in your name, without numbers or symbols.', already: 'A certificate was already made with a different name. Email info@worldhsfoundation.org if the name needs a correction.', busy: 'Many certificates were made from this connection today. Please try again tomorrow.' }[d.error] || 'The certificate could not be made. Email info@worldhsfoundation.org and we will help.';
        } catch { note.textContent = 'You need internet for this step. Check your connection and try again.'; }
        make.disabled = false; make.textContent = 'Make my certificate';
      });
      return screen('Get your certificate', [
        el('p', { class: 'tt-lead', text: 'Type your name exactly as it should appear. You cannot change it afterwards.' }),
        el('div', { class: 'tt-field' }, [el('label', { for: 'ln-name', text: 'Your full name' }), name, el('p', { class: 'tt-small', text: 'WHSF uses your name once to make the certificate check. We do not keep the name.' })]),
        el('div', { class: 'tt-pick' }, el('label', {}, [agree, el('span', { text: 'I am 18 or older, or my parent, guardian or teacher agrees.' })])),
        note, make
      ], { back });
    }
    const img = el('img', { class: 'ln-cert', alt: `Certificate of completion. ${s.cert.name} completed the WHSF Learn course ${c.title} on ${niceDate(s.cert.date)}. Certificate number ${s.cert.code}.`, width: '1600', height: '1130' });
    const row = actions();
    screen('Your certificate', [img, el('p', {}, ['Certificate number ', el('strong', { text: s.cert.code })]), row,
      el('p', { text: 'Download it now. WHSF does not keep a copy, because we do not store your name.' }),
      el('p', {}, ['Anyone can ', el('a', { href: `#check/${s.cert.code}`, text: 'check this certificate' }), ' with the number and your name.']),
      el('h2', { text: 'What next?' }), el('ul', { class: 'ma-list' }, [['Join the WHSF Forum', 'forum.html', 'Find jobs, grants, mentors and events. Everyone is ID-checked.'], ['Take the Trust Trail', 'mil-app.html#trail', 'Learn to tell true posts from false ones']].map(([t, h, d]) => el('li', {}, el('a', { href: h }, [el('strong', { text: t }), el('span', { text: d })]))))
    ], { back });
    draw(c, s.cert).then((k) => k.toBlob((blob) => {
      if (!blob || !img.isConnected) return;
      const url = URL.createObjectURL(blob); const file = `WHSF-certificate-${s.cert.code}.png`; img.src = url;
      row.append(el('a', { class: 'tt-btn', href: url, download: file, text: 'Download' }), btn('Print', () => window.print(), 'tt-btn-outline'));
      const shared = typeof File === 'function' ? new File([blob], file, { type: 'image/png' }) : null;
      if (shared && navigator.canShare?.({ files: [shared] })) row.append(btn('Share', () => navigator.share({ files: [shared], title: 'My WHSF certificate' }).catch(() => {}), 'tt-btn-outline'));
    }, 'image/png'));
  }

  function check(given = '') {
    const code = el('input', { id: 'ln-code', maxlength: '24', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'WHSF-', value: given || null });
    const name = el('input', { id: 'ln-who', maxlength: '60', autocomplete: 'off' });
    const out = el('div', { role: 'status' });
    const form = el('form', { onsubmit: async (e) => {
      e.preventDefault();
      if (!code.value.trim() || !name.value.trim()) { out.replaceChildren(el('p', { class: 'tt-note', text: 'Type both the number and the name.' })); (code.value.trim() ? name : code).focus(); return; }
      out.replaceChildren(el('p', { text: 'Checking…' }));
      try {
        const d = await rpc('learn_check_certificate', { p_code: code.value, p_name: name.value });
        out.replaceChildren(d.genuine
          ? el('div', { class: 'ma-verdict is-ok' }, [el('h2', { text: 'Genuine WHSF certificate' }), el('p', { text: `The number and the name match. Course: ${d.course}. Issued ${niceDate(d.issued_on)}.` })])
          : el('div', { class: 'ma-verdict is-wait' }, [el('h2', { text: 'No match found' }), el('p', { text: 'Check the number and the spelling of the name. If it still does not match, do not rely on the certificate. Email info@worldhsfoundation.org and we will look into it.' })]));
      } catch { out.replaceChildren(el('p', { class: 'tt-note', text: 'We could not check it. Look at your internet connection and try again.' })); }
    } }, [
      el('div', { class: 'tt-field' }, [el('label', { for: 'ln-code', text: 'Certificate number' }), code]),
      el('div', { class: 'tt-field' }, [el('label', { for: 'ln-who', text: 'Name on the certificate' }), name]),
      el('button', { type: 'submit', class: 'tt-btn', text: 'Check certificate' })]);
    screen('Check a certificate', [el('p', { class: 'tt-lead', text: 'For employers, schools and partners. Type the number and the name as they appear on the certificate.' }), form, out,
      el('p', { class: 'tt-small', text: 'For privacy, we only confirm a match. We never show a learner’s name or details.' })], { back: ['WHSF Learn', '#home'] });
  }

  function teach() {
    screen('Teach with WHSF Learn', [
      el('p', { class: 'tt-lead', text: 'Use a course with your class, club or community group. It is free.' }),
      el('ol', { class: 'ma-steps' }, [['Ask for a class code', 'One code works for WHSF Learn and the MIL Lab Trust Trail.'], ['Take the first test together', 'Learners type the code before the test. They do not give a name to join the class.'], ['Do two lessons in each session', 'Three sessions cover all six lessons. Talk about each practice as a group.'], ['Finish with the project and last test', 'Learners can get their own certificate when they pass.'], ['Read your class report', 'With five or more finished learners, it shows the average score before and after.']].map(([t, d]) => el('li', {}, [el('strong', { text: t }), el('span', { text: d })]))),
      actions(link('Ask for a class code', `mailto:info@worldhsfoundation.org?subject=${encodeURIComponent('Class code for WHSF Learn')}&body=${encodeURIComponent('School or group name:\nCountry:\nNumber of learners:\nAge range:\nStart date:')}`)),
      el('h2', { text: 'Keep learners safe' }),
      el('ul', { class: 'tt-list' }, ['Learners under 18 take part through a school, parent or guardian.', 'Lesson 5 is about bullying and blackmail. Read it first, and tell learners who they can speak to privately.', 'Never ask a learner to show private messages to the class.']),
      el('p', {}, ['Read the ', el('a', { href: 'child-safeguarding-policy.html', text: 'WHSF child safeguarding policy' }), '.'])
    ], { back: ['WHSF Learn', '#home'] });
  }

  // ---- reading help. Uses only voices installed on the device.
  const listen = document.querySelector('[data-listen]'); const larger = document.querySelector('[data-larger]'); const speech = window.speechSynthesis;
  const voice = () => speech?.getVoices().filter((v) => v.localService && /^en/i.test(v.lang)).sort((a, b) => b.default - a.default)[0];
  const quiet = () => { speech?.cancel(); listen.textContent = 'Listen to this page'; listen.setAttribute('aria-pressed', 'false'); };
  const showListen = () => { listen.hidden = !voice(); };
  if (speech && window.SpeechSynthesisUtterance) { showListen(); speech.addEventListener?.('voiceschanged', showListen); }
  listen.addEventListener('click', () => {
    if (listen.getAttribute('aria-pressed') === 'true') { quiet(); return; }
    const parts = [...root.querySelectorAll('h1, h2, p, li, .tt-option, legend, label')].filter((n) => n.offsetParent && !n.querySelector('p, li, .tt-option, label')).map((n) => n.textContent.trim()).filter(Boolean);
    listen.textContent = 'Stop listening'; listen.setAttribute('aria-pressed', 'true');
    parts.forEach((text, i) => { const u = new SpeechSynthesisUtterance(text); u.voice = voice(); u.lang = u.voice.lang; u.rate = 0.95; if (i === parts.length - 1) u.onend = quiet; speech.speak(u); });
  });
  window.addEventListener('pagehide', () => speech?.cancel());
  const size = (on) => { document.body.classList.toggle('ma-large', on); larger.setAttribute('aria-pressed', String(on)); larger.textContent = on ? 'Normal text' : 'Larger text'; save('whsf-learn-large', on); };
  larger.addEventListener('click', () => size(larger.getAttribute('aria-pressed') !== 'true'));
  size(load('whsf-learn-large', false));
  const offline = document.querySelector('[data-offline]');
  const net = () => { offline.hidden = navigator.onLine; };
  window.addEventListener('online', net); window.addEventListener('offline', net); net();

  // ---- addresses: #digital-safety/3, #check/WHSF-XXXX-XXXX, #teach, #code=ABC123
  function route(first) {
    quiet();
    const raw = location.hash.slice(1); const given = (raw.match(/^code=([A-Za-z0-9]+)/) || [])[1];
    if (given) { save('whsf-learn-code', cleanCode(given)); history.replaceState(null, '', `#${COURSES[0].id}`); return route(first); }
    const number = new URLSearchParams(location.search).get('number');
    const [name, part] = raw.split('/'); const c = COURSES.find((x) => x.id === name);
    const at = c ? 'home' : name || (number ? 'check' : 'home');
    document.querySelectorAll('[data-to]').forEach((a) => { if (a.dataset.to === at) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (name === 'check' || (number && !raw)) check((part || number || '').slice(0, 24));
    else if (name === 'teach') teach();
    else if (!c) home();
    else {
      const step = steps(c).find((x) => x.id === part);
      if (!step || !step.open) outline(c);
      else if (part === 'test1' || part === 'test2') test(c, part);
      else if (part === 'project') project(c);
      else if (part === 'certificate') certificate(c);
      else lesson(c, c.lessons.find((l) => String(l.n) === part));
    }
    if (first !== true) toTop();
  }
  window.addEventListener('hashchange', route);
  route(true); flush();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/service-worker.js').catch(() => { /* works online without it */ });
})();
