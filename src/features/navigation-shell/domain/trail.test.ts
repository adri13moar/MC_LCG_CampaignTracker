import { describe, expect, it } from 'vitest';

import { buildTrail, trailAnnouncement } from './trail';
import type { TrailDestination, TrailInput, TrailLevel } from './trail';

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

function destinationsOf(input: TrailInput): Array<TrailDestination | undefined> {
  return buildTrail(input).map((level) => level.destination);
}

describe('buildTrail', () => {
  it('accepts the main menu as a shell view and renders only the current Inicio root', () => {
    const levels = buildTrail({ view: 'main-menu' });

    expect(levels).toHaveLength(1);
    expect(levels).toEqual([
      { label: 'Inicio', kind: 'root', current: true, destination: undefined },
    ]);
    expect(destinationsOf({ view: 'main-menu' })).toEqual([undefined]);
  });

  it('gives the Inicio root the main-menu destination for campaign selection', () => {
    const levels = buildTrail({ view: 'campaign-selection' });

    expect(levels).toHaveLength(2);
    expect(levels).toEqual([
      { label: 'Inicio', kind: 'root', current: false, destination: 'main-menu' },
      { label: 'Campañas', kind: 'view', current: true, destination: undefined },
    ]);
    expect(destinationsOf({ view: 'campaign-selection' })).toEqual(['main-menu', undefined]);
  });

  it('ignores the campaign name for campaign selection', () => {
    const unnamed: TrailInput = { view: 'campaign-selection' };
    const named: TrailInput = { view: 'campaign-selection', campaignName: CAMPAIGN_NAME };

    expect(buildTrail(named)).toEqual(buildTrail(unnamed));
    expect(labelsOf(named)).toEqual(['Inicio', 'Campañas']);
    expect(kindsOf(named)).toEqual(['root', 'view']);
    expect(currentOf(named)).toEqual([false, true]);
    expect(destinationsOf(named)).toEqual(['main-menu', undefined]);
  });

  it('links Inicio to the main menu for my runs', () => {
    const levels = buildTrail({ view: 'my-runs' });

    expect(levels).toHaveLength(2);
    expect(levels).toEqual([
      { label: 'Inicio', kind: 'root', current: false, destination: 'main-menu' },
      { label: 'Mis partidas', kind: 'view', current: true, destination: undefined },
    ]);
    expect(destinationsOf({ view: 'my-runs' })).toEqual(['main-menu', undefined]);
  });

  it('ignores the campaign name for my runs', () => {
    const unnamed: TrailInput = { view: 'my-runs' };
    const named: TrailInput = { view: 'my-runs', campaignName: CAMPAIGN_NAME };

    expect(buildTrail(named)).toEqual(buildTrail(unnamed));
    expect(labelsOf(named)).toEqual(['Inicio', 'Mis partidas']);
    expect(kindsOf(named)).toEqual(['root', 'view']);
    expect(currentOf(named)).toEqual([false, true]);
    expect(destinationsOf(named)).toEqual(['main-menu', undefined]);
  });

  it('links Inicio to the main menu for statistics', () => {
    const levels = buildTrail({ view: 'statistics' });

    expect(levels).toHaveLength(2);
    expect(levels).toEqual([
      { label: 'Inicio', kind: 'root', current: false, destination: 'main-menu' },
      { label: 'Estadísticas', kind: 'view', current: true, destination: undefined },
    ]);
    expect(destinationsOf({ view: 'statistics' })).toEqual(['main-menu', undefined]);
  });

  it('ignores the campaign name for statistics', () => {
    const unnamed: TrailInput = { view: 'statistics' };
    const named: TrailInput = { view: 'statistics', campaignName: CAMPAIGN_NAME };

    expect(buildTrail(named)).toEqual(buildTrail(unnamed));
    expect(labelsOf(named)).toEqual(['Inicio', 'Estadísticas']);
    expect(kindsOf(named)).toEqual(['root', 'view']);
    expect(currentOf(named)).toEqual([false, true]);
    expect(destinationsOf(named)).toEqual(['main-menu', undefined]);
  });

  it('links Inicio to the main menu for backup', () => {
    const levels = buildTrail({ view: 'backup' });

    expect(levels).toHaveLength(2);
    expect(levels).toEqual([
      { label: 'Inicio', kind: 'root', current: false, destination: 'main-menu' },
      { label: 'Copia de seguridad', kind: 'view', current: true, destination: undefined },
    ]);
    expect(destinationsOf({ view: 'backup' })).toEqual(['main-menu', undefined]);
    expect(labelsOf({ view: 'backup' })).not.toContain('Campañas');
  });

  it('ignores the campaign name for backup', () => {
    const unnamed: TrailInput = { view: 'backup' };
    const named: TrailInput = { view: 'backup', campaignName: CAMPAIGN_NAME };

    expect(buildTrail(named)).toEqual(buildTrail(unnamed));
    expect(labelsOf(named)).toEqual(['Inicio', 'Copia de seguridad']);
    expect(kindsOf(named)).toEqual(['root', 'view']);
    expect(currentOf(named)).toEqual([false, true]);
    expect(destinationsOf(named)).toEqual(['main-menu', undefined]);
  });

  it('appends Campañas and the campaign name for run selection and marks the name current', () => {
    const input: TrailInput = { view: 'run-selection', campaignName: CAMPAIGN_NAME };

    expect(labelsOf(input)).toEqual(['Inicio', 'Campañas', CAMPAIGN_NAME]);
    expect(kindsOf(input)).toEqual(['root', 'view', 'view']);
    expect(currentOf(input)).toEqual([false, false, true]);
    expect(destinationsOf(input)).toEqual(['main-menu', 'campaign-selection', undefined]);
  });

  it('appends Campañas, the campaign level and the Partida leaf for run detail', () => {
    const input: TrailInput = { view: 'run-detail', campaignName: CAMPAIGN_NAME };

    expect(labelsOf(input)).toEqual(['Inicio', 'Campañas', CAMPAIGN_NAME, 'Partida']);
    expect(kindsOf(input)).toEqual(['root', 'view', 'campaign', 'view']);
    expect(currentOf(input)).toEqual([false, false, false, true]);
    expect(destinationsOf(input)).toEqual([
      'main-menu',
      'campaign-selection',
      'run-selection',
      undefined,
    ]);
  });

  it('appends Campañas, the campaign level and the Nueva partida leaf for run creation', () => {
    const input: TrailInput = { view: 'run-creation', campaignName: CAMPAIGN_NAME };

    expect(labelsOf(input)).toEqual(['Inicio', 'Campañas', CAMPAIGN_NAME, 'Nueva partida']);
    expect(kindsOf(input)).toEqual(['root', 'view', 'campaign', 'view']);
    expect(currentOf(input)).toEqual([false, false, false, true]);
    expect(destinationsOf(input)).toEqual([
      'main-menu',
      'campaign-selection',
      'run-selection',
      undefined,
    ]);
  });

  it('keeps only Inicio and Campañas for run selection when the campaign name is blank', () => {
    const inputs: readonly TrailInput[] = [
      { view: 'run-selection' },
      { view: 'run-selection', campaignName: '' },
      { view: 'run-selection', campaignName: '   ' },
    ];

    for (const input of inputs) {
      expect(labelsOf(input)).toEqual(['Inicio', 'Campañas']);
      expect(kindsOf(input)).toEqual(['root', 'view']);
      expect(currentOf(input)).toEqual([false, true]);
      expect(destinationsOf(input)).toEqual(['main-menu', undefined]);
    }
  });

  it('omits the campaign level for run detail when the campaign name is missing', () => {
    const inputs: readonly TrailInput[] = [
      { view: 'run-detail' },
      { view: 'run-detail', campaignName: '' },
      { view: 'run-detail', campaignName: '   ' },
    ];

    for (const input of inputs) {
      expect(labelsOf(input)).toEqual(['Inicio', 'Campañas', 'Partida']);
      expect(kindsOf(input)).toEqual(['root', 'view', 'view']);
      expect(currentOf(input)).toEqual([false, false, true]);
      expect(destinationsOf(input)).toEqual(['main-menu', 'campaign-selection', undefined]);
    }
  });

  it('omits the campaign level for run creation when the campaign name is blank', () => {
    const input: TrailInput = { view: 'run-creation', campaignName: ' ' };

    expect(labelsOf(input)).toEqual(['Inicio', 'Campañas', 'Nueva partida']);
    expect(kindsOf(input)).toEqual(['root', 'view', 'view']);
    expect(currentOf(input)).toEqual([false, false, true]);
    expect(destinationsOf(input)).toEqual(['main-menu', 'campaign-selection', undefined]);
  });

  it('marks only the last level as current with no destination at every depth', () => {
    const inputs: readonly TrailInput[] = [
      { view: 'main-menu' },
      { view: 'campaign-selection' },
      { view: 'my-runs' },
      { view: 'statistics' },
      { view: 'backup' },
      { view: 'run-selection', campaignName: CAMPAIGN_NAME },
      { view: 'run-detail', campaignName: CAMPAIGN_NAME },
      { view: 'run-creation', campaignName: CAMPAIGN_NAME },
      { view: 'run-selection' },
      { view: 'run-detail' },
      { view: 'run-creation' },
    ];

    for (const input of inputs) {
      const levels = buildTrail(input);
      const currentIndexes = levels
        .map((level, index) => (level.current ? index : -1))
        .filter((index) => index >= 0);

      expect(currentIndexes).toEqual([levels.length - 1]);

      for (const level of levels.slice(0, -1)) {
        expect(level.current).toBe(false);
        expect(level.destination).toBeDefined();
      }
      expect(levels[levels.length - 1].destination).toBeUndefined();
    }
  });

  it('assigns every non-current level the destination for its ancestor view', () => {
    expect(destinationsOf({ view: 'main-menu' })).toEqual([undefined]);
    expect(destinationsOf({ view: 'campaign-selection' })).toEqual(['main-menu', undefined]);
    expect(destinationsOf({ view: 'run-selection', campaignName: CAMPAIGN_NAME })).toEqual([
      'main-menu',
      'campaign-selection',
      undefined,
    ]);
    expect(destinationsOf({ view: 'run-detail', campaignName: CAMPAIGN_NAME })).toEqual([
      'main-menu',
      'campaign-selection',
      'run-selection',
      undefined,
    ]);
  });
});

describe('trailAnnouncement', () => {
  it('returns only Inicio for the main menu', () => {
    expect(trailAnnouncement(buildTrail({ view: 'main-menu' }))).toBe('Inicio');
  });

  it('announces Inicio and Campañas for the campaign selection', () => {
    expect(trailAnnouncement(buildTrail({ view: 'campaign-selection' }))).toBe(
      'Inicio, Campañas',
    );
  });

  it('announces Inicio and Mis partidas for my runs', () => {
    expect(trailAnnouncement(buildTrail({ view: 'my-runs' }))).toBe('Inicio, Mis partidas');
  });

  it('announces Inicio and Estadísticas for the statistics view', () => {
    expect(trailAnnouncement(buildTrail({ view: 'statistics' }))).toBe('Inicio, Estadísticas');
  });

  it('announces Inicio and Copia de seguridad for the backup view', () => {
    expect(trailAnnouncement(buildTrail({ view: 'backup' }))).toBe('Inicio, Copia de seguridad');
  });

  it('joins the trail labels with a comma and a space', () => {
    const levels = buildTrail({ view: 'run-detail', campaignName: CAMPAIGN_NAME });

    expect(trailAnnouncement(levels)).toBe('Inicio, Campañas, Sinister Motives, Partida');
  });

  it('announces the resolvable levels when the campaign level is omitted', () => {
    expect(trailAnnouncement(buildTrail({ view: 'run-detail' }))).toBe('Inicio, Campañas, Partida');
  });
});
