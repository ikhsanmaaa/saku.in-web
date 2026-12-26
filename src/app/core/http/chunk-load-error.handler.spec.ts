import { vi } from 'vitest';
import {
  CHUNK_RELOAD_STORAGE_KEY,
  CHUNK_RELOAD_WINDOW_MS,
  GlobalChunkErrorHandler,
  handleChunkLoadError,
  isChunkLoadError,
} from './chunk-load-error.handler';

describe('chunk-load-error.handler', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('should detect lazy chunk load errors across common browser messages', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /chunk.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Loading chunk 12 failed'))).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError({ name: 'ChunkLoadError', message: 'missing chunk' })).toBe(true);
    expect(isChunkLoadError({ rejection: new Error('Failed to fetch dynamically imported module') })).toBe(true);
  });

  it('should ignore non-chunk errors', () => {
    const reloadSpy = vi.fn();
    const didReload = handleChunkLoadError(new Error('Validation failed'), reloadSpy, 1_000);

    expect(didReload).toBe(false);
    expect(reloadSpy).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY)).toBeNull();
  });

  it('should reload once on first chunk error and prevent reload loop within window', () => {
    const reloadSpy = vi.fn();
    const chunkError = new TypeError('Failed to fetch dynamically imported module: /dashboard.js');

    const firstAttempt = handleChunkLoadError(chunkError, reloadSpy, 10_000);
    const secondAttempt = handleChunkLoadError(chunkError, reloadSpy, 15_000);

    expect(firstAttempt).toBe(true);
    expect(secondAttempt).toBe(false);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(CHUNK_RELOAD_STORAGE_KEY)).toBe('10000');
  });

  it('should allow reloading again after the reload window expires', () => {
    const reloadSpy = vi.fn();
    const chunkError = new TypeError('Failed to fetch dynamically imported module: /transfer.js');

    expect(handleChunkLoadError(chunkError, reloadSpy, 10_000)).toBe(true);
    expect(handleChunkLoadError(chunkError, reloadSpy, 10_000 + CHUNK_RELOAD_WINDOW_MS + 1)).toBe(true);
    expect(reloadSpy).toHaveBeenCalledTimes(2);
  });

  it('should log non-chunk errors via console.error in GlobalChunkErrorHandler', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const errorHandler = new GlobalChunkErrorHandler();
    const runtimeError = new Error('Unexpected null reference');

    errorHandler.handleError(runtimeError);

    expect(consoleErrorSpy).toHaveBeenCalledWith(runtimeError);
  });
});
