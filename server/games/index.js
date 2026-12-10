// Verzeichnis aller Spiele. Neue Spiele werden hier eingetragen.

const PubQuiz = require('./pubquiz');
const JustOne = require('./justone');
const StadtLandFluss = require('./stadtlandfluss');
const KreuzQuer = require('./kreuzquer');
const Karaoke = require('./karaoke');
const DrKroko = require('./drkroko');
const Musikzeitreise = require('./musikzeitreise');
const Wuerfelbecher = require('./wuerfelbecher');
const Alias = require('./alias');
const SagsAnders = require('./sagsanders');
const Montagsmaler = require('./montagsmaler');
const BluffQuiz = require('./bluffquiz');
const Wuerfelfuchs = require('./wuerfelfuchs');
const Freundeskala = require('./freundeskala');
const Sieben = require('./sieben');
const Gleichgesinnt = require('./gleichgesinnt');
const Memekoenig = require('./memekoenig');
const EinsBisZehn = require('./einsbiszehn');
const Maexchen = require('./maexchen');
const Muehle = require('./muehle');
const Hundsgemein = require('./hundsgemein');
const Backgammon = require('./backgammon');
const SumoZoo = require('./sumozoo');
const Kampfschafe = require('./kampfschafe');
const Rps = require('./rps');
const Schach = require('./schach');
const MinispielParty = require('./minispielparty');
const Durak = require('./durak');
const Werwoerter = require('./werwoerter');

const games = {
  pubquiz: PubQuiz,
  justone: JustOne,
  stadtlandfluss: StadtLandFluss,
  kreuzquer: KreuzQuer,
  karaoke: Karaoke,
  drkroko: DrKroko,
  musikzeitreise: Musikzeitreise,
  wuerfelbecher: Wuerfelbecher,
  alias: Alias,
  sagsanders: SagsAnders,
  montagsmaler: Montagsmaler,
  bluffquiz: BluffQuiz,
  wuerfelfuchs: Wuerfelfuchs,
  freundeskala: Freundeskala,
  sieben: Sieben,
  gleichgesinnt: Gleichgesinnt,
  memekoenig: Memekoenig,
  einsbiszehn: EinsBisZehn,
  maexchen: Maexchen,
  muehle: Muehle,
  hundsgemein: Hundsgemein,
  backgammon: Backgammon,
  sumozoo: SumoZoo,
  kampfschafe: Kampfschafe,
  rps: Rps,
  schach: Schach,
  minispielparty: MinispielParty,
  durak: Durak,
  werwoerter: Werwoerter,
};

// Platzhalter für die Startseite, bis die Spiele gebaut sind
const comingSoon = [
  { id: 'werbinich', name: 'Wer bin ich?', icon: '🕵️', description: 'Errate die Figur auf deiner Stirn.', available: false },
];

function list() {
  return [...Object.values(games).map((G) => G.meta()), ...comingSoon];
}

module.exports = { games, list };
