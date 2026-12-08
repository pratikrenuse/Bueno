// Internal test page for the estate-agent voice agent ("Maria from Bueno").
// No meta.js on purpose, so it never shows as a card on the home page.
// A team member enters the passcode and their own number, picks a language, and Maria
// calls them within a few seconds. The work happens in api/calls.js.
import React, { useState } from 'react';

const S = {
  page: { minHeight: '100vh', background: '#010221', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif', padding: 24 },
  card: { background: '#fff', padding: 32, borderRadius: 12, maxWidth: 520, width: '100%', boxSizing: 'border-box' },
  h: { margin: '0 0 8px', color: '#010221', fontSize: 26, fontWeight: 'normal' },
  p: { margin: '0 0 20px', color: '#333', fontSize: 15, lineHeight: 1.55 },
  label: { display: 'block', margin: '16px 0 6px', color: '#010221', fontSize: 14 },
  input: { width: '100%', padding: 14, fontSize: 17, border: '1px solid #bbb', borderRadius: 8, boxSizing: 'border-box', fontFamily: 'inherit' },
  row: { display: 'flex', gap: 10 },
  choice: (on) => ({ flex: 1, padding: 14, fontSize: 16, borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', border: on ? '2px solid #5B7FCC' : '1px solid #bbb', background: on ? '#CBEFFF' : '#fff', color: '#010221' }),
  btn: (off) => ({ marginTop: 22, width: '100%', minHeight: 54, padding: 16, fontSize: 18, background: off ? '#9aa9cf' : '#5B7FCC', color: '#fff', border: 0, borderRadius: 8, cursor: off ? 'default' : 'pointer', fontFamily: 'inherit' }),
  ok: { margin: '18px 0 0', padding: 14, background: '#eef9f1', border: '1px solid #9fd4ad', borderRadius: 8, color: '#163a20', fontSize: 15, lineHeight: 1.5 },
  err: { margin: '18px 0 0', padding: 14, background: '#fdeeee', border: '1px solid #e3a3a3', borderRadius: 8, color: '#6b1414', fontSize: 15, lineHeight: 1.5 },
  tips: { margin: '22px 0 0', paddingTop: 16, borderTop: '1px solid #eee', color: '#444', fontSize: 14, lineHeight: 1.6 },
};

export default function InternalCalls() {
  const [pass, setPass] = useState('');
  const [phone, setPhone] = useState('');
  const [lang, setLang] = useState('no');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState('');
  const [err, setErr] = useState('');

  const callMe = async () => {
    setBusy(true); setOk(''); setErr('');
    try {
      const r = await fetch('/api/calls?action=call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-passcode': pass },
        body: JSON.stringify({ phone, lang }),
      });
      const text = await r.text();
      let j = {};
      try { j = JSON.parse(text); } catch { throw new Error(`The server answered ${r.status} without a readable message.`); }
      if (!r.ok || !j.ok) throw new Error(j.error || `The server answered ${r.status}.`);
      setOk(`${j.agent} is calling ${j.to} now. Pick up when your phone rings, it can take up to 20 seconds.`);
    } catch (e) {
      setErr(String((e && e.message) || e));
    }
    setBusy(false);
  };

  const off = busy || !pass || !phone;

  return (
    <div style={S.page}>
      <div style={S.card}>
        <h1 style={S.h}>Test Maria, our calling agent</h1>
        <p style={S.p}>
          Maria calls estate agencies to invite them to partner with Bueno. Enter your own number
          and she will call you, so you can hear exactly what an agent hears.
        </p>

        <label style={S.label} htmlFor="pass">Team passcode</label>
        <input id="pass" style={S.input} type="password" value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" />

        <label style={S.label} htmlFor="phone">Your phone number, with country code</label>
        <input id="phone" style={S.input} type="tel" inputMode="tel" placeholder="+47 912 34 567" value={phone} onChange={e => setPhone(e.target.value)} />

        <label style={S.label}>Language</label>
        <div style={S.row}>
          <button type="button" style={S.choice(lang === 'no')} onClick={() => setLang('no')}>Norwegian</button>
          <button type="button" style={S.choice(lang === 'en')} onClick={() => setLang('en')}>English</button>
        </div>

        <button type="button" style={S.btn(off)} disabled={off} onClick={callMe}>
          {busy ? 'Starting the call...' : 'Call me now'}
        </button>

        {ok && <div style={S.ok} role="status">{ok}</div>}
        {err && <div style={S.err} role="alert">{err}</div>}

        <div style={S.tips}>
          When she calls, answer as if you were a busy estate agent. Try saying yes, try
          "we already have a gestor", and try "not interested". The call comes from a UK number,
          +44 7915 900106. Every call is recorded with its transcript so we can improve Maria.
        </div>
      </div>
    </div>
  );
}
