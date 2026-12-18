export interface PlayerCardInput {
  readonly playerNumber: number;
  readonly renderHeader: (region: HTMLElement) => void;
  readonly renderBody?: (region: HTMLElement) => void;
}

export function createPlayerCardsFrame(cards: readonly PlayerCardInput[]): HTMLElement {
  const frame = document.createElement('div');
  frame.dataset.role = 'player-cards';
  frame.dataset.players = String(cards.length);

  for (const input of cards) {
    const card = document.createElement('div');
    card.dataset.role = 'player-card';
    card.dataset.player = String(input.playerNumber);
    frame.append(card);

    const header = document.createElement('div');
    header.dataset.role = 'player-card-header';

    const body = document.createElement('div');
    body.dataset.role = 'player-card-body';

    card.append(header, body);

    input.renderHeader(header);
    if (input.renderBody) {
      input.renderBody(body);
    }
  }

  return frame;
}
