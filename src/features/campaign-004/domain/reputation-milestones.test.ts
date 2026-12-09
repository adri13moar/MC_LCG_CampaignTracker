import { describe, expect, it } from 'vitest';

import { makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import type { CampaignRun, ScenarioStatus } from '../../run-lifecycle/domain/campaign-run';
import { applyReputationTransition } from './reputation';

function runAt(track: number, status: ScenarioStatus = 'SUCCESSFUL'): CampaignRun {
  return makeValidRun({
    campaignId: '004',
    scenarios: {
      scenario1: {
        status,
        reputationCalculator: {
          victoryPoints: track,
          noMinionsInPlay: false,
          noSideSchemesInPlay: false,
          noMainSchemeThreat: false,
          under18AccelerationTokens: false,
          noHeroDefeated: false,
        },
      },
      scenario2: { status: 'PENDING' },
      scenario3: { status: 'PENDING' },
      scenario4: { status: 'PENDING' },
      scenario5: { status: 'PENDING' },
    },
  });
}

describe('reputation milestone events', () => {
  it('reports every newly crossed level once, in ascending order with both sides', () => {
    const transition = applyReputationTransition(runAt(0, 'CURRENT'), runAt(25));
    expect(transition.events.map((event) => event.level)).toEqual([1, 5, 9, 13, 17, 21, 25]);
    expect(transition.events.every((event) => event.direction === 'UNLOCK')).toBe(true);
    expect(transition.events[0].milestones.map((entry) => entry.side)).toEqual(['ADVANTAGE', 'HANDICAP', 'HANDICAP']);
    expect(transition.events[4].milestones).toHaveLength(3);
    expect(transition.events[4].milestones.filter((entry) => entry.informational)).toHaveLength(2);
    expect(transition.previousTrack).toBe(0);
    expect(transition.track).toBe(25);
  });

  it('reports no milestones for the same value or values already above the cap', () => {
    const same = applyReputationTransition(runAt(9), runAt(9));
    expect(same.events).toEqual([]);
    expect(same.run).toBeDefined();
    expect(applyReputationTransition(runAt(30), runAt(50)).events).toEqual([]);
  });

  it('reports reversal in ascending level order and warns about manual cleanup', () => {
    const previous = runAt(17);
    previous.players[0].advantageAspectCard = 'Carta de aspecto';
    previous.players[0].planningAheadCard = 'Carta planificada';
    previous.players[0].shieldTech = { cardId: '1', isUpgraded: true };
    previous.osbornTechAdded = ['1', '2'];
    const next = runAt(8);
    next.players = structuredClone(previous.players);
    next.osbornTechAdded = [...previous.osbornTechAdded];

    const transition = applyReputationTransition(previous, next);
    expect(transition.events.map((event) => event.level)).toEqual([9, 13, 17]);
    expect(transition.events.every((event) => event.direction === 'REVERSE')).toBe(true);
    expect(transition.run.players[0].advantageAspectCard).toBeUndefined();
    expect(transition.run.players[0].planningAheadCard).toBeUndefined();
    expect(transition.run.players[0].shieldTech?.isUpgraded).toBe(false);
    expect(transition.run.osbornTechAdded).toEqual(['1']);
    expect(transition.events.flatMap((event) => event.warnings).join(' ')).toContain('Aspecto de ventaja');
    expect(transition.events.flatMap((event) => event.warnings).join(' ')).toContain('Planificación preventiva');
  });

  it('removes all S.H.I.E.L.D. Tech below 1 and does not restore cards on a later crossing', () => {
    const previous = runAt(13);
    previous.players[0].shieldTech = { cardId: '2', isUpgraded: true };
    previous.osbornTechAdded = ['1', '2'];
    const next = runAt(0, 'CURRENT');
    next.players = structuredClone(previous.players);
    next.osbornTechAdded = [...previous.osbornTechAdded];

    const reversed = applyReputationTransition(previous, next);
    expect(reversed.run.players[0]).not.toHaveProperty('shieldTech');
    expect(reversed.run.osbornTechAdded).toEqual([]);

    const nextRaised = runAt(13);
    nextRaised.players = structuredClone(reversed.run.players);
    nextRaised.osbornTechAdded = [...(reversed.run.osbornTechAdded ?? [])];
    const raisedAgain = applyReputationTransition(reversed.run, nextRaised);
    expect(raisedAgain.run.players[0]).not.toHaveProperty('shieldTech');
    expect(raisedAgain.run.players[0].advantageAspectCard).toBeUndefined();
    expect(raisedAgain.run.osbornTechAdded).toEqual([]);
  });

  it('keeps informational effects out of storage and tolerates empty reversible fields', () => {
    const previous = runAt(25);
    const next = runAt(0, 'CURRENT');
    const transition = applyReputationTransition(previous, next);
    expect(transition.events.flatMap((event) => event.milestones).some((entry) => entry.informational)).toBe(true);
    expect(transition.run.players[0]).not.toHaveProperty('advantageAspectCard');
    expect(transition.run.players[0]).not.toHaveProperty('planningAheadCard');
    expect(transition.run).not.toHaveProperty('reputationTrackValue');
  });
});
