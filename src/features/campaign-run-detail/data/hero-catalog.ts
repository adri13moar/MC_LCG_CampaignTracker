/**
 * Static hero catalog transcribed from `.sources/data/superheroes/superheroesData.json`.
 * `heroePrintedHp` is read live and is never persisted in a campaign run.
 */
export interface HeroCatalogEntry {
  heroeId: string;
  heroeName: string;
  heroeAlterEgo: string;
  heroePrintedHp: number;
}

export const HERO_CATALOG: readonly HeroCatalogEntry[] = [
  { heroeId: "ADWA", heroeName: "Adam Warlock", heroeAlterEgo: "Adam Warlock", heroePrintedHp: 11 },
  { heroeId: "ANGE", heroeName: "Ángel", heroeAlterEgo: "Warren Worthington III", heroePrintedHp: 12 },
  { heroeId: "WASP", heroeName: "Avispa", heroeAlterEgo: "Janet van Dyne", heroePrintedHp: 11 },
  { heroeId: "BISH", heroeName: "Bishop", heroeAlterEgo: "Lucas Bishop", heroePrintedHp: 12 },
  { heroeId: "SCWI", heroeName: "Bruja Escarlata", heroeAlterEgo: "Wanda Maximoff", heroePrintedHp: 10 },
  { heroeId: "CABL", heroeName: "Cable", heroeAlterEgo: "Nathan Summers", heroePrintedHp: 12 },
  { heroeId: "CAAM", heroeName: "Capitán América", heroeAlterEgo: "Steve Rogers", heroePrintedHp: 11 },
  { heroeId: "CAMA", heroeName: "Capitana Marvel", heroeAlterEgo: "Carol Danvers", heroePrintedHp: 12 },
  { heroeId: "CYCL", heroeName: "Cíclope", heroeAlterEgo: "Scott Summers", heroePrintedHp: 10 },
  { heroeId: "COLO", heroeName: "Coloso", heroeAlterEgo: "Pietr Rasputin", heroePrintedHp: 14 },
  { heroeId: "DARE", heroeName: "Daredevil", heroeAlterEgo: "Matt Murdock", heroePrintedHp: 10 },
  { heroeId: "DREX", heroeName: "Doctor Extraño", heroeAlterEgo: "Stephen Strange", heroePrintedHp: 10 },
  { heroeId: "DOMI", heroeName: "Dominó", heroeAlterEgo: "Neena Thurman", heroePrintedHp: 10 },
  { heroeId: "DRAX", heroeName: "Drax", heroeAlterEgo: "Drax", heroePrintedHp: 14 },
  { heroeId: "ECHO", heroeName: "Echo", heroeAlterEgo: "Maya López", heroePrintedHp: 9 },
  { heroeId: "PHOE", heroeName: "Fénix", heroeAlterEgo: "Jean Grey", heroePrintedHp: 9 },
  { heroeId: "GAMB", heroeName: "Gambito", heroeAlterEgo: "Remy LeBeau", heroePrintedHp: 10 },
  { heroeId: "GAMO", heroeName: "Gamora", heroeAlterEgo: "Gamora", heroePrintedHp: 10 },
  { heroeId: "SHAD", heroeName: "Gatasombra", heroeAlterEgo: "Kitty Pride", heroePrintedHp: 10 },
  { heroeId: "GHSP", heroeName: "Ghost-Spider", heroeAlterEgo: "Gwen Stacy", heroePrintedHp: 9 },
  { heroeId: "GROO", heroeName: "Groot", heroeAlterEgo: "Groot", heroePrintedHp: 10 },
  { heroeId: "FALC", heroeName: "Halcón", heroeAlterEgo: "Sam Wilson", heroePrintedHp: 11 },
  { heroeId: "HERC", heroeName: "Hércules", heroeAlterEgo: "Hércules", heroePrintedHp: 14 },
  { heroeId: "ICMA", heroeName: "Hombre de Hielo", heroeAlterEgo: "Bobby Drake", heroePrintedHp: 11 },
  { heroeId: "ANMA", heroeName: "Hombre Hormiga", heroeAlterEgo: "Scott Lang", heroePrintedHp: 12 },
  { heroeId: "WOMA", heroeName: "Hombre Maravilla", heroeAlterEgo: "Simon Williams", heroePrintedHp: 12 },
  { heroeId: "HULK", heroeName: "Hulk", heroeAlterEgo: "Bruce Banner", heroePrintedHp: 18 },
  { heroeId: "SHHU", heroeName: "Hulka", heroeAlterEgo: "Jennifer Walters", heroePrintedHp: 15 },
  { heroeId: "HUKL", heroeName: "Hulkling", heroeAlterEgo: "Teddy Altman", heroePrintedHp: 13 },
  { heroeId: "IRMN", heroeName: "Iron Man", heroeAlterEgo: "Tony Stark", heroePrintedHp: 9 },
  { heroeId: "IRHE", heroeName: "Ironheart", heroeAlterEgo: "Riri Williams", heroePrintedHp: 10 },
  { heroeId: "JEJO", heroeName: "Jessica Jones", heroeAlterEgo: "Jessica Jones", heroePrintedHp: 10 },
  { heroeId: "JUBE", heroeName: "Júbilo", heroeAlterEgo: "Jubilation Lee", heroePrintedHp: 10 },
  { heroeId: "WOLV", heroeName: "Lobezno", heroeAlterEgo: "Logan", heroePrintedHp: 10 },
  { heroeId: "MAGI", heroeName: "Magik", heroeAlterEgo: "Illyana Rasputin", heroePrintedHp: 10 },
  { heroeId: "LUCA", heroeName: "Luke Cage", heroeAlterEgo: "Luke Cage", heroePrintedHp: 10 },
  { heroeId: "MAGN", heroeName: "Magneto", heroeAlterEgo: "Erik Lehnsherr", heroePrintedHp: 10 },
  { heroeId: "RORA", heroeName: "Mapache Cohete", heroeAlterEgo: "Mapache Cohete", heroePrintedHp: 9 },
  { heroeId: "WARM", heroeName: "Máquina de Guerra", heroeAlterEgo: "James Rhodes", heroePrintedHp: 10 },
  { heroeId: "MAHI", heroeName: "Maria Hill", heroeAlterEgo: "Maria Hill", heroePrintedHp: 9 },
  { heroeId: "PSYL", heroeName: "Mariposa Mental", heroeAlterEgo: "Betsy Braddock", heroePrintedHp: 10 },
  { heroeId: "DEPO", heroeName: "Masacre", heroeAlterEgo: "Wade Wilson", heroePrintedHp: 9 },
  { heroeId: "QUIQ", heroeName: "Mercurio", heroeAlterEgo: "Pietro Maximoff", heroePrintedHp: 9 },
  { heroeId: "MIMA", heroeName: "Miss Marvel", heroeAlterEgo: "Kamala Khan", heroePrintedHp: 10 },
  { heroeId: "NEBU", heroeName: "Nébula", heroeAlterEgo: "Nébula", heroePrintedHp: 9 },
  { heroeId: "NIFU", heroeName: "Nick Furia", heroeAlterEgo: "Nick Furia", heroePrintedHp: 10 },
  { heroeId: "NOVA", heroeName: "Nova", heroeAlterEgo: "Sam Alexander", heroePrintedHp: 10 },
  { heroeId: "HAWK", heroeName: "Ojo de Halcón", heroeAlterEgo: "Clint Barton", heroePrintedHp: 9 },
  { heroeId: "BPSH", heroeName: "Pantera Negra (Shuri)", heroeAlterEgo: "Shuri", heroePrintedHp: 11 },
  { heroeId: "BPTC", heroeName: "Pantera Negra (T'chala)", heroeAlterEgo: "T'Challa", heroePrintedHp: 11 },
  { heroeId: "ROGU", heroeName: "Pícara", heroeAlterEgo: "Anna Marie", heroePrintedHp: 11 },
  { heroeId: "NICR", heroeName: "Rondador Nocturno", heroeAlterEgo: "Kurt Wagner", heroePrintedHp: 9 },
  { heroeId: "SILK", heroeName: "Seda", heroeAlterEgo: "Cindy Moon", heroePrintedHp: 10 },
  { heroeId: "WISO", heroeName: "Soldado de Invierno", heroeAlterEgo: "Bucky Barnes", heroePrintedHp: 11 },
  { heroeId: "SPDR", heroeName: "SP//dr", heroeAlterEgo: "Peni Parker", heroePrintedHp: 14 },
  { heroeId: "SPEC", heroeName: "Spectrum", heroeAlterEgo: "Monica Rambeau", heroePrintedHp: 11 },
  { heroeId: "SPHM", heroeName: "Spider-Ham", heroeAlterEgo: "Peter Porker", heroePrintedHp: 12 },
  { heroeId: "SPWO", heroeName: "Spiderwoman", heroeAlterEgo: "Jessica Drew", heroePrintedHp: 11 },
  { heroeId: "SMMM", heroeName: "Spiderman (Miles Morales)", heroeAlterEgo: "Miles Morales", heroePrintedHp: 9 },
  { heroeId: "SMPP", heroeName: "Spiderman (Peter Parker)", heroeAlterEgo: "Peter Parker", heroePrintedHp: 10 },
  { heroeId: "STLO", heroeName: "Star-Lord", heroeAlterEgo: "Peter Quill", heroePrintedHp: 10 },
  { heroeId: "THOR", heroeName: "Thor", heroeAlterEgo: "Odinson", heroePrintedHp: 14 },
  { heroeId: "TIGR", heroeName: "Tigra", heroeAlterEgo: "Greer Grant Nelson", heroePrintedHp: 10 },
  { heroeId: "STOR", heroeName: "Tormenta", heroeAlterEgo: "Ororo Munroe", heroePrintedHp: 10 },
  { heroeId: "VALK", heroeName: "Valquiria", heroeAlterEgo: "Brunilda", heroePrintedHp: 12 },
  { heroeId: "AGVE", heroeName: "Veneno", heroeAlterEgo: "Flash Thompson", heroePrintedHp: 12 },
  { heroeId: "VISI", heroeName: "Visión", heroeAlterEgo: "Visión", heroePrintedHp: 11 },
  { heroeId: "BLWI", heroeName: "Viuda Negra", heroeAlterEgo: "Natasha Romanoff", heroePrintedHp: 9 },
  { heroeId: "XX23", heroeName: "X-23", heroeAlterEgo: "Laura Kinney", heroePrintedHp: 10 },
  { heroeId: "IRIF", heroeName: "Iron Fist", heroeAlterEgo: "Danny Rand", heroePrintedHp: 10 },
  { heroeId: "ELEK", heroeName: "Elektra", heroeAlterEgo: "Elektra Natchios", heroePrintedHp: 9 },
]

export function getHeroByHeroeId(heroeId: string): HeroCatalogEntry | undefined {
  return HERO_CATALOG.find((entry) => entry.heroeId === heroeId);
}
