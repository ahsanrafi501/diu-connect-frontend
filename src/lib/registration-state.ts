const storageKey = 'diu-connect-registration';

export interface PendingRegistration {
  email: string;
  registrationId: string;
}

export function savePendingRegistration(registration: PendingRegistration) {
  window.sessionStorage.setItem(storageKey, JSON.stringify(registration));
}

export function requirePendingRegistration(): PendingRegistration {
  const raw = window.sessionStorage.getItem(storageKey);
  try {
    const saved = raw ? (JSON.parse(raw) as Partial<PendingRegistration> | null) : null;
    if (
      typeof saved?.email === 'string' &&
      saved.email.endsWith('@diu.edu.bd') &&
      typeof saved.registrationId === 'string' &&
      /^[A-Za-z0-9_-]{43}$/.test(saved.registrationId)
    ) {
      return { email: saved.email, registrationId: saved.registrationId };
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  throw new Error('Start registration in this tab before verifying your email.');
}

export function clearPendingRegistration() {
  window.sessionStorage.removeItem(storageKey);
}
