import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { isApiError } from '@/core/http/api-error.model';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { IdrCurrencyPipe } from '@/shared/pipes/idr-currency.pipe';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { AdminOpsApi, ReconciliationReport } from '../data-access/admin-ops.api';

@Component({
  selector: 'app-admin-reconciliation-page',
  imports: [
    ZardButtonComponent,
    ZardCardComponent,
    IdrCurrencyPipe,
    JakartaDatePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6">
      <app-page-header
        eyebrow="Operator Admin"
        title="Rekonsiliasi Buku Besar"
        subtitle="Bandingkan saldo snapshot dompet terhadap agregasi ledger_entry."
      />

      @if (!isAdminOpsEnabled) {
        <app-empty-state
          title="Rekonsiliasi admin segera aktif"
          description="Endpoint rekonsiliasi BE v0.8 belum diaktifkan di konfigurasi lingkungan saat ini."
        />
      } @else {
        <div>
          <button
            z-button
            type="button"
            class="sp-btn-primary min-h-[44px] rounded-lg px-5 py-2.5 text-sm"
            [zLoading]="isRunning()"
            [zDisabled]="isRunning()"
            (click)="runReconciliation()"
          >
            Jalankan Rekonsiliasi
          </button>
        </div>

        @if (error(); as errorMessage) {
          <app-error-state
            title="Rekonsiliasi gagal"
            [message]="errorMessage"
            (retry)="runReconciliation()"
          />
        } @else if (report(); as activeReport) {
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <z-card class="sp-card rounded-xl p-4">
              <p class="text-xs text-muted-foreground">Dompet Diperiksa</p>
              <p class="mt-1 tabular-nums font-mono text-xl font-bold text-white">
                {{ activeReport.checkedWallets }}
              </p>
            </z-card>
            <z-card class="sp-card rounded-xl p-4">
              <p class="text-xs text-muted-foreground">Selisih Ditemukan</p>
              <p
                class="mt-1 tabular-nums font-mono text-xl font-bold"
                [style.color]="activeReport.mismatchCount === 0 ? 'var(--credit)' : 'var(--debit)'"
              >
                {{ activeReport.mismatchCount }}
              </p>
            </z-card>
            <z-card class="sp-card rounded-xl p-4">
              <p class="text-xs text-muted-foreground">Waktu Cek (WIB)</p>
              <p class="mt-1 text-sm font-semibold text-white">
                {{ activeReport.checkedAt | jakartaDate }}
              </p>
            </z-card>
          </div>

          @if (activeReport.mismatches.length > 0) {
            <z-card class="sp-card overflow-x-auto rounded-2xl p-4">
              <table class="w-full text-left text-xs">
                <thead class="border-b text-muted-foreground" style="border-color: var(--border);">
                  <tr>
                    <th class="py-2 pr-4">Wallet ID</th>
                    <th class="py-2 pr-4 text-right">Snapshot</th>
                    <th class="py-2 text-right">Ledger</th>
                  </tr>
                </thead>
                <tbody class="divide-y" style="border-color: var(--border);">
                  @for (mismatch of activeReport.mismatches; track mismatch.walletId) {
                    <tr>
                      <td class="py-2.5 pr-4 font-mono text-white">{{ mismatch.walletId }}</td>
                      <td class="py-2.5 pr-4 text-right tabular-nums font-mono text-white">
                        {{ mismatch.snapshotBalance | idrCurrency }}
                      </td>
                      <td class="py-2.5 text-right tabular-nums font-mono" style="color: var(--debit);">
                        {{ mismatch.ledgerBalance | idrCurrency }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </z-card>
          }
        }
      }
    </section>
  `,
})
export class AdminReconciliationPage {
  private readonly adminOpsApi = inject(AdminOpsApi);
  protected readonly applicationConfig = inject(APP_CONFIG);

  protected readonly isAdminOpsEnabled = this.applicationConfig.featureFlags.admin;
  protected readonly isRunning = signal<boolean>(false);
  protected readonly error = signal<string | null>(null);
  protected readonly report = signal<ReconciliationReport | null>(null);

  protected runReconciliation(): void {
    this.isRunning.set(true);
    this.error.set(null);

    this.adminOpsApi
      .runReconciliation()
      .pipe(finalize(() => this.isRunning.set(false)))
      .subscribe({
        next: (reconciliationReport) => {
          this.report.set(reconciliationReport);
        },
        error: (thrownError: unknown) => {
          this.error.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal menjalankan rekonsiliasi.',
          );
        },
      });
  }
}
