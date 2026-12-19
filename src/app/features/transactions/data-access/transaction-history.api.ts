import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import {
  TransactionCursorPage,
  TransactionHistoryQuery,
} from './transaction-history.models';
import { TransactionResponse } from './transaction.models';

@Injectable({ providedIn: 'root' })
export class TransactionHistoryApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  list(query: TransactionHistoryQuery = {}): Observable<TransactionCursorPage> {
    let queryParameters = new HttpParams().set('limit', String(query.limit ?? 20));

    if (query.cursor) {
      queryParameters = queryParameters.set('cursor', query.cursor);
    }
    if (query.type && query.type !== 'ALL') {
      queryParameters = queryParameters.set('type', query.type);
    }
    if (query.status && query.status !== 'ALL') {
      queryParameters = queryParameters.set('status', query.status);
    }

    return this.httpClient
      .get<WebResponse<TransactionCursorPage>>(
        `${this.applicationConfig.apiBaseUrl}/transactions`,
        { params: queryParameters },
      )
      .pipe(
        map((response) => {
          if (!response.data) {
            return { items: [], nextCursor: null };
          }
          return response.data;
        }),
      );
  }

  getById(transactionId: string): Observable<TransactionResponse> {
    const encodedId = encodeURIComponent(transactionId);
    return this.httpClient
      .get<WebResponse<TransactionResponse>>(
        `${this.applicationConfig.apiBaseUrl}/transactions/${encodedId}`,
      )
      .pipe(
        map((response) => {
          if (!response.data) {
            throw new Error('Data transaksi tidak ditemukan.');
          }
          return response.data;
        }),
      );
  }
}
