import { describe, expect, it } from 'vitest';

import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import {
  ROLES,
  availableRoles,
  isRoleEditable,
  readRole,
  readRoleAspects,
  roleAspectLabels,
  roleRequirementMessage,
  selectRole,
} from './roles';

function player(number: number): PlayerData {
  return { playerNumber: number, ...makeValidNormalPlayer() };
}

function run005(overrides: Parameters<typeof makeValidRun>[0] = {}): CampaignRun {
  return makeValidRun({
    campaignId: '005',
    playerCount: 2,
    players: [player(1), player(2)],
    scenarios: {
      scenario1: { status: 'CURRENT' },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
    ...overrides,
  });
}

describe('campaign 005 roles', () => {
  it('transcribes the four roles with their Spanish names, aspects and five cards', () => {
    expect(ROLES.map((role) => [role.role, role.spanishName, ...role.aspects])).toEqual([
      ['BRAWLER', 'Luchador', 'Aggression', 'Protection'],
      ['COMMANDER', 'Comandante', 'Aggression', 'Leadership'],
      ['DEFENDER', 'Defensor', 'Justice', 'Protection'],
      ['PEACEKEEPER', 'Pacificador', 'Justice', 'Leadership'],
    ]);
    for (const role of ROLES) {
      expect(role.cards).toHaveLength(5);
      expect(role.cards.map((card) => card.cardNumber)).toEqual(
        role.role === 'BRAWLER'
          ? [176, 177, 178, 179, 180]
          : role.role === 'COMMANDER'
            ? [181, 182, 183, 184, 185]
            : role.role === 'DEFENDER'
              ? [186, 187, 188, 189, 190]
              : [191, 192, 193, 194, 195],
      );
    }
    expect(ROLES[0].cards[0]).toEqual({
      cardNumber: 176,
      englishName: 'Coup de Grâce',
      spanishName: 'Golpe de gracia',
    });
  });

  it('is editable only while scenario 1 is current', () => {
    expect(isRoleEditable(run005())).toBe(true);
    expect(
      isRoleEditable(
        run005({
          scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
        }),
      ),
    ).toBe(false);
    expect(isRoleEditable({ ...run005(), status: 'COMPLETED' })).toBe(false);
  });

  it('selects a role, copies aspects and clears upgrades', () => {
    const run = run005();
    run.players[0].roleUpgradesUsed = { 1: [176] };

    const result = selectRole(run, 1, 'BRAWLER');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(readRole(result.run.players[0])).toBe('BRAWLER');
    expect(readRoleAspects(result.run.players[0])).toEqual(['Aggression', 'Protection']);
    expect(result.run.players[0].roleUpgradesUsed).toEqual({});
    expect(run.players[0].role).toBeUndefined();
  });

  it('does not reset upgrades when the same role is selected again', () => {
    const run = run005();
    run.players[0].role = 'BRAWLER';
    run.players[0].roleAspects = ['Aggression', 'Protection'];
    run.players[0].roleUpgradesUsed = { 1: [176] };

    const result = selectRole(run, 1, 'BRAWLER');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.run.players[0].roleUpgradesUsed).toEqual({ 1: [176] });
  });

  it('rejects unknown players, unknown roles and taken roles', () => {
    const run = run005();
    run.players[1].role = 'DEFENDER';

    expect(selectRole(run, 9, 'BRAWLER')).toEqual({ ok: false, error: 'UNKNOWN_PLAYER' });
    expect(selectRole(run, 1, 'UNKNOWN' as never)).toEqual({
      ok: false,
      error: 'UNKNOWN_ROLE',
    });
    expect(selectRole(run, 1, 'DEFENDER')).toEqual({
      ok: false,
      error: 'ROLE_ALREADY_TAKEN',
    });
  });

  it('rejects selection once scenario 1 is no longer current', () => {
    const run = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    expect(selectRole(run, 1, 'BRAWLER')).toEqual({ ok: false, error: 'ROLE_NOT_EDITABLE' });
  });

  it('filters taken roles and reports the Spanish aspect labels', () => {
    const run = run005();
    run.players[1].role = 'DEFENDER';

    expect(availableRoles(run, 1)).toEqual(['BRAWLER', 'COMMANDER', 'PEACEKEEPER']);
    expect(availableRoles(run, 2)).toHaveLength(4);
    expect(roleAspectLabels(['Aggression', 'Justice'])).toEqual(['Agresividad', 'Justicia']);
  });

  it('explains the scenario 1 role requirement', () => {
    expect(roleRequirementMessage(run005())).toContain('Asigna un rol único a cada jugador');

    const complete = run005();
    complete.players[0].role = 'BRAWLER';
    complete.players[1].role = 'DEFENDER';
    expect(roleRequirementMessage(complete)).toBeUndefined();

    const duplicate = run005();
    duplicate.players[0].role = 'BRAWLER';
    duplicate.players[1].role = 'BRAWLER';
    expect(roleRequirementMessage(duplicate)).toContain('Asigna un rol único');

    const successful = run005({
      scenarios: { ...run005().scenarios, scenario1: { status: 'SUCCESSFUL' } },
    });
    expect(roleRequirementMessage(successful)).toBeUndefined();
  });
});
