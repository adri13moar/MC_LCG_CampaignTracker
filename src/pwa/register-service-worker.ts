export function shouldRegisterServiceWorker(
  isProd: boolean,
  hasServiceWorkerContainer: boolean,
): boolean {
  return isProd && hasServiceWorkerContainer;
}

export async function registerServiceWorker(
  container: Pick<ServiceWorkerContainer, 'register'> | undefined,
  isProd: boolean,
): Promise<ServiceWorkerRegistration | undefined> {
  if (!shouldRegisterServiceWorker(isProd, container !== undefined) || !container) {
    return undefined;
  }

  return container.register('/sw.js', { scope: '/' });
}
