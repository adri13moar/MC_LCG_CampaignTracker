/** Static transcriptions of the campaign 008 evidence, grids, Thunderbolts and scenarios. */

export interface Campaign008ScenarioDefinition { key: string; name: string; }

export const CAMPAIGN_008_SCENARIOS: readonly Campaign008ScenarioDefinition[] = [
  { key: 'scenario1', name: 'Viuda Negra' },
  { key: 'scenario2', name: 'Batroc' },
  { key: 'scenario3', name: 'M.O.D.O.K.' },
  { key: 'scenario4', name: 'Thunderbolts' },
  { key: 'scenario5', name: 'Barón Zemo' },
];

export const CAMPAIGN_008_SCENARIO_KEYS: readonly string[] = CAMPAIGN_008_SCENARIOS.map((scenario) => scenario.key);

export type EvidenceType = 'MEANS' | 'MOTIVE' | 'OPPORTUNITY';

export interface EvidenceCard { id: string; setNumber: number; nameEs: string; englishName: string; type: EvidenceType; }

export const EVIDENCE_CARDS: readonly EvidenceCard[] = [
  { id: 'EVD-001', setNumber: 1, nameEs: 'Expedientes médicos', englishName: 'Medical Records', type: 'MEANS' },
  { id: 'EVD-002', setNumber: 2, nameEs: 'Teléfono pinchado', englishName: 'Wiretap', type: 'MEANS' },
  { id: 'EVD-003', setNumber: 3, nameEs: 'Escaner de seguridad', englishName: 'Security Scanner', type: 'MEANS' },
  { id: 'EVD-004', setNumber: 4, nameEs: 'Dinero', englishName: 'Money', type: 'MOTIVE' },
  { id: 'EVD-005', setNumber: 5, nameEs: 'Chantaje', englishName: 'Blackmail', type: 'MOTIVE' },
  { id: 'EVD-006', setNumber: 6, nameEs: 'Ideología', englishName: 'Ideology', type: 'MOTIVE' },
  { id: 'EVD-007', setNumber: 7, nameEs: 'Acreditación de seguridad', englishName: 'Security Clearance', type: 'OPPORTUNITY' },
  { id: 'EVD-008', setNumber: 8, nameEs: 'Viaje', englishName: 'Travel', type: 'OPPORTUNITY' },
  { id: 'EVD-009', setNumber: 9, nameEs: 'Autoridad', englishName: 'Authority', type: 'OPPORTUNITY' },
];

export type BoardMemberKey = 'MEDICAL' | 'SURVEILLANCE' | 'OPERATIONS';

export interface DeductionGridRow { id: string; means: string; motive: string; opportunity: string; }

export interface DeductionGrid { key: BoardMemberKey; nameEs: string; rows: readonly DeductionGridRow[]; }

export const DEDUCTION_GRIDS: readonly DeductionGrid[] = [
  { key: 'MEDICAL', nameEs: 'Director médico', rows: [
    { id: 'MED-001', means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-007' },
    { id: 'MED-002', means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-008' },
    { id: 'MED-003', means: 'EVD-001', motive: 'EVD-005', opportunity: 'EVD-007' },
    { id: 'MED-004', means: 'EVD-001', motive: 'EVD-005', opportunity: 'EVD-009' },
    { id: 'MED-005', means: 'EVD-001', motive: 'EVD-006', opportunity: 'EVD-008' },
    { id: 'MED-006', means: 'EVD-002', motive: 'EVD-004', opportunity: 'EVD-007' },
    { id: 'MED-007', means: 'EVD-002', motive: 'EVD-004', opportunity: 'EVD-008' },
    { id: 'MED-008', means: 'EVD-002', motive: 'EVD-005', opportunity: 'EVD-007' },
    { id: 'MED-009', means: 'EVD-003', motive: 'EVD-004', opportunity: 'EVD-007' },
  ] },
  { key: 'SURVEILLANCE', nameEs: 'Director de vigilancia', rows: [
    { id: 'SUR-001', means: 'EVD-001', motive: 'EVD-005', opportunity: 'EVD-008' },
    { id: 'SUR-002', means: 'EVD-002', motive: 'EVD-004', opportunity: 'EVD-009' },
    { id: 'SUR-003', means: 'EVD-002', motive: 'EVD-005', opportunity: 'EVD-008' },
    { id: 'SUR-004', means: 'EVD-002', motive: 'EVD-005', opportunity: 'EVD-009' },
    { id: 'SUR-005', means: 'EVD-002', motive: 'EVD-006', opportunity: 'EVD-007' },
    { id: 'SUR-006', means: 'EVD-002', motive: 'EVD-006', opportunity: 'EVD-008' },
    { id: 'SUR-007', means: 'EVD-003', motive: 'EVD-005', opportunity: 'EVD-008' },
    { id: 'SUR-008', means: 'EVD-003', motive: 'EVD-005', opportunity: 'EVD-009' },
    { id: 'SUR-009', means: 'EVD-003', motive: 'EVD-006', opportunity: 'EVD-008' },
  ] },
  { key: 'OPERATIONS', nameEs: 'Directora de operaciones', rows: [
    { id: 'OPS-001', means: 'EVD-001', motive: 'EVD-004', opportunity: 'EVD-009' },
    { id: 'OPS-002', means: 'EVD-001', motive: 'EVD-006', opportunity: 'EVD-007' },
    { id: 'OPS-003', means: 'EVD-001', motive: 'EVD-006', opportunity: 'EVD-009' },
    { id: 'OPS-004', means: 'EVD-002', motive: 'EVD-006', opportunity: 'EVD-009' },
    { id: 'OPS-005', means: 'EVD-003', motive: 'EVD-004', opportunity: 'EVD-008' },
    { id: 'OPS-006', means: 'EVD-003', motive: 'EVD-004', opportunity: 'EVD-009' },
    { id: 'OPS-007', means: 'EVD-003', motive: 'EVD-005', opportunity: 'EVD-007' },
    { id: 'OPS-008', means: 'EVD-003', motive: 'EVD-006', opportunity: 'EVD-007' },
    { id: 'OPS-009', means: 'EVD-003', motive: 'EVD-006', opportunity: 'EVD-009' },
  ] },
];

export type Thunderbolt = 'ATLAS' | 'BATROC' | 'BLACK_WIDOW' | 'BLIZZARD' | 'FIXER' | 'JOYSTICK' | 'MACH_IV' | 'MOONSTONE' | 'RADIOACTIVE_MAN' | 'SONGBIRD';

export interface ThunderboltDefinition { thunderbolt: Thunderbolt; spanishName: string; }

export const THUNDERBOLTS: readonly ThunderboltDefinition[] = [
  { thunderbolt: 'MOONSTONE', spanishName: 'Piedra lunar' },
  { thunderbolt: 'SONGBIRD', spanishName: 'Pájaro cantor' },
  { thunderbolt: 'BLACK_WIDOW', spanishName: 'Viuda Negra' },
  { thunderbolt: 'RADIOACTIVE_MAN', spanishName: 'Hombre radiactivo' },
  { thunderbolt: 'MACH_IV', spanishName: 'MACH-IV' },
  { thunderbolt: 'BATROC', spanishName: 'Batroc' },
  { thunderbolt: 'JOYSTICK', spanishName: 'Joystick' },
  { thunderbolt: 'ATLAS', spanishName: 'Atlas' },
  { thunderbolt: 'FIXER', spanishName: 'Arreglador' },
  { thunderbolt: 'BLIZZARD', spanishName: 'Ventisca' },
];

export const THUNDERBOLT_KEYS: readonly Thunderbolt[] = THUNDERBOLTS.map((entry) => entry.thunderbolt);

export function evidenceById(id: string): EvidenceCard | undefined { return EVIDENCE_CARDS.find((card) => card.id === id); }
export function thunderboltSpanishName(thunderbolt: Thunderbolt): string | undefined { return THUNDERBOLTS.find((entry) => entry.thunderbolt === thunderbolt)?.spanishName; }