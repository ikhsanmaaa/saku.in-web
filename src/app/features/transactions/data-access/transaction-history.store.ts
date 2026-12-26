import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { TransactionHistoryApi } from './transaction-history.api';
import {
  TransactionHistoryFilterStatus,
  TransactionHistoryFilterType,
} from './transaction-history.models';
import { TransactionResponse } from './transaction.models';

const DEFAULT_PAGE_LIMIT = 20;

@Injectable({ providedIn: 'root' })
export class TransactionHistoryStore {
  private readonly transactionHistoryApi = inject(TransactionHistoryApi);
  private readonly authStore = inject(AuthStore, { optional: true });

  private readonly itemsSignal = signal<readonly TransactionResponse[]>([]);
  private readonly nextCursorSignal = signal<string | null>(null);
  private readonly isLoadingInitialSignal = signal<boolean>(false);
  private readonly isLoadingMoreSignal = signal<boolean>(false);
  private readonly filterTypeSignal = signal<TransactionHistoryFilterType>('ALL');
  private readonly filterStatusSignal = signal<TransactionHistoryFilterStatus>('ALL');
  private readonly errorSignal = signal<string | null>(null);

  private readonly selectedTransactionSignal = signal<TransactionResponse | null>(null);
  private readonly isLoadingDetailSignal = signal<boolean>(false);
  private readonly detailErrorSignal = signal<string | null>(null);
  private readonly isDetailNotFoundSignal = signal<boolean>(false);

  readonly items = this.itemsSignal.asReadonly();
  readonly nextCursor = this.nextCursorSignal.asReadonly();
  readonly hasMore = computed(() => this.nextCursorSignal() !== null);
  readonly isLoadingInitial = this.isLoadingInitialSignal.asReadonly();
  readonly isLoadingMore = this.isLoadingMoreSignal.asReadonly();
  readonly filterType = this.filterTypeSignal.asReadonly();
  readonly filterStatus = this.filterStatusSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly selectedTransaction = this.selectedTransactionSignal.asReadonly();
  readonly isLoadingDetail = this.isLoadingDetailSignal.asReadonly();
  readonly detailError = this.detailErrorSignal.asReadonly();
  readonly isDetailNotFound = this.isDetailNotFoundSignal.asReadonly();

  constructor() {
    effect(() => {
      if (this.authStore && !this.authStore.isAuthenticated()) {
        this.reset();
      }
    });
  }

  reset(): void {
    this.itemsSignal.set([]);
    this.nextCursorSignal.set(null);
    this.isLoadingInitialSignal.set(false);
    this.isLoadingMoreSignal.set(false);
    this.filterTypeSignal.set('ALL');
    this.filterStatusSignal.set('ALL');
    this.errorSignal.set(null);
    this.selectedTransactionSignal.set(null);
    this.isLoadingDetailSignal.set(false);
    this.detailErrorSignal.set(null);
    this.isDetailNotFoundSignal.set(false);
  }

  loadInitial(limit = DEFAULT_PAGE_LIMIT): void {
    this.isLoadingInitialSignal.set(true);
    this.errorSignal.set(null);
    this.itemsSignal.set([]);
    this.nextCursorSignal.set(null);

    this.transactionHistoryApi
      .list({
        limit,
        type: this.filterTypeSignal(),
        status: this.filterStatusSignal(),
      })
      .pipe(finalize(() => this.isLoadingInitialSignal.set(false)))
      .subscribe({
        next: (cursorPage) => {
          this.itemsSignal.set(cursorPage.items);
          this.nextCursorSignal.set(cursorPage.nextCursor);
        },
        error: (thrownError: unknown) => {
          this.errorSignal.set(
            isApiError(thrownError)
              ? thrownError.message
              : 'Gagal memuat riwayat transaksi.',
          );
        },
      });
  }

  loadMore(limit = DEFAULT_PAGE_LIMIT): void {
    const activeCursor = this.nextCursorSignal();
    if (!activeCursor || this.isLoadingMoreSignal() || this.isLoadingInitialSignal()) {
      return;
    }

    this.isLoadingMoreSignal.set(true);
    this.errorSignal.set(null);

    this.transactionHistoryApi
      .list({
        limit,
        cursor: activeCursor,
        type: this.filterTypeSignal(),
        status: this.filterStatusSignal(),
      })
      .pipe(finalize(() => this.isLoadingMoreSignal.set(false)))
      .subscribe({
        next: (cursorPage) => {
          const existingItems = this.itemsSignal();
          const existingIds = new Set(existingItems.map((transaction) => transaction.id));
          const uniqueIncoming = cursorPage.items.filter(
            (transaction) => !existingIds.has(transaction.id),
          );
          this.itemsSignal.set([...existingItems, ...uniqueIncoming]);
          this.nextCursorSignal.set(cursorPage.nextCursor);
        },
        error: (thrownError: unknown) => {
          this.errorSignal.set(
            isApiError(thrownError)
              ? thrownError.message
              : 'Gagal memuat transaksi berikutnya.',
          );
        },
      });
  }

  setFilterType(nextType: TransactionHistoryFilterType): void {
    if (this.filterTypeSignal() === nextType) {
      return;
    }
    this.filterTypeSignal.set(nextType);
    this.loadInitial();
  }

  setFilterStatus(nextStatus: TransactionHistoryFilterStatus): void {
    if (this.filterStatusSignal() === nextStatus) {
      return;
    }
    this.filterStatusSignal.set(nextStatus);
    this.loadInitial();
  }

  loadDetail(transactionId: string): void {
    this.isLoadingDetailSignal.set(true);
    this.detailErrorSignal.set(null);
    this.isDetailNotFoundSignal.set(false);
    this.selectedTransactionSignal.set(null);

    this.transactionHistoryApi
      .getById(transactionId)
      .pipe(finalize(() => this.isLoadingDetailSignal.set(false)))
      .subscribe({
        next: (transaction) => {
          this.selectedTransactionSignal.set(transaction);
        },
        error: (thrownError: unknown) => {
          if (isApiError(thrownError) && thrownError.status === 404) {
            this.isDetailNotFoundSignal.set(true);
            this.detailErrorSignal.set('Transaksi tidak ditemukan.');
            return;
          }
          this.detailErrorSignal.set(
            isApiError(thrownError)
              ? thrownError.message
              : 'Gagal memuat detail transaksi.',
          );
        },
      });
  }
}
