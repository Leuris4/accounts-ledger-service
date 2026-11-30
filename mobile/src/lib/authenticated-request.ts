import { isSessionError } from '../features/auth/auth.api';
import {
  getSession,
  refreshSession,
  sameSession,
  setSession,
} from '../features/auth/session.store';

export async function authenticatedRequest<T>(
  operation: (token: string) => Promise<T>,
): Promise<T> {
  const current = getSession();

  if (!current) {
    throw new Error('Authentication required');
  }

  try {
    return await operation(current.accessToken);
  } catch (error) {
    if (!isSessionError(error)) {
      throw error;
    }

    const renewed = await refreshSession(current);

    if (!sameSession(getSession(), renewed)) {
      throw new Error('Session has changed');
    }

    try {
      return await operation(renewed.accessToken);
    } catch (retryError) {
      if (
        isSessionError(retryError) &&
        getSession() === renewed
      ) {
        await setSession(null);
      }

      throw retryError;
    }
  }
}
