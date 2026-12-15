// The persona profiles' calendar (14 December 2026).
//
// From 16 December 2026 the days alternate:
//   posting day     one profile post on every Instagram, Facebook, X and LinkedIn profile, in
//                   seven languages, plus the day's WhatsApp channel post;
//   engagement day  no new post; engage everywhere, on every channel, as much as possible:
//                   follow, comment, like, reply and share.
// 16 December is a posting day, 17 December an engagement day, and so on. Days before the
// start send nothing. The pattern simply carries on after the first 30 days; when the batch of
// posts runs out, a posting day carries only the WhatsApp post and Pratik is told to ask for more.
//
// Every date here is a calendar day in UTC, which is the day the 07:00 India time email goes out
// (01:30 UTC).

// Moved from 15 to 16 December 2026: the 15 December changes were not deployed in time,
// so nothing went out that day. Posting starts on 16 December and alternates from there.
export const CALENDAR_START = '2026-12-16';
export const PLAN_DAYS = 30;

const DAY = 864e5;
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const daysSinceStart = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${CALENDAR_START}T00:00:00Z`)) / DAY);

// 'before', 'post' or 'engage'.
export function dayType(iso) {
  const n = daysSinceStart(iso);
  if (n < 0) return 'before';
  return n % 2 === 0 ? 'post' : 'engage';
}
export const isPostDay = (iso) => dayType(iso) === 'post';
export const isEngageDay = (iso) => dayType(iso) === 'engage';

// 1 for the first posting (or engagement) day, 2 for the second, and so on.
export const dayNumber = (iso) => Math.floor(daysSinceStart(iso) / 2) + 1;

// The posting day on or after a date (the start, if the date is before it).
export function nextPostDay(iso) {
  let d = iso < CALENDAR_START ? CALENDAR_START : iso;
  while (!isPostDay(d)) d = addDays(d, 1);
  return d;
}

// Every day of the plan, in order: [{ date, type, number }].
export function planDays(from = CALENDAR_START, count = PLAN_DAYS) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const date = addDays(from, i);
    const type = dayType(date);
    out.push({ date, type, number: type === 'before' ? 0 : dayNumber(date) });
  }
  return out;
}
