import './update-banner.css';

import { registerServiceWorker } from './register-service-worker';
import {
  nextUpdateNoticeState,
  type UpdateNoticeAction,
  type UpdateNoticeState,
} from './update-notice';
import { removeUpdateBanner, showUpdateBanner } from './update-banner';

export async function bootstrapPwa(): Promise<void> {
  const container = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;
  const registration = await registerServiceWorker(container, import.meta.env.PROD);

  if (!registration || !container) {
    return;
  }

  let noticeState: UpdateNoticeState = 'hidden';

  const dispatch = (action: UpdateNoticeAction): UpdateNoticeState => {
    noticeState = nextUpdateNoticeState(noticeState, action);
    return noticeState;
  };

  const offerUpdate = (worker: ServiceWorker): void => {
    if (dispatch('available') !== 'available') {
      return;
    }

    showUpdateBanner({
      onApply: () => {
        removeUpdateBanner();

        if (dispatch('apply') === 'applied') {
          worker.postMessage({ type: 'SKIP_WAITING' });
        }
      },
      onDismiss: () => {
        removeUpdateBanner();
        dispatch('dismiss');
      },
    });
  };

  const revealUpdate = (worker: ServiceWorker): void => {
    if (worker.state === 'installed' && container.controller) {
      offerUpdate(worker);
      return;
    }

    if (worker.state === 'redundant') {
      return;
    }
  };

  const watchWorker = (worker: ServiceWorker): void => {
    const onStateChange = (): void => {
      revealUpdate(worker);

      if (worker.state === 'installed' || worker.state === 'redundant') {
        worker.removeEventListener('statechange', onStateChange);
      }
    };

    if (worker.state === 'installed') {
      revealUpdate(worker);
      return;
    }

    worker.addEventListener('statechange', onStateChange);
  };

  if (registration.waiting) {
    watchWorker(registration.waiting);
  }

  registration.addEventListener('updatefound', () => {
    if (registration.installing) {
      watchWorker(registration.installing);
    }
  });

  container.addEventListener('controllerchange', () => {
    if (noticeState === 'applied') {
      window.location.reload();
    }
  });
}

void bootstrapPwa().catch((error: unknown) => {
  console.error('PWA bootstrap failed', error);
});
