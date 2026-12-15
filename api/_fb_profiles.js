// Personal profile posts for the Maria Lopez persona accounts (17 November 2026).
//
// WHAT THIS IS
// Pratik runs seven persona profiles on each of four platforms (Instagram, Facebook, LinkedIn,
// X), one profile per language. Every day one post goes out on all of them: a short vertical
// video (a reel) made from the profile's own avatar and one photo of the same persona, with the
// words on screen, plus a caption in that language. Written as a person sharing what she has
// learned living in Spain, never as a business. Topics: foreign owners and estate agents in Spain.
//
// THE RULE THAT MUST NEVER BREAK
// Three personas, never mixed. A language always uses the same persona, the same avatar and the
// same language, every time. PERSONA_BY_LANG and AVATAR below are the only place that decides
// it, the renderer (studio/personas/render_reels.py) reads the same table from
// studio/personas/plan.json, and fb_profiles.test.mjs checks that both agree.
//
// HOW A DAY GOES OUT
// Nothing needs approving. Since 15 December 2026 the days alternate (api/_fb_calendar.js): on a
// posting day the daily task email (api/_fb_dispatch.js) carries the next post in PROFILE_ORDER
// that has not gone out and that Pratik has not parked in the deck, and on the day between it
// carries the engagement tasks instead. The videos are rendered ahead in batches and committed
// under public/persona-reels/<post>/<lang>.mp4. When fewer than PROFILE_LOW posts are left,
// Pratik alone gets a note.
//
// PLATFORMS (14 December 2026)
// Posts go to Instagram, Facebook, X and LinkedIn, plus the WhatsApp channels. Some LinkedIn
// profiles are blocked; the email says to skip a blocked one and post on the rest.

import { DEC2026_POSTS } from './_fb_profiles_december.js';

export const LANGS7 = ['en', 'no', 'sv', 'da', 'de', 'fr', 'nl'];
export const LANG_LABEL = {
  en: 'English', no: 'Norwegian', sv: 'Swedish', da: 'Danish', de: 'German', fr: 'French', nl: 'Dutch',
};

// Persona folders under "Claude outputs/" (INSTAGRAM_PERSONAS.md). Danish uses SD, the same
// woman as Swedish and Dutch (its Instagram picture, DA_hindi.jpg, came from that folder).
export const PERSONAS = {
  NE: 'Maria NE Lopez', SD: 'Maria SD Lopez', FG: 'Maria FG Lopez',
};
export const PERSONA_BY_LANG = {
  en: 'NE', no: 'NE', sv: 'SD', nl: 'SD', da: 'SD', fr: 'FG', de: 'FG',
};

const SITE = 'https://www.247spain.es';
// The profile picture each language uses everywhere, set on all its accounts on 12 and 17 Nov.
export const AVATAR = {
  en: `${SITE}/ig-setup/EN_Spain24x7.jpg`,
  no: `${SITE}/ig-setup/NO_p.jpg`,
  sv: `${SITE}/ig-setup/SV_ibex.jpg`,
  nl: `${SITE}/ig-setup/NL_xyz.jpg`,
  da: `${SITE}/ig-setup/DA_hindi.jpg`,
  fr: `${SITE}/ig-setup/FR_gmp.jpg`,
  de: `${SITE}/ig-setup/DE_pr.jpg`,
};

// The 28 profiles, from Pratik's sheet (17 November 2026). The account numbers differ per
// platform, so everything here is matched by language, never by number.
export const PROFILES = {
  en: {
    instagram: { n: 2, handle: 'maria.lopez.spain', login: 'pratik.be.cc@gmail.com' },
    facebook: { n: 1, name: 'Sandra Ni', login: 'gmp.digimarketing@gmail.com' },
    linkedin: { n: 1, name: 'Maria Lopez', login: 'superkoolpratik@gmail.com' },
    x: { n: 1, handle: 'maverickTom199', login: 'pratik.be.cc@gmail.com' },
  },
  no: {
    instagram: { n: 3, handle: 'maria.lopez.spania', login: 'pratikadsrenuse@gmail.com' },
    facebook: { n: 3, name: 'Sharon Keller', login: 'sharonkeller@growthcake.co' },
    linkedin: { n: 2, name: 'Maria Lopez', login: 'renusepropertyrentals@gmail.com' },
    x: { n: 2, handle: 'GrowthMistakes', login: 'pratik@pratikrenuse.com' },
  },
  sv: {
    instagram: { n: 4, handle: 'maria.lopez.ispanien', login: 'ibexwatch@gmail.com' },
    facebook: { n: 4, name: 'Maria Lopez', login: 'hello@joinnest.io' },
    linkedin: { n: 3, name: 'Maria Lopez', login: 'vitpune1993@gmail.com' },
    x: { n: 3, handle: 'marialopezspain', login: 'maria.buenoteam@gmail.com' },
  },
  da: {
    instagram: { n: 1, handle: 'maria.lopez.spanien', login: 'phone 8767982710', note: 'Until it is renamed it still shows as hindi.quotes.illustrations.' },
    facebook: { n: 2, name: 'Sharon Smith', login: 'sharonsmith5@growthcake.co' },
    linkedin: { n: 4, name: 'Maria Lopez', login: 'joinnestio@gmail.com' },
    x: { n: 4, handle: 'lopezmariaspain', login: 'pratikadsrenuse@gmail.com' },
  },
  de: {
    instagram: { n: 7, handle: 'maria.lopez.inspanien', login: 'pratik@pratikrenuse.com' },
    facebook: { n: 5, name: 'Maria Lopez', login: 'hey@talktous.world' },
    linkedin: { n: 5, name: 'Maria Lopez', login: 'enetordigital@gmail.com' },
    x: { n: 5, handle: 'marialopezsp', login: 'enetordigital@gmail.com' },
  },
  fr: {
    instagram: { n: 6, handle: 'maria.lopez.espange', login: 'gmp.digimarketing@gmail.com' },
    facebook: { n: 7, name: 'Maria Lopez', login: 'pratik.be.cc@gmail.com' },
    linkedin: { n: 6, name: 'Maria Lopez', login: 'maria.buenoteam@gmail.com' },
    x: { n: 6, handle: 'lopezmariasp', login: 'joinnestio@gmail.com' },
  },
  nl: {
    instagram: { n: 5, handle: 'maria.lopez.inspanje', login: 'social@pratikrenuse.com' },
    facebook: { n: 6, name: 'Maria Lopez', login: 'social@pratikrenuse.com' },
    linkedin: { n: 7, name: 'Maria Lopez', login: 'pratik.secure.renuse@gmail.com' },
    x: { n: 7, handle: 'gmp06727323', login: 'gmp.digimarketing@gmail.com' },
  },
};
export const PLATFORMS = [
  { key: 'instagram', label: 'Instagram', how: 'Post the video as a Reel, with the caption.' },
  { key: 'facebook', label: 'Facebook', how: 'Post the video as a Reel on the profile, with the caption.' },
  { key: 'linkedin', label: 'LinkedIn', how: 'Post the video with the caption. Skip the account if it is blocked.' },
  { key: 'x', label: 'X', how: 'Post the video with the short text.' },
];
// The platforms the publisher is sent to (all four since 14 December 2026).
export const ACTIVE_PLATFORMS = PLATFORMS.filter(p => !p.blocked);

export const HASHTAGS = {
  en: '#spain #expatlife #propertyinspain',
  no: '#spania #livetispania #boligispania',
  sv: '#spanien #livetispanien #bostadispanien',
  da: '#spanien #livetispanien #boligispanien',
  de: '#spanien #lebeninspanien #immobilienspanien',
  fr: '#espagne #vieenespagne #immobilierespagne',
  nl: '#spanje #woneninspanje #vastgoedspanje',
};

// The posts that go out now (api/_fb_profiles_december.js, 15 December 2026 to 12 January
// 2027). The first batch, sent in November, is kept in api/_fb_profiles_past.js.
export const PROFILE_POSTS = DEC2026_POSTS;

// The order the posts go out in. A parked post is skipped; nothing waits for it.
export const PROFILE_ORDER = PROFILE_POSTS.map(p => p.key);
export const profileByKey = (key) => PROFILE_POSTS.find(p => p.key === key) || null;
// Pratik is told when the batch is ending, so the next one can be written in time. With one post
// every other day, 2 posts left means about four days.
export const PROFILE_LOW = 2;

// What she copies: the caption with the hashtags under it, and a short text for X, which
// allows only 280 characters on a free account.
export const captionFor = (post, lang) => `${post.caption[lang]}\n\n${HASHTAGS[lang]}`;
export const xTextFor = (post, lang) => post.overlay[lang].join(' ');

const REELS = `${SITE}/persona-reels`;
// REELS_VERSION busts caches when a batch is re-rendered. Bump it with every new render.
export const REELS_VERSION = 5;
export const videoUrl = (key, lang) => `${REELS}/${key}/${lang}.mp4?v=${REELS_VERSION}`;
export const posterUrl = (key, lang) => `${REELS}/${key}/${lang}.jpg?v=${REELS_VERSION}`;

// The next post to go out, given the persona_posts rows: the first in PROFILE_ORDER that has
// not gone out and is not parked. null when the batch has run out.
export function nextProfilePost(rows = []) {
  const byKey = new Map(rows.map(r => [r.post_key, r]));
  for (const key of PROFILE_ORDER) {
    const r = byKey.get(key);
    if (r && (r.sent_on || r.parked)) continue;
    return profileByKey(key);
  }
  return null;
}
export function profilesLeft(rows = []) {
  const byKey = new Map(rows.map(r => [r.post_key, r]));
  return PROFILE_ORDER.filter(k => { const r = byKey.get(k); return !(r && (r.sent_on || r.parked)); }).length;
}
