import { ErrorHandler, Injectable } from '@angular/core';

export const CHUNK_RELOAD_STORAGE_KEY = 'sakuin_chunk_reload_attempted';
export const CHUNK_RELOAD_WINDOW_MS = 30_000;

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'chunkloaderror',
  'loading chunk',
  'importing a module script failed',
] as const;

function extractErrorMessage(thrownError: unknown): string {
  if (typeof thrownError === 'string') {
    return thrownError;
  }

  if (thrownError instanceof Error) {
    return `${thrownError.name} ${thrownError.message}`;
  }

  if (typeof thrownError === 'object' && thrownError !== null) {
    const errorRecord = thrownError as { name?: unknown; message?: unknown; rejection?: unknown };
    if (errorRecord.rejection !== undefined) {
      return extractErrorMessage(errorRecord.rejection);
    }
    const namePart = typeof errorRecord.name === 'string' ? errorRecord.name : '';
    const messagePart = typeof errorRecord.message === 'string' ? errorRecord.message : '';
    return `${namePart} ${messagePart}`.trim();
  }

  return '';
}

export function isChunkLoadError(thrownError: unknown): boolean {
  const normalizedMessage = extractErrorMessage(thrownError).toLowerCase();
  if (!normalizedMessage) {
    return false;
  }

  return CHUNK_ERROR_PATTERNS.some((pattern) => normalizedMessage.includes(pattern));
}

export function clearExpiredChunkReloadAttempt(currentTimestamp = Date.now()): void {
  try {
    const storedValue = sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    if (!storedValue) {
      return;
    }
    const storedTimestamp = Number(storedValue);
    if (!Number.isFinite(storedTimestamp) || currentTimestamp - storedTimestamp >= CHUNK_RELOAD_WINDOW_MS) {
      sessionStorage.removeItem(CHUNK_RELOAD_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function handleChunkLoadError(
  thrownError: unknown,
  reloadCallback: () => void = () => window.location.reload(),
  currentTimestamp = Date.now(),
): boolean {
  if (!isChunkLoadError(thrownError)) {
    return false;
  }

  clearExpiredChunkReloadAttempt(currentTimestamp);

  try {
    const storedValue = sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    if (storedValue !== null) {
      return false;
    }
    sessionStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(currentTimestamp));
  } catch {
    // If sessionStorage is blocked, avoid looping blindly
    return false;
  }

  reloadCallback();
  return true;
}

@Injectable()
export class GlobalChunkErrorHandler implements ErrorHandler {
  handleError(thrownError: unknown): void {
    if (handleChunkLoadError(thrownError)) {
      return;
    }
    console.error(thrownError);
  }
}
