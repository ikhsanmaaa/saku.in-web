import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { WalletApi } from './wallet.api';
import { WalletResponse } from './wallet.models';

@Injectable({ providedIn: 'root' })
export class WalletStore {
  private readonly walletApi = inject(WalletApi);
  private readonly authStore = inject(AuthStore, { optional: true });

  private readonly walletSignal = signal<WalletResponse | null>(null);
  private readonly isLoadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly isBalanceHiddenSignal = signal<boolean>(false);

  readonly wallet = this.walletSignal.asReadonly();
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly isBalanceHidden = this.isBalanceHiddenSignal.asReadonly();
  readonly isBlocked = computed(() => this.walletSignal()?.status === 'BLOCKED');

  constructor() {
    effect(() => {
      if (this.authStore && !this.authStore.isAuthenticated()) {
        this.clear();
      }
    });
  }

  loadWallet(): void {
    this.isLoadingSignal.set(true);
    this.errorSignal.set(null);

    this.walletApi
      .getMyWallet()
      .pipe(finalize(() => this.isLoadingSignal.set(false)))
      .subscribe({
        next: (loadedWallet) => {
          this.walletSignal.set(loadedWallet);
        },
        error: (thrownError: unknown) => {
          const errorMessage = isApiError(thrownError)
            ? thrownError.message
            : 'Gagal memuat data dompet.';
          this.errorSignal.set(errorMessage);
        },
      });
  }

  refresh(): void {
    this.loadWallet();
  }

  toggleBalanceVisibility(): void {
    this.isBalanceHiddenSignal.update((currentlyHidden) => !currentlyHidden);
  }

  clear(): void {
    this.walletSignal.set(null);
    this.errorSignal.set(null);
    this.isLoadingSignal.set(false);
  }
}
