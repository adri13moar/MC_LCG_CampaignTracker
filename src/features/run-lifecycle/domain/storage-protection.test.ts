import { describe, expect, it } from 'vitest';

import { lastBackupMessage, protectionMessage } from './storage-protection';

describe('storage protection messages', () => {
  it('formats the granted protection state with its exact European Spanish text', () => {
    expect(protectionMessage('granted')).toBe(
      'El navegador ha aceptado proteger los datos frente al borrado automático.',
    );
  });

  it('formats the not-granted protection state with its exact European Spanish text', () => {
    expect(protectionMessage('not-granted')).toBe(
      'El navegador puede borrar los datos si falta espacio en el dispositivo.',
    );
  });

  it('formats the unavailable protection state with its exact European Spanish text', () => {
    expect(protectionMessage('unavailable')).toBe(
      'Este navegador no permite solicitar protección adicional.',
    );
  });

  it('reports a missing last-backup date as never exported', () => {
    expect(lastBackupMessage(undefined)).toBe('Última copia de seguridad: nunca');
  });

  it('formats a stored last-backup date as YYYY-MM-DD', () => {
    expect(lastBackupMessage('2026-12-21')).toBe('Última copia de seguridad: 2026-12-21');
  });
});
