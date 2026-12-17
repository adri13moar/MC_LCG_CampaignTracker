# Spec 006 — Additive Data Contract

This document defines only the **additive** persistent shape required by Spec 006 and how it
maps onto the existing `CampaignRun` model. All field semantics, option labels, validation
rationale and UI mapping remain authoritative in
`specs/campaigns/001-the-rise-of-red-skull/data_spec.md`; this file does not restate them.

## 1. Additive types

```typescript
// Catalog keys transcribed from .sources/data/campaigns/001-the-rise-of-red-skull/.
export type RedSkullTechUpgrade =
  | 'LASER_CANNON'
  | 'EMERGENCY_TELEPORTER'
  | 'TACTICAL_SCANNER'
  | 'ADRENAL_STIMS';

export type RedSkullBasicUpgradeType = 'RECOVERY' | 'DEFENSE' | 'ATTACK' | 'THWART';
export type RedSkullBasicUpgradeTier = 'BASIC' | 'IMPROVED';

export interface RedSkullBasicUpgrade {
  type: RedSkullBasicUpgradeType;
  tier: RedSkullBasicUpgradeTier;
}

export type RedSkullObligation =
  | 'ZOLA_ALGORITHM'
  | 'MEDICAL_EMERGENCY'
  | 'MARTIAL_LAW'
  | 'ANTI_HERO_PROPAGANDA';

export type RedSkullRescuedAlly =
  | 'SHANG_CHI'
  | 'WHITE_TIGER'
  | 'MOON_KNIGHT'
  | 'ELEKTRA';

export type RedSkullExperimentalWeapon =
  | 'LASER_RIFLE'
  | 'ENERGY_SHIELD'
  | 'POWER_GAUNTLETS'
  | 'EXO_SUIT';

// Explicit draft progress (D-25). A skip is distinct from an unresolved turn.
export type DraftResolution =
  | { status: 'UNRESOLVED' }
  | { status: 'SELECTED'; value: string }
  | { status: 'SKIPPED' };

export interface UpgradeDraftState {
  kind: 'TECH' | 'BASIC';
  turnOrder: number[];
  resolutions: Record<number, DraftResolution>;
  finalized: boolean;
}
```

## 2. Placement on the shared run model

| Additive field | Host | Presence |
|---|---|---|
| `obligations: RedSkullObligation[]` | `PlayerData` | Optional; `[]` after first Expert edit |
| `techUpgrade?: RedSkullTechUpgrade` | `PlayerData` | Optional; written on draft finalization |
| `basicUpgrade?: RedSkullBasicUpgrade` | `PlayerData` | Optional; written on draft finalization |
| `rescuedAlly?: RedSkullRescuedAlly[]` | `PlayerData` | Optional; `[]` after all allies removed |
| `drafts?: { techUpgrade?: UpgradeDraftState; basicUpgrade?: UpgradeDraftState }` | `CampaignRun` | Optional; created when a draft opens |
| Scenario fields | `ScenarioEntry` via its existing index signature | Optional; defaults used for display only |

Scenario-level keys are `experimentalWeaponsAdded`, `delayCountersOnMainScheme`,
`rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`,
`playersEngagedWithEnemy` and `alliesRemovedFromCampaign`, matching the campaign data spec
verbatim. They are read and written through a typed campaign-001 module so no other campaign
observes them.

No existing field, run ID, scenario key or IndexedDB schema version changes.

## 3. Validation on backup import

- `obligations` and `rescuedAlly` contain only catalog keys and no duplicates.
- `experimentalWeaponsAdded` contains only experimental-weapon catalog keys and no duplicates.
- `alliesRemovedFromCampaign` is an array of up to 4 unique non-empty plain strings; it accepts
  both new `heroName - allyName` entries (from each run hero's `heroeSpecificAlly` entries) and
  legacy rescued-ally key strings preserved for compatibility, and rejects duplicates or blank
  entries.
- `obligations` and `rescuedAlly` contain at most four keys.
- `basicUpgrade.tier` is `BASIC` or `IMPROVED`; `basicUpgrade.type` is a catalog key.
- `drafts.*.turnOrder` contains each active player number exactly once; `resolutions` keys are
  a subset of that order; a `SELECTED` value belongs to the draft's catalog.
- Invalid additive data rejects the backup before any local run is modified.
- Missing additive fields are valid and are not written back on load (D-28).

## 4. Read behavior for legacy runs

| Missing value | Displayed as | Stored on load? |
|---|---|---|
| `techUpgrade`, `basicUpgrade` | `No disponible` | No |
| `rescuedAlly` | `No disponible` | No |
| `obligations` | Empty list | No |
| Scenario fields | Documented defaults | No |
| Draft state of a run with assigned upgrades | Finalized | No |
| Draft state of a run with no assigned upgrades | Not started | No |

A corrupt additive value is reported as unavailable; the rest of the run remains usable.
