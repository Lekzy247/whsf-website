// Sends one reminder to people who joined the Forum but never sent an ID (owner request 2027-01-01).
// Only the database can call it (pg_net, header X-WHSF-Secret, same secret as official-post-email.js). The recipients
// come from forum_id_reminder_claim, which returns each person once, so a repeated call never emails anyone twice.
// Nothing calls this on a schedule. Sent with WHSF's own Resend account, with a one-click unsubscribe link.

import { timingSafeEqual } from 'node:crypto';
import { unsubscribeToken } from './official-post-email.js';

const SUPABASE_URL = 'https://ophymlgqnfilgxsuzcuz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh';
const SITE = 'https://www.worldhsfoundation.org';

const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

async function rpc(name, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json().catch(() => null);
}

export function reminder(row, { from, secret }) {
  const name = String(row.display_name || 'there').trim();
  const link = `${SITE}/forum.html`;
  const unsub = `${SITE}/api/email-unsubscribe?u=${row.user_id}&t=${unsubscribeToken(secret, row.user_id)}`;
  const before = [
    'Thank you for signing up to the WHSF Forum. Your account is waiting for one last step: a quick ID check.',
    "You will need your passport, national ID, driver's licence, voter's card or residence permit, and a phone to record a short video. Your ID photos and video are deleted once we decide, usually within 1 to 3 working days.",
    'Then you can see jobs in African countries, remote work, scholarships and funding, and talk to other members.'
  ];
  const after = 'The check is free. If you are stuck, reply to this email and we will help.';
  const sign = 'World Humanitarian Support Foundation';
  return {
    from, to: [row.email], reply_to: 'info@worldhsfoundation.org', subject: 'Finish joining the WHSF Forum',
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: [`Hello ${name},`, ...before, `Finish here: ${link}`, after, sign, `Stop these emails: ${unsub}`].join('\n\n'),
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;color:#2a0a17;line-height:1.5">
<p>Hello ${escapeHtml(name)},</p>
${before.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
<p><strong>Finish here:</strong> <a href="${link}" style="color:#7b2142">www.worldhsfoundation.org/forum.html</a></p>
<p>${after}</p>
<p>${sign}</p>
<p style="font-size:12px;color:#7a6570">You get this because you signed up to the WHSF Forum. <a href="${unsub}" style="color:#7a6570">Stop these emails</a>.</p></div>`
  };
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') { response.setHeader('Allow', 'POST'); return response.status(405).json({ error: 'Method not allowed.' }); }
  const alertSecret = process.env.OFFICIAL_ALERT_SECRET;
  const secret = process.env.JOBS_INGEST_SECRET;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!alertSecret || !secret || !apiKey || !from) return response.status(503).json({ error: 'Not configured.' });
  if (!same(request.headers['x-whsf-secret'] || '', alertSecret)) return response.status(401).json({ error: 'Not allowed.' });

  let rows;
  try { rows = await rpc('forum_id_reminder_claim', { p_secret: secret }); }
  catch (err) { console.error('id-reminder-email', err.message); return response.status(502).json({ error: 'Could not read the list.' }); }
  if (!Array.isArray(rows) || !rows.length) return response.status(200).json({ sent: 0 });

  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(rows.map((r) => reminder(r, { from, secret })))
  });
  if (!res.ok) {
    console.error('id-reminder-email resend', res.status, (await res.text()).slice(0, 300));
    await rpc('forum_id_reminder_release', { p_secret: secret, p_users: rows.map((r) => r.user_id) }).catch(() => {});
    return response.status(502).json({ error: 'The email service refused the emails.', status: res.status });
  }
  const out = await res.json().catch(() => null);
  return response.status(200).json({ sent: rows.length, accepted: out?.data?.length ?? null });
}
