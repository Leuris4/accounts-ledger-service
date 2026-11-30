import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

import { refresh, isSessionError } from './auth.api';
import type { Tokens } from './auth.types';

const SESSION_KEY = 'accounts-ledger-session';

let session: Tokens | null = null;

const listeners = new Set<() => void>();

let pendingRefresh: {
  previous: Tokens;
  promise: Promise<Tokens>;
} | null = null;

let storageQueue: Promise<void> = Promise.resolve();

function publish(next: Tokens | null): void {
  session = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getSession(): Tokens | null {
  return session;
}

export function useSession(): Tokens | null {
  return useSyncExternalStore(subscribe, getSession);
}

export function sameSession(
  first: Tokens | null,
  second: Tokens,
): first is Tokens {
  return (
    first !== null &&
    first.refreshToken.split('.')[0] === second.refreshToken.split('.')[0]
  );
}

export async function setSession(tokens: Tokens | null): Promise<void> {
  publish(tokens);

  const write = storageQueue.then(async () => {
    if (tokens) {
      await SecureStore.setItemAsync(
        SESSION_KEY,
        JSON.stringify(tokens),
      );
    } else {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  });

  storageQueue = write.catch(() => undefined);

  await write;
}

export async function restoreSession(): Promise<void> {
  const stored = await SecureStore.getItemAsync(SESSION_KEY);

  if (!stored) {
    publish(null);
    return;
  }

  try {
    const tokens = JSON.parse(stored) as Tokens;

    if (
      typeof tokens.accessToken !== 'string' ||
      typeof tokens.refreshToken !== 'string' ||
      !tokens.accessToken ||
      !tokens.refreshToken
    ) {
      throw new Error('Invalid stored session');
    }

    publish(tokens);
  } catch {
    await setSession(null);
  }
}

export async function refreshSession(previous: Tokens): Promise<Tokens> {
  const current = getSession();

  if (!sameSession(current, previous)) {
    throw new Error('Session has changed');
  }

  if (current !== previous) {
    return current;
  }

  if (pendingRefresh?.previous === previous) {
    return pendingRefresh.promise;
  }

  const promise = (async () => {
    try {
      const tokens = await refresh(previous.refreshToken);

      if (getSession() !== previous) {
        throw new Error('Session has changed');
      }

      await setSession(tokens);

      return tokens;
    } catch (error) {
      if (isSessionError(error) && getSession() === previous) {
        await setSession(null);
      }

      throw error;
    }
  })();

  pendingRefresh = { previous, promise };

  try {
    return await promise;
  } finally {
    if (pendingRefresh?.promise === promise) {
      pendingRefresh = null;
    }
  }
}
