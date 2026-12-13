import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import { WalletResponse } from './wallet.models';

function unwrapResponse<TData>(response: WebResponse<TData>): TData {
  if (response.data === null) {
    throw new Error(response.errors ?? 'Empty response payload');
  }
  return response.data;
}

@Injectable({ providedIn: 'root' })
export class WalletApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  getMyWallet(): Observable<WalletResponse> {
    return this.httpClient
      .get<WebResponse<WalletResponse>>(`${this.applicationConfig.apiBaseUrl}/wallet/me`)
      .pipe(map(unwrapResponse));
  }
}
