import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideShieldAlert } from '@lucide/angular';
import { RiskReasonCode } from '@/core/http/api-error.model';

const RISK_TITLES: Record<RiskReasonCode, string> = {
  AMOUNT_LIMIT: 'Melebihi Batas Per Transaksi',
  DAILY_LIMIT: 'Batas Harian Tercapai',
  VELOCITY: 'Batas Frekuensi Transaksi',
};

const RISK_HINTS: Record<RiskReasonCode, string> = {
  AMOUNT_LIMIT: 'Kurangi nominal transaksi agar sesuai batas maksimum, lalu kirim ulang.',
  DAILY_LIMIT: 'Anda dapat bertransaksi kembali setelah batas harian direset besok.',
  VELOCITY: 'Tunggu beberapa menit sebelum mengajukan transaksi berikutnya.',
};

@Component({
  selector: 'app-risk-denied-banner',
  imports: [LucideShieldAlert],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="alert"
      class="flex items-start gap-3 rounded-xl border border-danger/50 bg-danger/10 p-4 text-sm text-foreground"
    >
      <svg lucideShieldAlert [size]="18" class="mt-0.5 shrink-0 text-danger"></svg>
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <p class="font-semibold text-danger">{{ title() }}</p>
          @if (reasonCode(); as activeReasonCode) {
            <span
              class="rounded border border-danger/40 bg-danger/15 px-1.5 py-0.5 font-mono text-[11px] text-danger"
            >
              {{ activeReasonCode }}
            </span>
          }
        </div>
        <p class="text-foreground">{{ message() }}</p>
        @if (hint(); as guidanceHint) {
          <p class="text-xs text-muted-foreground">{{ guidanceHint }}</p>
        }
      </div>
    </div>
  `,
})
export class RiskDeniedBannerComponent {
  readonly reasonCode = input<RiskReasonCode | null>(null);
  readonly message = input.required<string>();

  protected readonly title = computed(() => {
    const activeReasonCode = this.reasonCode();
    return activeReasonCode ? RISK_TITLES[activeReasonCode] : 'Transaksi Ditolak Kebijakan Risiko';
  });

  protected readonly hint = computed(() => {
    const activeReasonCode = this.reasonCode();
    return activeReasonCode ? RISK_HINTS[activeReasonCode] : null;
  });
}
