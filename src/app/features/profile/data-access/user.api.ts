import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { APP_CONFIG } from '@/core/config/app-config.token';
import { WebResponse } from '@/core/http/web-response.model';
import { UpdateProfileRequest, UserResponse } from './user.models';

function unwrapResponse<TData>(response: WebResponse<TData>): TData {
  if (response.data === null) {
    throw new Error(response.errors ?? 'Empty response payload');
  }
  return response.data;
}

@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly httpClient = inject(HttpClient);
  private readonly applicationConfig = inject(APP_CONFIG);

  getCurrentUser(): Observable<UserResponse> {
    return this.httpClient
      .get<WebResponse<UserResponse>>(`${this.applicationConfig.apiBaseUrl}/users/me`)
      .pipe(map(unwrapResponse));
  }

  updateCurrentUser(payload: UpdateProfileRequest): Observable<UserResponse> {
    return this.httpClient
      .put<WebResponse<UserResponse>>(`${this.applicationConfig.apiBaseUrl}/users/me`, payload)
      .pipe(map(unwrapResponse));
  }
}
