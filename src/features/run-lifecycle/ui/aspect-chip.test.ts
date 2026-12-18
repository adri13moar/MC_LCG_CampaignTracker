import { describe, expect, it } from 'vitest';

import type { HeroAspect } from '../domain/campaign-run';
import { createAspectChip } from './aspect-chip';

describe('createAspectChip', () => {
  it('renders a single aspect chip with its raw value and Spanish label', () => {
    const chip = createAspectChip(['LEADERSHIP']);

    expect(chip.tagName).toBe('SPAN');
    expect(chip.dataset.role).toBe('aspect-chip');
    expect(chip.dataset.value).toBe('LEADERSHIP');
    expect(chip.hasAttribute('data-split')).toBe(false);
    expect(chip.textContent).toBe('Liderazgo');
  });

  it('renders the Multiaspecto tag for an empty aspect list', () => {
    const chip = createAspectChip([]);

    expect(chip.tagName).toBe('SPAN');
    expect(chip.dataset.role).toBe('aspect-chip');
    expect(chip.dataset.value).toBe('MULTIASPECT');
    expect(chip.hasAttribute('data-split')).toBe(false);
    expect(chip.textContent).toBe('Multiaspecto');
  });

  it('renders one diagonal split chip with both Spanish labels and colour hooks', () => {
    const chip = createAspectChip(['LEADERSHIP', 'JUSTICE']);

    expect(chip.tagName).toBe('SPAN');
    expect(chip.dataset.role).toBe('aspect-chip');
    expect(chip.dataset.split).toBe('LEADERSHIP,JUSTICE');
    expect(chip.hasAttribute('data-value')).toBe(false);
    expect(chip.textContent).toBe('Liderazgo + Justicia');
    expect(chip.style.getPropertyValue('--aspect-chip-primary').trim()).toBe(
      'var(--aspect-leadership)',
    );
    expect(chip.style.getPropertyValue('--aspect-chip-secondary').trim()).toBe(
      'var(--aspect-justice)',
    );
  });

  it('keeps a legacy single stored aspect as one chip without inventing a second aspect', () => {
    const legacyAspect = 'MYSTIC' as unknown as HeroAspect;

    const chip = createAspectChip([legacyAspect]);

    expect(chip.tagName).toBe('SPAN');
    expect(chip.dataset.role).toBe('aspect-chip');
    expect(chip.dataset.value).toBe('MYSTIC');
    expect(chip.hasAttribute('data-split')).toBe(false);
    expect(chip.textContent).toBe('MYSTIC');
  });
});
