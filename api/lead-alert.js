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
      country: 'Country code',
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
    tool: 'mortgage claim calculator',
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

const SKIP = new Set(['id', 'notified_at']);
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
  if (col === 'claims') return String(value).split(',').filter(Boolean).map(humanise).join(', ') || 'None';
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

  const intro = `Someone has just left their email on the ${src.tool} on 247spain.es. This is everything they entered and what the tool showed them.`;

  const html = `
  <div style="background:#F4F2EE;padding:24px 12px;font-family:Georgia,serif">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #E0DFDC">
      <div style="background:#010221;color:#ffffff;padding:16px 22px;font-size:18px;font-weight:bold">
        24<span style="color:#C9A96E">/</span>7 SPAIN<span style="font-weight:normal;font-size:12px;color:#CBEFFF"> New lead</span>
      </div>
      <div style="padding:22px;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
        ${test ? '<p style="margin:0 0 14px;padding:10px 12px;background:#CBEFFF;border-radius:8px;font-size:13px;color:#010221">This is a test send to Pratik only, using the most recent real lead. Live alerts go to Pratik and John.</p>' : ''}
        <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#3a3f52">${esc(intro)}</p>
        <table style="width:100%;border-collapse:collapse;border-top:1px solid #E0DFDC">${rows}</table>
        <p style="margin:18px 0 0;font-size:12px;color:#8a8f9c">Lead number ${esc(row.id)} in ${esc(table)}. Tool page: ${esc(SITE + src.path)}</p>
      </div>
    </div>
  </div>`;

  const who = row.email || 'no email given';
  const subject = `${test ? 'TEST: ' : ''}New lead from the ${src.tool}: ${who}`;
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
