import { afterEach, describe, expect, it, vi } from 'vitest';

import { openThemedDialog } from './themed-dialog';

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function freshDialog(): HTMLDialogElement {
  return document.createElement('dialog');
}

describe('openThemedDialog', () => {
  it('applies the active campaign theme, mounts the dialog on document.body and opens it', () => {
    const dialog = freshDialog();

    openThemedDialog(dialog, '001');

    expect(dialog.dataset.campaign).toBe('001');
    expect(dialog.dataset.theme).toBe('campaign');
    expect(dialog.dataset.watermark).toBe('true');
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.open).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('applies the theme of another active campaign', () => {
    const dialog = freshDialog();

    openThemedDialog(dialog, '008');

    expect(dialog.dataset.campaign).toBe('008');
    expect(dialog.dataset.theme).toBe('campaign');
    expect(dialog.dataset.watermark).toBe('true');
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.open).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it.each(['999', ''])(
    'falls back to the neutral theme for an unknown campaign id %j while still opening',
    (campaignId) => {
      const dialog = freshDialog();

      openThemedDialog(dialog, campaignId);

      expect(dialog.dataset.campaign).toBeUndefined();
      expect(dialog.dataset.theme).toBe('neutral');
      expect(dialog.dataset.watermark).toBe('false');
      expect(dialog.parentElement).toBe(document.body);
      expect(dialog.open).toBe(true);
      expect(dialog.hasAttribute('open')).toBe(true);
    },
  );

  it('falls back to the open attribute when showModal is missing', () => {
    const dialog = freshDialog();
    Object.defineProperty(dialog, 'showModal', { value: undefined, configurable: true });

    openThemedDialog(dialog, '001');

    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.open).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('falls back to the open attribute when showModal throws', () => {
    const dialog = freshDialog();
    const showModal = vi.fn(() => {
      throw new Error('blocked');
    });
    Object.defineProperty(dialog, 'showModal', {
      value: showModal,
      configurable: true,
      writable: true,
    });

    expect(() => openThemedDialog(dialog, '001')).not.toThrow();

    expect(showModal).toHaveBeenCalledOnce();
    expect(dialog.dataset.campaign).toBe('001');
    expect(dialog.dataset.theme).toBe('campaign');
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.open).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
  });
});
