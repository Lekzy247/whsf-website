// WHSF Forum add-on: reasons to take part every time a member opens the Forum.
// 1. This week's question + conversation starters. 2. "For you today": one real job, funding call, event and
// member from live WHSF data, each with a Discuss button. 3. #services: everything WHSF offers, by goal.
// 4. People waiting for their ID check see the WHSF services that are open to everyone.
(() => {
  const F = window.WHSFForum;
  if (!F) return;
  const { db, state, el, $, fillAvatar } = F;
  const TAG = '#WeeklyQuestion';

  // ---------------------------------------------------------------- fill the post box (never posts by itself)
  F.compose = ({ text = '', topic = '', hint = '', collab = false, caret = 0 } = {}) => {
    const form = $('[data-fm-post-form]');
    if (!form || !state.me) return;
    const go = () => {
      const collabBtn = form.querySelector('[data-mode="collab"]');
      if (collabBtn && (collabBtn.getAttribute('aria-pressed') === 'true') !== collab) collabBtn.click();
      if (topic && [...form.topic.options].some((o) => o.value === topic)) form.topic.value = topic;
      if (hint || !collab) form.body.placeholder = hint || 'Start a conversation';
      // Never overwrite something the member already started writing.
      if (text && !form.body.value.trim()) form.body.value = text;
      form.body.focus();
      form.body.setSelectionRange(caret, caret);
      form.body.dispatchEvent(new Event('input', { bubbles: true }));
      form.closest('section').scrollIntoView({ block: 'center' });
    };
    const home = (location.hash || '#feed') === '#feed' || location.hash.startsWith('#space/');
    if (home) go(); else { location.hash = '#feed'; setTimeout(go, 120); }
  };

  // ---------------------------------------------------------------- this week's question (changes every Monday)
  const QUESTIONS = [
    ['general', 'What is one goal you want to reach this year, and who could help you get there?'],
    ['jobs', 'What is the best advice you have had for a job application or interview?'],
    ['media_literacy', 'What post or message fooled you, or nearly did? How did you find out?'],
    ['ngos', 'What problem is your community trying to solve, and what kind of partner do you need?'],
    ['digital_ai', 'Which digital skill made the biggest difference to your work, and how did you learn it?'],
    ['mentorship', 'What could you teach another member in 30 minutes?'],
    ['grants', 'What is the hardest part of applying for funding? If you have won a grant, what worked?'],
    ['women_tech', 'Which woman in technology should more people know about, and why?'],
    ['volunteering', 'What did volunteering teach you that a classroom did not?'],
    ['exchange', 'If you have studied or worked abroad, what do you wish you had known before you left?'],
    ['conferences', 'Which event changed your thinking or your career? What happened there?'],
    ['jobs', 'What skill do employers ask for that is hard to learn where you live?']
  ];
  const weekNo = Math.floor((Date.now() / 86400000 + 3) / 7); // weeks since 1970, starting on Monday (UTC)
  const [weekTopic, weekText] = QUESTIONS[weekNo % QUESTIONS.length];
  const STARTERS = [
    ['Ask a question', { topic: '', hint: 'What do you want to know? Say what you have tried already.' }],
    ['Offer help', { topic: 'mentorship', hint: 'What can you help with, and how should people reach you on the Forum?', text: 'I can help with …' }],
    ['Find a partner', { topic: 'ngos', collab: true }],
    ['Share a win', { topic: '', hint: 'What went well? What did you learn that others can use?' }]
  ];
  const isHome = () => ((location.hash || '#feed') === '#feed') && !state.topic && !state.q && !state.saved && !state.single;

  function weekCard() {
    const sp = F.spaceOf(weekTopic);
    return el('section', { class: 'fm-card fm-week', 'aria-labelledby': 'fm-week-title' }, [
      el('p', { class: 'fm-week-label', text: sp ? `This week's question · ${sp.name}` : "This week's question" }),
      el('h2', { id: 'fm-week-title', text: weekText }),
      el('div', { class: 'fm-actions' }, [
        el('button', { type: 'button', class: 'hp-btn hp-btn-primary', text: 'Answer', onclick: () => F.compose({ topic: weekTopic, text: `${weekText}\n\n\n\n${TAG}`, caret: weekText.length + 2 }) }),
        el('button', { type: 'button', class: 'fm-text-btn', text: 'Read the answers', onclick: () => F.setSearch(TAG) })
      ]),
      el('div', { class: 'fm-starters', role: 'group', 'aria-label': 'Or start your own conversation' }, [
        el('span', { class: 'fm-muted', text: 'Or start your own:' }),
        ...STARTERS.map(([label, opts]) => el('button', { type: 'button', class: 'fm-chip-btn', text: label, onclick: () => F.compose(opts) }))
      ])
    ]);
  }

  // ---------------------------------------------------------------- for you today
  const day = (d) => new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const clean = (s) => String(s || '').replace(/[%_,()\\.*:"']/g, ' ').trim();
  const safeUrl = (u) => (/^https:\/\/\S+$/.test(u || '') ? u : null);
  // The same suggestion all day, a different one tomorrow.
  const pick = (rows) => (rows?.length ? rows[Math.floor(Date.now() / 86400000) % rows.length] : null);
  let cache = null; let cacheFor = '';

  async function todayRows() {
    const uid = state.me.user_id;
    const key = `${uid}|${new Date().toDateString()}`;
    if (cache && cacheFor === key) return cache;
    const now = new Date();
    const soon = (n) => new Date(now.getTime() + n * 86400000).toISOString().slice(0, 10);
    const { data: prof } = await db.from('forum_profiles').select('skills').eq('user_id', uid).maybeSingle();
    const skills = (prof?.skills || []).map(clean).filter((s) => s.length > 2).slice(0, 5);
    const place = clean(state.me.location).split(/\s{2,}/).pop();
    const jobs = () => db.from('forum_partner_jobs').select('id,title,company,url,worldwide').order('published_at', { ascending: false }).limit(20);
    const opp = (kind) => db.from('whsf_opportunities').select('id,kind,title,funder_name,url,deadline').eq('kind', kind).eq('review_status', 'published').eq('status', 'open')
      .gte('deadline', soon(7)).order('deadline').limit(15); // at least a week left to apply
    const [matched, local, anyJob, scholarships, grants, events, funded, people] = await Promise.all([
      skills.length ? jobs().or(skills.map((s) => `title.ilike.%${s}%`).join(',')) : { data: [] },
      place ? jobs().contains('match_countries', [place]) : { data: [] },
      jobs().eq('worldwide', true),
      opp('scholarship'), opp('grant'),
      db.from('forum_events').select('id,title,starts_at').eq('status', 'published').gte('ends_at', now.toISOString()).order('starts_at').limit(1),
      opp('funded_event'),
      db.rpc('forum_people_suggestions', { p_limit: 8 })
    ]);
    const rows = [];
    const j = pick(matched.data) || pick(local.data) || pick(anyJob.data);
    if (j && safeUrl(j.url)) rows.push({ kind: 'Job', title: j.title, meta: [j.company, pick(matched.data) ? 'matches your skills' : j.worldwide ? 'remote, open worldwide' : null].filter(Boolean).join(' · '),
      href: j.url, all: ['#careers', 'All jobs'], topic: 'jobs', say: 'Has anyone applied to a role like this?' });
    const o = Math.floor(Date.now() / 86400000) % 2 ? pick(scholarships.data) || pick(grants.data) : pick(grants.data) || pick(scholarships.data);
    if (o && safeUrl(o.url)) rows.push({ kind: o.kind === 'grant' ? 'Grant' : 'Scholarship', title: o.title, meta: [o.funder_name, `closes ${day(o.deadline)}`].filter(Boolean).join(' · '),
      href: o.url, all: ['#funding', 'All funding'], topic: o.kind === 'grant' ? 'grants' : 'exchange', say: 'Is anyone else applying? We could help each other.' });
    const e = events.data?.[0]; const fe = pick(funded.data);
    if (e) rows.push({ kind: 'Event', title: e.title, meta: day(e.starts_at), href: `#events/${e.id}`, all: ['#events', 'All events'], topic: 'conferences', say: 'Who is going?' });
    else if (fe && safeUrl(fe.url)) rows.push({ kind: 'Funded event', title: fe.title, meta: `closes ${day(fe.deadline)}`, href: fe.url, all: ['#events', 'Forum events'], topic: 'conferences', say: 'Is anyone else applying for this?' });
    const p = pick(people.data);
    if (p) rows.push({ kind: 'Meet', title: p.display_name, meta: p.headline || p.reason || p.location || 'Verified member', href: `#profile/${p.user_id}`, all: ['#people', 'All members'], person: p });
    cache = rows; cacheFor = key;
    return rows;
  }

  function todayCard(rows) {
    return el('section', { class: 'fm-card fm-today', 'aria-labelledby': 'fm-today-title' }, [
      el('h2', { id: 'fm-today-title', text: 'For you today' }),
      el('ul', {}, rows.map((r) => {
        const out = !r.href.startsWith('#');
        const avatar = r.person ? el('span', { class: 'fm-avatar fm-avatar-sm', 'aria-hidden': 'true' }) : null;
        if (avatar) fillAvatar(avatar, r.person);
        return el('li', {}, [
          el('span', { class: 'fm-today-kind', text: r.kind }),
          el('div', { class: 'fm-today-main' }, [
            el('a', { href: r.href, ...(out ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, [avatar, el('strong', { text: r.title }), out ? el('span', { class: 'sr-only', text: ' (opens in a new tab)' }) : null].filter(Boolean)),
            el('small', { class: 'fm-muted', text: r.meta })
          ]),
          el('div', { class: 'fm-today-actions' }, [
            r.person ? el('a', { class: 'fm-text-btn', href: r.href, text: 'View profile', 'aria-label': `View ${r.title}'s profile` })
              : el('button', { type: 'button', class: 'fm-text-btn', text: 'Discuss', 'aria-label': `Discuss ${r.title}`, onclick: () => F.compose({ topic: r.topic, text: `${r.say}\n\n${r.title}\n${out ? r.href : `${location.origin}/forum.html${r.href}`}` }) }),
            el('a', { class: 'fm-text-btn', href: r.all[0], text: r.all[1] })
          ])
        ]);
      })),
      el('p', { class: 'fm-small fm-muted', text: 'Jobs and funding come from outside WHSF. Apply on the official page, and never pay to apply.' })
    ]);
  }

  // ---------------------------------------------------------------- everything WHSF offers (#services)
  // open: true = works without an approved ID check.
  const SERVICES = [
    ['Find work', [
      ['Jobs in Africa and remote jobs', 'Updated every morning from trusted job boards.', '#careers'],
      ['My applications', 'Track jobs you applied for on the Forum.', '#careers/applications'],
      ['Mentorship', 'Get advice from a verified member, free.', '#mentorship']]],
    ['Find funding', [
      ['Grants, scholarships and funded events', 'Open calls with deadlines and official links.', '#funding'],
      ['Grants portal', 'Search Grants.gov, EU and verified funders.', 'grants.html', true],
      ['Grant matching', 'Save a profile and get deadline alerts.', 'grants-account.html', true]]],
    ['Learn', [
      ['Digital Safety course', 'Six short lessons, a practical project and a certificate.', 'learn.html#digital-safety', true],
      ['MIL Lab app', 'Check a post, take short lessons and run a class. Works offline.', 'mil-app.html', true],
      ['Trust Trail', 'Test how well you spot false posts, before and after.', 'trust-trail.html', true],
      ['WHSF programmes', 'Digital Skills, Girls in ICT, and Robotics and Drones.', 'programs.html', true],
      ['Ask for a fact-check', 'Send a claim you saw to the MIL Lab.', '#mil']]],
    ['Work together', [
      ['Find people', 'Suggestions based on your skills and interests.', '#people'],
      ['Ask for a partner or volunteers', 'Post what you need and who you are looking for.', () => F.compose({ topic: 'ngos', collab: true })],
      ['Spaces', 'Ten communities, each around one topic.', '#spaces'],
      ['Events', 'Join or host a webinar, meetup or summit.', '#events']]],
    ['For organisations', [
      ['Register your organisation', 'Get verified by WHSF, then post jobs free.', '#careers/employer'],
      ['Advertise', 'Promote a programme or call. WHSF reviews every advert.', '#ads'],
      ['Partner with WHSF', 'Fund, train or build with us.', 'corporate-partnerships.html', true]]],
    ['Get help and stay safe', [
      ['Contact WHSF', 'Questions, problems or ideas.', 'contact.html', true],
      ['Verify a WHSF employee', 'Check anyone who says they work for us.', 'verify-certificate.html#staff-verification', true],
      ['Community rules', 'What is allowed, and how to report a problem.', '#rules', true]]]
  ];
  function serviceItem([name, about, target]) {
    const inner = [el('strong', { text: name }), el('small', { class: 'fm-muted', text: about })];
    if (typeof target === 'function') return el('li', {}, [el('button', { type: 'button', onclick: target }, inner)]);
    return el('li', {}, [el('a', { href: target, ...(target.startsWith('#') ? {} : { target: '_blank', rel: 'noopener' }) }, inner)]);
  }
  function serviceGroups(onlyOpen) {
    return el('div', { class: 'fm-services' }, SERVICES.map(([title, items]) => [title, items.filter((i) => !onlyOpen || i[3])]).filter(([, items]) => items.length)
      .map(([title, items]) => el('section', {}, [el('h3', { text: title }), el('ul', {}, items.map(serviceItem))])));
  }
  function renderServices() {
    const box = $('[data-fm-services]');
    if (!box) return;
    box.replaceChildren(
      el('h2', { text: 'Everything WHSF offers' }),
      el('p', { class: 'fm-muted', text: state.me ? 'All of it is free for members.' : 'These are open to you now. Jobs, mentors, events and messages open when your ID check is approved.' }),
      serviceGroups(!state.me)
    );
  }

  // ---------------------------------------------------------------- waiting for the ID check
  function renderWaiting(view) {
    const slot = $('[data-fm-wait-slot]');
    if (!slot) return;
    const waiting = state.session && !state.me && !state.stepUp && !state.isStaff && !state.profile?.is_suspended;
    if (!waiting || view !== 'feed') { slot.replaceChildren(); return; }
    slot.replaceChildren(el('section', { class: 'fm-card fm-waiting-card', 'aria-labelledby': 'fm-wait-title' }, [
      el('h2', { id: 'fm-wait-title', text: 'Use these while you get verified' }),
      el('p', { class: 'fm-muted', text: 'They are free and do not need an ID check.' }),
      el('div', { class: 'fm-services' }, [el('ul', {}, SERVICES.flatMap(([, items]) => items).filter((i) => ['mil-app.html', 'grants.html', 'programs.html', 'trust-trail.html'].includes(i[2])).map(serviceItem))])
    ]));
  }

  // ---------------------------------------------------------------- render
  let turn = 0;
  const todaySlot = el('div'); // sits in the Home feed after the second post, so conversations come first
  async function render(view) {
    renderWaiting(view);
    if (view === 'services') renderServices();
    const week = $('[data-fm-week-slot]');
    const mine = ++turn;
    if (!state.me || view !== 'feed' || !isHome()) { week?.replaceChildren(); return; }
    week.replaceChildren(weekCard());
    try {
      const rows = await todayRows();
      if (mine !== turn) return; // the member moved to another page meanwhile
      todaySlot.replaceChildren(...(rows.length ? [todayCard(rows)] : []));
    } catch (err) { console.error('For you today failed', err); }
  }
  F.hooks.view.push(render);
  F.hooks.feed.push(() => {
    if (!isHome()) { $('[data-fm-week-slot]')?.replaceChildren(); return; }
    const feed = $('[data-fm-feed]');
    if (!state.me || feed.contains(todaySlot)) return;
    const posts = feed.querySelectorAll('.fm-post');
    if (posts.length) posts[Math.min(1, posts.length - 1)].after(todaySlot); else feed.prepend(todaySlot);
    if (!$('[data-fm-week-slot]').firstChild) render('feed');
  });
})();
