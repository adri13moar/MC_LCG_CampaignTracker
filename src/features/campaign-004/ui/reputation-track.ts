import { capReputationTrack } from '../domain/reputation';

const LEVELS = [1, 5, 9, 13, 17, 21, 25] as const;

export function createReputationTrack(trackValue: number): HTMLElement {
  const section = document.createElement('section');
  section.dataset.role = 'reputation-track';
  section.dataset.value = String(trackValue);
  section.setAttribute('aria-label', `Reputación: ${trackValue}`);

  const heading = document.createElement('h2');
  heading.textContent = 'Reputación';
  const value = document.createElement('p');
  value.dataset.role = 'reputation-value';
  value.textContent = `Valor actual: ${trackValue}`;
  section.append(heading, value);

  const list = document.createElement('ol');
  list.dataset.role = 'reputation-levels';
  const capped = capReputationTrack(trackValue);
  for (const level of LEVELS) {
    const item = document.createElement('li');
    item.dataset.level = String(level);
    item.dataset.reached = String(capped >= level);
    item.textContent = `Nivel ${level} — ${capped >= level ? 'Alcanzado' : 'Pendiente'}`;
    list.append(item);
  }
  section.append(list);
  return section;
}
