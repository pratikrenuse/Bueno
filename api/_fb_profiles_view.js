// GET  /api/fb?action=profiles                    the deck's profile posts view
// POST /api/fb?action=profiles { key, action }    park | unpark
//
// Nothing here needs approving (Pratik, 17 November 2026): the posts go out in PROFILE_ORDER,
// one on every posting day (every other day from 15 December 2026, api/_fb_calendar.js).
// Parking one keeps it out of the daily email until it is unparked. The response also carries
// the calendar of the next 30 days, so the deck can show what happens on which day.
import { gate, readBody, personaRows, setPersona, channelSentOn } from './_fb_db.js';
import {
  PROFILE_POSTS, PROFILE_ORDER, LANGS7, LANG_LABEL, PERSONA_BY_LANG, PERSONAS, AVATAR, PROFILES,
  captionFor, xTextFor, videoUrl, posterUrl, profileByKey, PROFILE_LOW,
} from './_fb_profiles.js';

import { addDays, nextPostDay, planDays, isPostDay, CALENDAR_START, PLAN_DAYS } from './_fb_calendar.js';

export default async function handler(req, res) {
  if (!gate(req, res)) return;

  if (req.method === 'POST') {
    const { key, action } = readBody(req);
    if (!profileByKey(key)) return res.status(404).json({ error: 'No such post.' });
    if (!['park', 'unpark'].includes(action)) return res.status(400).json({ error: `Unknown action: ${action}` });
    const rows = await personaRows();
    if (!rows.ok) return res.status(500).json({ error: rows.error });
    const row = rows.data.find(r => r.post_key === key);
    if (row && row.sent_on) return res.status(409).json({ error: 'This one has already gone out.' });
    const p = await setPersona(key, { parked: action === 'park' });
    if (!p.ok) return res.status(500).json({ error: p.error });
    return res.json({ ok: true });
  }

  const rows = await personaRows();
  if (!rows.ok) return res.status(500).json({ error: rows.error });
  const byKey = new Map(rows.data.map(r => [r.post_key, r]));
  const today = new Date().toISOString().slice(0, 10);
  const sentToday = rows.data.some(r => r.sent_on === today && !String(r.post_key).startsWith('engage-'));
  // The morning send is at 01:30 UTC with a catch-up at 12:00 UTC; posts go out on posting days only.
  let next = nextPostDay((!sentToday && new Date().getUTCHours() < 12) ? today : addDays(today, 1));

  const posts = PROFILE_ORDER.map(key => {
    const p = PROFILE_POSTS.find(x => x.key === key);
    const r = byKey.get(key) || {};
    let status = 'waiting';
    let date = null;
    if (r.sent_on) { status = 'sent'; date = r.sent_on; }
    else if (r.parked) status = 'parked';
    else { date = next; next = nextPostDay(addDays(next, 1)); }
    return {
      key, audience: p.audience, facts: p.facts, status, date,
      langs: LANGS7.map(lang => ({
        lang, label: LANG_LABEL[lang], persona: PERSONAS[PERSONA_BY_LANG[lang]],
        video: videoUrl(key, lang), poster: posterUrl(key, lang),
        overlay: p.overlay[lang], caption: captionFor(p, lang), x: xTextFor(p, lang),
      })),
    };
  });

  const waiting = posts.filter(p => p.status === 'waiting').length;

  // The calendar: from the start (or today, once the first 30 days are behind us), 30 days.
  const from = today > addDays(CALENDAR_START, PLAN_DAYS - 1) ? today : CALENDAR_START;
  const byDate = new Map(posts.filter(p => p.date).map(p => [p.date, p]));
  const engaged = new Set(rows.data.filter(r => String(r.post_key).startsWith('engage-') && r.sent_on).map(r => r.sent_on));
  const calendar = planDays(from, PLAN_DAYS).map(d => {
    if (d.type === 'post') {
      const p = byDate.get(d.date);
      return { ...d, post: p ? p.key : null, hook: p ? p.langs[0].overlay[0] : null, status: p ? p.status : (d.date < today ? 'past' : 'no post left') };
    }
    return { ...d, status: engaged.has(d.date) ? 'sent' : (d.date < today ? 'past' : 'waiting') };
  });
  res.json({
    ok: true, today, sent_today: sentToday, channel_sent_today: await channelSentOn(today),
    waiting, low: waiting < PROFILE_LOW, posts, calendar, today_is_post_day: isPostDay(today),
    accounts: LANGS7.map(lang => ({
      lang, label: LANG_LABEL[lang], persona: PERSONAS[PERSONA_BY_LANG[lang]], avatar: AVATAR[lang], ...PROFILES[lang],
    })),
  });
}
