import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';

/** Optional narrative flags. A missing flag means "not recorded yet" and reads as false. */
export type Campaign003FlagField =
  | 'hasCosmoBeenAdded'
  | 'hasSecurityBreachBeenAdded'
  | 'hasShawarmaBeenAdded'
  | 'hasBlackSwanBeenAdded'
  | 'isAvengersTowerDamaged'
  | 'hasZapBeenAdded'
  | 'isInfinityGauntlet1BCompleted'
  | 'hasNornStoneBeenAdded'
  | 'hasOdinBeenAdded';

export interface Campaign003ScenarioFields {
  status?: string;
  hasCosmoBeenAdded?: boolean;
  hasSecurityBreachBeenAdded?: boolean;
  hasShawarmaBeenAdded?: boolean;
  hasBlackSwanBeenAdded?: boolean;
  isAvengersTowerDamaged?: boolean;
  hasZapBeenAdded?: boolean;
  isInfinityGauntlet1BCompleted?: boolean;
  hasNornStoneBeenAdded?: boolean;
  hasOdinBeenAdded?: boolean;
}

export interface Campaign003FlagDefinition {
  scenario: string;
  field: Campaign003FlagField;
  label: string;
}

export const CAMPAIGN_003_FLAGS: readonly Campaign003FlagDefinition[] = [
  { scenario: 'scenario1', field: 'hasCosmoBeenAdded', label: 'Cosmo añadido a la reserva' },
  {
    scenario: 'scenario1',
    field: 'hasSecurityBreachBeenAdded',
    label: 'Violación de seguridad añadida a la reserva',
  },
  { scenario: 'scenario2', field: 'hasShawarmaBeenAdded', label: 'Shawarma añadido a la reserva' },
  {
    scenario: 'scenario2',
    field: 'hasBlackSwanBeenAdded',
    label: 'Cisne Negro añadido a la reserva',
  },
  {
    scenario: 'scenario2',
    field: 'isAvengersTowerDamaged',
    label: 'Torre de los Vengadores dañada',
  },
  { scenario: 'scenario3', field: 'hasZapBeenAdded', label: 'Calambrazo añadido a la reserva' },
  {
    scenario: 'scenario3',
    field: 'isInfinityGauntlet1BCompleted',
    label: 'Las Gemas del Infinito 1B completado',
  },
  {
    scenario: 'scenario4',
    field: 'hasNornStoneBeenAdded',
    label: 'Piedra de las nornas añadida a la reserva',
  },
  { scenario: 'scenario4', field: 'hasOdinBeenAdded', label: 'Odín añadido a la reserva' },
];

const EDITABLE_STATUSES = ['CURRENT', 'SUCCESSFUL'] as const;

export type Campaign003MutationError = 'UNKNOWN_SCENARIO' | 'UNKNOWN_FLAG' | 'FLAG_NOT_EDITABLE';

export type Campaign003MutationResult =
  | { ok: true; run: CampaignRun }
  | { ok: false; error: Campaign003MutationError };

export function campaign003FlagsForScenario(
  key: string,
): readonly Campaign003FlagDefinition[] {
  return CAMPAIGN_003_FLAGS.filter((flag) => flag.scenario === key);
}

/** Missing flags read as false; an explicit false and an absent value are equivalent on read. */
export function readCampaign003Flag(
  entry: Campaign003ScenarioFields | undefined,
  field: Campaign003FlagField,
): boolean {
  return entry?.[field] === true;
}

/** Toggles one flag while its scenario is current or successful, even after the run ends. */
export function setCampaign003Flag(
  run: CampaignRun,
  key: string,
  field: Campaign003FlagField,
  value: boolean,
): Campaign003MutationResult {
  const definition = CAMPAIGN_003_FLAGS.find(
    (flag) => flag.scenario === key && flag.field === field,
  );
  if (definition === undefined) {
    const scenarioExists = CAMPAIGN_003_FLAGS.some((flag) => flag.scenario === key);
    return { ok: false, error: scenarioExists ? 'UNKNOWN_FLAG' : 'UNKNOWN_SCENARIO' };
  }

  const entry = run.scenarios[key];
  if (entry === undefined) return { ok: false, error: 'UNKNOWN_SCENARIO' };
  if (!(EDITABLE_STATUSES as readonly string[]).includes(entry.status)) {
    return { ok: false, error: 'FLAG_NOT_EDITABLE' };
  }

  const next = structuredClone(run);
  next.scenarios[key][field] = value;
  return { ok: true, run: next };
}

/** Resets every flag of one scenario to an explicit false, in place. */
export function resetCampaign003Flags(run: CampaignRun, key: string): void {
  const entry = run.scenarios[key];
  if (entry === undefined) return;
  for (const flag of campaign003FlagsForScenario(key)) {
    entry[flag.field] = false;
  }
}
