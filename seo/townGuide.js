// Written guidance for the town and category directory pages, so the page says something useful
// in its own HTML.
//
// WHY THIS EXISTS
// The listings on a town page load in the browser from /api/directory (Google's terms keep
// Places content out of static files, see seo/prerender.mjs). Google runs that JavaScript;
// the AI crawlers (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot) do not. To them, 21,000
// of the site's 23,000 URLs were a heading and a method note. This adds what a reader needs
// before hiring anyone, taken only from text the site already publishes and has checked:
//   trades: the quote checks from the contractor-check tool, chosen per trade
//   pros:   when you need one, what it costs, what to ask (the professionals page copy)
//   both:   two verified answers that fit the category, with their link to the sources
// The answers rotate by town, so neighbouring towns do not carry the same pair.
//
// It is rendered inside the .tool-faq section of the static block, which SiteFooter shows to
// visitors as well (seo/toolFaq.js), so crawlers and people read the same thing.

import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import CHECKER from '../contractor-check/copy.js';
import { ANSWERS } from '../answers/answers.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = {};
for (const l of ['en', 'no', 'sv', 'de', 'fr', 'nl']) {
  DIR[l] = JSON.parse(readFileSync(join(ROOT, `${l}.json`), 'utf8')).calc_directory;
}

// Which quote checks matter for which trade. Order is the order a reader meets them.
const TRADE_CHECKS = {
  plumber:     ['written', 'iva', 'registered', 'insurance', 'deposit', 'cash', 'bank'],
  electrician: ['written', 'iva', 'registered', 'insurance', 'deposit', 'cash', 'bank'],
  locksmith:   ['written', 'iva', 'registered', 'cash', 'bank'],
  aircon:      ['written', 'itemised', 'iva', 'registered', 'insurance', 'deposit', 'cash'],
  pool:        ['written', 'iva', 'registered', 'insurance', 'cash', 'bank'],
  builder:     ['written', 'itemised', 'iva', 'fixed', 'registered', 'insurance', 'licence', 'deposit', 'dates', 'cash', 'bank'],
};

// Which answers fit which category. Chosen by hand, so a plumber page never carries a visa
// question. A slug that stops existing fails the build rather than vanishing quietly.
const POOL = {
  plumber: ['who-pays-for-storm-damage-in-spain', 'does-the-consorcio-pay-for-rain-or-a-roof-leak', 'time-limit-to-claim-damage-from-a-neighbour-spain', 'community-works-without-a-vote-spain', 'hidden-defects-after-buying-a-spanish-property', 'new-build-guarantees-in-spain', 'insurer-refused-claim-complaint-route-spain'],
  electrician: ['electric-car-charger-in-a-spanish-community-garage', 'community-works-without-a-vote-spain', 'energy-certificate-for-a-spanish-property', 'new-build-guarantees-in-spain', 'hidden-defects-after-buying-a-spanish-property', 'do-i-have-to-tell-the-catastro-about-building-work'],
  locksmith: ['is-squatting-a-crime-in-spain', 'is-a-spanish-second-home-a-morada', 'company-owned-property-squatters-express-eviction', 'can-someone-acquire-my-spanish-property-by-possession', 'empty-home-ibi-surcharge-spain'],
  aircon: ['can-i-change-the-facade-of-my-spanish-flat', 'community-works-without-a-vote-spain', 'energy-certificate-for-a-spanish-property', 'do-i-pay-for-improvements-i-voted-against-spain', 'new-build-guarantees-in-spain'],
  pool: ['minimum-community-reserve-fund-in-spain', 'who-pays-for-storm-damage-in-spain', 'does-the-consorcio-pay-for-rain-or-a-roof-leak', 'do-i-have-to-tell-the-catastro-about-building-work', 'penalty-for-not-declaring-changes-to-the-catastro', 'community-works-without-a-vote-spain'],
  builder: ['do-i-have-to-tell-the-catastro-about-building-work', 'penalty-for-not-declaring-changes-to-the-catastro', 'can-i-close-in-my-terrace-in-a-spanish-community', 'can-i-change-the-facade-of-my-spanish-flat', 'new-build-guarantees-in-spain', 'hidden-defects-after-buying-a-spanish-property', 'limitation-period-for-a-contract-claim-spain', 'who-pays-for-storm-damage-in-spain'],
  'real-estate': ['why-spanish-estate-agents-ask-for-id', 'who-pays-the-estate-agent-on-a-spanish-rental', 'three-percent-withheld-when-selling-spanish-property', 'plusvalia-when-selling-in-spain', 'seller-must-prove-community-fees-are-paid-spain', 'who-pays-ibi-when-a-spanish-property-is-sold', 'energy-certificate-for-a-spanish-property', 'who-pays-transfer-tax-on-a-resale-home-in-spain'],
  lawyer: ['what-the-spanish-land-registry-protects-when-you-buy', 'hidden-defects-after-buying-a-spanish-property', 'buying-a-spanish-property-with-unpaid-community-fees', 'time-limit-to-annul-a-spanish-property-purchase-for-mistake', 'limitation-period-for-a-contract-claim-spain', 'choose-your-national-law-for-inheritance-of-spanish-property', 'can-a-foreigner-make-a-spanish-will', 'apostille-for-a-power-of-attorney-used-in-spain', 'free-choice-of-lawyer-spanish-home-insurance'],
  gestoria: ['tax-on-a-spanish-property-you-do-not-rent-out', 'deduct-costs-from-spanish-rental-income', 'filing-a-spanish-tax-return-late', 'modelo-210-changes-from-january-2027', 'nie-number-form-and-fee', 'imputed-income-tax-deadline-for-2025', 'when-to-file-spanish-rental-income-from-2026', 'does-a-non-resident-file-modelo-720'],
  architect: ['do-i-have-to-tell-the-catastro-about-building-work', 'penalty-for-not-declaring-changes-to-the-catastro', 'can-i-close-in-my-terrace-in-a-spanish-community', 'can-i-change-the-facade-of-my-spanish-flat', 'energy-certificate-for-a-spanish-property', 'new-build-guarantees-in-spain'],
  'community-admin': ['what-does-a-community-administrator-do-in-spain', 'minimum-community-reserve-fund-in-spain', 'what-happens-if-i-do-not-pay-community-fees-in-spain', 'vote-by-proxy-at-a-spanish-community-meeting', 'how-much-notice-for-a-spanish-community-meeting', 'community-notices-for-owners-living-abroad', 'majorities-needed-at-a-spanish-community-meeting', 'challenge-a-spanish-community-of-owners-decision'],
  surveyor: ['difference-cadastral-value-and-valor-de-referencia', 'how-to-challenge-the-valor-de-referencia', 'what-is-a-fein-on-a-spanish-mortgage', 'hidden-defects-after-buying-a-spanish-property', 'how-much-does-a-nota-simple-cost-in-spain', 'is-ibi-based-on-what-i-paid-for-my-spanish-home'],
  insurance: ['who-pays-for-storm-damage-in-spain', 'does-the-consorcio-pay-for-rain-or-a-roof-leak', 'what-legal-expenses-cover-pays-for-spain', 'insurer-refused-claim-complaint-route-spain', 'free-choice-of-lawyer-spanish-home-insurance', 'own-lawyer-when-insurer-defends-a-third-party-claim', 'health-insurance-for-spanish-non-lucrative-visa'],
  translator: ['apostille-for-a-power-of-attorney-used-in-spain', 'what-is-the-european-certificate-of-succession', 'how-long-is-a-european-certificate-of-succession-valid', 'declaration-of-heirs-in-spain-without-a-will', 'can-a-foreigner-make-a-spanish-will', 'nie-number-form-and-fee', 'what-is-the-tie-card-spain'],
};

const BY_SLUG = Object.fromEntries(ANSWERS.map(a => [a.slug, a]));
const POOLS = {};
for (const [cat, slugs] of Object.entries(POOL)) {
  POOLS[cat] = slugs.map(s => {
    if (!BY_SLUG[s]) throw new Error(`seo/townGuide.js: answer "${s}" (pool ${cat}) does not exist`);
    return BY_SLUG[s];
  });
}

const UI = {
  en: { before: 'Before you agree a job', beforeLead: 'Check these points on the quote before anyone starts. They are the questions a good business answers without fuss.',
        when: 'When you need one', cost: 'What it usually costs', ask: 'What to ask first' },
  no: { before: 'Før du avtaler en jobb', beforeLead: 'Sjekk disse punktene i tilbudet før noen begynner. Det er spørsmål en seriøs bedrift svarer på uten å nøle.',
        when: 'Når du trenger en', cost: 'Hva det vanligvis koster', ask: 'Hva du bør spørre om først' },
  sv: { before: 'Innan du kommer överens om ett jobb', beforeLead: 'Kontrollera de här punkterna i offerten innan någon börjar. Det är frågor som ett seriöst företag svarar på utan krångel.',
        when: 'När du behöver en', cost: 'Vad det brukar kosta', ask: 'Vad du bör fråga först' },
  de: { before: 'Bevor Sie einen Auftrag vergeben', beforeLead: 'Prüfen Sie diese Punkte im Angebot, bevor jemand anfängt. Ein seriöser Betrieb beantwortet diese Fragen ohne Umstände.',
        when: 'Wann Sie diese Hilfe brauchen', cost: 'Was es üblicherweise kostet', ask: 'Was Sie zuerst fragen sollten' },
  fr: { before: 'Avant de confier des travaux', beforeLead: 'Vérifiez ces points sur le devis avant que quiconque commence. Une entreprise sérieuse répond à ces questions sans difficulté.',
        when: 'Quand vous en avez besoin', cost: 'Ce que cela coûte en général', ask: "Ce qu'il faut demander d'abord" },
  nl: { before: 'Voordat u een klus afspreekt', beforeLead: 'Controleer deze punten op de offerte voordat iemand begint. Een betrouwbaar bedrijf beantwoordt deze vragen zonder moeite.',
        when: 'Wanneer u er een nodig hebt', cost: 'Wat het meestal kost', ask: 'Wat u eerst vraagt' },
};

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// The ask lists are written as questions without the mark.
function asQuestion(s, locale) {
  const t = s.trim();
  if (/[?.!]$/.test(t)) return t;
  return locale === 'fr' ? `${t} ?` : `${t}?`;
}

/**
 * @returns {{ blocks: {h2:string, p?:string[], items?:{q:string, a?:string}[], link?:{href:string,label:string}}[],
 *             faq: {q:string, a:string, slug:string}[] } | null}
 */
export function townGuide({ hubKey, catSlug, townSlug, locale, toolHref, toolLabel }) {
  const ui = UI[locale];
  if (!ui) return null;
  const blocks = [];

  if (hubKey === 'trades') {
    const copy = CHECKER[locale];
    const checks = TRADE_CHECKS[catSlug] || TRADE_CHECKS.builder;
    blocks.push({
      h2: ui.before,
      p: [ui.beforeLead],
      items: checks.map(k => ({ q: copy[`q_${k}`], a: copy[`q_${k}_hint`] })).filter(x => x.q && x.a),
      link: toolHref ? { href: toolHref, label: toolLabel } : null,
    });
  } else {
    const d = DIR[locale];
    const when = d[`pro_when_${catSlug}`];
    const cost = d[`pro_cost_${catSlug}`];
    const ask = d[`pro_ask_${catSlug}`];
    if (when) blocks.push({ h2: ui.when, p: [when] });
    if (cost) blocks.push({ h2: ui.cost, p: [cost] });
    if (Array.isArray(ask) && ask.length) blocks.push({ h2: ui.ask, items: ask.map(q => ({ q: asQuestion(q, locale) })) });
  }

  const pool = POOLS[catSlug] || [];
  const faq = [];
  if (pool.length) {
    const start = hash(`${catSlug}:${townSlug}`) % pool.length;
    const n = Math.min(2, pool.length);
    for (let i = 0; faq.length < n && i < pool.length * 2; i++) {
      const a = pool[(start + i * 3) % pool.length];
      if (faq.some(f => f.slug === a.slug)) continue;
      faq.push({ q: a.q[locale], a: a.a[locale], slug: a.slug });
    }
  }
  return { blocks, faq };
}
