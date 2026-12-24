import sourceRulebookInstructions from '../../../../.sources/data/campaigns/001-the-rise-of-red-skull/rulebookInstructionsData.json';
import type {
  EntryDifficulty,
  InstructionKind,
  LocalizedCopy,
  PresentationBinding,
  PresentationInstructionEntry,
  RulebookInstructionsSource,
  ScenarioPresentation,
} from '../../scenario-run-flow/domain/presentation-types';

export const CAMPAIGN_001_RULEBOOK_INSTRUCTIONS: RulebookInstructionsSource =
  sourceRulebookInstructions;

function localized(spanish: string, english: string): LocalizedCopy {
  return { spanish, english };
}

function entry(
  scenarioNumber: number,
  kind: InstructionKind,
  index: number,
  difficulty: EntryDifficulty,
  copy: LocalizedCopy,
  binding?: PresentationBinding,
): PresentationInstructionEntry {
  return binding === undefined
    ? { scenarioNumber, kind, index, difficulty, copy }
    : { scenarioNumber, kind, index, difficulty, copy, binding };
}

function both(
  scenarioNumber: number,
  kind: InstructionKind,
  index: number,
  copy: LocalizedCopy,
  binding?: PresentationBinding,
): PresentationInstructionEntry {
  return entry(scenarioNumber, kind, index, 'both', copy, binding);
}

export const CAMPAIGN_001_SCENARIO_RUN_PRESENTATION: ScenarioPresentation = {
  scenarioNumbers: {
    scenario1: 1,
    scenario2: 2,
    scenario3: 3,
    scenario4: 4,
    scenario5: 5,
  },
  instructions: {
    1: {
      setup: [],
      victory: [
        both(
          1,
          'victory',
          0,
          localized(
            'Cada jugador elige 1 de las Mejoras TECNOLOGÍA del conjunto “Campaña de Hydra” y la añade a su mazo.',
            'Each player chooses 1 of the TECH upgrades from the Hydra Campaign set and adds it to their deck.',
          ),
          { kind: 'playerChoice', id: 'tech-upgrade' },
        ),
        both(
          1,
          'victory',
          1,
          localized(
            'Anota en la hoja de campaña el nombre de cada Accesorio EXPERIMENTAL que haya entrado en juego.',
            'Record the name of each EXPERIMENTAL attachment that entered the game in the campaign log.',
          ),
          { kind: 'checkbox', id: 'experimental-weapons' },
        ),
        entry(
          1,
          'victory',
          2,
          'expert',
          localized(
            'Anota en la hoja de campaña la puntuación de Vida restante de cada Superhéroe, junto con las cartas que se hayan añadido a su mazo.',
            "Record each identity's remaining hit points in the campaign log, as well as any cards added to their deck.",
          ),
        ),
      ],
    },
    2: {
      setup: [
        both(
          2,
          'setup',
          0,
          localized(
            'Cada jugador busca en su mazo todas las cartas que contengan la palabra clave Inicio y las pone en juego.',
            'Each player searches their deck for all cards with the setup keyword and puts them into play.',
          ),
        ),
        both(
          2,
          'setup',
          1,
          localized(
            'Mezcla con el mazo de Encuentros cada Accesorio EXPERIMENTAL anotado en la hoja de campaña.',
            'Shuffle each EXPERIMENTAL attachment recorded in the campaign log into the encounter deck.',
          ),
        ),
        entry(
          2,
          'setup',
          2,
          'expert',
          localized(
            'Fija la Vida de cada jugador en el valor de Vida restante anotado en la hoja de campaña al final del escenario anterior.',
            "Set each player's hit points to their remaining hit point value recorded in the campaign log for the previous scenario.",
          ),
        ),
        entry(
          2,
          'setup',
          3,
          'expert',
          localized(
            'Cada jugador puede añadir a su mazo 1 Obligación aleatoria de su conjunto de Campaña en Experto para curar a su Superhéroe y restablecer su puntuación máxima de Vida.',
            'Each player may add 1 random obligation from their expert campaign set to their deck to heal their identity to its full hit point value.',
          ),
        ),
      ],
      victory: [
        both(
          2,
          'victory',
          0,
          localized(
            'Anota en la hoja de campaña el número de contadores de Demora que haya sobre el Plan principal.',
            'Record the number of delay counters on the main scheme in the campaign log.',
          ),
          { kind: 'counter', id: 'delay-counters' },
        ),
        both(
          2,
          'victory',
          1,
          localized(
            'Cada jugador puede elegir 1 de las Mejoras de ALTERACIÓN “básicas” del conjunto de la campaña, vincularla a su carta de Superhéroe y añadirla a su mazo en la hoja de campaña.',
            'Each player may choose 1 of the “basic” CONDITION upgrades and add it to their deck in the campaign log.',
          ),
          { kind: 'playerChoice', id: 'basic-upgrade' },
        ),
        entry(
          2,
          'victory',
          2,
          'expert',
          localized(
            'Anota en la hoja de campaña la puntuación de Vida restante de cada Superhéroe, junto con las cartas que se hayan añadido a su mazo.',
            "Record each identity's remaining hit points in the campaign log, as well as any cards added to their deck.",
          ),
        ),
      ],
    },
    3: {
      setup: [
        both(
          3,
          'setup',
          0,
          localized(
            'Cada jugador busca en su mazo todas las cartas que contengan la palabra clave Inicio y las pone en juego.',
            'Each player searches their deck for all cards with the setup keyword and puts them into play.',
          ),
        ),
        both(
          3,
          'setup',
          1,
          localized(
            'Mezcla con el mazo de Encuentros cada Accesorio EXPERIMENTAL anotado en la hoja de campaña.',
            'Shuffle each EXPERIMENTAL attachment recorded in the campaign log into the encounter deck.',
          ),
        ),
        entry(
          3,
          'setup',
          2,
          'expert',
          localized(
            'Fija la Vida de cada jugador en el valor de Vida restante anotado en la hoja de campaña al final del escenario anterior.',
            "Set each player's hit points to their remaining hit point value recorded in the campaign log for the previous scenario.",
          ),
        ),
        entry(
          3,
          'setup',
          3,
          'expert',
          localized(
            'Cada jugador puede añadir a su mazo 1 Obligación aleatoria de su conjunto de Campaña en Experto para curar a su Superhéroe y restablecer su puntuación máxima de Vida.',
            'Each player may add 1 random obligation from their expert campaign set to their deck to heal their identity to its full hit point value.',
          ),
        ),
      ],
      victory: [
        both(
          3,
          'victory',
          0,
          localized(
            'Cada jugador que haya rescatado al menos 1 Aliado del conjunto de Encuentros del Supervisor añade esos Aliados a su mazo y anota sus nombres en la hoja de campaña.',
            'Each player who rescued 1 or more allies from the Taskmaster encounter set adds those allies to their deck and records their names in the campaign log.',
          ),
          { kind: 'playerPicker', id: 'rescued-allies' },
        ),
        entry(
          3,
          'victory',
          1,
          'expert',
          localized(
            'Anota en la hoja de campaña la puntuación de Vida restante de cada Superhéroe, junto con las cartas que se hayan añadido a su mazo.',
            "Record each identity's remaining hit points in the campaign log, as well as any cards added to their deck.",
          ),
        ),
      ],
    },
    4: {
      setup: [
        both(
          4,
          'setup',
          0,
          localized(
            'Cada jugador busca en su mazo todas las cartas que contengan la palabra clave Inicio y las pone en juego.',
            'Each player searches their deck for all cards with the setup keyword and puts them into play.',
          ),
          { kind: 'checkbox', id: 'hydra-prison' },
        ),
        both(
          4,
          'setup',
          1,
          localized(
            'Mezcla con el mazo de Encuentros cada Accesorio EXPERIMENTAL anotado en la hoja de campaña.',
            'Shuffle each EXPERIMENTAL attachment recorded in the campaign log into the encounter deck.',
          ),
        ),
        entry(
          4,
          'setup',
          2,
          'expert',
          localized(
            'Fija la Vida de cada jugador en el valor de Vida restante anotado en la hoja de campaña al final del escenario anterior.',
            "Set each player's hit points to their remaining hit point value recorded in the campaign log for the previous scenario.",
          ),
        ),
        entry(
          4,
          'setup',
          3,
          'expert',
          localized(
            'Cada jugador puede añadir a su mazo 1 Obligación aleatoria de su conjunto de Campaña en Experto para curar a su Superhéroe y restablecer su puntuación máxima de Vida.',
            'Each player may add 1 random obligation from their expert campaign set to their deck to heal their identity to its full hit point value.',
          ),
        ),
      ],
      victory: [
        both(
          4,
          'victory',
          0,
          localized(
            'Cada jugador que esté enfrentado a un enemigo anota en la hoja de campaña que está enfrentado a un enemigo.',
            'Each player engaged with an enemy records that they are engaged with an enemy in the campaign log.',
          ),
          { kind: 'checkbox', id: 'engaged-players' },
        ),
        both(
          4,
          'victory',
          1,
          localized(
            'Si el Plan secundario Prisión de Hydra sigue en juego, anota en la hoja de campaña el nombre de cada Aliado que esté debajo de ella. Esos Aliados no pueden incluirse en ningún mazo durante el resto de la campaña.',
            'If the Hydra Prison side scheme is still in play, record the name of each ally underneath it in the campaign log. Those allies cannot be included in any deck for the remainder of the campaign.',
          ),
          { kind: 'playerPicker', id: 'removed-allies' },
        ),
        both(
          4,
          'victory',
          2,
          localized(
            'Si el Plan secundario Prisión de Hydra no está en juego, cada jugador que haya adoptado su forma de Héroe puede sustituir su Mejora de ALTERACIÓN “básica” por su correspondiente versión “superior”.',
            'If the Hydra Prison side scheme is not in play, each player in hero form may replace their “Basic” CONDITION upgrade with its “Improved” side.',
          ),
          { kind: 'checkbox', id: 'hero-mode' },
        ),
        entry(
          4,
          'victory',
          3,
          'expert',
          localized(
            'Anota en la hoja de campaña la puntuación de Vida restante de cada Superhéroe, junto con las cartas que se hayan añadido a su mazo.',
            "Record each identity's remaining hit points in the campaign log, as well as any cards added to their deck.",
          ),
        ),
      ],
    },
    5: {
      setup: [
        both(
          5,
          'setup',
          0,
          localized(
            'Cada jugador busca en su mazo todas las cartas que contengan la palabra clave Inicio y las pone en juego.',
            'Each player searches their deck for all cards with the setup keyword and puts them into play.',
          ),
        ),
        both(
          5,
          'setup',
          1,
          localized(
            'Mezcla con el mazo de Encuentros cada Accesorio EXPERIMENTAL anotado en la hoja de campaña.',
            'Shuffle each EXPERIMENTAL attachment recorded in the campaign log into the encounter deck.',
          ),
        ),
        entry(
          5,
          'setup',
          2,
          'normal',
          localized(
            'Coloca X fichas de Amenaza sobre el Plan principal, siendo X el número de contadores de Demora anotados en la hoja de campaña.',
            'Place X threat counters on the main scheme, where X is the number of delay counters recorded in the campaign log.',
          ),
          { kind: 'derivedValue', id: 'delay-counters-derived' },
        ),
        entry(
          5,
          'setup',
          2,
          'expert',
          localized(
            'En modo Experto, coloca {per-player} fichas de Amenaza sobre el Plan principal por los contadores de Demora anotados en la hoja de campaña.',
            'In Expert mode, place {per-player} threat counters on the main scheme for the delay counters recorded in the campaign log.',
          ),
          { kind: 'perPlayerTotal', id: 'delay-counters-per-player' },
        ),
        entry(
          5,
          'setup',
          3,
          'expert',
          localized(
            'Fija la Vida de cada jugador en el valor de Vida restante anotado en la hoja de campaña al final del escenario anterior.',
            "Set each player's hit points to their remaining hit point value recorded in the campaign log for the previous scenario.",
          ),
        ),
        entry(
          5,
          'setup',
          4,
          'expert',
          localized(
            'Cada jugador puede añadir a su mazo 1 Obligación aleatoria de su conjunto de Campaña en Experto para curar a su Superhéroe y restablecer su puntuación máxima de Vida.',
            'Each player may add 1 random obligation from their expert campaign set to their deck to heal their identity to its full hit point value.',
          ),
        ),
        entry(
          5,
          'setup',
          5,
          'expert',
          localized(
            'Cada jugador anotado en la hoja de campaña como enfrentado a un enemigo se da a sí mismo una carta de Encuentro.',
            'Each player who was recorded as being engaged with an enemy deals themselves an encounter card.',
          ),
        ),
        entry(
          5,
          'setup',
          6,
          'expert',
          localized(
            'Si los jugadores pierden esta partida, Cráneo Rojo conquista el mundo y los jugadores pierden la campaña.',
            'If the players lose this game, Red Skull conquers the world and the players lose the campaign.',
          ),
        ),
      ],
      victory: [
        both(
          5,
          'victory',
          0,
          localized(
            '¡Hydra ha sido derrotada y los jugadores han ganado la campaña!',
            'Hydra is defeated and the players win the campaign!',
          ),
        ),
      ],
    },
  },
  summaries: {
    2: [
      {
        id: 'scenario2-delay-counters',
        copy: localized(
          'Escenario 5: X fichas de Amenaza por los contadores de Demora.',
          'Scenario 5: X threat counters for the delay counters.',
        ),
        binding: { kind: 'derivedValue', id: 'delay-counters-derived' },
        targetScenarioNumber: 5,
      },
    ],
    4: [
      {
        id: 'scenario4-expert-engaged',
        copy: localized(
          'En Experto, cada jugador anotado como enfrentado a un enemigo en el escenario 4 recibe una carta de Encuentro en la preparación del escenario 5.',
          'In Expert mode, each player recorded as engaged with an enemy in Scenario 4 deals themselves an encounter card during Scenario 5 setup.',
        ),
        binding: { kind: 'recorded', id: 'engaged-players-summary' },
        targetScenarioNumber: 5,
      },
    ],
    5: [
      {
        id: 'scenario5-campaign-victory',
        copy: localized(
          'Hydra ha sido derrotada y los jugadores han ganado la campaña.',
          'Hydra is defeated and the players win the campaign.',
        ),
        binding: { kind: 'recorded', id: 'campaign-victory-summary' },
      },
    ],
  },
};
