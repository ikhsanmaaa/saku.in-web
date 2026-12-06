import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCompass } from '@lucide/angular';
import { ZardBadgeComponent } from '@/shared/components/badge/badge.component';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, ZardCardComponent, ZardBadgeComponent, ZardButtonComponent, LucideCompass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      id="sp-page-main"
      class="flex min-h-screen items-center justify-center bg-black px-4 py-12 text-white"
    >
      <section class="w-full max-w-lg" aria-labelledby="not-found-heading">
        <z-card class="sp-surface rounded-xl border p-8 text-center">
          <div
            class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl"
            style="background-color: var(--accent-soft); color: var(--accent);"
          >
            <svg lucideCompass class="h-7 w-7" aria-hidden="true"></svg>
          </div>

          <z-badge
            zType="secondary"
            class="mb-3 font-mono text-xs font-bold"
            style="background-color: var(--accent-soft); color: var(--text-primary);"
          >
            HTTP 404
          </z-badge>

          <h1 id="not-found-heading" class="font-display text-2xl font-bold text-white">
            Halaman Tidak Ditemukan
          </h1>

          <p class="mt-2 text-sm leading-relaxed" style="color: var(--text-secondary);">
            Alamat yang Anda tuju tidak tersedia di Saku.in atau sudah dipindahkan.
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
    </main>
  `,
})
export class NotFoundPage {}
