import { isHeroAspect } from './aspect-catalog';
import { getHeroAspectPolicy } from './hero-aspect-policy';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function convertLegacyPlayerAspects(value: unknown): unknown {
  if (!isPlainRecord(value)) {
    return value;
  }

  if (Object.prototype.hasOwnProperty.call(value, 'aspects')) {
    return value;
  }

  const { aspect } = value;
  if (!isHeroAspect(aspect)) {
    return value;
  }

  const converted: Record<string, unknown> = { ...value };
  delete converted.aspect;
  converted.aspects =
    typeof value.heroeId === 'string' && getHeroAspectPolicy(value.heroeId) === 'MULTIASPECT'
      ? []
      : [aspect];
  return converted;
}

export function convertLegacyRunAspects(value: unknown): unknown {
  if (!isPlainRecord(value) || !Array.isArray(value.players)) {
    return value;
  }

  let changed = false;
  const players = value.players.map((player) => {
    const converted = convertLegacyPlayerAspects(player);
    if (converted !== player) {
      changed = true;
    }
    return converted;
  });

  if (!changed) {
    return value;
  }

  return { ...value, players };
}
