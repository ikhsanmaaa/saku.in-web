import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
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

@Component({
  selector: 'app-topup-page',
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
  templateUrl: './topup.page.html',
})
export class TopupPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  protected readonly applicationConfig = inject(APP_CONFIG);
  protected readonly walletStore = inject(WalletStore);
  protected readonly transactionStore = inject(TransactionStore);

  protected readonly presetAmounts: readonly number[] = [
    50000, 100000, 250000, 500000, 1000000, 2500000,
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

  protected readonly topupForm = this.formBuilder.group({
    amount: [
      '100000',
      [Validators.required, amountValidator(this.applicationConfig.topupMaxAmount)],
    ],
    description: ['', [Validators.maxLength(120)]],
  });

  private readonly rawAmountValue = toSignal(
    this.topupForm.controls.amount.valueChanges.pipe(startWith('100000')),
    { initialValue: '100000' },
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

  protected readonly projectedBalance = computed(
    () => this.currentBalance() + this.parsedAmount(),
  );

  protected readonly projectionPercentage = computed(() => {
    const percentage = Math.round(
      (this.parsedAmount() / this.applicationConfig.topupMaxAmount) * 100,
    );
    return Math.min(100, Math.max(0, percentage));
  });

  protected readonly confirmRows = computed<readonly ConfirmDialogRow[]>(() => {
    const formattedAmount = new IdrCurrencyPipe().transform(this.parsedAmount());
    const trimmedDescription = this.topupForm.controls.description.value.trim();
    const rows: ConfirmDialogRow[] = [
      { label: 'Jenis Transaksi', value: 'TOPUP', mono: true },
      { label: 'Nominal', value: formattedAmount, highlight: true },
      { label: 'Biaya Admin', value: 'Rp 0,00', mono: true },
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

  protected applyPreset(presetAmount: number): void {
    this.topupForm.controls.amount.setValue(String(presetAmount));
    this.topupForm.controls.amount.markAsDirty();
  }

  protected amountErrorMessage(): string | null {
    const control = this.topupForm.controls.amount;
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
    if (control.hasError('amountMax')) {
      return `Nominal melebihi batas maksimum Rp ${this.applicationConfig.topupMaxAmount.toLocaleString('id-ID')}.`;
    }
    return 'Nominal tidak valid.';
  }

  protected requestConfirmation(): void {
    if (this.topupForm.invalid || this.walletStore.isBlocked()) {
      this.topupForm.markAllAsTouched();
      return;
    }

    const rawValues = this.topupForm.getRawValue();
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

  protected executeTopup(): void {
    const idempotencyKey = this.activeIdempotencyKey();
    if (!idempotencyKey || this.transactionStore.isSubmitting()) {
      return;
    }

    const rawValues = this.topupForm.getRawValue();
    const trimmedDescription = rawValues.description.trim();

    this.transactionStore
      .submitTopup(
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
            title: 'Isi Saldo Berhasil',
            message: submissionResult.isReplayed
              ? 'Transaksi sudah pernah diproses sebelumnya (Idempotent Replay).'
              : 'Saldo dompet Anda telah diperbarui dari buku besar server.',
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
            : 'Isi saldo gagal diproses. Silakan coba lagi.';
          this.resultDialogState.set({
            variant: 'error',
            title: 'Isi Saldo Gagal',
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
    this.topupForm.reset({ amount: '100000', description: '' });
  }
}
