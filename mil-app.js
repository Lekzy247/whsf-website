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
          el('h1', { text: 'Is this message real?' }),
          el('p', { text: 'Paste it here to see the warning signs, before you pay, click or share. Free, private and no account.' }),
          el('div', { class: 'tt-actions' }, [link('Check a message', '#check', 'ma-btn-gold'), link(step === 'start' ? 'Start the Trust Trail' : 'Open the Trust Trail', '#trail', 'ma-btn-clear')])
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
      el('h2', { text: 'What would you do?' }), ...quiz(g.quiz, GUIDES.indexOf(g) + 2, () => link('Check a message', '#check'))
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

  // ---- Is this message real? Four screens: Spot, Verify, Create, Amplify. The message is kept in memory only, never saved or sent.
  const SCAN = window.WHSF_CHECK; const ASK = ['who', 'else', 'photo']; const PARTS = ['spot', 'verify', 'create', 'amplify'];
  const SITE = 'https://www.worldhsfoundation.org/check';
  let job = null; let draft = ''; let logo;
  const stepBar = (now) => el('ol', { class: 'mc-steps', 'aria-label': 'Steps' }, PARTS.map((p, i) => el('li', { class: i < PARTS.indexOf(now) ? 'is-done' : null, 'aria-current': p === now ? 'step' : null, text: p[0].toUpperCase() + p.slice(1) })));
  const go = (part) => { location.hash = `#check/${part}`; };
  const HELP = () => el('details', { class: 'mc-help' }, [el('summary', { text: 'I already paid, clicked or shared a code' }), el('ol', { class: 'tt-list' }, [
    'Call your bank or mobile money company now, on the number on your card or their official website. Ask them to stop the payment and block the card.',
    'Change the password of the account, and of any other account with the same password. Turn on two-step verification.',
    'If you shared a WhatsApp code, open WhatsApp and register your number again. This signs the other person out.',
    'Tell family and friends, so nobody sends money to someone using your name.',
    'Keep the messages and receipts, and report it to the police or your country’s fraud office.'
  ].map((text) => el('li', { text }))), el('p', {}, ['This can happen to anyone. ', el('a', { href: 'scam-alert.html', text: 'Read the WHSF scam alert' })])]);

  function check(box, part = '') {
    if (part.startsWith('text=')) { // a message shared from another app (see service-worker.js)
      try { draft = decodeURIComponent(part.slice(5)).slice(0, 4000); } catch { draft = ''; }
      history.replaceState(null, '', '#check'); part = '';
    }
    if (!part || (!job && PARTS.includes(part))) { if (part) history.replaceState(null, '', '#check'); return ask1(box); }
    return ({ spot, verify, create, amplify })[part] ? ({ spot, verify, create, amplify })[part](box) : ask1(box);
  }
  function ask1(box) {
    const note = el('p', { class: 'tt-note', role: 'status' });
    const area = el('textarea', { id: 'mc-text', class: 'mc-text', rows: '6', maxlength: '4000', placeholder: 'Press and hold, then choose Paste', 'aria-describedby': 'mc-private' });
    area.value = draft; area.addEventListener('input', () => { draft = area.value; });
    const form = el('form', { novalidate: true }, [el('label', { for: 'mc-text', class: 'mc-label', text: 'Paste the message here' }), area, el('p', { id: 'mc-private', class: 'tt-small', text: 'Your message stays on this device. WHSF never sees it.' }), note,
      el('div', { class: 'tt-actions' }, [el('button', { type: 'submit', class: 'tt-btn', text: 'Check this message' }), btn('Use an example', () => { draft = area.value = 'Congratulations! Your number has won a $5,000 grant. Pay $15 today to claim it: bit.ly/claim-grant'; area.focus(); }, 'tt-btn-outline')])]);
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const text = area.value.trim();
      if (text.length < 8) { note.textContent = 'Paste or type the message first.'; area.focus(); return; }
      job = { text, found: SCAN.scan(text), answers: {} }; go('spot');
    });
    show(box, el('h1', { text: 'Is this message real?' }), el('p', { text: 'Paste a message you are not sure about. See the warning signs and what to do next.' }), form,
      el('section', { class: 'mc-other' }, [el('h2', { text: 'Is it a photo, video or voice note?' }), el('p', { text: 'Answer five quick questions about it instead.' }), btn('Check a photo, video or voice note', () => { job = { text: '', found: null, answers: {} }; go('verify'); }, 'tt-btn-outline')]), HELP());
  }
  const again = (kind = 'tt-btn-outline') => btn('Check another message', () => { job = null; draft = ''; location.hash = '#check'; }, kind);
  function marked(text, signs) {
    const out = el('blockquote', { class: 'mc-msg' }); let at = 0;
    SCAN.ranges(signs).forEach(([a, b]) => { out.append(text.slice(at, a), el('mark', { text: text.slice(a, b) })); at = b; });
    out.append(text.slice(at)); return out;
  }
  function spot(box) {
    const { text, found } = job; if (!found) return verify(box);
    const n = found.signs.length; const count = `${n} warning sign${n === 1 ? '' : 's'}`;
    const [kind, title, lead] = found.level === 'stop' ? ['is-stop', 'Stop. This looks like a scam.', `We found ${count}. Do not pay, reply, click or share a code.`]
      : found.level === 'care' ? ['is-wait', 'Be careful with this one.', `We found ${count}. Check it before you act or share.`]
      : ['is-plain', 'We found no common warning signs.', 'This does not prove it is real. A careful scam can look normal, so check the facts too.'];
    show(box, stepBar('spot'), el('div', { class: `ma-verdict ${kind}` }, [el('h1', { text: title }), el('p', { text: lead })]),
      found.english ? null : el('p', { class: 'mc-lang', text: 'This message may not be in English. The checker knows English only, so it can miss signs here.' }),
      el('h2', { text: n ? 'What we found in the message' : 'The message' }), marked(text, found.signs),
      n ? el('ul', { class: 'mc-signs' }, found.signs.map((s) => el('li', {}, [el('strong', { text: s.title }), el('span', { text: s.why })]))) : null,
      el('div', { class: 'tt-actions' }, [link('Next: check the facts', '#check/verify'), again()]),
      HELP(), el('p', { class: 'tt-small', text: 'This is a guide, not proof. If it could be from a real company or person, contact them on a number you already have.' }));
  }
  function result() {
    const got = job.answers; const all = job.found ? QUESTIONS.filter((x) => ASK.includes(x.id)) : QUESTIONS;
    const stop = all.filter((x) => x.stop && got[x.id] === x.stop); const flags = all.filter((x) => x.flag && got[x.id] === x.flag); const level = job.found?.level;
    if (level === 'stop' || stop.length) return { kind: 'is-stop', title: 'Treat it as a scam.', text: 'Do not pay, reply or share it. Block the sender. If it could be real, contact the company or person on a number you already have.', todo: stop };
    if (flags.length) return { kind: 'is-wait', title: 'Do not share it yet.', text: 'There is still something to check:', todo: flags };
    if (level === 'care') return { kind: 'is-wait', title: 'You found support for it. Still take care.', text: 'The facts may be right, but the message has warning signs. Use the official website, not the message.', todo: [] };
    return { kind: 'is-ok', title: 'It looks well supported.', text: 'You know the source and found it elsewhere. If you share it, say where it came from.', todo: [] };
  }
  function verify(box) {
    const ask = job.found ? QUESTIONS.filter((x) => ASK.includes(x.id)) : QUESTIONS; const scam = job.found?.level === 'stop';
    const words = job.text ? SCAN.keywords(job.text) : '';
    const search = el('input', { type: 'search', id: 'mc-search', class: 'mc-input', value: words, maxlength: '150' });
    const finder = words ? el('form', { class: 'mc-search' }, [el('label', { for: 'mc-search', class: 'mc-label', text: 'Search the web for it' }), search, el('p', { class: 'tt-small', text: 'These words go to Google when you press Search. Take out any names or private details first.' }), el('button', { type: 'submit', class: 'tt-btn tt-btn-outline', text: 'Search' })]) : null;
    finder?.addEventListener('submit', (e) => { e.preventDefault(); if (search.value.trim()) window.open(`https://www.google.com/search?q=${encodeURIComponent(`${search.value.trim()} scam`)}`, '_blank', 'noopener,noreferrer'); });
    const note = el('p', { class: 'tt-note', role: 'status' }); const out = el('div', { class: 'mc-out' });
    const form = el('form', { novalidate: true }, ask.map((x) => el('fieldset', { class: 'ma-q' }, [
      el('legend', { text: x.q }),
      el('div', { class: 'ma-opts' }, x.a.map(([v, text]) => el('label', {}, [el('input', { type: 'radio', name: x.id, value: v, checked: job.answers[x.id] === v }), el('span', { text })])))
    ])));
    form.append(note, el('button', { type: 'submit', class: 'tt-btn', text: 'See the result' }));
    const finish = (move) => {
      const r = result(); job.done = true;
      const head = el('h2', { text: r.title, tabindex: '-1' });
      out.replaceChildren(el('div', { class: `ma-verdict ${r.kind}` }, [head, el('p', { text: r.text })]),
        r.todo.length ? el('ul', { class: 'tt-list' }, r.todo.map((x) => el('li', { text: x.tip }))) : '',
        el('p', { class: 'tt-small', text: 'This is a guide based on the message and your answers. It cannot tell you for certain that something is true.' }),
        el('div', { class: 'tt-actions' }, [link(r.kind === 'is-ok' ? 'Next: make a poster' : 'Next: make a warning poster', '#check/create'), again()]));
      if (move) { head.focus({ preventScroll: true }); out.scrollIntoView({ block: 'start' }); }
    };
    form.addEventListener('change', () => { ask.forEach((x) => { job.answers[x.id] = new FormData(form).get(x.id); }); if (job.done) finish(false); });
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const missing = ask.find((x) => !job.answers[x.id]);
      if (missing) { note.textContent = 'Answer every question first.'; form.querySelector(`[name="${missing.id}"]`).focus(); return; }
      note.textContent = ''; finish(true);
    });
    show(box, stepBar('verify'), el('h1', { text: 'Check the facts' }),
      scam ? el('p', {}, ['The warning signs are strong enough to stop here. You can ', el('a', { href: '#check/create', text: 'go straight to a warning poster' }), ', or check more below.']) : el('p', { text: job.found ? 'Three quick questions. Search first if you are not sure.' : 'Think of the photo, video or voice note. Your answers stay on this device.' }),
      finder, form, out, el('h2', { text: 'Free tools to check with' }), tools());
    if (job.done) finish(false);
  }
  const posterFor = () => { job.say ||= job.found?.signs[0]?.say || (job.answers.money === 'yes' ? 'family' : job.answers.rush === 'yes' ? 'rush' : 'share'); return job.say; };
  const getLogo = () => { logo ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'assets/whsf-logo.jpg'; }); return logo; };
  const paint = async (canvas) => { const say = posterFor(); canvas.setAttribute('aria-label', `Poster: ${SCAN.POSTERS[say].join('. ')}`); await SCAN.draw(canvas, say, job.tall, await getLogo()); };
  function create(box) {
    const say = posterFor(); const canvas = el('canvas', { class: 'mc-poster', role: 'img', width: '1080', height: '1080' });
    const list = [...new Set([...(job.found?.signs || []).map((s) => s.say), say, 'share', ...Object.keys(SCAN.POSTERS)])];
    const pick = el('select', { id: 'mc-pick', class: 'mc-input' }, list.map((k) => el('option', { value: k, selected: k === say, text: SCAN.POSTERS[k][0] })));
    pick.addEventListener('change', () => { job.say = pick.value; paint(canvas); });
    const shape = el('fieldset', { class: 'ma-q' }, [el('legend', { text: 'Shape' }), el('div', { class: 'ma-opts' }, [['', 'Post (square)'], ['1', 'Status or story (tall)']].map(([v, text]) => el('label', {}, [el('input', { type: 'radio', name: 'mc-shape', value: v, checked: Boolean(v) === Boolean(job.tall), onchange: () => { job.tall = Boolean(v); paint(canvas); } }), el('span', { text })])))]);
    show(box, stepBar('create'), el('h1', { text: 'Warn other people' }), el('p', { text: 'Your poster is ready. Change the words or shape if you like.' }),
      el('div', { class: 'mc-make' }, [canvas, el('div', {}, [el('label', { for: 'mc-pick', class: 'mc-label', text: 'Message' }), pick, shape, el('p', { class: 'tt-small', text: 'The poster does not show the message you checked, or your name.' }), link('Next: share it', '#check/amplify')])]));
    paint(canvas);
  }
  function amplify(box) {
    const words = SCAN.POSTERS[posterFor()]; const text = `${words.join('. ').replace('?.', '?')} Check a message for free: ${SITE}`;
    const canvas = el('canvas', { class: 'mc-poster', role: 'img', width: '1080', height: '1080' }); const note = el('p', { class: 'tt-note', role: 'status' });
    let file = null; const actions = el('div', { class: 'tt-actions' });
    const saveIt = btn('Save the picture', () => { if (!file) return; const a = el('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); note.textContent = 'Saved. Look in your photos or downloads.'; }, 'tt-btn-outline');
    actions.append(saveIt);
    paint(canvas).then(() => canvas.toBlob((blob) => {
      if (!blob) { note.textContent = 'The picture could not be made on this device. You can still share the words.'; saveIt.remove(); return; }
      file = new File([blob], 'check-before-you-share.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { saveIt.before(btn('Share the poster', async () => { try { await navigator.share({ files: [file], text }); note.textContent = 'Thank you for warning others.'; } catch (e) { if (e.name !== 'AbortError') note.textContent = 'Sharing did not work here. Save the picture, then add it to your post.'; } })); }
    }, 'image/png'));
    const copy = btn('Copy the words', async () => { try { await navigator.clipboard.writeText(text); note.textContent = 'Copied.'; } catch { note.textContent = text; } }, 'tt-btn-outline');
    const out = (name, href, span) => el('li', {}, [el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, [el('strong', { text: name }), el('span', { text: span })])]);
    show(box, stepBar('amplify'), el('h1', { text: 'Share it where it helps' }), el('p', { text: 'Start with the people who got the same message: your family, class or community group.' }),
      el('div', { class: 'mc-make' }, [canvas, el('div', {}, [actions, el('div', { class: 'tt-actions' }, [copy]), note])]),
      el('h2', { text: 'Share the words and link' }), el('ul', { class: 'ma-list' }, [
        out('WhatsApp', `https://wa.me/?text=${encodeURIComponent(text)}`, 'Send to a person or group'), out('Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE)}`, 'Post the link'), out('WHSF Forum', 'forum.html', 'Warn other members')]),
      el('div', { class: 'mc-end' }, [el('h2', { text: 'Well done' }), el('p', { text: 'You spotted, verified, created and amplified. Now someone else can spot the next one.' }), el('div', { class: 'tt-actions' }, [again(''), link('Practise with more posts', '#learn/practice', 'tt-btn-outline')])]));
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
    const hash = location.hash.slice(1); const cut = hash.indexOf('/'); const name = cut < 0 ? hash : hash.slice(0, cut); const part = cut < 0 ? undefined : hash.slice(cut + 1);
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
