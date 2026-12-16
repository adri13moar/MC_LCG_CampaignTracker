import type { ReputationMilestoneEvent } from '../domain/reputation';

export interface MilestoneDialogHandle {
  close(): void;
}

export function openMilestoneDialog(
  events: readonly ReputationMilestoneEvent[],
): MilestoneDialogHandle {
  const activeElement = document.activeElement;
  const previousFocus = activeElement instanceof HTMLElement && activeElement !== document.body
    ? activeElement
    : null;
  const dialog = document.createElement('dialog');
  dialog.dataset.role = 'milestone-dialog';
  dialog.dataset.mode = events.some((event) => event.direction === 'REVERSE') ? 'warning' : 'unlock';
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'milestone-dialog-title');

  const title = document.createElement('h2');
  title.id = 'milestone-dialog-title';
  title.textContent = dialog.dataset.mode === 'warning'
    ? 'Cambios y avisos de reputación'
    : 'Nuevos hitos de reputación';
  dialog.append(title);

  for (const event of events) {
    const section = document.createElement('section');
    section.dataset.level = String(event.level);
    const heading = document.createElement('h3');
    heading.textContent = `Nivel ${event.level} — ${event.direction === 'UNLOCK' ? 'Desbloqueo' : 'Reversión'}`;
    section.append(heading);

    const list = document.createElement('ul');
    for (const milestone of event.milestones) {
      const item = document.createElement('li');
      item.dataset.side = milestone.side.toLowerCase();
      const side = milestone.side === 'ADVANTAGE' ? 'Ventaja' : 'Desventaja';
      item.textContent = `${side}: ${milestone.spanishText}`;
      if (milestone.informational) {
        const marker = document.createElement('span');
        marker.dataset.role = 'informational-effect';
        marker.textContent = ' Informativo';
        item.append(marker);
      }
      list.append(item);
    }
    section.append(list);

    if (event.warnings.length > 0) {
      const warnings = document.createElement('ul');
      warnings.dataset.role = 'milestone-warnings';
      for (const warning of event.warnings) {
        const item = document.createElement('li');
        item.textContent = warning;
        warnings.append(item);
      }
      section.append(warnings);
    }
    dialog.append(section);
  }

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.dataset.action = 'close-milestones';
  closeButton.textContent = 'Cerrar';
  dialog.append(closeButton);

  let closed = false;
  function close(): void {
    if (closed) return;
    closed = true;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    dialog.remove();
    if (previousFocus?.isConnected) {
      previousFocus.focus();
    } else {
      const fallbackTarget = document.querySelector<HTMLElement>('[data-role="breadcrumb"] button')
        ?? document.querySelector<HTMLElement>('[data-role="view-content"]');
      fallbackTarget?.focus();
    }
  }

  closeButton.addEventListener('click', close);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  });

  document.body.append(dialog);
  if (typeof dialog.showModal === 'function') {
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute('open', '');
    }
  } else {
    dialog.setAttribute('open', '');
  }
  if (!dialog.open) dialog.setAttribute('open', '');
  closeButton.focus();
  return { close };
}
