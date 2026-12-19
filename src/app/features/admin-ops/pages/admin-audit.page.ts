import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { isApiError } from '@/core/http/api-error.model';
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
          (retry)="loadAuditLogs()"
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
                Aktor: @{{ auditItem.actorUsername }} | Target: {{ auditItem.targetId }}
              </p>
              <pre
                class="mt-2 overflow-x-auto rounded-lg bg-black/60 p-2.5 font-mono text-[11px] text-white"
              >{{ auditItem.payloadJson }}</pre>
            </z-card>
          }
        </div>
      }
    </section>
  `,
})
export class AdminAuditPage {
  private readonly adminOpsApi = inject(AdminOpsApi);
  protected readonly applicationConfig = inject(APP_CONFIG);

  protected readonly isAdminOpsEnabled = this.applicationConfig.featureFlags.admin;
  protected readonly isLoading = signal<boolean>(false);
  protected readonly error = signal<string | null>(null);
  protected readonly auditLogs = signal<readonly AuditLogItem[]>([]);

  constructor() {
    if (this.isAdminOpsEnabled) {
      this.loadAuditLogs();
    }
  }

  protected loadAuditLogs(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.adminOpsApi
      .listAuditLogs()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (items) => {
          this.auditLogs.set(items);
        },
        error: (thrownError: unknown) => {
          this.error.set(
            isApiError(thrownError) ? thrownError.message : 'Gagal memuat audit log.',
          );
        },
      });
  }
}
