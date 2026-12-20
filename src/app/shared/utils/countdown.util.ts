import { DestroyRef, Signal, inject, signal } from '@angular/core';

export interface CountdownController {
  readonly remainingSeconds: Signal<number>;
  start(seconds: number): void;
  stop(): void;
}

export function createCountdown(): CountdownController {
  const destroyRef = inject(DestroyRef);
  const remainingSignal = signal<number>(0);
  let intervalTimer: ReturnType<typeof setInterval> | null = null;

  const stop = (): void => {
    if (intervalTimer !== null) {
      clearInterval(intervalTimer);
      intervalTimer = null;
    }
  };

  const start = (seconds: number): void => {
    stop();
    remainingSignal.set(seconds);
    intervalTimer = setInterval(() => {
      const nextRemaining = remainingSignal() - 1;
      if (nextRemaining <= 0) {
        stop();
        remainingSignal.set(0);
        return;
      }
      remainingSignal.set(nextRemaining);
    }, 1000);
  };

  destroyRef.onDestroy(stop);

  return {
    remainingSeconds: remainingSignal.asReadonly(),
    start,
    stop,
  };
}
