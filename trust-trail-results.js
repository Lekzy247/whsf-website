// Public Trust Trail totals (trust_trail_public_results): only groups with 5 or more finished learners, no names.
(async () => {
  const box = document.querySelector('[data-tt-results]');
  const KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh';
  const node = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const num = (v) => Number(v).toFixed(1);
  let d;
  try {
    const res = await fetch('https://ophymlgqnfilgxsuzcuz.supabase.co/rest/v1/rpc/trust_trail_public_results', { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: '{}' });
    if (!res.ok) throw new Error();
    d = await res.json();
  } catch { box.replaceChildren(node('p', 'The results could not load. Check your connection and refresh the page.', 'tt-lead')); return; }
  if (!d.finished) { box.replaceChildren(node('p', 'No results yet. Totals will appear here after the first group of five or more learners finishes.', 'tt-lead')); return; }
  const scores = node('dl', undefined, 'tt-scores');
  [['Learners who finished', d.finished], ['Average before', `${num(d.before)}/10`], ['Average after', `${num(d.after)}/10`]].forEach(([t, v]) => { const w = node('div'); w.append(node('dt', t), node('dd', String(v))); scores.append(w); });
  const table = (head, rows) => {
    const wrap = node('div', undefined, 'tt-table-wrap'); const t = node('table', undefined, 'tt-table');
    const h = node('tr'); head.forEach((x, i) => { const c = node('th', x, i ? 'tt-num' : ''); c.scope = 'col'; h.append(c); });
    const th = node('thead'); th.append(h); const tb = node('tbody');
    rows.forEach((r) => { const tr = node('tr'); r.forEach((x, i) => tr.append(node('td', String(x), i ? 'tt-num' : ''))); tb.append(tr); });
    t.append(th, tb); wrap.append(t); return wrap;
  };
  box.replaceChildren(scores,
    node('p', `${d.improved} of ${d.finished} learners scored higher after the missions, ${d.same} scored the same and ${d.lower} scored lower. ${d.started} learners in ${d.groups} group${d.groups === 1 ? '' : 's'} took the first test.`),
    node('h3', 'False posts and trustworthy posts'),
    table(['Average correct, out of 5', 'Before', 'After'], [['Spotted false posts', num(d.before_false), num(d.after_false)], ['Trusted reliable posts', num(d.before_true), num(d.after_true)]]),
    node('h3', 'By country'),
    table(['Country', 'Finished', 'Before', 'After'], d.countries.map((c) => [c.country, c.finished, num(c.before), num(c.after)])));
})();
