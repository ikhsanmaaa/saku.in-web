import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { isApiError } from '@/core/http/api-error.model';
import { RecentActivityApi, RecentTransactionItem } from './recent-activity.api';

@Injectable({ providedIn: 'root' })
export class RecentActivityStore {
  private readonly recentActivityApi = inject(RecentActivityApi);
  private readonly applicationConfig = inject(APP_CONFIG);

  private readonly itemsSignal = signal<readonly RecentTransactionItem[]>([]);
  private readonly isLoadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly items = this.itemsSignal.asReadonly();
  readonly isLoading = this.isLoadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly totalCredit = computed(() =>
    this.itemsSignal()
      .filter((transaction) => transaction.type === 'TOPUP' && transaction.status === 'SUCCESS')
      .reduce((accumulator, transaction) => accumulator + Number(transaction.amount), 0),
  );

  readonly totalDebit = computed(() =>
    this.itemsSignal()
      .filter((transaction) => transaction.type !== 'TOPUP' && transaction.status === 'SUCCESS')
      .reduce((accumulator, transaction) => accumulator + Number(transaction.amount), 0),
  );

  readonly creditRatioPercent = computed(() => {
    const totalVolume = this.totalCredit() + this.totalDebit();
    if (totalVolume <= 0) {
      return 50;
    }
    return Math.round((this.totalCredit() / totalVolume) * 100);
  });

  loadRecent(): void {
    if (!this.applicationConfig.featureFlags.history) {
      return;
    }

    this.isLoadingSignal.set(true);
    this.errorSignal.set(null);

    this.recentActivityApi
      .fetchRecent(5)
      .pipe(finalize(() => this.isLoadingSignal.set(false)))
      .subscribe({
        next: (recentItems) => {
          this.itemsSignal.set(recentItems);
        },
        error: (thrownError: unknown) => {
          this.errorSignal.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal memuat mutasi terakhir.',
          );
        },
      });
  }
}
