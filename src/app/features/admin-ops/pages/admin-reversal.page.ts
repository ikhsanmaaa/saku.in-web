import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LucideRotateCcw, LucideShieldAlert } from '@lucide/angular';
import { ZardAlertComponent } from '@/shared/components/alert/alert.component';
import { ZardBadgeComponent } from '@/shared/components/badge/badge.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { ZardSeparatorComponent } from '@/shared/components/separator/separator.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import {
  ConfirmDialogComponent,
  ConfirmDialogRow,
} from '@/shared/ui/confirm-dialog/confirm-dialog.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge.component';
import {
  AdminReversalStore,
  generateReversalIdempotencyKey,
} from '../data-access/admin-reversal.store';

@Component({
  selector: 'app-admin-reversal-page',
  imports: [
    ReactiveFormsModule,
    LucideRotateCcw,
    LucideShieldAlert,
    ZardAlertComponent,
    ZardBadgeComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardInputComponent,
    ZardSeparatorComponent,
    IdrCurrencyPipe,
    JakartaDatePipe,
    ConfirmDialogComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-reversal.page.html',
})
export class AdminReversalPage {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly activatedRoute = inject(ActivatedRoute);
  protected readonly adminReversalStore = inject(AdminReversalStore);

  protected readonly isConfirmDialogOpen = signal<boolean>(false);
  protected readonly activeIdempotencyKey = signal<string>(generateReversalIdempotencyKey());
  protected readonly submittedReason = signal<string | null>(null);
  private lastPayloadSignature = '';

  protected readonly reversalForm = this.formBuilder.group({
    transactionId: ['', [Validators.required, Validators.minLength(3)]],
    reason: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
  });

  protected readonly confirmRows = computed<readonly ConfirmDialogRow[]>(() => {
    const transactionIdValue = this.reversalForm.controls.transactionId.value.trim();
    const reasonValue = this.reversalForm.controls.reason.value.trim();

    return [
      {
        label: 'Target ID Transaksi',
        value: transactionIdValue || '-',
        mono: true,
      },
      {
        label: 'Alasan Reversal',
        value: reasonValue || '-',
      },
    ];
  });

  constructor() {
    const queryTransactionId = this.activatedRoute.snapshot.queryParamMap.get('txId');
    if (queryTransactionId && queryTransactionId.trim().length > 0) {
      this.reversalForm.controls.transactionId.setValue(queryTransactionId.trim());
    }
  }

  protected openConfirmation(): void {
    this.reversalForm.markAllAsTouched();
    if (this.reversalForm.invalid || this.adminReversalStore.isSubmitting()) {
      return;
    }

    const transactionIdValue = this.reversalForm.controls.transactionId.value.trim();
    const reasonValue = this.reversalForm.controls.reason.value.trim();
    const payloadSignature = `${transactionIdValue}|${reasonValue}`;

    if (this.lastPayloadSignature !== '' && this.lastPayloadSignature !== payloadSignature) {
      this.activeIdempotencyKey.set(generateReversalIdempotencyKey());
    }
    this.lastPayloadSignature = payloadSignature;
    this.isConfirmDialogOpen.set(true);
  }

  protected closeConfirmation(): void {
    this.isConfirmDialogOpen.set(false);
  }

  protected confirmReversal(): void {
    const idempotencyKey = this.activeIdempotencyKey();
    const transactionIdValue = this.reversalForm.controls.transactionId.value.trim();
    const reasonValue = this.reversalForm.controls.reason.value.trim();

    if (this.adminReversalStore.isSubmitting() || !transactionIdValue || reasonValue.length < 5) {
      return;
    }

    this.submittedReason.set(reasonValue);
    this.isConfirmDialogOpen.set(false);

    this.adminReversalStore
      .submitReversal(transactionIdValue, { reason: reasonValue }, idempotencyKey)
      .subscribe({
        next: () => {
          this.activeIdempotencyKey.set(generateReversalIdempotencyKey());
          this.lastPayloadSignature = '';
          this.reversalForm.controls.reason.reset('');
        },
        error: () => {
          // Error message is surfaced via AdminReversalStore.error()
        },
      });
  }

  protected resetForNewReversal(): void {
    this.adminReversalStore.resetState();
    this.reversalForm.reset({ transactionId: '', reason: '' });
    this.activeIdempotencyKey.set(generateReversalIdempotencyKey());
    this.submittedReason.set(null);
    this.lastPayloadSignature = '';
  }
}
