import { afterEach, describe, expect, it } from 'vitest';

import { milestonesAtLevel } from '../data/catalogs';
import { openMilestoneDialog } from './milestone-dialog';
import type { ReputationMilestoneEvent } from '../domain/reputation';

const events: ReputationMilestoneEvent[] = [
  { level: 1, direction: 'UNLOCK', milestones: milestonesAtLevel(1), warnings: [] },
  { level: 9, direction: 'REVERSE', milestones: milestonesAtLevel(9), warnings: ['Retira las copias del mazo.'] },
];

afterEach(() => {
  document.body.replaceChildren();
});

describe('campaign 004 milestone dialog', () => {
  it('opens one accessible dialog with both sides, informational markers and warnings', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Origen';
    document.body.append(trigger);
    trigger.focus();

    const handle = openMilestoneDialog(events, '004');
    const dialog = document.querySelector<HTMLDialogElement>('[data-role="milestone-dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.open).toBe(true);
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(dialog?.textContent).toContain('Nivel 1');
    expect(dialog?.textContent).toContain('Nivel 9');
    expect(dialog?.textContent).toContain('Ventaja');
    expect(dialog?.textContent).toContain('Desventaja');
    expect(dialog?.textContent).toContain('Informativo');
    expect(dialog?.textContent).toContain('Retira las copias del mazo.');
    expect(dialog?.dataset.mode).toBe('warning');
    expect(dialog?.dataset.campaign).toBe('004');
    expect(dialog?.dataset.theme).toBe('campaign');
    expect(dialog?.parentElement).toBe(document.body);
    expect(document.activeElement).toBe(dialog?.querySelector('[data-action="close-milestones"]'));

    handle.close();
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes with Escape and restores focus', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    openMilestoneDialog([events[0]], '004');
    const dialog = document.querySelector<HTMLDialogElement>('[data-role="milestone-dialog"]');
    expect(dialog).not.toBeNull();

    dialog?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('falls back to the first trail control when the opener was replaced by a render', () => {
    const nav = document.createElement('nav');
    nav.dataset.role = 'breadcrumb';
    const trailButton = document.createElement('button');
    nav.append(trailButton);
    const trigger = document.createElement('button');
    document.body.append(nav, trigger);
    trigger.focus();
    const handle = openMilestoneDialog([events[0]], '004');
    trigger.remove();

    handle.close();
    expect(document.activeElement).toBe(trailButton);
  });

  it('falls back to the view content region when no trail control exists', () => {
    const content = document.createElement('main');
    content.dataset.role = 'view-content';
    content.tabIndex = -1;
    const trigger = document.createElement('button');
    document.body.append(content, trigger);
    trigger.focus();
    const handle = openMilestoneDialog([events[0]], '004');
    trigger.remove();

    handle.close();
    expect(document.activeElement).toBe(content);
  });

  it('closes without throwing when neither an opener nor a fallback target exists', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const handle = openMilestoneDialog([events[0]], '004');
    trigger.remove();

    expect(() => handle.close()).not.toThrow();
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();
  });

  it('uses the neutral theme without data-campaign for an unknown campaign id', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    const handle = openMilestoneDialog(events, '999');
    const dialog = document.querySelector<HTMLDialogElement>('[data-role="milestone-dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.dataset.campaign).toBeUndefined();
    expect(dialog?.dataset.theme).toBe('neutral');
    expect(dialog?.parentElement).toBe(document.body);

    handle.close();
    expect(document.querySelector('[data-role="milestone-dialog"]')).toBeNull();
  });
});
