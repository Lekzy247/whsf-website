// "Is it really WHSF?" check on scam-alert.html. Runs only in the visitor's browser; nothing typed here is sent.
(() => {
  const form = document.querySelector('[data-scam-check]');
  if (!form) return;
  const out = form.querySelector('[data-scam-result]');
  const SOCIAL = { 'facebook.com': '/worldhsfoundation', 'instagram.com': '/worldhsfamerica', 'linkedin.com': '/company/worldhsfoundation', 'youtube.com': '/channel/ucidbbll3icqi2d90ztfhfoq', 'paypal.com': '/us/fundraiser/charity/1450337' };

  const FB_PAGES = ['100070022510173', '100857685541639', '100069253866752', '108288904780713', '106431044333082']; // Zimbabwe, Malawi (each has two numbers), main Page

  function check(raw) {
    const v = raw.trim().replace(/^mailto:/i, '');
    if (!v) return null;
    if (/^\+?[\d\s().-]{7,}$/.test(v)) return { kind: 'phone' };
    if (/^[^\s@/]+@[^\s@/]+$/.test(v)) return { kind: 'email', ok: v.toLowerCase() === 'info@worldhsfoundation.org', domain: v.toLowerCase().endsWith('@worldhsfoundation.org') };
    if (/^@?worldhsf(oundation|america)$/i.test(v)) return { kind: 'handle' };
    let url;
    try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`); } catch { return { kind: 'other' }; }
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || !url.hostname.includes('.')) return { kind: 'other' };
    const host = url.hostname.toLowerCase().replace(/^(www|m|web)\./, '');
    if (host === 'worldhsfoundation.org') return { kind: 'link', ok: true };
    const path = url.pathname.replace(/\/+$/, '').toLowerCase();
    if (host === 'facebook.com') {
      const ids = url.searchParams.getAll('id');
      const id = path === '/profile.php' ? (ids.length === 1 ? ids[0] : '') : (path.match(/^\/(?:people\/[^/]+\/)?(\d+)$/) || [])[1];
      if (FB_PAGES.includes(id)) return { kind: 'link', ok: true };
    }
    return { kind: 'link', ok: Object.hasOwn(SOCIAL, host) && path === SOCIAL[host] };
  }

  const say = (state, title, text) => {
    out.replaceChildren();
    out.className = `sa-result is-${state}`;
    const h = document.createElement('strong'); h.textContent = title;
    const p = document.createElement('p'); p.textContent = text;
    out.append(h, p);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = check(form.querySelector('#sa-item').value);
    const stop = 'Do not pay, and do not send personal details. Report it to us and we will check.';
    if (!r) say('warn', 'Type something to check', 'Paste a link, an email address or a phone number.');
    else if (r.kind === 'phone') say('warn', 'We cannot confirm a phone number here', 'Use Verify WHSF staff, or email info@worldhsfoundation.org before you reply. Do not pay anyone by phone.');
    else if (r.kind === 'handle') say('warn', 'The name is right, but names can be copied', 'Paste the full link to the page, or open our page from the list below.');
    else if (r.ok && r.kind === 'email') say('ok', 'This is our official email address', 'A sender name can be faked. If a message asks for money or passwords, write a new email to this address and ask us.');
    else if (r.domain) say('warn', 'This uses our email domain, but it is not our main address', 'Write a new email to info@worldhsfoundation.org and ask us before you act on it.');
    else if (r.ok) say('ok', 'This is an official WHSF address', 'If you are asked for money or passwords there, stop and contact us first.');
    else say('bad', 'This is not on our official list', stop);
  });
})();
