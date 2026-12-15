// The email that carries an approved post to the person who will publish it.
//
// SEPARATE FROM api/_email.js ON PURPOSE
// The LinkedIn program has its own email module with its own recipients, its own call to
// action and its own per-language copy for five team members. None of that belongs here and
// none of it may leak in either direction, so this file duplicates the small amount of
// plumbing it needs rather than importing any of it. The isolation test enforces that a
// file in this surface imports nothing but its own siblings.
//
// WHO GETS WHAT (Pratik, 17 November 2026, replacing the BCC rule of 15 October)
// Every email that goes to the publisher is addressed To the publisher with Pratik in CC,
// always. The daily task email (persona profile posts and the WhatsApp channels) goes to the
// publisher and Pratik and nobody else. The Facebook group post email, paused since November,
// also has John in BCC, as it always had. The email never names the publisher.
//
// WHAT ONE EMAIL IS
// One post, on one day, in seven languages. Each language has its own Facebook account,
// numbered 1 to 7, and its own short list of groups for that day, and both are printed
// right under that language's text so nothing has to be looked up anywhere else.

// Poornima took over publishing from Himanshu in October 2026. The address is stored lower
// case, because Gmail local parts are case insensitive.
import { TRANSLATION_LANGS, LANG_NAME, LANGS, commentFor } from './_fb_content.js';
import { ACCOUNT, GROUPS, groupsFor, perDay, DAILY_START, MAX_PER_DAY } from './_fb_groups.js';
import { cardFor, isCard } from './_fb_images.js';
import { LANGS7, LANG_LABEL, PROFILES, captionFor, xTextFor, videoUrl, posterUrl } from './_fb_profiles.js';
import { addDays, dayType } from './_fb_calendar.js';
import { CHANNEL_LANGS, CHANNEL_NAME, channelPostFor, agentPostFor, hubPostFor, AGENT_COMMENT, AGENT_GROUPS_PER_DAY } from './_fb_whatsapp.js';

const PUBLISHER = 'poornimanirwal@gmail.com';
const JOHN = 'john@getbueno.com';
const PRATIK = 'pratik.y.renuse@gmail.com';

// Every publisher email: To the publisher, Pratik in CC. John only on the Facebook group posts.
export const SEND_TO = [PUBLISHER];
export const SEND_CC = [PRATIK];
export const SEND_BCC = [JOHN];
// Pratik alone, for the notes that are only for him (queue empty, queue low, trials).
export const PRATIK_ONLY = [PRATIK];
// Who a sent post reached, as recorded on the row.
export const RECIPIENTS = [...SEND_TO, ...SEND_CC, ...SEND_BCC];
// The daily task email: the publisher, with Pratik in CC, and no one else.
export const DAILY_TO = [PUBLISHER];
export const DAILY_CC = [PRATIK];
export const REPLY_TO = PRATIK;

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// The sender. RESEND_FROM is already set in Vercel for the LinkedIn programme and this
// surface reads the same variable, so there is nothing new to configure.
//
// The fallback matters though. Resend's sandbox sender only delivers to the address that
// owns the Resend account, so if RESEND_FROM were ever unset, a send would come back ok
// from the API and the publisher would never receive anything. The deck would say "Sent" and be
// wrong, which is the worst possible failure for a queue like this. usingSandboxSender lets
// the send path say so on the card instead.
const SANDBOX_FROM = '24/7 Spain <onboarding@resend.dev>';

export const senderFrom = () => process.env.RESEND_FROM || SANDBOX_FROM;
export const usingSandboxSender = () => !process.env.RESEND_FROM;

export async function sendMail({ to, cc, bcc, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, error: 'Missing env var: RESEND_API_KEY' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: senderFrom(),
        to,
        ...(cc && cc.length ? { cc } : {}),
        ...(bcc && bcc.length ? { bcc } : {}),
        reply_to: REPLY_TO,
        subject,
        html,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: `Resend ${r.status}: ${JSON.stringify(j).slice(0, 300)}` };
    return { ok: true, id: j.id || null };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/**
 * The text that must be published, which is the edit where there is one.
 * Nothing is appended to it here. What Pratik approved is what gets sent, character for
 * character, because a post that changes after approval is a post nobody reviewed.
 */
export const finalText = (post) => (post.edited_text && post.edited_text.trim())
  ? post.edited_text.trim()
  : (post.post_text || '').trim();

export function subjectFor(post, day) {
  const hook = (finalText(post).split('\n').find(l => l.trim()) || '').trim();
  const short = hook.length > 60 ? `${hook.slice(0, 60).trimEnd()}...` : hook;
  return `${day ? `Day ${day} task. ` : 'Task. '}Publish this Facebook post: ${short}`;
}

// Every language's groups for one day, in the order the email prints them. The dispatcher
// uses this for its dry run, so what it reports is exactly what the email would carry.
export function groupsToday(day) {
  return LANGS.map(lang => ({
    lang, language: LANG_NAME[lang], account: ACCOUNT[lang], groups: groupsFor(lang, day),
  }));
}

const SANS = "-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

const groupList = (lang, day) => {
  const groups = groupsFor(lang, day);
  if (!groups.length) return '';
  return `
        <div style="background:#CBEFFF;border-radius:10px;padding:13px 15px;margin:8px 0 0;
                    font-family:${SANS};font-size:13px;line-height:1.6;color:#010221">
          <b>Account ${esc(String(ACCOUNT[lang]))}. Post in these ${esc(String(groups.length))} groups today, and no others:</b><br>
          ${groups.map((g, i) => `${i + 1}. <a href="${esc(g.url)}" style="color:#010221">${esc(g.name)}</a>`).join('<br>')}
        </div>`;
};

// The image for one language: that language's own card, unless Pratik pasted an image of his
// own in the deck, in which case that one image goes with every language.
const imageFor = (post, lang) => (post.idea_key && (!post.image_url || isCard(post.image_url))
  ? cardFor(post.idea_key, lang)
  : post.image_url || null);

const imageTag = (src, lang) => (src ? `
        <img src="${esc(src)}" alt="" width="576" style="width:100%;max-width:576px;border-radius:10px;display:block;margin:0 0 8px">
        <p style="margin:0 0 8px;font-size:11.5px;color:#7a8194;font-family:${SANS}">
          Attach this image to the ${esc(LANG_NAME[lang])} post. Tap and hold, or right click, to save it.
          <a href="${esc(src)}" style="color:#5B7FCC">Direct link</a>
        </p>` : '');

// Since 15 October 2026 a post carries no link and names no company, so groups that remove
// promotion let it stay. The only invitation is the first comment, posted after the post is up.
// Until the WhatsApp community exists (WHATSAPP_URL empty) the email says to skip it.
const label = (t) => `<p style="margin:12px 0 6px;font-size:12px;font-weight:bold;color:#010221;font-family:${SANS}">${t}</p>`;
const commentBlock = (lang) => {
  const c = commentFor(lang);
  if (!c) {
    return `${label('Then: first comment')}
        <p style="margin:0;font-size:12.5px;color:#7a8194;font-family:${SANS}">Skip this step for now. The WhatsApp community link is not ready yet, and a later task will say when it is.</p>`;
  }
  return `${label('Then add this as the first comment under your post')}
        <div style="background:#FFFFFF;border:1px dashed #5B7FCC;border-radius:10px;padding:12px 14px;
                    font-family:${SANS};font-size:13.5px;line-height:1.55;color:#111;white-space:pre-wrap">${esc(c)}</div>
        <p style="margin:6px 0 0;font-size:11.5px;color:#7a8194;font-family:${SANS}">Skip the comment in any group whose rules say no links, even in comments.</p>`;
};

const block = (n, lang, text, day, image) => `
        <p style="margin:30px 0 8px;font-size:12px;color:#7a8194;font-family:${SANS};
                  text-transform:uppercase;letter-spacing:.06em">${esc(String(n))}. ${esc(LANG_NAME[lang])}, Account ${esc(String(ACCOUNT[lang]))}</p>
        ${imageTag(image, lang)}
        ${label('Post this text exactly as written')}
        <div style="background:#F8F7F4;border:1px solid #E0DFDC;border-radius:10px;padding:16px;
                    font-family:${SANS};font-size:14px;
                    line-height:1.55;color:#111;white-space:pre-wrap">${esc(text)}</div>
        ${commentBlock(lang)}${groupList(lang, day)}`;

// The WhatsApp channel post and the estate agents' group post for today, if there are any
// (api/_fb_whatsapp.js). Shown under the Facebook post in the same daily email.
const pre = (text) => `<div style="background:#F7F7F5;border:1px solid #E0DFDC;border-radius:10px;padding:12px 14px;margin:0 0 12px;
  font-family:${SANS};font-size:13.5px;line-height:1.6;color:#22263a;white-space:pre-wrap">${esc(text)}</div>`;

export function whatsappSection(date = new Date().toISOString().slice(0, 10), fromNews = null) {
  // A hand-written post for the day wins; otherwise the next approved newsletter story.
  // false means the channels already had their post today, so none is shown again.
  const channel = fromNews === false ? null : (channelPostFor(date) || fromNews);
  const agent = agentPostFor(date);
  let out = '';
  if (channel) {
    out += `
        <div style="border-top:3px solid #C9A96E;margin:28px 0 0;padding-top:18px">
          <p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">Also today: post in the WhatsApp channels</p>
          <p style="margin:0 0 14px;font-size:13.5px;line-height:1.6;color:#22263a;font-family:${SANS}">${channel.image
            ? 'Post each language in its own channel: the image first, with the text below it as the caption, exactly as written.'
            : 'Post each text in its own channel, exactly as written.'}</p>
          ${CHANNEL_LANGS.filter(l => channel[l]).map(l => `
          <p style="margin:18px 0 6px;font-size:13px;font-weight:bold;color:#010221;font-family:${SANS}">${esc(CHANNEL_NAME[l])}</p>
          ${channel.image ? `<img src="${esc(channel.image)}" alt="" width="560" style="display:block;width:100%;max-width:560px;height:auto;border-radius:10px;margin:0 0 6px">
          <p style="margin:0 0 8px;font-size:12px;font-family:${SANS}"><a href="${esc(channel.image)}" style="color:#5B7FCC">Download the image</a></p>` : ''}
          ${pre(channel[l])}`).join('')}
        </div>`;
  }
  const hub = hubPostFor(date);
  if (hub) {
    out += `
        <div style="border-top:3px solid #C9A96E;margin:28px 0 0;padding-top:18px">
          <p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">Also today: post in the estate agents' WhatsApp group</p>
          <p style="margin:0 0 14px;font-size:13.5px;line-height:1.6;color:#22263a;font-family:${SANS}">Post this in the Agents' WhatsApp Hub, exactly as written. If an agent asks a question in the group, send it to me and I will give you the reply.</p>
          ${pre(hub)}
        </div>`;
  }
  out += `
        <div style="border-top:3px solid #C9A96E;margin:28px 0 0;padding-top:18px">
          <p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">Also today: find more estate agents' groups</p>
          <p style="margin:0 0 14px;font-size:13.5px;line-height:1.6;color:#22263a;font-family:${SANS}">Find at least three more Facebook groups where estate agents in Spain are active. Add each one to your tracking sheet with its name, link, number of members, language and whether it allows posts, ask to join it from the accounts, and list the new groups in your reply to this email.</p>
        </div>`;
  if (agent) {
    out += `
        <div style="border-top:3px solid #C9A96E;margin:28px 0 0;padding-top:18px">
          <p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">Also today: the estate agents' groups</p>
          <ol style="margin:0 0 14px;padding-left:20px;font-family:${SANS};font-size:13.5px;line-height:1.6;color:#22263a">
            <li>Post the text below, in English, in ${esc(String(AGENT_GROUPS_PER_DAY))} of the estate agents' Facebook groups you have joined, each from a different account. Use groups you did not post in yesterday.</li>
            <li>Straight after posting, add the comment below under your own post.</li>
            <li>In your other posts today, in the Facebook groups and the WhatsApp channels, add the same comment wherever estate agents are likely to see it.</li>
            <li>Note each post and its link in your tracking sheet.</li>
          </ol>
          <p style="margin:0 0 6px;font-size:13px;font-weight:bold;color:#010221;font-family:${SANS}">The post</p>
          ${pre(agent)}
          <p style="margin:0 0 6px;font-size:13px;font-weight:bold;color:#010221;font-family:${SANS}">The comment</p>
          ${pre(AGENT_COMMENT)}
        </div>`;
  }
  return out;
}

/**
 * The whole envelope: the English post and its six translations, one image, and under each
 * language the account that posts it and the groups it goes into that day.
 *
 * WHY ALL SEVEN ARE IN ONE EMAIL
 * They are one post. Sending seven emails would mean seven things to keep straight, seven
 * subject lines that look almost identical in an inbox, and a real chance of the German
 * going into a Swedish group. One email, seven clearly labelled blocks, one image at the top.
 */
export function bodyFor(post, day = 1, { trial = false, channel = null } = {}) {
  const english = finalText(post);
  const instruction = (post.note || '').trim();
  const translations = post.translations || {};
  const available = TRANSLATION_LANGS.filter(l => translations[l] && String(translations[l]).trim());

  return `
  <div style="background:#F4F2EE;padding:24px 12px;font-family:Georgia,serif">
    <div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #E0DFDC">
      <div style="background:#010221;color:#ffffff;padding:16px 22px;font-size:18px;font-weight:bold">
        24<span style="color:#C9A96E">/</span>7 SPAIN<span style="font-weight:normal;font-size:12px;color:#CBEFFF"> &nbsp;Facebook post, day ${esc(String(day))}</span>
      </div>
      <div style="padding:22px">
        ${trial ? trialBanner() : ''}
        <p style="margin:0 0 6px;font-size:15px;color:#010221">Hi,</p>
        <p style="margin:0 0 10px;font-size:15px;font-weight:bold;color:#010221">Task for day ${esc(String(day))}: publish one post in ${esc(String(available.length + 1))} languages</p>
        <ol style="margin:0 0 16px;padding-left:20px;font-family:${SANS};font-size:13.5px;line-height:1.6;color:#22263a">
          <li>Before posting, spend about ten minutes on each account using Facebook normally. Reply to comments and messages, and like or comment on a few posts in the groups.</li>
          <li>For each language below, log in to the account shown for that language and use no other account.</li>
          <li>Post the text exactly as written, with that language's image attached. Do not add, remove or change any words, and do not add hashtags, emojis or links.</li>
          <li>Post it in every group listed under that language, and in no other group.</li>
          <li>Keep asking to join any group that has not accepted the account yet.</li>
        </ol>

        ${instruction ? `
        <div style="background:#FBF5E7;border-radius:10px;padding:13px 15px;margin:0 0 16px;
                    font-family:${SANS};font-size:13px;color:#010221">
          <b>From Pratik</b><br>${esc(instruction)}
        </div>` : ''}

        ${block(1, 'en', english, day, imageFor(post, 'en'))}
        ${available.map((lang, i) =>
          block(i + 2, lang, String(translations[lang]).trim(), day, imageFor(post, lang))
        ).join('')}

        ${whatsappSection(undefined, channel)}

        <p style="margin:28px 0 8px;font-size:15px;font-weight:bold;color:#010221">When every language is posted</p>
        <ol style="margin:0;padding-left:20px;font-family:${SANS};font-size:13.5px;line-height:1.6;color:#22263a">
          <li>Fill in the rows for day ${esc(String(day))} in the Daily plan sheet, with the link to each post.</li>
          <li>Set each row's status to Live, Waiting for admin or Removed. If a group holds the post for approval, write Waiting for admin and move on to the next group.</li>
          <li>If a post is removed or an admin writes to the account, do not post in that group again, and report it in your reply.</li>
          <li>Reply to this email with one line saying the task is done, and list anything that failed. Send any question as a reply to this email too.</li>
        </ol>
      </div>
    </div>
  </div>`;
}

/**
 * Send one post as the given day. Returns { ok, id, warning } or { ok: false, error }.
 * A warning is a send that the API accepted but that may not have reached anyone.
 */
export async function sendPost(post, day = 1, { channel = null } = {}) {
  const result = await sendMail({
    to: SEND_TO,
    cc: SEND_CC,
    bcc: SEND_BCC,
    subject: subjectFor(post, day),
    html: bodyFor(post, day, { channel }),
  });
  if (result.ok && usingSandboxSender()) {
    return {
      ...result,
      warning: 'RESEND_FROM is not set in Vercel, so this went out from the Resend sandbox sender, '
        + 'which only delivers to the address that owns the Resend account. '
        + `${[...SEND_TO, ...SEND_BCC].join(', ')} will not have received it.`,
    };
  }
  return result;
}

// ---------------------------------------------------------------------------
// The daily task email (17 November 2026): today's persona profile post on the 28 Maria
// Lopez profiles, and today's WhatsApp channel post. It goes out every day by itself, with no
// approval, To the publisher with Pratik in CC and nobody else.
// ---------------------------------------------------------------------------

const box = (label, text) => `
          <p style="margin:12px 0 4px;font-size:12px;font-weight:bold;color:#55596b;font-family:${SANS};text-transform:uppercase;letter-spacing:.04em">${esc(label)}</p>
          ${pre(text)}`;

function accountRows(lang) {
  const a = PROFILES[lang];
  const row = (label, who, login, note) => `<tr>
            <td style="padding:5px 10px 5px 0;font-family:${SANS};font-size:13px;color:#010221;font-weight:bold;white-space:nowrap;vertical-align:top">${esc(label)}</td>
            <td style="padding:5px 0;font-family:${SANS};font-size:13px;color:#22263a">${esc(who)}<br><span style="color:#55596b">Log in with ${esc(login)}</span>${note ? `<br><span style="color:#8a6d1f">${esc(note)}</span>` : ''}</td></tr>`;
  return `<table cellpadding="0" cellspacing="0" style="margin:6px 0 0">
          ${row(`Instagram ${a.instagram.n}`, `@${a.instagram.handle}`, a.instagram.login, a.instagram.note)}
          ${row(`Facebook ${a.facebook.n}`, a.facebook.name, a.facebook.login)}
          ${row(`X ${a.x.n}`, `@${a.x.handle}`, a.x.login)}
          ${row(`LinkedIn ${a.linkedin.n}`, a.linkedin.name, a.linkedin.login, 'If this account is blocked, skip it.')}
        </table>`;
}

export function profileSection(post) {
  if (!post) return '';
  return `
        <div style="border-top:3px solid #C9A96E;margin:8px 0 0;padding-top:18px">
          <p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">Today: post on the Maria Lopez profiles</p>
          <ol style="margin:0 0 14px;padding-left:20px;font-family:${SANS};font-size:13.5px;line-height:1.6;color:#22263a">
            <li>Each language below has its own video and its own accounts on Instagram, Facebook, X and LinkedIn. Use only the accounts listed under that language, and never post one language's video from another language's account. If a LinkedIn account is blocked, skip it and post on the others.</li>
            <li>Before posting, spend a few minutes on each account using it normally: like and comment on a few posts.</li>
            <li>Download the video. On Instagram and Facebook post it as a Reel with the caption. On LinkedIn post the video with the caption. On X post the video with the short text.</li>
            <li>Copy the text exactly as written. Do not add links, emojis or extra hashtags, and do not change any words.</li>
            <li>Add the link to each post in your tracking sheet.</li>
          </ol>
          ${LANGS7.map(lang => `
          <div style="border:1px solid #E0DFDC;border-radius:12px;padding:14px;margin:0 0 16px">
            <p style="margin:0 0 10px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">${esc(LANG_LABEL[lang])}</p>
            <table cellpadding="0" cellspacing="0" width="100%"><tr>
              <td width="150" style="vertical-align:top;padding-right:14px">
                <a href="${esc(videoUrl(post.key, lang))}"><img src="${esc(posterUrl(post.key, lang))}" alt="" width="140" style="display:block;width:140px;height:auto;border-radius:8px"></a>
                <p style="margin:6px 0 0;font-size:12.5px;font-family:${SANS}"><a href="${esc(videoUrl(post.key, lang))}" style="color:#5B7FCC">Download the video</a></p>
              </td>
              <td style="vertical-align:top">${accountRows(lang)}</td>
            </tr></table>
            ${box('Caption for Instagram, Facebook and LinkedIn', captionFor(post, lang))}
            ${box('Short text for X', xTextFor(post, lang))}
          </div>`).join('')}
        </div>`;
}

// The engagement day (14 December 2026): no new post. Pratik's words: no list of what to do,
// just engage everywhere, on every channel, as much as possible. The accounts are listed so
// nothing has to be looked up.
export function engageSection(date, { number = 1, previous = null } = {}) {
  return `
        <div style="border-top:3px solid #C9A96E;margin:8px 0 0;padding-top:18px">
          <p style="margin:0 0 6px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">Today: engagement day, no new post</p>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:#22263a;font-family:${SANS}">Engage everywhere, on every channel: Instagram, Facebook, X and LinkedIn, on all the accounts below. Follow, comment, like, reply and share, as much as possible.</p>
          ${LANGS7.map(lang => `
          <div style="border:1px solid #E0DFDC;border-radius:12px;padding:14px;margin:0 0 16px">
            <p style="margin:0 0 8px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">${esc(LANG_LABEL[lang])}</p>
            ${accountRows(lang)}
          </div>`).join('')}
        </div>`;
}

const whenOf = (date) => {
  const d = new Date(`${date}T12:00:00Z`);
  return `${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
};

// One line at the end saying what tomorrow is, so the rhythm is always clear.
function tomorrowLine(date) {
  const t = dayType(addDays(date, 1));
  if (t === 'engage') return 'Tomorrow is an engagement day: no new post, engage everywhere as much as possible.';
  if (t === 'post') return 'Tomorrow is a posting day: a new post goes on every profile.';
  return '';
}

export function dailyTasksBody(date, { channel = null, profile = null, engage = null } = {}) {
  const parts = [profile ? 'the profile posts' : null, engage ? 'engagement on the profiles' : null,
    channel ? 'the WhatsApp channels' : null].filter(Boolean);
  const next = tomorrowLine(date);
  return `
  <div style="background:#F4F2EE;padding:24px 12px;font-family:Georgia,serif">
    <div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #E0DFDC">
      <div style="background:#010221;color:#ffffff;padding:16px 22px;font-size:18px;font-weight:bold">
        24<span style="color:#C9A96E">/</span>7 SPAIN<span style="font-weight:normal;font-size:12px;color:#CBEFFF"> &nbsp;Today's tasks, ${esc(whenOf(date))}</span>
      </div>
      <div style="padding:22px">
        <p style="margin:0 0 6px;font-size:15px;color:#010221">Hi,</p>
        <p style="margin:0 0 4px;font-size:14px;line-height:1.6;color:#22263a;font-family:${SANS}">Your tasks for today are below: ${esc(parts.join(' and '))}.</p>
        ${profileSection(profile)}
        ${engage ? engageSection(date, engage) : ''}
        ${channel ? whatsappSection(date, channel).split('Also today: ').join('Today: ') : ''}
        <p style="margin:28px 0 8px;font-size:15px;font-weight:bold;color:#010221">When it is all done</p>
        <p style="margin:0;font-size:13.5px;line-height:1.6;color:#22263a;font-family:${SANS}">Reply to this email with one line saying the tasks are done, and list anything that failed. Send any question as a reply to this email too.</p>
        ${next ? `<p style="margin:16px 0 0;font-size:13.5px;line-height:1.6;color:#55596b;font-family:${SANS}">${esc(next)}</p>` : ''}
      </div>
    </div>
  </div>`;
}

export function dailyTasksSubject(date, { channel = null, profile = null, engage = null } = {}) {
  if (engage && !profile) return `Today's tasks: engagement day on the profiles (${whenOf(date)})`;
  const what = [profile ? 'profile posts' : null, channel ? 'WhatsApp channels' : null].filter(Boolean).join(' and ');
  return `Today's tasks: ${what} (${whenOf(date)})`;
}

export async function sendDailyTasks(date, { channel = null, profile = null, engage = null } = {}) {
  return sendMail({
    to: DAILY_TO,
    cc: DAILY_CC,
    subject: dailyTasksSubject(date, { channel, profile, engage }),
    html: dailyTasksBody(date, { channel, profile, engage }),
  });
}

// Pratik alone, when the rendered batch of profile posts is running out.
export async function sendProfilesLow(left) {
  return sendMail({
    to: PRATIK_ONLY,
    subject: left === 0 ? 'Profile posts: the batch has run out' : `Profile posts: only ${left} day${left === 1 ? '' : 's'} left`,
    html: `<div style="font-family:${SANS};font-size:14px;line-height:1.6;color:#010221"><p>Hi Pratik,</p>
      <p>${left === 0 ? 'Every profile post in the current batch has gone out, so the next posting day has no profile post in the daily email.'
        : `Only ${esc(String(left))} profile post${left === 1 ? ' is' : 's are'} left in the current batch, and one goes out every other day.`}
      Ask Claude for the next batch of Maria Lopez reels.</p>
      <p>See what is lined up: <a href="https://www.247spain.es/internal-poornima" style="color:#5B7FCC">https://www.247spain.es/internal-poornima</a></p></div>`,
  });
}

/**
 * The note Pratik gets on a day when there was nothing approved to send. It goes to him
 * alone. The publisher hears nothing, because there is nothing for her to do.
 */
export async function sendQueueEmpty(day) {
  return sendMail({
    to: PRATIK_ONLY,
    subject: 'No Facebook post went out today: nothing is approved',
    html: `<div style="font-family:${SANS};font-size:14px;line-height:1.6;color:#010221">
      <p>Hi Pratik,</p>
      <p>Today would have been day ${esc(String(day))} of the Facebook group posts, but there is no
      approved post left in the queue, so nothing was sent.</p>
      <p>Approve a few more in the deck and tomorrow's send will pick up from there:
      <a href="https://www.247spain.es/internal-poornima" style="color:#5B7FCC">https://www.247spain.es/internal-poornima</a></p>
    </div>`,
  });
}

/**
 * The early warning. When fewer than LOW_QUEUE_DAYS approved posts are left after a send,
 * Pratik gets a note so the queue never runs dry without notice. It goes to him alone, at
 * most once a day, because the daily send is the only thing that calls it.
 */
export const LOW_QUEUE_DAYS = 5;

export async function sendQueueLow(left) {
  const days = left === 1 ? '1 more day' : `${left} more days`;
  return sendMail({
    to: PRATIK_ONLY,
    subject: left === 0
      ? 'Facebook posts: the queue is now empty, approve more'
      : `Facebook posts: only ${days} of content left, approve more`,
    html: `<div style="font-family:${SANS};font-size:14px;line-height:1.6;color:#010221">
      <p>Hi Pratik,</p>
      <p>Today's Facebook post went out. ${left === 0
        ? 'That was the last approved post, so nothing is lined up for tomorrow.'
        : `There ${left === 1 ? 'is' : 'are'} only ${esc(String(left))} approved post${left === 1 ? '' : 's'} left, which covers ${esc(days)}.`}</p>
      <p>Approve more in the deck so the daily posts keep going:
      <a href="https://www.247spain.es/internal-poornima" style="color:#5B7FCC">https://www.247spain.es/internal-poornima</a></p>
    </div>`,
  });
}

// ---------------------------------------------------------------------------
// The instructions email, and the trial copies Pratik sends himself first.
// ---------------------------------------------------------------------------

const trialBanner = () => `
        <div style="background:#FBF5E7;border:1px solid #C9A96E;border-radius:10px;padding:12px 14px;margin:0 0 18px;
                    font-family:${SANS};font-size:13px;color:#010221">
          <b>Trial copy for Pratik.</b> This is exactly what the publisher will receive. Nobody else
          has been sent this one, and nothing has been marked as sent.
        </div>`;

const P = (html) => `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#22263a;font-family:${SANS}">${html}</p>`;
const H = (text) => `<p style="margin:24px 0 8px;font-size:15px;font-weight:bold;color:#010221;font-family:${SANS}">${esc(text)}</p>`;

export const INTRO_SUBJECT = 'How the daily Facebook group posts will work';

// The day-by-day plan in the instructions, from 9 to 31 October 2026. The first three days
// are for joining groups and getting the accounts going; posting starts on DAILY_START with
// one group per language, then two, then three, then one more a day up to ten. Worked out from DAILY_START, so moving that
// date moves the plan with it.
const PLAN_FROM = '2026-10-09';
const PLAN_TO = '2026-10-31';
const DAY_MS = 24 * 3600 * 1000;
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function planDays() {
  const start = Date.parse(`${DAILY_START}T00:00:00Z`);
  const out = [];
  for (let t = Date.parse(`${PLAN_FROM}T00:00:00Z`); t <= Date.parse(`${PLAN_TO}T00:00:00Z`); t += DAY_MS) {
    const d = new Date(t);
    const label = `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
    const n = Math.round((t - start) / DAY_MS) + 1;
    let task;
    if (n === -2) task = 'No posting today. Log in to each account in its own browser profile and make sure each one has a profile photo and a short About section. Then, on each account, ask to join the first half of its groups.';
    else if (n === -1) task = 'No posting today. On each account, ask to join the rest of its groups, and answer any questions the groups ask. Spend ten minutes on each account using Facebook normally.';
    else if (n === 0) task = 'No posting today. Check which groups have accepted each account and ask again where they have not. Spend ten minutes on each account reading, liking and commenting in the groups.';
    else {
      const counts = LANGS.map(l => perDay(l, n));
      const top = Math.max(...counts);
      const groups = `${counts.every(c => c === top) ? '' : 'up to '}${top} group${top === 1 ? '' : 's'}`;
      task = `The day ${n} email arrives. Post each language from its own account in ${groups}, as the email lists. Spend ten minutes on each account first, and keep asking to join any group that has not accepted you.`;
      if (d.getUTCDay() === 0) task += ' As it is Sunday, please also send me a short note on the week: what went up, what is waiting for an admin, and anything that was removed.';
    }
    out.push({ date: d.toISOString().slice(0, 10), label, day: n >= 1 ? n : null, task });
  }
  return out;
}

const planTable = () => `<table style="border-collapse:collapse;font-family:${SANS};font-size:13px;line-height:1.5;color:#22263a;margin:0 0 6px;width:100%">
          ${planDays().map(p => `<tr>
            <td style="padding:7px 10px;border-bottom:1px solid #E0DFDC;vertical-align:top;white-space:nowrap;font-weight:bold">${esc(p.label)}</td>
            <td style="padding:7px 10px;border-bottom:1px solid #E0DFDC;vertical-align:top">${esc(p.task)}</td>
          </tr>`).join('')}
        </table>`;

/**
 * The first email Poornima gets: what happens every day, which account posts in which
 * language, the full list of groups each account should join, and what to do when a group
 * holds or removes a post. Written the way Pratik would say it, not as a manual.
 */
export function introBody({ trial = false } = {}) {
  const accounts = LANGS.map(l => `<tr>
          <td style="padding:6px 10px;border-bottom:1px solid #E0DFDC;font-weight:bold">Account ${esc(String(ACCOUNT[l]))}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #E0DFDC">${esc(LANG_NAME[l])}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #E0DFDC">${esc(String((GROUPS[l] || []).length))} groups</td>
        </tr>`).join('');

  const lists = LANGS.map(l => `
        <p style="margin:18px 0 6px;font-size:13px;font-weight:bold;color:#010221;font-family:${SANS}">
          Account ${esc(String(ACCOUNT[l]))}, ${esc(LANG_NAME[l])} groups</p>
        <div style="font-family:${SANS};font-size:13px;line-height:1.7;color:#22263a">
          ${(GROUPS[l] || []).map(([name, url], i) => `${i + 1}. <a href="${esc(url)}" style="color:#5B7FCC">${esc(name)}</a>`).join('<br>')}
        </div>`).join('');

  return `
  <div style="background:#F4F2EE;padding:24px 12px;font-family:Georgia,serif">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #E0DFDC">
      <div style="background:#010221;color:#ffffff;padding:16px 22px;font-size:18px;font-weight:bold">
        24<span style="color:#C9A96E">/</span>7 SPAIN<span style="font-weight:normal;font-size:12px;color:#CBEFFF"> &nbsp;Facebook group posts</span>
      </div>
      <div style="padding:22px">
        ${trial ? trialBanner() : ''}
        ${P('Hi,')}
        ${P('From now on you will be posting for 24/7 Spain and Bueno in Facebook groups. Before the first post reaches you, I want to explain how it works, step by step, so nothing in the daily emails is a surprise.')}

        ${H('How it works')}
        ${P('Every morning, from Monday 12 October, you will get one email from me. It holds one post, written out in seven languages: English, Norwegian, Swedish, Danish, German, French and Dutch. Each language has its own image with the text in that language.')}
        ${P(`Under each language you will see which account to post it from and the groups it goes into that day, as links. The first day is one group per language, the second day is two, then three. From the sixth day it grows by one group a day, up to ${esc(String(MAX_PER_DAY))} per language.`)}

        ${H('Your seven accounts')}
        ${P('Each of your seven Facebook accounts looks after one language, and only posts in that language. They are called Account 1 to Account 7.')}
        <table style="border-collapse:collapse;font-family:${SANS};font-size:13px;color:#22263a;margin:0 0 6px">${accounts}</table>
        ${P('Please log in to each account in its own browser, or its own browser profile, so you always know which account you are in.')}

        ${H('Your plan, day by day')}
        ${planTable()}

        ${H('Keeping the accounts healthy')}
        ${P('New accounts that only ever post links get restricted quickly, so please use each account the way a person would. Every day, spend about ten minutes on each one: read the groups it has joined, like and comment on a few posts where you have something useful to say, and reply to comments and messages. If you have a real conversation with someone in a group, it is fine to send them a friend request. Please do not send friend requests to random strangers, because that is exactly what Facebook treats as spam.')}
        ${P('Some groups ask a few questions before they let you in. Answer them honestly. Some take a day or two to accept you. Keep asking each day until they do.')}
        ${P('The Dutch groups on Account 7 have not all been checked yet. Before joining one, open it and make sure it is active and about living in Spain. If it is not, skip it and tell me.')}

        ${H('Each posting day')}
        ${P('1. Open the day\'s email.<br>2. For each language, log in to the account named for it.<br>3. Open each group link, paste the text exactly as it is, and add that language\'s image.<br>4. Note what happened in the Excel sheet I am sharing with you, and paste the link to each post.')}
        ${P('Please do not change the wording, and do not add hashtags, emojis or links to the post itself.')}
        ${P('If a group holds the post for an admin to approve, write "Waiting for admin" and move on. If a post is removed, or an admin writes to you, do not post in that group again and let me know. If someone asks a question under a post, send it to me and I will give you the reply.')}

        ${H('Reddit and forums')}
        ${P('There are also some Reddit communities and forums we will use later. Please do not post there yet. I will tell you when, and how.')}

        ${P('If anything is unclear, just reply to this email and ask. Thank you.')}
        ${P('Pratik')}

        ${H('The groups for each account')}
        ${lists}
      </div>
    </div>
  </div>`;
}

/** The instructions email: To the publisher, Pratik in CC, John in BCC. */
export async function sendIntro() {
  const result = await sendMail({ to: SEND_TO, cc: SEND_CC, bcc: SEND_BCC, subject: INTRO_SUBJECT, html: introBody() });
  if (result.ok && usingSandboxSender()) {
    return { ...result, warning: `RESEND_FROM is not set in Vercel, so ${[...SEND_TO, ...SEND_BCC].join(', ')} will not have received the instructions.` };
  }
  return result;
}

/**
 * The trial: the instructions email and one day's post, both to Pratik alone and both marked
 * as a trial at the top. Nothing is recorded anywhere.
 */
export async function sendTrial(post, day) {
  const to = PRATIK_ONLY;
  const a = await sendMail({ to, subject: `Trial: ${INTRO_SUBJECT}`, html: introBody({ trial: true }) });
  if (!a.ok) return { ...a, to };
  const b = await sendMail({ to, subject: `Trial: ${subjectFor(post, day)}`, html: bodyFor(post, day, { trial: true }) });
  if (!b.ok) return { ...b, to };
  return {
    ok: true, to,
    warning: usingSandboxSender() ? 'RESEND_FROM is not set in Vercel, so the trial went out from the Resend sandbox sender.' : null,
  };
}
