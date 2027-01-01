// Side-by-side English / Pidgin sheet for the native-speaker reviewer. Built from the live text files.
(() => {
  const E = window.TRUST_TRAIL; const P = window.TRUST_TRAIL_PCM; const box = document.querySelector('[data-review]');
  const node = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  let n = 0;
  const table = (title, rows) => {
    const s = node('section'); const wrap = node('div', '', 'tt-table-wrap'); const t = node('table', '', 'tt-table tt-review-table'); const h = node('tr');
    ['No.', 'English', 'Pidgin draft', 'Your correction'].forEach((x) => { const c = node('th', x); c.scope = 'col'; h.append(c); });
    const th = node('thead'); th.append(h); const tb = node('tbody');
    rows.forEach(([a, b]) => { const r = node('tr'); const p = node('td', b); p.lang = 'pcm'; r.append(node('td', String(++n)), node('td', a), p, node('td')); tb.append(r); });
    t.append(th, tb); wrap.append(t); s.append(node('h2', title), wrap); box.append(s);
  };
  ['A', 'B'].forEach((f) => table(`Test ${f}`, E.tests[f].flatMap((p, i) => [[p.from, P.tests[f][i][0]], [p.text, P.tests[f][i][1]], [p.why, P.tests[f][i][2]]])));
  const q = (e, p) => [[e.q, p[0]], ...e.a.map((a, i) => [a, p[1][i]]), [e.why, p[2]]];
  table('Missions', [
    ...E.spot.flatMap((m, i) => [[m.title, P.spot[i].title], ...m.parts.flatMap((x, k) => [[x.text, P.spot[i].parts[k][0]], ...(x.why ? [[x.why, P.spot[i].parts[k][1]]] : [])])]),
    ...E.verify.flatMap((x, i) => q(x, P.verify[i])),
    [E.create.rumour, P.create.rumour], ...E.create.facts.map((x, i) => [x, P.create.facts[i]]), ...q(E.create.opening, P.create.opening),
    ...q(E.amplify.question, P.amplify.question), ...E.amplify.card.map((x, i) => [x, P.amplify.card[i]]), ...E.amplify.people.map((x, i) => [x, P.amplify.people[i]])
  ]);
  table('Buttons and instructions', Object.entries(P.ui));
  document.querySelector('[data-review-print]').addEventListener('click', () => window.print());
})();
