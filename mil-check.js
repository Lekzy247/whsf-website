// WHSF MIL Lab message checker: warning-sign rules and poster drawing. No network, no AI, nothing stored.
// scan(text) returns { level, signs, english }. Screens are in mil-app.js. To add a sign, add a rule and its "say" poster.
(() => {
  const MONEY = '(?:[$£€₦¢]|\\b(?:usd|ngn|gbp|zar|kes|ghs|n|r|ksh|gh))\\s?\\d[\\d,.]*\\s?k?\\b|\\b\\d[\\d,.]*\\s?k?\\s?(?:naira|dollars?|pounds?|euros?|rand|shillings?|cedis?|kwacha|usd|ngn)\\b';
  const SECRET = '(?:otp|one[- ]time (?:code|pin|password|passcode)|(?:verification|security|confirmation|activation|whatsapp|login|[46][- ]?digit) (?:code|pin|number)|pin(?: number| code)?|password|passcode|cvv|bvn|nin|ssn|social security(?: number)?|(?:credit |debit |atm |bank )?card (?:number|details|pin)|bank (?:details|login)|account details)';
  const SIGNS = [
    { id: 'code', w: 3, say: 'code', title: 'It asks for a secret', why: 'A code, PIN or password lets someone into your account. Real companies do not ask you to send it.', not: /(?:never|not|n['’]t|without|no one will)\b[^.!?\n]{0,45}$/i,
      re: [`\\b(?:send|share|give|tell|forward|provide|reply with|text|confirm|verify|update|enter|submit|drop)\\b[^.!?\\n]{0,45}?\\b${SECRET}\\b`, '\\b(?:send|share|tell|give|forward)\\b(?: me| us| back)?(?: the| your| that)? code\\b(?! (?:for|to) (?:the |our |my )?(?:gate|door|wi-?fi|building|house|lock|class|meeting|locker|garage))', '\\bcode (?:that )?(?:i|we) (?:just )?(?:sent|send)\\b', `\\b(?:have|get|keep) (?:your|the) ${SECRET}\\b[^.!?\\n]{0,15}\\bready\\b`] },
    { id: 'fee', w: 3, say: 'fee', title: 'It asks you to pay before you receive something', why: 'Paying first to get a prize, job, loan, grant or parcel is one of the most common scams.', not: /(?:never|not|n['’]t|without|no|free of)\b[^.!?\n]{0,35}$/i,
      re: ['\\b(?:registration|processing|activation|clearance|customs|release|application|insurance|admin(?:istration)?|handling|transfer|training|visa|redelivery|delivery|upfront|small) (?:fee|charge|payment)s?\\b', '\\bpay\\b[^.!?\\n]{0,45}\\bto (?:claim|receive|release|unlock|activate|collect|secure|get)\\b', `\\bpay\\b[^.!?\\n]{0,8}(?:${MONEY})[^.!?\\n]{0,10}\\bfor (?:your|the|a) (?:form|slot|interview|registration|uniform|id card|certificate|clearance)\\b`, `\\bto (?:claim|receive|release|unlock|activate|collect)\\b[^.!?\\n]{0,40}\\b(?:pay|send)\\b[^.!?\\n]{0,12}(?:${MONEY})`] },
    { id: 'giftcard', w: 3, say: 'family', title: 'It asks for gift cards or crypto', why: 'Scammers like these because the money is very hard to get back.',
      re: ['\\b(?:buy|send|pay|purchase|get|scratch)\\b[^.!?\\n]{0,40}\\b(?:gift ?cards?|bitcoin|btc|usdt|crypto|steam cards?|itunes cards?|google play cards?)\\b'] },
    { id: 'invest', w: 3, say: 'invest', title: 'It promises easy profit', why: 'Nobody can promise a profit. Real investments can lose money.',
      re: ['\\b(?:double|triple|multiply) your (?:money|investment|deposit|income|bitcoin)\\b', '\\bguaranteed (?:daily |weekly |monthly )?(?:profits?|returns?|income|payouts?)\\b', '\\b\\d+ ?% (?:(?:daily|weekly|monthly|guaranteed) )?(?:profits?|returns?|roi|daily|weekly|interest (?:daily|weekly))\\b', '\\brisk[- ]free\\b', `\\binvest\\b[^.!?\\n]{0,20}(?:${MONEY})[^.!?\\n]{0,40}\\b(?:get|receive|earn|withdraw|cash ?out)\\b`] },
    { id: 'money', w: 2, say: 'family', title: 'It asks you to send money', why: 'Before you pay, call the person or company on a number you already have.', not: /(?:never|not|n['’]t|will|we|i)\b[^.!?\n]{0,8}$/i,
      re: [`\\b(?:pay|send|transfer|deposit|lend|borrow)\\b[^.!?\\n]{0,45}?(?:${MONEY})`, '\\b(?:send|transfer|lend|borrow) me (?:some |the |small )?(?:money|cash|funds)\\b'] },
    { id: 'prize', w: 2, say: 'prize', title: 'It offers something too good', why: 'You cannot win a competition you did not enter. Look for the offer on the official website.',
      re: ['\\byou(?:[’\']ve| have)?(?: been| just| are)? ?(?:won|(?:been )?(?:randomly )?(?:selected|chosen) (?:for|to (?:receive|win|get)|as)|(?:a|the|our) (?:lucky )?winner)\\b', '\\bcongrat(?:s|ulations)\\b[^\\n]{0,80}\\b(?:won|winners?|selected|lucky|prize)\\b', '\\b(?:lottery|jackpot|lucky (?:draw|winner))\\b', '\\bclaim (?:your|the|it|this|a) ?(?:prize|reward|gift|bonus|money|grant|free|now|cash)?\\b', '\\b(?:get|receive|win|giving (?:out|away)|claim|enjoy)\\b[^.!?\\n]{0,40}\\bfree\\b[^.!?\\n]{0,15}\\b(?:data|airtime|i?phones?|laptops?|money|cash|recharge|gifts?|\\d+ ?gb)\\b', '\\bfree \\d+ ?gb\\b', '\\b\\d+ ?gb free\\b'] },
    { id: 'threat', w: 2, say: 'threat', title: 'It tries to frighten you', why: 'Fear makes people act before they think. Open the company’s own app or website yourself and look there.',
      re: ['\\b(?:account|card|profile|number|sim|line|bvn|whatsapp|page|service|access)\\b[^.!?\\n]{0,20}\\b(?:will be|has been|is|was|be|been) (?:temporarily |permanently )?(?:suspended|blocked|closed|locked|limited|deactivated|restricted|disabled|deleted|disconnected)\\b', '\\b(?:lead to|result in|avoid|face|risk) (?:your |an |immediate )?(?:arrest|prosecution|jail|deportation)\\b', '\\b(?:you|u) owe\\b[^.!?\\n]{0,30}\\b(?:tax(?:es)?|fines?|irs|customs)\\b', '\\b(?:legal action|arrest warrant|you will be arrested|face arrest|lose (?:access|your account))\\b', '\\bavoid (?:suspension|disconnection|deactivation|arrest|penalty|being blocked)\\b'] },
    { id: 'family', w: 2, say: 'family', title: 'It may be someone pretending', why: 'Scammers say they have a new number or are stuck somewhere. Call the person on their old number.',
      re: ['\\b(?:my|this is my|save my) new (?:number|phone|whatsapp)\\b', '\\bnew number\\b', '\\b(?:lost|broke|dropped) my phone\\b', '\\bphone (?:is |got |was )?(?:broken|spoilt|stolen|damaged)\\b', '\\bstuck (?:abroad|at the airport|in (?:a )?hospital|in customs)\\b'] },
    { id: 'hidden', w: 2, say: 'family', title: 'It asks you to keep a secret', why: 'Scammers do not want you to ask anyone for advice. Talk to someone you trust.',
      re: ['\\b(?:do not|don[’\']?t) (?:tell|inform|let) (?:anyone|anybody|your|mum|dad|the bank)\\b', '\\bkeep (?:this|it) (?:a )?(?:secret|private|confidential|between us)\\b', '\\b(?:do not|don[’\']?t|can[’\']?t) (?:call|take calls|talk)\\b'] },
    { id: 'job', w: 2, say: 'job', title: 'It offers easy money or a surprise job', why: 'Real employers interview you and never ask you to pay. Find the job on the employer’s own website.',
      re: [`\\b(?:earn|make|get paid)\\b[^.!?\\n]{0,25}(?:${MONEY})[^.!?\\n]{0,15}\\b(?:daily|weekly|per (?:day|hour|week)|a (?:day|week)|every (?:day|week)|an hour)\\b`, '\\bno (?:interview|experience)(?: is)? (?:needed|required|necessary)\\b', '\\byou (?:have been|are|were) shortlisted\\b', '\\bget paid (?:to|for) (?:lik|watch|follow|rat|review)', '\\b(?:like|rate|review) (?:videos|hotels|products|youtube)[^.!?\\n]{0,20}\\b(?:earn|paid)\\b'] },
    { id: 'health', w: 2, say: 'health', title: 'It makes a big health claim', why: 'False cures can hurt people. Ask a health worker, or look at the World Health Organization website.',
      re: ['\\b(?:cures?|heals?|kills?|destroys?|reverses?)\\b[^.!?\\n]{0,40}\\b(?:cancer|diabetes|hiv|aids|malaria|covid(?:-19)?|corona(?:virus)?|hypertension|high blood pressure|ulcers?|stroke|all diseases?|any disease|everything)\\b', '\\bmiracle (?:cure|drink|herb|water|tea|oil)\\b', '\\bdoctors? (?:do not|don[’\']?t|won[’\']?t|will not|are hiding|hate)\\b'] },
    { id: 'chain', w: 2, say: 'chain', title: 'It pushes you to forward it', why: 'True news does not need you to send it to everyone. Check it first.',
      re: ['\\b(?:forward|send|share|pass) (?:this|it|to|with)\\b[^.!?\\n]{0,30}\\b(?:everyone|everybody|all your|all (?:groups|contacts)|\\d+ (?:people|friends|groups|contacts)|your (?:contacts|groups|loved ones|family and friends))\\b', '\\bshare (?:before|until|till|widely)\\b', '\\b(?:everyone|anyone|people) (?:who|that) (?:shares?|forwards?|likes?)\\b', '\\bbefore (?:they|it) (?:delete|remove|gets? (?:deleted|removed|taken down)|is (?:deleted|removed))', '\\b(?:forwarded )?as received\\b', '\\b(?:media|news|government|they)\\b[^.!?\\n]{0,15}\\b(?:hiding|don[’\']?t want you to know|will not tell you|won[’\']?t (?:tell you|report|show))\\b'] },
    { id: 'rush', w: 1, say: 'rush', title: 'It tells you to hurry', why: 'Pressure is there to stop you checking. You can always take your time.',
      re: ['\\burgent(?:ly)?\\b', '\\bact (?:now|fast|immediately)\\b', '\\bimmediately\\b', '\\bhurry(?: up)?\\b', '\\bwithin (?:the next )?\\d+ ?(?:hours?|hrs?|minutes?|mins?)\\b', '\\b(?:expires?|ends?|closes?) (?:today|tonight|soon|in \\d+)\\b', '\\blast chance\\b', '\\bfinal (?:notice|warning|reminder)\\b', '\\btoday only\\b', '\\blimited (?:time|slots?|spaces?|offer)\\b', '\\bbefore it[’\']?s? (?:is )?too late\\b', '\\bpay\\b[^.!?\\n]{0,25}\\b(?:today|now|tonight)\\b', '\\bclick (?:here|now|the link|this link|below)\\b'] },
    { id: 'chat', w: 1, say: 'job', title: 'It moves you to a private chat', why: 'Scammers prefer private chats, where nobody else can warn you.',
      re: ['\\b(?:dm|message|contact|text|inbox|add|chat)(?: with)? (?:me|us|admin|him|her|the (?:admin|manager|agent))\\b[^.!?\\n]{0,20}\\b(?:on )?(?:whatsapp|telegram|signal)\\b', '\\bdm (?:me|us|admin)\\b', '\\b(?:t\\.me|wa\\.me)/'] },
    { id: 'shout', w: 1, say: 'chain', title: 'It uses shock to get attention', why: 'Strong feelings make us share too fast. Look for the same story from a news source you trust.',
      re: ['\\b(?:shocking|breaking(?: news)?!+|you won[’\']?t believe|must (?:watch|read|see)|wake up people)\\b!*', '!{3,}'] }
  ];
  const LINKS = {
    fake: { id: 'fakelink', w: 3, say: 'link', title: 'The link pretends to be a company', why: 'It uses a well-known name, but it is not that company’s own website. Do not open it.' },
    odd: { id: 'oddlink', w: 2, say: 'link', title: 'The link is unusual', why: 'This kind of web address is often used in scams. Do not open it. Type the official address yourself.' },
    short: { id: 'shortlink', w: 1, say: 'link', title: 'The link hides where it goes', why: 'A short link does not show the real website, so you cannot tell where it will take you.' }
  };
  const BRANDS = ['whatsapp', 'facebook', 'instagram', 'tiktok', 'telegram', 'google', 'microsoft', 'apple', 'icloud', 'amazon', 'netflix', 'paypal', 'mtn', 'airtel', 'glo', 'econet', 'vodacom', 'safaricom', 'mpesa', 'opay', 'palmpay', 'moniepoint', 'gtbank', 'zenithbank', 'firstbank', 'uba', 'accessbank', 'chase', 'wellsfargo', 'bankofamerica', 'dhl', 'fedex', 'usps', 'ups', 'jumia', 'unicef', 'irs', 'inec', 'cbn', 'binance'];
  const SHORT = /^(?:bit\.ly|tinyurl\.com|cutt\.ly|is\.gd|rb\.gy|shorturl\.at|goo\.gl|ow\.ly|t\.ly|s\.id|tiny\.cc|rebrand\.ly|bitly\.com|t\.co)$/;
  const ODD = /\.(?:xyz|top|click|icu|buzz|club|online|site|tk|ml|ga|cf|gq|vip|win|loan|cyou|rest|monster|cfd|sbs|quest|bond|lol|pw)$/;
  const BARE = 'com|org|net|info|biz|ng|za|ke|gh|zw|mw|uk|us|eu|co|io|app|ly|gd|gy|at|gl|cc|xyz|top|click|icu|buzz|club|online|site|tk|ml|ga|cf|gq|vip|win|loan|live|shop|store|cyou|rest|monster|cfd|sbs|quest|bond|lol|pw';
  const URL_RE = new RegExp(`\\bhttps?://[^\\s<>"]+|\\b(?:[a-z0-9-]+\\.)+(?:${BARE})\\b(?:/[^\\s<>"]*)?`, 'gi');

  function linkSign(url) {
    const rest = url.replace(/^https?:\/\//i, ''); const auth = rest.split(/[/?#]/)[0].toLowerCase();
    const host = auth.split('@').pop().replace(/:\d+$/, '').replace(/^www\./, '').replace(/[.,;:!?)]+$/, '');
    if (auth.includes('@') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || /(?:^|\.)xn--/.test(host)) return 'odd';
    const parts = host.split('.'); let cut = 1;
    if (parts.length > 2 && parts.at(-1).length === 2 && /^(?:co|com|org|gov|net|ac|edu)$/.test(parts.at(-2))) cut = 2;
    const base = parts[parts.length - cut - 1] || '';
    const plain = host.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
    const look = host.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/5/g, 's');
    const words = new Set([host, plain, look].flatMap((h) => h.split(/[.-]/)));
    // Long names are also caught inside a word (paypallogin.com); short ones only as a whole word.
    const named = BRANDS.find((b) => words.has(b) || (b.length > 5 && [plain, look].some((h) => h.replace(/[.-]/g, '').includes(b))));
    if (named && base !== named) return 'fake';
    if (SHORT.test(host)) return 'short';
    return ODD.test(`.${host}`) ? 'odd' : null;
  }
  const COMMON = /\b(?:the|you|your|is|are|to|and|of|for|this|have|has|we|it|in|on|will|with|that|my|me|i|from|be|a)\b/gi;

  function scan(input) {
    const text = String(input || ''); const signs = [];
    const add = (rule, range) => { let s = signs.find((x) => x.id === rule.id); if (!s) { s = { id: rule.id, w: rule.w, say: rule.say, title: rule.title, why: rule.why, at: [] }; signs.push(s); } s.at.push(range); };
    const urls = [...text.matchAll(URL_RE)].map((m) => { const u = m[0].replace(/[.,;:!?)]+$/, ''); return [m.index, m.index + u.length, u]; });
    urls.forEach(([a, b, u]) => { const kind = linkSign(u); if (kind) add(LINKS[kind], [a, b]); });
    const inUrl = (i) => urls.some(([a, b]) => i >= a && i < b);
    SIGNS.forEach((rule) => rule.re.forEach((src) => {
      for (const m of text.matchAll(new RegExp(src, 'gi'))) {
        if (!m[0].trim() || inUrl(m.index)) continue;
        const before = text.slice(Math.max(0, m.index - 60), m.index);
        if (rule.not && rule.not.test(before)) continue;
        add(rule, [m.index, m.index + m[0].trimEnd().length]);
      }
    }));
    // Asking for a fee already covers "asks for money".
    const out = signs.filter((s) => !(s.id === 'money' && signs.some((x) => x.id === 'fee' || x.id === 'giftcard'))).sort((a, b) => b.w - a.w);
    const score = out.reduce((n, s) => n + s.w, 0);
    // False health advice and chain messages are rumours, not scams: they get "be careful", never "this looks like a scam".
    const scam = out.some((s) => !['health', 'chain', 'shout', 'rush'].includes(s.id));
    const words = text.match(/\p{L}+/gu) || [];
    return { level: score >= 3 && scam ? 'stop' : score ? 'care' : 'none', signs: out, english: words.length < 6 || (text.match(COMMON) || []).length / words.length > 0.08 };
  }
  // Joins overlapping ranges, so the message can be shown with each marked part once.
  const ranges = (signs) => signs.flatMap((s) => s.at).sort((a, b) => a[0] - b[0]).reduce((all, [a, b]) => { const l = all.at(-1); if (l && a <= l[1]) l[1] = Math.max(l[1], b); else all.push([a, b]); return all; }, []);
  // Words for a web search: no links, emails or long numbers, so private details are less likely to leave the device.
  const keywords = (text) => text.replace(URL_RE, ' ').replace(/\S+@\S+/g, ' ').replace(/\+?\d[\d\s-]{5,}/g, ' ').replace(/[^\p{L}\p{N}$£€₦%' ]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 12).join(' ');

  // Fixed wording only: posters carry the WHSF name, so nobody can put their own claims on one.
  const POSTERS = {
    code: ['Never share a one-time code', 'Your bank, phone company or WhatsApp will not ask you to send it.'],
    fee: ['Real prizes, jobs and grants do not ask you to pay first', 'If you must pay to receive something, stop and check.'],
    prize: ['You cannot win a competition you did not enter', 'Look for the offer on the official website.'],
    job: ['Never pay to get a job', 'Find the job on the employer’s own website first.'],
    invest: ['Nobody can promise to double your money', 'If the profit is guaranteed, walk away.'],
    family: ['New number asking for money? Call the old number first', 'Hear their voice before you send anything.'],
    threat: ['Do not let a scary message rush you', 'Open the company’s own app or website and look there.'],
    link: ['Do not open links in surprise messages', 'Type the official website address yourself.'],
    health: ['Ask a health worker before you trust a cure', 'False health advice can hurt the people you love.'],
    chain: ['Check it before you forward it', 'True news does not need to be sent to everyone.'],
    rush: ['“Act now” is a reason to slow down', 'Take time to check before you pay, click or share.'],
    share: ['Check before you share', 'Who made it? How do they know? Who else says so?']
  };
  const wrap = (c, text, width) => text.split(' ').reduce((lines, w) => { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (lines.at(-1) && c.measureText(t).width > width) lines.push(w); else lines[lines.length - 1] = t; return lines; }, ['']);
  async function draw(canvas, say, tall, logo) {
    const [head, sub] = POSTERS[say]; const W = 1080, H = tall ? 1920 : 1080; canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d'); const font = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; const pad = 84;
    try { await Promise.all([document.fonts.load(`800 100px ${font}`), document.fonts.load(`500 44px ${font}`)]); } catch { /* system font */ }
    const foot = tall ? 300 : 176; // room kept clear at the bottom of a Status for the reply box
    c.fillStyle = '#7b2142'; c.fillRect(0, 0, W, H); c.fillStyle = '#f7bb24'; c.fillRect(0, H - foot, W, foot);
    const y0 = tall ? 300 : pad;
    c.save(); c.translate(pad + 48, y0 + 62); c.scale(2.2, 2.2); c.fill(new Path2D('M0-28l22 8v17c0 14-9 24-22 30c-13-6-22-16-22-30v-17z')); c.strokeStyle = '#2a0a17'; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D('M-9 0l7 7 12-14')); c.restore();
    let size = tall ? 128 : 112; let lines; const room = H - foot - y0 - 190 - (tall ? 360 : 190);
    do { size -= 4; c.font = `800 ${size}px ${font}`; lines = wrap(c, head, W - pad * 2); } while (size > 60 && (lines.length * size * 1.1 > room || lines.some((l) => c.measureText(l).width > W - pad * 2)));
    c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; let y = y0 + 190 + size * 0.8;
    lines.forEach((l) => { c.fillText(l, pad, y); y += size * 1.1; });
    c.font = `500 ${tall ? 50 : 44}px ${font}`; c.fillStyle = '#fbe3ec'; y += tall ? 30 : 6;
    wrap(c, sub, W - pad * 2).forEach((l) => { c.fillText(l, pad, y); y += tall ? 68 : 60; });
    const fy = H - foot + 88; let x = pad;
    if (logo) { c.save(); c.beginPath(); c.arc(pad + 48, fy, 50, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip(); c.drawImage(logo, pad, fy - 48, 96, 96); c.restore(); x += 122; }
    c.fillStyle = '#2a0a17'; c.font = `800 40px ${font}`; c.fillText('Check a message for free', x, fy - 6); c.font = `600 34px ${font}`; c.fillText('worldhsfoundation.org/check', x, fy + 40);
    return `${head}. ${sub}`;
  }
  const api = { scan, ranges, keywords, POSTERS, draw };
  if (typeof module !== 'undefined') module.exports = api; else window.WHSF_CHECK = api;
})();
