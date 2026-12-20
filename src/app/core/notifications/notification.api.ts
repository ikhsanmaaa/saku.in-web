import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { SKIP_GLOBAL_LOADING } from '@/core/http/loading.interceptor';
import { WebResponse } from '@/core/http/web-response.model';
import { NotificationItem } from './notification.models';

@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  list(isSilent = false): Observable<readonly NotificationItem[]> {
    const requestContext = isSilent
      ? new HttpContext().set(SKIP_GLOBAL_LOADING, true)
      : undefined;
    return this.httpClient
      .get<WebResponse<readonly NotificationItem[]>>(
        `${this.applicationConfig.apiBaseUrl}/notifications`,
        { context: requestContext },
      )
      .pipe(map((response) => response.data ?? []));
  }

  markAsRead(notificationId: string): Observable<void> {
    const encodedId = encodeURIComponent(notificationId);
    return this.httpClient
      .post<WebResponse<unknown>>(
        `${this.applicationConfig.apiBaseUrl}/notifications/${encodedId}/read`,
        {},
      )
      .pipe(map(() => undefined));
  }
}
