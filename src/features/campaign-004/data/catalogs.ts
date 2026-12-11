/** Static transcriptions of the campaign 004 source JSON catalogs. */
export interface Campaign004CatalogCard {
  setNumber: string;
  englishName: string;
  spanishName: string;
}

export type ReputationMilestoneSide = 'ADVANTAGE' | 'HANDICAP';
export type ReputationMilestoneEffect =
  | 'SHIELD_TECH'
  | 'SHIELD_UPGRADE'
  | 'OSBORN_TECH'
  | 'ADVANTAGE_ASPECT'
  | 'PLANNING_AHEAD'
  | 'INFORMATIONAL';

export interface ReputationMilestone {
  level: number;
  side: ReputationMilestoneSide;
  spanishText: string;
  informational: boolean;
  effect: ReputationMilestoneEffect;
}

export const COMMUNITY_SERVICE_CARDS: readonly Campaign004CatalogCard[] = [
  { setNumber: '1', englishName: 'Back Alley Burglary', spanishName: 'Atraco en un callejón' },
  { setNumber: '2', englishName: 'Cat in a Tree', spanishName: 'Gato subido a un árbol' },
  { setNumber: '3', englishName: 'Henchmen Heist', spanishName: 'Secuaces atracadores' },
  { setNumber: '4', englishName: 'Off the Rails', spanishName: 'Descarrilamiento' },
  { setNumber: '5', englishName: 'Rubble Rescue', spanishName: 'Rescate entre los escombros' },
];

export const OSBORN_TECH_ATTACHMENTS: readonly Campaign004CatalogCard[] = [
  { setNumber: '1', englishName: 'Arm Cannon', spanishName: 'Cañón de antebrazo' },
  { setNumber: '2', englishName: 'Ionic Boots', spanishName: 'Botas iónicas' },
  { setNumber: '3', englishName: 'Kinetic Armor', spanishName: 'Blindaje cinético' },
  { setNumber: '4', englishName: 'Necrocarbon Scales', spanishName: 'Malla de necarbono' },
  { setNumber: '5', englishName: 'Spiked Gauntlet', spanishName: 'Guantelete con pinchos' },
  { setNumber: '6', englishName: 'Tracking Display', spanishName: 'Visor de localización' },
];

export const SINISTER_ASSAULT_VILLAINS: readonly Campaign004CatalogCard[] = [
  { setNumber: '1', englishName: 'Doctor Octopus', spanishName: 'Doctor Octopus' },
  { setNumber: '2', englishName: 'Electro', spanishName: 'Electro' },
  { setNumber: '3', englishName: 'Hobgoblin', spanishName: 'Duende' },
  { setNumber: '4', englishName: 'Kraven the Hunter', spanishName: 'Kraven el Cazador' },
  { setNumber: '5', englishName: 'Scorpion', spanishName: 'Escorpión' },
  { setNumber: '6', englishName: 'Vulture', spanishName: 'Buitre' },
];

export const SHIELD_TECH_CARDS: readonly Campaign004CatalogCard[] = [
  { setNumber: '1', englishName: 'Compact Darts', spanishName: 'Dardos compactos' },
  { setNumber: '2', englishName: 'Impact-Dampening Suit', spanishName: 'Tejido antichoque' },
  { setNumber: '3', englishName: 'Laser Goggles', spanishName: 'Lentes láser' },
  { setNumber: '4', englishName: 'Propulsion Gauntlet', spanishName: 'Guantelete propulsor' },
  { setNumber: '5', englishName: 'Retinal Display', spanishName: 'Proyector de retina' },
  { setNumber: '6', englishName: 'Shock Knuckles', spanishName: 'Nudilleras eléctricas' },
  { setNumber: '7', englishName: 'Wave Bracers', spanishName: 'Brazales de ondas' },
  { setNumber: '8', englishName: 'Wrist Navigator', spanishName: 'Rastreador de muñeca' },
];

export const REPUTATION_MILESTONES: readonly ReputationMilestone[] = [
  {
    level: 1,
    side: 'ADVANTAGE',
    spanishText: 'Reparte a un jugador 3 Mejoras aleatorias del conjunto “Campaña – Tecnología de S.H.I.E.L.D.”. Ese jugador puede añadir 1 de ellas a su mazo para el resto de la campaña (el nombre de la carta se anota en su sección “Tecnologías de S.H.I.E.L.D.” de la hoja de campaña), y luego devuelve el resto a la colección. Las cartas elegidas de este modo no se cuentan de cara al tamaño mínimo o máximo del mazo. Este procedimiento se repite con cada jugador.',
    informational: false,
    effect: 'SHIELD_TECH',
  },
  {
    level: 1,
    side: 'HANDICAP',
    spanishText: 'Elige al azar una carta de Accesorio del conjunto “Tecnología de Osborn”. Anota su nombre en la sección “Tecnologías de Osborn” de la hoja de campaña.',
    informational: false,
    effect: 'OSBORN_TECH',
  },
  {
    level: 1,
    side: 'HANDICAP',
    spanishText: 'Inicio: Coge todas las cartas anotadas en la sección “Tecnologías de Osborn” de la hoja de campaña, añádelas al mazo de Encuentros y barájalo.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 5,
    side: 'ADVANTAGE',
    spanishText: 'Durante el paso 13 de la preparación de la partida, cada jugador puede renovar su mano una vez adicional.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 5,
    side: 'HANDICAP',
    spanishText: 'Inicio: Coloca 1 de Amenaza sobre el Plan principal.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 9,
    side: 'ADVANTAGE',
    spanishText: 'Cada jugador elige una carta de su colección perteneciente a un aspecto cualquiera y añade el máximo número de copias de esa carta (por nombre) a su mazo hasta el final de la campaña. El nombre de esa carta se anota en su sección “Aspecto de ventaja” de la hoja de campaña. Las cartas elegidas de este modo no se cuentan de cara al tamaño mínimo o máximo del mazo.',
    informational: false,
    effect: 'ADVANTAGE_ASPECT',
  },
  {
    level: 9,
    side: 'HANDICAP',
    spanishText: 'Inicio: Siguiendo el orden de jugadores, cada jugador debe buscar un Esbirro en el mazo y la pila de descartes de Encuentros, ponerlo en juego enfrentado a él y luego barajar el mazo. Cada jugador que no haya puesto en juego un Esbirro de este modo recibe 1 carta de Encuentro boca abajo.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 13,
    side: 'ADVANTAGE',
    spanishText: 'Inicio: Cada jugador le da la vuelta a su Mejora de “Campaña – Tecnología de S.H.I.E.L.D.” para dejar boca arriba su cara de MEJORADO.',
    informational: false,
    effect: 'SHIELD_UPGRADE',
  },
  {
    level: 13,
    side: 'HANDICAP',
    spanishText: 'Elige al azar una carta de Accesorio del conjunto “Tecnología de Osborn”. Anota su nombre en la sección “Tecnologías de Osborn” de la hoja de campaña.',
    informational: false,
    effect: 'OSBORN_TECH',
  },
  {
    level: 17,
    side: 'ADVANTAGE',
    spanishText: 'Cada jugador elige una carta de su mazo y anota su nombre en su sección “Planificación preventiva” de la hoja de campaña.',
    informational: false,
    effect: 'PLANNING_AHEAD',
  },
  {
    level: 17,
    side: 'ADVANTAGE',
    spanishText: 'Inicio: Cada jugador busca en su mazo y su pila de descartes 1 copia de la carta que anotó en su sección “Planificación preventiva” de la hoja de campaña, luego añade esa carta a su mano y baraja su mazo.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 17,
    side: 'HANDICAP',
    spanishText: 'Inicio: El jugador inicial debe buscar un Plan secundario específico del escenario en el mazo y la pila de descartes de Encuentros, mostrarlo, colocar 1 de Amenaza sobre ese Plan secundario y luego barajar el mazo.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 21,
    side: 'ADVANTAGE',
    spanishText: 'Inicio: Cada jugador puede buscar en su colección una carta de Apoyo Helitransporte (caja básica 92) y ponerla en juego bajo su control.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 21,
    side: 'HANDICAP',
    spanishText: 'Elige al azar una carta de Accesorio del conjunto “Tecnología de Osborn”. Anota su nombre en la sección “Tecnologías de Osborn” de la hoja de campaña.',
    informational: false,
    effect: 'OSBORN_TECH',
  },
  {
    level: 25,
    side: 'ADVANTAGE',
    spanishText: 'Inicio: Cada jugador puede buscar en su colección una carta de Mejora Traje simbionte (Motivos siniestros 191) y ponerla en juego bajo su control.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
  {
    level: 25,
    side: 'HANDICAP',
    spanishText: 'Inicio: Reparte 1 carta de Encuentro boca abajo a cada jugador.',
    informational: true,
    effect: 'INFORMATIONAL',
  },
];

export function catalogCardBySetNumber(
  catalog: readonly Campaign004CatalogCard[],
  setNumber: string,
): Campaign004CatalogCard | undefined {
  return catalog.find((card) => card.setNumber === setNumber);
}

export function milestonesAtLevel(level: number): readonly ReputationMilestone[] {
  return REPUTATION_MILESTONES.filter((entry) => entry.level === level);
}
