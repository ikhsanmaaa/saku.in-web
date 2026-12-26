import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { isApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { WalletStore } from '@/core/wallet/wallet.store';
import { generateIdempotencyKey } from '@/shared/utils/idempotency-key.util';
import { AdminReversalApi } from './admin-reversal.api';
import {
  AdminReversalRequest,
  AdminReversalSubmissionResult,
} from './admin-reversal.models';

export function generateReversalIdempotencyKey(): string {
  return generateIdempotencyKey('sakuin-rev');
}

@Injectable({ providedIn: 'root' })
export class AdminReversalStore {
  private readonly adminReversalApi = inject(AdminReversalApi);
  private readonly walletStore = inject(WalletStore);
  private readonly toastService = inject(ToastService);
  private readonly authStore = inject(AuthStore, { optional: true });

  private readonly isSubmittingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly lastResultSignal = signal<AdminReversalSubmissionResult | null>(null);

  readonly isSubmitting = this.isSubmittingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly lastResult = this.lastResultSignal.asReadonly();

  constructor() {
    effect(() => {
      if (this.authStore && !this.authStore.isAuthenticated()) {
        this.reset();
      }
    });
  }

  reset(): void {
    this.isSubmittingSignal.set(false);
    this.resetState();
  }

  submitReversal(
    transactionId: string,
    payload: AdminReversalRequest,
    idempotencyKey: string,
  ): Observable<AdminReversalSubmissionResult> {
    this.isSubmittingSignal.set(true);
    this.errorSignal.set(null);

    return this.adminReversalApi.reverseTransaction(transactionId, payload, idempotencyKey).pipe(
      tap((submissionResult) => {
        this.lastResultSignal.set(submissionResult);
        this.walletStore.refresh();
        const detailMessage = submissionResult.isReplayed
          ? `Ref ${submissionResult.transaction.referenceNumber} (Idempotent Replay)`
          : `Ref ${submissionResult.transaction.referenceNumber}`;
        this.toastService.success('Reversal Berhasil', detailMessage);
      }),
      catchError((thrownError: unknown) => {
        const errorMessage = isApiError(thrownError)
          ? thrownError.message
          : 'Reversal transaksi gagal diproses. Silakan coba lagi.';
        this.errorSignal.set(errorMessage);
        return throwError(() => thrownError);
      }),
      finalize(() => this.isSubmittingSignal.set(false)),
    );
  }

  resetState(): void {
    this.errorSignal.set(null);
    this.lastResultSignal.set(null);
  }
}
