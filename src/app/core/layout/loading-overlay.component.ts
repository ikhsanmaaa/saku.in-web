import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LoadingService } from './loading.service';

@Component({
  selector: 'app-loading-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loadingService.isLoading()) {
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        data-testid="global-loading-overlay"
        class="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-xs select-none"
      >
        <div class="coin-spinner-stage" aria-hidden="true">
          <div class="coin-spinner">
            <svg viewBox="0 0 64 64" class="h-16 w-16 drop-shadow-[0_0_24px_rgba(207,192,138,0.45)]">
              <defs>
                <linearGradient id="sakuCoinRim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#f3e9c6" />
                  <stop offset="50%" stop-color="#cfc08a" />
                  <stop offset="100%" stop-color="#9e8c52" />
                </linearGradient>
                <radialGradient id="sakuCoinCore" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#1f1d16" />
                  <stop offset="100%" stop-color="#000000" />
                </radialGradient>
              </defs>
              <circle cx="32" cy="32" r="30" fill="url(#sakuCoinRim)" />
              <circle
                cx="32"
                cy="32"
                r="24"
                fill="url(#sakuCoinCore)"
                stroke="#5fd38d"
                stroke-width="1.5"
                stroke-dasharray="4 3"
              />
              <text
                x="32"
                y="40"
                text-anchor="middle"
                fill="#cfc08a"
                font-size="24"
                font-weight="800"
                font-family="Bricolage Grotesque, Plus Jakarta Sans, sans-serif"
              >
                S
              </text>
            </svg>
          </div>
        </div>
        <p class="font-mono text-xs font-bold tracking-widest uppercase" style="color: var(--accent);">
          Memproses...
        </p>
      </div>
    }
  `,
})
export class LoadingOverlayComponent {
  protected readonly loadingService = inject(LoadingService);
}
