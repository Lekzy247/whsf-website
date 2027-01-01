// Builds the printable test sheets and answer key from the same content as the learner activity.
(() => {
  const D = window.TRUST_TRAIL;
  const node = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  const list = (sel, items, build, tag = 'ol') => { const box = document.querySelector(sel); if (box) { const l = node(tag, '', 'tt-sheet'); items.forEach((i, n) => l.append(build(i, n))); box.append(l); } };
  const li = (...kids) => { const n = node('li'); n.append(...kids); return n; };
  ['A', 'B'].forEach((f) => {
    list(`[data-kit-test="${f}"]`, D.tests[f], (p) => li(node('p', `${p.from}: ${p.text}`), node('p', '☐ I trust it    ☐ False or misleading', 'tt-tick')));
    list(`[data-kit-key="${f}"]`, D.tests[f], (p) => li(node('strong', `${p.ok ? 'Trust' : 'False or misleading'}. `), p.why));
  });
  const spot = document.querySelector('[data-kit-spot]');
  D.spot.forEach((m) => { spot.append(node('h3', m.title)); const u = node('ul', '', 'tt-sheet'); m.parts.forEach((p) => u.append(li(`☐ ${p.text}`))); spot.append(u); });
  list('[data-kit-spot-key]', D.spot, (m) => li(node('strong', `${m.title}: `), m.parts.filter((p) => p.sign).map((p) => `${p.text} ${p.why}`).join(' ')));
  const letters = ['a', 'b', 'c'];
  list('[data-kit-verify]', D.verify, (q) => li(node('p', q.q), ...q.a.map((t, i) => node('p', `${letters[i]}) ${t}`))));
  list('[data-kit-verify-key]', D.verify, (q) => li(node('strong', `${letters[q.ok]}. `), q.why));
  document.querySelector('[data-kit-rumour]').textContent = D.create.rumour;
  list('[data-kit-facts]', D.create.facts, (t) => li(t), 'ul');
  list('[data-kit-card]', D.amplify.card, (t) => li(t));
  document.querySelector('[data-kit-print]').addEventListener('click', () => window.print());
})();
