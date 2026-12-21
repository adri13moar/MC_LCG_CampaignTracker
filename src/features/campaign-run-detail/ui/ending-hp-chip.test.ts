import { describe, expect, it } from 'vitest';

import type {
  CampaignRun,
  HeroAspect,
  PlayerData,
} from '../../run-lifecycle/domain/campaign-run';
import { makeValidExpertPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { createEndingHpChip, createEndingHpChips } from './ending-hp-chip';

function makePlayer(
  playerNumber: number,
  heroeId: string,
  heroeName: string,
  aspects: readonly HeroAspect[],
): PlayerData {
  return {
    playerNumber,
    ...makeValidExpertPlayer({ heroeId, heroeName }),
    aspects: [...aspects],
  };
}

function makeRun(players: PlayerData[]): CampaignRun {
  return makeValidRun({
    campaignDifficulty: 'EXPERT',
    scenarioDifficulty: 'EXPERT',
    playerCount: players.length,
    players,
    scenarios: {
      scenario1: { status: 'SUCCESSFUL' },
      scenario2: { status: 'PENDING' },
    },
  });
}

function chipStyle(element: HTMLElement, property: string): string {
  return element.style.getPropertyValue(property).trim();
}

describe('createEndingHpChip', () => {
  it('renders hero name and HP with a single aspect value hook and no inline variables', () => {
    const chip = createEndingHpChip({
      playerNumber: 1,
      heroeName: 'Spider-Man',
      hp: 10,
      aspects: ['JUSTICE'],
    });

    expect(chip.tagName).toBe('SPAN');
    expect(chip.dataset.role).toBe('ending-hp-chip');
    expect(chip.dataset.player).toBe('1');
    expect(chip.textContent).toBe('Spider-Man: 10');
    expect(chip.dataset.value).toBe('JUSTICE');
    expect(chip.hasAttribute('data-split')).toBe(false);
    expect(chipStyle(chip, '--aspect-chip-primary')).toBe('');
    expect(chipStyle(chip, '--aspect-chip-secondary')).toBe('');
  });

  it('renders the diagonal split hooks with lowercase variables for two aspects', () => {
    const chip = createEndingHpChip({
      playerNumber: 3,
      heroeName: 'Spiderwoman',
      hp: 6,
      aspects: ['LEADERSHIP', 'JUSTICE'],
    });

    expect(chip.dataset.player).toBe('3');
    expect(chip.textContent).toBe('Spiderwoman: 6');
    expect(chip.dataset.split).toBe('LEADERSHIP,JUSTICE');
    expect(chip.hasAttribute('data-value')).toBe(false);
    expect(chipStyle(chip, '--aspect-chip-primary')).toBe('var(--aspect-leadership)');
    expect(chipStyle(chip, '--aspect-chip-secondary')).toBe('var(--aspect-justice)');
  });

  it('renders the MULTIASPECT hook for an empty aspect list', () => {
    const chip = createEndingHpChip({
      playerNumber: 2,
      heroeName: 'Adam Warlock',
      hp: 9,
      aspects: [],
    });

    expect(chip.dataset.role).toBe('ending-hp-chip');
    expect(chip.textContent).toBe('Adam Warlock: 9');
    expect(chip.dataset.value).toBe('MULTIASPECT');
    expect(chip.hasAttribute('data-split')).toBe(false);
  });
});

describe('createEndingHpChips', () => {
  it('renders the container hooks and accessible name with chips in ascending player order', () => {
    const run = makeRun([
      makePlayer(1, 'SMPP', 'Spider-Man', ['LEADERSHIP']),
      makePlayer(2, 'CAPA', 'Captain America', ['PROTECTION']),
    ]);

    const container = createEndingHpChips(
      run,
      { 2: 7, 1: 10 },
      { 1: ['LEADERSHIP'], 2: ['PROTECTION'] },
    );

    expect(container.tagName).toBe('SPAN');
    expect(container.dataset.role).toBe('ending-hp');
    expect(container.dataset.field).toBe('ending-hp');
    expect(container.getAttribute('aria-label')).toBe('HP al final');
    expect(container.getAttribute('role')).toBe('group');

    const chips = Array.from(
      container.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );
    expect(chips.map((chip) => chip.dataset.player)).toEqual(['1', '2']);
    expect(chips.map((chip) => chip.textContent)).toEqual([
      'Spider-Man: 10',
      'Captain America: 7',
    ]);
    expect(container.textContent).toContain('Spider-Man: 10');
    expect(container.textContent).toContain('Captain America: 7');
    expect(container.textContent).not.toContain('HP al final:');
    expect(chips[0].dataset.value).toBe('LEADERSHIP');
    expect(chips[1].dataset.value).toBe('PROTECTION');
  });

  it('renders per-player aspect hooks from the stored snapshot', () => {
    const run = makeRun([
      makePlayer(1, 'SMPP', 'Spider-Man', ['LEADERSHIP']),
      makePlayer(2, 'ADWA', 'Adam Warlock', ['LEADERSHIP']),
      makePlayer(3, 'SPWO', 'Spiderwoman', ['LEADERSHIP']),
    ]);

    const container = createEndingHpChips(
      run,
      { 1: 10, 2: 9, 3: 6 },
      { 1: ['JUSTICE'], 2: [], 3: ['LEADERSHIP', 'JUSTICE'] },
    );

    const chips = Array.from(
      container.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );

    expect(chips[0].dataset.value).toBe('JUSTICE');
    expect(chips[0].hasAttribute('data-split')).toBe(false);
    expect(chips[1].dataset.value).toBe('MULTIASPECT');
    expect(chips[2].dataset.split).toBe('LEADERSHIP,JUSTICE');
    expect(chipStyle(chips[2], '--aspect-chip-primary')).toBe('var(--aspect-leadership)');
    expect(chipStyle(chips[2], '--aspect-chip-secondary')).toBe('var(--aspect-justice)');
  });

  it('prefers the stored snapshot over the current player aspects', () => {
    const run = makeRun([
      makePlayer(1, 'SMPP', 'Spider-Man', ['LEADERSHIP']),
    ]);

    const container = createEndingHpChips(run, { 1: 8 }, { 1: ['JUSTICE'] });

    const chip = container.querySelector<HTMLElement>('[data-role="ending-hp-chip"]');
    expect(chip).not.toBeNull();
    expect(chip?.dataset.value).toBe('JUSTICE');
    expect(chip?.textContent).toBe('Spider-Man: 8');
  });

  it('falls back to the current player aspects when endingAspects is undefined', () => {
    const run = makeRun([
      makePlayer(1, 'SPWO', 'Spiderwoman', ['LEADERSHIP', 'JUSTICE']),
      makePlayer(2, 'ADWA', 'Adam Warlock', []),
    ]);

    const container = createEndingHpChips(run, { 1: 10, 2: 9 });

    const chips = Array.from(
      container.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );

    expect(chips[0].dataset.split).toBe('LEADERSHIP,JUSTICE');
    expect(chips[1].dataset.value).toBe('MULTIASPECT');
  });

  it('falls back to the current player aspects when endingAspects lacks that key', () => {
    const run = makeRun([
      makePlayer(1, 'SMPP', 'Spider-Man', ['PROTECTION']),
      makePlayer(2, 'CAPA', 'Captain America', ['AGGRESSION']),
    ]);

    const container = createEndingHpChips(
      run,
      { 1: 10, 2: 7 },
      { 1: ['JUSTICE'] },
    );

    const chips = Array.from(
      container.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );

    expect(chips[0].dataset.value).toBe('JUSTICE');
    expect(chips[1].dataset.value).toBe('AGGRESSION');
  });

  it('uses the J{n}: {hp} fallback label and multiaspect hook when no player matches', () => {
    const run = makeRun([
      makePlayer(1, 'SMPP', 'Spider-Man', ['LEADERSHIP']),
    ]);

    const container = createEndingHpChips(run, { 3: 8 }, { 1: ['JUSTICE'] });

    const chips = Array.from(
      container.querySelectorAll<HTMLElement>('[data-role="ending-hp-chip"]'),
    );

    expect(chips).toHaveLength(1);
    expect(chips[0].dataset.player).toBe('3');
    expect(chips[0].textContent).toBe('J3: 8');
    expect(chips[0].dataset.value).toBe('MULTIASPECT');
    expect(chips[0].hasAttribute('data-split')).toBe(false);
  });

  it('does not mutate the run while rendering', () => {
    const players = [
      makePlayer(1, 'SMPP', 'Spider-Man', ['LEADERSHIP']),
      makePlayer(2, 'ADWA', 'Adam Warlock', []),
    ];
    const run = makeRun(players);
    const snapshot = JSON.stringify(run);

    createEndingHpChips(run, { 2: 7, 1: 10 }, { 1: ['JUSTICE'], 2: [] });

    expect(JSON.stringify(run)).toBe(snapshot);
  });
});
