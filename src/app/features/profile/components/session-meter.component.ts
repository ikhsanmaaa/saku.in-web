import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { ZardProgressComponent } from '@/shared/components/progress/progress.component';

interface JwtPayload {
  readonly exp?: number;
  readonly iat?: number;
}

const DEFAULT_ACCESS_TTL_SECONDS = 900;

function decodeJwtPayload(accessToken: string | null): JwtPayload | null {
  if (!accessToken) {
    return null;
  }

  const segments = accessToken.split('.');
  if (segments.length < 2) {
    return null;
  }

  try {
    const base64Payload = segments[1].replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = base64Payload.padEnd(Math.ceil(base64Payload.length / 4) * 4, '=');
    const decodedJson = atob(paddedPayload);
    const parsedPayload: unknown = JSON.parse(decodedJson);

    if (typeof parsedPayload !== 'object' || parsedPayload === null) {
      return null;
    }

    const record = parsedPayload as Record<string, unknown>;
    return {
      exp: typeof record['exp'] === 'number' ? record['exp'] : undefined,
      iat: typeof record['iat'] === 'number' ? record['iat'] : undefined,
    };
  } catch {
    return null;
  }
}

@Component({
  selector: 'app-session-meter',
  imports: [ZardCardComponent, ZardProgressComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <z-card
      class="sp-surface rounded-xl border p-6 sm:p-7"
      style="border-color: var(--border-strong);"
    >
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span
            class="inline-block rounded px-2.5 py-0.5 font-mono text-xs font-bold text-white"
            style="background-color: var(--accent-soft);"
          >
            SIKLUS SESI SERVER-SIDE
          </span>
          <h2 class="font-display mt-1.5 text-xl font-extrabold text-white">
            Parameter Token &amp; Batas Waktu
          </h2>
        </div>

        <span
          data-testid="access-token-remaining"
          class="font-mono text-xs"
          style="color: var(--text-secondary);"
        >
          Sisa Access Token: <strong class="text-white">{{ remainingLabel() }}</strong>
        </span>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          class="space-y-2 rounded-lg border p-4"
          style="background-color: var(--bg-elevated); border-color: var(--border-hairline);"
        >
          <div class="flex justify-between font-mono text-xs">
            <span style="color: var(--text-secondary);">Access Token (Memori)</span>
            <strong class="text-white">15 Menit</strong>
          </div>
          <z-progress [value]="remainingPercentage()" class="h-2" />
          <p class="text-[11px]" style="color: var(--text-secondary);">
            Auto-refresh single-flight saat 401.
          </p>
        </div>

        <div
          class="space-y-2 rounded-lg border p-4"
          style="background-color: var(--bg-elevated); border-color: var(--border-hairline);"
        >
          <div class="flex justify-between font-mono text-xs">
            <span style="color: var(--text-secondary);">Idle Timeout</span>
            <strong class="text-white">30 Menit</strong>
          </div>
          <z-progress [value]="50" class="h-2" />
          <p class="text-[11px]" style="color: var(--text-secondary);">
            Diperbarui otomatis saat Anda beraktivitas.
          </p>
        </div>

        <div
          class="space-y-2 rounded-lg border p-4"
          style="background-color: var(--bg-elevated); border-color: var(--border-hairline);"
        >
          <div class="flex justify-between font-mono text-xs">
            <span style="color: var(--text-secondary);">Absolute + Refresh TTL</span>
            <strong class="text-white">60 Menit</strong>
          </div>
          <z-progress [value]="100" class="h-2" />
          <p class="text-[11px]" style="color: var(--text-secondary);">
            Batas maksimum umur sesi sebelum wajib masuk ulang.
          </p>
        </div>
      </div>
    </z-card>
  `,
})
export class SessionMeterComponent {
  readonly accessToken = input<string | null>(null);

  private readonly decodedPayload = computed(() => decodeJwtPayload(this.accessToken()));

  protected readonly remainingSeconds = computed(() => {
    const payload = this.decodedPayload();
    if (!payload?.exp) {
      return null;
    }

    const currentSeconds = Math.floor(Date.now() / 1000);
    return Math.max(0, payload.exp - currentSeconds);
  });

  protected readonly remainingPercentage = computed(() => {
    const payload = this.decodedPayload();
    const secondsLeft = this.remainingSeconds();
    if (!payload?.exp || secondsLeft === null) {
      return 0;
    }

    const totalDurationSeconds =
      payload.iat !== undefined && payload.exp > payload.iat
        ? payload.exp - payload.iat
        : DEFAULT_ACCESS_TTL_SECONDS;

    const rawPercentage = Math.round((secondsLeft / totalDurationSeconds) * 100);
    return Math.min(100, Math.max(0, rawPercentage));
  });

  protected readonly remainingLabel = computed(() => {
    const secondsLeft = this.remainingSeconds();
    if (secondsLeft === null) {
      return 'Tidak tersedia';
    }
    if (secondsLeft <= 0) {
      return 'Kedaluwarsa';
    }
    if (secondsLeft < 60) {
      return 'Kurang dari 1 menit';
    }
    const minutesLeft = Math.ceil(secondsLeft / 60);
    return `${minutesLeft} menit`;
  });
}
