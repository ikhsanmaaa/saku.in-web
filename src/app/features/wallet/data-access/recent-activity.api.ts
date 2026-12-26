import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';

export interface RecentTransactionItem {
  readonly id: string;
  readonly referenceNumber: string;
  readonly type: 'TOPUP' | 'TRANSFER' | 'WITHDRAW' | 'PAYMENT' | 'REVERSAL';
  readonly status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'REVERSED';
  readonly amount: number | string;
  readonly fee: number | string;
  readonly senderWalletId?: string | null;
  readonly receiverWalletId?: string | null;
  readonly direction?: 'CREDIT' | 'DEBIT' | null;
  readonly createdAt: string;
}

interface RecentTransactionCursorPayload {
  readonly items: readonly RecentTransactionItem[];
  readonly nextCursor: string | null;
}

@Injectable({ providedIn: 'root' })
export class RecentActivityApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  fetchRecent(limit = 5): Observable<readonly RecentTransactionItem[]> {
    const queryParameters = new HttpParams().set('limit', String(limit));
    return this.httpClient
      .get<WebResponse<RecentTransactionCursorPayload>>(
        `${this.applicationConfig.apiBaseUrl}/transactions`,
        { params: queryParameters },
      )
      .pipe(map((response) => response.data?.items ?? []));
  }
}
