import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { isApiError } from '@/core/http/api-error.model';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardCardComponent } from '@/shared/components/card/card.component';
import { JakartaDatePipe } from '@/shared/pipes/jakarta-date.pipe';
import { EmptyStateComponent } from '@/shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '@/shared/ui/error-state/error-state.component';
import { PageHeaderComponent } from '@/shared/ui/page-header/page-header.component';
import { SkeletonComponent } from '@/shared/ui/skeleton/skeleton.component';
import { AdminOpsApi, AuditLogItem } from '../data-access/admin-ops.api';

@Component({
  selector: 'app-admin-audit-page',
  imports: [
    ZardButtonComponent,
    ZardCardComponent,
    JakartaDatePipe,
    EmptyStateComponent,
    ErrorStateComponent,
    PageHeaderComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6">
      <app-page-header
        eyebrow="Operator Admin"
        title="Audit Log Sistem"
        subtitle="Jejak permanen aksi administratif dan operasional Saku.in."
      />

      @if (!isAdminOpsEnabled) {
        <app-empty-state
          title="Audit log segera aktif"
          description="Endpoint audit log BE v0.8 belum diaktifkan di konfigurasi lingkungan saat ini."
        />
      } @else if (isLoading()) {
        <div class="space-y-3">
          <app-skeleton height="64px" />
          <app-skeleton height="64px" />
        </div>
      } @else if (error(); as errorMessage) {
        <app-error-state
          title="Gagal memuat audit log"
          [message]="errorMessage"
          (retried)="loadAuditLogs()"
        />
      } @else if (auditLogs().length === 0) {
        <app-empty-state
          title="Belum ada audit log"
          description="Aktivitas admin yang tercatat akan tampil di sini."
        />
      } @else {
        <div class="space-y-3">
          @for (auditItem of auditLogs(); track auditItem.id) {
            <z-card class="sp-card rounded-xl p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-bold text-white">{{ auditItem.action }}</span>
                <span class="text-xs text-muted-foreground">
                  {{ auditItem.createdAt | jakartaDate }}
                </span>
              </div>
              <p class="mt-1 font-mono text-xs text-muted-foreground">
                Actor: {{ auditItem.actorUserId ?? 'SYSTEM' }} | Target:
                {{ auditItem.targetType ?? '-' }} {{ auditItem.targetId ?? '' }}
              </p>
              @if (auditItem.detail) {
                <pre
                  class="mt-2 overflow-x-auto rounded-lg bg-black/60 p-2.5 font-mono text-[11px] text-white"
                >{{ auditItem.detail }}</pre>
              }
            </z-card>
          }
        </div>

        @if (loadMoreError(); as loadMoreErrorMessage) {
          <p class="text-center text-xs" style="color: var(--debit);" role="alert">
            {{ loadMoreErrorMessage }}
          </p>
        }

        @if (hasMore()) {
          <div class="flex justify-center pt-2">
            <button
              z-button
              type="button"
              class="sp-btn-secondary min-h-[44px] rounded-lg px-6 py-2.5 text-sm"
              [zLoading]="isLoadingMore()"
              [zDisabled]="isLoadingMore()"
              (click)="loadMoreAuditLogs()"
            >
              Muat Lebih Banyak
            </button>
          </div>
        }
      }
    </section>
  `,
})
export class AdminAuditPage {
  private readonly adminOpsApi = inject(AdminOpsApi);
  protected readonly applicationConfig = inject(APP_CONFIG);

  protected readonly isAdminOpsEnabled = this.applicationConfig.featureFlags.admin;
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isLoadingMore = signal<boolean>(false);
  protected readonly error = signal<string | null>(null);
  protected readonly loadMoreError = signal<string | null>(null);
  protected readonly auditLogs = signal<readonly AuditLogItem[]>([]);
  private readonly nextCursorSignal = signal<string | null>(null);
  protected readonly hasMore = computed(() => this.nextCursorSignal() !== null);

  constructor() {
    if (this.isAdminOpsEnabled) {
      this.loadAuditLogs();
    }
  }

  protected loadAuditLogs(): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.loadMoreError.set(null);

    this.adminOpsApi
      .listAuditLogs(20)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (historyPage) => {
          this.auditLogs.set(historyPage.items);
          this.nextCursorSignal.set(historyPage.nextCursor);
        },
        error: (thrownError: unknown) => {
          this.error.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal memuat audit log.',
          );
        },
      });
  }

  protected loadMoreAuditLogs(): void {
    const activeCursor = this.nextCursorSignal();
    if (!activeCursor || this.isLoadingMore()) {
      return;
    }

    this.isLoadingMore.set(true);
    this.loadMoreError.set(null);
    this.adminOpsApi
      .listAuditLogs(20, activeCursor)
      .pipe(finalize(() => this.isLoadingMore.set(false)))
      .subscribe({
        next: (historyPage) => {
          const existingLogs = this.auditLogs();
          const existingIds = new Set(existingLogs.map((auditItem) => auditItem.id));
          const uniqueIncoming = historyPage.items.filter(
            (auditItem) => !existingIds.has(auditItem.id),
          );
          this.auditLogs.set([...existingLogs, ...uniqueIncoming]);
          this.nextCursorSignal.set(historyPage.nextCursor);
        },
        error: (thrownError: unknown) => {
          this.loadMoreError.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal memuat audit log berikutnya.',
          );
        },
      });
  }
}
