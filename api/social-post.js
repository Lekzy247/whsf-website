// Publishes the next WHSF post (api/_social-posts.js) on the WHSF Facebook Page and its linked Instagram account.
// Vercel Cron calls it on Mondays, Wednesdays and Fridays with "Authorization: Bearer <CRON_SECRET>".
// It does nothing until the owner adds META_ACCESS_TOKEN and META_PAGE_ID in Vercel. whsf_social_claim hands out one
// post per platform per day, so a repeated call never posts twice.
// Meta docs: pages-api/posts (Page photos and feed), instagram-platform/content-publishing (media, media_publish).

import { createHash, timingSafeEqual } from 'node:crypto';
import { POSTS } from './_social-posts.js';

const SUPABASE_URL = 'https://ophymlgqnfilgxsuzcuz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_tA1TRg0XkBKKXZ5UwFbu4Q_qGIST2Xh';
const GRAPH = 'https://graph.facebook.com/v27.0';
const IMAGES = 'https://www.worldhsfoundation.org/assets/social';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Accepts a pasted "ID: 123 456" as 123456. Anything that is not a plain number gives ''.
const pageNumber = (v) => { const n = String(v || '').replace(/^\s*(page\s*)?id\s*[:=]?/i, '').replace(/[\s"'\u200b-\u200f\u202a-\u202e\ufeff]/g, ''); return /^\d+$/.test(n) ? n : ''; };
const digest = (v) => createHash('sha256').update(String(v || '')).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

async function rpc(name, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json().catch(() => null);
}

async function graph(token, path, body) {
  const res = await fetch(`${GRAPH}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const err = new Error(`Meta ${res.status}: ${String(json.error?.message || 'no details').slice(0, 300)}`);
    err.refused = Boolean(json.error) && res.status < 500; // a clear "no": nothing was published
    throw err;
  }
  return json;
}

async function toFacebook(token, page, post, text) {
  const urls = post.images.map((n) => `${IMAGES}/${n}.jpg`);
  if (urls.length === 1) { const r = await graph(token, `${page}/photos`, { url: urls[0], caption: text, alt_text_custom: post.alt }); return r.post_id || r.id; }
  const photos = [];
  for (const url of urls) photos.push((await graph(token, `${page}/photos`, { url, published: false })).id);
  return (await graph(token, `${page}/feed`, { message: text, attached_media: photos.map((id) => ({ media_fbid: id })) })).id;
}

async function ready(token, id) {
  for (let i = 0; i < 15; i += 1) {
    const { status_code: s } = await graph(token, `${id}?fields=status_code`);
    if (s === 'FINISHED') return;
    if (s === 'ERROR' || s === 'EXPIRED') { const e = new Error(`Instagram could not prepare the image (${s})`); e.refused = true; throw e; }
    await sleep(2000);
  }
  const e = new Error('Instagram took too long to prepare the image'); e.refused = true; throw e;
}

async function toInstagram(token, ig, post, text) {
  const urls = post.images.map((n) => `${IMAGES}/${n}.jpg`);
  let container;
  if (urls.length === 1) container = (await graph(token, `${ig}/media`, { image_url: urls[0], caption: text, alt_text: post.alt })).id;
  else {
    const children = [];
    for (const url of urls) children.push((await graph(token, `${ig}/media`, { image_url: url, is_carousel_item: true })).id);
    for (const id of children) await ready(token, id);
    container = (await graph(token, `${ig}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption: text })).id;
  }
  await ready(token, container);
  return (await graph(token, `${ig}/media_publish`, { creation_id: container })).id;
}

// Connection check: POST with "x-whsf-secret". Only reads from Meta, never posts, and never returns a token.
async function check(response) {
  const token = process.env.META_ACCESS_TOKEN;
  const raw = process.env.META_PAGE_ID || '';
  const page = pageNumber(raw);
  if (!token) return response.status(200).json({ connected: false, token: false });
  const out = { pageId: page ? 'ok' : { problem: 'not a number', length: raw.length, looksLikeALink: /https?:|facebook/i.test(raw), looksLikeAKey: /^\s*EAA/.test(raw) } };
  const step = async (name, run) => { try { out[name] = await run(); } catch (err) { out[name] = { error: err.message }; } };
  let account = {};
  await step('pagesTheKeyCanUse', async () => (await graph(token, 'me/accounts?fields=id,name,link,tasks')).data.map(({ id, name, link, tasks }) => ({ id, name, link, tasks, saved: id === page })));
  if (page) await step('page', async () => {
    account = await graph(token, `${page}?fields=name,link,access_token,instagram_business_account{id,username}`);
    return { name: account.name, link: account.link, pageToken: Boolean(account.access_token), instagram: account.instagram_business_account?.username || null };
  });
  await step('key', async () => {
    const { data } = await graph(token, `debug_token?input_token=${encodeURIComponent(token)}`);
    return { valid: data.is_valid, expires: data.expires_at || 'never', scopes: data.scopes };
  });
  const ig = account.instagram_business_account?.id;
  if (ig) await step('instagramPublishing', async () => (await graph(account.access_token || token, `${ig}/content_publishing_limit?fields=quota_usage,config`)).data);
  return response.status(200).json(out);
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  const checkSecret = process.env.OFFICIAL_ALERT_SECRET;
  if (request.method === 'POST' && checkSecret && same(request.headers['x-whsf-secret'], checkSecret)) return check(response);
  const cronSecret = process.env.CRON_SECRET;
  const secret = process.env.JOBS_INGEST_SECRET;
  if (!cronSecret || !secret) return response.status(503).json({ error: 'Not configured.' });
  if (request.headers.authorization !== `Bearer ${cronSecret}`) return response.status(401).json({ error: 'Not allowed.' });
  const userToken = process.env.META_ACCESS_TOKEN;
  const page = pageNumber(process.env.META_PAGE_ID);
  if (!userToken || !page) return response.status(200).json({ skipped: 'Facebook and Instagram are not connected yet.' });

  let account;
  try { account = await graph(userToken, `${page}?fields=access_token,instagram_business_account`); }
  catch (err) { console.error('social-post account', err.message); return response.status(502).json({ error: 'Meta did not accept the connection.' }); }
  const token = account.access_token || userToken;
  const ig = account.instagram_business_account?.id;

  const report = {};
  for (const platform of ig ? ['facebook', 'instagram'] : ['facebook']) {
    let turn;
    try { [turn] = await rpc('whsf_social_claim', { p_secret: secret, p_platform: platform }); }
    catch (err) { console.error('social-post claim', err.message); report[platform] = 'could not read the schedule'; continue; }
    if (!turn) { report[platform] = 'already posted today'; continue; }
    const post = POSTS[turn.turn % POSTS.length];
    const text = post.text.replace('{jobs}', turn.new_jobs >= 10 ? String(turn.new_jobs) : 'More');
    let status = 'posted'; let remote = null; let problem = null;
    try { remote = platform === 'facebook' ? await toFacebook(token, page, post, text) : await toInstagram(token, ig, post, text); }
    catch (err) { status = err.refused ? 'failed' : 'unknown'; problem = err.message; console.error(`social-post ${platform}`, err.message); }
    await rpc('whsf_social_result', { p_secret: secret, p_id: turn.id, p_key: post.key, p_status: status, p_remote: remote, p_error: problem }).catch((e) => console.error('social-post result', e.message));
    report[platform] = `${post.key}: ${status}`;
  }
  if (!ig) report.instagram = 'no Instagram account is linked to this Page';
  console.log('social-post', JSON.stringify(report));
  return response.status(200).json(report);
}
