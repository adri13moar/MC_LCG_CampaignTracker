export type StorageProtectionState = 'granted' | 'not-granted' | 'unavailable';

export function protectionMessage(state: StorageProtectionState): string {
  switch (state) {
    case 'granted':
      return 'El navegador ha aceptado proteger los datos frente al borrado automático.';
    case 'not-granted':
      return 'El navegador puede borrar los datos si falta espacio en el dispositivo.';
    case 'unavailable':
      return 'Este navegador no permite solicitar protección adicional.';
  }
}

export function lastBackupMessage(date: string | undefined): string {
  return `Última copia de seguridad: ${date ?? 'nunca'}`;
}
