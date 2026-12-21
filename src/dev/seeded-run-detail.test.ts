import { afterEach, describe, expect, it, vi } from 'vitest';

import { InMemoryRunRepository } from '../features/run-lifecycle/data/run-repository';
import type { TabSync } from '../features/run-lifecycle/data/tab-sync';
import {
  cancelSuccessDialog,
  clickSucceedAndConfirm,
  openSuccessDialog,
  removeSuccessDialog,
} from '../features/campaign-run-detail/ui/scenario-success-test-helpers';
import { SEED_RUN_IDS, buildSeedRun } from './seed-run';
import { mountSeededRunDetail } from './seeded-run-detail';
import type { SeededRunDetailDeps, SeededRunDetailHandle } from './seeded-run-detail';

const TODAY = '2026-11-23';
const mountedElements: HTMLElement[] = [];

function tabSyncStub(): { tabSync: TabSync; unsubscribe: ReturnType<typeof vi.fn> } {
  const unsubscribe = vi.fn(() => undefined);
  return {
    tabSync: {
      publish: vi.fn(),
      subscribe: vi.fn(() => unsubscribe),
      close: vi.fn(),
    },
    unsubscribe,
  };
}

function required(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

async function mountDetail(
  repository: InMemoryRunRepository,
  runId: string = SEED_RUN_IDS.ONE_PLAYER,
): Promise<{
  handle: SeededRunDetailHandle;
  host: HTMLElement;
  status: HTMLElement;
  unsubscribe: ReturnType<typeof vi.fn>;
}> {
  const host = document.createElement('div');
  const status = document.createElement('div');
  document.body.append(host, status);
  mountedElements.push(host, status);
  const { tabSync, unsubscribe } = tabSyncStub();
  const deps: SeededRunDetailDeps = {
    host,
    status,
    repository,
    tabSync,
    runId,
    today: TODAY,
    campaignName: runId.includes('004') ? 'Motivos Siniestros' : 'La Tiranía de Cráneo Rojo',
  };
  const handle = mountSeededRunDetail(deps);
  await handle.load();
  return { handle, host, status, unsubscribe };
}

afterEach(() => {
  for (const element of mountedElements.splice(0)) element.remove();
  removeSuccessDialog();
});

describe('seeded run detail preview helper', () => {
  it('seeds the requested demo and mounts the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { host, status } = await mountDetail(repository);

    expect(required(host, '[data-role="run-detail"]').dataset.state).toBe('ready');
    expect(required(host, '[data-role="player-cards"]').dataset.players).toBe('1');
    expect(required(host, '[data-role="scenario-row"][data-scenario="scenario1"]').dataset.status).toBe('CURRENT');
    expect((await repository.get(SEED_RUN_IDS.ONE_PLAYER))?.campaignDifficulty).toBe('EXPERT');
    expect(status.textContent).toBe('');
  });

  it('preserves an already stored run', async () => {
    const stored = buildSeedRun(SEED_RUN_IDS.FOUR_PLAYERS, TODAY);
    stored.notes = 'Local edit';
    const repository = new InMemoryRunRepository([stored]);
    const { host } = await mountDetail(repository, SEED_RUN_IDS.FOUR_PLAYERS);

    expect((await repository.get(SEED_RUN_IDS.FOUR_PLAYERS))?.notes).toBe('Local edit');
    expect(required(host, '[data-role="player-cards"]').dataset.players).toBe('4');
    expect((required(host, '[data-role="aspect"][data-player="3"]') as HTMLSelectElement).value).toBe('JUSTICE');
  });

  it('reports save failures in the aria-live status element', async () => {
    const repository = new InMemoryRunRepository([buildSeedRun(SEED_RUN_IDS.ONE_PLAYER, TODAY)]);
    const put = vi.spyOn(repository, 'put').mockRejectedValueOnce(new Error('Save failed'));
    const { host, status } = await mountDetail(repository);

    clickSucceedAndConfirm(host, 'scenario1');
    await vi.waitFor(() => {
      expect(status.textContent).toBe('No se pudo guardar el cambio. Inténtalo de nuevo.');
    });
    expect(put).toHaveBeenCalled();
  });

  it('mounts the partial reputation demo with its track and stored assistant state', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_004_REPUTATION);

    expect(required(host, '[data-role="reputation-track"]').dataset.value).toBe('17');
    expect(required(host, '[data-scenario="scenario3"]').dataset.status).toBe('CURRENT');
    expect(required(host, '[data-role="shield-tech-card"]').textContent).toContain('MEJORADO');
    expect(required(host, '[data-role="osborn-pending"]').textContent).toContain('13');
    expect(host.querySelectorAll('[data-action="shield-choose"][data-player="2"]')).toHaveLength(3);
  });

  it('mounts the campaign 002 Expert demo through the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_002_EXPERT);

    expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('002');
    expect(required(host, '[data-role="campaign-002-section"]')).toBeTruthy();
    expect(required(host, '[data-field="scenario-name"]').textContent).toBe(
      'Hermandad de los Badoon',
    );
    expect(
      required(host, '[data-role="scenario-row"][data-scenario="scenario5"] [data-field="scenario-name"]')
        .textContent,
    ).toBe('Ronan el Acusador');
    expect(required(host, '[data-role="player-units"][data-player="1"]').textContent).toContain(
      'Unidades disponibles: 1',
    );
    expect(required(host, '[data-field="headhunter-count"]').textContent).toContain('2');
  });

  it('mounts the campaign 003 mid-campaign demo through the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_003_MID);

    expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('003');
    expect(host.querySelector('[data-role="campaign-003-flags"]')).toBeNull();
    expect(required(host, '[data-field="scenario-name"]').textContent).toBe('Fauces Negras');
    expect(
      required(host, '[data-role="scenario-row"][data-scenario="scenario5"] [data-field="scenario-name"]')
        .textContent,
    ).toBe('Loki');
    expect(
      required(
        host,
        '[data-role="scenario-row"][data-scenario="scenario1"] [data-role="scenario-options-summary"]',
      ).textContent,
    ).toContain('Cosmo añadido a la reserva');

    const dialog = openSuccessDialog(host, 'scenario4');
    expect(
      (required(
        dialog,
        '[data-role="campaign-003-flag"][data-field="hasNornStoneBeenAdded"]',
      ) as HTMLInputElement).checked,
    ).toBe(true);
    cancelSuccessDialog();
  });

  it('mounts the campaign 005 mid-campaign demo through the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_005_MID);

    expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('005');
    expect(required(host, '[data-role="role-select"][data-player="1"]')).toBeTruthy();
    expect(required(host, '[data-field="scenario-name"]').textContent).toBe('Dientes de Sable');
    expect(
      required(host, '[data-role="scenario-row"][data-scenario="scenario5"] [data-field="scenario-name"]')
        .textContent,
    ).toBe('Magneto');
    expect(
      (required(host, '[data-role="future-past-card"][data-card="NIMROD"][data-scenario="1"]') as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(
      (required(host, '[data-role="future-past-card"][data-card="BASTION"][data-scenario="2"]') as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(
      (required(host, '[data-role="future-past-card"][data-card="NIMROD_GATE"][data-scenario="3"]') as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(
      (required(host, '[data-role="future-past-card"][data-card="NANOSENTINEL_TECH"][data-scenario="4"]') as HTMLInputElement)
        .checked,
    ).toBe(false);
    expect(
      required(
        host,
        '[data-role="scenario-row"][data-scenario="scenario3"] [data-role="scenario-options-summary"]',
      ).textContent,
    ).toContain('Júbilo está en juego (Escenario 3): Sí');
  });

  it('mounts the campaign 006 mid-campaign demo through the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_006_MID);

    expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('006');
    expect(required(host, '[data-field="scenario-name"]').textContent).toBe('Asedio Morlock');
    expect(
      required(host, '[data-role="scenario-row"][data-scenario="scenario5"] [data-field="scenario-name"]')
        .textContent,
    ).toBe('Dyscordia');
    expect(required(host, '[data-role="side-scheme-row"][data-key="GATHER_THE_TEAM"]')).toBeTruthy();
    expect(required(host, '[data-role="side-scheme-locked"]').textContent).toBe('Bloqueado');
    expect(
      (required(host, '[data-role="hope-damage"][data-scenario="3"]') as HTMLSelectElement).value,
    ).toBe('2');
  });

  it('mounts the campaign 008 mid-campaign demo through the real detail screen', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_008_MID);

    expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('008');
    expect(required(host, '[data-field="scenario-name"]').textContent).toBe('Viuda Negra');
    expect(
      required(host, '[data-role="scenario-row"][data-scenario="scenario5"] [data-field="scenario-name"]')
        .textContent,
    ).toBe('Barón Zemo');
    expect(required(host, '[data-role="campaign-008-section"]')).toBeTruthy();
    expect(host.querySelectorAll('[data-role="deduction-grid"]')).toHaveLength(3);
    expect(host.textContent).toContain('Teléfono pinchado');
  });

  it('mounts the campaign 010 mid-campaign demo through the non-linear path', async () => {
    const repository = new InMemoryRunRepository();
    const { host } = await mountDetail(repository, SEED_RUN_IDS.CAMPAIGN_010_MID);

    expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('010');
    expect(host.querySelector('[data-role="scenario-list"]')).toBeNull();
    expect(required(host, '[data-role="campaign-010-section"]')).toBeTruthy();
    expect(host.querySelectorAll('[data-role="campaign-010-scenario"]')).toHaveLength(5);
    expect(host.textContent).toContain('Cabeza de Martillo');
  });

  it('disposes the tab-sync subscription', async () => {
    const repository = new InMemoryRunRepository();
    const { handle, unsubscribe } = await mountDetail(repository);

    handle.dispose();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it.each([SEED_RUN_IDS.CAMPAIGN_004_ONE_PLAYER, SEED_RUN_IDS.CAMPAIGN_004_FOUR_PLAYERS])(
    'seeds and mounts the campaign 004 demo %s through the real detail screen',
    async (runId) => {
      const repository = new InMemoryRunRepository();
      const { host } = await mountDetail(repository, runId);
      const stored = await repository.get(runId);

      expect(stored?.campaignId).toBe('004');
      expect(required(host, '[data-role="run-detail"]').dataset.campaign).toBe('004');
      expect(required(host, '[data-role="player-cards"]').dataset.players).toBe(String(stored?.playerCount));
      expect(required(host, '[data-field="scenario-name"]').textContent).toBe('Hombre de Arena');
      expect(
        required(host, '[data-role="scenario-row"][data-scenario="scenario5"] [data-field="scenario-name"]')
          .textContent,
      ).toBe('Duende Veneno');
      expect(stored?.campaignDifficulty).toBe(
        runId === SEED_RUN_IDS.CAMPAIGN_004_ONE_PLAYER ? 'EXPERT' : 'NORMAL',
      );
    },
  );
});
