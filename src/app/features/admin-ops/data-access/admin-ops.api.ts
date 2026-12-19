import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';

export interface ReconciliationMismatch {
  readonly walletId: string;
  readonly snapshotBalance: number | string;
  readonly ledgerBalance: number | string;
}

export interface ReconciliationReport {
  readonly checkedWallets: number;
  readonly mismatchCount: number;
  readonly mismatches: readonly ReconciliationMismatch[];
  readonly checkedAt: string;
}

export interface AuditLogItem {
  readonly id: string;
  readonly actorUsername: string;
  readonly action: string;
  readonly targetId: string;
  readonly payloadJson: string;
  readonly createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AdminOpsApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  runReconciliation(): Observable<ReconciliationReport> {
    return this.httpClient
      .post<WebResponse<ReconciliationReport>>(
        `${this.applicationConfig.apiBaseUrl}/admin/reconciliation/run`,
        {},
      )
      .pipe(
        map((response) => {
          if (!response.data) {
            throw new Error('Laporan rekonsiliasi kosong.');
          }
          return response.data;
        }),
      );
  }

  listAuditLogs(): Observable<readonly AuditLogItem[]> {
    return this.httpClient
      .get<WebResponse<readonly AuditLogItem[]>>(
        `${this.applicationConfig.apiBaseUrl}/admin/audit-logs`,
      )
      .pipe(map((response) => response.data ?? []));
  }
}
