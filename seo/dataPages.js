// Original data pages: figures the site works out itself from its verified rules, laid out as a
// table with the official source for every number.
//
// WHY
// Answer engines quote numbers, and they quote the page that has the number in a form they can
// lift. The rest of the web quotes one region at a time, often at an out of date rate (Andalucía
// is still widely given as 8 percent; it has been 7 since Ley 5/2021). This page sets every
// region side by side and works out the tax on the same three prices, using the same code the
// purchase costs tool runs (purchase-costs/costs.js), so the page and the tool cannot disagree.
//
// RULES IT KEEPS
// Only regions whose rate is verified or partial (general rate confirmed) are shown. Asturias,
// Navarra and the Basque Country have no confirmed figure and are named as missing, never
// guessed. Ceuta and Melilla are left out because the reduction on their state rate is not yet
// confirmed (see the note in rules/itp-ajd.json).

import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeCosts } from '../purchase-costs/costs.js';
import { REGION_LABEL } from '../purchase-costs/handout.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ITP = JSON.parse(readFileSync(join(ROOT, 'rules/itp-ajd.json'), 'utf8'));

export const DATA_ITP_PATH = '/data/purchase-tax-by-region';
const PRICES = [200000, 350000, 600000];
const FINDING_PRICE = 350000;
const SKIP = new Set(['Ceuta', 'Melilla']);

const NUM_LOCALE = { en: 'en-GB', no: 'nb-NO', sv: 'sv-SE', de: 'de-DE', fr: 'fr-FR', nl: 'nl-NL' };
const eur = (n, l) => new Intl.NumberFormat(NUM_LOCALE[l], { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const num = (n, l) => new Intl.NumberFormat(NUM_LOCALE[l], { maximumFractionDigits: 2 }).format(n);
const day = (iso, l) => new Intl.DateTimeFormat(NUM_LOCALE[l], { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00:00Z`));

const T = {
  en: {
    title: 'Spain property transfer tax by region in 2026',
    h1: 'Transfer tax on a resale home, region by region',
    description: 'What a buyer pays in ITP on a resale home in each Spanish region, worked out on three example prices, with a link to the official source for every rate.',
    lead: 'When you buy a resale home in Spain you pay transfer tax, the Impuesto sobre Transmisiones Patrimoniales or ITP. Each region sets its own rate, so the same home carries a different tax bill depending on where it is.',
    finding: (p, lo, loR, hi, hiR, d) => `On a home bought for ${p}, the tax runs from ${lo} in ${loR} to ${hi} in ${hiR}, a difference of ${d}.`,
    andalucia: 'Andalucía is still often quoted at 8 percent. It has been 7 percent since Ley 5/2021.',
    second: 'The figures are for a second or holiday home. Almost every reduced rate needs the home to be the buyer\'s main residence, so none is applied here.',
    base: 'The tax is charged on the higher of the price you pay and the Catastro\'s valor de referencia, so treat each figure as the minimum.',
    foreign: 'No region charges more because the buyer is foreign or lives abroad.',
    missing: 'There is no confirmed figure yet for Asturias, Navarra and the Basque Country, so they are left out rather than guessed. Ceuta and Melilla apply a reduction to the state rate that has not been confirmed yet.',
    caption: 'Transfer tax (ITP) on a resale second home, by region',
    region: 'Region', rate: 'Rate for a second home', taxOn: p => `Tax on ${p}`,
    flat: r => `${r} percent`, banded: (a, b) => `${a} to ${b} percent, in bands`,
    foot: '* The general rate is confirmed. Reduced rates in this region are not covered here.',
    foot2: '** The bands come from a secondary source and have not yet been checked against the regional law.',
    sources: 'Sources', checked: d => `Rates checked against the official sources on ${d}.`,
    hub: 'Data', tool: 'Work it out for your own price',
  },
  no: {
    title: 'Dokumentavgift i Spania per region i 2026',
    h1: 'Skatt ved kjøp av brukt bolig, region for region',
    description: 'Hva en kjøper betaler i ITP for en brukt bolig i hver spansk region, regnet ut for tre eksempelpriser, med lenke til den offisielle kilden for hver sats.',
    lead: 'Når du kjøper en brukt bolig i Spania, betaler du dokumentavgift, Impuesto sobre Transmisiones Patrimoniales eller ITP. Hver region fastsetter sin egen sats, så den samme boligen gir en ulik skatteregning avhengig av hvor den ligger.',
    finding: (p, lo, loR, hi, hiR, d) => `For en bolig kjøpt for ${p} går skatten fra ${lo} i ${loR} til ${hi} i ${hiR}, en forskjell på ${d}.`,
    andalucia: 'Andalucía oppgis fortsatt ofte med 8 prosent. Satsen har vært 7 prosent siden Ley 5/2021.',
    second: 'Tallene gjelder en fritidsbolig. Nesten alle reduserte satser krever at boligen er kjøperens hovedbolig, så ingen av dem er brukt her.',
    base: 'Skatten beregnes av det høyeste av kjøpesummen og Catastros valor de referencia, så se på hvert tall som et minimum.',
    foreign: 'Ingen region tar mer fordi kjøperen er utenlandsk eller bor i utlandet.',
    missing: 'Det finnes ennå ingen bekreftede satser for Asturias, Navarra og Baskerland, så de er utelatt i stedet for gjettet. Ceuta og Melilla gir en reduksjon i den statlige satsen som ikke er bekreftet ennå.',
    caption: 'Dokumentavgift (ITP) på en brukt fritidsbolig, per region',
    region: 'Region', rate: 'Sats for en fritidsbolig', taxOn: p => `Skatt på ${p}`,
    flat: r => `${r} prosent`, banded: (a, b) => `${a} til ${b} prosent, trinnvis`,
    foot: '* Den generelle satsen er bekreftet. Reduserte satser i denne regionen er ikke dekket her.',
    foot2: '** Trinnene kommer fra en sekundærkilde og er ennå ikke kontrollert mot den regionale loven.',
    sources: 'Kilder', checked: d => `Satsene er kontrollert mot de offisielle kildene ${d}.`,
    hub: 'Tall', tool: 'Regn ut for din egen pris',
  },
  sv: {
    title: 'Överlåtelseskatt i Spanien per region 2026',
    h1: 'Skatt vid köp av begagnad bostad, region för region',
    description: 'Vad en köpare betalar i ITP för en begagnad bostad i varje spansk region, uträknat för tre exempelpriser, med en länk till den officiella källan för varje sats.',
    lead: 'När du köper en begagnad bostad i Spanien betalar du överlåtelseskatt, Impuesto sobre Transmisiones Patrimoniales eller ITP. Varje region bestämmer sin egen skattesats, så samma bostad ger olika skatt beroende på var den ligger.',
    finding: (p, lo, loR, hi, hiR, d) => `För en bostad köpt för ${p} ligger skatten mellan ${lo} i ${loR} och ${hi} i ${hiR}, en skillnad på ${d}.`,
    andalucia: 'Andalucía anges fortfarande ofta till 8 procent. Skattesatsen har varit 7 procent sedan Ley 5/2021.',
    second: 'Siffrorna gäller ett fritidshus. Nästan alla sänkta skattesatser kräver att bostaden är köparens permanenta bostad, så ingen av dem används här.',
    base: 'Skatten tas ut på det högsta av köpeskillingen och Catastros valor de referencia, så se varje siffra som ett minimum.',
    foreign: 'Ingen region tar ut mer för att köparen är utländsk eller bor utomlands.',
    missing: 'Det finns ännu inga bekräftade siffror för Asturien, Navarra och Baskien, så de är utelämnade i stället för gissade. Ceuta och Melilla ger en nedsättning av den statliga skattesatsen som ännu inte är bekräftad.',
    caption: 'Överlåtelseskatt (ITP) på ett begagnat fritidshus, per region',
    region: 'Region', rate: 'Skattesats för ett fritidshus', taxOn: p => `Skatt på ${p}`,
    flat: r => `${r} procent`, banded: (a, b) => `${a} till ${b} procent, i steg`,
    foot: '* Den allmänna skattesatsen är bekräftad. Sänkta skattesatser i regionen tas inte upp här.',
    foot2: '** Stegen kommer från en sekundär källa och är ännu inte kontrollerade mot den regionala lagen.',
    sources: 'Källor', checked: d => `Skattesatserna är kontrollerade mot de officiella källorna den ${d}.`,
    hub: 'Siffror', tool: 'Räkna ut det för ditt eget pris',
  },
  de: {
    title: 'Grunderwerbsteuer in Spanien nach Region 2026',
    h1: 'Steuer beim Kauf einer Bestandsimmobilie, Region für Region',
    description: 'Was Käufer in jeder spanischen Region an ITP für eine Bestandsimmobilie zahlen, berechnet für drei Beispielpreise, mit Link zur amtlichen Quelle jedes Satzes.',
    lead: 'Wer in Spanien eine Bestandsimmobilie kauft, zahlt Grunderwerbsteuer, die Impuesto sobre Transmisiones Patrimoniales oder ITP. Jede Region legt ihren eigenen Satz fest, deshalb fällt für dieselbe Immobilie je nach Lage eine andere Steuer an.',
    finding: (p, lo, loR, hi, hiR, d) => `Bei einem Kaufpreis von ${p} reicht die Steuer von ${lo} in ${loR} bis ${hi} in ${hiR}, ein Unterschied von ${d}.`,
    andalucia: 'Für Andalucía werden oft noch 8 Prozent genannt. Seit Ley 5/2021 sind es 7 Prozent.',
    second: 'Die Zahlen gelten für eine Zweitwohnung oder Ferienwohnung. Fast alle ermäßigten Sätze setzen voraus, dass die Immobilie der Hauptwohnsitz des Käufers ist, deshalb ist hier keiner angewendet.',
    base: 'Besteuert wird der höhere Wert aus Kaufpreis und dem valor de referencia des Catastro, verstehen Sie jede Zahl also als Mindestbetrag.',
    foreign: 'Keine Region verlangt mehr, weil der Käufer Ausländer ist oder im Ausland lebt.',
    missing: 'Für Asturien, Navarra und das Baskenland gibt es noch keine bestätigten Zahlen, deshalb fehlen sie, statt geschätzt zu werden. Ceuta und Melilla gewähren eine Ermäßigung auf den staatlichen Satz, die noch nicht bestätigt ist.',
    caption: 'Grunderwerbsteuer (ITP) auf eine gebrauchte Zweitwohnung, nach Region',
    region: 'Region', rate: 'Steuersatz für eine Zweitwohnung', taxOn: p => `Steuer bei ${p}`,
    flat: r => `${r} Prozent`, banded: (a, b) => `${a} bis ${b} Prozent, gestaffelt`,
    foot: '* Der allgemeine Satz ist bestätigt. Ermäßigte Sätze dieser Region sind hier nicht berücksichtigt.',
    foot2: '** Die Staffel stammt aus einer Sekundärquelle und ist noch nicht mit dem regionalen Gesetz abgeglichen.',
    sources: 'Quellen', checked: d => `Die Sätze wurden am ${d} mit den amtlichen Quellen abgeglichen.`,
    hub: 'Zahlen', tool: 'Für Ihren eigenen Preis berechnen',
  },
  fr: {
    title: 'Impôt de mutation en Espagne par région en 2026',
    h1: "L'impôt sur l'achat d'un logement ancien, région par région",
    description: "Ce que paie un acheteur en ITP pour un logement ancien dans chaque région espagnole, calculé sur trois prix d'exemple, avec la source officielle de chaque taux.",
    lead: "Quand vous achetez un logement ancien en Espagne, vous payez l'impôt de mutation, l'Impuesto sobre Transmisiones Patrimoniales ou ITP. Chaque région fixe son propre taux, si bien que le même logement entraîne un impôt différent selon l'endroit où il se trouve.",
    finding: (p, lo, loR, hi, hiR, d) => `Pour un logement acheté ${p}, l'impôt va de ${lo} (${loR}) à ${hi} (${hiR}), soit un écart de ${d}.`,
    andalucia: "On cite encore souvent 8 pour cent pour l'Andalucía. Le taux est de 7 pour cent depuis la Ley 5/2021.",
    second: "Les montants concernent une résidence secondaire. Presque tous les taux réduits exigent que le logement soit la résidence principale de l'acheteur, aucun n'est donc appliqué ici.",
    base: "L'impôt est calculé sur le montant le plus élevé entre le prix payé et la valor de referencia du Catastro, considérez donc chaque chiffre comme un minimum.",
    foreign: "Aucune région ne prélève davantage parce que l'acheteur est étranger ou vit à l'étranger.",
    missing: "Il n'existe pas encore de chiffres confirmés pour les Asturies, la Navarre et le Pays basque, ils sont donc omis plutôt que devinés. Ceuta et Melilla appliquent une réduction du taux de l'État qui n'est pas encore confirmée.",
    caption: "Impôt de mutation (ITP) sur une résidence secondaire ancienne, par région",
    region: 'Région', rate: 'Taux pour une résidence secondaire', taxOn: p => `Impôt sur ${p}`,
    flat: r => `${r} pour cent`, banded: (a, b) => `de ${a} à ${b} pour cent, par tranches`,
    foot: '* Le taux général est confirmé. Les taux réduits de cette région ne sont pas traités ici.',
    foot2: "** Les tranches proviennent d'une source secondaire et n'ont pas encore été vérifiées dans la loi régionale.",
    sources: 'Sources', checked: d => `Les taux ont été vérifiés auprès des sources officielles le ${d}.`,
    hub: 'Chiffres', tool: 'Faites le calcul pour votre propre prix',
  },
  nl: {
    title: 'Overdrachtsbelasting in Spanje per regio in 2026',
    h1: 'Belasting bij aankoop van een bestaande woning, per regio',
    description: 'Wat een koper in elke Spaanse regio aan ITP betaalt voor een bestaande woning, berekend op drie voorbeeldprijzen, met een link naar de officiële bron van elk tarief.',
    lead: 'Wie in Spanje een bestaande woning koopt, betaalt overdrachtsbelasting, de Impuesto sobre Transmisiones Patrimoniales of ITP. Elke regio bepaalt zijn eigen tarief, dus voor dezelfde woning betaalt u een ander bedrag afhankelijk van waar ze staat.',
    finding: (p, lo, loR, hi, hiR, d) => `Voor een woning gekocht voor ${p} loopt de belasting van ${lo} in ${loR} tot ${hi} in ${hiR}, een verschil van ${d}.`,
    andalucia: 'Voor Andalucía wordt nog vaak 8 procent genoemd. Het tarief is 7 procent sinds Ley 5/2021.',
    second: 'De bedragen gelden voor een tweede woning of vakantiewoning. Bijna elk verlaagd tarief vereist dat de woning de hoofdverblijfplaats van de koper is, dus er is hier geen toegepast.',
    base: 'De belasting wordt berekend over het hoogste van de koopprijs en de valor de referencia van het Catastro, zie elk bedrag dus als een minimum.',
    foreign: 'Geen enkele regio rekent meer omdat de koper buitenlander is of in het buitenland woont.',
    missing: 'Voor Asturië, Navarra en Baskenland zijn er nog geen bevestigde cijfers, dus ze zijn weggelaten in plaats van geschat. Ceuta en Melilla geven een korting op het staatstarief die nog niet is bevestigd.',
    caption: 'Overdrachtsbelasting (ITP) op een bestaande tweede woning, per regio',
    region: 'Regio', rate: 'Tarief voor een tweede woning', taxOn: p => `Belasting op ${p}`,
    flat: r => `${r} procent`, banded: (a, b) => `${a} tot ${b} procent, in schijven`,
    foot: '* Het algemene tarief is bevestigd. Verlaagde tarieven in deze regio worden hier niet behandeld.',
    foot2: '** De schijven komen uit een secundaire bron en zijn nog niet gecontroleerd aan de hand van de regionale wet.',
    sources: 'Bronnen', checked: d => `De tarieven zijn op ${d} gecontroleerd aan de hand van de officiële bronnen.`,
    hub: 'Cijfers', tool: 'Reken het uit voor uw eigen prijs',
  },
};

const usable = s => s === 'verified' || s === 'partial';

function rateRange(r) {
  if (r.banded && Array.isArray(r.bands)) {
    const rates = r.bands.map(b => b.rate);
    return { min: Math.min(...rates), max: Math.max(...rates) };
  }
  return { flat: r.general };
}

// The rows, computed once. Each row: region label, rate, tax at each price, status, source.
const TABLES = { itp_resale: ITP.itp_resale, ajd_new_build: ITP.ajd_new_build };
export const ITP_ROWS = ITP.itp_resale
  .filter(r => usable(r.status) && !SKIP.has(r.region))
  .map(r => {
    const tax = PRICES.map(p => {
      const out = computeCosts({ region: r.region, kind: 'resale', price: p },
        { itp: TABLES.itp_resale, ajd: TABLES.ajd_new_build, iva: 10, igic: 7 });
      if (out.gaps.length) throw new Error(`seo/dataPages.js: no figure for ${r.region} at ${p}`);
      return out.total;
    });
    const secondary = /secondary source/i.test(r.notes || '');
    return { region: r.region, label: REGION_LABEL[r.region] || r.region, status: r.status, secondary, rate: rateRange(r), tax, source: r.source };
  });

export const ITP_CHECKED = [...ITP_ROWS.map(r => r.source?.read_on), ITP.minimum_base.source.read_on, ITP.foreign_buyer_surcharge.source.read_on]
  .filter(Boolean).sort().pop();

export function itpDataPage(locale) {
  const t = T[locale];
  const i = PRICES.indexOf(FINDING_PRICE);
  const sorted = [...ITP_ROWS].sort((a, b) => a.tax[i] - b.tax[i]);
  const lo = sorted[0], hi = sorted[sorted.length - 1];
  const finding = t.finding(eur(FINDING_PRICE, locale), eur(lo.tax[i], locale), lo.label,
    eur(hi.tax[i], locale), hi.label, eur(hi.tax[i] - lo.tax[i], locale));

  const rateText = r => r.flat != null ? t.flat(num(r.flat, locale)) : t.banded(num(r.min, locale), num(r.max, locale));
  const table = {
    caption: t.caption,
    head: [t.region, t.rate, ...PRICES.map(p => t.taxOn(eur(p, locale)))],
    rows: [...ITP_ROWS].sort((a, b) => a.label.localeCompare(b.label, 'es'))
      .map(r => [r.label + (r.status === 'partial' ? ' *' : r.secondary ? ' **' : ''), rateText(r.rate), ...r.tax.map(x => eur(x, locale))]),
    foot: ITP_ROWS.some(r => r.secondary) ? `${t.foot} ${t.foot2}` : t.foot,
  };

  // One link per distinct official source, in table order.
  const seen = new Set();
  const sources = [];
  for (const r of [...ITP_ROWS].sort((a, b) => a.label.localeCompare(b.label, 'es'))) {
    const s = r.source;
    if (!s?.url || seen.has(s.url)) continue;
    seen.add(s.url);
    let host = '';
    try { host = new URL(s.url).hostname.replace(/^www[0-9]?\./, ''); } catch { host = ''; }
    sources.push({ text: `${r.label}: ${[s.ref && !/^Ceded ITP rate/.test(s.ref) ? s.ref : null, host].filter(Boolean).join(', ')}`, url: s.url });
  }
  for (const s of [ITP.minimum_base.source, ITP.foreign_buyer_surcharge.source]) {
    if (s?.url && !seen.has(s.url)) { seen.add(s.url); sources.push({ text: [s.ref, s.name].filter(Boolean).join(', '), url: s.url }); }
  }
  sources.push({ text: t.checked(day(ITP_CHECKED, locale)) });

  return {
    title: t.title, h1: t.h1, description: t.description,
    intro: [t.lead, finding, t.andalucia, t.second, t.base, t.foreign, t.missing],
    table, sources, sourcesLabel: t.sources, hubLabel: t.hub, toolLabel: t.tool,
    lastChecked: ITP_CHECKED,
    citations: sources.filter(s => s.url).map(s => ({ name: s.text, url: s.url })),
  };
}
