import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-saku-card-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wallet-hero-card space-y-6 rounded-xl p-7">
      <div class="relative z-10 flex items-center justify-between">
        <span class="font-display text-base font-bold text-white">
          Saku<span style="color: var(--accent);">.in</span>
        </span>
        <span
          class="rounded bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-bold"
          style="color: var(--accent);"
        >
          NEW WALLET
        </span>
      </div>

      <div class="relative z-10 space-y-1">
        <p class="text-xs" style="color: var(--text-secondary);">Saldo Awal</p>
        <p class="tabular-nums font-mono text-3xl font-extrabold text-white">Rp 0,00</p>
      </div>

      <div
        class="relative z-10 flex items-center justify-between gap-2 border-t border-white/15 pt-4"
      >
        <div class="min-w-0">
          <p data-testid="card-preview-name" class="truncate text-sm font-bold text-white">
            {{ displayName() }}
          </p>
          <p
            data-testid="card-preview-username"
            class="truncate font-mono text-xs"
            style="color: var(--accent);"
          >
            {{ displayUsername() }}
          </p>
        </div>
        <div
          data-testid="card-preview-initials"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 font-mono text-xs font-bold text-white uppercase"
        >
          {{ initials() }}
        </div>
      </div>
    </div>
  `,
})
export class SakuCardPreviewComponent {
  readonly fullName = input<string>('');
  readonly username = input<string>('');

  protected readonly displayName = computed(() => {
    const trimmedName = this.fullName().trim();
    return trimmedName.length > 0 ? trimmedName : 'Nama Pemilik';
  });

  protected readonly displayUsername = computed(() => {
    const trimmedUsername = this.username().trim();
    return trimmedUsername.length > 0 ? `@${trimmedUsername}` : '@username_anda';
  });

  protected readonly initials = computed(() => {
    const trimmedName = this.fullName().trim();
    if (trimmedName.length === 0) {
      return 'SA';
    }
    return trimmedName.slice(0, 2).toUpperCase();
  });
}
