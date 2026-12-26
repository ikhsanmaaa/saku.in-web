import { Injectable, effect, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { RiskReasonCode, isApiError } from '@/core/http/api-error.model';
import { ToastService } from '@/core/layout/toast.service';
import { NotificationStore } from '@/core/notifications/notification.store';
import { WalletStore } from '@/core/wallet/wallet.store';
import { generateIdempotencyKey } from '@/shared/utils/idempotency-key.util';
import { TransactionApi } from './transaction.api';
import {
  TopupRequest,
  TransactionSubmissionResult,
  TransferRequest,
  WithdrawRequest,
} from './transaction.models';

export { generateIdempotencyKey };

@Injectable({ providedIn: 'root' })
export class TransactionStore {
  private readonly transactionApi = inject(TransactionApi);
  private readonly walletStore = inject(WalletStore);
  private readonly notificationStore = inject(NotificationStore);
  private readonly toastService = inject(ToastService);
  private readonly authStore = inject(AuthStore, { optional: true });

  private readonly isSubmittingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly riskDeniedReasonSignal = signal<RiskReasonCode | null>(null);
  private readonly lastResultSignal = signal<TransactionSubmissionResult | null>(null);

  readonly isSubmitting = this.isSubmittingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly riskDeniedReason = this.riskDeniedReasonSignal.asReadonly();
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

  submitTopup(
    payload: TopupRequest,
    idempotencyKey: string,
  ): Observable<TransactionSubmissionResult> {
    return this.executeSubmission(
      this.transactionApi.topUp(payload, idempotencyKey),
      'Top-Up berhasil',
    );
  }

  submitTransfer(
    payload: TransferRequest,
    idempotencyKey: string,
  ): Observable<TransactionSubmissionResult> {
    return this.executeSubmission(
      this.transactionApi.transfer(payload, idempotencyKey),
      'Transfer berhasil',
    );
  }

  submitWithdraw(
    payload: WithdrawRequest,
    idempotencyKey: string,
  ): Observable<TransactionSubmissionResult> {
    return this.executeSubmission(
      this.transactionApi.withdraw(payload, idempotencyKey),
      'Penarikan berhasil',
    );
  }

  resetState(): void {
    this.errorSignal.set(null);
    this.riskDeniedReasonSignal.set(null);
    this.lastResultSignal.set(null);
  }

  private executeSubmission(
    requestStream: Observable<TransactionSubmissionResult>,
    successTitle: string,
  ): Observable<TransactionSubmissionResult> {
    this.isSubmittingSignal.set(true);
    this.errorSignal.set(null);
    this.riskDeniedReasonSignal.set(null);

    return requestStream.pipe(
      tap((submissionResult) => {
        this.lastResultSignal.set(submissionResult);
        this.walletStore.refresh();
        this.notificationStore.loadNotifications(false);
        const detailMessage = submissionResult.isReplayed
          ? `Ref ${submissionResult.transaction.referenceNumber} (Idempotent Replay)`
          : `Ref ${submissionResult.transaction.referenceNumber}`;
        this.toastService.success(successTitle, detailMessage);
      }),
      catchError((thrownError: unknown) => {
        const errorMessage = isApiError(thrownError)
          ? thrownError.message
          : 'Transaksi gagal diproses. Silakan coba lagi.';
        this.errorSignal.set(errorMessage);
        if (isApiError(thrownError) && thrownError.code === 'RISK_DENIED') {
          this.riskDeniedReasonSignal.set(thrownError.reasonCode ?? null);
        }
        return throwError(() => thrownError);
      }),
      finalize(() => this.isSubmittingSignal.set(false)),
    );
  }
}
