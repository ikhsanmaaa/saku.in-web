import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { isApiError } from '@/core/http/api-error.model';
import { WalletStore } from '@/core/wallet/wallet.store';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { ZardProgressComponent } from '@/shared/components/progress/progress.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import {
  ConfirmDialogComponent,
  ConfirmDialogRow,
} from '@/shared/ui/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import {
  TransactionResultDialogComponent,
  TransactionResultVariant,
} from '@/shared/ui/transaction-result-dialog/transaction-result-dialog.component';
import { amountValidator } from '@/shared/validators/amount.validator';
import { RiskDeniedBannerComponent } from '../components/risk-denied-banner.component';
import { TransactionReceiptCardComponent } from '../components/transaction-receipt-card.component';
import { TransactionStore, generateIdempotencyKey } from '../data-access/transaction.store';

interface PercentagePreset {
  readonly id: string;
  readonly label: string;
  readonly ratio: number;
}

@Component({
  selector: 'app-withdraw-page',
  imports: [
    ReactiveFormsModule,
    ZardAlertComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    ZardProgressComponent,
    IdrCurrencyPipe,
    ConfirmDialogComponent,
    PageHeaderComponent,
    TransactionResultDialogComponent,
    RiskDeniedBannerComponent,
    TransactionReceiptCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './withdraw.page.html',
})
export class WithdrawPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly walletStore = inject(WalletStore);
  protected readonly transactionStore = inject(TransactionStore);

  protected readonly percentagePresets: readonly PercentagePreset[] = [
    { id: '25', label: '25%', ratio: 0.25 },
    { id: '50', label: '50%', ratio: 0.5 },
    { id: '75', label: '75%', ratio: 0.75 },
    { id: 'max', label: 'Maks', ratio: 1 },
  ];

  protected readonly isConfirmDialogOpen = signal<boolean>(false);
  protected readonly resultDialogState = signal<{
    readonly variant: TransactionResultVariant;
    readonly title: string;
    readonly message: string;
    readonly rows: readonly ConfirmDialogRow[];
  } | null>(null);
  protected readonly activeIdempotencyKey = signal<string | null>(null);
  protected readonly submittedNote = signal<string | null>(null);
  private lastPayloadSignature = '';

  protected readonly withdrawForm = this.formBuilder.group({
    amount: ['', [Validators.required, amountValidator()]],
    description: ['', [Validators.maxLength(120)]],
  });

  private readonly rawAmountValue = toSignal(
    this.withdrawForm.controls.amount.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  protected readonly parsedAmount = computed(() => {
    const numericAmount = Number(this.rawAmountValue().trim());
    return Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0;
  });

  protected readonly currentBalance = computed(() => {
    const wallet = this.walletStore.wallet();
    const numericBalance = wallet ? Number(wallet.balance) : 0;
    return Number.isFinite(numericBalance) ? numericBalance : 0;
  });

  protected readonly remainingBalance = computed(
    () => this.currentBalance() - this.parsedAmount(),
  );

  protected readonly exceedsBalance = computed(() => this.parsedAmount() > this.currentBalance());

  protected readonly remainingPercentage = computed(() => {
    const balance = this.currentBalance();
    if (balance <= 0 || this.exceedsBalance()) {
      return 0;
    }
    return Math.min(100, Math.max(0, Math.round((this.remainingBalance() / balance) * 100)));
  });

  protected readonly confirmRows = computed<readonly ConfirmDialogRow[]>(() => {
    const currencyPipe = new IdrCurrencyPipe();
    const trimmedDescription = this.withdrawForm.controls.description.value.trim();
    const rows: ConfirmDialogRow[] = [
      { label: 'Jenis Transaksi', value: 'WITHDRAW', mono: true },
      { label: 'Nominal Tarik', value: currencyPipe.transform(this.parsedAmount()), highlight: true },
      { label: 'Sisa Saldo Estimasi', value: currencyPipe.transform(this.remainingBalance()), mono: true },
    ];
    if (trimmedDescription.length > 0) {
      rows.push({ label: 'Catatan', value: trimmedDescription });
    }
    return rows;
  });

  constructor() {
    this.transactionStore.resetState();
    if (!this.walletStore.wallet()) {
      this.walletStore.loadWallet();
    }
  }

  protected applyPercentagePreset(ratio: number): void {
    const balance = this.currentBalance();
    if (balance <= 0) {
      return;
    }
    const calculatedAmount = Math.floor(balance * ratio * 100) / 100;
    this.withdrawForm.controls.amount.setValue(String(calculatedAmount));
    this.withdrawForm.controls.amount.markAsDirty();
  }

  protected amountErrorMessage(): string | null {
    if (this.exceedsBalance()) {
      return 'Nominal penarikan melebihi saldo tersedia.';
    }
    const control = this.withdrawForm.controls.amount;
    if (!control.invalid || (!control.dirty && !control.touched)) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Nominal wajib diisi.';
    }
    if (control.hasError('amountFormat')) {
      return 'Format nominal tidak valid (maksimal 2 desimal).';
    }
    if (control.hasError('amountMin')) {
      return 'Nominal minimal Rp 0,01.';
    }
    return 'Nominal tidak valid.';
  }

  protected requestConfirmation(): void {
    if (this.withdrawForm.invalid || this.exceedsBalance() || this.walletStore.isBlocked()) {
      this.withdrawForm.markAllAsTouched();
      return;
    }

    const rawValues = this.withdrawForm.getRawValue();
    const payloadSignature = `${rawValues.amount.trim()}|${rawValues.description.trim()}`;
    if (payloadSignature !== this.lastPayloadSignature || !this.activeIdempotencyKey()) {
      this.activeIdempotencyKey.set(generateIdempotencyKey());
      this.lastPayloadSignature = payloadSignature;
    }

    this.isConfirmDialogOpen.set(true);
  }

  protected closeConfirmDialog(): void {
    this.isConfirmDialogOpen.set(false);
  }

  protected executeWithdraw(): void {
    const idempotencyKey = this.activeIdempotencyKey();
    if (!idempotencyKey || this.transactionStore.isSubmitting()) {
      return;
    }

    const rawValues = this.withdrawForm.getRawValue();
    const trimmedDescription = rawValues.description.trim();

    this.transactionStore
      .submitWithdraw(
        {
          amount: Number(rawValues.amount.trim()),
          description: trimmedDescription.length > 0 ? trimmedDescription : undefined,
        },
        idempotencyKey,
      )
      .subscribe({
        next: (submissionResult) => {
          const currencyPipe = new IdrCurrencyPipe();
          this.submittedNote.set(trimmedDescription.length > 0 ? trimmedDescription : null);
          this.isConfirmDialogOpen.set(false);
          this.activeIdempotencyKey.set(null);
          this.lastPayloadSignature = '';
          this.resultDialogState.set({
            variant: 'success',
            title: 'Penarikan Berhasil',
            message: submissionResult.isReplayed
              ? 'Transaksi sudah pernah diproses sebelumnya (Idempotent Replay).'
              : 'Penarikan saldo berhasil diproses dari dompet Anda.',
            rows: [
              { label: 'Nomor Referensi', value: submissionResult.transaction.referenceNumber, mono: true },
              { label: 'Nominal', value: currencyPipe.transform(submissionResult.transaction.amount), highlight: true },
              { label: 'Status', value: submissionResult.transaction.status, mono: true },
            ],
          });
        },
        error: (thrownError: unknown) => {
          this.isConfirmDialogOpen.set(false);
          if (isApiError(thrownError) && thrownError.code === 'RISK_DENIED') {
            this.activeIdempotencyKey.set(null);
            this.lastPayloadSignature = '';
          }
          const failureMessage = isApiError(thrownError)
            ? thrownError.message
            : 'Penarikan gagal diproses. Silakan coba lagi.';
          this.resultDialogState.set({
            variant: 'error',
            title: 'Penarikan Gagal',
            message: failureMessage,
            rows: [],
          });
        },
      });
  }

  protected closeResultDialog(): void {
    this.resultDialogState.set(null);
  }

  protected handleResetAfterSuccess(): void {
    this.transactionStore.resetState();
    this.submittedNote.set(null);
    this.activeIdempotencyKey.set(null);
    this.lastPayloadSignature = '';
    this.withdrawForm.reset({ amount: '', description: '' });
  }
}
