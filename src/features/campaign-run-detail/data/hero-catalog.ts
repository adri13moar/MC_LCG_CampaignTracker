/**
 * Static hero catalog transcribed from `.sources/data/superheroes/superheroesData.json`.
 * `heroePrintedHp` and `heroeSpecificAlly` are read live and are never persisted in a campaign run.
 */
export interface HeroCatalogEntry {
  heroeId: string;
  heroeName: string;
  heroeAlterEgo: string;
  heroePrintedHp: number;
  heroeSpecificAlly: string[];
}

export const HERO_CATALOG: readonly HeroCatalogEntry[] = [
  { heroeId: "ADWA", heroeName: "Adam Warlock", heroeAlterEgo: "Adam Warlock", heroePrintedHp: 11, heroeSpecificAlly: ["Pip el Trol"] },
  { heroeId: "ANGE", heroeName: "Ángel", heroeAlterEgo: "Warren Worthington III", heroePrintedHp: 12, heroeSpecificAlly: ["Mariposa Mental"] },
  { heroeId: "WASP", heroeName: "Avispa", heroeAlterEgo: "Janet van Dyne", heroePrintedHp: 11, heroeSpecificAlly: ["Hombre-Hormiga"] },
  { heroeId: "BISH", heroeName: "Bishop", heroeAlterEgo: "Lucas Bishop", heroePrintedHp: 12, heroeSpecificAlly: ["Randall", "Malcolm"] },
  { heroeId: "SCWI", heroeName: "Bruja Escarlata", heroeAlterEgo: "Wanda Maximoff", heroePrintedHp: 10, heroeSpecificAlly: ["Mercurio"] },
  { heroeId: "CABL", heroeName: "Cable", heroeAlterEgo: "Nathan Summers", heroePrintedHp: 12, heroeSpecificAlly: [] },
  { heroeId: "CAAM", heroeName: "Capitán América", heroeAlterEgo: "Steve Rogers", heroePrintedHp: 11, heroeSpecificAlly: ["Agente 13"] },
  { heroeId: "CAMA", heroeName: "Capitana Marvel", heroeAlterEgo: "Carol Danvers", heroePrintedHp: 12, heroeSpecificAlly: ["Spiderwoman"] },
  { heroeId: "CYCL", heroeName: "Cíclope", heroeAlterEgo: "Scott Summers", heroePrintedHp: 10, heroeSpecificAlly: ["Fénix"] },
  { heroeId: "COLO", heroeName: "Coloso", heroeAlterEgo: "Pietr Rasputin", heroePrintedHp: 14, heroeSpecificAlly: ["Gatasombra"] },
  { heroeId: "DARE", heroeName: "Daredevil", heroeAlterEgo: "Matt Murdock", heroePrintedHp: 10, heroeSpecificAlly: ["Elektra"] },
  { heroeId: "DREX", heroeName: "Doctor Extraño", heroeAlterEgo: "Stephen Strange", heroePrintedHp: 10, heroeSpecificAlly: ["Wong"] },
  { heroeId: "DOMI", heroeName: "Dominó", heroeAlterEgo: "Neena Thurman", heroePrintedHp: 10, heroeSpecificAlly: ["Iguana", "Forajida"] },
  { heroeId: "DRAX", heroeName: "Drax", heroeAlterEgo: "Drax", heroePrintedHp: 14, heroeSpecificAlly: ["Mantis"] },
  { heroeId: "ECHO", heroeName: "Echo", heroeAlterEgo: "Maya López", heroePrintedHp: 9, heroeSpecificAlly: ["Daredevil"] },
  { heroeId: "PHOE", heroeName: "Fénix", heroeAlterEgo: "Jean Grey", heroePrintedHp: 9, heroeSpecificAlly: ["Cíclope"] },
  { heroeId: "GAMB", heroeName: "Gambito", heroeAlterEgo: "Remy LeBeau", heroePrintedHp: 10, heroeSpecificAlly: ["Pícara"] },
  { heroeId: "GAMO", heroeName: "Gamora", heroeAlterEgo: "Gamora", heroePrintedHp: 10, heroeSpecificAlly: ["Nébula"] },
  { heroeId: "SHAD", heroeName: "Gatasombra", heroeAlterEgo: "Kitty Pride", heroePrintedHp: 10, heroeSpecificAlly: ["Lockheed"] },
  { heroeId: "GHSP", heroeName: "Ghost-Spider", heroeAlterEgo: "Gwen Stacy", heroePrintedHp: 9, heroeSpecificAlly: [] },
  { heroeId: "GROO", heroeName: "Groot", heroeAlterEgo: "Groot", heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: "FALC", heroeName: "Halcón", heroeAlterEgo: "Sam Wilson", heroePrintedHp: 11, heroeSpecificAlly: ["Ala Roja"] },
  { heroeId: "HERC", heroeName: "Hércules", heroeAlterEgo: "Hércules", heroePrintedHp: 14, heroeSpecificAlly: ["Frank Cho"] },
  { heroeId: "ICMA", heroeName: "Hombre de Hielo", heroeAlterEgo: "Bobby Drake", heroePrintedHp: 11, heroeSpecificAlly: ["Duplicado de Nieve", "Duplicado de Nieve"] },
  { heroeId: "ANMA", heroeName: "Hombre Hormiga", heroeAlterEgo: "Scott Lang", heroePrintedHp: 12, heroeSpecificAlly: ["Avispa"] },
  { heroeId: "WOMA", heroeName: "Hombre Maravilla", heroeAlterEgo: "Simon Williams", heroePrintedHp: 12, heroeSpecificAlly: [] },
  { heroeId: "HULK", heroeName: "Hulk", heroeAlterEgo: "Bruce Banner", heroePrintedHp: 18, heroeSpecificAlly: [] },
  { heroeId: "SHHU", heroeName: "Hulka", heroeAlterEgo: "Jennifer Walters", heroePrintedHp: 15, heroeSpecificAlly: ["Gata Infernal"] },
  { heroeId: "HUKL", heroeName: "Hulkling", heroeAlterEgo: "Teddy Altman", heroePrintedHp: 13, heroeSpecificAlly: ["Wiccan"] },
  { heroeId: "IRMN", heroeName: "Iron Man", heroeAlterEgo: "Tony Stark", heroePrintedHp: 9, heroeSpecificAlly: ["Máquina de Guerra"] },
  { heroeId: "IRHE", heroeName: "Ironheart", heroeAlterEgo: "Riri Williams", heroePrintedHp: 10, heroeSpecificAlly: ["Vigor"] },
  { heroeId: "JEJO", heroeName: "Jessica Jones", heroeAlterEgo: "Jessica Jones", heroePrintedHp: 10, heroeSpecificAlly: ["Luke Cage"] },
  { heroeId: "JUBE", heroeName: "Júbilo", heroeAlterEgo: "Jubilation Lee", heroePrintedHp: 10, heroeSpecificAlly: ["Lobezno"] },
  { heroeId: "WOLV", heroeName: "Lobezno", heroeAlterEgo: "Logan", heroePrintedHp: 10, heroeSpecificAlly: ["Júbilo"] },
  { heroeId: "MAGI", heroeName: "Magik", heroeAlterEgo: "Illyana Rasputin", heroePrintedHp: 10, heroeSpecificAlly: ["Coloso"] },
  { heroeId: "LUCA", heroeName: "Luke Cage", heroeAlterEgo: "Luke Cage", heroePrintedHp: 10, heroeSpecificAlly: ["Jessica Jones"] },
  { heroeId: "MAGN", heroeName: "Magneto", heroeAlterEgo: "Erik Lehnsherr", heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: "RORA", heroeName: "Mapache Cohete", heroeAlterEgo: "Mapache Cohete", heroePrintedHp: 9, heroeSpecificAlly: [] },
  { heroeId: "WARM", heroeName: "Máquina de Guerra", heroeAlterEgo: "James Rhodes", heroePrintedHp: 10, heroeSpecificAlly: ["Iron Man"] },
  { heroeId: "MAHI", heroeName: "Maria Hill", heroeAlterEgo: "Maria Hill", heroePrintedHp: 9, heroeSpecificAlly: ["Nick Furia"] },
  { heroeId: "PSYL", heroeName: "Mariposa Mental", heroeAlterEgo: "Betsy Braddock", heroePrintedHp: 10, heroeSpecificAlly: ["Ángel"] },
  { heroeId: "DEPO", heroeName: "Masacre", heroeAlterEgo: "Wade Wilson", heroePrintedHp: 9, heroeSpecificAlly: ["Cable"] },
  { heroeId: "QUIQ", heroeName: "Mercurio", heroeAlterEgo: "Pietro Maximoff", heroePrintedHp: 9, heroeSpecificAlly: ["Bruja Escarlata"] },
  { heroeId: "MIMA", heroeName: "Miss Marvel", heroeAlterEgo: "Kamala Khan", heroePrintedHp: 10, heroeSpecificAlly: ["Puñal Rojo"] },
  { heroeId: "NEBU", heroeName: "Nébula", heroeAlterEgo: "Nébula", heroePrintedHp: 9, heroeSpecificAlly: ["Gamora"] },
  { heroeId: "NIFU", heroeName: "Nick Furia", heroeAlterEgo: "Nick Furia", heroePrintedHp: 10, heroeSpecificAlly: ["María Hill"] },
  { heroeId: "NOVA", heroeName: "Nova", heroeAlterEgo: "Sam Alexander", heroePrintedHp: 10, heroeSpecificAlly: ["Miss Marvel"] },
  { heroeId: "HAWK", heroeName: "Ojo de Halcón", heroeAlterEgo: "Clint Barton", heroePrintedHp: 9, heroeSpecificAlly: ["Pájaro Burlón"] },
  { heroeId: "BPSH", heroeName: "Pantera Negra (Shuri)", heroeAlterEgo: "Shuri", heroePrintedHp: 11, heroeSpecificAlly: ["T'challa"] },
  { heroeId: "BPTC", heroeName: "Pantera Negra (T'chala)", heroeAlterEgo: "T'Challa", heroePrintedHp: 11, heroeSpecificAlly: ["Shuri"] },
  { heroeId: "ROGU", heroeName: "Pícara", heroeAlterEgo: "Anna Marie", heroePrintedHp: 11, heroeSpecificAlly: ["Gambito"] },
  { heroeId: "NICR", heroeName: "Rondador Nocturno", heroeAlterEgo: "Kurt Wagner", heroePrintedHp: 9, heroeSpecificAlly: ["Viajera Diurna"] },
  { heroeId: "SILK", heroeName: "Seda", heroeAlterEgo: "Cindy Moon", heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: "WISO", heroeName: "Soldado de Invierno", heroeAlterEgo: "Bucky Barnes", heroePrintedHp: 11, heroeSpecificAlly: ["Viuda Negra"] },
  { heroeId: "SPDR", heroeName: "SP//dr", heroeAlterEgo: "Peni Parker", heroePrintedHp: 14, heroeSpecificAlly: ["VEN#m"] },
  { heroeId: "SPEC", heroeName: "Spectrum", heroeAlterEgo: "Monica Rambeau", heroePrintedHp: 11, heroeSpecificAlly: ["Maravilla Azul"] },
  { heroeId: "SPHM", heroeName: "Spider-Ham", heroeAlterEgo: "Peter Porker", heroePrintedHp: 12, heroeSpecificAlly: ["Gaticán América"] },
  { heroeId: "SPWO", heroeName: "Spiderwoman", heroeAlterEgo: "Jessica Drew", heroePrintedHp: 11, heroeSpecificAlly: ["Capitana Marvel"] },
  { heroeId: "SMMM", heroeName: "Spiderman (Miles Morales)", heroeAlterEgo: "Miles Morales", heroePrintedHp: 9, heroeSpecificAlly: [] },
  { heroeId: "SMPP", heroeName: "Spiderman (Peter Parker)", heroeAlterEgo: "Peter Parker", heroePrintedHp: 10, heroeSpecificAlly: ["Gata Negra"] },
  { heroeId: "STLO", heroeName: "Star-Lord", heroeAlterEgo: "Peter Quill", heroePrintedHp: 10, heroeSpecificAlly: ["Nova Prime"] },
  { heroeId: "THOR", heroeName: "Thor", heroeAlterEgo: "Odinson", heroePrintedHp: 14, heroeSpecificAlly: ["Lady Sif"] },
  { heroeId: "TIGR", heroeName: "Tigra", heroeAlterEgo: "Greer Grant Nelson", heroePrintedHp: 10, heroeSpecificAlly: ["Caballero Luna"] },
  { heroeId: "STOR", heroeName: "Tormenta", heroeAlterEgo: "Ororo Munroe", heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: "VALK", heroeName: "Valquiria", heroeAlterEgo: "Brunilda", heroePrintedHp: 12, heroeSpecificAlly: ["Annabelle Riggs"] },
  { heroeId: "AGVE", heroeName: "Veneno", heroeAlterEgo: "Flash Thompson", heroePrintedHp: 12, heroeSpecificAlly: [] },
  { heroeId: "VISI", heroeName: "Visión", heroeAlterEgo: "Visión", heroePrintedHp: 11, heroeSpecificAlly: ["Vivian"] },
  { heroeId: "BLWI", heroeName: "Viuda Negra", heroeAlterEgo: "Natasha Romanoff", heroePrintedHp: 9, heroeSpecificAlly: ["Soldado de Invierno"] },
  { heroeId: "XX23", heroeName: "X-23", heroeAlterEgo: "Laura Kinney", heroePrintedHp: 10, heroeSpecificAlly: ["Honey Tejón"] },
  { heroeId: "IRIF", heroeName: "Iron Fist", heroeAlterEgo: "Danny Rand", heroePrintedHp: 10, heroeSpecificAlly: [] },
  { heroeId: "ELEK", heroeName: "Elektra", heroeAlterEgo: "Elektra Natchios", heroePrintedHp: 9, heroeSpecificAlly: ["Daredevil"] },
]

export function getHeroByHeroeId(heroeId: string): HeroCatalogEntry | undefined {
  return HERO_CATALOG.find((entry) => entry.heroeId === heroeId);
}
