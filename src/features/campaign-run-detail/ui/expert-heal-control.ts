import type { CampaignRun, PlayerData } from '../../run-lifecycle/domain/campaign-run';
import { getHeroByHeroeId } from '../data/hero-catalog';
import type { ExpertHealDeps, ExpertHealPolicy } from '../domain/expert-heal';
import { getCampaignExpertHealPolicy } from './campaign-expert-heal-registry';
import type { HealConfirmOutcome } from './heal-dialog';
import { openHealDialog } from './heal-dialog';

export interface ExpertHealHandlers {
  apply(next: CampaignRun): Promise<boolean> | boolean;
  getCurrentRun?: () => CampaignRun | undefined;
  random: () => number;
  getPolicy?: (campaignId: string) => ExpertHealPolicy | undefined;
}

export function appendExpertHealControl(
  entry: HTMLElement,
  run: CampaignRun,
  player: PlayerData,
  readOnly: boolean,
  handlers: ExpertHealHandlers,
): void {
  if (run.campaignDifficulty !== 'EXPERT') return;

  const policy = (handlers.getPolicy ?? getCampaignExpertHealPolicy)(run.campaignId);
  if (policy === undefined) return;

  const deps: ExpertHealDeps = {
    random: handlers.random,
    heroLookup: getHeroByHeroeId,
  };

  const panel = document.createElement('div');
  panel.dataset.role = 'expert-heal-panel';

  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = 'heal';
  button.textContent = 'Curar';
  button.disabled =
    readOnly || run.status !== 'IN_PROGRESS' || !policy.canHeal(run, player.playerNumber, deps);

  button.addEventListener('click', () => {
    openHealDialog({
      opener: button,
      campaignId: run.campaignId,
      explanation: policy.explanation(run, player.playerNumber, deps),
      fields: policy.fields?.(run, player.playerNumber, deps) ?? [],
      confirm: async (values): Promise<HealConfirmOutcome> => {
        const latestRun = handlers.getCurrentRun?.() ?? run;
        const outcome = policy.heal(latestRun, player.playerNumber, deps, values);
        if (!outcome.ok) return { ok: false, message: outcome.message };
        const saved = await handlers.apply(outcome.run);
        return saved ? { ok: true, resultText: outcome.resultText } : { ok: false, message: null };
      },
    });
  });

  panel.append(button);
  entry.append(panel);
}
