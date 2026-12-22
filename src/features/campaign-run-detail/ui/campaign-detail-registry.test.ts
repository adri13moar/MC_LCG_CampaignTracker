import { afterEach, describe, expect, it, vi } from 'vitest';

import { campaign004ErrorMessage } from '../../campaign-004/ui/campaign-004-messages';
import { CAMPAIGN_007_SCENARIO_KEYS, SIDE_MISSIONS } from '../../campaign-007/data/catalogs';
import { ACTIVE_CAMPAIGN_IDS } from '../../campaign-registry/domain/campaign-ids';
import type { CampaignRun } from '../../run-lifecycle/domain/campaign-run';
import { InMemoryRunRepository } from '../../run-lifecycle/data/run-repository';
import { makeValidNormalPlayer, makeValidRun } from '../../run-lifecycle/domain/test-fixtures';
import { getCampaignDetailExtension } from './campaign-detail-registry';

const PROFESSOR_MISSION_KEY = 'PROTECT_PROFESSOR';

function makeContext() {
  return {
    repository: new InMemoryRunRepository(),
    save: vi.fn(async () => true),
    getCurrentRun: () => undefined,
    notify: vi.fn(),
    reportProgressError: vi.fn(),
    confirm: () => true,
    today: '2026-12-15',
    random: () => 0.5,
  };
}

function requireExtension(campaignId: string) {
  const extension = getCampaignDetailExtension(campaignId);
  if (extension === undefined) {
    throw new Error(`Expected a campaign detail extension for campaign ${campaignId}`);
  }
  return extension;
}

function makeRun007(): CampaignRun {
  return makeValidRun({
    runId: '007-DETAIL-REGISTRY-TEST',
    campaignId: '007',
    players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
    scenarios: Object.fromEntries(
      CAMPAIGN_007_SCENARIO_KEYS.map((key, index) => [
        key,
        { status: index === CAMPAIGN_007_SCENARIO_KEYS.length - 1 ? 'CURRENT' : 'SUCCESSFUL' },
      ]),
    ),
    sideMissions: SIDE_MISSIONS.map((mission) => ({
      missionKey: mission.missionKey,
      missionNameEs: mission.spanishName,
      setNumber: mission.setNumber,
      assignedScenario: mission.missionKey === PROFESSOR_MISSION_KEY ? 5 : null,
      isDefeated: mission.missionKey === PROFESSOR_MISSION_KEY,
      isNotDefeated: false,
    })),
    overseers: {},
    campaignResult: null,
  });
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign detail registry coverage', () => {
  it.each(ACTIVE_CAMPAIGN_IDS)('returns a defined extension for active campaign %s', (campaignId) => {
    expect(getCampaignDetailExtension(campaignId)).toBeDefined();
  });

  it('returns undefined for inactive or unknown campaign identifiers', () => {
    expect(getCampaignDetailExtension('009')).toBeUndefined();
    expect(getCampaignDetailExtension('unknown')).toBeUndefined();
  });
});

describe('campaign detail extension sections', () => {
  it.each(ACTIVE_CAMPAIGN_IDS)('creates a disposable section for campaign %s', (campaignId) => {
    const section = requireExtension(campaignId).createSection(makeContext());

    expect(typeof section.dispose).toBe('function');
    section.dispose();
  });

  it('exposes the campaign 004 reputation section contract', () => {
    const section = requireExtension('004').createSection(makeContext());

    expect(section.element).toBeInstanceOf(HTMLElement);
    expect(typeof section.showMilestones).toBe('function');
    section.dispose();
  });

  it('exposes the campaign 010 section rendering contract', () => {
    const section = requireExtension('010').createSection(makeContext());

    expect(section.element).toBeInstanceOf(HTMLElement);
    expect(typeof section.render).toBe('function');
    section.dispose();
  });

  it('exposes the campaign 001 player and scenario control hooks', () => {
    const section = requireExtension('001').createSection(makeContext());

    expect(typeof section.appendPlayerControls).toBe('function');
    expect(typeof section.appendScenarioControls).toBe('function');
    section.dispose();
  });

  it('exposes scenario rewards only for campaign 001', () => {
    const section001 = requireExtension('001').createSection(makeContext());
    expect(typeof section001.appendScenarioRewards).toBe('function');
    section001.dispose();

    const section002 = requireExtension('002').createSection(makeContext());
    expect(typeof section002.appendScenarioRewards).toBe('undefined');
    section002.dispose();
  });

  it('exposes the scenario rewards summary hook only for campaign 001', () => {
    const section001 = requireExtension('001').createSection(makeContext());
    expect(typeof section001.appendScenarioRewardsSummary).toBe('function');
    section001.dispose();

    const section002 = requireExtension('002').createSection(makeContext());
    expect(typeof section002.appendScenarioRewardsSummary).toBe('undefined');
    section002.dispose();
  });

  it('exposes per-scenario reward presence only for campaign 001', () => {
    const run = makeValidRun({
      runId: '001-DETAIL-REGISTRY-REWARDS',
      players: [{ playerNumber: 1, ...makeValidNormalPlayer() }],
      scenarios: {
        scenario1: { status: 'CURRENT' },
        scenario2: { status: 'PENDING' },
        scenario3: { status: 'PENDING' },
        scenario4: { status: 'PENDING' },
        scenario5: { status: 'PENDING' },
      },
    });
    const section001 = requireExtension('001').createSection(makeContext());
    const hasScenarioRewards = (
      section001 as {
        hasScenarioRewards?: (run: CampaignRun, scenarioKey: string) => boolean;
      }
    ).hasScenarioRewards;
    expect(typeof hasScenarioRewards).toBe('function');
    expect(hasScenarioRewards?.(run, 'scenario1')).toBe(true);
    expect(hasScenarioRewards?.(run, 'scenario2')).toBe(true);
    expect(hasScenarioRewards?.(run, 'scenario5')).toBe(true);
    expect(hasScenarioRewards?.(run, 'scenario3')).toBe(false);
    expect(hasScenarioRewards?.(run, 'scenario4')).toBe(false);
    section001.dispose();

    for (const campaignId of ACTIVE_CAMPAIGN_IDS.filter((id) => id !== '001')) {
      const section = requireExtension(campaignId).createSection(makeContext());
      expect((section as { hasScenarioRewards?: unknown }).hasScenarioRewards).toBeUndefined();
      section.dispose();
    }

    const unknownExtension = getCampaignDetailExtension('unknown');
    expect(unknownExtension).toBeUndefined();
    expect(
      (unknownExtension as { hasScenarioRewards?: unknown } | undefined)?.hasScenarioRewards,
    ).toBeUndefined();
  });

  it.each(['001', '002', '003', '004', '005', '008'])(
    'exposes scenario modal option and summary hooks for campaign %s',
    (campaignId) => {
      const section = requireExtension(campaignId).createSection(makeContext());

      expect(typeof section.appendScenarioOptions).toBe('function');
      expect(typeof section.appendScenarioSummary).toBe('function');
      section.dispose();
    },
  );

  it.each(['002', '008'])('exposes in-modal success validation for campaign %s', (campaignId) => {
    const section = requireExtension(campaignId).createSection(makeContext());

    expect(typeof section.validateScenarioSuccess).toBe('function');
    section.dispose();
  });

  it.each(['005', '006'])('exposes the external modal confirm block for campaign %s', (campaignId) => {
    const section = requireExtension(campaignId).createSection(makeContext());

    expect(typeof section.isSuccessBlocked).toBe('function');
    section.dispose();
  });

  it('keeps campaign 010 without success modal hooks', () => {
    const extension = requireExtension('010');
    const section = extension.createSection(makeContext());

    expect(extension.includeScenarioList).toBe(false);
    expect(typeof section.appendScenarioOptions).toBe('undefined');
    expect(typeof section.appendScenarioSummary).toBe('undefined');
    expect(typeof section.validateScenarioSuccess).toBe('undefined');
    expect(typeof section.appendScenarioControls).toBe('undefined');
    section.dispose();
  });
});

describe('campaign detail extension flags and hooks', () => {
  it('allows terminal notes edit for campaign 003', () => {
    expect(requireExtension('003').allowsTerminalNotesEdit).toBe(true);
  });

  it('omits the shared scenario list for campaign 010', () => {
    expect(requireExtension('010').includeScenarioList).toBe(false);
  });

  it('provides the campaign 002 save preparation hook', () => {
    expect(typeof requireExtension('002').prepareSave).toBe('function');
  });

  it('provides the campaign 007 result guard and scenario 5 result options', () => {
    const extension = requireExtension('007');

    expect(typeof extension.scenarioResultGuard).toBe('function');
    expect(typeof extension.scenarioResultOptions).toBe('function');
    expect(extension.scenarioResultOptions?.(makeRun007(), 'scenario5')).toEqual(['SUCCESSFUL']);
  });

  it.each(['001', '002', '003', '004', '005', '006', '007', '008'])(
    'declares success-dialog Expert HP editing for campaign %s',
    (campaignId) => {
      expect(requireExtension(campaignId).expertHpEditing).toBe('success-dialog');
    },
  );

  it('declares inline Expert HP editing for campaign 010', () => {
    expect(requireExtension('010').expertHpEditing).toBe('inline');
  });

  it('exposes no Expert HP editing mode for inactive or unknown campaigns', () => {
    expect(getCampaignDetailExtension('009')?.expertHpEditing).toBeUndefined();
    expect(getCampaignDetailExtension('unknown')?.expertHpEditing).toBeUndefined();
  });
});

describe('campaign 004 detail messages', () => {
  it('returns the campaign 004 progress error messages', () => {
    expect(campaign004ErrorMessage('RUN_NOT_IN_PROGRESS')).toBe('La partida no está en curso.');
    expect(campaign004ErrorMessage('UNKNOWN_SCENARIO')).toBe('Escenario desconocido.');
  });

  it.each([
    ['FAILED_NOT_ALLOWED', 'La derrota solo se puede registrar en el último escenario en Experto.'],
    ['INVALID_HP', 'Los puntos de vida no son válidos.'],
    ['UNKNOWN_HERO', 'No se encontró el héroe en el catálogo.'],
  ] as const)('returns the campaign 004 message for %s', (error, expectedMessage) => {
    expect(campaign004ErrorMessage(error)).toBe(expectedMessage);
  });
});
