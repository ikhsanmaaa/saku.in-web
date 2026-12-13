import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import {
  TopupRequest,
  TransactionResponse,
  TransactionSubmissionResult,
  TransferRequest,
  WithdrawRequest,
} from './transaction.models';

function mapTransactionResponse(
  httpResponse: HttpResponse<WebResponse<TransactionResponse>>,
): TransactionSubmissionResult {
  const body = httpResponse.body;
  if (!body || body.data === null) {
    throw new Error(body?.errors ?? 'Empty transaction response payload');
  }

  return {
    transaction: body.data,
    isReplayed: httpResponse.headers.get('Idempotent-Replay') === 'true',
  };
}

@Injectable({ providedIn: 'root' })
export class TransactionApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  topUp(payload: TopupRequest, idempotencyKey: string): Observable<TransactionSubmissionResult> {
    return this.httpClient
      .post<WebResponse<TransactionResponse>>(
        `${this.applicationConfig.apiBaseUrl}/transactions/topup`,
        payload,
        {
          headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
          observe: 'response',
        },
      )
      .pipe(map(mapTransactionResponse));
  }

  transfer(
    payload: TransferRequest,
    idempotencyKey: string,
  ): Observable<TransactionSubmissionResult> {
    return this.httpClient
      .post<WebResponse<TransactionResponse>>(
        `${this.applicationConfig.apiBaseUrl}/transactions/transfer`,
        payload,
        {
          headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
          observe: 'response',
        },
      )
      .pipe(map(mapTransactionResponse));
  }

  withdraw(
    payload: WithdrawRequest,
    idempotencyKey: string,
  ): Observable<TransactionSubmissionResult> {
    return this.httpClient
      .post<WebResponse<TransactionResponse>>(
        `${this.applicationConfig.apiBaseUrl}/transactions/withdraw`,
        payload,
        {
          headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
          observe: 'response',
        },
      )
      .pipe(map(mapTransactionResponse));
  }
}
