import { describe, expect, it, vi } from 'vitest';

import { createPlayerCardsFrame } from './player-cards-frame';
import type { PlayerCardInput } from './player-cards-frame';

function required(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`Expected element matching ${selector}`);
  return element;
}

describe('createPlayerCardsFrame', () => {
  it.each([1, 2, 3, 4])(
    'returns a player-cards frame reporting %i players',
    (count) => {
      const cards: PlayerCardInput[] = Array.from({ length: count }, (_, index) => ({
        playerNumber: index + 1,
        renderHeader: vi.fn(),
      }));

      const frame = createPlayerCardsFrame(cards);

      expect(frame).toBeInstanceOf(HTMLElement);
      expect(frame.dataset.role).toBe('player-cards');
      expect(frame.dataset.players).toBe(String(count));
    },
  );

  it('renders one player-card child per input in input order with the player marker', () => {
    const frame = createPlayerCardsFrame([
      { playerNumber: 3, renderHeader: vi.fn() },
      { playerNumber: 1, renderHeader: vi.fn() },
      { playerNumber: 2, renderHeader: vi.fn() },
    ]);

    const cards = Array.from(frame.children);
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card.tagName).toBe('DIV');
      expect(card.getAttribute('data-role')).toBe('player-card');
    }
    expect(cards.map((card) => card.getAttribute('data-player'))).toEqual(['3', '1', '2']);
  });

  it('places one header region and one body region as the first two children of each card', () => {
    const frame = createPlayerCardsFrame([
      { playerNumber: 1, renderHeader: vi.fn(), renderBody: vi.fn() },
      { playerNumber: 2, renderHeader: vi.fn(), renderBody: vi.fn() },
    ]);

    const cards = Array.from(frame.children);
    expect(cards).toHaveLength(2);

    for (const card of cards) {
      expect(card.children).toHaveLength(2);
      const header = card.children[0];
      const body = card.children[1];
      expect(header.getAttribute('data-role')).toBe('player-card-header');
      expect(body.getAttribute('data-role')).toBe('player-card-body');
      expect(header.parentElement).toBe(card);
      expect(body.parentElement).toBe(card);
    }

    expect(frame.querySelectorAll('[data-role="player-card-header"]')).toHaveLength(2);
    expect(frame.querySelectorAll('[data-role="player-card-body"]')).toHaveLength(2);
    expect(new Set(cards.map((card) => card.children[0])).size).toBe(2);
    expect(new Set(cards.map((card) => card.children[1])).size).toBe(2);
  });

  it('calls each card header and body callback once with only its own region', () => {
    const spies = [1, 2].map((playerNumber) => ({
      renderHeader: vi.fn((region: HTMLElement) => {
        const field = document.createElement('span');
        field.dataset.field = `hero-name-${playerNumber}`;
        region.append(field);
      }),
      renderBody: vi.fn((region: HTMLElement) => {
        const control = document.createElement('button');
        control.dataset.role = `campaign-control-${playerNumber}`;
        region.append(control);
      }),
    }));

    const frame = createPlayerCardsFrame(
      [1, 2].map((playerNumber, index) => ({ playerNumber, ...spies[index] })),
    );

    const cards = Array.from(frame.children);
    expect(cards).toHaveLength(2);

    cards.forEach((card, index) => {
      const playerNumber = index + 1;
      const header = card.children[0];
      const body = card.children[1];
      const { renderHeader, renderBody } = spies[index];

      expect(renderHeader).toHaveBeenCalledOnce();
      expect(renderHeader.mock.calls[0]).toHaveLength(1);
      expect(renderHeader.mock.calls[0][0]).toBe(header);
      expect(renderBody).toHaveBeenCalledOnce();
      expect(renderBody.mock.calls[0]).toHaveLength(1);
      expect(renderBody.mock.calls[0][0]).toBe(body);

      const heroName = card.querySelector(`[data-field="hero-name-${playerNumber}"]`);
      expect(heroName?.parentElement).toBe(header);
      expect(body.querySelector(`[data-field="hero-name-${playerNumber}"]`)).toBeNull();

      const control = card.querySelector(`[data-role="campaign-control-${playerNumber}"]`);
      expect(control?.parentElement).toBe(body);
      expect(header.querySelector(`[data-role="campaign-control-${playerNumber}"]`)).toBeNull();
    });
  });

  it('keeps the body region as second child with no children when renderBody is omitted', () => {
    const frame = createPlayerCardsFrame([{ playerNumber: 1, renderHeader: vi.fn() }]);

    const card = frame.children[0];
    expect(card.children[1].getAttribute('data-role')).toBe('player-card-body');
    expect(card.children[1].childNodes).toHaveLength(0);
  });

  it('renders an empty player-cards frame for an empty input list', () => {
    const frame = createPlayerCardsFrame([]);

    expect(frame.dataset.role).toBe('player-cards');
    expect(frame.dataset.players).toBe('0');
    expect(frame.childElementCount).toBe(0);
    expect(frame.childNodes).toHaveLength(0);
  });

  it('shares no element instances between two frames created from identical inputs', () => {
    const makeInputs = (): PlayerCardInput[] => [
      { playerNumber: 1, renderHeader: vi.fn(), renderBody: vi.fn() },
      { playerNumber: 2, renderHeader: vi.fn(), renderBody: vi.fn() },
    ];

    const first = createPlayerCardsFrame(makeInputs());
    const second = createPlayerCardsFrame(makeInputs());

    expect(first).not.toBe(second);
    const firstCards = Array.from(first.children);
    const secondCards = Array.from(second.children);
    expect(firstCards).toHaveLength(2);
    expect(secondCards).toHaveLength(2);

    firstCards.forEach((firstCard, index) => {
      const secondCard = secondCards[index];
      expect(firstCard).not.toBe(secondCard);
      expect(firstCard.children[0]).not.toBe(secondCard.children[0]);
      expect(firstCard.children[1]).not.toBe(secondCard.children[1]);
      expect(first.contains(secondCard)).toBe(false);
      expect(second.contains(firstCard)).toBe(false);
    });

    const marker = document.createElement('span');
    marker.dataset.marker = 'only-first';
    firstCards[0].children[1].append(marker);

    expect(firstCards[0].children[1].querySelector('[data-marker="only-first"]')).toBe(marker);
    expect(secondCards[0].children[1].querySelector('[data-marker="only-first"]')).toBeNull();
    expect(secondCards[0].children[1].childNodes).toHaveLength(0);
  });

  it('passes each callback only its own card regions and never the card or another region', () => {
    const receivedHeaders: HTMLElement[] = [];
    const receivedBodies: HTMLElement[] = [];

    const frame = createPlayerCardsFrame(
      [1, 2, 3].map((playerNumber) => ({
        playerNumber,
        renderHeader: (region: HTMLElement) => {
          receivedHeaders.push(region);
          const marker = document.createElement('span');
          marker.dataset.marker = `header-${playerNumber}`;
          region.append(marker);
        },
        renderBody: (region: HTMLElement) => {
          receivedBodies.push(region);
          const marker = document.createElement('span');
          marker.dataset.marker = `body-${playerNumber}`;
          region.append(marker);
        },
      })),
    );

    const cards = Array.from(frame.children);
    expect(cards).toHaveLength(3);
    expect(receivedHeaders).toHaveLength(3);
    expect(receivedBodies).toHaveLength(3);
    expect(new Set(receivedHeaders).size).toBe(3);
    expect(new Set(receivedBodies).size).toBe(3);

    cards.forEach((card, index) => {
      const playerNumber = index + 1;
      const header = card.children[0];
      const body = card.children[1];

      expect(receivedHeaders[index]).toBe(header);
      expect(receivedBodies[index]).toBe(body);
      expect(receivedHeaders[index]).not.toBe(card);
      expect(receivedBodies[index]).not.toBe(card);
      expect(receivedHeaders[index]).not.toBe(receivedBodies[index]);
      expect(header.contains(receivedBodies[index])).toBe(false);
      expect(body.contains(receivedHeaders[index])).toBe(false);
      expect(required(card, `[data-marker="header-${playerNumber}"]`).parentElement).toBe(header);
      expect(required(card, `[data-marker="body-${playerNumber}"]`).parentElement).toBe(body);
      expect(header.querySelector('[data-marker^="body-"]')).toBeNull();
      expect(body.querySelector('[data-marker^="header-"]')).toBeNull();
    });
  });

  it('creates a card header and body region before invoking the callbacks', () => {
    const observedHeaders = new Map<string, { firstChild: boolean; nextSiblingRole: string | null }>();
    let bodyCalls = 0;

    const frame = createPlayerCardsFrame(
      [1, 2].map((playerNumber) => ({
        playerNumber,
        renderHeader: (region: HTMLElement) => {
          const card = region.parentElement;
          expect(card?.getAttribute('data-role')).toBe('player-card');
          expect(card?.getAttribute('data-player')).toBe(String(playerNumber));
          expect(card?.firstElementChild).toBe(region);
          expect(region.nextElementSibling?.getAttribute('data-role')).toBe('player-card-body');
          observedHeaders.set(String(playerNumber), {
            firstChild: card?.firstElementChild === region,
            nextSiblingRole: region.nextElementSibling?.getAttribute('data-role') ?? null,
          });
        },
        renderBody: (region: HTMLElement) => {
          bodyCalls += 1;
          const card = region.parentElement;
          expect(card?.getAttribute('data-role')).toBe('player-card');
          expect(card?.getAttribute('data-player')).toBe(String(playerNumber));
          expect(region.previousElementSibling?.getAttribute('data-role')).toBe(
            'player-card-header',
          );
          expect(card?.children[1]).toBe(region);
        },
      })),
    );

    expect(frame.dataset.role).toBe('player-cards');
    expect(observedHeaders.size).toBe(2);
    expect(observedHeaders.get('1')).toEqual({
      firstChild: true,
      nextSiblingRole: 'player-card-body',
    });
    expect(observedHeaders.get('2')).toEqual({
      firstChild: true,
      nextSiblingRole: 'player-card-body',
    });
    expect(bodyCalls).toBe(2);
  });
});
