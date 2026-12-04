import { UPDATE_NOTICE_STRINGS } from './update-notice';

const BANNER_CLASS = 'pwa-update-banner';

export interface UpdateBannerHandlers {
  onApply: () => void;
  onDismiss: () => void;
}

export function removeUpdateBanner(): void {
  document.querySelector(`.${BANNER_CLASS}`)?.remove();
}

/**
 * Creates or refreshes the single update banner. The banner is only a view:
 * callers supply the apply/dismiss behaviour and own the service worker calls.
 */
export function showUpdateBanner({ onApply, onDismiss }: UpdateBannerHandlers): void {
  removeUpdateBanner();

  const banner = document.createElement('aside');
  banner.className = BANNER_CLASS;
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');

  // Insert the empty live region first so screen readers announce the content
  // added below instead of missing a region created with its content.
  document.body.append(banner);

  const message = document.createElement('p');
  message.className = `${BANNER_CLASS}__message`;
  message.textContent = UPDATE_NOTICE_STRINGS.message;

  const actions = document.createElement('div');
  actions.className = `${BANNER_CLASS}__actions`;

  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = `${BANNER_CLASS}__button ${BANNER_CLASS}__button--primary`;
  confirmButton.textContent = UPDATE_NOTICE_STRINGS.confirm;
  confirmButton.addEventListener('click', onApply);

  const dismissButton = document.createElement('button');
  dismissButton.type = 'button';
  dismissButton.className = `${BANNER_CLASS}__button ${BANNER_CLASS}__button--ghost`;
  dismissButton.textContent = UPDATE_NOTICE_STRINGS.dismiss;
  dismissButton.addEventListener('click', onDismiss);

  actions.append(confirmButton, dismissButton);
  banner.append(message, actions);
}
