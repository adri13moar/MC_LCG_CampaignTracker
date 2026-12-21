import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import type { ScenarioOptionsHandlers } from '../../campaign-run-detail/ui/campaign-detail-registry';
import { deriveReputationTrack } from '../domain/reputation';
import type { ReputationMilestoneEvent } from '../domain/reputation';
import { pendingOsbornThresholds, randomOsbornTechCandidate, recordOsbornTech } from '../domain/osborn-tech';
import { setPlayerAssetCard } from '../domain/scenario-assets';
import type { Campaign004PlayerAssetField } from '../domain/scenario-assets';
import { confirmShieldTechCard, dealShieldTechOffers, shieldTechPool } from '../domain/shield-tech';
import { catalogCardBySetNumber, OSBORN_TECH_ATTACHMENTS, SHIELD_TECH_CARDS } from '../data/catalogs';
import type { Campaign004CatalogCard } from '../data/catalogs';
import { openMilestoneDialog } from './milestone-dialog';
import type { MilestoneDialogHandle } from './milestone-dialog';
import { createReputationTrack } from './reputation-track';
import {
  appendCampaign004ScenarioControls,
  appendCampaign004ScenarioOptions,
  appendCampaign004ScenarioSummary,
} from './scenario-controls';
import type { Campaign004UiDeps } from './scenario-controls';

export interface Campaign004ReputationSection {
  element: HTMLElement;
  render(run: CampaignRun, readOnly: boolean): void;
  appendScenarioControls(row: HTMLElement, run: CampaignRun, key: string, readOnly: boolean): void;
  appendScenarioOptions(
    container: HTMLElement,
    run: CampaignRun,
    key: string,
    handlers: ScenarioOptionsHandlers,
  ): void;
  appendScenarioSummary(container: HTMLElement, run: CampaignRun, key: string): void;
  showMilestones(events: readonly ReputationMilestoneEvent[]): void;
  dispose(): void;
}

function action(name: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = name;
  button.textContent = label;
  return button;
}

export function createCampaign004ReputationSection(
  deps: Campaign004UiDeps,
): Campaign004ReputationSection {
  const element = document.createElement('section');
  element.dataset.role = 'campaign004-reputation';
  let currentRun: CampaignRun | undefined;
  let readOnly = false;
  let track = 0;
  let osbornCandidate: { threshold: number; cardId: string } | undefined;
  let activePlayer: number | undefined;
  let offers: readonly Campaign004CatalogCard[] = [];
  const declined = new Set<number>();
  let dialog: MilestoneDialogHandle | undefined;

  function nextUnresolvedPlayer(): number | undefined {
    if (currentRun === undefined) return undefined;
    return [...currentRun.players]
      .sort((left, right) => left.playerNumber - right.playerNumber)
      .find((player) => player.shieldTech === undefined && !declined.has(player.playerNumber))
      ?.playerNumber;
  }

  function dealActivePlayer(): void {
    if (currentRun === undefined || activePlayer === undefined) {
      offers = [];
      return;
    }
    offers = dealShieldTechOffers(currentRun, activePlayer);
  }

  function synchronizeSession(): void {
    if (currentRun === undefined) return;
    if (readOnly || track < 1) {
      activePlayer = undefined;
      offers = [];
      if (track < 1) declined.clear();
      return;
    }

    if (activePlayer !== undefined) {
      const playerExists = currentRun.players.some((player) => player.playerNumber === activePlayer);
      const pool = shieldTechPool(currentRun, activePlayer);
      const validOffers = offers.length === 3 && offers.every((offer) =>
        pool.some((card) => card.setNumber === offer.setNumber),
      );
      if (!playerExists) {
        activePlayer = undefined;
        offers = [];
      } else if (!validOffers) {
        dealActivePlayer();
      }
    }

    if (activePlayer === undefined) {
      activePlayer = nextUnresolvedPlayer();
      dealActivePlayer();
    }
  }

  function createOsbornSection(): HTMLElement {
    const section = document.createElement('section');
    section.dataset.role = 'osborn-tech';
    const heading = document.createElement('h2');
    heading.textContent = 'Tecnologías de Osborn';
    section.append(heading);

    const recorded = currentRun?.osbornTechAdded ?? [];
    const reached = [1, 13, 21].filter((threshold) => track >= threshold);
    const list = document.createElement('ul');
    list.dataset.role = 'osborn-tech-added';
    for (const [index, cardId] of recorded.entries()) {
      const item = document.createElement('li');
      const card = catalogCardBySetNumber(OSBORN_TECH_ATTACHMENTS, cardId);
      item.textContent = `Nivel ${reached[index] ?? '—'}: ${card?.spanishName ?? cardId}`;
      list.append(item);
    }
    section.append(list);

    if (currentRun === undefined) return section;
    const pending = pendingOsbornThresholds(currentRun, track);
    const lowest = pending[0];
    if (lowest === undefined) return section;

    if (osbornCandidate !== undefined && (
      osbornCandidate.threshold !== lowest || recorded.includes(osbornCandidate.cardId)
    )) {
      osbornCandidate = undefined;
    }
    const pendingText = document.createElement('p');
    pendingText.dataset.role = 'osborn-pending';
    pendingText.textContent = `Accesorio pendiente del nivel ${lowest}.`;
    section.append(pendingText);

    const candidateText = document.createElement('p');
    candidateText.dataset.role = 'osborn-candidate';
    const candidateCard = osbornCandidate === undefined
      ? undefined
      : catalogCardBySetNumber(OSBORN_TECH_ATTACHMENTS, osbornCandidate.cardId);
    candidateText.textContent = candidateCard?.spanishName ?? 'Pulsa «Aleatorio» para recibir un accesorio.';
    section.append(candidateText);

    const random = action('osborn-random', 'Aleatorio');
    random.disabled = readOnly;
    random.addEventListener('click', () => {
      if (currentRun === undefined) return;
      const candidate = randomOsbornTechCandidate(currentRun);
      if (candidate === undefined) {
        candidateText.textContent = 'No hay catálogo de Tecnologías de Osborn disponible.';
        random.disabled = true;
        return;
      }
      osbornCandidate = { threshold: lowest, cardId: candidate.setNumber };
      if (currentRun !== undefined) render(currentRun, readOnly);
    });
    section.append(random);

    const record = action('osborn-record', 'Añadir accesorio');
    record.disabled = readOnly || osbornCandidate === undefined;
    record.addEventListener('click', () => {
      const candidate = osbornCandidate;
      if (candidate === undefined) return;
      void deps.apply((current) => recordOsbornTech(current, deriveReputationTrack(current), candidate.cardId))
        .then((saved) => {
          if (!saved) return;
          osbornCandidate = undefined;
          if (currentRun !== undefined) render(currentRun, readOnly);
        });
    });
    section.append(record);
    return section;
  }

  function appendTextAsset(
    panel: HTMLElement,
    player: PlayerData,
    field: Campaign004PlayerAssetField,
    labelText: string,
    role: string,
    requiredTrack: number,
  ): void {
    const label = document.createElement('label');
    label.textContent = labelText;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 50;
    input.dataset.role = role;
    input.dataset.player = String(player.playerNumber);
    input.value = player[field] ?? '';
    input.disabled = readOnly || track < requiredTrack;
    input.addEventListener('change', () => {
      void deps.apply((current) => setPlayerAssetCard(current, player.playerNumber, field, input.value));
    });
    label.append(input);
    panel.append(label);
  }

  function focusFirstOffer(): void {
    element.querySelector<HTMLButtonElement>('[data-action="shield-choose"]')?.focus();
  }

  function openEditor(playerNumber: number): void {
    activePlayer = playerNumber;
    declined.delete(playerNumber);
    dealActivePlayer();
    if (currentRun !== undefined) render(currentRun, readOnly);
    focusFirstOffer();
  }

  function confirmChoice(playerNumber: number, cardId: string): void {
    void deps.apply((current) =>
      confirmShieldTechCard(current, playerNumber, cardId, deriveReputationTrack(current)),
    ).then((saved) => {
      if (!saved) return;
      declined.delete(playerNumber);
      activePlayer = undefined;
      offers = [];
      if (currentRun !== undefined) render(currentRun, readOnly);
    });
  }

  function declineChoice(playerNumber: number): void {
    const player = currentRun?.players.find((candidate) => candidate.playerNumber === playerNumber);
    if (player?.shieldTech !== undefined) {
      void deps.apply((current) =>
        confirmShieldTechCard(current, playerNumber, null, deriveReputationTrack(current)),
      ).then((saved) => {
        if (!saved) return;
        declined.add(playerNumber);
        activePlayer = undefined;
        offers = [];
        if (currentRun !== undefined) render(currentRun, readOnly);
      });
      return;
    }

    declined.add(playerNumber);
    activePlayer = undefined;
    offers = [];
    if (currentRun !== undefined) render(currentRun, readOnly);
  }

  function appendShieldAssistant(panel: HTMLElement, player: PlayerData): void {
    const stored = player.shieldTech;
    if (stored !== undefined) {
      const card = catalogCardBySetNumber(SHIELD_TECH_CARDS, stored.cardId);
      const text = document.createElement('p');
      text.dataset.role = 'shield-tech-card';
      text.dataset.player = String(player.playerNumber);
      text.textContent = card?.spanishName ?? stored.cardId;
      if (stored.isUpgraded) {
        const upgraded = document.createElement('strong');
        upgraded.textContent = ' MEJORADO';
        text.append(upgraded);
      }
      panel.append(text);
    } else if (track >= 1 && !declined.has(player.playerNumber)) {
      const badge = document.createElement('span');
      badge.dataset.role = 'shield-tech-badge';
      badge.dataset.player = String(player.playerNumber);
      badge.textContent = 'Tecnología de S.H.I.E.L.D. pendiente';
      panel.append(badge);
    }

    if (readOnly || track < 1) return;
    if (activePlayer === player.playerNumber) {
      const offerList = document.createElement('div');
      offerList.dataset.role = 'shield-tech-offers';
      offerList.dataset.player = String(player.playerNumber);
      for (const offer of offers) {
        const choose = action('shield-choose', offer.spanishName);
        choose.dataset.player = String(player.playerNumber);
        choose.dataset.card = offer.setNumber;
        choose.addEventListener('click', () => confirmChoice(player.playerNumber, offer.setNumber));
        offerList.append(choose);
      }
      panel.append(offerList);

      const reroll = action('shield-reroll', 'Aleatorio');
      reroll.dataset.player = String(player.playerNumber);
      reroll.disabled = offers.length !== 3;
      reroll.addEventListener('click', () => {
        dealActivePlayer();
        if (currentRun !== undefined) render(currentRun, readOnly);
        focusFirstOffer();
      });
      const decline = action('shield-decline', 'No seleccionar');
      decline.dataset.player = String(player.playerNumber);
      decline.addEventListener('click', () => declineChoice(player.playerNumber));
      panel.append(reroll, decline);
      return;
    }

    if (stored !== undefined || declined.has(player.playerNumber) || activePlayer === undefined) {
      const edit = action('shield-edit', stored === undefined ? 'Elegir' : 'Cambiar');
      edit.dataset.player = String(player.playerNumber);
      edit.addEventListener('click', () => openEditor(player.playerNumber));
      panel.append(edit);
    }
  }

  function createPlayerAssets(): HTMLElement {
    const section = document.createElement('section');
    section.dataset.role = 'campaign004-player-assets';
    const shieldHeading = document.createElement('h2');
    shieldHeading.dataset.role = 'shield-tech-heading';
    shieldHeading.textContent = 'Tecnologías de S.H.I.E.L.D.';
    section.append(shieldHeading);

    for (const player of currentRun?.players ?? []) {
      const panel = document.createElement('article');
      panel.dataset.role = 'campaign004-player-asset';
      panel.dataset.player = String(player.playerNumber);
      const heading = document.createElement('h3');
      heading.textContent = `${player.playerName} — ${player.heroeName}`;
      panel.append(heading);
      appendTextAsset(panel, player, 'advantageAspectCard', 'Aspecto de ventaja', 'advantage-aspect', 9);
      appendTextAsset(panel, player, 'planningAheadCard', 'Planificación preventiva', 'planning-ahead', 17);
      appendShieldAssistant(panel, player);
      section.append(panel);
    }

    const live = document.createElement('p');
    live.dataset.role = 'shield-tech-live';
    live.setAttribute('aria-live', 'polite');
    if (activePlayer !== undefined && offers.length === 3) {
      live.textContent = `Jugador ${activePlayer}: ${offers.map((offer) => offer.spanishName).join(', ')}`;
    }
    section.append(live);
    return section;
  }

  function render(run: CampaignRun, nextReadOnly: boolean): void {
    currentRun = run;
    readOnly = nextReadOnly;
    track = deriveReputationTrack(run);
    synchronizeSession();
    element.replaceChildren(createReputationTrack(track), createOsbornSection(), createPlayerAssets());
  }

  return {
    element,
    render,
    appendScenarioControls(row, run, key, scenarioReadOnly): void {
      appendCampaign004ScenarioControls(row, run, key, scenarioReadOnly, deps);
    },
    appendScenarioOptions(container, run, key, handlers): void {
      appendCampaign004ScenarioOptions(container, run, key, handlers, {
        random: deps.random,
      });
    },
    appendScenarioSummary(container, run, key): void {
      appendCampaign004ScenarioSummary(container, run, key);
    },
    showMilestones(events): void {
      if (events.length === 0) return;
      dialog?.close();
      dialog = openMilestoneDialog(events, currentRun?.campaignId ?? '004');
    },
    dispose(): void {
      dialog?.close();
      dialog = undefined;
      activePlayer = undefined;
      offers = [];
      currentRun = undefined;
    },
  };
}
