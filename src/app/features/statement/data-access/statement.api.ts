import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import { StatementResponse } from './statement.models';

@Injectable({ providedIn: 'root' })
export class StatementApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  getStatement(fromDate: string, toDate: string): Observable<StatementResponse> {
    const queryParameters = new HttpParams().set('from', fromDate).set('to', toDate);
    return this.httpClient
      .get<WebResponse<StatementResponse>>(
        `${this.applicationConfig.apiBaseUrl}/wallet/me/statement`,
        { params: queryParameters },
      )
      .pipe(
        map((response) => {
          if (!response.data) {
            throw new Error('Data rekening koran kosong.');
          }
          return response.data;
        }),
      );
  }
}
