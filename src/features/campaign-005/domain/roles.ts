import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { ASPECTS } from '../../run-lifecycle/domain/aspect-catalog';

export type PlayerRole = 'BRAWLER' | 'COMMANDER' | 'DEFENDER' | 'PEACEKEEPER';

export interface RoleCard {
  cardNumber: number;
  englishName: string;
  spanishName: string;
}

export interface RoleDefinition {
  role: PlayerRole;
  spanishName: string;
  aspects: readonly string[];
  cards: readonly RoleCard[];
}

export const ROLES: readonly RoleDefinition[] = [
  {
    role: 'BRAWLER',
    spanishName: 'Luchador',
    aspects: ['Aggression', 'Protection'],
    cards: [
      { cardNumber: 176, englishName: 'Coup de Grâce', spanishName: 'Golpe de gracia' },
      { cardNumber: 177, englishName: 'Swagger', spanishName: 'Chulería' },
      { cardNumber: 178, englishName: 'Brazen Defense', spanishName: 'Defensa impetuosa' },
      { cardNumber: 179, englishName: 'Ferocious Attack', spanishName: 'Agresión feroz' },
      { cardNumber: 180, englishName: 'War Cry', spanishName: 'Grito de guerra' },
    ],
  },
  {
    role: 'COMMANDER',
    spanishName: 'Comandante',
    aspects: ['Aggression', 'Leadership'],
    cards: [
      { cardNumber: 181, englishName: 'Coup de Grâce', spanishName: 'Golpe de gracia' },
      { cardNumber: 182, englishName: 'Compassion', spanishName: 'Compasión' },
      { cardNumber: 183, englishName: 'Group Assault', spanishName: 'Atacar en grupo' },
      { cardNumber: 184, englishName: 'Shock and Awe', spanishName: 'Despliegue abrumador' },
      { cardNumber: 185, englishName: 'Improvisation', spanishName: 'Improvisación' },
    ],
  },
  {
    role: 'DEFENDER',
    spanishName: 'Defensor',
    aspects: ['Justice', 'Protection'],
    cards: [
      { cardNumber: 186, englishName: 'Swagger', spanishName: 'Chulería' },
      { cardNumber: 187, englishName: 'Surprise!', spanishName: '¡Sorpresa!' },
      { cardNumber: 188, englishName: 'Heroic Intervention', spanishName: 'Intervención heroica' },
      { cardNumber: 189, englishName: 'Determined Defense', spanishName: 'Defensa firme' },
      { cardNumber: 190, englishName: 'Bodyguard', spanishName: 'Guardaespaldas' },
    ],
  },
  {
    role: 'PEACEKEEPER',
    spanishName: 'Pacificador',
    aspects: ['Justice', 'Leadership'],
    cards: [
      { cardNumber: 191, englishName: 'Surprise!', spanishName: '¡Sorpresa!' },
      { cardNumber: 192, englishName: 'Compassion', spanishName: 'Compasión' },
      { cardNumber: 193, englishName: 'Rescue Operation', spanishName: 'Operación de rescate' },
      { cardNumber: 194, englishName: 'Mentorship', spanishName: 'Tutela' },
      { cardNumber: 195, englishName: 'Fortitude', spanishName: 'Fortaleza' },
    ],
  },
];

const ASPECT_SPANISH_BY_ENGLISH_NAME: ReadonlyMap<string, string> = new Map(
  ASPECTS.map((aspect): readonly [string, string] => [aspect.englishName, aspect.spanishName]),
);

export type RoleSelectionError =
  | 'ROLE_NOT_EDITABLE'
  | 'UNKNOWN_PLAYER'
  | 'UNKNOWN_ROLE'
  | 'ROLE_ALREADY_TAKEN';

export type RoleSelectionResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: RoleSelectionError };

export function findRole(role: string): RoleDefinition | undefined {
  return ROLES.find((candidate) => candidate.role === role);
}

export function readRole(player: PlayerData): PlayerRole | undefined {
  return player.role;
}

export function readRoleAspects(player: PlayerData): string[] {
  return [...(player.roleAspects ?? [])];
}

export function readRoleUpgrades(player: PlayerData): Record<number, number[]> {
  return structuredClone(player.roleUpgradesUsed ?? {});
}

export function roleAspectLabels(aspects: readonly string[]): string[] {
  return aspects.map((aspect) => ASPECT_SPANISH_BY_ENGLISH_NAME.get(aspect) ?? aspect);
}

/** Role editing is allowed only while scenario 1 is current. */
export function isRoleEditable(run: CampaignRun): boolean {
  return run.status === 'IN_PROGRESS' && run.scenarios.scenario1?.status === 'CURRENT';
}

export function availableRoles(run: CampaignRun, playerNumber: number): PlayerRole[] {
  const taken = new Set(
    run.players
      .filter((player) => player.playerNumber !== playerNumber)
      .map((player) => player.role)
      .filter((role): role is PlayerRole => role !== undefined),
  );
  return ROLES.map((role) => role.role).filter((role) => !taken.has(role));
}

export function selectRole(
  run: CampaignRun,
  playerNumber: number,
  role: PlayerRole,
): RoleSelectionResult {
  if (!isRoleEditable(run)) return { ok: false, error: 'ROLE_NOT_EDITABLE' };

  const player = run.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (player === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };

  const definition = findRole(role);
  if (definition === undefined) return { ok: false, error: 'UNKNOWN_ROLE' };
  if (player.role === role) return { ok: true, run };

  const taken = run.players.some(
    (candidate) => candidate.playerNumber !== playerNumber && candidate.role === role,
  );
  if (taken) return { ok: false, error: 'ROLE_ALREADY_TAKEN' };

  const next = structuredClone(run);
  const target = next.players.find((candidate) => candidate.playerNumber === playerNumber);
  if (target === undefined) return { ok: false, error: 'UNKNOWN_PLAYER' };
  target.role = role;
  target.roleAspects = [...definition.aspects];
  target.roleUpgradesUsed = {};
  return { ok: true, run: next };
}

/** Spanish message used to block scenario 1 until every player has a unique role. */
export function roleRequirementMessage(run: CampaignRun): string | undefined {
  if (run.scenarios.scenario1?.status !== 'CURRENT') return undefined;

  if (run.players.some((player) => player.role === undefined)) {
    return 'Asigna un rol único a cada jugador antes de superar el escenario 1.';
  }

  const roles = run.players.map((player) => player.role);
  if (new Set(roles).size !== roles.length) {
    return 'Asigna un rol único a cada jugador antes de superar el escenario 1.';
  }

  return undefined;
}
