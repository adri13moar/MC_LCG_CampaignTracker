import { applyCampaignTheme } from '../theme/campaign-theme';

function showModally(dialog: HTMLDialogElement): void {
  if (typeof dialog.showModal === 'function') {
    try {
      dialog.showModal();
    } catch {
      // Fall through to the open-attribute fallback when modal display is refused.
    }
  }
  // Fall back to the open attribute when showModal is unavailable or left the dialog closed.
  if (!dialog.open) dialog.setAttribute('open', '');
}

export function openThemedDialog(dialog: HTMLDialogElement, campaignId: string): void {
  applyCampaignTheme(dialog, { kind: 'run-selection', campaignId });
  document.body.append(dialog);
  showModally(dialog);
}
