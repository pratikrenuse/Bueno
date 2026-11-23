// One data page per region: the purchase tax on a home there, worked out on eleven prices, for a
// resale and for a new build, with the official source for each rate. Plus the short block that
// town and province pages carry about the tax in their region.
//
// WHY
// "What is the transfer tax in Valencia on a 400,000 euro flat" is the shape of question an
// answer engine is asked every day. Each page answers it for one region with the exact figure,
// computed by purchase-costs/costs.js (the same code as the tool, so they cannot disagree), and
// says where the rate comes from. Every region page carries different numbers, rules and sources;
// a region with no confirmed rate gets no page at all rather than a thin one.
//
// The town and province pages (about 3,000 URLs) get a block naming their region's rate and the
// tax on one example price, linking here. That gives each of them a fact that differs by region,
// in their own HTML, where before AI crawlers saw a heading and a method note.

import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeCosts } from '../purchase-costs/costs.js';
import { REGION_LABEL } from '../purchase-costs/handout.js';
import { ANSWERS } from '../answers/answers.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ITP = JSON.parse(readFileSync(join(ROOT, 'rules/itp-ajd.json'), 'utf8'));
const VAT = JSON.parse(readFileSync(join(ROOT, 'rules/vat-igic.json'), 'utf8'));
const IVA = VAT.rules.find(r => r.id === 'vat.newbuild.mainland');
const IGIC = VAT.rules.find(r => r.id === 'igic.canarias');
const IGIC_GENERAL = typeof IGIC?.value === 'object' ? IGIC.value.general : IGIC?.value;
const TABLES = { itp: ITP.itp_resale, ajd: ITP.ajd_new_build, iva: IVA.value, igic: IGIC_GENERAL };

export const REGION_BASE = '/data/purchase-tax';
const PRICES = [100000, 150000, 200000, 250000, 300000, 350000, 400000, 500000, 750000, 1000000, 1500000];
const EXAMPLE = 350000;
const SKIP = new Set(['Ceuta', 'Melilla']);
const usable = s => s === 'verified' || s === 'partial';

// Province key (spain-directory/localities.js) to the region name used in rules/itp-ajd.json.
const PROVINCE_REGION = {
  almeria: 'Andalucia', cadiz: 'Andalucia', cordoba: 'Andalucia', granada: 'Andalucia', huelva: 'Andalucia',
  jaen: 'Andalucia', malaga: 'Andalucia', sevilla: 'Andalucia',
  huesca: 'Aragon', teruel: 'Aragon', zaragoza: 'Aragon',
  asturias: 'Principado de Asturias',
  baleares: 'Illes Balears',
  las_palmas: 'Canarias', santa_cruz_de_tenerife: 'Canarias',
  cantabria: 'Cantabria',
  albacete: 'Castilla-La Mancha', ciudad_real: 'Castilla-La Mancha', cuenca: 'Castilla-La Mancha',
  guadalajara: 'Castilla-La Mancha', toledo: 'Castilla-La Mancha',
  avila: 'Castilla y Leon', burgos: 'Castilla y Leon', leon: 'Castilla y Leon', palencia: 'Castilla y Leon',
  salamanca: 'Castilla y Leon', segovia: 'Castilla y Leon', soria: 'Castilla y Leon', valladolid: 'Castilla y Leon',
  zamora: 'Castilla y Leon',
  barcelona: 'Catalunya', girona: 'Catalunya', lleida: 'Catalunya', tarragona: 'Catalunya',
  alicante: 'Comunitat Valenciana', castellon: 'Comunitat Valenciana', valencia: 'Comunitat Valenciana',
  badajoz: 'Extremadura', caceres: 'Extremadura',
  a_coruna: 'Galicia', lugo: 'Galicia', ourense: 'Galicia', pontevedra: 'Galicia',
  madrid: 'Madrid',
  murcia: 'Region de Murcia',
  navarra: 'Comunidad Foral de Navarra',
  alava: 'Pais Vasco', guipuzcoa: 'Pais Vasco', vizcaya: 'Pais Vasco',
  la_rioja: 'La Rioja',
  ceuta: 'Ceuta', melilla: 'Melilla',
};
export const regionOfProvince = key => PROVINCE_REGION[key] || null;

const SLUG = {
  Andalucia: 'andalucia', Aragon: 'aragon', 'Illes Balears': 'illes-balears', Canarias: 'canarias',
  Cantabria: 'cantabria', 'Castilla-La Mancha': 'castilla-la-mancha', 'Castilla y Leon': 'castilla-y-leon',
  Catalunya: 'catalunya', 'Comunitat Valenciana': 'comunitat-valenciana', Extremadura: 'extremadura',
  Galicia: 'galicia', Madrid: 'madrid', 'Region de Murcia': 'murcia', 'La Rioja': 'la-rioja',
};

// Answers that belong to one region, then answers every buyer needs.
const REGION_ANSWERS = {
  'Comunitat Valenciana': ['itp-rate-valencia-2026', 'do-i-need-a-licence-for-a-holiday-let-in-valencia', 'holiday-let-rules-in-the-valencia-region'],
  Andalucia: ['do-i-need-a-licence-for-a-holiday-let-in-andalucia'],
  'Illes Balears': ['property-transfer-tax-in-mallorca-and-the-balearics', 'holiday-let-registration-number-mallorca'],
  'Region de Murcia': ['do-i-need-a-licence-for-a-holiday-let-in-murcia'],
  Catalunya: ['property-transfer-tax-rate-in-catalonia', 'do-foreign-buyers-pay-20-percent-itp-in-catalonia'],
  Madrid: ['itp-on-a-resale-home-in-madrid'],
  'Castilla-La Mancha': ['property-transfer-tax-in-castilla-la-mancha'],
  Canarias: ['igic-on-a-new-build-holiday-home-canary-islands'],
};
const GENERAL_ANSWERS = ['who-pays-transfer-tax-on-a-resale-home-in-spain', 'do-i-pay-itp-or-iva-when-buying-in-spain',
  'difference-cadastral-value-and-valor-de-referencia', 'how-is-ibi-calculated-in-spain',
  'tax-on-a-spanish-property-you-do-not-rent-out', 'nie-number-form-and-fee', 'iva-on-a-new-build-home-in-spain',
  'do-i-pay-ajd-as-well-as-iva-on-a-new-build-in-spain', 'how-much-does-a-nota-simple-cost-in-spain',
  'who-pays-the-notary-and-registry-when-buying-in-spain'];
const BY_SLUG = Object.fromEntries(ANSWERS.map(a => [a.slug, a]));
for (const s of [...Object.values(REGION_ANSWERS).flat(), ...GENERAL_ANSWERS]) {
  if (!BY_SLUG[s]) throw new Error(`seo/regionPages.js: answer "${s}" does not exist`);
}

const NUM_LOCALE = { en: 'en-GB', no: 'nb-NO', sv: 'sv-SE', de: 'de-DE', fr: 'fr-FR', nl: 'nl-NL' };
const eur = (n, l) => new Intl.NumberFormat(NUM_LOCALE[l], { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const num = (n, l) => new Intl.NumberFormat(NUM_LOCALE[l], { maximumFractionDigits: 2 }).format(n);
const day = (iso, l) => new Intl.DateTimeFormat(NUM_LOCALE[l], { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00:00Z`));

const FR_IN = {
  Madrid: 'à Madrid', Canarias: 'aux Canarias', 'Illes Balears': 'aux Illes Balears', 'La Rioja': 'dans La Rioja',
  'Región de Murcia': 'dans la Región de Murcia', 'Comunitat Valenciana': 'dans la Comunitat Valenciana',
};
const frIn = r => FR_IN[r] || `en ${r}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

const T = {
  en: {
    title: r => `Property purchase tax in ${r} in 2026`,
    h1: r => `Buying a home in ${r}: the purchase tax`,
    description: r => `Transfer tax on a resale home in ${r}, worked out on eleven prices up to €1.5 million, with the new build tax and the official source.`,
    flat: (r, x) => `In ${r}, a resale home bought as a second home is taxed at ${x} percent of the price.`,
    banded: (r, a, b) => `In ${r}, transfer tax on a resale home is charged in bands, from ${a} percent on the first slice up to ${b} percent on the most expensive part of the price.`,
    example: (p, t) => `On a home bought for ${p}, that comes to ${t}.`,
    lowest: n => `That is the lowest of the ${n} regions we cover.`,
    vs: (t, r) => `The lowest of the regions we cover is ${r}, at ${t} on the same price.`,
    partial: 'The general rate is confirmed. Reduced rates in this region are not covered here.',
    secondary: 'The bands come from a secondary source and have not yet been checked against the regional law.',
    valencia: 'Above €1 million we show no figure, because it is not yet confirmed whether the higher band survived the June 2026 cut.',
    newbuildIva: (iva, ajd) => `A new build pays ${iva} percent IVA on the price instead, plus stamp duty (AJD) of ${ajd} percent on the deed.`,
    newbuildIgic: (igic, ajd) => `A new build in the Canary Islands pays IGIC at ${igic} percent instead of IVA, plus stamp duty (AJD) of ${ajd} percent on the deed.`,
    newbuildNoAjd: iva => `A new build pays ${iva} percent IVA on the price instead, plus stamp duty (AJD) at a regional rate we have not confirmed yet, so the new build column is left out.`,
    base: 'The tax is charged on the higher of the price you pay and the Catastro\'s valor de referencia, so treat each figure as the minimum.',
    second: 'Almost every reduced rate needs the home to be the buyer\'s main residence, so none is applied here.',
    foreign: 'No region charges more because the buyer is foreign or lives abroad.',
    caption: r => `Purchase tax on a home in ${r}, by price`,
    price: 'Price', resale: 'Resale home (ITP)', effective: 'Effective rate', newbuild: 'New build (tax and AJD)',
    pct: x => `${x} percent`, none: 'Not confirmed',
    sources: 'Sources', checked: d => `Rates checked against the official sources on ${d}.`,
    national: 'Every region side by side', regionsH2: 'The tax in each region',
    blockH2: t => `Buying a home in ${t}: the purchase tax`,
    blockLink: r => `The purchase tax in ${r} on eleven prices`,
  },
  no: {
    title: r => `Skatt ved boligkjøp i ${r} i 2026`,
    h1: r => `Kjøpe bolig i ${r}: skatten ved kjøp`,
    description: r => `Dokumentavgift på en brukt bolig i ${r} for elleve priser opp til €1,5 millioner, med skatten på nybygg og den offisielle kilden.`,
    flat: (r, x) => `I ${r} betaler du ${x} prosent av kjøpesummen i skatt når du kjøper en brukt bolig som fritidsbolig.`,
    banded: (r, a, b) => `I ${r} beregnes dokumentavgiften på en brukt bolig trinnvis, fra ${a} prosent på den første delen opp til ${b} prosent på den dyreste delen av prisen.`,
    example: (p, t) => `For en bolig kjøpt for ${p} blir det ${t}.`,
    lowest: n => `Det er det laveste av de ${n} regionene vi dekker.`,
    vs: (t, r) => `Den laveste av regionene vi dekker er ${r}, med ${t} på samme pris.`,
    partial: 'Den generelle satsen er bekreftet. Reduserte satser i denne regionen er ikke dekket her.',
    secondary: 'Trinnene kommer fra en sekundærkilde og er ennå ikke kontrollert mot den regionale loven.',
    valencia: 'Over €1 million viser vi ikke noe tall, fordi det ennå ikke er bekreftet om det høyere trinnet overlevde kuttet i juni 2026.',
    newbuildIva: (iva, ajd) => `Et nybygg betaler i stedet ${iva} prosent IVA på prisen, pluss stempelavgift (AJD) på ${ajd} prosent på skjøtet.`,
    newbuildIgic: (igic, ajd) => `Et nybygg på Kanariøyene betaler IGIC på ${igic} prosent i stedet for IVA, pluss stempelavgift (AJD) på ${ajd} prosent på skjøtet.`,
    newbuildNoAjd: iva => `Et nybygg betaler i stedet ${iva} prosent IVA på prisen, pluss stempelavgift (AJD) med en regional sats som ikke er bekreftet ennå, så kolonnen for nybygg er utelatt.`,
    base: 'Skatten beregnes av det høyeste av kjøpesummen og Catastros valor de referencia, så se på hvert tall som et minimum.',
    second: 'Nesten alle reduserte satser krever at boligen er kjøperens hovedbolig, så ingen av dem er brukt her.',
    foreign: 'Ingen region tar mer fordi kjøperen er utenlandsk eller bor i utlandet.',
    caption: r => `Skatt ved kjøp av bolig i ${r}, etter pris`,
    price: 'Pris', resale: 'Brukt bolig (ITP)', effective: 'Effektiv sats', newbuild: 'Nybygg (skatt og AJD)',
    pct: x => `${x} prosent`, none: 'Ikke bekreftet',
    sources: 'Kilder', checked: d => `Satsene er kontrollert mot de offisielle kildene ${d}.`,
    national: 'Alle regioner side om side', regionsH2: 'Skatten i hver region',
    blockH2: t => `Kjøpe bolig i ${t}: skatten ved kjøp`,
    blockLink: r => `Skatten ved boligkjøp i ${r} for elleve priser`,
  },
  sv: {
    title: r => `Skatt vid bostadsköp i ${r} 2026`,
    h1: r => `Köpa bostad i ${r}: skatten vid köp`,
    description: r => `Överlåtelseskatt på en begagnad bostad i ${r} för elva priser upp till €1,5 miljoner, med skatten på nybyggen och den officiella källan.`,
    flat: (r, x) => `I ${r} betalar du ${x} procent av priset i skatt när du köper en begagnad bostad som fritidshus.`,
    banded: (r, a, b) => `I ${r} tas överlåtelseskatten på en begagnad bostad ut i steg, från ${a} procent på den första delen upp till ${b} procent på den dyraste delen av priset.`,
    example: (p, t) => `För en bostad köpt för ${p} blir det ${t}.`,
    lowest: n => `Det är det lägsta av de ${n} regioner vi täcker.`,
    vs: (t, r) => `Lägst av de regioner vi täcker är ${r}, med ${t} på samma pris.`,
    partial: 'Den allmänna skattesatsen är bekräftad. Sänkta skattesatser i regionen tas inte upp här.',
    secondary: 'Stegen kommer från en sekundär källa och är ännu inte kontrollerade mot den regionala lagen.',
    valencia: 'Över €1 miljon visar vi ingen siffra, eftersom det ännu inte är bekräftat om det högre steget finns kvar efter sänkningen i juni 2026.',
    newbuildIva: (iva, ajd) => `Ett nybygge betalar i stället ${iva} procent IVA på priset, plus stämpelskatt (AJD) på ${ajd} procent på köpebrevet.`,
    newbuildIgic: (igic, ajd) => `Ett nybygge på Kanarieöarna betalar IGIC på ${igic} procent i stället för IVA, plus stämpelskatt (AJD) på ${ajd} procent på köpebrevet.`,
    newbuildNoAjd: iva => `Ett nybygge betalar i stället ${iva} procent IVA på priset, plus stämpelskatt (AJD) med en regional sats som ännu inte är bekräftad, så kolumnen för nybyggen är utelämnad.`,
    base: 'Skatten tas ut på det högsta av köpeskillingen och Catastros valor de referencia, så se varje siffra som ett minimum.',
    second: 'Nästan alla sänkta skattesatser kräver att bostaden är köparens permanenta bostad, så ingen av dem används här.',
    foreign: 'Ingen region tar ut mer för att köparen är utländsk eller bor utomlands.',
    caption: r => `Skatt vid köp av bostad i ${r}, efter pris`,
    price: 'Pris', resale: 'Begagnad bostad (ITP)', effective: 'Effektiv skattesats', newbuild: 'Nybygge (skatt och AJD)',
    pct: x => `${x} procent`, none: 'Inte bekräftat',
    sources: 'Källor', checked: d => `Skattesatserna är kontrollerade mot de officiella källorna den ${d}.`,
    national: 'Alla regioner sida vid sida', regionsH2: 'Skatten i varje region',
    blockH2: t => `Köpa bostad i ${t}: skatten vid köp`,
    blockLink: r => `Skatten vid bostadsköp i ${r} för elva priser`,
  },
  de: {
    title: r => `Steuer beim Immobilienkauf in ${r} 2026`,
    h1: r => `Eine Immobilie in ${r} kaufen: die Steuer beim Kauf`,
    description: r => `Grunderwerbsteuer auf eine Bestandsimmobilie in ${r}, für elf Preise bis €1,5 Millionen, mit Neubausteuer und amtlicher Quelle.`,
    flat: (r, x) => `In ${r} zahlen Sie beim Kauf einer Bestandsimmobilie als Zweitwohnung ${x} Prozent des Kaufpreises an Steuer.`,
    banded: (r, a, b) => `In ${r} wird die Grunderwerbsteuer auf eine Bestandsimmobilie gestaffelt erhoben, von ${a} Prozent auf den ersten Teil bis ${b} Prozent auf den teuersten Teil des Preises.`,
    example: (p, t) => `Bei einem Kaufpreis von ${p} ergibt das ${t}.`,
    lowest: n => `Das ist der niedrigste Wert der ${n} Regionen, die wir abdecken.`,
    vs: (t, r) => `Am niedrigsten unter den Regionen, die wir abdecken, ist ${r} mit ${t} beim gleichen Preis.`,
    partial: 'Der allgemeine Satz ist bestätigt. Ermäßigte Sätze dieser Region sind hier nicht berücksichtigt.',
    secondary: 'Die Staffel stammt aus einer Sekundärquelle und ist noch nicht mit dem regionalen Gesetz abgeglichen.',
    valencia: 'Über €1 Million zeigen wir keinen Betrag, weil noch nicht bestätigt ist, ob die höhere Stufe die Senkung vom Juni 2026 überstanden hat.',
    newbuildIva: (iva, ajd) => `Ein Neubau zahlt stattdessen ${iva} Prozent IVA auf den Preis, dazu Stempelsteuer (AJD) von ${ajd} Prozent auf die Urkunde.`,
    newbuildIgic: (igic, ajd) => `Ein Neubau auf den Kanaren zahlt statt IVA die IGIC von ${igic} Prozent, dazu Stempelsteuer (AJD) von ${ajd} Prozent auf die Urkunde.`,
    newbuildNoAjd: iva => `Ein Neubau zahlt stattdessen ${iva} Prozent IVA auf den Preis, dazu Stempelsteuer (AJD) zu einem regionalen Satz, der noch nicht bestätigt ist, deshalb fehlt die Spalte für Neubauten.`,
    base: 'Besteuert wird der höhere Wert aus Kaufpreis und dem valor de referencia des Catastro, verstehen Sie jede Zahl also als Mindestbetrag.',
    second: 'Fast alle ermäßigten Sätze setzen voraus, dass die Immobilie der Hauptwohnsitz des Käufers ist, deshalb ist hier keiner angewendet.',
    foreign: 'Keine Region verlangt mehr, weil der Käufer Ausländer ist oder im Ausland lebt.',
    caption: r => `Steuer beim Kauf einer Immobilie in ${r}, nach Preis`,
    price: 'Preis', resale: 'Bestandsimmobilie (ITP)', effective: 'Effektiver Satz', newbuild: 'Neubau (Steuer und AJD)',
    pct: x => `${x} Prozent`, none: 'Nicht bestätigt',
    sources: 'Quellen', checked: d => `Die Sätze wurden am ${d} mit den amtlichen Quellen abgeglichen.`,
    national: 'Alle Regionen im Vergleich', regionsH2: 'Die Steuer in jeder Region',
    blockH2: t => `Eine Immobilie in ${t} kaufen: die Steuer beim Kauf`,
    blockLink: r => `Die Steuer beim Immobilienkauf in ${r} für elf Preise`,
  },
  fr: {
    title: r => `Impôt à l'achat d'un bien ${frIn(r)} en 2026`,
    h1: r => `Acheter un logement ${frIn(r)} : l'impôt à l'achat`,
    description: r => `L'impôt de mutation sur un logement ancien ${frIn(r)} pour onze prix jusqu'à 1,5 million €, avec le neuf et la source officielle.`,
    flat: (r, x) => `${cap(frIn(r))}, l'achat d'un logement ancien comme résidence secondaire est imposé à ${x} pour cent du prix.`,
    banded: (r, a, b) => `${cap(frIn(r))}, l'impôt de mutation sur un logement ancien est calculé par tranches, de ${a} pour cent sur la première tranche jusqu'à ${b} pour cent sur la partie la plus chère du prix.`,
    example: (p, t) => `Pour un logement acheté ${p}, cela fait ${t}.`,
    lowest: n => `C'est le montant le plus bas des ${n} régions que nous couvrons.`,
    vs: (t, r) => `La région la moins chère parmi celles que nous couvrons est ${r}, avec ${t} pour le même prix.`,
    partial: 'Le taux général est confirmé. Les taux réduits de cette région ne sont pas traités ici.',
    secondary: "Les tranches proviennent d'une source secondaire et n'ont pas encore été vérifiées dans la loi régionale.",
    valencia: "Au-delà d'un million d'euros, nous n'affichons aucun montant, car il n'est pas encore confirmé que la tranche supérieure a survécu à la baisse de juin 2026.",
    newbuildIva: (iva, ajd) => `Un logement neuf paie à la place ${iva} pour cent d'IVA sur le prix, plus un droit de timbre (AJD) de ${ajd} pour cent sur l'acte.`,
    newbuildIgic: (igic, ajd) => `Un logement neuf aux Canaries paie l'IGIC à ${igic} pour cent au lieu de l'IVA, plus un droit de timbre (AJD) de ${ajd} pour cent sur l'acte.`,
    newbuildNoAjd: iva => `Un logement neuf paie à la place ${iva} pour cent d'IVA sur le prix, plus un droit de timbre (AJD) à un taux régional pas encore confirmé, la colonne du neuf est donc omise.`,
    base: "L'impôt est calculé sur le montant le plus élevé entre le prix payé et la valor de referencia du Catastro, considérez donc chaque chiffre comme un minimum.",
    second: "Presque tous les taux réduits exigent que le logement soit la résidence principale de l'acheteur, aucun n'est donc appliqué ici.",
    foreign: "Aucune région ne prélève davantage parce que l'acheteur est étranger ou vit à l'étranger.",
    caption: r => `Impôt sur l'achat d'un logement ${frIn(r)}, selon le prix`,
    price: 'Prix', resale: 'Logement ancien (ITP)', effective: 'Taux effectif', newbuild: 'Logement neuf (impôt et AJD)',
    pct: x => `${x} pour cent`, none: 'Non confirmé',
    sources: 'Sources', checked: d => `Les taux ont été vérifiés auprès des sources officielles le ${d}.`,
    national: 'Toutes les régions côte à côte', regionsH2: "L'impôt dans chaque région",
    blockH2: t => `Acheter un logement à ${t} : l'impôt à l'achat`,
    blockLink: r => `L'impôt sur l'achat d'un logement ${frIn(r)} sur onze prix`,
  },
  nl: {
    title: r => `Belasting bij woningaankoop in ${r} in 2026`,
    h1: r => `Een woning kopen in ${r}: de belasting bij aankoop`,
    description: r => `Overdrachtsbelasting op een bestaande woning in ${r} voor elf prijzen tot €1,5 miljoen, met nieuwbouw en de officiële bron.`,
    flat: (r, x) => `In ${r} betaalt u ${x} procent van de prijs aan belasting als u een bestaande woning als tweede woning koopt.`,
    banded: (r, a, b) => `In ${r} wordt de overdrachtsbelasting op een bestaande woning in schijven geheven, van ${a} procent op het eerste deel tot ${b} procent op het duurste deel van de prijs.`,
    example: (p, t) => `Voor een woning gekocht voor ${p} komt dat uit op ${t}.`,
    lowest: n => `Dat is het laagste van de ${n} regio's die we behandelen.`,
    vs: (t, r) => `Het laagste van de regio's die we behandelen is ${r}, met ${t} op dezelfde prijs.`,
    partial: 'Het algemene tarief is bevestigd. Verlaagde tarieven in deze regio worden hier niet behandeld.',
    secondary: 'De schijven komen uit een secundaire bron en zijn nog niet gecontroleerd aan de hand van de regionale wet.',
    valencia: 'Boven €1 miljoen tonen we geen bedrag, omdat nog niet is bevestigd of de hogere schijf de verlaging van juni 2026 heeft overleefd.',
    newbuildIva: (iva, ajd) => `Een nieuwbouwwoning betaalt in plaats daarvan ${iva} procent IVA over de prijs, plus zegelbelasting (AJD) van ${ajd} procent over de akte.`,
    newbuildIgic: (igic, ajd) => `Een nieuwbouwwoning op de Canarische Eilanden betaalt IGIC van ${igic} procent in plaats van IVA, plus zegelbelasting (AJD) van ${ajd} procent over de akte.`,
    newbuildNoAjd: iva => `Een nieuwbouwwoning betaalt in plaats daarvan ${iva} procent IVA over de prijs, plus zegelbelasting (AJD) tegen een regionaal tarief dat nog niet is bevestigd, dus de kolom voor nieuwbouw is weggelaten.`,
    base: 'De belasting wordt berekend over het hoogste van de koopprijs en de valor de referencia van het Catastro, zie elk bedrag dus als een minimum.',
    second: 'Bijna elk verlaagd tarief vereist dat de woning de hoofdverblijfplaats van de koper is, dus er is hier geen toegepast.',
    foreign: 'Geen enkele regio rekent meer omdat de koper buitenlander is of in het buitenland woont.',
    caption: r => `Belasting bij aankoop van een woning in ${r}, per prijs`,
    price: 'Prijs', resale: 'Bestaande woning (ITP)', effective: 'Effectief tarief', newbuild: 'Nieuwbouw (belasting en AJD)',
    pct: x => `${x} procent`, none: 'Niet bevestigd',
    sources: 'Bronnen', checked: d => `De tarieven zijn op ${d} gecontroleerd aan de hand van de officiële bronnen.`,
    national: 'Alle regio\'s naast elkaar', regionsH2: 'De belasting in elke regio',
    blockH2: t => `Een woning kopen in ${t}: de belasting bij aankoop`,
    blockLink: r => `De belasting bij aankoop van een woning in ${r} op elf prijzen`,
  },
};

const resaleTax = (region, price) => {
  const o = computeCosts({ region, kind: 'resale', price }, TABLES);
  return o.gaps.length ? null : o.total;
};
const newbuildTax = (region, price) => {
  const o = computeCosts({ region, kind: 'newbuild', price }, TABLES);
  return o.gaps.length ? null : o.total;
};

// The regions that get a page: a usable ITP rate, not Ceuta or Melilla.
export const REGION_ROWS = ITP.itp_resale
  .filter(r => usable(r.status) && !SKIP.has(r.region) && SLUG[r.region])
  .map(r => {
    const ajd = ITP.ajd_new_build.find(j => j.region === r.region && usable(j.status) && typeof j.rate === 'number') || null;
    return {
      region: r.region, slug: SLUG[r.region], label: REGION_LABEL[r.region] || r.region,
      status: r.status, secondary: /secondary source/i.test(r.notes || ''),
      flat: r.banded && r.bands ? null : r.general,
      min: r.banded && r.bands ? Math.min(...r.bands.map(b => b.rate)) : null,
      max: r.banded && r.bands ? Math.max(...r.bands.map(b => b.rate)) : null,
      source: r.source, ajd,
    };
  });
const ROW_BY_REGION = Object.fromEntries(REGION_ROWS.map(r => [r.region, r]));

export const regionPath = region => ROW_BY_REGION[region] ? `${REGION_BASE}/${ROW_BY_REGION[region].slug}` : null;
export const regionLabel = region => ROW_BY_REGION[region]?.label || null;

function lowestAt(price) {
  let best = null;
  for (const r of REGION_ROWS) {
    const t = resaleTax(r.region, price);
    if (t != null && (!best || t < best.t)) best = { t, label: r.label, region: r.region };
  }
  return best;
}

function rateSentence(t, row, locale) {
  return row.flat != null ? t.flat(row.label, num(row.flat, locale)) : t.banded(row.label, num(row.min, locale), num(row.max, locale));
}

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www[0-9]?\./, ''); } catch { return ''; }
}

export function regionPage(region, locale) {
  const row = ROW_BY_REGION[region];
  const t = T[locale];
  if (!row || !t) return null;
  const ex = resaleTax(region, EXAMPLE);
  const low = lowestAt(EXAMPLE);
  const intro = [rateSentence(t, row, locale), t.example(eur(EXAMPLE, locale), eur(ex, locale))];
  intro.push(low.region === region ? t.lowest(REGION_ROWS.length) : t.vs(eur(low.t, locale), low.label));
  if (row.status === 'partial') intro.push(t.partial);
  if (row.secondary) intro.push(t.secondary);
  if (region === 'Comunitat Valenciana') intro.push(t.valencia);
  const nbProbe = newbuildTax(region, EXAMPLE);
  if (nbProbe != null && row.ajd) {
    intro.push(region === 'Canarias' ? t.newbuildIgic(num(TABLES.igic, locale), num(row.ajd.rate, locale)) : t.newbuildIva(num(TABLES.iva, locale), num(row.ajd.rate, locale)));
  } else {
    intro.push(t.newbuildNoAjd(num(TABLES.iva, locale)));
  }
  intro.push(t.base, t.second, t.foreign);

  const showNb = nbProbe != null;
  const head = [t.price, t.resale, t.effective, ...(showNb ? [t.newbuild] : [])];
  const rows = PRICES.map(p => {
    const r = resaleTax(region, p);
    const nb = showNb ? newbuildTax(region, p) : null;
    return [eur(p, locale), r == null ? t.none : eur(r, locale),
      r == null ? t.none : t.pct(num(Math.round((r / p) * 10000) / 100, locale)),
      ...(showNb ? [nb == null ? t.none : eur(nb, locale)] : [])];
  });

  const sources = [];
  const seen = new Set();
  const push = (s, label) => {
    if (!s?.url || seen.has(s.url)) return;
    seen.add(s.url);
    sources.push({ text: `${label}: ${[s.ref && !/^Ceded ITP rate/.test(s.ref) ? s.ref : null, hostOf(s.url)].filter(Boolean).join(', ')}`, url: s.url });
  };
  push(row.source, 'ITP');
  if (row.ajd) push(row.ajd.source, 'AJD');
  if (showNb) push(region === 'Canarias' ? IGIC.source : IVA.source, region === 'Canarias' ? 'IGIC' : 'IVA');
  push(ITP.minimum_base.source, 'Valor de referencia');
  push(ITP.foreign_buyer_surcharge.source, 'Non-resident buyers');
  const dates = [row.source?.read_on, row.ajd?.source?.read_on, ITP.minimum_base.source.read_on].filter(Boolean).sort();
  const checked = dates[dates.length - 1];
  sources.push({ text: t.checked(day(checked, locale)) });

  const answers = [...(REGION_ANSWERS[region] || []), ...GENERAL_ANSWERS].map(s => BY_SLUG[s]);
  return {
    title: t.title(row.label), h1: t.h1(row.label), description: t.description(row.label),
    intro, table: { caption: t.caption(row.label), head, rows }, sources, sourcesLabel: t.sources,
    lastChecked: checked, citations: sources.filter(s => s.url).map(s => ({ name: s.text, url: s.url })),
    answers, nationalLabel: t.national,
  };
}

// Links from the national table to each region page.
export function regionLinks(locale, lp) {
  const t = T[locale];
  return {
    h2: t.regionsH2,
    links: [...REGION_ROWS].sort((a, b) => a.label.localeCompare(b.label, 'es'))
      .map(r => ({ href: lp(locale, `${REGION_BASE}/${r.slug}`), label: t.h1(r.label) })),
  };
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// The block a town or province page carries about the purchase tax in its region, plus two
// answers: one about that region where we have one, one every buyer needs, rotated by place.
export function placeTaxBlock({ provinceKey, place, seed, locale, lp }) {
  const region = regionOfProvince(provinceKey);
  const row = region && ROW_BY_REGION[region];
  const t = T[locale];
  if (!row || !t) return null;
  const ex = resaleTax(region, EXAMPLE);
  const p = [rateSentence(t, row, locale), t.example(eur(EXAMPLE, locale), eur(ex, locale)), t.base];
  const blocks = [{ h2: t.blockH2(place), p, link: { href: lp(locale, `${REGION_BASE}/${row.slug}`), label: t.blockLink(row.label) } }];
  const h = hash(seed);
  const own = REGION_ANSWERS[region] || [];
  const picks = [];
  if (own.length) picks.push(own[h % own.length]);
  const gen = GENERAL_ANSWERS[(h >>> 3) % GENERAL_ANSWERS.length];
  picks.push(gen);
  if (picks.length < 2) picks.push(GENERAL_ANSWERS[((h >>> 3) + 1) % GENERAL_ANSWERS.length]);
  const faq = [...new Set(picks)].map(s => BY_SLUG[s]).map(a => ({ q: a.q[locale], a: a.a[locale], href: lp(locale, `/answers/${a.slug}`) }));
  return { blocks, faq };
}
