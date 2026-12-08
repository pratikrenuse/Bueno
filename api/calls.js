// One serverless function for the estate-agent voice agent test page (/internal-calls).
//
//   GET  /api/calls?action=health   checks the env var and that ElevenLabs answers   (passcode)
//   POST /api/calls?action=call     Maria calls the number given                     (passcode)
//
// The passcode is INTERNAL_PASSCODE, sent in the x-passcode header, same as the other
// internal pages. The ElevenLabs key lives only in Vercel as ELEVENLABS_API_KEY.
// Agent and phone-number IDs are not secret, so they are kept here.

const AGENTS = {
  no: { id: 'agent_2701m8yft9wvfa5rf4d46206aw9w', label: 'Norwegian Maria' },
  en: { id: 'agent_3701m8yejha2f2pv9w2ctf897f1m', label: 'English Maria' },
};
const PHONE_NUMBER_ID = 'phnum_5001m8yf8gssev6rjwsbdag9tf8v'; // +44 7915 900106, Twilio
const API = 'https://api.elevenlabs.io/v1/convai';

export const config = { maxDuration: 30 };

function json(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

export function normalisePhone(raw) {
  let s = String(raw || '').trim();
  if (!s) return null;
  s = s.replace(/[\s().\-]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (!/^\+[1-9]\d{7,14}$/.test(s)) return null;
  return s;
}

function action(req) {
  const q = req.query && req.query.action;
  const a = Array.isArray(q) ? q[0] : q;
  if (a) return String(a).toLowerCase();
  const last = String(req.url || '').split('?')[0].replace(/\/+$/, '').split('/').pop();
  return last === 'calls' ? '' : String(last || '').toLowerCase();
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

export default async function handler(req, res) {
  try {
    const pass = process.env.INTERNAL_PASSCODE;
    const key = process.env.ELEVENLABS_API_KEY;
    if (!pass) return json(res, 500, { error: 'INTERNAL_PASSCODE is not set in Vercel.' });
    const given = req.headers['x-passcode'] || (req.query && req.query.pass);
    if (given !== pass) return json(res, 401, { error: 'That passcode was not accepted.' });
    if (!key) return json(res, 500, { error: 'ELEVENLABS_API_KEY is not set in Vercel. Add it and redeploy.' });

    const a = action(req);

    if (a === 'health') {
      const r = await fetch(`${API}/phone-numbers/${PHONE_NUMBER_ID}`, { headers: { 'xi-api-key': key } });
      const text = await r.text();
      let body = {}; try { body = JSON.parse(text); } catch {}
      return json(res, r.ok ? 200 : 502, {
        ok: r.ok,
        elevenlabs_status: r.status,
        phone_number: body.phone_number || null,
        assigned_agent: body.assigned_agent ? body.assigned_agent.agent_name : null,
        error: r.ok ? undefined : (body.detail && (body.detail.message || body.detail)) || text.slice(0, 300),
      });
    }

    if (a === 'call') {
      if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' });
      const b = await readBody(req);
      const to = normalisePhone(b.phone);
      if (!to) return json(res, 400, { error: 'Please enter the number with the country code, for example +47 912 34 567.' });
      const agent = AGENTS[String(b.lang || 'no').toLowerCase()];
      if (!agent) return json(res, 400, { error: 'Pick Norwegian or English.' });

      const r = await fetch(`${API}/twilio/outbound-call`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: agent.id,
          agent_phone_number_id: PHONE_NUMBER_ID,
          to_number: to,
        }),
      });
      const text = await r.text();
      let body = {}; try { body = JSON.parse(text); } catch {}
      if (!r.ok || body.success === false) {
        const msg = (body.detail && (body.detail.message || (typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail))))
          || body.message || text.slice(0, 300) || `ElevenLabs answered ${r.status}.`;
        return json(res, 502, { error: `The call could not be started: ${msg}` });
      }
      return json(res, 200, { ok: true, to, agent: agent.label, conversation_id: body.conversation_id || null });
    }

    return json(res, 404, { error: 'Unknown action.', available: ['health', 'call'] });
  } catch (e) {
    if (!res.headersSent) return json(res, 500, { error: String((e && e.message) || e), where: 'api/calls.js' });
  }
}
