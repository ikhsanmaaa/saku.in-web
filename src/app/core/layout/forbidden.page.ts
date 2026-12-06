import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideLock } from '@lucide/angular';
import { ZardBadgeComponent } from '@/shared/components/badge/badge.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';

@Component({
  selector: 'app-forbidden-page',
  imports: [RouterLink, ZardCardComponent, ZardBadgeComponent, ZardButtonComponent, LucideLock],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-lg py-12" aria-labelledby="forbidden-heading">
      <z-card class="sp-surface rounded-xl border p-8 text-center">
        <div
          class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl"
          style="background-color: var(--debit-bg); color: var(--debit);"
        >
          <svg lucideLock class="h-7 w-7" aria-hidden="true"></svg>
        </div>

        <z-badge
          zType="destructive"
          class="mb-3 font-mono text-xs font-bold"
          style="background-color: var(--debit-bg); color: var(--debit);"
        >
          HTTP 403 / ADMIN ONLY
        </z-badge>

        <h1 id="forbidden-heading" class="font-display text-2xl font-bold text-white">
          Area Khusus Operator Admin
        </h1>

        <p class="mt-2 text-sm leading-relaxed" style="color: var(--text-secondary);">
          Halaman ini hanya dapat dibuka oleh akun dengan peran <strong>ADMIN</strong>. Kembali ke
          dompet utama untuk melanjutkan aktivitas Anda.
        </p>

        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            z-button
            routerLink="/dashboard"
            class="sp-btn-primary inline-flex min-h-[44px] items-center justify-center rounded-lg px-5 py-2.5 text-xs"
          >
            Kembali ke Dompet
          </a>
        </div>
      </z-card>
    </section>
  `,
})
export class ForbiddenPage {}
