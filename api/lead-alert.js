// Instant lead alert. The moment someone leaves their email on a 24/7 Spain tool, Pratik and
// John get an email with everything that person entered.
//
// How it fires: a Postgres trigger on each lead table (notify_lead_alert, using pg_net) POSTs
// { table, id } here right after the insert. This endpoint does not trust that body. It reads
// the leads itself from Supabase with the service key, so a stray call can never invent a lead.
//
// Every call is a sweep: it sends every lead from the last 14 days that has no notified_at yet.
// That makes it self-healing. If one call fails (Resend down, a cold start timing out), the
// next lead's call picks the missed one up. A lead is claimed by setting notified_at before the
// send (only if it is still null), so two calls at once cannot email the same lead twice. If the
// send fails, notified_at is cleared again so the next call retries it.
//
//   POST /api/lead-alert                      called by the database trigger
//   GET  /api/lead-alert?action=health&pass=P env vars, tables, leads waiting
//   GET  /api/lead-alert?action=test&pass=P   emails the latest lead of each table to Pratik
//                                             only, marks nothing as sent
//
// Adding another lead table later: add it to SOURCES below and attach the same trigger to it
// (create trigger ... after insert on public.<table> for each row execute function
// public.notify_lead_alert()) plus a notified_at timestamptz column.

const JOHN = 'john@getbueno.com';
const PRATIK = 'pratik.y.renuse@gmail.com';
const TO = [PRATIK, JOHN];
const TEST_TO = [PRATIK];
const SITE = 'https://www.247spain.es';

const SOURCES = {
  tax_calculator_leads: {
    tool: 'Spanish tax calculator',
    path: '/tax-calculator',
    labels: {
      email: 'Email',
      country_name: 'Country of residence',
      is_eu_eea: 'EU or EEA resident',
      property_use: 'How the property is used',
      cadastral_value: 'Cadastral value',
      rental_income: 'Rental income per year',
      filing_history: 'Filing history',
      years_unfiled: 'Years not filed',
      annual_tax: 'Estimated tax per year',
      total_liability: 'Estimated total owed',
      status: 'Result shown',
      created_at: 'Submitted',
    },
    money: ['cadastral_value', 'rental_income', 'annual_tax', 'total_liability'],
  },
  mortgage_claim_leads: {
    tool: 'mortgage compensation calculator',
    path: '/mortgage-claim',
    labels: {
      email: 'Email',
      mortgage_year: 'Year the mortgage was signed',
      mortgage_value: 'Mortgage amount',
      claims: 'Charges they ticked',
      unsure: 'Not sure which charges they paid',
      estimate_low: 'Estimate, low end',
      estimate_high: 'Estimate, high end',
      estimate_total: 'Estimate shown',
      created_at: 'Submitted',
    },
    money: ['mortgage_value', 'estimate_low', 'estimate_high', 'estimate_total'],
  },
};

// What the stored codes mean, in the words the tools use on screen.
const VALUES = {
  property_use: {
    personal: 'Personal use only, not rented out',
    short_rental: 'Holiday rental',
    long_rental: 'Long-term rental',
    mixed: 'Mixed use, partly lived in and partly rented',
  },
  filing_history: {
    always: 'Has filed every year',
    missed_some: 'Has missed some years',
    never: 'Has never filed',
    unsure: 'Not sure whether it has been filed',
  },
  status: {
    current: 'Up to date',
    at_risk: 'At risk, with one or two years not filed',
    overdue: 'Overdue, with three or more years not filed',
  },
  mortgage_year: {
    '2000_2009': 'Between 2000 and 2009',
    '2010_2015': 'Between 2010 and 2015',
    '2016_2019': 'Between 2016 and 2019',
    '2020_later': '2020 or later',
    none: 'They do not have a Spanish mortgage',
  },
  claims: {
    setup: 'Set-up and arrangement fees',
    floor: 'Floor clause (cláusula suelo) interest',
    insurance: 'Mis-sold single-premium life insurance',
  },
};

// A few sentences on what each tool does, so whoever reads the alert knows where the
// person came from without opening the site.
const ABOUT = {
  tax_calculator_leads:
    'The tax calculator works out the Modelo 210 non-resident tax a foreign owner pays on their Spanish property each year. ' +
    'It asks where they live, how the property is used, its cadastral value, any rental income and whether they have been filing. ' +
    'It then shows the yearly tax and, if they have missed years, an estimate of everything they could owe in total. ' +
    'They had to give their email to see that result.',
  mortgage_claim_leads:
    'The mortgage compensation tool estimates what someone could claim back from the lender on a Spanish mortgage signed between 2000 and 2019. ' +
    'It covers overcharged set-up fees, floor clause interest and mis-sold single-premium life insurance. ' +
    'The figures are estimates based on reported claim outcomes, not a legal review of their contract. ' +
    'They had to give their email to see the estimate.',
};

const has = (v) => v !== null && v !== undefined && v !== '';

// The lead in plain sentences, built only from what they actually gave.
function summary(table, r) {
  const s = [];
  if (table === 'tax_calculator_leads') {
    if (String(r.country || '').startsWith('other')) {
      s.push(r.is_eu_eea === false
        ? 'They live outside the EU and EEA, in a country the tool does not list by name, so the higher non-EU rate applies.'
        : 'They live in an EU or EEA country the tool does not list by name.');
    } else if (has(r.country_name)) {
      const eu = r.is_eu_eea === true ? ', which counts as EU or EEA for Spanish tax' : r.is_eu_eea === false ? ', which is outside the EU and EEA, so the higher non-EU rate applies' : '';
      s.push(`They live in ${r.country_name}${eu}.`);
    }
    const USE = {
      personal: 'They use the property themselves and do not rent it out.',
      short_rental: 'They rent the property out as a holiday rental.',
      long_rental: 'They rent the property out on a long-term let.',
      mixed: 'They use the property themselves for part of the year and rent it out for the rest.',
    };
    if (has(r.property_use)) s.push(USE[r.property_use] || `They described the property use as ${humanise(r.property_use).toLowerCase()}.`);
    const money = [];
    if (has(r.cadastral_value)) money.push(`a cadastral value of ${euro(r.cadastral_value)}`);
    if (has(r.rental_income)) money.push(`rental income of ${euro(r.rental_income)} a year`);
    if (money.length) s.push(`They entered ${money.join(' and ')}.`);
    const FILED = {
      always: 'They said they file every year.',
      missed_some: 'They said they have missed some years of filing.',
      never: 'They said they have never filed.',
      unsure: 'They were not sure whether the tax has been filed.',
    };
    if (has(r.filing_history) && FILED[r.filing_history]) s.push(FILED[r.filing_history]);
    if (has(r.annual_tax)) {
      let t = `The calculator put their tax at ${euro(r.annual_tax)} a year`;
      if (Number(r.years_unfiled) > 0 && has(r.total_liability)) {
        const y = Number(r.years_unfiled);
        t += `, and with ${y} ${y === 1 ? 'year' : 'years'} not filed, about ${euro(r.total_liability)} owed in total`;
      }
      s.push(t + '.');
    } else {
      s.push('The calculator could not put a figure on their tax for this combination, so they saw an explanation instead of a number.');
    }
    if (has(r.status) && VALUES.status[r.status]) s.push(`It showed their status as ${VALUES.status[r.status].toLowerCase()}.`);
  }
  if (table === 'mortgage_claim_leads') {
    const band = VALUES.mortgage_year[r.mortgage_year];
    if (r.mortgage_year === 'none') s.push('They told the tool they do not have a Spanish mortgage.');
    else if (band) s.push(`Their mortgage was signed ${band.charAt(0).toLowerCase() + band.slice(1)}${has(r.mortgage_value) ? `, for ${euro(r.mortgage_value)}` : ''}.`);
    const eligible = !['2020_later', 'none'].includes(r.mortgage_year);
    if (r.unsure && eligible) {
      s.push('They were not sure which charges they paid, so the tool estimated the set-up fees, which nearly every mortgage of that period carried.');
    } else if (has(r.claims) && eligible) {
      const list = String(r.claims).split(',').filter(Boolean).map((c) => (VALUES.claims[c] || humanise(c)).toLowerCase());
      if (list.length) s.push(`They think they paid ${list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list.at(-1) : list[0]}.`);
    }
    if (has(r.estimate_low) && has(r.estimate_high)) {
      s.push(`The tool estimated they could claim back between ${euro(r.estimate_low)} and ${euro(r.estimate_high)}${has(r.estimate_total) ? `, with ${euro(r.estimate_total)} as the middle figure` : ''}.`);
    } else if (r.mortgage_year === '2020_later' || r.mortgage_year === 'none') {
      s.push('That is outside the 2000 to 2019 window the tool covers, so it showed them no estimate.');
    }
  }
  return s.join(' ');
}

const SKIP = new Set(['id', 'notified_at', 'country']);
const WINDOW_DAYS = 14;

// ---------------------------------------------------------------- Supabase REST

function sb() {
  // Same lookup as api/_fb_db.js and api/_social_db.js: production only has VITE_SUPABASE_URL.
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url) throw new Error('Missing env var: SUPABASE_URL (or VITE_SUPABASE_URL)');
  if (!key) throw new Error('Missing env var: SUPABASE_SERVICE_KEY');
  return async (path, { method = 'GET', body, prefer } = {}) => {
    const r = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!r.ok) throw new Error(`Supabase ${r.status} on ${path.split('?')[0]}: ${String(text).slice(0, 300)}`);
    return data;
  };
}

// ---------------------------------------------------------------- email

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const euro = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return String(n);
  return '€' + v.toLocaleString('en-GB', { maximumFractionDigits: 0 });
};

const humanise = (s) => {
  const t = String(s).replace(/[_-]+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
};

function formatValue(col, value, src) {
  if (value === null || value === undefined || value === '') return 'Not given';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (src.money.includes(col)) return euro(value);
  if (col === 'created_at') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString('en-GB', { timeZone: 'Europe/Madrid', dateStyle: 'long', timeStyle: 'short' }) + ' (Spain time)';
    }
  }
  if (col === 'claims') return String(value).split(',').filter(Boolean).map((c) => VALUES.claims[c] || humanise(c)).join(', ') || 'None';
  if (VALUES[col] && VALUES[col][value]) return VALUES[col][value];
  if (typeof value === 'object') return JSON.stringify(value);
  if (col === 'email' || col === 'country') return String(value);
  return humanise(value);
}

function buildEmail(table, row, { test = false } = {}) {
  const src = SOURCES[table];
  // Known columns first in a sensible order, then anything added to the table later, so a
  // new field on the form still reaches the email without touching this file.
  const cols = [
    ...Object.keys(src.labels).filter((c) => c in row),
    ...Object.keys(row).filter((c) => !(c in src.labels) && !SKIP.has(c)),
  ];

  const rows = cols.map((c) => {
    const label = src.labels[c] || humanise(c);
    const raw = formatValue(c, row[c], src);
    const val = c === 'email' && row.email
      ? `<a href="mailto:${esc(row.email)}" style="color:#5B7FCC">${esc(row.email)}</a>`
      : esc(raw);
    return `<tr>
      <td style="padding:8px 12px 8px 0;color:#5a5f70;font-size:13px;vertical-align:top;width:45%">${esc(label)}</td>
      <td style="padding:8px 0;color:#010221;font-size:14px;font-weight:bold;vertical-align:top">${val}</td>
    </tr>`;
  }).join('');

  const when = formatValue('created_at', row.created_at, src).replace(/ \(Spain time\)$/, '');
  const intro = `Someone has just used the ${src.tool} on 247spain.es and left their email to see their result${has(row.created_at) ? `, on ${when} Spain time` : ''}.`;
  const h = (t) => `<p style="margin:20px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5B7FCC;font-weight:bold">${esc(t)}</p>`;
  const para = (t) => `<p style="margin:0;font-size:14px;line-height:1.6;color:#3a3f52">${esc(t)}</p>`;
  const emailBox = row.email
    ? `<div style="margin:0 0 4px;padding:12px 14px;background:#F8F7F4;border:1px solid #E0DFDC;border-radius:10px">
         <span style="font-size:12px;color:#5a5f70">Their email address</span><br>
         <a href="mailto:${esc(row.email)}" style="font-size:16px;font-weight:bold;color:#010221">${esc(row.email)}</a>
       </div>`
    : '';

  const html = `
  <div style="background:#F4F2EE;padding:24px 12px;font-family:Georgia,serif">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #E0DFDC">
      <div style="background:#010221;color:#ffffff;padding:16px 22px;font-size:18px;font-weight:bold">
        24<span style="color:#C9A96E">/</span>7 SPAIN<span style="font-weight:normal;font-size:12px;color:#CBEFFF"> New lead</span>
      </div>
      <div style="padding:22px;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
        ${test ? '<p style="margin:0 0 14px;padding:10px 12px;background:#CBEFFF;border-radius:8px;font-size:13px;color:#010221">This is a test send to Pratik only, using the most recent real lead. Live alerts go to Pratik and John.</p>' : ''}
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#3a3f52">${esc(intro)}</p>
        ${emailBox}
        ${h('Who this person is')}
        ${para(summary(table, row))}
        ${h('About the tool they used')}
        ${para(ABOUT[table] || '')}
        ${h('Everything they entered and saw')}
        <table style="width:100%;border-collapse:collapse;border-top:1px solid #E0DFDC">${rows}</table>
        <p style="margin:18px 0 0;font-size:12px;color:#8a8f9c">Lead number ${esc(row.id)} in ${esc(table)}. Tool page: ${esc(SITE + src.path)}</p>
      </div>
    </div>
  </div>`;

  const subject = `${test ? 'TEST: ' : ''}New lead from the ${src.tool} on 24/7 Spain`;
  return { subject, html };
}

async function sendMail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, error: 'Missing env var: RESEND_API_KEY' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || '24/7 Spain <onboarding@resend.dev>',
        to,
        reply_to: PRATIK,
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

// ---------------------------------------------------------------- actions

async function sweep(db) {
  const since = new Date(Date.now() - WINDOW_DAYS * 864e5).toISOString();
  const results = [];
  for (const table of Object.keys(SOURCES)) {
    const pending = await db(
      `${table}?select=*&notified_at=is.null&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc&limit=25`
    );
    for (const lead of pending || []) {
      // Claim it. Only succeeds if nobody else has, so two calls at once send it once.
      const claimed = await db(`${table}?id=eq.${lead.id}&notified_at=is.null`, {
        method: 'PATCH',
        body: { notified_at: new Date().toISOString() },
        prefer: 'return=representation',
      });
      if (!Array.isArray(claimed) || !claimed.length) continue;

      const { subject, html } = buildEmail(table, lead);
      const sent = await sendMail({ to: TO, subject, html });
      if (!sent.ok) {
        // Release it so the next call tries again.
        await db(`${table}?id=eq.${lead.id}`, { method: 'PATCH', body: { notified_at: null } }).catch(() => {});
      }
      results.push({ table, id: lead.id, ok: sent.ok, ...(sent.ok ? { resend_id: sent.id } : { error: sent.error }) });
    }
  }
  return results;
}

async function health(db) {
  const env = {};
  env.SUPABASE_URL = !!(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
  for (const k of ['SUPABASE_SERVICE_KEY', 'RESEND_API_KEY', 'RESEND_FROM', 'INTERNAL_PASSCODE']) {
    env[k] = !!process.env[k];
  }
  const tables = {};
  for (const table of Object.keys(SOURCES)) {
    try {
      const waiting = await db(`${table}?select=id&notified_at=is.null`);
      const last = await db(`${table}?select=id,created_at,notified_at&order=created_at.desc&limit=1`);
      tables[table] = { ok: true, waiting: (waiting || []).length, latest: (last && last[0]) || null };
    } catch (e) {
      tables[table] = { ok: false, error: String((e && e.message) || e) };
    }
  }
  return { env, tables, recipients: TO };
}

async function test(db) {
  const out = [];
  for (const table of Object.keys(SOURCES)) {
    const last = await db(`${table}?select=*&order=created_at.desc&limit=1`);
    if (!last || !last.length) { out.push({ table, skipped: 'no leads in this table yet' }); continue; }
    const { subject, html } = buildEmail(table, last[0], { test: true });
    const sent = await sendMail({ to: TEST_TO, subject, html });
    out.push({ table, id: last[0].id, ...sent });
  }
  return out;
}

export default async function handler(req, res) {
  try {
    const action = String((req.query && req.query.action) || '').toLowerCase();
    const db = sb();

    if (action === 'health' || action === 'test') {
      const pass = process.env.INTERNAL_PASSCODE;
      if (!pass) return res.status(500).json({ ok: false, error: 'Missing env var: INTERNAL_PASSCODE' });
      if ((req.query && req.query.pass) !== pass) return res.status(401).json({ ok: false, error: 'Wrong or missing passcode.' });
      if (action === 'health') return res.status(200).json({ ok: true, ...(await health(db)) });
      return res.status(200).json({ ok: true, sent: await test(db) });
    }

    // The trigger call, or anything else: run the sweep. Safe to call any number of times.
    const sent = await sweep(db);
    return res.status(200).json({ ok: sent.every((s) => s.ok), sent });
  } catch (e) {
    if (!res.headersSent) return res.status(500).json({ ok: false, error: String((e && e.message) || e), where: 'api/lead-alert.js' });
  }
}
