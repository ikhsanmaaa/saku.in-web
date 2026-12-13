import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import {
  AdminReversalRequest,
  AdminReversalSubmissionResult,
  AdminReversalTransactionResponse,
} from './admin-reversal.models';

function mapReversalResponse(
  httpResponse: HttpResponse<WebResponse<AdminReversalTransactionResponse>>,
): AdminReversalSubmissionResult {
  const body = httpResponse.body;
  if (!body || body.data === null) {
    throw new Error(body?.errors ?? 'Empty reversal response payload');
  }

  return {
    transaction: body.data,
    isReplayed: httpResponse.headers.get('Idempotent-Replay') === 'true',
  };
}

@Injectable({ providedIn: 'root' })
export class AdminReversalApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  reverseTransaction(
    transactionId: string,
    payload: AdminReversalRequest,
    idempotencyKey: string,
  ): Observable<AdminReversalSubmissionResult> {
    const encodedTransactionId = encodeURIComponent(transactionId.trim());
    return this.httpClient
      .post<WebResponse<AdminReversalTransactionResponse>>(
        `${this.applicationConfig.apiBaseUrl}/transactions/${encodedTransactionId}/reverse`,
        payload,
        {
          headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
          observe: 'response',
        },
      )
      .pipe(map(mapReversalResponse));
  }
}
