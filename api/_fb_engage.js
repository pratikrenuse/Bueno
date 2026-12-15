// What the publisher does on an engagement day (14 December 2026).
//
// Since 15 December 2026 the profiles post every other day (api/_fb_calendar.js). On the day in
// between, every Instagram, Facebook and X profile spends about fifteen minutes being a normal,
// active person: answering the comments on the last post, liking and commenting on other people's
// posts about life and property in Spain, and following a few relevant accounts. That is what
// makes the accounts grow, and what keeps the platforms from treating them as post-only bots.
//
// Everything here is in the profile's own language, never mentions a brand, a site or a link,
// and is written as Maria, a woman who lives in Spain. The hashtags, searches and comment lines
// rotate, so no account repeats the same comment within a fortnight.
//
// LIMITS (per account, per day), kept well under what the platforms tolerate, so no account is
// restricted: at most 20 likes, 5 comments, 5 follows and 1 repost, spread over the session.

export const ENGAGE_HASHTAGS = {
  "en": [
    "#spain",
    "#costadelsol",
    "#costablanca",
    "#expatlife",
    "#livinginspain",
    "#movingtospain",
    "#mallorca",
    "#malaga",
    "#alicante",
    "#spainlife"
  ],
  "no": [
    "#spania",
    "#albir",
    "#alfazdelpi",
    "#torrevieja",
    "#costablanca",
    "#livetispania",
    "#nordmenniutlandet",
    "#grancanaria",
    "#mallorca",
    "#benidorm"
  ],
  "sv": [
    "#spanien",
    "#costadelsol",
    "#marbella",
    "#torrevieja",
    "#fuengirola",
    "#livetispanien",
    "#svenskariutlandet",
    "#costablanca",
    "#malaga",
    "#alicante"
  ],
  "da": [
    "#spanien",
    "#costadelsol",
    "#torrevieja",
    "#costablanca",
    "#danskeriudlandet",
    "#livetispanien",
    "#mallorca",
    "#malaga",
    "#alicante",
    "#benidorm"
  ],
  "de": [
    "#spanien",
    "#mallorca",
    "#costablanca",
    "#auswandernspanien",
    "#lebeninspanien",
    "#auswandern",
    "#costadelsol",
    "#teneriffa",
    "#valencia",
    "#alicante"
  ],
  "fr": [
    "#espagne",
    "#expatespagne",
    "#vivreenespagne",
    "#costablanca",
    "#alicante",
    "#valence",
    "#barcelone",
    "#malaga",
    "#costadelsol",
    "#andalousie"
  ],
  "nl": [
    "#spanje",
    "#costablanca",
    "#woneninspanje",
    "#emigrerennaarspanje",
    "#costadelsol",
    "#alicante",
    "#malaga",
    "#benidorm",
    "#torrevieja",
    "#andalusie"
  ]
};

// What to search for on X, where hashtags matter less than words.
export const ENGAGE_X_SEARCH = {
  "en": [
    "living in Spain",
    "property in Spain",
    "Costa del Sol",
    "expats Spain"
  ],
  "no": [
    "bolig i Spania",
    "bo i Spania",
    "Costa Blanca",
    "Alfaz del Pi"
  ],
  "sv": [
    "bo i Spanien",
    "bostad i Spanien",
    "Costa del Sol",
    "Torrevieja"
  ],
  "da": [
    "bolig i Spanien",
    "bo i Spanien",
    "Costa Blanca",
    "Torrevieja"
  ],
  "de": [
    "Immobilie Spanien",
    "leben in Spanien",
    "Mallorca Immobilien",
    "auswandern Spanien"
  ],
  "fr": [
    "vivre en Espagne",
    "immobilier Espagne",
    "Costa Blanca",
    "expatrié Espagne"
  ],
  "nl": [
    "wonen in Spanje",
    "huis in Spanje",
    "Costa Blanca",
    "emigreren Spanje"
  ]
};

// Comment lines to leave on other people's posts, adapted to each post, never pasted twice
// on one account in a day.
export const ENGAGE_COMMENTS = {
  "en": [
    "This is so useful. Most people only find this out after they have bought.",
    "Thank you for sharing this. I wish someone had told me this in my first year here.",
    "Such a good point about the community fees. They catch so many owners out.",
    "Love this place. How long have you been living in Spain?",
    "This is exactly the kind of thing people underestimate when they move here.",
    "Great tip. I always tell friends to ask for the Nota Simple before anything else.",
    "Beautiful photo. Which part of the coast is this?",
    "So true. The paperwork is the hardest part, but it gets easier.",
    "Really helpful, thank you. I am saving this for later.",
    "I had no idea about this. Do you know if it applies in every region?",
    "This made my day. Spain really does start to feel like home after a while.",
    "Good reminder for anyone who lets their place. The rules keep changing."
  ],
  "no": [
    "Dette er så nyttig. De fleste finner det ut først etter at de har kjøpt.",
    "Takk for at du deler. Skulle ønske noen hadde fortalt meg dette det første året her.",
    "Så bra poeng om fellesutgiftene. De overrasker veldig mange eiere.",
    "Nydelig sted. Hvor lenge har du bodd i Spania?",
    "Dette er akkurat den typen ting folk undervurderer når de flytter hit.",
    "Godt tips. Jeg sier alltid til venner at de skal be om en Nota Simple før alt annet.",
    "Så fint bilde. Hvilken del av kysten er dette?",
    "Så sant. Papirarbeidet er det vanskeligste, men det blir lettere.",
    "Veldig nyttig, takk. Jeg lagrer dette til senere.",
    "Dette visste jeg ikke. Vet du om det gjelder i alle regioner?",
    "Dette gjorde dagen min. Spania begynner virkelig å føles som hjemme etter en stund.",
    "God påminnelse for alle som leier ut. Reglene endrer seg hele tiden."
  ],
  "sv": [
    "Det här är så användbart. De flesta upptäcker det först efter att de har köpt.",
    "Tack för att du delar. Jag önskar att någon hade sagt det här till mig mitt första år här.",
    "Så bra poäng om föreningsavgifterna. De överraskar väldigt många ägare.",
    "Underbart ställe. Hur länge har du bott i Spanien?",
    "Det här är precis den sortens sak som folk underskattar när de flyttar hit.",
    "Bra tips. Jag säger alltid till vänner att be om en Nota Simple före allt annat.",
    "Så fin bild. Vilken del av kusten är det här?",
    "Så sant. Pappersarbetet är det svåraste, men det blir lättare.",
    "Verkligen hjälpsamt, tack. Jag sparar det här till senare.",
    "Det här visste jag inte. Vet du om det gäller i alla regioner?",
    "Det här gjorde min dag. Spanien börjar verkligen kännas som hemma efter ett tag.",
    "Bra påminnelse för alla som hyr ut. Reglerna ändras hela tiden."
  ],
  "da": [
    "Det her er så brugbart. De fleste finder først ud af det, efter de har købt.",
    "Tak, fordi du deler. Jeg ville ønske, nogen havde fortalt mig det her mit første år her.",
    "Så god pointe om fællesudgifterne. De overrasker rigtig mange ejere.",
    "Skønt sted. Hvor længe har du boet i Spanien?",
    "Det her er præcis den slags ting, folk undervurderer, når de flytter hertil.",
    "Godt tip. Jeg siger altid til venner, at de skal bede om en Nota Simple før alt andet.",
    "Så smukt billede. Hvilken del af kysten er det her?",
    "Så sandt. Papirarbejdet er det sværeste, men det bliver lettere.",
    "Rigtig brugbart, tak. Jeg gemmer det her til senere.",
    "Det vidste jeg ikke. Ved du, om det gælder i alle regioner?",
    "Det her gjorde min dag. Spanien begynder virkelig at føles som hjemme efter et stykke tid.",
    "God påmindelse til alle, der lejer ud. Reglerne ændrer sig hele tiden."
  ],
  "de": [
    "Das ist so hilfreich. Die meisten merken das erst, nachdem sie gekauft haben.",
    "Danke fürs Teilen. Ich wünschte, mir hätte das jemand in meinem ersten Jahr hier gesagt.",
    "Guter Punkt mit den Gemeinschaftskosten. Die überraschen so viele Eigentümer.",
    "Wunderschön dort. Wie lange lebst du schon in Spanien?",
    "Genau so etwas unterschätzen die Leute, wenn sie hierherziehen.",
    "Toller Tipp. Ich sage Freunden immer, sie sollen vor allem anderen nach der Nota Simple fragen.",
    "So ein schönes Foto. Welcher Teil der Küste ist das?",
    "So wahr. Der Papierkram ist das Schwierigste, aber es wird leichter.",
    "Wirklich hilfreich, danke. Ich speichere mir das für später.",
    "Das wusste ich nicht. Weißt du, ob das in jeder Region gilt?",
    "Das hat meinen Tag gerettet. Spanien fühlt sich nach einer Weile wirklich wie zu Hause an.",
    "Gute Erinnerung für alle, die vermieten. Die Regeln ändern sich ständig."
  ],
  "fr": [
    "C'est tellement utile. La plupart des gens le découvrent seulement après avoir acheté.",
    "Merci de partager. J'aurais aimé qu'on me dise ça pendant ma première année ici.",
    "Très bonne remarque sur les charges de copropriété. Elles surprennent tellement de propriétaires.",
    "J'adore cet endroit. Depuis combien de temps vivez-vous en Espagne ?",
    "C'est exactement le genre de chose que les gens sous-estiment en arrivant ici.",
    "Super conseil. Je dis toujours à mes amis de demander la Nota Simple avant tout le reste.",
    "Très belle photo. Quelle partie de la côte est-ce ?",
    "Tellement vrai. Les papiers sont le plus difficile, mais ça devient plus simple.",
    "Vraiment utile, merci. Je l'enregistre pour plus tard.",
    "Je ne savais pas du tout. Savez-vous si ça s'applique dans toutes les régions ?",
    "Ça m'a fait plaisir. L'Espagne finit vraiment par devenir chez soi après un moment.",
    "Bon rappel pour tous ceux qui louent leur logement. Les règles changent sans arrêt."
  ],
  "nl": [
    "Dit is zo nuttig. De meeste mensen ontdekken dit pas nadat ze hebben gekocht.",
    "Dank je voor het delen. Ik wou dat iemand me dit in mijn eerste jaar hier had verteld.",
    "Heel goed punt over de bijdrage aan de vereniging. Die verrast zoveel eigenaren.",
    "Prachtige plek. Hoe lang woon je al in Spanje?",
    "Dit is precies het soort ding dat mensen onderschatten als ze hierheen verhuizen.",
    "Goede tip. Ik zeg altijd tegen vrienden dat ze eerst om een Nota Simple moeten vragen.",
    "Wat een mooie foto. Welk deel van de kust is dit?",
    "Zo waar. Het papierwerk is het moeilijkst, maar het wordt makkelijker.",
    "Echt nuttig, dank je. Ik bewaar dit voor later.",
    "Dit wist ik niet. Weet je of het in elke regio geldt?",
    "Dit maakte mijn dag. Spanje gaat na een tijdje echt als thuis voelen.",
    "Goede herinnering voor iedereen die verhuurt. De regels veranderen steeds."
  ]
};

export const ENGAGE_LIMITS = { likes: 20, comments: 5, follows: 5, reposts: 1 };

const pick = (list, start, n) => Array.from({ length: n }, (_, i) => list[(start + i) % list.length]);

// What one language does on engagement day number k (1, 2, 3...). Each day moves on through the
// lists, so a fortnight of engagement days uses every line before any comes back.
export function engageFor(lang, k) {
  const i = Math.max(0, (k || 1) - 1);
  return {
    hashtags: pick(ENGAGE_HASHTAGS[lang], i * 3, 3),
    xSearch: pick(ENGAGE_X_SEARCH[lang], i * 2, 2),
    comments: pick(ENGAGE_COMMENTS[lang], i * 4, 4),
  };
}
