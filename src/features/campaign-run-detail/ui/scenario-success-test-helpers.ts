export function requireSuccessDialog(): HTMLDialogElement {
  const dialog = document.querySelector<HTMLDialogElement>('[data-role="scenario-success-dialog"]');
  if (dialog === null) throw new Error('Expected the scenario success dialog to be open');
  return dialog;
}

export function openSuccessDialog(root: ParentNode, scenarioKey: string): HTMLDialogElement {
  const succeed = root.querySelector<HTMLButtonElement>(
    `[data-action="succeed"][data-scenario="${scenarioKey}"]`,
  );
  if (succeed === null) throw new Error(`Expected a succeed button for ${scenarioKey}`);
  succeed.click();
  return requireSuccessDialog();
}

export function confirmSuccessDialog(): void {
  const dialog = requireSuccessDialog();
  const next = dialog.querySelector<HTMLButtonElement>('[data-action="next-step"]');
  if (next !== null) {
    next.click();
    const confirmAfterNext = requireSuccessDialog().querySelector<HTMLButtonElement>(
      '[data-action="confirm-success"]',
    );
    if (confirmAfterNext === null) return;
    confirmAfterNext.click();
    return;
  }
  const confirm = dialog.querySelector<HTMLButtonElement>('[data-action="confirm-success"]');
  if (confirm === null) throw new Error('Expected the confirm success button');
  confirm.click();
}

export function clickSucceedAndConfirm(root: ParentNode, scenarioKey: string): void {
  openSuccessDialog(root, scenarioKey);
  confirmSuccessDialog();
}

export function cancelSuccessDialog(): void {
  const cancel = requireSuccessDialog().querySelector<HTMLButtonElement>(
    '[data-action="cancel-success"]',
  );
  if (cancel === null) throw new Error('Expected the cancel success button');
  cancel.click();
}

export function removeSuccessDialog(): void {
  document.querySelector('[data-role="scenario-success-dialog"]')?.remove();
}
