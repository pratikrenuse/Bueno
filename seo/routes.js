// Every URL this site publishes, and everything each one needs to say.
//
// ONE PLACE, ON PURPOSE. The prerenderer, the sitemap and the build gate all read this
// list. If a URL is not here it does not get a file, does not get a sitemap entry and does
// not get claimed as anybody's hreflang alternate. That is the only way the three stay in
// agreement, and disagreement between them is what puts a 404 in a sitemap.
//
// WHAT IS PUBLISHED, AND WHAT IS NOT
// 660 towns times 14 categories times six languages is 55,440 pages. A domain with no
// authority is crawled in the thousands, so publishing tens of thousands of near identical
// pages gets a handful sampled, found thin, and the estimate of the whole site lowered.
// What ships instead: the static pages in all six locales, every priority town in English,
// and the 133 featured towns in all six locales. seo/priority.js holds both lists.
//
// This module is pure. It reads no files and imports no JSON, so it is equally safe from a
// Node build script and from the browser bundle. The tool list is passed in rather than
// globbed here, because globbing is the one thing the two environments do differently.

import { LOCALITY_BY_SLUG, REGIONS } from '../spain-directory/localities.js';
import { CATEGORIES, PROFESSIONALS } from '../spain-directory/categories.js';
import { PRIORITY_TOWNS, COASTS } from './priority.js';
// The hub pages' words and links live in one module, read by this file for the prerendered
// block and by seo/Areas.jsx for the rendered page. Two copies of that content would drift,
// and a static block that no longer matches the page it fronts is cloaking.
import {
  TOWNS_BY_REGION, PRIORITY_SET, LOCALISED_SET, townCtx,
  areasData, provinceData, coastData,
  directoryHubLinks, townHubLinks, townCategoryLinks,
} from './hubs.js';
import {
  LOCALES, DEFAULT_LOCALE, SITE_NAME, UI, S, TOOL_COPY, TOOL_TAIL,
  LOCALE_ENGLISH_NOTE, PROFESSION_DOES_L, TOWN_L, CAT_NAME, CAT_PL,
  fitTitle, fitDesc, distinctTitle, shortTownName, localePath, absolute, hash,
} from './copy.js';

// Two routes the app serves and search engines must never index. They are not in the route
// set at all, which keeps them out of the sitemap and out of every hreflang block. The
// prerenderer still writes a file for each, carrying a robots noindex, because a URL that
// exists and says nothing is the one a crawler is most likely to guess at.
export const NOINDEX_PATHS = ['/internal', '/internal-linkedin', '/internal-poornima', '/internal-news', '/internal-reels', '/internal-social'];

export const HUBS = {
  trades: { path: '/spain-directory', cats: CATEGORIES, ui: 'trades', pack: 'trades_hub', town: 'tradesHub' },
  pros: { path: '/spain-professionals', cats: PROFESSIONALS, ui: 'pros', pack: 'pros_hub', town: 'prosHub' },
};

const CHANGEFREQ = {
  home: 'weekly', 'category-hub': 'weekly', tool: 'monthly', 'areas-index': 'monthly',
  'province-hub': 'monthly', 'coast-hub': 'monthly', 'town-hub': 'weekly', 'town-category': 'weekly',
};
const PRIORITY = {
  home: 1.0, 'category-hub': 0.9, tool: 0.8, 'areas-index': 0.6,
  'province-hub': 0.5, 'coast-hub': 0.6, 'town-hub': 0.7, 'town-category': 0.6,
};

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// --- derived geography -------------------------------------------------------------------

// The geography, the priority set and the town context all come from hubs.js, so the hub
// pages and the town pages are counting the same towns.


// --- route assembly -----------------------------------------------------------------------

/**
 * Build the complete route set.
 *
 * @param {object} opts
 * @param {Array}  opts.tools  one entry per tool folder that has a meta.js, shaped
 *                             { slug, path, title, description, order, group, translated }.
 *                             Passed in rather than globbed so this module stays pure.
 * @returns {Array} one object per published URL.
 */
// The answers layer. Question shaped pages built from the verified rules base, one per
// question per language. They exist because a calculator cannot be quoted: an answer engine
// needs a sentence, an article and a date, and these carry all three.
import { ANSWERS } from '../answers/answers.js';
import { townGuide } from './townGuide.js';
import { itpDataPage, DATA_ITP_PATH } from './dataPages.js';
import { REGION_ROWS, REGION_BASE, regionPage, regionLinks, placeTaxBlock } from './regionPages.js';
import { ABOUT } from '../answers/about.js';
import { GUIDES as ALL_GUIDES } from '../guides/index.js';
import { sourceLine, lastCheckedOf, citationsOf } from '../answers/sources.js';

const ANSWERS_PATH = '/answers';

const ANSWERS_UI = {
  en: { hub: 'Questions and answers', lead: 'Straight answers about owning property in Spain, each one taken from the article it comes from and dated the day it was checked.', source: 'Where this comes from', tool: 'Work it out for your own property' },
  no: { hub: 'Spørsmål og svar', lead: 'Rette svar om det å eie bolig i Spania, hvert enkelt hentet fra lovhjemmelen det kommer fra og datert dagen det ble kontrollert.', source: 'Hvor dette kommer fra', tool: 'Regn det ut for din egen bolig' },
  sv: { hub: 'Frågor och svar', lead: 'Raka svar om att äga bostad i Spanien, vart och ett hämtat från lagrummet det kommer från och daterat den dag det kontrollerades.', source: 'Var detta kommer ifrån', tool: 'Räkna ut det för din egen bostad' },
  de: { hub: 'Fragen und Antworten', lead: 'Klare Antworten rund um Immobilienbesitz in Spanien, jede aus dem Artikel entnommen, aus dem sie stammt, und mit dem Tag der Prüfung datiert.', source: 'Woher das stammt', tool: 'Für die eigene Immobilie ausrechnen' },
  fr: { hub: 'Questions et réponses', lead: "Des réponses nettes sur la propriété en Espagne, chacune tirée de l'article dont elle provient et datée du jour de sa vérification.", source: "D'où cela vient", tool: 'Calculez-le pour votre propre bien' },
  nl: { hub: 'Vragen en antwoorden', lead: 'Rechte antwoorden over woningbezit in Spanje, elk ontleend aan het artikel waar het vandaan komt en gedateerd op de dag van controle.', source: 'Waar dit vandaan komt', tool: 'Reken het uit voor uw eigen woning' },
};

// Topic headings for the answers hub, and the two lines every answer page adds under the
// answer. A long flat list of questions reads as a dump; grouped, it reads as a reference.
const TOPICS = ['buying', 'tax', 'selling', 'letting', 'community', 'home', 'insurance', 'legal-claims', 'inheritance', 'residency'];
const TOPIC_UI = {
  en: { home: 'Looking after the home', tax: 'Tax and filing deadlines', selling: 'Selling', buying: 'Buying', letting: 'Letting', community: 'Your community of owners', insurance: 'Insurance', 'legal-claims': 'Claims, time limits and squatters', inheritance: 'Inheritance', residency: 'Residency and time in Spain' },
  no: { home: 'Vedlikehold av boligen', tax: 'Skatt og frister', selling: 'Salg', buying: 'Kjøp', letting: 'Utleie', community: 'Sameiet', insurance: 'Forsikring', 'legal-claims': 'Krav, frister og okkupanter', inheritance: 'Arv', residency: 'Bosted og tid i Spania' },
  sv: { home: 'Att sköta bostaden', tax: 'Skatt och deklarationsfrister', selling: 'Försäljning', buying: 'Köp', letting: 'Uthyrning', community: 'Samfälligheten', insurance: 'Försäkring', 'legal-claims': 'Krav, frister och ockupanter', inheritance: 'Arv', residency: 'Bosättning och tid i Spanien' },
  de: { home: 'Pflege der Immobilie', tax: 'Steuern und Fristen', selling: 'Verkaufen', buying: 'Kaufen', letting: 'Vermieten', community: 'Ihre Eigentümergemeinschaft', insurance: 'Versicherung', 'legal-claims': 'Ansprüche, Fristen und Hausbesetzer', inheritance: 'Erben', residency: 'Wohnsitz und Aufenthalt in Spanien' },
  fr: { home: 'Entretenir le logement', tax: 'Impôts et délais de déclaration', selling: 'Vendre', buying: 'Acheter', letting: 'Louer', community: 'Votre copropriété', insurance: 'Assurance', 'legal-claims': 'Recours, délais et squatteurs', inheritance: 'Succession', residency: 'Résidence et séjour en Espagne' },
  nl: { home: 'Onderhoud van de woning', tax: 'Belasting en aangiftetermijnen', selling: 'Verkopen', buying: 'Kopen', letting: 'Verhuren', community: 'Uw VvE', insurance: 'Verzekering', 'legal-claims': 'Claims, termijnen en krakers', inheritance: 'Erven', residency: 'Verblijf en tijd in Spanje' },
};
const GUIDES_PATH = '/guides';
// One entry per official page, however many rules were read on it.
function uniqueSources(ids) {
  const seen = new Map();
  for (const c of citationsOf(ids)) {
    if (!c.url) continue;
    const text = sourceLine(c.id) || [c.ref, c.name].filter(Boolean).join(', ');
    if (!seen.has(c.url)) seen.set(c.url, { text, url: c.url });
  }
  return [...seen.values()];
}
// Only a guide written in all six languages is published; a half translated one waits.
const GUIDES = ALL_GUIDES.filter(g => ['en', 'no', 'sv', 'de', 'fr', 'nl'].every(l => g.i18n && g.i18n[l]));
const GUIDES_UI = {
  en: { hub: 'Guides for owners in Spain', hubTitle: 'Guides to owning property in Spain', lead: 'The whole subject in one place: buying, owning, letting, tax, inheritance and residency, written for people who own in Spain and live somewhere else. Every figure comes from an official source.', sources: 'Sources', answers: 'Short answers on this subject', guides: 'More guides', tool: 'Work it out for your own property', checked: d => `Every figure checked against its official source. Last checked ${d}.` },
  no: { hub: 'Guider for eiere i Spania', hubTitle: 'Guider til å eie bolig i Spania', lead: 'Hele temaet på ett sted: kjøp, eierskap, utleie, skatt, arv og bosted, skrevet for deg som eier i Spania og bor et annet sted. Alle tall kommer fra en offisiell kilde.', sources: 'Kilder', answers: 'Korte svar om dette temaet', guides: 'Flere guider', tool: 'Regn det ut for din egen bolig', checked: d => `Alle tall er kontrollert mot den offisielle kilden. Sist kontrollert ${d}.` },
  sv: { hub: 'Guider för ägare i Spanien', hubTitle: 'Guider till att äga bostad i Spanien', lead: 'Hela ämnet på ett ställe: köp, ägande, uthyrning, skatt, arv och bosättning, skrivet för dig som äger i Spanien och bor någon annanstans. Varje siffra kommer från en officiell källa.', sources: 'Källor', answers: 'Korta svar i ämnet', guides: 'Fler guider', tool: 'Räkna ut det för din egen bostad', checked: d => `Varje siffra är kontrollerad mot sin officiella källa. Senast kontrollerad ${d}.` },
  de: { hub: 'Ratgeber für Eigentümer in Spanien', hubTitle: 'Ratgeber zum Immobilienbesitz in Spanien', lead: 'Das ganze Thema an einem Ort: Kaufen, Besitzen, Vermieten, Steuern, Erbe und Wohnsitz, geschrieben für Eigentümer in Spanien, die anderswo leben. Jede Zahl stammt aus einer amtlichen Quelle.', sources: 'Quellen', answers: 'Kurze Antworten zum Thema', guides: 'Weitere Ratgeber', tool: 'Für die eigene Immobilie ausrechnen', checked: d => `Jede Zahl mit ihrer amtlichen Quelle abgeglichen. Zuletzt geprüft am ${d}.` },
  fr: { hub: 'Guides pour les propriétaires en Espagne', hubTitle: 'Guides pour posséder un bien en Espagne', lead: "Tout le sujet au même endroit : acheter, posséder, louer, impôts, succession et résidence, écrit pour ceux qui possèdent en Espagne et vivent ailleurs. Chaque chiffre provient d'une source officielle.", sources: 'Sources', answers: 'Réponses courtes sur ce sujet', guides: 'Autres guides', tool: 'Calculez-le pour votre propre bien', checked: d => `Chaque chiffre est vérifié auprès de sa source officielle. Dernière vérification le ${d}.` },
  nl: { hub: 'Gidsen voor eigenaren in Spanje', hubTitle: 'Gidsen over woningbezit in Spanje', lead: 'Het hele onderwerp op één plek: kopen, bezitten, verhuren, belasting, erven en verblijf, geschreven voor wie in Spanje bezit en elders woont. Elk cijfer komt uit een officiële bron.', sources: 'Bronnen', answers: 'Korte antwoorden over dit onderwerp', guides: 'Meer gidsen', tool: 'Reken het uit voor uw eigen woning', checked: d => `Elk cijfer is gecontroleerd aan de officiële bron. Laatst gecontroleerd op ${d}.` },
};

const ABOUT_SUFFIX = {
  en: 'who runs it and how every figure is checked',
  no: 'hvem driver det og hvordan tall kontrolleres',
  sv: 'vem som driver den och hur siffrorna kontrolleras',
  de: 'wer dahintersteht und wie jede Zahl geprüft wird',
  fr: 'qui le publie et comment tout est vérifié',
  nl: 'wie het maakt en hoe cijfers worden getoetst',
};
const ANSWER_EXTRA = {
  en: { checked: d => `Checked against the official source on ${d}.`, related: 'Related questions' },
  no: { checked: d => `Kontrollert mot den offisielle kilden ${d}.`, related: 'Relaterte spørsmål' },
  sv: { checked: d => `Kontrollerat mot den officiella källan ${d}.`, related: 'Relaterade frågor' },
  de: { checked: d => `Am ${d} mit der amtlichen Quelle abgeglichen.`, related: 'Verwandte Fragen' },
  fr: { checked: d => `Vérifié auprès de la source officielle le ${d}.`, related: 'Questions liées' },
  nl: { checked: d => `Gecontroleerd aan de officiële bron op ${d}.`, related: 'Gerelateerde vragen' },
};

export function buildRoutes({ tools } = {}) {
  if (!Array.isArray(tools)) {
    throw new Error('buildRoutes needs the tool list. Node callers: await loadTools() from seo/tools.mjs.');
  }

  const hubPaths = new Set(Object.values(HUBS).map(h => h.path));
  const toolPages = tools
    .filter(t => !hubPaths.has(t.path) && !NOINDEX_PATHS.includes(t.path))
    .sort((a, b) => (a.order || 99) - (b.order || 99));

  const routes = [];
  const lp = localePath;

  const add = (r) => { routes.push(r); return r; };

  // --- home ------------------------------------------------------------------------------
  for (const locale of LOCALES) {
    const pack = S[locale].home;
    const ui = UI[locale];
    const path = lp(locale, '/');
    const links = [
      // The answers hub sits first because it is the only part of the site a crawler or an
      // assistant can read an actual answer out of. Everything else is a tool or a listing.
      { href: lp(locale, ANSWERS_PATH), label: ANSWERS_UI[locale].hub },
      ...(GUIDES.length ? [{ href: lp(locale, GUIDES_PATH), label: GUIDES_UI[locale].hub }] : []),
      { href: lp(locale, HUBS.trades.path), label: ui.trades },
      { href: lp(locale, HUBS.pros.path), label: ui.pros },
      { href: lp(locale, '/areas'), label: ui.areas },
      // The professional sections. Owners are the root; each professional audience has a
      // hub, and the home page links it so the hubs are never orphans. See audiences.js.
      ...toolPages.filter(t => t.group === 'audience')
        .map(t => ({ href: lp(locale, t.path), label: TOOL_COPY[t.slug]?.[locale]?.h1 || t.title })),
      ...toolPages.filter(t => t.group !== 'audience' && t.group !== 'professional').slice(0, 8).map(t => ({ href: lp(locale, t.path), label: TOOL_COPY[t.slug]?.[locale]?.h1 || t.title })),
    ];
    add({
      path, locale, kind: 'home', group: 'home',
      title: distinctTitle(pack.titles, `home:${locale}`, pack.h1),
      description: fitDesc({ leads: pack.leads, tail: pack.tail }, `home:${locale}`),
      h1: pack.h1,
      intro: pack.intro,
      breadcrumbs: [{ name: ui.home, path }],
      changefreq: CHANGEFREQ.home,
      priority: PRIORITY.home,
      links,
      alternates: {},
    });
  }

  // --- the 14 tool pages -------------------------------------------------------------------
  for (const t of toolPages) {
    for (const locale of LOCALES) {
      const ui = UI[locale];
      const copy = TOOL_COPY[t.slug]?.[locale];
      // A tool with no hand written copy still gets a page, using its own meta.js strings.
      // Better a plain English title than a missing one.
      const h1 = copy?.h1 || t.title;
      const lead = copy?.lead || t.description;
      const extra = copy?.extra || '';
      const path = lp(locale, t.path);
      const englishNote = (!t.translated && locale !== DEFAULT_LOCALE) ? LOCALE_ENGLISH_NOTE[locale] : '';
      const siblings = toolPages.filter(o => o.slug !== t.slug && o.group === t.group).slice(0, 5);
      add({
        path, locale, kind: 'tool', group: `tool:${t.slug}`,
        title: distinctTitle([`${h1} | ${SITE_NAME}`, `${h1}, ${SITE_NAME}`, h1], `tool:${t.slug}:${locale}`, h1),
        description: fitDesc({ leads: [lead], tail: [extra, ...TOOL_TAIL[locale]].filter(Boolean) }, `tool:${t.slug}:${locale}`),
        h1,
        intro: [lead, extra, englishNote].filter(Boolean),
        breadcrumbs: [{ name: ui.home, path: lp(locale, '/') }, { name: h1, path }],
        changefreq: CHANGEFREQ.tool,
        priority: locale === DEFAULT_LOCALE ? PRIORITY.tool : PRIORITY.tool - 0.1,
        links: [
          { href: lp(locale, '/'), label: ui.home },
          // Questions this tool answers. A tool page has nothing quotable on it, so it points
          // at the pages that do, and they point back.
          ...ANSWERS.filter(x => x.tool === t.slug).slice(0, 4)
            .map(x => ({ href: lp(locale, `${ANSWERS_PATH}/${x.slug}`), label: x.q[locale] })),
          ...(t.slug === 'purchase-costs' ? [{ href: lp(locale, DATA_ITP_PATH), label: itpDataPage(locale).h1 }] : []),
          ...siblings.map(o => ({ href: lp(locale, o.path), label: TOOL_COPY[o.slug]?.[locale]?.h1 || o.title })),
          { href: lp(locale, HUBS.trades.path), label: ui.trades },
          { href: lp(locale, HUBS.pros.path), label: ui.pros },
        ],
        alternates: {},
        toolSlug: t.slug,
        // The questions this tool settles, each with its verified short answer, so the page
        // itself carries quotable facts in its HTML (AI crawlers do not run JavaScript, and
        // the tool is JavaScript). SiteFooter shows the same block to visitors.
        faq: ANSWERS.filter(x => x.tool === t.slug).slice(0, 3)
          .map(x => ({ q: x.q[locale], a: x.a[locale], href: lp(locale, `${ANSWERS_PATH}/${x.slug}`) })),
      });
    }
  }

  // --- the two category hubs -----------------------------------------------------------------
  for (const [hubKey, hub] of Object.entries(HUBS)) {
    for (const locale of LOCALES) {
      const ui = UI[locale];
      const pack = S[locale][hub.pack];
      const path = lp(locale, hub.path);
      // The same links the rendered page prints, from hubs.js. The town picker in the app
      // is a <select>, which is not a link and passes nothing on, so these are the only
      // way into the town pages.
      const links = directoryHubLinks(hubKey, locale);
      add({
        path, locale, kind: 'category-hub', group: `hub:${hubKey}`,
        title: distinctTitle(pack.titles, `hub:${hubKey}:${locale}`, pack.h1),
        description: fitDesc({ leads: pack.leads, tail: pack.tail }, `hub:${hubKey}:${locale}`),
        h1: pack.h1,
        intro: [...pack.intro, S[locale].notes.method, S[locale].notes.honest],
        breadcrumbs: [{ name: ui.home, path: lp(locale, '/') }, { name: ui[hub.ui], path }],
        changefreq: CHANGEFREQ['category-hub'],
        priority: locale === DEFAULT_LOCALE ? PRIORITY['category-hub'] : PRIORITY['category-hub'] - 0.1,
        links,
        alternates: {},
        hub: hubKey,
      });
    }
  }

  // --- /areas ------------------------------------------------------------------------------
  // The h1, the intro and the links come from hubs.js, which seo/Areas.jsx also reads. Only
  // the title, the description and the sitemap fields are decided here.
  for (const locale of LOCALES) {
    const d = areasData(locale);
    add({
      path: d.path, locale, kind: d.kind, group: 'areas',
      title: d.title,
      description: d.description,
      h1: d.h1,
      intro: d.intro,
      breadcrumbs: d.breadcrumbs,
      changefreq: CHANGEFREQ['areas-index'],
      priority: locale === DEFAULT_LOCALE ? PRIORITY['areas-index'] : PRIORITY['areas-index'] - 0.1,
      links: d.navLinks,
      alternates: {},
    });
  }

  // --- province hubs, 52 of them ---------------------------------------------------------------
  // The town links are English only, because the town pages are English only. On a locale
  // prefixed hub the block links provinces and coasts and stops there, rather than pointing
  // at a URL that has no file.
  for (const region of Object.keys(REGIONS)) {
    for (const locale of LOCALES) {
      const d = provinceData(region, locale);
      add({
        path: d.path, locale, kind: d.kind, group: `province:${region}`,
        title: d.title,
        description: d.description,
        h1: d.h1,
        intro: d.intro,
        breadcrumbs: d.breadcrumbs,
        changefreq: CHANGEFREQ['province-hub'],
        priority: locale === DEFAULT_LOCALE ? PRIORITY['province-hub'] : PRIORITY['province-hub'] - 0.1,
        links: locale === DEFAULT_LOCALE ? [...d.navLinks, ...d.townLinks] : d.navLinks,
        // Towns without a page of their own are named rather than linked. Naming them is
        // true and useful; linking them would put a URL in the sitemap that has no file.
        mentions: d.mentions,
        alternates: {},
        // The purchase tax in this province's region, in the page's own HTML (seo/regionPages.js).
        townGuide: placeTaxBlock({ provinceKey: region, place: d.ctx.prov, seed: `province:${region}`, locale, lp }),
      });
    }
  }

  // --- coast hubs, 9 of them ---------------------------------------------------------------
  for (const coastKey of Object.keys(COASTS)) {
    for (const locale of LOCALES) {
      const d = coastData(coastKey, locale);
      add({
        path: d.path, locale, kind: d.kind, group: `coast:${coastKey}`,
        title: d.title,
        description: d.description,
        h1: d.h1,
        intro: d.intro,
        breadcrumbs: d.breadcrumbs,
        changefreq: CHANGEFREQ['coast-hub'],
        priority: locale === DEFAULT_LOCALE ? PRIORITY['coast-hub'] : PRIORITY['coast-hub'] - 0.1,
        links: locale === DEFAULT_LOCALE ? [...d.navLinks, ...d.townLinks] : d.navLinks,
        mentions: d.mentions,
        alternates: {},
      });
    }
  }

  // --- the town pages ------------------------------------------------------------------------
  // A few trade words are the same in several languages ("Gestorías in Mijas" is German and
  // Dutch). A translated page whose title another page already carries tries the next
  // rotation instead. English goes first for every town and never takes this path, so its
  // titles do not move.
  const usedTitles = new Set();
  const townTitle = (cands, seed, h1, locale) => {
    let title = distinctTitle(cands, seed, h1);
    for (let i = 1; locale !== 'en' && usedTitles.has(title) && i <= cands.length; i++) {
      title = distinctTitle(cands, `${seed}#${i}`, h1);
    }
    usedTitles.add(title);
    return title;
  };
  // English for every priority town; the featured ones (LOCALISED_SET) in all six locales.
  // Each locale version shares its group key with the English one, so the hreflang pass
  // below links them without any extra bookkeeping.
  for (const slug of PRIORITY_TOWNS) {
    const t = townCtx(slug);
    const locales = LOCALISED_SET.has(slug) ? LOCALES : ['en'];

    for (const locale of locales) {
      const T = TOWN_L[locale];
      const N = S[locale].notes;
      const ui = UI[locale];
      const clause = t.coast ? `, ${T.coastIn(t.coast)}` : '';
      // English seeds stay as they were, so the English titles do not move.
      const sfx = locale === 'en' ? '' : `:${locale}`;

      for (const [hubKey, hub] of Object.entries(HUBS)) {
        const pack = T[hub.town];
        const hubPath = lp(locale, hub.path);
        const path = lp(locale, `${hub.path}/${slug}`);
        const h1 = pack.h1(t);
        const hubSeed = `townhub:${hubKey}:${slug}${sfx}`;

        const intro = [T.where(t, clause)];
        if (hubKey === 'trades') {
          // German capitalises nouns, so only German keeps the names as written.
          const lower = n => (locale === 'de' ? n : n.toLowerCase());
          intro.push(T.tradesCovered(CATEGORIES.map(c => lower(CAT_NAME[locale][c.slug])).join(', ')));
        } else {
          intro.push(T.prosCovered);
        }
        intro.push(N.method, N.lang, N.honest, N.loads);

        add({
          path, locale, kind: 'town-hub', group: `townhub:${hubKey}:${slug}`,
          title: townTitle(pack.titles(t), hubSeed, h1, locale),
          description: fitDesc({ leads: pack.leads(t), tail: pack.tail }, hubSeed),
          h1,
          intro,
          breadcrumbs: [
            { name: ui.home, path: lp(locale, '/') },
            { name: ui[hub.ui], path: hubPath },
            { name: t.town, path },
          ],
          changefreq: CHANGEFREQ['town-hub'],
          priority: locale === DEFAULT_LOCALE ? PRIORITY['town-hub'] : PRIORITY['town-hub'] - 0.1,
          links: townHubLinks(hubKey, slug, locale),
          alternates: {},
          townSlug: slug, hub: hubKey,
          // The purchase tax in this town's region, in the page's own HTML (seo/regionPages.js).
          townGuide: placeTaxBlock({ provinceKey: t.region, place: t.town, seed: `${hubKey}:${slug}`, locale, lp }),
        });

        // --- one page per category in that town -------------------------------------------------
        for (const c of hub.cats) {
          const catPl = CAT_PL[locale][c.slug];
          const ctx = { ...t, catPl, CatPl: cap(catPl), cat: CAT_NAME[locale][c.slug], prov: t.prov };
          const seed = `${hubKey}:${slug}:${c.slug}${sfx}`;
          const cH1 = T.category.h1(ctx);
          const catPath = lp(locale, `${hub.path}/${slug}/${c.slug}`);
          const catIntro = [T.catWhere(ctx, clause)];
          if (hubKey === 'pros') {
            catIntro.push(PROFESSION_DOES_L[locale][c.slug]);
          } else {
            catIntro.push(T.catQuery(c.query));
          }
          catIntro.push(N.method, N.lang, N.honest);
          catIntro.push(hubKey === 'trades' ? N.written : N.loads);

          add({
            path: catPath,
            locale, kind: 'town-category', group: `towncat:${hubKey}:${slug}:${c.slug}`,
            title: townTitle(T.category.titles(ctx), seed, cH1, locale),
            description: fitDesc({ leads: T.category.leads(ctx), tail: T.category.tail }, seed),
            h1: cH1,
            intro: catIntro,
            breadcrumbs: [
              { name: ui.home, path: lp(locale, '/') },
              { name: ui[hub.ui], path: hubPath },
              { name: t.town, path },
              { name: ctx.CatPl, path: catPath },
            ],
            changefreq: CHANGEFREQ['town-category'],
            priority: locale === DEFAULT_LOCALE ? PRIORITY['town-category'] : PRIORITY['town-category'] - 0.1,
            links: townCategoryLinks(hubKey, slug, c.slug, locale),
            alternates: {},
            townSlug: slug, hub: hubKey, categorySlug: c.slug,
            // What to check before hiring, and two verified answers that fit the category, in
            // the page's own HTML (seo/townGuide.js explains why).
            townGuide: (() => {
              const g = townGuide({
                hubKey, catSlug: c.slug, townSlug: slug, locale,
                toolHref: lp(locale, '/contractor-check'),
                toolLabel: TOOL_COPY['contractor-check']?.[locale]?.h1,
              });
              if (!g) return null;
              g.faq = g.faq.map(f => ({ ...f, href: lp(locale, `${ANSWERS_PATH}/${f.slug}`) }));
              return g;
            })(),
          });
        }
      }
    }
  }

  // --- the answers layer -------------------------------------------------------------------
  // A hub per locale, then one page per question per locale. These are static pages like the
  // town pages: prerendered, indexable, and quotable without JavaScript running at all.
  for (const locale of LOCALES) {
    const ui = UI[locale];
    const a = ANSWERS_UI[locale];
    const path = lp(locale, ANSWERS_PATH);
    add({
      path, locale, kind: 'answers-hub', group: 'answers',
      title: `${a.hub} | ${SITE_NAME}`,
      description: a.lead.slice(0, 155),
      h1: a.hub,
      intro: [a.lead],
      breadcrumbs: [{ name: ui.home, path: lp(locale, '/') }, { name: a.hub, path }],
      changefreq: CHANGEFREQ.tool,
      priority: 0.8,
      links: [{ href: lp(locale, DATA_ITP_PATH), label: itpDataPage(locale).h1 }],
      sections: TOPICS.map(topic => ({
        h2: TOPIC_UI[locale][topic],
        links: ANSWERS.filter(x => x.topic === topic)
          .map(x => ({ href: lp(locale, `${ANSWERS_PATH}/${x.slug}`), label: x.q[locale] })),
      })).filter(sec => sec.links.length),
      alternates: {},
      faq: ANSWERS.map(x => ({ q: x.q[locale], a: x.a[locale] })),
    });

    for (const x of ANSWERS) {
      const p = lp(locale, `${ANSWERS_PATH}/${x.slug}`);
      const tool = toolPages.find(t => t.slug === x.tool);
      const toolLabel = TOOL_COPY[x.tool]?.[locale]?.h1 || tool?.title || x.tool;
      add({
        path: p, locale, kind: 'answer', group: `answer:${x.slug}`,
        // The question, on its own. Adding the site name would push the match further from
        // the front of the title for no gain: nobody searches for the site, they search for
        // the question.
        title: x.q[locale],
        description: x.a[locale].slice(0, 155),
        h1: x.q[locale],
        // The answer first, then where it comes from. An answer engine takes the first
        // paragraph, so the first paragraph has to be the whole answer.
        intro: [
          x.a[locale],
          `${a.source}: ${x.rules.map(id => sourceLine(id)).filter(Boolean).join('; ')}.`,
          ...(lastCheckedOf(x.rules) ? [ANSWER_EXTRA[locale].checked(lastCheckedOf(x.rules))] : []),
        ],
        breadcrumbs: [
          { name: ui.home, path: lp(locale, '/') },
          { name: a.hub, path },
          { name: x.q[locale], path: p },
        ],
        changefreq: CHANGEFREQ.tool,
        priority: 0.75,
        links: [
          { href: lp(locale, tool ? tool.path : '/'), label: `${a.tool}: ${toolLabel}` },
          { href: path, label: a.hub },
          // Same tool first, then the same topic. Every answer links to several others, so
          // a crawler that lands on one finds the rest, and so does a reader.
          ...[...ANSWERS.filter(o => o.slug !== x.slug && o.tool === x.tool),
              ...ANSWERS.filter(o => o.slug !== x.slug && o.tool !== x.tool && o.topic === x.topic)]
            .slice(0, 8).map(o => ({ href: lp(locale, `${ANSWERS_PATH}/${o.slug}`), label: o.q[locale] })),
          ...GUIDES.filter(gd => gd.topic === x.topic || (gd.answers || []).includes(x.slug)).slice(0, 3)
            .map(gd => ({ href: lp(locale, `${GUIDES_PATH}/${gd.slug}`), label: gd.i18n[locale].h1 })),
          { href: lp(locale, '/about'), label: ABOUT[locale].h1 },
        ],
        alternates: {},
        faq: [{ q: x.q[locale], a: x.a[locale] }],
        answerRules: x.rules,
        sourceLinks: uniqueSources(x.rules),
        sourceLinksLabel: a.source,
        citations: citationsOf(x.rules),
        lastChecked: lastCheckedOf(x.rules),
        toolSlug: x.tool,
      });
    }
  }

  // --- guides ------------------------------------------------------------------------------
  // The long form. A hub per locale grouped by topic, then one page per guide per locale.
  if (GUIDES.length) for (const locale of LOCALES) {
    const ui = UI[locale];
    const g = GUIDES_UI[locale];
    const hub = lp(locale, GUIDES_PATH);
    add({
      path: hub, locale, kind: 'guides-hub', group: 'guides',
      title: g.hubTitle,
      description: g.lead.slice(0, 155),
      h1: g.hub,
      intro: [g.lead],
      breadcrumbs: [{ name: ui.home, path: lp(locale, '/') }, { name: g.hub, path: hub }],
      changefreq: CHANGEFREQ.tool,
      priority: 0.8,
      links: [{ href: lp(locale, DATA_ITP_PATH), label: itpDataPage(locale).h1 }],
      sections: TOPICS.map(topic => ({
        h2: TOPIC_UI[locale][topic],
        links: GUIDES.filter(x => x.topic === topic)
          .map(x => ({ href: lp(locale, `${GUIDES_PATH}/${x.slug}`), label: x.i18n[locale].h1 })),
      })).filter(sec => sec.links.length),
      alternates: {},
    });

    for (const x of GUIDES) {
      const c = x.i18n[locale];
      const p = lp(locale, `${GUIDES_PATH}/${x.slug}`);
      const tool = toolPages.find(t => t.slug === x.tool);
      const toolLabel = TOOL_COPY[x.tool]?.[locale]?.h1 || tool?.title || x.tool;
      const checked = lastCheckedOf(x.rules);
      const related = (x.answers || []).map(s => ANSWERS.find(a => a.slug === s)).filter(Boolean);
      add({
        path: p, locale, kind: 'guide', group: `guide:${x.slug}`,
        title: c.title,
        description: c.description,
        h1: c.h1,
        intro: [c.lead],
        body: c.sections,
        // Each source is a link to the official page it was read on: an answer engine weighs a
        // claim that points at its primary source, and so does a reader.
        sources: [
          ...uniqueSources(x.rules),
          ...(checked ? [{ text: g.checked(checked) }] : []),
        ],
        sourcesLabel: g.sources,
        breadcrumbs: [
          { name: ui.home, path: lp(locale, '/') },
          { name: g.hub, path: hub },
          { name: c.h1, path: p },
        ],
        changefreq: CHANGEFREQ.tool,
        priority: 0.8,
        links: [
          ...(tool ? [{ href: lp(locale, tool.path), label: `${g.tool}: ${toolLabel}` }] : []),
          ...related.map(a => ({ href: lp(locale, `${ANSWERS_PATH}/${a.slug}`), label: a.q[locale] })),
          ...GUIDES.filter(o => o.slug !== x.slug && o.topic === x.topic).slice(0, 4)
            .map(o => ({ href: lp(locale, `${GUIDES_PATH}/${o.slug}`), label: o.i18n[locale].h1 })),
          { href: hub, label: g.hub },
          { href: lp(locale, '/about'), label: ABOUT[locale].h1 },
        ],
        alternates: {},
        citations: citationsOf(x.rules),
        lastChecked: checked,
        toolSlug: x.tool,
      });
    }
  }

  // --- data pages ----------------------------------------------------------------------------
  // Figures the site works out itself from its verified rules, as a table with a source for every
  // number (seo/dataPages.js). One page per locale.
  for (const locale of LOCALES) {
    const ui = UI[locale];
    const d = itpDataPage(locale);
    const p = lp(locale, DATA_ITP_PATH);
    const purchase = toolPages.find(t => t.slug === 'purchase-costs');
    const related = ['who-pays-transfer-tax-on-a-resale-home-in-spain', 'do-i-pay-itp-or-iva-when-buying-in-spain',
      'difference-cadastral-value-and-valor-de-referencia', 'itp-rate-valencia-2026', 'property-transfer-tax-rate-in-catalonia',
      'itp-on-a-resale-home-in-madrid', 'property-transfer-tax-in-mallorca-and-the-balearics', 'do-foreign-buyers-pay-20-percent-itp-in-catalonia']
      .map(s => ANSWERS.find(a => a.slug === s)).filter(Boolean);
    add({
      path: p, locale, kind: 'data', group: 'data:itp',
      title: d.title,
      description: d.description,
      h1: d.h1,
      intro: d.intro,
      table: d.table,
      sources: d.sources,
      sourcesLabel: d.sourcesLabel,
      breadcrumbs: [
        { name: ui.home, path: lp(locale, '/') },
        { name: d.h1, path: p },
      ],
      changefreq: CHANGEFREQ.tool,
      priority: 0.8,
      links: [
        ...(purchase ? [{ href: lp(locale, purchase.path), label: `${d.toolLabel}: ${TOOL_COPY['purchase-costs']?.[locale]?.h1 || purchase.title}` }] : []),
        ...related.map(a => ({ href: lp(locale, `${ANSWERS_PATH}/${a.slug}`), label: a.q[locale] })),
        ...(GUIDES.find(g => g.slug === 'costs-of-buying-property-in-spain')
          ? [{ href: lp(locale, `${GUIDES_PATH}/costs-of-buying-property-in-spain`), label: GUIDES.find(g => g.slug === 'costs-of-buying-property-in-spain').i18n[locale].h1 }] : []),
        { href: lp(locale, GUIDES_PATH), label: GUIDES_UI[locale].hub },
        { href: lp(locale, '/about'), label: ABOUT[locale].h1 },
      ],
      alternates: {},
      citations: d.citations,
      lastChecked: d.lastChecked,
      toolSlug: 'purchase-costs',
      sections: [regionLinks(locale, lp)],
    });

    // One page per region with a confirmed rate (seo/regionPages.js).
    for (const row of REGION_ROWS) {
      const r = regionPage(row.region, locale);
      const rp = lp(locale, `${REGION_BASE}/${row.slug}`);
      add({
        path: rp, locale, kind: 'data', group: `data:itp:${row.slug}`,
        title: r.title,
        description: r.description,
        h1: r.h1,
        intro: r.intro,
        table: r.table,
        sources: r.sources,
        sourcesLabel: r.sourcesLabel,
        breadcrumbs: [
          { name: ui.home, path: lp(locale, '/') },
          { name: d.h1, path: p },
          { name: r.h1, path: rp },
        ],
        changefreq: CHANGEFREQ.tool,
        priority: 0.7,
        links: [
          { href: p, label: `${r.nationalLabel}: ${d.h1}` },
          ...(purchase ? [{ href: lp(locale, purchase.path), label: `${d.toolLabel}: ${TOOL_COPY['purchase-costs']?.[locale]?.h1 || purchase.title}` }] : []),
          ...r.answers.map(a => ({ href: lp(locale, `${ANSWERS_PATH}/${a.slug}`), label: a.q[locale] })),
          { href: lp(locale, '/about'), label: ABOUT[locale].h1 },
        ],
        alternates: {},
        citations: r.citations,
        lastChecked: r.lastChecked,
        toolSlug: 'purchase-costs',
      });
    }
  }

  // --- about -------------------------------------------------------------------------------
  // Who runs the site and how a figure gets onto it. An answer engine weighs whether it can
  // tell who is speaking; this is the page that says.
  for (const locale of LOCALES) {
    const ui = UI[locale];
    const ab = ABOUT[locale];
    const path = lp(locale, '/about');
    add({
      path, locale, kind: 'about', group: 'about',
      // The h1 names the page; the title adds what it is for, so the two differ as check_seo asks.
      title: `${ab.h1}: ${ABOUT_SUFFIX[locale]}`,
      description: ab.description,
      h1: ab.h1,
      intro: ab.p,
      breadcrumbs: [{ name: ui.home, path: lp(locale, '/') }, { name: ab.h1, path }],
      changefreq: CHANGEFREQ.tool,
      priority: 0.5,
      links: [
        { href: lp(locale, ANSWERS_PATH), label: ANSWERS_UI[locale].hub },
        { href: lp(locale, '/'), label: ui.home },
      ],
      alternates: {},
    });
  }

  // --- hreflang groups ------------------------------------------------------------------------
  // A locale only gets an alternate where the URL genuinely exists. English only town pages
  // sit alone in their group, so they emit no hreflang at all and no other page claims them.
  // The featured towns have all six, so they carry a full set.
  const byGroup = new Map();
  for (const r of routes) {
    if (!byGroup.has(r.group)) byGroup.set(r.group, []);
    byGroup.get(r.group).push(r);
  }
  for (const r of routes) {
    const family = byGroup.get(r.group);
    r.alternates = {};
    for (const s of family) r.alternates[s.locale] = absolute(s.path);
  }

  return routes;
}

export { PRIORITY_TOWNS, COASTS, REGIONS };
