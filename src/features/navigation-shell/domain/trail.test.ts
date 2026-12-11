import { describe, expect, it } from 'vitest';

import { buildTrail, trailAnnouncement } from './trail';
import type { TrailInput, TrailLevel } from './trail';

const CAMPAIGN_NAME = 'Sinister Motives';

function labelsOf(input: TrailInput): string[] {
  return buildTrail(input).map((level) => level.label);
}

function kindsOf(input: TrailInput): Array<TrailLevel['kind']> {
  return buildTrail(input).map((level) => level.kind);
}

function currentOf(input: TrailInput): boolean[] {
  return buildTrail(input).map((level) => level.current);
}

describe('buildTrail', () => {
  it('renders a single root level for campaign selection', () => {
    const levels = buildTrail({ view: 'campaign-selection' });

    expect(levels).toHaveLength(1);
    expect(levels[0]).toEqual({ label: 'Campañas', kind: 'root', current: true });
  });

  it('appends the campaign name for run selection and marks it current', () => {
    const input: TrailInput = { view: 'run-selection', campaignName: CAMPAIGN_NAME };

    expect(labelsOf(input)).toEqual(['Campañas', CAMPAIGN_NAME]);
    expect(kindsOf(input)).toEqual(['root', 'view']);
    expect(currentOf(input)).toEqual([false, true]);
  });

  it('appends the campaign level and the Partida leaf for run detail', () => {
    const input: TrailInput = { view: 'run-detail', campaignName: CAMPAIGN_NAME };

    expect(labelsOf(input)).toEqual(['Campañas', CAMPAIGN_NAME, 'Partida']);
    expect(kindsOf(input)).toEqual(['root', 'campaign', 'view']);
    expect(currentOf(input)).toEqual([false, false, true]);
  });

  it('appends the campaign level and the Nueva partida leaf for run creation', () => {
    const input: TrailInput = { view: 'run-creation', campaignName: CAMPAIGN_NAME };

    expect(labelsOf(input)).toEqual(['Campañas', CAMPAIGN_NAME, 'Nueva partida']);
    expect(kindsOf(input)).toEqual(['root', 'campaign', 'view']);
    expect(currentOf(input)).toEqual([false, false, true]);
  });

  it('omits the campaign level for run detail when the campaign name is missing', () => {
    const inputs: readonly TrailInput[] = [
      { view: 'run-detail' },
      { view: 'run-detail', campaignName: '' },
      { view: 'run-detail', campaignName: '   ' },
    ];

    for (const input of inputs) {
      expect(labelsOf(input)).toEqual(['Campañas', 'Partida']);
      expect(kindsOf(input)).toEqual(['root', 'view']);
      expect(currentOf(input)).toEqual([false, true]);
    }
  });

  it('omits the campaign level for run creation when the campaign name is blank', () => {
    const input: TrailInput = { view: 'run-creation', campaignName: ' ' };

    expect(labelsOf(input)).toEqual(['Campañas', 'Nueva partida']);
    expect(kindsOf(input)).toEqual(['root', 'view']);
    expect(currentOf(input)).toEqual([false, true]);
  });

  it('marks only the last level as current at every depth', () => {
    const inputs: readonly TrailInput[] = [
      { view: 'campaign-selection' },
      { view: 'run-selection', campaignName: CAMPAIGN_NAME },
      { view: 'run-detail', campaignName: CAMPAIGN_NAME },
      { view: 'run-creation', campaignName: CAMPAIGN_NAME },
      { view: 'run-detail' },
    ];

    for (const input of inputs) {
      const levels = buildTrail(input);
      const currentIndexes = levels
        .map((level, index) => (level.current ? index : -1))
        .filter((index) => index >= 0);

      expect(currentIndexes).toEqual([levels.length - 1]);
    }
  });
});

describe('trailAnnouncement', () => {
  it('joins the trail labels with a comma and a space', () => {
    const levels = buildTrail({ view: 'run-detail', campaignName: CAMPAIGN_NAME });

    expect(trailAnnouncement(levels)).toBe('Campañas, Sinister Motives, Partida');
  });

  it('returns the only label for a single-level trail', () => {
    expect(trailAnnouncement(buildTrail({ view: 'campaign-selection' }))).toBe('Campañas');
  });

  it('announces the resolvable levels when the campaign level is omitted', () => {
    expect(trailAnnouncement(buildTrail({ view: 'run-detail' }))).toBe('Campañas, Partida');
  });
});
