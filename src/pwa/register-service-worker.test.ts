import { describe, expect, it, vi } from 'vitest';

import {
  registerServiceWorker,
  shouldRegisterServiceWorker,
} from './register-service-worker';

type Register = ServiceWorkerContainer['register'];
type RegisterContainer = Pick<ServiceWorkerContainer, 'register'>;

function createContainer(): RegisterContainer {
  return {
    register: vi.fn<Register>().mockResolvedValue({} as ServiceWorkerRegistration),
  };
}

describe('shouldRegisterServiceWorker', () => {
  it('registers only when the app is in production and the container exists', () => {
    expect(shouldRegisterServiceWorker(true, true)).toBe(true);
    expect(shouldRegisterServiceWorker(true, false)).toBe(false);
    expect(shouldRegisterServiceWorker(false, true)).toBe(false);
    expect(shouldRegisterServiceWorker(false, false)).toBe(false);
  });
});

describe('registerServiceWorker', () => {
  it('does not register outside production', async () => {
    const container = createContainer();

    await registerServiceWorker(container, false);

    expect(container.register).not.toHaveBeenCalled();
  });

  it('does not register without a service worker container', async () => {
    await expect(registerServiceWorker(undefined, true)).resolves.toBeUndefined();
  });

  it('registers the root service worker with the root scope in production', async () => {
    const container = createContainer();

    await registerServiceWorker(container, true);

    expect(container.register).toHaveBeenCalledOnce();
    expect(container.register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
  });
});
