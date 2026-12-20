import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';

export interface ReconciliationIssueItem {
  readonly type: string;
  readonly referenceId: string | null;
  readonly expected: number | string;
  readonly actual: number | string;
}

export interface ReconciliationRunResponse {
  readonly runId: string;
  readonly status: string;
  readonly checkedCount: number;
  readonly issueCount: number;
  readonly startedAt: string;
  readonly finishedAt: string | null;
  readonly issues: readonly ReconciliationIssueItem[];
}

export interface AuditLogItem {
  readonly id: string;
  readonly actorUserId: string | null;
  readonly action: string;
  readonly targetType: string | null;
  readonly targetId: string | null;
  readonly detail: string | null;
  readonly ipAddress: string | null;
  readonly createdAt: string;
}

export interface AuditHistoryPage {
  readonly items: readonly AuditLogItem[];
  readonly nextCursor: string | null;
}

@Injectable({ providedIn: 'root' })
export class AdminOpsApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  runReconciliation(): Observable<ReconciliationRunResponse> {
    return this.httpClient
      .post<WebResponse<ReconciliationRunResponse>>(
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

  listAuditLogs(limit = 20, cursor?: string | null): Observable<AuditHistoryPage> {
    let queryParameters = new HttpParams().set('limit', String(limit));
    if (cursor) {
      queryParameters = queryParameters.set('cursor', cursor);
    }

    return this.httpClient
      .get<WebResponse<AuditHistoryPage>>(`${this.applicationConfig.apiBaseUrl}/admin/audit`, {
        params: queryParameters,
      })
      .pipe(map((response) => response.data ?? { items: [], nextCursor: null }));
  }
}
