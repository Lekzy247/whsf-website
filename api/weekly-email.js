// Weekly email to Forum members: new jobs, scholarships, training, events and posts (owner request 2027-01-01).
// Vercel Cron calls it on Mondays (vercel.json) after the daily syncs, with "Authorization: Bearer <CRON_SECRET>".
// forum_weekly_email_claim returns each member once a week and leaves out anyone who turned emails off and anyone with
// nothing new, so a repeated call never emails twice. Posts by official WHSF accounts are also emailed at once
// (official-post-email.js). Sent with WHSF's own Resend account.

import { unsubscribeToken } from './official-post-email.js';

const SUPABASE_URL = 'https://ophymlgqnfilgxsuzcuz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh';
const SITE = 'https://www.worldhsfoundation.org';
const FORUM = `${SITE}/forum.html`;

const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plain = (t) => String(t ?? '').replace(/\*\*|__|\{\/?[cf](:[a-z0-9_-]+)?\}/g, '').replace(/\s+/g, ' ').trim();
const cut = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

async function rpc(name, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json().catch(() => null);
}

export function weeklyEmail(row, { from, secret }) {
  const c = row.content || {};
  const list = (k) => (Array.isArray(c[k]) ? c[k] : []);
  const jobs = [...list('whsf_jobs'), ...list('jobs')].slice(0, 5);
  const sections = [
    { title: 'New jobs', more: [c.jobs_total > jobs.length ? `See all ${c.jobs_total} new jobs` : 'See all jobs', `${FORUM}#careers`],
      items: jobs.map((j) => ({ text: plain(j.title), note: [plain(j.company), j.worldwide ? 'remote, open worldwide' : ''].filter(Boolean).join(', '), href: `${FORUM}#careers` })) },
    { title: 'Scholarships and funded training', more: ['See all scholarships and grants', `${FORUM}#funding`],
      items: list('funding').map((f) => ({ text: plain(f.title), note: `Apply by ${day(f.deadline)}`, href: String(f.url).startsWith('https://') ? f.url : `${FORUM}#funding` })) },
    { title: 'New events', more: ['See all events', `${FORUM}#events`],
      items: list('events').map((e) => ({ text: plain(e.title), note: day(e.starts_at), href: `${FORUM}#events/${e.id}` })) },
    { title: 'New posts from members', more: ['Open the Forum', FORUM],
      items: list('posts').map((p) => ({ text: cut(plain(p.body) || 'Shared a photo', 120), note: plain(p.author), href: `${FORUM}#post/${p.id}` })) }
  ].filter((s) => s.items.length);

  const name = plain(row.display_name) || 'there';
  const unsub = `${SITE}/api/email-unsubscribe?u=${row.user_id}&t=${unsubscribeToken(secret, row.user_id)}`;
  const kinds = sections.map((s) => s.title.replace(/^New | from members$/g, '').toLowerCase());
  const ask = 'Have a question, or something to share? Post it in the Forum and other members can help.';
  const safe = 'WHSF never asks for money, bank details or passwords by email. Check every job and scholarship on the official website before you apply.';
  return {
    from, to: [row.email], reply_to: 'info@worldhsfoundation.org',
    subject: `This week on the WHSF Forum: ${kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}` : kinds[0]}`,
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: [`Hello ${name},`, 'Here is what is new on the WHSF Forum this week.',
      ...sections.map((s) => [s.title.toUpperCase(), ...s.items.map((i) => `- ${i.text}${i.note ? ` (${i.note})` : ''}`), `${s.more[0]}: ${s.more[1]}`].join('\n')),
      ask, safe, `Stop these emails: ${unsub}`].join('\n\n'),
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;color:#2a0a17;line-height:1.5;font-size:16px">
<p>Hello ${escapeHtml(name)},</p>
<p>Here is what is new on the WHSF Forum this week.</p>
${sections.map((s) => `<h2 style="font-size:19px;margin:28px 0 8px;color:#7b2142">${escapeHtml(s.title)}</h2>
${s.items.map((i) => `<p style="margin:0 0 12px"><a href="${escapeHtml(i.href)}" style="color:#2a0a17;font-weight:bold">${escapeHtml(i.text)}</a>${i.note ? `<br><span style="color:#6b5560;font-size:14px">${escapeHtml(i.note)}</span>` : ''}</p>`).join('\n')}
<p style="margin:0"><a href="${escapeHtml(s.more[1])}" style="color:#7b2142">${escapeHtml(s.more[0])}</a></p>`).join('\n')}
<p style="margin-top:28px">${ask}</p>
<p><a href="${FORUM}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#7b2142;color:#fff;text-decoration:none;font-weight:bold">Open the Forum</a></p>
<p style="font-size:13px;color:#6b5560">${safe}<br>You get this because you are a WHSF Forum member. <a href="${unsub}" style="color:#6b5560">Stop these emails</a>.</p></div>`
  };
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const cronSecret = process.env.CRON_SECRET;
  const secret = process.env.JOBS_INGEST_SECRET;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!cronSecret || !secret || !apiKey || !from) return response.status(503).json({ error: 'Not configured.' });
  if (request.headers.authorization !== `Bearer ${cronSecret}`) return response.status(401).json({ error: 'Not allowed.' });

  let rows;
  try { rows = await rpc('forum_weekly_email_claim', { p_secret: secret }); }
  catch (err) { console.error('weekly-email', err.message); return response.status(502).json({ error: 'Could not read the list.' }); }
  let sent = 0; let failed = 0;
  for (let i = 0; i < (rows?.length || 0); i += 100) {
    const batch = rows.slice(i, i + 100);
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(batch.map((r) => weeklyEmail(r, { from, secret })))
    });
    if (res.ok) { sent += batch.length; continue; }
    failed += batch.length;
    console.error('weekly-email resend', res.status, (await res.text()).slice(0, 300));
    await rpc('forum_weekly_email_release', { p_secret: secret, p_users: batch.map((r) => r.user_id) }).catch(() => {});
  }
  console.log('weekly-email', JSON.stringify({ sent, failed }));
  return response.status(failed && !sent ? 502 : 200).json({ sent, failed });
}
