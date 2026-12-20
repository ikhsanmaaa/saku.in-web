import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { AuthStore } from '@/core/auth/auth.store';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { isApiError } from '@/core/http/api-error.model';
import { WalletStore } from '@/core/wallet/wallet.store';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import {
  ConfirmDialogComponent,
  ConfirmDialogRow,
} from '@/shared/ui/confirm-dialog/confirm-dialog.component';
import { DEMO_USERNAME_ROWS } from '@/shared/demo-accounts';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import {
  TransactionResultDialogComponent,
  TransactionResultVariant,
} from '@/shared/ui/transaction-result-dialog/transaction-result-dialog.component';
import { amountValidator } from '@/shared/validators/amount.validator';
import { RiskDeniedBannerComponent } from '../components/risk-denied-banner.component';
import { TransactionReceiptCardComponent } from '../components/transaction-receipt-card.component';
import { TransactionStore, generateIdempotencyKey } from '../data-access/transaction.store';

const RECENT_RECIPIENTS_STORAGE_KEY = 'sakuin_recent_recipients';
const MAX_RECENT_RECIPIENTS = 5;

@Component({
  selector: 'app-transfer-page',
  imports: [
    ReactiveFormsModule,
    ZardAlertComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    IdrCurrencyPipe,
    ConfirmDialogComponent,
    PageHeaderComponent,
    TransactionResultDialogComponent,
    RiskDeniedBannerComponent,
    TransactionReceiptCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './transfer.page.html',
})
export class TransferPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authStore = inject(AuthStore);
  protected readonly applicationConfig = inject(APP_CONFIG);
  protected readonly walletStore = inject(WalletStore);
  protected readonly transactionStore = inject(TransactionStore);

  protected readonly isConfirmDialogOpen = signal<boolean>(false);
  protected readonly resultDialogState = signal<{
    readonly variant: TransactionResultVariant;
    readonly title: string;
    readonly message: string;
    readonly rows: readonly ConfirmDialogRow[];
  } | null>(null);
  protected readonly isRecipientPickerOpen = signal<boolean>(false);
  protected readonly recipientRows = DEMO_USERNAME_ROWS;
  protected readonly activeIdempotencyKey = signal<string | null>(null);
  protected readonly submittedSummary = signal<string | null>(null);
  protected readonly recentRecipients = signal<readonly string[]>(this.readRecentRecipients());
  private lastPayloadSignature = '';

  protected readonly transferForm = this.formBuilder.group({
    receiverUsername: ['', [Validators.required]],
    amount: ['', [Validators.required, amountValidator()]],
    description: ['', [Validators.maxLength(120)]],
  });

  private readonly rawReceiverValue = toSignal(
    this.transferForm.controls.receiverUsername.valueChanges.pipe(startWith('')),
    { initialValue: '' },
  );

  private readonly rawAmountValue = toSignal(
    this.transferForm.controls.amount.valueChanges.pipe(startWith('')),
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

  protected readonly senderDisplayUsername = computed(() => {
    const currentUser = this.authStore.user();
    return currentUser ? `@${currentUser.username}` : '@anda';
  });

  protected readonly receiverDisplayUsername = computed(() => {
    const trimmedReceiver = this.rawReceiverValue().trim();
    return trimmedReceiver.length > 0 ? `@${trimmedReceiver}` : '@penerima';
  });

  protected readonly isSelfTransfer = computed(() => {
    const currentUser = this.authStore.user();
    const trimmedReceiver = this.rawReceiverValue().trim().toLowerCase();
    if (!currentUser || trimmedReceiver.length === 0) {
      return false;
    }
    return currentUser.username.toLowerCase() === trimmedReceiver;
  });

  protected readonly confirmRows = computed<readonly ConfirmDialogRow[]>(() => {
    const formattedAmount = new IdrCurrencyPipe().transform(this.parsedAmount());
    const formattedFee = new IdrCurrencyPipe().transform(this.applicationConfig.transferFee);
    const trimmedReceiver = this.transferForm.controls.receiverUsername.value.trim();
    const trimmedDescription = this.transferForm.controls.description.value.trim();

    const rows: ConfirmDialogRow[] = [
      { label: 'Penerima', value: `@${trimmedReceiver}`, mono: true },
      { label: 'Nominal', value: formattedAmount, highlight: true },
      { label: 'Biaya Admin', value: formattedFee, mono: true },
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

  protected selectRecipient(recipientUsername: string): void {
    this.transferForm.controls.receiverUsername.setValue(recipientUsername);
    this.transferForm.controls.receiverUsername.markAsDirty();
  }

  protected receiverErrorMessage(): string | null {
    const control = this.transferForm.controls.receiverUsername;
    if (this.isSelfTransfer()) {
      return 'Tidak dapat transfer ke akun sendiri.';
    }
    if (!control.invalid || (!control.dirty && !control.touched)) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Username penerima wajib diisi.';
    }
    return 'Username penerima tidak valid.';
  }

  protected amountErrorMessage(): string | null {
    const control = this.transferForm.controls.amount;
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
    if (this.transferForm.invalid || this.isSelfTransfer() || this.walletStore.isBlocked()) {
      this.transferForm.markAllAsTouched();
      return;
    }

    const rawValues = this.transferForm.getRawValue();
    const payloadSignature = `${rawValues.receiverUsername.trim()}|${rawValues.amount.trim()}|${rawValues.description.trim()}`;
    if (payloadSignature !== this.lastPayloadSignature || !this.activeIdempotencyKey()) {
      this.activeIdempotencyKey.set(generateIdempotencyKey());
      this.lastPayloadSignature = payloadSignature;
    }

    this.isConfirmDialogOpen.set(true);
  }

  // Picker penerima: cegah tester transfer ke username karangan.
  protected openRecipientPicker(): void {
    this.isRecipientPickerOpen.set(true);
  }

  protected closeRecipientPicker(): void {
    this.isRecipientPickerOpen.set(false);
  }

  protected pickRecipient(username: string): void {
    this.transferForm.controls.receiverUsername.setValue(username);
    this.transferForm.controls.receiverUsername.markAsDirty();
    this.isRecipientPickerOpen.set(false);
  }

  protected closeConfirmDialog(): void {
    this.isConfirmDialogOpen.set(false);
  }

  protected executeTransfer(): void {
    const idempotencyKey = this.activeIdempotencyKey();
    if (!idempotencyKey || this.transactionStore.isSubmitting()) {
      return;
    }

    const rawValues = this.transferForm.getRawValue();
    const trimmedReceiver = rawValues.receiverUsername.trim();
    const trimmedDescription = rawValues.description.trim();

    this.transactionStore
      .submitTransfer(
        {
          receiverUsername: trimmedReceiver,
          amount: Number(rawValues.amount.trim()),
          description: trimmedDescription.length > 0 ? trimmedDescription : undefined,
        },
        idempotencyKey,
      )
      .subscribe({
        next: (submissionResult) => {
          const currencyPipe = new IdrCurrencyPipe();
          this.saveRecentRecipient(trimmedReceiver);
          this.submittedSummary.set(
            trimmedDescription.length > 0
              ? `Ke @${trimmedReceiver} - ${trimmedDescription}`
              : `Ke @${trimmedReceiver}`,
          );
          this.isConfirmDialogOpen.set(false);
          this.activeIdempotencyKey.set(null);
          this.lastPayloadSignature = '';
          this.resultDialogState.set({
            variant: 'success',
            title: 'Transfer Berhasil',
            message: submissionResult.isReplayed
              ? 'Transaksi sudah pernah diproses sebelumnya (Idempotent Replay).'
              : `Dana berhasil dikirim ke @${trimmedReceiver}.`,
            rows: [
              { label: 'Penerima', value: `@${trimmedReceiver}`, mono: true },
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
            : 'Transfer gagal diproses. Silakan coba lagi.';
          this.resultDialogState.set({
            variant: 'error',
            title: 'Transfer Gagal',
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
    this.submittedSummary.set(null);
    this.activeIdempotencyKey.set(null);
    this.lastPayloadSignature = '';
    this.transferForm.reset({ receiverUsername: '', amount: '', description: '' });
  }

  private readRecentRecipients(): readonly string[] {
    try {
      const rawStored = localStorage.getItem(RECENT_RECIPIENTS_STORAGE_KEY);
      if (!rawStored) {
        return [];
      }
      const parsed: unknown = JSON.parse(rawStored);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
        .slice(0, MAX_RECENT_RECIPIENTS);
    } catch {
      return [];
    }
  }

  private saveRecentRecipient(recipientUsername: string): void {
    const filteredList = this.recentRecipients().filter(
      (existingUsername) => existingUsername.toLowerCase() !== recipientUsername.toLowerCase(),
    );
    const updatedList = [recipientUsername, ...filteredList].slice(0, MAX_RECENT_RECIPIENTS);
    this.recentRecipients.set(updatedList);
    try {
      localStorage.setItem(RECENT_RECIPIENTS_STORAGE_KEY, JSON.stringify(updatedList));
    } catch {
      // Ignore storage access errors
    }
  }
}
