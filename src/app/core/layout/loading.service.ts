import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly activeRequestsSignal = signal<number>(0);

  readonly isLoading = computed(() => this.activeRequestsSignal() > 0);

  show(): void {
    this.activeRequestsSignal.update((currentCount) => currentCount + 1);
  }

  hide(): void {
    this.activeRequestsSignal.update((currentCount) => Math.max(0, currentCount - 1));
  }
}
