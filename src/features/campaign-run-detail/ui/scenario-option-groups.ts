/**
 * Shared step-1 building blocks for the scenario success modal: a native
 * `fieldset`/`legend` group and a Spanish helper paragraph. Campaigns supply the
 * copy from their own spec; no rule lives here.
 */

export function scenarioInstruction(text: string): HTMLElement {
  const element = document.createElement('p');
  element.dataset.role = 'scenario-instruction';
  element.textContent = text;
  return element;
}

export function scenarioFieldset(role: string, legendText: string): HTMLFieldSetElement {
  const element = document.createElement('fieldset');
  element.dataset.role = role;
  const legend = document.createElement('legend');
  legend.textContent = legendText;
  element.append(legend);
  return element;
}
