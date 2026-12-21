import { EVIDENCE_CARDS, THUNDERBOLT_KEYS } from './catalogs';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const CARD_TYPES = new Map(EVIDENCE_CARDS.map((card) => [card.id, card.type]));
const THUNDERBOLTS = new Set(THUNDERBOLT_KEYS);

function isEvidence(id: unknown, type?: string): id is string {
  if (typeof id !== 'string' || !CARD_TYPES.has(id)) return false;
  return type === undefined || CARD_TYPES.get(id) === type;
}

export function isValidCampaign008Fields(value: unknown): boolean {
  if (!isRecord(value)) return true;
  if (typeof value.campaignId !== 'string' || value.campaignId !== '008') return true;

  const truth = value.moleTruth;
  if (truth !== undefined) {
    if (!isRecord(truth)) return false;
    if (!isEvidence(truth.means, 'MEANS') || !isEvidence(truth.motive, 'MOTIVE') || !isEvidence(truth.opportunity, 'OPPORTUNITY')) {
      return false;
    }
  }
  if (value.moleRevealed !== undefined && typeof value.moleRevealed !== 'boolean') return false;

  if (value.players !== undefined) {
    if (!Array.isArray(value.players)) return false;
    for (const player of value.players) {
      if (!isRecord(player)) return false;
      if (player.heroeRec !== undefined) {
        if (
          typeof player.heroeRec !== 'number' ||
          !Number.isInteger(player.heroeRec) ||
          player.heroeRec < 1
        ) {
          return false;
        }
      }
    }
  }

  if (value.remainingSecrets !== undefined) {
    if (!isRecord(value.remainingSecrets)) return false;
    const maxSecret = value.campaignDifficulty === 'EXPERT' ? 3 : 4;
    for (const key of [1, 2, 3, 4]) {
      const row = value.remainingSecrets[key];
      if (row === undefined) continue;
      if (!isRecord(row)) return false;
      for (const field of ['medicalDirector', 'surveillanceDirector', 'operationsDirector']) {
        const secret = row[field];
        if (secret !== undefined && !(Number.isInteger(secret) && (secret as number) >= 0 && (secret as number) <= maxSecret)) {
          return false;
        }
      }
    }
  }

  const revealed = value.revealedEvidenceScenarios1To4;
  if (revealed !== undefined) {
    if (!isRecord(revealed)) return false;
    const seen = new Set<string>();
    for (const key of [1, 2, 3, 4]) {
      const id = revealed[key];
      if (id === undefined || id === null) continue;
      if (!isEvidence(id) || seen.has(id)) return false;
      seen.add(id);
    }
  }

  const scenarios = value.scenarios;
  if (!isRecord(scenarios)) return true;

  const s1 = scenarios.scenario1;
  if (isRecord(s1) && s1.totalThreat !== undefined) {
    if (!Number.isInteger(s1.totalThreat) || (s1.totalThreat as number) < 0) return false;
  }
  const s2 = scenarios.scenario2;
  if (isRecord(s2) && s2.rescuedCaptives !== undefined) {
    const value2 = s2.rescuedCaptives;
    if (!Number.isInteger(value2) || (value2 as number) < 0 || (value2 as number) > 4) return false;
  }
  const s3 = scenarios.scenario3;
  if (isRecord(s3) && s3.adaptoidUpgrades !== undefined) {
    const upgrades = s3.adaptoidUpgrades;
    if (!isRecord(upgrades)) return false;
    for (const field of ['flightUpgrade', 'sarahGarzaUpgrade', 'psionicUpgrade', 'strengthUpgrade']) {
      if (upgrades[field] !== undefined && typeof upgrades[field] !== 'boolean') return false;
    }
  }
  const s4 = scenarios.scenario4;
  if (isRecord(s4) && s4.survivingThunderbolts !== undefined) {
    const list = s4.survivingThunderbolts;
    if (!Array.isArray(list)) return false;
    if (!list.every((item) => typeof item === 'string' && THUNDERBOLTS.has(item as never))) return false;
    if (new Set(list).size !== list.length) return false;
  }
  const s5 = scenarios.scenario5;
  if (isRecord(s5)) {
    if (s5.guessedMole !== undefined && s5.guessedMole !== null && typeof s5.guessedMole !== 'boolean') return false;
    if (s5.neededExtraAttempts !== undefined && typeof s5.neededExtraAttempts !== 'boolean') return false;
    if (s5.assignedEvidence !== undefined) {
      const list = s5.assignedEvidence;
      if (!Array.isArray(list) || list.length > 2) return false;
      if (!list.every((id) => isEvidence(id))) return false;
      if (new Set(list).size !== list.length) return false;
    }
  }

  return true;
}
