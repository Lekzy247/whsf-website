// WHSF MIL Lab web app (mil-app.html): Home, Check, Trail, Learn, Teach, class report and Progress. No account, no tracking.
// Everything here stays on the device. Only the Trust Trail can send test answers, and only with a class code.
// The class report reads group totals with a private link that WHSF staff copy from the Forum moderator centre.
// Built to be wrapped later for the app stores: own manifest, works offline, one page, content in separate files
// (mil-lessons.js, trust-trail-data.js), no third-party scripts or fonts.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const LESSONS = window.WHSF_MIL_MODULES;
  const GUIDES = window.WHSF_MIL_GUIDES;
  const VIEWS = ['home', 'check', 'trail', 'learn', 'you', 'teach', 'report', 'progress'];
  const API = 'https://ophymlgqnfilgxsuzcuz.supabase.co/rest/v1/rpc/trust_trail_group_report';
  const API_KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh'; // public browser key, same as the rest of the site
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
  const save = (k, v) => { memory[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* keep in memory */ } };
  const KEY = 'whsf-mil-app';
  const state = { lessons: {}, practice: 0, ...load(KEY, {}) };
  const keep = () => save(KEY, state);
  const show = (box, ...kids) => box.replaceChildren(...kids.filter(Boolean));
  const btn = (text, onclick, kind = '') => el('button', { type: 'button', class: `tt-btn ${kind}`, text, onclick });
  const link = (text, href, kind = '') => el('a', { class: `tt-btn ${kind}`, href, text });
  const lessonsDone = () => LESSONS.filter((m) => state.lessons[m.n]).length;
  const TRAIL = { start: 'Not started', test1: 'First test', spot: 'Mission 1: Spot', verify: 'Mission 2: Verify', create: 'Mission 3: Create', amplify: 'Mission 4: Amplify', test2: 'Second test', done: 'Finished' };
  const trailStep = () => load('whsf-trust-trail', {})?.step || 'start';

  // Practice posts are separate from the Trust Trail tests, so practising never gives away a test answer.
  const PRACTICE = [
    { text: 'A page with the name of a big phone company says it is giving away 500 phones. To enter, send your one-time code.', ok: false, why: 'A one-time code lets someone into your account. No giveaway needs it.' },
    { text: 'Honey can keep for years in a sealed jar without going bad.', ok: true, why: 'True. Honey has very little water, so germs struggle to grow in it.' },
    { text: 'A photo of a politician shaking hands has one hand with six fingers.', ok: false, why: 'Strange hands can be a sign of an AI-made image. Look for the original photo from a news agency.' },
    { text: 'You only use 10% of your brain.', ok: false, why: 'This is a popular myth. Brain scans show we use almost all of it, even when resting.' },
    { text: 'The Sahara is the largest hot desert in the world.', ok: true, why: 'True, and easy to confirm in any atlas. Antarctica is a larger desert, but a cold one.' },
    { text: 'A friend’s account messages you: “I am stuck abroad, please buy me gift cards and send the codes.”', ok: false, why: 'The account may have been taken over. Call your friend before you do anything.' },
    { text: 'Lightning can strike the same place more than once.', ok: true, why: 'True. Tall buildings are often struck many times.' },
    { text: 'A poll says 9 out of 10 people love a new drink. The drink company asked 10 of its own workers.', ok: false, why: 'The group was tiny and chosen by the company, so the result tells you very little.' }
  ];
  const QUESTIONS = [
    { id: 'money', q: 'Does it ask for money, card details, a PIN or a code?', a: [['yes', 'Yes'], ['no', 'No']], stop: 'yes', tip: 'Do not pay, reply or open the link. If you already shared bank details, call your bank on the number printed on your card.' },
    { id: 'rush', q: 'Does it push you to hurry, keep a secret or forward it?', a: [['yes', 'Yes'], ['no', 'No']], flag: 'yes', tip: 'Wait. Pressure is there to stop you checking.' },
    { id: 'who', q: 'Do you know who first made it, and would they really know?', a: [['yes', 'Yes'], ['no', 'No or not sure']], flag: 'no', tip: 'Find the first person or organisation that posted it. “Forwarded” is not a source.' },
    { id: 'else', q: 'Have you found the same facts in another source you trust?', a: [['yes', 'Yes'], ['no', 'No or not yet']], flag: 'no', tip: 'Leave the post. Search for the main claim and read what trusted sources say.' },
    { id: 'photo', q: 'If it has a photo, video or voice note: do you know when and where it was made?', a: [['none', 'It has none'], ['yes', 'Yes'], ['no', 'No or not sure']], flag: 'no', tip: 'Search for the image to see where it first appeared. For a voice note, call the person on a number you already have.' }
  ];
  const TOOLS = [
    ['Google Fact Check Explorer', 'https://toolbox.google.com/factcheck/explorer', 'Search checks already done by fact-checkers'],
    ['TinEye', 'https://tineye.com/', 'Find where a photo appeared before'],
    ['Africa Check', 'https://africacheck.org/', 'Independent fact-checks from Africa'],
    ['FactCheck.org', 'https://www.factcheck.org/', 'Independent fact-checks from the United States']
  ];

  // ---- views
  function home(box) {
    const step = trailStep(); const done = lessonsDone(); const next = LESSONS.find((m) => !state.lessons[m.n]);
    const row = (title, text, href) => el('li', {}, [el('a', { href }, [el('strong', { text: title }), el('span', { text })])]);
    show(box, 
      el('section', { class: 'ma-hero' }, [
        el('div', {}, [
          el('h1', { text: 'Know what to trust before you share it' }),
          el('p', { text: 'Check a post in five questions. Learn to spot scams, false news and AI fakes. Free, with no account.' }),
          el('div', { class: 'tt-actions' }, [link('Check a post', '#check', 'ma-btn-gold'), link(step === 'start' ? 'Start the Trust Trail' : 'Open the Trust Trail', '#trail', 'ma-btn-clear')])
        ]),
        el('img', { src: 'assets/programs/mil-lab-team-800.jpg', alt: 'Four members of the WHSF team clapping together in an office', width: '800', height: '435' })
      ]),
      el('div', { class: 'ma-cols' }, [
        el('section', {}, [el('h2', { text: 'Keep learning' }), el('ul', { class: 'ma-list' }, [
          row('Trust Trail', step === 'start' ? 'A test, four missions and a second test. About 40 minutes.' : step === 'done' ? 'Finished. Open it to see your answers.' : `Continue from: ${TRAIL[step]}`, '#trail'),
          row(next ? `Lesson ${next.n}: ${next.title}` : 'Lessons', next ? `${done} of ${LESSONS.length} lessons finished.` : 'You finished all six. Open one to read it again.', next ? `#learn/${next.n}` : '#learn'),
          row('Quick practice', 'One post at a time. Trust it or not?', '#learn/practice')
        ])]),
        el('section', {}, [el('h2', { text: 'Teach a class or group' }), el('p', { text: 'Run a ready-made 60-minute session, with or without internet. Then see what your group learned and what to go over again.' }), link('For schools and trainers', '#teach', 'tt-btn-outline')])
      ]),
      el('section', {}, [el('h2', { text: 'Guides for you' }), el('p', { text: 'Short, practical help with scams and false claims. Choose the one that fits.' }), guideList()])
    );
  }

  // ---- guides for each community the MIL Lab serves
  const guideList = () => el('ul', { class: 'ma-list ma-list-2' }, [...GUIDES.map((g) => [g.title, g.lead, `#you/${g.id}`]), ['Schools, trainers and youth groups', 'Class codes, a classroom kit and reports.', '#teach']]
    .map(([title, text, href]) => el('li', {}, [el('a', { href }, [el('strong', { text: title }), el('span', { text })])])));
  function you(box, part) {
    const g = GUIDES.find((x) => x.id === part);
    if (!g) { show(box, el('h1', { text: 'Guides for you' }), el('p', { text: 'Choose the one that fits. We do not record what you open.' }), guideList()); return; }
    show(box, 
      el('p', {}, [el('a', { href: '#you', text: 'All guides' })]),
      el('h1', { text: g.title }), el('p', { class: 'tt-lead', text: g.lead }),
      el('ul', { class: 'tt-list' }, g.points.map((p) => el('li', { text: p }))),
      g.help ? el('section', {}, [el('h2', { text: 'Get help' }), sites(g.help)]) : null,
      el('h2', { text: 'What would you do?' }), ...quiz(g.quiz, GUIDES.indexOf(g) + 2, () => link('Check a post', '#check'))
    );
  }

  // ---- schools and trainers
  function teach(box) {
    const item = (title, text) => el('div', {}, [el('dt', { text: title }), el('dd', { text })]);
    show(box, 
      el('h1', { text: 'Teach your group what to trust online' }),
      el('p', { class: 'tt-lead', text: 'A free 60-minute session for schools, trainers and youth groups. You do not need to be a media expert.' }),
      el('div', { class: 'tt-actions' }, [link('Ask for a class code', 'mil-lab.html#take-part'), link('Open the classroom kit', 'trust-trail-kit.html', 'tt-btn-outline')]),
      el('div', { class: 'ma-cols' }, [
        el('section', {}, [el('h2', { text: 'How it works' }), el('ol', { class: 'ma-steps' }, [
          ['Register', 'Tell WHSF about your school or group.'],
          ['Get your class code', 'WHSF sends you a code for learners and a private link to your class report.'],
          ['Run the session', 'Learners take a test, complete four missions, then take a second test. Use phones, or print the sheets.'],
          ['See what changed', 'Compare the two tests and find the posts that fooled most learners.']
        ].map(([t, text]) => el('li', {}, [el('strong', { text: t }), el('span', { text })])))]),
        el('section', {}, [el('h2', { text: 'What you get' }), el('dl', { class: 'ma-defs' }, [
          item('Session plan and answer key', 'Every step is timed, and every answer is explained.'),
          item('A class report', 'Group scores before and after, with the posts to teach again.'),
          item('Certificates', 'Learners who finish all six lessons and the Trust Trail can save one.'),
          item('Privacy for learners', 'We do not ask learners for names, ages or emails. You see group totals, never one learner’s answers.')
        ])])
      ]),
      el('section', { class: 'ma-band' }, [el('h2', { text: 'See a class report' }), el('p', { text: 'This sample uses made-up numbers to show what you would receive.' }), link('Open the sample report', '#report/sample', 'tt-btn-outline')])
    );
  }

  const SAMPLE = { label: 'Sample class', started: 28, finished: 25, before: 5.6, after: 7.8, before_false: 2.4, after_false: 3.9, before_true: 3.2, after_true: 3.9,
    items: ['A', 'B'].flatMap((form) => [17, 23, 12, 24, 19, 14, 9, 20, 15, 22].map((right, i) => ({ form, n: i + 1, right: form === 'A' ? right : Math.min(25, right + 3) }))) };
  async function report(box, part = '') {
    const sample = part === 'sample';
    const say = (title, text) => show(box, el('h1', { text: title }), el('p', { text }), link('For schools and trainers', '#teach', 'tt-btn-outline'));
    let d = SAMPLE; let courses = [];
    if (!sample) {
      if (!/^[0-9a-f-]{36}$/i.test(part)) return say('This report link is not complete', 'Copy the whole link that WHSF sent you and open it again.');
      show(box, el('h1', { text: 'Class report' }), el('p', { role: 'status', text: 'Loading the report…' }));
      try {
        const ask = async (url) => {
          const res = await fetch(url, { method: 'POST', headers: { apikey: API_KEY, Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: part }) });
          if (!res.ok) throw new Error(String(res.status));
          return res.json();
        };
        [d, courses] = await Promise.all([ask(API), ask(API.replace('trust_trail_group_report', 'learn_group_report'))]);
      } catch { if (location.hash === `#report/${part}`) { say('The report could not be loaded', 'Check your internet connection, then open the link again.'); } return; }
      if (location.hash !== `#report/${part}`) return;
      if (!d) return say('We could not find this report', 'Check the link with WHSF. It may have been copied wrongly.');
    }
    const ready = d.items && d.finished >= 5;
    const bar = (label, before, after, max) => el('div', { class: 'ma-bars' }, [el('h3', { text: label }), ...[['Before', before], ['After', after]].map(([name, v]) => el('p', {}, [el('span', { text: name }), el('span', { class: 'ma-track', 'aria-hidden': 'true' }, [(() => { const i = el('i', { class: name === 'After' ? 'is-after' : '' }); i.style.width = `${(v / max) * 100}%`; return i; })()]), el('strong', { text: `${v} out of ${max}` })]))]);
    const posts = window.TRUST_TRAIL.tests;
    const missed = ready ? d.items.filter((x) => x.right < d.finished).sort((a, b) => a.right - b.right).slice(0, 3) : [];
    show(box, 
      sample ? el('p', { class: 'tt-draft', text: 'Sample only. These numbers are made up.' }) : null,
      el('h1', { text: `Class report: ${d.label}` }),
      courses?.length ? el('h2', { text: 'Trust Trail' }) : null,
      el('p', { class: 'tt-lead', text: `${d.finished} of ${d.started} learners finished both tests.${d.practice ? ' This is a practice group, so it is not counted in the public results.' : ''}` }),
      ...(ready ? [
        el('div', { class: 'ma-cols ma-cols-3' }, [bar('All 10 posts', d.before, d.after, 10), bar('False posts spotted', d.before_false, d.after_false, 5), bar('True posts trusted', d.before_true, d.after_true, 5)]),
        el('section', {}, [el('h2', { text: 'Teach these again' }), missed.length ? el('p', { text: 'These posts fooled the most learners, counting both tests.' }) : el('p', { text: 'Every learner got every post right.' }),
          el('ol', { class: 'ma-missed' }, missed.map((x) => { const p = posts[x.form][x.n - 1]; return el('li', {}, [el('p', { class: 'ma-quote', text: p.text }), el('p', {}, [el('strong', { text: `${d.finished - x.right} of ${d.finished} got this wrong. ` }), `It is ${p.ok ? 'trustworthy' : 'false or misleading'}. ${p.why}`])]); }))]),
        el('p', { class: 'tt-small', text: 'Scores are group averages. They show short-term change in this activity, not proof that habits changed later.' })
      ] : [el('p', { text: 'Scores appear after five learners finish both tests. This protects each learner’s privacy.' })]),
      ...(courses || []).map((c) => el('section', {}, [
        el('h2', { text: `Course: ${c.title}` }), el('p', { text: `${c.finished} of ${c.started} learners finished both tests.` }),
        c.after === undefined ? el('p', { text: 'Scores appear after five learners finish both tests.' }) : bar('All 10 questions', c.before, c.after, 10)])),
      el('div', { class: 'tt-actions tt-noprint' }, [btn('Print or save as PDF', () => window.print()), link('For schools and trainers', '#teach', 'tt-btn-outline')])
    );
    const h = $('h1', box); h.tabIndex = -1; h.focus({ preventScroll: true }); document.title = 'Class report | WHSF MIL Lab';
  }

  function check(box) {
    const form = el('form', { novalidate: true }, QUESTIONS.map((x) => el('fieldset', { class: 'ma-q' }, [
      el('legend', { text: x.q }),
      el('div', { class: 'ma-opts' }, x.a.map(([v, text]) => el('label', {}, [el('input', { type: 'radio', name: x.id, value: v }), el('span', { text })])))
    ])));
    const note = el('p', { class: 'tt-note', role: 'status' });
    form.append(note, el('button', { type: 'submit', class: 'tt-btn', text: 'See what to do' }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const got = new FormData(form); const missing = QUESTIONS.find((x) => !got.get(x.id));
      if (missing) { note.textContent = 'Answer every question first.'; form.querySelector(`[name="${missing.id}"]`).focus(); return; }
      const stop = QUESTIONS.filter((x) => x.stop && got.get(x.id) === x.stop); const flags = QUESTIONS.filter((x) => x.flag && got.get(x.id) === x.flag);
      const title = stop.length ? 'Stop. This could be a scam.' : flags.length ? 'Do not share it yet.' : 'Looks well supported.';
      const text = stop.length ? 'Messages that ask for money, a PIN or a code are often scams, even when they look official.' : flags.length ? 'There is still something to check:' : 'You know the source and found it elsewhere. If you share it, include the source.';
      const todo = [...stop, ...flags];
      show(box, 
        el('div', { class: `ma-verdict ${stop.length ? 'is-stop' : flags.length ? 'is-wait' : 'is-ok'}` }, [el('h1', { text: title, tabindex: '-1' }), el('p', { text })]),
        todo.length ? el('ul', { class: 'tt-list' }, todo.map((x) => el('li', { text: x.tip }))) : null,
        el('p', { class: 'tt-small', text: 'This is a guide based on your answers. It cannot tell you for certain that something is true.' }),
        el('h2', { text: 'Free tools to check with' }), tools(),
        el('div', { class: 'tt-actions' }, [btn('Check another post', () => { check(box); top(box); })])
      );
      top(box);
    });
    show(box, el('h1', { text: 'Check before you share' }), el('p', { text: 'Think of the post, message or video. Your answers stay on this device.' }), form);
  }
  const tools = () => sites(TOOLS);
  const sites = (all) => el('ul', { class: 'ma-list' }, all.map(([name, href, text]) => el('li', {}, [el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, [el('strong', { text: name }), el('span', { text: `${text}. Needs internet.` })])])));

  function learn(box, part) {
    if (part === 'practice') return practice(box);
    const m = LESSONS.find((x) => String(x.n) === part);
    if (m) return lesson(box, m);
    show(box, 
      el('h1', { text: 'Learn' }), el('p', { text: 'Six short lessons, each with one question. Do them in any order.' }),
      el('ol', { class: 'ma-list' }, LESSONS.map((x) => el('li', {}, [el('a', { href: `#learn/${x.n}` }, [el('strong', { text: `${x.n}. ${x.title}` }), el('span', { text: state.lessons[x.n] ? 'Finished' : x.lead })])]))),
      el('h2', { text: 'Full course' }), el('ul', { class: 'ma-list' }, [el('li', {}, [el('a', { href: 'learn.html#digital-safety' }, [el('strong', { text: 'Digital Safety, with a certificate' }), el('span', { text: 'Protect your accounts, money and family. About 90 minutes.' })])])]),
      el('h2', { text: 'Quick practice' }), el('p', { text: 'Short posts to judge, one at a time.' }), link('Start practising', '#learn/practice', 'tt-btn-outline')
    );
  }
  // One question with a fixed mixed order. after() returns the button shown once the answer is right.
  function quiz(item, seed, after) {
    const order = item.a.map((_, i) => i).sort((a, b) => ((a * 7 + seed * 5) % 11) - ((b * 7 + seed * 5) % 11));
    const out = el('div', { class: 'tt-feedback', role: 'status' });
    const options = order.map((i) => el('button', { type: 'button', class: 'tt-option', text: item.a[i], onclick: (e) => {
      if (i !== item.ok) { e.currentTarget.classList.add('is-wrong'); e.currentTarget.disabled = true; out.replaceChildren(el('p', { text: 'Not that one. Read the advice again and try another answer.' })); return; }
      options.forEach((x) => { x.disabled = true; }); e.currentTarget.classList.add('is-right');
      const go = after(); out.replaceChildren(el('p', {}, [el('strong', { text: 'Yes. ' }), item.why]), go); go.focus();
    } }));
    return [el('p', { text: item.q }), el('div', { class: 'tt-options' }, options), out];
  }
  function lesson(box, m) {
    const next = LESSONS.find((x) => x.n === m.n + 1);
    show(box, 
      el('p', {}, [el('a', { href: '#learn', text: 'All lessons' })]),
      el('h1', { text: m.title }), el('p', { class: 'tt-lead', text: m.lead }),
      el('ul', { class: 'tt-list' }, m.points.map((p) => el('li', { text: p }))),
      el('h2', { text: 'Your turn' }), ...quiz(m.quiz, m.n, () => { state.lessons[m.n] = true; keep(); return link(next ? `Next: ${next.title}` : 'See my progress', next ? `#learn/${next.n}` : '#progress'); })
    );
  }
  function practice(box) {
    const p = PRACTICE[state.practice % PRACTICE.length];
    const out = el('div', { class: 'tt-feedback', role: 'status' });
    const answer = (v) => {
      buttons.forEach((b) => { b.disabled = true; });
      state.practice = (state.practice + 1) % PRACTICE.length; keep();
      const go = btn('Next post', () => { practice(box); top(box); });
      out.replaceChildren(el('p', {}, [el('strong', { text: v === p.ok ? 'Right. ' : 'Not this time. ' }), p.why]), go); go.focus();
    };
    const buttons = [btn('I trust it', () => answer(true), 'tt-btn-choice'), btn('False or misleading', () => answer(false), 'tt-btn-choice')];
    show(box, 
      el('p', {}, [el('a', { href: '#learn', text: 'All lessons' })]), el('h1', { text: 'Quick practice' }),
      el('figure', { class: 'tt-post' }, [el('blockquote', { text: p.text })]), el('div', { class: 'tt-answers' }, buttons), out
    );
  }

  // Certificate picture, drawn on the device. The name is typed here and never sent or stored.
  async function certificate(name) {
    const c = el('canvas', { width: '1754', height: '1240' }); const x = c.getContext('2d'); const mid = 877;
    const logo = new Image(); logo.src = 'assets/whsf-logo.jpg'; try { await logo.decode(); } catch { /* draw without it */ }
    const line = (text, y, font, color) => { x.font = font; x.fillStyle = color; x.fillText(text, mid, y, 1480); };
    const sans = 'Inter, "Segoe UI", Roboto, Arial, sans-serif';
    x.fillStyle = '#fff'; x.fillRect(0, 0, 1754, 1240); x.fillStyle = '#7b2142'; x.fillRect(0, 0, 1754, 36); x.fillRect(0, 1204, 1754, 36);
    if (logo.naturalWidth) { const h = 170; const w = h * logo.naturalWidth / logo.naturalHeight; x.drawImage(logo, mid - w / 2, 90, w, h); }
    x.textAlign = 'center';
    line('World Humanitarian Support Foundation', 320, `600 34px ${sans}`, '#5b4d55');
    line('Certificate of completion', 430, `700 82px ${sans}`, '#160d1d');
    line('This is to say that', 535, `32px ${sans}`, '#5b4d55');
    line(name, 640, `700 72px ${sans}`, '#7b2142');
    x.fillStyle = '#dcc5d0'; x.fillRect(mid - 480, 672, 960, 3);
    line('finished the WHSF MIL Lab online course in media, information and AI literacy:', 755, `32px ${sans}`, '#160d1d');
    line('six lessons and the Trust Trail (Spot, Verify, Create, Amplify).', 805, `32px ${sans}`, '#160d1d');
    line(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), 920, `600 36px ${sans}`, '#160d1d');
    line('Self-paced online learning. WHSF did not check the learner’s identity. Not an academic qualification.', 1120, `25px ${sans}`, '#5b4d55');
    line('www.worldhsfoundation.org/mil-app.html', 1162, `25px ${sans}`, '#5b4d55');
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  }
  function certificateBox() {
    const left = LESSONS.length - lessonsDone(); const trail = trailStep() === 'done'; const s = el('section', {}, [el('h2', { text: 'Certificate' })]);
    if (left || !trail) {
      const todo = [left ? `${left} more lesson${left > 1 ? 's' : ''}` : '', trail ? '' : 'the Trust Trail'].filter(Boolean).join(' and ');
      s.append(el('p', { text: `Finish ${todo} to get your certificate.` })); return s;
    }
    const input = el('input', { id: 'ma-name', maxlength: '60', autocomplete: 'name' }); const note = el('p', { class: 'tt-note', role: 'status' });
    s.append(el('div', { class: 'tt-field' }, [el('label', { for: 'ma-name', text: 'Name on the certificate' }), input, el('p', { class: 'tt-small', text: 'Your name is not sent to us or saved.' })]),
      btn('Save my certificate', async () => {
        const name = input.value.trim().replace(/\s+/g, ' '); if (name.length < 2) { note.textContent = 'Type your name first.'; input.focus(); return; }
        const blob = await certificate(name); if (!blob) { note.textContent = 'The certificate could not be made on this device.'; return; }
        const a = el('a', { href: URL.createObjectURL(blob), download: 'whsf-mil-lab-certificate.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        note.textContent = 'Saved as a picture. Look in your downloads.';
      }), note);
    return s;
  }

  let installEvent = null;
  function progress(box) {
    const step = trailStep(); const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const note = el('p', { class: 'tt-note', role: 'status' });
    const erase = btn('Delete my progress', () => {
      const waiting = load('whsf-trust-trail-queue', []).some((q) => !q.failed);
      const yes = btn('Yes, delete it', () => {
        ['whsf-mil-app', 'whsf-trust-trail', 'whsf-trust-trail-preview', 'whsf-trust-trail-queue'].forEach((k) => { delete memory[k]; try { localStorage.removeItem(k); } catch { /* blocked */ } });
        location.hash = '#home'; location.reload();
      });
      ask.replaceChildren(el('p', { text: `This removes your lessons and Trust Trail progress from this device.${waiting ? ' Test answers waiting to be sent to your class will be lost.' : ''} It cannot be undone.` }), yes, btn('Keep it', () => { ask.replaceChildren(erase); erase.focus(); }, 'tt-btn-outline'));
      yes.focus();
    }, 'tt-btn-outline');
    const ask = el('div', { class: 'ma-ask' }, [erase]);
    show(box, 
      el('h1', { text: 'My progress' }),
      el('dl', { class: 'tt-scores' }, [el('div', {}, [el('dt', { text: 'Lessons finished' }), el('dd', { text: `${lessonsDone()}/${LESSONS.length}` })]), el('div', {}, [el('dt', { text: 'Trust Trail' }), el('dd', { class: 'ma-word', text: TRAIL[step] })])]),
      certificateBox(),
      standalone ? null : el('section', {}, [
        el('h2', { text: 'Put it on your home screen' }),
        installEvent ? btn('Install', async () => { const e = installEvent; installEvent = null; e.prompt(); const r = await e.userChoice; note.textContent = r.outcome === 'accepted' ? 'Installed. Look for MIL Lab on your home screen.' : 'Not installed. You can do it later from your browser menu.'; })
          : el('p', { text: ios ? 'In Safari, tap Share, then Add to Home Screen.' : 'Open your browser menu and choose Install app or Add to Home screen.' }), note]),
      el('section', {}, [el('h2', { text: 'Join in' }), el('ul', { class: 'ma-list' }, [
        ['Register for the MIL Lab', 'mil-lab.html#take-part', 'Six-week programme, free'], ['For schools and trainers', '#teach', 'Class codes, classroom kit and reports'], ['Trust Trail results', 'trust-trail-results.html', 'Group totals, no names'], ['About the MIL Lab', 'mil-lab.html', 'Who runs it and how it works']
      ].map(([t, href, text]) => el('li', {}, [el('a', { href }, [el('strong', { text: t }), el('span', { text })])])))]),
      el('section', {}, [el('h2', { text: 'Your privacy' }), el('p', {}, ['We do not ask who you are, and your progress stays on this device. ', el('a', { href: 'privacy-policy.html#children', text: 'Read the privacy policy' })]), ask])
    );
  }

  // ---- reading help. Uses only voices installed on the device, so no page text is sent to a speech service.
  const listen = $('[data-listen]'); const larger = $('[data-larger]'); const speech = window.speechSynthesis;
  const voice = () => speech?.getVoices().filter((v) => v.localService && /^en/i.test(v.lang)).sort((a, b) => b.default - a.default)[0];
  const quiet = () => { speech?.cancel(); listen.textContent = 'Listen to this page'; listen.setAttribute('aria-pressed', 'false'); };
  const showListen = () => { listen.hidden = !voice(); };
  if (speech && window.SpeechSynthesisUtterance) { showListen(); speech.addEventListener?.('voiceschanged', showListen); }
  listen.addEventListener('click', () => {
    if (listen.getAttribute('aria-pressed') === 'true') { quiet(); return; }
    const view = $('[data-view]:not([hidden])');
    const parts = [...view.querySelectorAll('h1, h2, h3, p, li, dt, dd, legend, label, blockquote, figcaption, .tt-option, .tt-btn')]
      .filter((n) => n.offsetParent && !n.parentElement.closest('li, label, .tt-option, dd, blockquote')).map((n) => n.innerText.trim()).filter(Boolean);
    listen.textContent = 'Stop listening'; listen.setAttribute('aria-pressed', 'true');
    parts.forEach((text, i) => { const u = new SpeechSynthesisUtterance(text); u.voice = voice(); u.lang = u.voice.lang; u.rate = 0.95; if (i === parts.length - 1) u.onend = quiet; speech.speak(u); });
  });
  window.addEventListener('pagehide', () => speech?.cancel());
  const size = () => { document.body.classList.toggle('ma-large', Boolean(state.large)); larger.textContent = state.large ? 'Normal text' : 'Larger text'; larger.setAttribute('aria-pressed', String(Boolean(state.large))); };
  larger.addEventListener('click', () => { state.large = !state.large; keep(); size(); }); size();

  // ---- routing
  const top = (box) => { const h = $('h1', box); window.scrollTo(0, 0); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  function route(first) {
    quiet();
    const [name, part] = location.hash.slice(1).split('/');
    const view = VIEWS.includes(name) ? name : /^code=|^lang=/.test(name) ? 'trail' : 'home';
    VIEWS.forEach((v) => { $(`[data-view="${v}"]`).hidden = v !== view; });
    document.querySelectorAll('[data-to]').forEach((a) => { if (a.dataset.to === (view === 'you' ? 'learn' : view === 'report' ? 'teach' : view)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const box = $(`[data-view="${view}"]`);
    if (view !== 'trail') ({ home, check, learn, you, teach, report, progress })[view](box, part);
    document.title = `${$('h1, h2', box)?.textContent || 'MIL Lab'} | WHSF MIL Lab`;
    if (first !== true) top(box);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (location.hash === '#progress') route(true); });
  const net = () => { $('[data-offline]').hidden = navigator.onLine; };
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/service-worker.js').catch(() => {}));
  route(true);
})();
