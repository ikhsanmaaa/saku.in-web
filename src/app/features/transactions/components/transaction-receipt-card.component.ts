import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ZardBadgeComponent } from '@/shared/components/badge/badge.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardSeparatorComponent } from '@/shared/components/separator/separator.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { StatusBadgeComponent } from '@/shared/ui/status-badge/status-badge.component';
import { TransactionResponse } from '../data-access/transaction.models';

@Component({
  selector: 'app-transaction-receipt-card',
  imports: [
    ZardBadgeComponent,
    ZardButtonComponent,
    ZardCardComponent,
    ZardSeparatorComponent,
    IdrCurrencyPipe,
    JakartaDatePipe,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <z-card
      data-testid="transaction-receipt-card"
      class="sp-surface animate-enter space-y-4 rounded-xl border p-6"
      style="border-color: var(--border-strong);"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="font-mono text-[11px] font-bold tracking-wider uppercase" style="color: var(--accent);">
            STRUK TRANSAKSI
          </p>
          <h3 class="font-display text-lg font-extrabold text-white">{{ transaction().type }}</h3>
        </div>
        <div class="flex items-center gap-2">
          @if (isReplayed()) {
            <z-badge
              zType="secondary"
              data-testid="receipt-replay-badge"
              class="font-mono text-[10px] font-bold"
              style="background-color: var(--accent-soft); color: var(--text-primary);"
            >
              REPLAY
            </z-badge>
          }
          <app-status-badge [status]="transaction().status" />
        </div>
      </div>

      <z-separator class="bg-white/15" />

      <div class="space-y-2.5 text-xs">
        <div class="flex items-center justify-between gap-3">
          <span style="color: var(--text-secondary);">Nomor Referensi</span>
          <span
            data-testid="receipt-reference"
            class="font-mono font-bold text-white"
          >
            {{ transaction().referenceNumber }}
          </span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span style="color: var(--text-secondary);">Nominal</span>
          <span class="tabular-nums font-mono text-sm font-extrabold text-white">
            {{ transaction().amount | idrCurrency }}
          </span>
        </div>

        <div class="flex items-center justify-between gap-3">
          <span style="color: var(--text-secondary);">Biaya Admin</span>
          <span class="tabular-nums font-mono font-semibold text-white">
            {{ transaction().fee | idrCurrency }}
          </span>
        </div>

        @if (note()) {
          <div class="flex items-center justify-between gap-3">
            <span style="color: var(--text-secondary);">Catatan</span>
            <span class="max-w-[200px] truncate text-right text-white">{{ note() }}</span>
          </div>
        }

        <div class="flex items-center justify-between gap-3">
          <span style="color: var(--text-secondary);">Waktu</span>
          <span class="font-mono text-white">{{ transaction().createdAt | jakartaDate }}</span>
        </div>
      </div>

      <div class="pt-2">
        <button
          z-button
          zType="outline"
          type="button"
          data-testid="receipt-reset-button"
          class="sp-btn-secondary min-h-[44px] w-full rounded-lg px-4 py-2.5 text-xs"
          (click)="resetRequested.emit()"
        >
          Transaksi Lagi
        </button>
      </div>
    </z-card>
  `,
})
export class TransactionReceiptCardComponent {
  readonly transaction = input.required<TransactionResponse>();
  readonly isReplayed = input<boolean>(false);
  readonly note = input<string | null>(null);
  readonly resetRequested = output<void>();
}
