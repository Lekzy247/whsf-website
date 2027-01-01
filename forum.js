// WHSF Forum (forum.html): adult-only (18+) member community on WHSF's own Supabase.
// Access rules live in the database (supabase/migrations/20261012_forum.sql); this script only renders.
// All member-written text is inserted with textContent, never as HTML.
(() => {
  const SUPABASE_URL = 'https://ophymlgqnfilgxsuzcuz.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh';
  const IMAGE_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/forum-images/`;
  const PAGE_SIZE = 20;
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

  // Never leave a blank page: until the Forum has drawn itself, a loading card shows; if something fails
  // (no connection, a blocked script, a stuck sign-in check) it turns into a message with Try again.
  function bootProblem(text) {
    const box = document.querySelector('[data-fm-boot]');
    if (!box) return;
    box.hidden = false;
    box.replaceChildren();
    const p = document.createElement('p'); p.textContent = text;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hp-btn hp-btn-primary'; b.textContent = 'Try again';
    b.addEventListener('click', () => location.reload());
    box.append(p, b);
  }
  if (!window.supabase?.createClient) {
    bootProblem('The WHSF Forum could not load. Check your internet connection and try again.');
    return;
  }
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  let booted = false;
  const bootTimer = setTimeout(() => { if (!booted) bootProblem('The WHSF Forum is taking longer than usual to load. Check your connection and try again.'); }, 15000);

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const el = (tag, props = {}, children = []) => {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
      if (key === 'text') node.textContent = value;
      else if (key === 'class') node.className = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    children.forEach((child) => child && node.append(child));
    return node;
  };
  const safeImage = (url) => (typeof url === 'string' && url.startsWith(IMAGE_PREFIX) ? url : null);
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const timeAgo = (iso) => {
    const s = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 1000));
    if (s < 60) return 'now';
    const m = Math.round(s / 60); if (m < 60) return `${m}m`;
    const h = Math.round(m / 60); if (h < 24) return `${h}h`;
    const d = Math.round(h / 24); if (d < 30) return `${d}d`;
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  // Full date and time in the reader's own time zone, e.g. "Mon, 12 Oct 2026, 11:05 PM GMT+1".
  const fullTime = (iso) => new Date(iso).toLocaleString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
  const agoLabel = (iso) => {
    const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
    if (s < 60) return 'just now';
    const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60); if (h < 24) return `${h} hr ago`;
    const d = Math.round(h / 24); if (d < 7) return d === 1 ? 'yesterday' : `${d} days ago`;
    return '';
  };
  const stamp = (iso) => {
    const ago = agoLabel(iso);
    return el('time', { class: 'fm-time', datetime: iso, title: fullTime(iso), text: ago ? `${fullTime(iso)} · ${ago}` : fullTime(iso) });
  };
  const fillAvatar = (node, profile) => {
    node.replaceChildren();
    const url = safeImage(profile?.avatar_url);
    if (url) node.append(el('img', { src: url, alt: '' }));
    else node.textContent = initials(profile?.display_name);
  };
  const setStatus = (sel, text) => { const n = $(sel); if (n) n.textContent = text || ''; };

  // Forum spaces: every post belongs to one (must match forum_posts.topic in the database).
  const SPACES = [
    { key: 'exchange', name: 'International Exchange', emoji: '🌍', about: 'Fellowships, study abroad, cultural and professional exchange programmes.',
      use: ['#funding', 'Find scholarships and funded events'], ask: 'Which exchange programme or country are you aiming for, and what is holding you back?' },
    { key: 'jobs', name: 'Jobs & Careers', emoji: '💼', about: 'Job openings, internships, CV and interview tips, career advice.',
      use: ['#careers', 'Open the Career Center'], ask: 'What role are you looking for, and what help would move you forward: a CV review, interview practice or contacts?' },
    { key: 'conferences', name: 'Conferences & Summits', emoji: '🎤', about: 'Summits, calls for speakers, delegate places and event news.',
      use: ['#events', 'See and host events'], ask: 'Which conference this year is worth applying for, and why?' },
    { key: 'women_tech', name: 'Women in Tech', emoji: '👩🏾‍💻', about: 'Role models, mentors and opportunities for women and girls in technology.',
      use: ['programme-girls-in-ict.html', 'See Girls in ICT'], ask: 'Who helped you get into technology, and what did they do that worked?' },
    { key: 'ngos', name: 'NGOs & Nonprofits', emoji: '🤝', about: 'Programme calls, partnerships, volunteers and capacity building.',
      use: ['#orgs', 'Find partner organisations'], ask: 'What does your organisation do, and what kind of partner would help you most?' },
    { key: 'grants', name: 'Grants & Funding', emoji: '💡', about: 'Funding calls, proposal tips and co-applicant searches.',
      use: ['#funding', 'Search open funding'], ask: 'Which grant are you applying for, and where are you stuck?' },
    { key: 'mentorship', name: 'Mentorship', emoji: '🧭', about: 'Find a mentor, offer guidance and share lessons learned.',
      use: ['#mentorship', 'Find or become a mentor'], ask: 'What is one thing you could teach another member in 30 minutes?' },
    { key: 'volunteering', name: 'Volunteering', emoji: '🙌', about: 'Give your time and skills to causes and communities.',
      use: ['contact.html', 'Offer your time to WHSF'], ask: 'What skill can you give for two hours a week, and to what cause?' },
    { key: 'digital_ai', name: 'Digital Skills & AI', emoji: '🤖', about: 'Coding, data, AI, cybersecurity and digital careers.',
      use: ['programs.html', 'See WHSF programmes'], ask: 'Which digital skill are you learning now, and what are you building with it?' },
    { key: 'media_literacy', name: 'Media Literacy', emoji: '🔎', about: 'Fact-checking, misinformation and the WHSF MIL Lab.',
      use: ['#mil', 'Open the MIL Lab'], ask: 'What post fooled you, or nearly did, and how did you find out?' }
  ];
  const spaceOf = (key) => SPACES.find((sp) => sp.key === key);

  const state = { single: null, saved: false, q: '', feedKey: '|false', feedReady: false, topic: null, session: null, profile: null, me: null, isStaff: false, scope: 'everyone', following: new Set(), followers: new Set(), feedOffset: 0, celebrate: false, file: null, official: new Set() };

  // ---------------------------------------------------------------- views
  const views = ['feed', 'people', 'me', 'rules', 'idchecks', 'messages', 'alerts', 'events', 'ads', 'invite', 'funding', 'spaces', 'admin', 'profile', 'careers', 'job', 'orgs', 'org', 'mentorship', 'mil', 'services'];
  const memberViews = ['people', 'me', 'messages', 'events', 'ads', 'invite', 'funding', 'spaces', 'profile', 'careers', 'job', 'orgs', 'org', 'mentorship', 'mil'];
  // Add-on scripts (forum-social.js, …) register here to react to page refreshes and view changes.
  const hooks = { refresh: [], view: [], post: [], feed: [] };
  function showView() {
    const parts = (location.hash || '#feed').slice(1).split('/');
    let view = parts[0];
    let single = null; let saved = false;
    if (view === 'post' && /^[0-9a-f-]{36}$/.test(parts[1] || '')) { single = parts[1]; view = 'feed'; }
    if (view === 'saved') { saved = Boolean(state.me); view = 'feed'; }
    if (view === 'network') view = 'people';
    if (view === 'profile' && !/^[0-9a-f-]{36}$/.test(parts[1] || '')) view = 'me';
    if ((view === 'job' || view === 'org') && !/^[0-9a-f-]{36}$/.test(parts[1] || '')) view = view === 'job' ? 'careers' : 'orgs';
    // Space pages: #space/<key> shows that space's page and feed; #feed shows everything.
    let topic = null;
    if (view === 'space') { topic = SPACES.some((s) => s.key === parts[1]) ? parts[1] : null; view = 'feed'; }
    if (view === 'feed' && !single && !saved) state.topic = topic;
    $$('[data-fm-spaces-list] a').forEach((a) => (a.dataset.space === (state.topic || '') ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (!views.includes(view)) view = 'feed';
    if (!state.me && memberViews.includes(view)) {
      if (!state.session && document.readyState === 'complete' && $('[data-fm-auth]')) {
        setStatus('[data-fm-auth-status]', 'Sign in or create a free account to see members, events and messages.');
        setTimeout(goJoin, 50);
      }
      view = 'feed';
    }
    if (!state.profile && view === 'alerts') view = 'feed';
    if (!state.session && view === 'services') view = 'feed'; // visitors get the landing page
    if (!state.isStaff && (view === 'idchecks' || view === 'admin')) view = 'feed';
    views.forEach((v) => $$(`[data-fm-view="${v}"]`).forEach((n) => { n.hidden = v !== view; }));
    const landing = !state.session && view !== 'rules';
    document.body.classList.toggle('fm-guest', landing);
    $('[data-fm-landing]').hidden = !landing;
    const plainFeed = view === 'feed' && !single && !saved;
    $('[data-fm-qform]').hidden = !state.me || !plainFeed;
    // Messages, events and adverts use the full page width (side panels hidden), like the Gelllez Forum.
    document.body.classList.toggle('fm-wide', ['messages', 'events', 'ads', 'invite', 'funding', 'spaces', 'admin', 'careers', 'job', 'orgs', 'org', 'mentorship', 'mil', 'services'].includes(view));
    $$('[data-fm-tab]').forEach((a) => (a.dataset.fmTab === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    // The WHSF advert is seen by everyone: on the landing page for visitors, above the feed for members.
    const whsfAd = $('[data-fm-whsf-ad]');
    const adSpot = landing ? $('[data-fm-whsf-ad-landing]') : $('[data-fm-whsf-ad-feed]');
    if (adSpot && whsfAd.parentElement !== adSpot) adSpot.append(whsfAd);
    whsfAd.hidden = !landing && (view !== 'feed' || Boolean(state.topic));
    // The post box and feed filter belong to the Home feed only, so a new post is always seen where it lands.
    $('[data-fm-composer]').hidden = !state.me || !plainFeed;
    if (view === 'people') loadPeople();
    if (view === 'me') fillMeForm();
    if (view === 'idchecks') loadIdChecks();
    hooks.view.forEach((fn) => { try { fn(view); } catch (err) { console.error('Forum view add-on failed', err); } });
    const key = `${single || ''}|${saved}|${state.topic || ''}`;
    if (key !== state.feedKey) {
      state.feedKey = key; state.single = single; state.saved = saved;
      if (state.feedReady) { loadFeed(true); window.scrollTo(0, 0); }
    }
  }
  window.addEventListener('hashchange', () => { setMeMenu(false); showView(); });

  // ---------------------------------------------------------------- "Me" menu (like the Gelllez Forum)
  function setMeMenu(open) {
    const menu = $('[data-fm-me-menu]');
    if (!menu) return;
    menu.hidden = !open;
    $('[data-fm-me-scrim]').hidden = !open;
    $('[data-fm-me-toggle]').setAttribute('aria-expanded', String(open));
    // The page stays still behind the open menu (like Facebook): the backdrop swallows scrolling and the menu
    // keeps its own scrolling to itself (overscroll-behavior: contain in forum.css).
    if (open) menu.querySelector('a, button')?.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('[data-fm-me-menu]').hidden) { setMeMenu(false); $('[data-fm-me-toggle]').focus(); } });
  $('[data-fm-me-toggle]').addEventListener('click', () => setMeMenu($('[data-fm-me-menu]').hidden));
  $('[data-fm-me-scrim]').addEventListener('click', () => setMeMenu(false));
  ['wheel', 'touchmove'].forEach((type) => $('[data-fm-me-scrim]').addEventListener(type, (event) => event.preventDefault(), { passive: false }));
  $('[data-fm-me-menu]').addEventListener('wheel', (event) => {
    const m = event.currentTarget;
    const atTop = m.scrollTop <= 0 && event.deltaY < 0;
    const atEnd = m.scrollTop + m.clientHeight >= m.scrollHeight - 1 && event.deltaY > 0;
    if (atTop || atEnd) event.preventDefault();
  }, { passive: false });
  $('[data-fm-me-menu]').addEventListener('click', (event) => { if (event.target.closest('a')) setMeMenu(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('[data-fm-me-menu]').hidden) { setMeMenu(false); $('[data-fm-me-toggle]').focus(); }
  });
  $('[data-fm-menu-signin]').addEventListener('click', () => setTimeout(() => $('[data-fm-auth-form] input[name="email"]')?.focus(), 50));

  function renderMeMenu() {
    const p = state.profile;
    const signedIn = Boolean(state.session);
    fillAvatar($('[data-fm-menu-avatar]'), p || { display_name: signedIn ? state.session.user.email : 'W' });
    $('[data-fm-menu-name]').textContent = p?.display_name || (signedIn ? 'Finish joining' : 'WHSF Forum');
    $('[data-fm-menu-headline]').textContent = state.me ? (p.headline || 'Member') : p ? 'Verification in progress' : signedIn ? 'Create your forum profile' : 'Sign in to join the conversation';
    $('[data-fm-menu-member]').hidden = !state.me;
    $('[data-fm-menu-guest]').hidden = signedIn;
    $('[data-fm-menu-forum]').hidden = !state.me;
    $('[data-fm-menu-staff]').hidden = !state.isStaff;
    $('[data-fm-menu-signout]').hidden = !signedIn;
    $$('[data-fm-member-tab]').forEach((t) => { t.hidden = !state.me; });
    $$('[data-fm-profile-tab]').forEach((t) => { t.hidden = !state.profile; });
  }

  // ---------------------------------------------------------------- auth
  let signUpMode = new URLSearchParams(location.search).get('join') === '1';
  let resetMode = false; // "Forgot password?": email only
  function renderAuthMode() {
    $('[data-fm-auth-title]').textContent = resetMode ? 'Reset your password' : signUpMode ? 'Create your WHSF Forum account' : 'Sign in to join the conversation';
    $('[data-fm-auth-submit]').textContent = resetMode ? 'Send reset link' : signUpMode ? 'Create account' : 'Sign in';
    $('[data-fm-auth-toggle]').textContent = resetMode ? 'Back to sign in' : signUpMode ? 'Already a member? Sign in' : 'New here? Create an account';
    const pw = $('[data-fm-auth-form] input[name="password"]');
    pw.autocomplete = signUpMode ? 'new-password' : 'current-password';
    pw.closest('label').hidden = resetMode;
    if (!resetMode) $('[data-fm-auth-submit]').disabled = false;
    $('[data-fm-forgot]').hidden = resetMode || signUpMode;
    const sub = $('[data-fm-auth] .fm-auth-sub');
    if (sub) {
      sub.dataset.text = sub.dataset.text || sub.textContent;
      sub.textContent = resetMode ? 'Enter the email you use for the WHSF Forum. We will email you a link to choose a new password.' : sub.dataset.text;
    }
  }
  $('[data-fm-auth-toggle]').addEventListener('click', () => {
    if (resetMode) resetMode = false; else signUpMode = !signUpMode;
    renderAuthMode(); setStatus('[data-fm-auth-status]', '');
  });
  $('[data-fm-auth-form]').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = form.email.value.trim();
    const password = form.password.value;
    if (resetMode) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setStatus('[data-fm-auth-status]', 'Enter the email address you use for the Forum.');
      // One request per click: the email server can take several seconds, and repeated clicks hit the rate limit.
      const button = $('[data-fm-auth-submit]');
      if (button.disabled) return;
      button.disabled = true;
      setStatus('[data-fm-auth-status]', 'Sending your reset link… this can take a few seconds.');
      const done = 'If that email has a WHSF Forum account, a password reset link is on its way. It can take a minute or two to arrive; check your inbox and spam. Use the newest email if you get more than one.';
      const result = await Promise.race([
        db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/forum.html` }),
        new Promise((resolve) => { setTimeout(() => resolve({ slow: true }), 6000); })
      ]);
      const status = result?.error?.status;
      if (status === 429) setStatus('[data-fm-auth-status]', 'Too many reset requests. Please wait a few minutes before trying again, and check your email for a link we already sent.');
      else setStatus('[data-fm-auth-status]', done);
      setTimeout(() => { button.disabled = false; }, 30000); // allow another request after 30 seconds
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      setStatus('[data-fm-auth-status]', 'Enter a valid email and a password of at least 8 characters.');
      return;
    }
    setStatus('[data-fm-auth-status]', signUpMode ? 'Creating your account…' : 'Signing in…');
    if (signUpMode) {
      const { data, error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/forum.html` } });
      if (error) return setStatus('[data-fm-auth-status]', error.message);
      if (!data.session) setStatus('[data-fm-auth-status]', 'Check your email to confirm your account, then come back and sign in.');
    } else {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) setStatus('[data-fm-auth-status]', 'Sign-in failed. Check your email and password.');
    }
  });
  $('[data-fm-forgot]').addEventListener('click', () => {
    resetMode = true; signUpMode = false;
    renderAuthMode(); setStatus('[data-fm-auth-status]', '');
    $('[data-fm-auth-form] input[name="email"]').focus();
  });

  // Reset link from the email: ask for the new password (the link signs the member in for this one step).
  function showNewPasswordForm() {
    if ($('[data-fm-newpass]')) return;
    const status = el('p', { class: 'fm-status', role: 'status' });
    const pw1 = el('input', { type: 'password', name: 'pw1', autocomplete: 'new-password', minlength: '8', required: '' });
    const pw2 = el('input', { type: 'password', name: 'pw2', autocomplete: 'new-password', minlength: '8', required: '' });
    const form = el('form', { class: 'fm-form', novalidate: '' }, [
      el('label', {}, ['New password', pw1]),
      el('label', {}, ['Repeat new password', pw2]),
      el('div', { class: 'fm-actions' }, [el('button', { class: 'hp-btn hp-btn-primary', type: 'submit', text: 'Save new password' })]),
      status
    ]);
    const card = el('section', { class: 'fm-card fm-newpass', 'data-fm-newpass': '' }, [
      el('span', { class: 'fm-badge', text: 'WHSF Forum account' }),
      el('h2', { text: 'Choose a new password' }),
      el('p', { class: 'fm-auth-sub', text: 'Use at least 8 characters. You will stay signed in after saving.' }),
      form
    ]);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (pw1.value.length < 8) { status.textContent = 'Use at least 8 characters.'; pw1.focus(); return; }
      if (pw1.value !== pw2.value) { status.textContent = 'The two passwords do not match.'; pw2.focus(); return; }
      status.textContent = 'Saving…';
      const { error } = await db.auth.updateUser({ password: pw1.value });
      if (error) { status.textContent = error.message; return; }
      card.replaceChildren(el('h2', { text: 'Password updated' }), el('p', { class: 'fm-auth-sub', text: 'Your new password is saved. You are signed in.' }),
        el('button', { class: 'hp-btn hp-btn-primary', type: 'button', text: 'Continue to the Forum', onclick: () => { card.remove(); location.hash = '#feed'; refresh(); } }));
    });
    $('.fm-bar').after(card);
    window.scrollTo(0, 0);
    pw1.focus();
  }
  // Sign out always works on this device: if the server says the session is already gone (403/404),
  // clear the saved session ourselves, then reload the Forum signed out.
  async function signOutNow() {
    setMeMenu(false);
    try {
      const { error } = await db.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch {
      try { Object.keys(localStorage).filter((k) => k.startsWith('sb-')).forEach((k) => localStorage.removeItem(k)); } catch {}
    }
    location.replace(`${location.pathname}#feed`);
    location.reload();
  }
  $$('[data-fm-signout]').forEach((b) => b.addEventListener('click', signOutNow));

  // ---------------------------------------------------------------- join (18+)
  $('[data-fm-join-form]').addEventListener('submit', async (event) => {
    event.preventDefault();
    const f = event.currentTarget;
    if (f.display_name.value.trim().length < 2) return setStatus('[data-fm-join-status]', 'Enter the name to show to members.');
    if (!f.birth_date.value) return setStatus('[data-fm-join-status]', 'Enter your date of birth.');
    if (!f.accept_rules.checked) return setStatus('[data-fm-join-status]', 'Please confirm you are 18+ and accept the community rules.');
    setStatus('[data-fm-join-status]', 'Creating your profile…');
    const { error } = await db.rpc('forum_join', {
      p_display_name: f.display_name.value, p_headline: f.headline.value, p_location: f.location.value,
      p_birth_date: f.birth_date.value, p_accept_rules: true
    });
    if (error) return setStatus('[data-fm-join-status]', error.message);
    setStatus('[data-fm-join-status]', '');
    await refresh();
  });

  // ---------------------------------------------------------------- profile card + me form
  async function loadMe() {
    const uid = state.session?.user?.id;
    state.me = null;
    if (!uid) return;
    const { data } = await db.from('forum_profiles').select('user_id,display_name,headline,location,about,avatar_url,is_suspended,verification_status').eq('user_id', uid).maybeSingle();
    // The rejection reason is private: only the member can read their own, through this call.
    if (data?.verification_status === 'rejected') {
      const { data: mine } = await db.rpc('forum_my_verification');
      data.verification_reason = mine?.[0]?.verification_reason || null;
    }
    state.profile = data || null;
    // Only ID-verified, active profiles are members (the database enforces the same rule).
    state.me = data && !data.is_suspended && data.verification_status === 'approved' ? data : null;
    // Suspicious sign-in (new device or country): the member must confirm it's them before using the Forum.
    // The database enforces this too (forum_is_member() only accepts trusted sign-in sessions).
    state.stepUp = null;
    if (state.me || state.isStaff) {
      const r = await sessionCheck();
      if (r !== 'ok') { state.stepUp = r; state.me = null; state.isStaff = false; }
    }
    if (data?.is_suspended) setStatus('[data-fm-join-status]', 'Your forum account is suspended. Contact WHSF if you think this is a mistake.');
  }

  // ---------------------------------------------------------------- sign-in security: confirm it's you
  // Each browser keeps a random device key; the database stores only its hash. A new device, a new country or an
  // old account's first sign-in asks for a one-time email code, or the authenticator app if the member turned it on.
  const DEVICE_KEY = 'whsf-forum-device';
  let memDeviceKey = null;
  const newDeviceKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  // The key is kept in both browser storage and a first-party cookie, so clearing one does not make a known
  // phone look new. (The database also trusts the same kind of device in the same country; see forum_session_check.)
  const validKey = (k) => typeof k === 'string' && /^[A-Za-z0-9_-]{32,128}$/.test(k);
  const readCookieKey = () => { try { return (document.cookie.match(/(?:^|;\s*)whsf_fdk=([A-Za-z0-9_-]{32,128})/) || [])[1] || null; } catch { return null; } };
  const writeCookieKey = (k) => { try { document.cookie = `whsf_fdk=${k}; Max-Age=31536000; Path=/; SameSite=Lax; Secure`; } catch { /* cookies blocked */ } };
  function deviceKey() {
    let k = null;
    try { k = localStorage.getItem(DEVICE_KEY); } catch { /* storage blocked */ }
    if (!validKey(k)) k = readCookieKey();
    if (!validKey(k)) k = memDeviceKey || newDeviceKey();
    memDeviceKey = k;
    try { localStorage.setItem(DEVICE_KEY, k); } catch { /* storage blocked */ }
    if (readCookieKey() !== k) writeCookieKey(k);
    return k;
  }
  function deviceLabel() {
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'a device';
    return `${browser} on ${os}`;
  }
  async function sessionCheck() {
    const { data, error } = await db.rpc('forum_session_check', { p_device: deviceKey(), p_label: deviceLabel() });
    if (error) return 'email';
    const row = Array.isArray(data) ? data[0] : data;
    return row?.status === 'ok' ? 'ok' : (row?.method === 'authenticator' ? 'authenticator' : 'email');
  }
  function renderStepUp() {
    document.body.classList.toggle('fm-stepup', Boolean(state.stepUp));
    $('[data-fm-stepup]')?.remove();
    if (!state.stepUp) return;
    const isApp = state.stepUp === 'authenticator';
    const email = state.session?.user?.email || '';
    const masked = email.replace(/^(.)(.*)(@.*)$/, (m, a, b, c) => a + '•'.repeat(Math.min(b.length, 6)) + c);
    const status = el('p', { class: 'fm-status', role: 'status', 'aria-live': 'polite' });
    const code = el('input', { name: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '10', placeholder: '123456', 'aria-label': 'Code' });
    const send = el('button', { class: 'hp-btn hp-btn-outline', type: 'button', text: '✉ Email me a code', onclick: async () => {
      send.disabled = true; send.textContent = 'Sending…';
      status.textContent = `Sending a code to ${masked}…`;
      const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/forum.html` } });
      if (error) {
        status.textContent = error.status === 429
          ? 'A code was sent a moment ago. Check your inbox (and spam), or wait a minute and ask again.'
          : 'We could not send the code just now. Please press "Send a new code" in a few seconds.';
        setTimeout(() => { send.disabled = false; send.textContent = '✉ Send a new code'; }, error.status === 429 ? 60000 : 8000);
        return;
      }
      status.textContent = `Code sent to ${masked}. Enter it below. It works once.`;
      code.focus();
      send.textContent = '✉ Send a new code';
      setTimeout(() => { send.disabled = false; }, 60000);
    } });
    const confirmBtn = el('button', { class: 'hp-btn hp-btn-primary', type: 'submit', text: 'Confirm' });
    const form = el('form', { class: 'fm-stepup-form', novalidate: '', onsubmit: async (ev) => {
      ev.preventDefault();
      const token = code.value.replace(/\D/g, '');
      if (token.length < 6) { status.textContent = 'Enter the 6-digit code.'; code.focus(); return; }
      confirmBtn.disabled = true; status.textContent = 'Checking…';
      let error = null;
      if (isApp) {
        const { data: f, error: listError } = await db.auth.mfa.listFactors();
        const factor = (f?.totp || []).find((x) => x.status === 'verified');
        if (listError || !factor) error = listError || new Error('none');
        else ({ error } = await db.auth.mfa.challengeAndVerify({ factorId: factor.id, code: token }));
      } else {
        ({ error } = await db.auth.verifyOtp({ email, token, type: 'email' }));
      }
      confirmBtn.disabled = false;
      if (error) { status.textContent = 'That code did not work. Check it and try again' + (isApp ? '.' : ', or ask for a new code.'); return; }
      status.textContent = 'Thank you. Opening the Forum…';
      await refresh();
    } }, [
      el('label', {}, [isApp ? 'Code from your authenticator app' : 'Code from the email', code]),
      confirmBtn
    ]);
    $('.fm-center').prepend(el('section', { class: 'fm-card fm-stepup-card', 'data-fm-stepup': '', 'aria-labelledby': 'fm-stepup-title' }, [
      el('span', { class: 'fm-stepup-icon', 'aria-hidden': 'true', text: '🛡️' }),
      el('h2', { id: 'fm-stepup-title', text: "Confirm it's you" }),
      el('p', { text: isApp
        ? "We don't recognise this device or location. Open your authenticator app (for example Microsoft or Google Authenticator) and enter the 6-digit code for WHSF Forum."
        : `We don't recognise this device or location, so we need to check it's really you before you continue. We'll email a one-time code to ${masked}.` }),
      isApp ? null : send,
      form,
      status,
      el('p', { class: 'fm-small fm-muted', text: isApp
        ? 'Lost access to your authenticator app? Email info@worldhsfoundation.org from your account email and WHSF will help you get back in.'
        : "Can't find the email? Check your spam or junk folder. You can also open the sign-in link in that email on this device." }),
      el('button', { class: 'fm-text-btn', type: 'button', text: 'Not you? Sign out', onclick: () => signOutNow() })
    ]));
  }

  // ---------------------------------------------------------------- age verification (official photo ID + selfie)
  // Images go to the private forum-id-checks bucket; only WHSF moderators can open them.
  const ID_TYPES = { national_id: 'National ID', passport: 'Passport', drivers_licence: "Driver's licence", voter_card: "Voter's card", residence_permit: 'Residence permit' };
  const ID_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const VIDEO_EXT = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
  const MAX_ID_BYTES = 8 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
  // Google Calendar booking page for verification video calls (made in info@'s Google Calendar).
  // Leave empty until it exists: members are then told a moderator will email them a Meet link.
  const VIDEO_CALL_BOOKING_URL = 'https://bookings.cloud.microsoft/book/WHSFForumIDverification@worldhsfoundation.onmicrosoft.com/'; // Microsoft Bookings shared page (owner, 2026-10-15)
  const METHODS = { photo_selfie: 'Photo selfie', video_selfie: 'Video selfie', video_call: 'Video call' };

  // Self-service vs video call: show the matching steps and fields.
  function syncMethod() {
    const call = $('[data-fm-verify-form]').method.value === 'video_call';
    $('[data-fm-steps-self]').hidden = call;
    $('[data-fm-steps-call]').hidden = !call;
    $('[data-fm-self-only]').hidden = call;
  }
  $$('[data-fm-verify-form] input[name="method"]').forEach((r) => r.addEventListener('change', syncMethod));

  // On a computer, offer a QR code that opens this page on the member's phone (free, no text messages).
  async function renderHandoff() {
    const box = $('[data-fm-handoff]');
    const onComputer = window.matchMedia('(pointer: fine) and (min-width: 900px)').matches;
    box.hidden = !onComputer || !window.QRCode?.toCanvas;
    if (box.hidden) return;
    try {
      await window.QRCode.toCanvas($('[data-fm-handoff-qr]'), `${location.origin}/forum.html`, { width: 132, margin: 1, color: { dark: '#2a0a17', light: '#ffffff' } });
    } catch { box.hidden = true; return; }
    // "Waiting for your photos": once the phone submits, this computer page updates by itself.
    clearInterval(state.handoffTimer);
    state.handoffTimer = setInterval(async () => {
      if (document.hidden || !state.profile) return;
      const { data } = await db.from('forum_profiles').select('verification_status').eq('user_id', state.profile.user_id).maybeSingle();
      if (data && data.verification_status !== state.profile.verification_status) {
        clearInterval(state.handoffTimer);
        await refresh();
      }
    }, 10000);
  }

  async function renderVerify() {
    const p = state.profile;
    const card = $('[data-fm-verify]');
    card.hidden = !p || p.is_suspended || p.verification_status === 'approved';
    if (card.hidden) return;
    const pending = p.verification_status === 'pending';
    $('[data-fm-verify-badge]').textContent = pending ? 'Step 2 of 2 · Under review' : 'Step 2 of 2 · Age verification';
    $('[data-fm-verify-title]').textContent = pending ? 'Your verification is under review' : 'Verify your age to enter the forum';
    $('[data-fm-verify-pending]').hidden = !pending;
    $('[data-fm-verify-start]').hidden = pending;
    const rejected = $('[data-fm-verify-rejected]');
    rejected.hidden = p.verification_status !== 'rejected';
    rejected.textContent = p.verification_status === 'rejected'
      ? `Your last ID check was not approved. Why: ${p.verification_reason || 'it did not meet the ID check rules'}. Read the checklist below, then submit again.` : '';
    if (!pending) {
      const { data, error } = await db.rpc('forum_id_code');
      const code = error ? 'reload the page' : data;
      $('[data-fm-verify-code]').textContent = code;
      $('[data-fm-verify-code-2]').textContent = code;
      syncMethod();
      renderHandoff();
    }
    // Waiting for a video call: show the booking button (or say a moderator will email a link).
    const callBox = $('[data-fm-call-box]');
    callBox.hidden = true;
    if (pending) {
      const { data: last } = await db.from('forum_id_checks').select('method').eq('user_id', p.user_id).eq('status', 'pending').maybeSingle();
      if (last?.method === 'video_call') {
        callBox.hidden = false;
        const book = $('[data-fm-book-call]');
        book.hidden = !VIDEO_CALL_BOOKING_URL;
        if (VIDEO_CALL_BOOKING_URL) book.href = VIDEO_CALL_BOOKING_URL;
        $('[data-fm-call-fallback]').hidden = Boolean(VIDEO_CALL_BOOKING_URL);
      }
    }
  }

  $('[data-fm-verify-form]').addEventListener('submit', async (event) => {
    event.preventDefault();
    const f = event.currentTarget;
    const say = (t) => setStatus('[data-fm-verify-status]', t);
    const call = f.method.value === 'video_call';
    const front = f.id_front.files[0]; const back = f.id_back.files[0]; const video = f.selfie.files[0];
    const passport = f.id_type.value === 'passport';
    const legalName = (f.legal_name?.value || '').trim().replace(/\s+/g, ' ');
    if (!/^\S{2,}( \S+)+$/.test(legalName)) return say('Enter your full legal name exactly as it is printed on your ID (first name and surname).');
    if (f.country.value.trim().length < 2) return say('Enter the country that issued your ID.');
    if (!f.id_type.value) return say('Choose the type of ID.');
    if (!front) return say('Add a photo of the front of your ID.');
    if (!back && !passport) return say('Add a photo of the back of your ID. Only passports can skip this.');
    if (!video) return say('Record your video selfie: hold your ID, say your full name and code, show the front and back, turn your head.');
    for (const file of [front, back].filter(Boolean)) {
      if (!ID_EXT[file.type]) return say('ID photos must be JPG, PNG or WebP photos of your physical ID.');
      if (file.size > MAX_ID_BYTES) return say('Each ID photo must be 8 MB or smaller.');
    }
    if (!VIDEO_EXT[video.type]) return say('The selfie must be a recorded video (MP4, WebM or MOV). Photos are not accepted.');
    if (video.size > MAX_VIDEO_BYTES) return say('The video selfie must be 30 MB or smaller. Keep it to about 15 seconds.');
    if (!f.consent.checked) return say('Please agree to WHSF viewing your ID and video for age and identity verification.');
    const method = call ? 'video_call' : 'video_selfie';
    const button = f.querySelector('button[type="submit"]');
    button.disabled = true;
    const uploaded = [];
    const upload = async (file) => {
      const path = `${state.profile.user_id}/${crypto.randomUUID()}.${ID_EXT[file.type] || VIDEO_EXT[file.type]}`;
      const { error } = await db.storage.from('forum-id-checks').upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      uploaded.push(path);
      return path;
    };
    try {
      say('Uploading securely… (videos can take a minute)');
      const frontPath = await upload(front);
      const backPath = back ? await upload(back) : null;
      const videoPath = await upload(video);
      const { data: result, error } = await db.rpc('forum_id_submit_v3', {
        p_method: method, p_country: f.country.value.trim(), p_id_type: f.id_type.value, p_legal_name: legalName,
        p_front: frontPath, p_back: backPath, p_video: videoPath
      });
      if (error) throw error;
      if (String(result || '').startsWith('rejected')) {
        // Rejected automatically (the files broke a rule): delete them straight away, then show why and what to do.
        await db.storage.from('forum-id-checks').remove(uploaded);
        const { data: last } = await db.from('forum_id_checks').select('id').eq('user_id', state.profile.user_id).order('submitted_at', { ascending: false }).limit(1).maybeSingle();
        if (last?.id) await db.rpc('forum_id_files_deleted', { p_check_id: last.id });
        f.reset(); say('');
        await refresh();
        return;
      }
      // Let WHSF moderators know (the server sends at most one email per check).
      const token = state.session?.access_token;
      if (token) fetch('/api/forum-id-alert', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
      f.reset(); say('');
      await refresh();
    } catch (error) {
      if (uploaded.length) await db.storage.from('forum-id-checks').remove(uploaded);
      say(error?.message ? `Could not submit: ${error.message}` : 'Could not submit. Please try again.');
    } finally {
      button.disabled = false;
    }
  });

  // ---------------------------------------------------------------- moderators: ID check queue
  async function deleteIdFiles(check) {
    const paths = [check.id_front_path, check.id_back_path, check.selfie_path].filter(Boolean);
    if (paths.length) {
      const { error } = await db.storage.from('forum-id-checks').remove(paths);
      if (error) return error;
    }
    const { error } = await db.rpc('forum_id_files_deleted', { p_check_id: check.id });
    return error;
  }

  async function loadIdChecks() {
    const box = $('[data-fm-idchecks]');
    const cleanup = $('[data-fm-idcleanup]');
    if (!state.isStaff) return;
    const cols = 'id,user_id,method,country,id_type,legal_name,challenge_code,id_front_path,id_back_path,selfie_path,status,submitted_at,forum_profiles(display_name)';
    const { data: pending, error } = await db.from('forum_id_checks').select(cols).eq('status', 'pending').order('submitted_at').limit(20);
    if (error) { box.replaceChildren(el('p', { class: 'fm-muted', text: 'Could not load ID checks.' })); return; }
    box.replaceChildren();
    if (!pending.length) box.append(el('p', { class: 'fm-muted', text: 'No ID checks waiting.' }));
    for (const check of pending) box.append(await renderIdCheck(check));

    // Decided checks whose images are still stored (e.g. a delete failed): offer to delete them.
    const { data: leftover } = await db.from('forum_id_checks').select('id,status,id_front_path,id_back_path,selfie_path,reviewed_at,forum_profiles(display_name)')
      .neq('status', 'pending').is('files_deleted_at', null).limit(20);
    cleanup.replaceChildren();
    (leftover || []).forEach((check) => {
      const status = el('p', { class: 'fm-status', role: 'status' });
      cleanup.append(el('div', { class: 'fm-idcheck' }, [
        el('p', { text: `${check.forum_profiles?.display_name || 'Member'}: ${check.status}, images still stored.` }),
        el('div', { class: 'fm-actions' }, [el('button', { class: 'fm-text-btn', type: 'button', text: 'Delete images now', onclick: async () => {
          const err = await deleteIdFiles(check);
          if (err) status.textContent = `Could not delete: ${err.message}`; else loadIdChecks();
        } })]),
        status
      ]));
    });
  }

  async function renderIdCheck(check) {
    const status = el('p', { class: 'fm-status', role: 'status' });
    const imgs = el('div', { class: 'fm-idcheck-imgs' });
    for (const [label, path] of [['ID front', check.id_front_path], ['ID back', check.id_back_path], ['Selfie', check.selfie_path]]) {
      if (!path) continue;
      const { data } = await db.storage.from('forum-id-checks').createSignedUrl(path, 600);
      if (!data?.signedUrl) { imgs.append(el('p', { class: 'fm-muted', text: `${label}: could not load` })); continue; }
      const isVideo = /\.(mp4|webm|mov)$/i.test(path);
      imgs.append(el('figure', {}, isVideo ? [
        el('video', { src: data.signedUrl, controls: '', playsinline: '', preload: 'metadata', 'aria-label': 'Video selfie submitted for age verification' }),
        el('figcaption', { text: 'Video selfie: watch it all, with sound' })
      ] : [
        el('a', { href: data.signedUrl, target: '_blank', rel: 'noopener noreferrer' }, [el('img', { src: data.signedUrl, alt: `${label} submitted for age verification` })]),
        el('figcaption', { text: `${label} (opens full size)` })
      ]));
    }
    const isCall = check.method === 'video_call';
    const box = (name, text) => el('label', { class: 'fm-check' }, [el('input', { type: 'checkbox', name }), el('span', { text })]);
    const legal = check.legal_name || 'the legal name (not given: older check)';
    const items = [
      ['genuine_original', 'The ID is an original government document: not a screenshot, photocopy, printout or edited image'],
      ['four_corners', 'All four corners of the ID are visible and the photo, name and date of birth are readable'],
      ['name_matches', `The name on the ID matches the legal name: ${legal}`],
      ['face_matches', 'The face in the video is the same person as the photo on the ID'],
      ['live_video', isCall ? 'I saw this person live on camera (they moved and turned their head)' : 'The video is live and recorded for this check: the person moves and turns their head (not a photo or old clip)'],
      ['code_spoken', `They clearly said their full name and the code ${check.challenge_code}`],
      ['same_id_in_video', 'They showed the same ID (front and back) in the video'],
      ['watched_full', 'I watched the whole video with sound']
    ];
    if (isCall) items.push(['call_done', 'The Teams video call with this person has taken place']);
    const checks = items.map(([key, text]) => [key, box(key, text)]);
    const dateField = (label, hint) => {
      const input = el('input', { type: 'date', max: '2100-12-31' });
      return [input, el('label', {}, [document.createTextNode(label), input, el('small', { class: 'fm-muted', text: hint })])];
    };
    const [dob, dobLabel] = dateField('Date of birth on the ID', 'Under 18 is rejected automatically and the account is suspended.');
    const [expires, expiresLabel] = dateField('Expiry date on the ID', 'An expired ID is rejected automatically.');
    const noExpiry = box('no_expiry', 'This ID has no expiry date');
    const docNo = el('input', { type: 'text', maxlength: '40', autocomplete: 'off', spellcheck: 'false', placeholder: 'As printed on the ID' });
    const docLabel = el('label', {}, [document.createTextNode('ID document number'), docNo,
      el('small', { class: 'fm-muted', text: 'Only a protected fingerprint and the last 4 characters are kept. The same ID on another account is rejected automatically.' })]);
    const REASONS = [
      ['', 'Choose why (shown to the applicant with what to do)…'],
      ['The ID photo is blurry, cut off or has glare. What to do: photograph the whole ID close up in good light, all four corners visible', 'ID photo unclear or cut off'],
      ['The ID does not look like an original government document. What to do: photograph your physical ID, not a screenshot, photocopy or edited image', 'Not an original ID'],
      ['The name on your ID does not match the legal name you entered. What to do: enter your name exactly as printed on your ID', 'Name does not match'],
      ['We could not match your face to the photo on your ID. What to do: record again facing a light, without hat or sunglasses, holding the ID next to your face', 'Face does not match'],
      ['Your video did not show a live recording. What to do: record a new video in the app: say your full name and code, show the ID front and back, turn your head', 'Not a live video'],
      ['Your full name and code were not said clearly in the video. What to do: record again and say your full name and the code shown on screen', 'Name or code not said'],
      ['The ID shown in the video is not the one you photographed. What to do: use the same physical ID in the photos and the video', 'Different ID in the video'],
      ['other', 'Other (write it below)']
    ];
    const reasonPick = el('select', {}, REASONS.map(([v, t]) => el('option', { value: v, text: t })));
    const reason = el('input', { type: 'text', maxlength: '300', placeholder: 'Write why, then "What to do: …"', hidden: '' });
    reasonPick.addEventListener('change', () => { reason.hidden = reasonPick.value !== 'other'; });
    const decide = async (approve) => {
      const checklist = Object.fromEntries(checks.map(([key, label]) => [key, label.querySelector('input').checked]));
      const why = reasonPick.value === 'other' ? reason.value.trim() : reasonPick.value;
      if (!approve && !why) { status.textContent = 'Choose why you are rejecting, so the applicant knows what to fix.'; return; }
      status.textContent = approve ? 'Checking and approving…' : 'Rejecting…';
      const { data, error } = await db.rpc('forum_id_review_v2', {
        p_check_id: check.id, p_approve: approve, p_reason: why || null, p_dob: dob.value || null, p_expires: expires.value || null,
        p_no_expiry: noExpiry.querySelector('input').checked, p_doc_number: docNo.value.trim() || null, p_checklist: checklist
      });
      if (error) { status.textContent = error.message; return; }
      const outcome = String(data || '');
      const delError = await deleteIdFiles(check);
      if (approve && outcome.startsWith('rejected')) {
        status.textContent = `Rejected automatically: ${outcome.slice(10)}`;
        setTimeout(loadIdChecks, 5000);
        return;
      }
      if (delError) status.textContent = `Decision saved, but the files could not be deleted: ${delError.message}`;
      else loadIdChecks();
    };
    return el('article', { class: 'fm-idcheck' }, [
      el('h3', { text: check.forum_profiles?.display_name || 'Member' }),
      el('p', { class: 'fm-muted', text: `${METHODS[check.method] || 'Photo selfie'} · ${ID_TYPES[check.id_type] || check.id_type} · ${check.country} · code ${check.challenge_code} · submitted ${timeAgo(check.submitted_at)} ago` }),
      el('p', { text: `Legal name entered: ${check.legal_name || 'not given (older check)'}` }),
      isCall ? el('p', { class: 'fm-alert', text: 'Video call: hold the Teams call first, then complete every check and approve.' }) : null,
      imgs,
      el('h4', { text: 'Read from the ID' }),
      el('div', { class: 'fm-form' }, [dobLabel, expiresLabel, noExpiry, docLabel]),
      el('h4', { text: 'Every check must pass to approve' }),
      ...checks.map(([, label]) => label),
      el('div', { class: 'fm-form' }, [el('label', {}, [document.createTextNode('If rejecting: why'), reasonPick]), reason]),
      el('div', { class: 'fm-actions' }, [
        el('button', { class: 'hp-btn hp-btn-primary', type: 'button', text: 'Approve', onclick: () => decide(true) }),
        el('button', { class: 'hp-btn hp-btn-outline', type: 'button', text: 'Reject', onclick: () => decide(false) })
      ]),
      status
    ]);
  }
  async function loadFollows() {
    const uid = state.me?.user_id;
    state.following = new Set(); state.followers = new Set();
    if (!uid) return;
    const [{ data: out }, { data: inc }] = await Promise.all([
      db.from('forum_follows').select('followee_id').eq('follower_id', uid),
      db.from('forum_follows').select('follower_id').eq('followee_id', uid)
    ]);
    (out || []).forEach((r) => state.following.add(r.followee_id));
    (inc || []).forEach((r) => state.followers.add(r.follower_id));
  }
  function renderProfileCard() {
    const me = state.me;
    $('[data-fm-profile-card]').hidden = !me;
    $('[data-fm-guest-card]').hidden = Boolean(me);
    // Signed out (or not a member yet): a plain person icon instead of "?".
    $$('[data-fm-me-avatar]').forEach((n) => {
      if (me) { fillAvatar(n, me); return; }
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '16'); svg.setAttribute('height', '16');
      svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
      ['M4 21a8 8 0 0 1 16 0'].forEach((d) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); svg.append(p); });
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', '12'); c.setAttribute('cy', '8'); c.setAttribute('r', '4'); svg.append(c);
      n.replaceChildren(svg);
    });
    if (!me) return;
    $$('[data-fm-avatar]').forEach((n) => fillAvatar(n, me));
    $('[data-fm-name]').textContent = me.display_name;
    $('[data-fm-headline]').textContent = me.headline || 'Add a headline';
    $('[data-fm-location]').textContent = me.location ? `📍 ${me.location}` : '';
    const connections = [...state.following].filter((id) => state.followers.has(id)).length;
    $('[data-fm-connections]').textContent = connections;
    $('[data-fm-followers]').textContent = state.followers.size;
    const steps = [['display_name', 'add your name'], ['headline', 'add a headline'], ['location', 'add your location'], ['about', 'write your About'], ['avatar_url', 'add a photo']];
    const done = steps.filter(([key]) => me[key]).length;
    $('[data-fm-strength]').textContent = `${done}/5`;
    $('[data-fm-strength-bar]').style.width = `${(done / 5) * 100}%`;
    const next = steps.find(([key]) => !me[key]);
    const nextLink = $('[data-fm-next-step]');
    nextLink.hidden = !next;
    if (next) nextLink.textContent = `Next: ${next[1]} →`;
  }
  function fillMeForm() {
    if (!state.me) return;
    const f = $('[data-fm-me-form]');
    ['display_name', 'headline', 'location', 'about'].forEach((k) => { f[k].value = state.me[k] || ''; });
  }
  $('[data-fm-me-form]').addEventListener('submit', async (event) => {
    event.preventDefault();
    const f = event.currentTarget;
    if (f.display_name.value.trim().length < 2) return setStatus('[data-fm-me-status]', 'Your name must be at least 2 characters.');
    const patch = {};
    ['display_name', 'headline', 'location', 'about'].forEach((k) => { patch[k] = f[k].value.trim() || null; });
    const { error } = await db.from('forum_profiles').update(patch).eq('user_id', state.me.user_id);
    if (error) return setStatus('[data-fm-me-status]', error.message);
    setStatus('[data-fm-me-status]', 'Profile saved.');
    await loadMe(); renderProfileCard();
  });
  $('[data-fm-avatar-file]').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = await uploadImage(file, '[data-fm-me-status]');
    if (!url) return;
    const { error } = await db.from('forum_profiles').update({ avatar_url: url }).eq('user_id', state.me.user_id);
    if (error) return setStatus('[data-fm-me-status]', error.message);
    setStatus('[data-fm-me-status]', 'Photo updated.');
    await loadMe(); renderProfileCard();
  });

  async function uploadImage(file, statusSel) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) { setStatus(statusSel, 'Pictures must be JPG, PNG, WebP or GIF.'); return null; }
    if (file.size > MAX_IMAGE_BYTES) { setStatus(statusSel, 'Pictures must be 5 MB or smaller.'); return null; }
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[file.type];
    const path = `${state.me.user_id}/${crypto.randomUUID()}.${ext}`;
    setStatus(statusSel, 'Uploading picture…');
    const { error } = await db.storage.from('forum-images').upload(path, file, { contentType: file.type, upsert: false });
    if (error) { setStatus(statusSel, 'Upload failed. Please try again.'); return null; }
    setStatus(statusSel, '');
    return `${IMAGE_PREFIX}${path}`;
  }

  // ---------------------------------------------------------------- composer
  const postForm = $('[data-fm-post-form]');
  $('[data-fm-file]').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > MAX_IMAGE_BYTES) {
      return setStatus('[data-fm-post-status]', 'Pictures must be JPG, PNG, WebP or GIF and 5 MB or smaller.');
    }
    state.file = file;
    $('[data-fm-attach-img]').src = URL.createObjectURL(file);
    $('[data-fm-attach]').hidden = false;
    syncComposer();
  });
  $('[data-fm-attach-remove]').addEventListener('click', () => { state.file = null; $('[data-fm-attach]').hidden = true; syncComposer(); });
  // Phones: the post box stays one line ("Start a conversation" + photo button) until you tap it, like Facebook.
  const composer = $('[data-fm-composer]');
  function syncComposer() {
    composer.classList.toggle('is-open', composer.contains(document.activeElement) || Boolean(postForm.body.value.trim()) || Boolean(state.file));
  }
  composer.addEventListener('focusin', syncComposer);
  composer.addEventListener('focusout', () => setTimeout(syncComposer, 200));
  $('[data-fm-composer-photo]').addEventListener('click', () => $('[data-fm-file]').click());
  // Phones: the member search opens from the magnifier in the top bar.
  $('[data-fm-search-toggle]').addEventListener('click', (e) => {
    const open = $('.fm-bar').classList.toggle('is-search');
    e.currentTarget.setAttribute('aria-expanded', String(open));
    if (open) $('#fm-search').focus();
  });
  $('[data-fm-celebrate]').addEventListener('click', (event) => {
    state.celebrate = !state.celebrate;
    event.currentTarget.setAttribute('aria-pressed', String(state.celebrate));
  });
  $('[data-fm-location-toggle]').addEventListener('click', () => { const row = $('[data-fm-location-row]'); row.hidden = !row.hidden; if (!row.hidden) row.querySelector('input').focus(); });
  postForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = encodeTags(postForm.body);
    if (!body) return setStatus('[data-fm-post-status]', 'Write something first.');
    const button = postForm.querySelector('button[type="submit"]');
    button.disabled = true;
    const topic = postForm.topic.value || 'general';
    const where = postForm.location.value.trim() || null;
    // Polls, documents, videos, events and collaboration requests (forum-compose.js).
    setStatus('[data-fm-post-status]', 'Posting…');
    const extra = window.WHSFForum.composeExtra ? await window.WHSFForum.composeExtra({ body, topic, location: where }) : null;
    if (extra?.error) { button.disabled = false; return setStatus('[data-fm-post-status]', extra.error); }
    if (!extra?.done) {
      let imageUrl = null;
      if (state.file) {
        imageUrl = await uploadImage(state.file, '[data-fm-post-status]');
        if (!imageUrl) { button.disabled = false; extra?.cleanup?.(); return; }
      }
      const { data: saved, error } = await db.from('forum_posts').insert({
        author_id: state.me.user_id, body, kind: state.celebrate ? 'celebrate' : 'post', topic,
        image_url: imageUrl, location: where, ...(extra?.fields || {})
      }).select('is_hidden,hidden_reason').maybeSingle();
      if (error) { button.disabled = false; extra?.cleanup?.(); return setStatus('[data-fm-post-status]', error.message); }
      // The database holds posts with risky links (shorteners, chat invites, look-alike sites...) for a moderator.
      state.heldNote = saved?.is_hidden ? (saved.hidden_reason || 'Your post is waiting for a WHSF moderator') : null;
    }
    button.disabled = false;
    window.WHSFForum.composeReset?.();
    postForm.reset(); postForm.body._mentions = new Map(); state.file = null; state.celebrate = false;
    $('[data-fm-attach]').hidden = true; $('[data-fm-location-row]').hidden = true;
    $('[data-fm-celebrate]').setAttribute('aria-pressed', 'false');
    document.activeElement?.blur(); syncComposer();
    setStatus('[data-fm-post-status]', state.heldNote ? `${state.heldNote}. Only you can see it until a WHSF moderator checks it.` : 'Posted.');
    state.heldNote = null;
    if ((location.hash || '#feed') !== '#feed') location.hash = '#feed';
    loadFeed(true);
  });

  // ---------------------------------------------------------------- feed
  // WHSF advert on the feed, seen by everyone (members and visitors). One WHSF programme per visit.
  const WHSF_ADS = [
    { kicker: 'From WHSF · Programmes', title: 'Hands-on technology skills for young adults', text: 'Drones, digital skills and AI training with the World Humanitarian Support Foundation. Free to apply.', cta: 'Explore our programmes →', href: 'programs.html', img: 'assets/programs/whsf-programmes-technology.jpg', alt: 'WHSF trainer showing young adults how a drone works' },
    { kicker: 'From WHSF · MIL Lab', title: 'Spot, verify, create, amplify', text: 'Join the WHSF Media and Information Literacy Lab: learn to check facts, spot deepfakes and share trusted information.', cta: 'Visit the MIL Lab →', href: 'mil-lab.html', img: 'assets/programs/mil-lab-team-800.jpg', alt: 'Four members of the WHSF team clapping together in an office' }
  ];
  (() => {
    const box = $('[data-fm-whsf-ad]'); if (!box) return;
    const ad = WHSF_ADS[Math.floor(Math.random() * WHSF_ADS.length)];
    const img = $('[data-fm-whsf-ad-img]'); img.src = ad.img; img.alt = ad.alt;
    $('[data-fm-whsf-ad-kicker]').textContent = ad.kicker;
    $('[data-fm-whsf-ad-title]').textContent = ad.title;
    $('[data-fm-whsf-ad-text]').textContent = ad.text;
    const cta = $('[data-fm-whsf-ad-cta]'); cta.textContent = ad.cta; cta.href = ad.href;
  })();
  $$('[data-fm-scope]').forEach((b) => b.addEventListener('click', () => {
    state.scope = b.dataset.fmScope;
    $$('[data-fm-scope]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    loadFeed(true);
  }));
  $('[data-fm-more]').addEventListener('click', () => loadFeed(false));
  function setSearch(q) {
    state.q = String(q || '').trim().slice(0, 60);
    $('[data-fm-qform]').q.value = state.q;
    if ((location.hash || '#feed') !== '#feed') location.hash = '#feed';
    loadFeed(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('[data-fm-qform]').addEventListener('submit', (e) => { e.preventDefault(); setSearch(e.currentTarget.q.value); });

  // Visitors and members still waiting for their ID check see posts from official WHSF accounts (read-only).
  async function loadOfficialFeed(feed, reset) {
    const landing = $('[data-fm-landing-latest]');
    if (!state.session && landing) {
      feed.replaceChildren(); $('[data-fm-more]').hidden = true;
      const { data } = await db.rpc('forum_official_posts', { p_limit: 6, p_offset: 0 });
      const list = $('[data-fm-landing-posts]');
      list.replaceChildren(...(data || []).map((r) => renderPost({ ...r, author: { display_name: r.author_name, headline: r.author_headline, avatar_url: r.author_avatar } })));
      landing.hidden = !data?.length;
      return;
    }
    if (landing) landing.hidden = true;
    if (reset) state.feedOffset = 0;
    const { data, error } = await db.rpc('forum_official_posts', { p_limit: PAGE_SIZE, p_offset: state.feedOffset });
    if (reset) feed.replaceChildren();
    if (error || !data?.length) { $('[data-fm-more]').hidden = true; if (reset) feed.replaceChildren(); return; }
    if (reset) feed.append(el('div', { class: 'fm-feed-banner fm-official-banner' }, [
      el('strong', { text: 'Latest from WHSF' }),
      el('span', { text: state.session ? 'Posts from members appear once your ID check is approved.' : 'Join free to follow WHSF, react and comment.' })
    ]));
    data.forEach((r) => feed.append(renderPost({ ...r, author: { display_name: r.author_name, headline: r.author_headline, avatar_url: r.author_avatar } })));
    state.feedOffset += data.length;
    $('[data-fm-more]').hidden = data.length < PAGE_SIZE;
  }

  async function loadFeed(reset) {
    const feed = $('[data-fm-feed]');
    if (!state.me && !state.isStaff) { await loadOfficialFeed(feed, reset); return; }
    if (reset) { state.feedOffset = 0; feed.replaceChildren(el('p', { class: 'fm-card fm-empty', text: 'Loading posts…' })); }
    let query = db.from('forum_posts')
      .select('id,kind,topic,body,image_url,location,created_at,edited_at,is_pinned,is_hidden,featured_at,author_id,attachment_path,attachment_name,attachment_kind,attachment_size,event_id,poll_closes_at,collab_need,collab_skills,collab_deadline,collab_where,author:forum_profiles!forum_posts_author_id_fkey(display_name,headline,avatar_url)')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(state.feedOffset, state.feedOffset + PAGE_SIZE - 1);
    let banner = null;
    if (state.single) {
      query = query.eq('id', state.single);
      banner = el('a', { class: 'fm-feed-banner', href: '#feed', text: '← Back to all posts' });
    } else if (state.saved) {
      const { data: saves } = await db.from('forum_saves').select('post_id').eq('user_id', state.me.user_id).order('created_at', { ascending: false }).limit(200);
      query = query.in('id', (saves || []).map((x) => x.post_id).concat('00000000-0000-0000-0000-000000000000'));
      banner = el('div', { class: 'fm-feed-banner' }, [el('strong', { text: '🔖 Saved posts' }), el('a', { class: 'fm-text-btn', href: '#feed', text: 'Back to feed' })]);
    } else {
      if (state.scope === 'network') query = query.in('author_id', [state.me.user_id, ...state.following, ...state.official]);
      if (state.topic) query = query.eq('topic', state.topic);
      if (state.q) {
        const tag = state.q.match(/^#([\p{L}\p{N}_]{2,40})$/u);
        // A #hashtag matches that exact tag (not longer tags that start the same way).
        query = tag ? query.imatch('body', `#${tag[1]}([^[:alnum:]_]|$)`) : query.ilike('body', `%${state.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
        banner = el('div', { class: 'fm-feed-banner' }, [el('span', { text: tag ? `Posts tagged #${tag[1]}` : `Posts matching “${state.q}”` }), el('button', { class: 'fm-text-btn', type: 'button', text: 'Clear search', onclick: () => setSearch('') })]);
      }
    }
    const { data, error } = await query;
    if (reset) feed.replaceChildren(...(banner ? [banner] : []));
    if (error) { feed.append(el('p', { class: 'fm-card fm-empty', text: 'Posts could not be loaded. Please refresh.' })); return; }
    if (reset && !data.length) {
      const empty = state.single ? 'This post is no longer available.'
        : state.saved ? 'You have not saved any posts yet. Tap Save on a post to keep it here.'
        : state.q ? 'No posts match your search.'
        : state.scope === 'network' ? 'No posts from your network yet. Follow people under Network.' : 'No posts yet. Start the first conversation!';
      const sp = !state.single && !state.saved && !state.q && state.topic ? spaceOf(state.topic) : null;
      feed.append(sp ? el('section', { class: 'fm-card fm-first' }, [
        el('h3', { text: `Start the first conversation in ${sp.name}` }),
        el('p', { text: sp.ask }),
        el('button', { type: 'button', class: 'hp-btn hp-btn-primary', text: 'Answer this', onclick: () => window.WHSFForum.compose?.({ topic: sp.key, hint: sp.ask }) })
      ]) : el('p', { class: 'fm-card fm-empty', text: empty }));
    }
    data.forEach((post) => feed.append(renderPost(post)));
    state.feedOffset += data.length;
    $('[data-fm-more]').hidden = data.length < PAGE_SIZE || Boolean(state.single);
    hooks.feed.forEach((fn) => fn(data));
  }

  function renderPost(post) {
    const author = post.author || {};
    const avatar = el('div', { class: 'fm-avatar', 'aria-hidden': 'true' }); fillAvatar(avatar, author);
    const meta = el('div', {}, [
      el('a', { class: 'fm-author-link', href: `#profile/${post.author_id}` }, [el('strong', { text: author.display_name || 'Member' }),
        state.official.has(post.author_id) ? el('span', { class: 'fm-official', title: 'Official World Humanitarian Support Foundation account', text: '✔ Official WHSF' }) : null].filter(Boolean)),
      el('span', { text: author.headline || '' }),
      el('span', { class: 'fm-post-when' }, [
        el('a', { class: 'fm-post-link', href: `#post/${post.id}` }, [stamp(post.created_at)]),
        post.edited_at ? el('span', { class: 'fm-edited', title: `Edited ${fullTime(post.edited_at)}`, text: ' · Edited' }) : null,
        post.location ? el('span', { text: ` · 📍 ${post.location}` }) : null
      ])
    ]);
    const card = el('article', { class: `fm-card fm-post${post.kind === 'celebrate' ? ' is-celebrate' : ''}${post.is_hidden ? ' is-hidden' : ''}${post.is_pinned ? ' is-pinned' : ''}`, 'data-post-id': post.id }, [
      el('div', { class: 'fm-post-head' }, [avatar, meta])
    ]);
    if (post.is_pinned) card.prepend(el('span', { class: 'fm-pinned', text: '📌 Pinned by WHSF' }));
    const sp = spaceOf(post.topic);
    if (sp) card.append(el('button', { class: 'fm-space-chip', type: 'button', text: `${sp.emoji} ${sp.name}`, onclick: () => setTopic(sp.key) }));
    if (post.kind === 'celebrate') card.append(el('span', { class: 'fm-post-tag', text: '🎉 Celebrating' }));
    if (post.kind === 'poll') card.append(el('span', { class: 'fm-post-tag', text: '📊 Poll' }));
    if (post.kind === 'event') card.append(el('span', { class: 'fm-post-tag', text: '📅 Event' }));
    if (post.is_hidden) card.append(el('span', { class: 'fm-post-tag', text: 'Hidden by a moderator' }));
    // Calls for proposals usually carry "Deadline: Nov 15, 2026": say so once that day has passed.
    const due = plainText(post.body).match(/\bdeadline:?\s*([A-Z][a-z]{2,8}\.? \d{1,2},? \d{4}|\d{1,2} [A-Z][a-z]{2,8},? \d{4})/i);
    const dueAt = due ? Date.parse(`${due[1].replace('.', '')} 23:59:59`) : NaN;
    if (dueAt < Date.now()) card.append(el('span', { class: 'fm-post-tag fm-tag-closed', text: 'Deadline passed' }));
    const body = postBody(post.body);
    card.append(body);
    if (post.body.length > 420 || post.body.split('\n').length > 7) {
      body.classList.add('is-clamped');
      const more = el('button', { class: 'fm-text-btn fm-see-more', type: 'button', text: 'See more', onclick: () => {
        const open = body.classList.toggle('is-clamped');
        more.textContent = open ? 'See more' : 'See less';
      } });
      card.append(more);
    }
    const img = safeImage(post.image_url);
    if (img) card.append(el('img', { class: 'fm-post-img', src: img, alt: 'Picture shared by ' + (author.display_name || 'a member'), loading: 'lazy' }));

    const actions = el('div', { class: 'fm-post-actions' });
    const mine = post.author_id === state.me?.user_id;
    if (!mine && state.me) {
      actions.append(el('button', { class: 'fm-text-btn', type: 'button', text: 'Report', onclick: () => openReport(card, post) }));
      if (!state.following.has(post.author_id)) {
        actions.append(el('button', { class: 'fm-text-btn', type: 'button', text: `Follow ${author.display_name || ''}`.trim(), onclick: async (e) => { await follow(post.author_id, true); e.target.remove(); } }));
      }
      // Official WHSF accounts cannot be muted or blocked (the database refuses it too).
      if (!state.official.has(post.author_id)) {
        const who = author.display_name || 'this member';
        actions.append(
          el('button', { class: 'fm-text-btn', type: 'button', text: `Mute ${who}`, onclick: () => muteMember(post.author_id, who, card) }),
          el('button', { class: 'fm-text-btn', type: 'button', text: `Block ${who}`, onclick: () => blockMember(post.author_id, who, card) }));
      }
    }
    if (mine || state.isStaff) {
      actions.append(el('button', { class: 'fm-text-btn', type: 'button', text: 'Delete', onclick: () => confirmInline(card, 'Delete this post?', async () => {
        // .select() returns the deleted rows, so a delete the database quietly refused (0 rows) is caught too.
        const { data, error } = await db.from('forum_posts').delete().eq('id', post.id).select('id');
        if (error) return `Could not delete the post: ${error.message}`;
        if (!data?.length) return 'Could not delete the post. Refresh the page (you may need to confirm it\'s you) and try again.';
        card.remove();
        return null;
      }) }));
    }
    if (state.isStaff) {
      actions.append(el('button', { class: 'fm-text-btn', type: 'button', text: post.is_hidden ? 'Unhide (moderator)' : 'Hide (moderator)', onclick: async () => {
        const { error } = await db.from('forum_posts').update({ is_hidden: !post.is_hidden, hidden_reason: post.is_hidden ? null : 'Hidden by WHSF moderator' }).eq('id', post.id);
        if (!error) loadFeed(true);
      } }));
    }
    if (actions.childElementCount) card.append(actions);
    hooks.post.forEach((fn) => fn(card, post));
    return card;
  }

  // Member text with clickable web links, @mentions and #hashtags (built as DOM nodes, never as HTML).
  // A mention is stored as @[Display Name](user id) and shown as @Display Name.
  const MENTION_RE = /@\[([^\]\n]{1,80})\]\(([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\)/g;
  const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Textarea text with "@Name" -> stored text with mention tokens (names picked from the suggestion list).
  function encodeTags(ta) {
    let text = ta.value.trim();
    const names = [...(ta._mentions || new Map()).entries()].sort((a, b) => b[0].length - a[0].length);
    names.forEach(([name, id]) => { text = text.replace(new RegExp(`@${escapeRe(name)}(?![\\p{L}\\p{N}_\\]])`, 'gu'), `@[${name}](${id})`); });
    return text;
  }
  // Stored text -> textarea text (for editing), remembering who was mentioned.
  function decodeTags(ta, text) {
    ta._mentions = new Map();
    return String(text || '').replace(MENTION_RE, (m, name, id) => { ta._mentions.set(name, id); return `@${name}`; });
  }
  // ---------------------------------------------------------------- post formatting
  // Stored as plain markers and drawn with fixed classes (never as HTML, so nothing can be injected):
  //   **bold**   *italic*   __underline__   {c:red}colour{/c}   {f:serif}font{/f}
  const FMT_COLORS = { wine: 'Wine', red: 'Red', orange: 'Orange', green: 'Green', blue: 'Blue', purple: 'Purple', grey: 'Grey' };
  const FMT_FONTS = { serif: 'Classic', mono: 'Typewriter', hand: 'Handwritten', large: 'Large' };
  const FMT_RE = /\*\*|__|\*|\{c:([a-z]+)\}|\{\/c\}|\{f:([a-z]+)\}|\{\/f\}/g;
  const FMT_STRIP_RE = /\*\*|__|\{c:[a-z]+\}|\{\/c\}|\{f:[a-z]+\}|\{\/f\}/g;
  function formatTokens(text) {
    const items = [];
    let last = 0;
    for (const m of text.matchAll(FMT_RE)) {
      if (m.index > last) items.push({ t: 'text', v: text.slice(last, m.index) });
      const tok = m[0];
      let it = null;
      if (tok === '**' || tok === '__' || tok === '*') {
        const before = text[m.index - 1]; const after = text[m.index + tok.length];
        it = { t: 'tok', kind: tok === '**' ? 'b' : tok === '__' ? 'u' : 'i', toggle: true,
          canOpen: after !== undefined && !/\s/.test(after), canClose: before !== undefined && !/\s/.test(before) };
      } else if (tok.startsWith('{c:')) { if (FMT_COLORS[m[1]]) it = { t: 'tok', kind: 'c', val: m[1], open: true }; }
      else if (tok === '{/c}') it = { t: 'tok', kind: 'c', open: false };
      else if (tok.startsWith('{f:')) { if (FMT_FONTS[m[2]]) it = { t: 'tok', kind: 'f', val: m[2], open: true }; }
      else if (tok === '{/f}') it = { t: 'tok', kind: 'f', open: false };
      items.push(it ? { ...it, raw: tok } : { t: 'text', v: tok });
      last = m.index + tok.length;
    }
    if (last < text.length) items.push({ t: 'text', v: text.slice(last) });
    // Pair the markers; bold/italic/underline must close on the same line. Anything unpaired is shown as typed.
    const open = {}; const stacks = { c: [], f: [] };
    items.forEach((it, i) => {
      if (it.t === 'text') { if (it.v.includes('\n')) Object.keys(open).forEach((k) => delete open[k]); return; }
      if (!it.toggle) {
        if (it.open) stacks[it.kind].push(i);
        else { const j = stacks[it.kind].pop(); if (j !== undefined) { items[j].pair = i; it.pair = j; } }
        return;
      }
      if (open[it.kind] !== undefined && it.canClose) { const j = open[it.kind]; items[j].pair = i; it.pair = j; delete open[it.kind]; }
      else if (it.canOpen) open[it.kind] = i;
    });
    items.forEach((it) => { if (it.t === 'tok' && it.pair === undefined) { it.t = 'text'; it.v = it.raw; } });
    return items;
  }
  const plainText = (text) => String(text || '').replace(MENTION_RE, (m, name) => `@${name}`).replace(FMT_STRIP_RE, '');

  function richText(text, cls) {
    const p = el('p', { class: cls });
    const stack = [p]; const openAt = [];
    formatTokens(String(text || '')).forEach((it, i) => {
      if (it.t === 'text') { linkify(stack[stack.length - 1], it.v); return; }
      if (it.pair > i) {
        const node = it.kind === 'b' ? el('strong', { class: 'fm-fmt-b' }) : it.kind === 'i' ? el('em', { class: 'fm-fmt-i' })
          : it.kind === 'u' ? el('span', { class: 'fm-fmt-u' }) : el('span', { class: `fm-fmt-${it.kind}-${it.val}` });
        stack[stack.length - 1].append(node); stack.push(node); openAt.push(i);
      } else {
        const k = openAt.lastIndexOf(it.pair);
        if (k === -1) return; // already closed by an overlapping marker
        while (openAt.length > k) { openAt.pop(); stack.pop(); }
      }
    });
    return p;
  }
  // A post body. Posts written as "Label: value" lines (calls for proposals, jobs, events) are laid out as an
  // aligned panel, and a short first line above them becomes the title. Everything else is normal paragraphs.
  const KV_RE = /^([^\s:/][^:\n]{0,32}?):[ \t]+(\S.*)$/;
  const isKv = (line) => KV_RE.test(line) && !/https?$/i.test(line.split(':')[0]);
  function postBody(text, cls = 'fm-post-body') {
    const lines = String(text || '').split('\n');
    if (lines.filter(isKv).length < 2) return richText(text, cls);
    const box = el('div', { class: `${cls} is-structured` });
    let i = 0;
    // The first line is the title when it is short text, or a long headline that happens to contain a colon.
    const first = lines[0] || '';
    if (first.length <= 160 && (!isKv(first) || (first.length > 60 && lines.slice(1).filter(isKv).length >= 2))) { box.append(richText(first, 'fm-post-title')); i = 1; }
    let para = []; let dl = null;
    const flush = () => { if (para.length) { box.append(richText(para.join('\n'), 'fm-post-para')); para = []; } };
    for (; i < lines.length; i += 1) {
      const m = lines[i].match(KV_RE);
      if (m && isKv(lines[i])) {
        flush();
        if (!dl) { dl = el('dl', { class: 'fm-kv' }); box.append(dl); }
        const dd = richText(m[2], 'fm-kv-v');
        dl.append(el('dt', { text: plainText(m[1]) }), el('dd', {}, [...dd.childNodes]));
      } else {
        dl = lines[i].trim() ? null : dl;
        if (lines[i].trim() || para.length) para.push(lines[i]);
      }
    }
    flush();
    return box;
  }
  // Web links, @mentions and #hashtags inside a piece of text.
  function linkify(p, text) {
    const re = /(@\[[^\]\n]{1,80}\]\([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\)|https?:\/\/[^\s<>"']+|#[\p{L}\p{N}_]{2,40})/gu;
    let last = 0;
    for (const m of String(text).matchAll(re)) {
      let token = m[0];
      if (token.startsWith('http')) {
        const trail = token.match(/[.,!?;:)\]]+$/);
        if (trail) token = token.slice(0, -trail[0].length);
      }
      p.append(text.slice(last, m.index));
      if (token.startsWith('@[')) {
        const name = token.slice(2, token.indexOf(']('));
        const uid = token.slice(token.indexOf('](') + 2, -1);
        p.append(el('a', { class: 'fm-mention', href: `#profile/${uid}`, text: `@${name}`, title: `See ${name}'s profile` }));
      } else if (token.startsWith('#')) {
        p.append(el('button', { class: 'fm-hashtag', type: 'button', text: token, onclick: () => setSearch(token) }));
      } else {
        p.append(el('a', { href: token, target: '_blank', rel: 'noopener noreferrer nofollow ugc', text: token.replace(/^https?:\/\//, '').slice(0, 60) + (token.length > 68 ? '…' : '') }));
      }
      last = m.index + token.length;
    }
    p.append(text.slice(last));
  }

  // Formatting bar for a post box: select text, then tap a button. A live preview shows the result.
  function formatBar(ta) {
    const keep = (b) => { b.addEventListener('pointerdown', (e) => e.preventDefault()); return b; }; // keep the selection
    const wrap = (a, b) => {
      const s = ta.selectionStart; const e = ta.selectionEnd; const v = ta.value; const sel = v.slice(s, e);
      const lead = sel.match(/^\s*/)[0]; const trail = sel.match(/\s*$/)[0]; const core = sel.trim();
      ta.value = v.slice(0, s) + lead + a + core + b + trail + v.slice(e);
      const start = s + lead.length + a.length;
      ta.focus(); ta.setSelectionRange(start, start + core.length);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const btn = (label, title, cls, a, b) => keep(el('button', { type: 'button', class: `fm-fmt-btn ${cls}`, title, 'aria-label': title, text: label, onclick: () => wrap(a, b) }));
    const colours = el('div', { class: 'fm-fmt-pop', role: 'group', 'aria-label': 'Text colour', hidden: '' },
      Object.entries(FMT_COLORS).map(([k, t]) => keep(el('button', { type: 'button', class: `fm-fmt-swatch fm-fmt-sw-${k}`, title: t, 'aria-label': t, onclick: () => { colours.hidden = true; wrap(`{c:${k}}`, '{/c}'); } }))));
    const fonts = el('div', { class: 'fm-fmt-pop', role: 'group', 'aria-label': 'Font style', hidden: '' },
      Object.entries(FMT_FONTS).map(([k, t]) => keep(el('button', { type: 'button', class: `fm-fmt-fontbtn fm-fmt-f-${k}`, text: t, onclick: () => { fonts.hidden = true; wrap(`{f:${k}}`, '{/f}'); } }))));
    const toggle = (pop, other) => () => { other.hidden = true; pop.hidden = !pop.hidden; };
    const preview = el('div', { class: 'fm-fmt-preview', hidden: '', 'aria-live': 'polite' });
    const update = () => {
      const has = formatTokens(ta.value).some((x) => x.t === 'tok');
      preview.hidden = !has;
      if (has) preview.replaceChildren(el('span', { class: 'fm-fmt-preview-label', text: 'Preview' }), postBody(encodeTags(ta)));
    };
    ta.addEventListener('input', update);
    ta.form?.addEventListener('reset', () => setTimeout(update, 0));
    const bar = el('div', { class: 'fm-fmt-bar', role: 'toolbar', 'aria-label': 'Text formatting' }, [
      btn('B', 'Bold', 'is-b', '**', '**'),
      btn('I', 'Italic', 'is-i', '*', '*'),
      btn('U', 'Underline', 'is-u', '__', '__'),
      keep(el('button', { type: 'button', class: 'fm-fmt-btn is-colour', title: 'Text colour', 'aria-label': 'Text colour', onclick: toggle(colours, fonts) }, [el('span', { class: 'fm-fmt-a', text: 'A' })])),
      keep(el('button', { type: 'button', class: 'fm-fmt-btn is-font', title: 'Font style', 'aria-label': 'Font style', text: 'Aa', onclick: toggle(fonts, colours) })),
      el('span', { class: 'fm-fmt-hint', text: 'Select text, then choose a style' })
    ]);
    return el('div', { class: 'fm-fmt' }, [bar, colours, fonts, preview]);
  }

  // Inline "Are you sure?" box. Shown just under the post header (not at the bottom of a long card,
  // where it was off-screen), scrolled into view, focus on Yes. onYes may return an error message
  // to show in the box instead of closing it.
  function confirmInline(card, question, onYes) {
    const open = card.querySelector('[data-fm-confirm]');
    if (open) { open.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    const status = el('p', { class: 'fm-status', role: 'status' });
    const yes = el('button', { class: 'hp-btn hp-btn-primary', type: 'button', text: 'Yes', onclick: async () => {
      yes.disabled = true; status.textContent = 'Working…';
      let problem;
      try { problem = await onYes(); } catch (err) { problem = err?.message || 'Something went wrong. Please try again.'; }
      if (problem) { status.textContent = problem; yes.disabled = false; return; }
      box.remove();
    } });
    const box = el('div', { class: 'fm-report fm-confirm', 'data-fm-confirm': '', role: 'alertdialog', 'aria-label': question }, [
      el('p', { class: 'fm-muted', text: question }),
      el('div', { class: 'fm-actions' }, [yes, el('button', { class: 'fm-text-btn', type: 'button', text: 'Cancel', onclick: () => box.remove() })]),
      status
    ]);
    const head = card.querySelector(':scope > .fm-post-head');
    if (head) head.after(box); else card.append(box);
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    yes.focus({ preventScroll: true });
  }
  function openReport(card, post) {
    if (card.querySelector('.fm-report')) return;
    const reason = el('textarea', { rows: '2', maxlength: '500', placeholder: 'What is wrong with this post? (scam, harassment, child safety, other)' });
    const status = el('p', { class: 'fm-status', role: 'status' });
    const box = el('div', { class: 'fm-report' }, [
      reason,
      el('div', { class: 'fm-actions' }, [
        el('button', { class: 'hp-btn hp-btn-primary', type: 'button', text: 'Send report', onclick: async () => {
          if (reason.value.trim().length < 3) { status.textContent = 'Please describe the problem.'; return; }
          const { error } = await db.from('forum_reports').insert({ post_id: post.id, reporter_id: state.me.user_id, reason: reason.value.trim() });
          status.textContent = error ? (error.code === '23505' ? 'You already reported this post.' : 'Report could not be sent.') : 'Thank you. WHSF moderators will review it.';
          if (!error) setTimeout(() => box.remove(), 2500);
        } }),
        el('button', { class: 'fm-text-btn', type: 'button', text: 'Cancel', onclick: () => box.remove() })
      ]),
      status
    ]);
    card.append(box);
    reason.focus();
  }

  // ---------------------------------------------------------------- mute & block
  // Mute: you stop seeing their posts and comments (they are not told). Block: works both ways, and no messages.
  // The database does the hiding (read policies on posts, comments and alerts); the page just asks and reloads.
  // Undo under Me -> Blocked & muted.
  function muteMember(userId, name, anchor) {
    confirmInline(anchor, `Mute ${name}? You will stop seeing their posts and comments. They will not be told. You can unmute under Me → Blocked & muted.`, async () => {
      const { error } = await db.from('forum_mutes').insert({ muter_id: state.me.user_id, muted_id: userId });
      if (error && error.code !== '23505') return error.message;
      setStatus('[data-fm-post-status]', `${name} is muted.`);
      loadFeed(true);
      return null;
    });
  }
  function blockMember(userId, name, anchor) {
    confirmInline(anchor, `Block ${name}? Neither of you will see the other's posts, comments or alerts, and you cannot message each other. They are not told. To report a problem, use Report. You can unblock under Me → Blocked & muted.`, async () => {
      const { error } = await db.from('forum_blocks').insert({ blocker_id: state.me.user_id, blocked_id: userId });
      if (error && error.code !== '23505') return error.message;
      state.following.delete(userId);
      setStatus('[data-fm-post-status]', `${name} is blocked.`);
      if ((location.hash || '#feed').startsWith('#profile')) location.hash = '#feed'; else loadFeed(true);
      return null;
    });
  }

  // ---------------------------------------------------------------- people
  async function follow(userId, on) {
    if (on) await db.from('forum_follows').insert({ follower_id: state.me.user_id, followee_id: userId });
    else await db.from('forum_follows').delete().eq('follower_id', state.me.user_id).eq('followee_id', userId);
    await loadFollows(); renderProfileCard();
  }
  async function loadPeople() {
    const list = $('[data-fm-people]');
    if (!state.me) return;
    list.replaceChildren(el('p', { class: 'fm-muted', text: 'Loading members…' }));
    const term = $('#fm-search').value.trim();
    let query = db.from('forum_profiles').select('user_id,display_name,headline,location,avatar_url').eq('verification_status', 'approved').eq('is_suspended', false).neq('user_id', state.me.user_id).order('created_at', { ascending: false }).limit(60);
    if (term) {
      const like = `%${term.replace(/[%_,()]/g, ' ')}%`;
      query = query.or(`display_name.ilike.${like},headline.ilike.${like},location.ilike.${like}`);
    }
    const { data, error } = await query;
    list.replaceChildren();
    if (error || !data.length) { list.append(el('p', { class: 'fm-muted', text: error ? 'Members could not be loaded.' : 'No members found.' })); return; }
    data.forEach((p) => {
      const avatar = el('div', { class: 'fm-avatar', 'aria-hidden': 'true' }); fillAvatar(avatar, p);
      const following = state.following.has(p.user_id);
      const button = el('button', { class: `fm-follow${following ? ' is-following' : ''}`, type: 'button', text: following ? 'Following' : 'Follow', 'aria-pressed': String(following) });
      button.addEventListener('click', async () => {
        const now = !state.following.has(p.user_id);
        await follow(p.user_id, now);
        button.textContent = now ? 'Following' : 'Follow';
        button.classList.toggle('is-following', now);
        button.setAttribute('aria-pressed', String(now));
      });
      list.append(el('div', { class: 'fm-person' }, [avatar, el('div', {}, [
        el('a', { class: 'fm-author-link', href: `#profile/${p.user_id}` }, [el('strong', { text: p.display_name })]),
        el('span', { text: [p.headline, p.location].filter(Boolean).join(' · ') })
      ]), el('div', { class: 'fm-person-actions' }, [
        el('button', { class: 'fm-follow', type: 'button', text: 'Message', onclick: () => window.WHSFForum.startMessage?.(p.user_id) }),
        button
      ])]));
    });
  }
  let searchTimer;
  $('#fm-search').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (!state.me) return;
      if (location.hash !== '#people') location.hash = '#people'; else loadPeople();
    }, 350);
  });

  // ---------------------------------------------------------------- funding opportunities (public data)
  async function loadOpportunities() {
    for (const list of $$('[data-fm-opps]')) await fillOpportunities(list);
  }
  async function fillOpportunities(list) {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await db.from('whsf_opportunities')
      .select('title,funder_name,deadline,url').eq('kind', 'grant').eq('review_status', 'published').neq('status', 'closed')
      .gte('deadline', today).order('deadline', { ascending: true }).limit(5);
    list.replaceChildren();
    if (error || !data?.length) { list.append(el('li', { class: 'fm-muted', text: 'See the grants portal for open opportunities.' })); return; }
    const icon = () => { const s = el('span', { 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>'; return s; };
    data.forEach((g) => {
      const due = g.deadline ? new Date(g.deadline + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
      list.append(el('li', {}, [icon(), el('div', {}, [
        el('a', /^https:\/\/\S+$/.test(g.url || '') ? { href: g.url, target: '_blank', rel: 'noopener noreferrer', text: g.title, title: 'Opens the official source' } : { href: 'grants.html#grant-search', text: g.title }),
        el('small', { text: [g.funder_name, due && `Closes ${due}`].filter(Boolean).join(' · ') })
      ])]));
    });
  }

  // ---------------------------------------------------------------- spaces (landing, left menu, feed chips, composer)
  function setTopic(key) {
    const target = key ? `#space/${key}` : '#feed';
    if (location.hash === target) { showView(); return; }
    location.hash = target;
  }
  function renderTopicChips() {
    const box = $('[data-fm-topics]');
    if (!box) return;
    box.replaceChildren(
      el('button', { type: 'button', class: `fm-topic${state.topic ? '' : ' is-on'}`, text: 'All spaces', onclick: () => setTopic(null) }),
      ...SPACES.map((sp) => el('button', { type: 'button', class: `fm-topic${state.topic === sp.key ? ' is-on' : ''}`, text: `${sp.emoji} ${sp.name}`, onclick: () => setTopic(sp.key) }))
    );
  }
  function goJoin() {
    const auth = $('[data-fm-auth]');
    auth.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => $('[data-fm-auth-form] input[name="email"]')?.focus({ preventScroll: true }), 400);
  }
  function renderSpaces() {
    $('[data-fm-hero-spaces]').replaceChildren(...SPACES.slice(0, 6).map((sp) => el('button', { type: 'button', class: 'fm-hero-chip', text: `${sp.emoji} ${sp.name}`, onclick: goJoin })));
    $('[data-fm-spaces-grid]').replaceChildren(...SPACES.map((sp) => el('button', { type: 'button', class: 'fm-space-card', onclick: () => (state.me ? setTopic(sp.key) : goJoin()) }, [
      el('span', { class: 'fm-space-emoji', 'aria-hidden': 'true', text: sp.emoji }),
      el('strong', { text: sp.name }),
      el('small', { text: sp.about })
    ])));
    $('[data-fm-spaces-list]').replaceChildren(
      el('a', { href: '#feed', 'data-space': '', text: '🏠 All spaces', onclick: (e) => { e.preventDefault(); setTopic(null); } }),
      ...SPACES.map((sp) => el('a', { href: '#feed', 'data-space': sp.key, text: `${sp.emoji} ${sp.name}`, onclick: (e) => { e.preventDefault(); setTopic(sp.key); } }))
    );
    $('[data-fm-topic-select]').replaceChildren(
      el('option', { value: 'general', text: '🏠 General' }),
      ...SPACES.map((sp) => el('option', { value: sp.key, text: `${sp.emoji} ${sp.name}` }))
    );
    renderTopicChips();
  }
  renderSpaces();
  $$('[data-fm-join-cta]').forEach((a) => a.addEventListener('click', (e) => {
    if (state.session) return;
    e.preventDefault();
    signUpMode = true; renderAuthMode(); goJoin();
  }));

  // ---------------------------------------------------------------- page state
  // A sign-in check that never answers (it can happen when the Forum reopens from a phone's home screen)
  // must not hold the page: give up after a few seconds and carry on.
  const withTimeout = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
  async function refresh() {
    try {
      await refreshInner();
    } catch (err) {
      console.error('Forum refresh failed', err);
      try { showView(); } catch (e) { console.error(e); }
      if (!booted) bootProblem('Part of the WHSF Forum could not load. Check your connection and try again.');
      return;
    }
    booted = true;
    clearTimeout(bootTimer);
    const boot = $('[data-fm-boot]'); if (boot) boot.hidden = true;
  }
  async function refreshInner() {
    let session = null;
    try { ({ data: { session } } = await withTimeout(db.auth.getSession(), 8000)); } catch (err) { console.error('Session check failed', err); }
    state.session = session;
    state.isStaff = ['admin', 'teacher'].includes(state.session?.user?.app_metadata?.role);
    try { await withTimeout(loadMe(), 12000); } catch (err) { console.error('Profile load failed', err); }
    try { await withTimeout(loadFollows(), 8000); } catch (err) { console.error('Follows load failed', err); }
    try { const { data } = await withTimeout(db.rpc('forum_official_ids'), 8000); state.official = new Set(data || []); } catch (err) { console.error('Official accounts load failed', err); }
    const signedIn = Boolean(state.session);
    $('[data-fm-auth]').hidden = signedIn;
    $('[data-fm-join]').hidden = !signedIn || Boolean(state.profile);
    $$('[data-fm-staff-only]').forEach((n) => { n.hidden = !state.isStaff; });
    try { await renderVerify(); } catch (err) { console.error('Verification panel failed', err); }
    renderStepUp();
    $('[data-fm-composer]').hidden = !state.me;
    $('[data-fm-spaces-nav]').hidden = !state.me;
    if (signedIn && !state.profile) {
      const f = $('[data-fm-join-form]');
      if (!f.display_name.value) f.display_name.value = state.session.user.user_metadata?.full_name || '';
    }
    renderProfileCard();
    renderMeMenu();
    hooks.refresh.forEach((fn) => { try { const r = fn(); if (r?.catch) r.catch((err) => console.error('Forum add-on failed', err)); } catch (err) { console.error('Forum add-on failed', err); } });
    showView();
    state.feedReady = true;
    loadFeed(true);
  }

  // Tell WHSF moderators (Teams channel / email) about a new event or advert waiting for approval.
  function alertModerators(kind, id) {
    const token = state.session?.access_token;
    if (token) fetch('/api/forum-review-alert', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, id }) }).catch(() => {});
  }

  // Formatting bar under the post box (after the colour and font lists above are defined).
  postForm.querySelector('.fm-composer-row').after(formatBar(postForm.body));
  window.WHSFForum = { muteMember, blockMember, setTopic, encodeTags, decodeTags, plainText, formatBar, postBody, deviceKey, alertModerators, db, state, hooks, el, $, $$, fillAvatar, timeAgo, fullTime, stamp, richText, renderPost, loadFeed, setSearch, confirmInline, spaceOf, setStatus, refresh, SPACES };

  renderAuthMode();
  db.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') { showNewPasswordForm(); return; }
    if (['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) refresh();
  });
  refresh();
  loadOpportunities();
})();
