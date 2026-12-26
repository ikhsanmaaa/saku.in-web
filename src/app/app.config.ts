import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { provideZard } from '@/shared/core/provider/providezard';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthStore } from './core/auth/auth.store';
import { APP_CONFIG } from './core/config/app-config.token';
import {
  GlobalChunkErrorHandler,
  clearExpiredChunkReloadAttempt,
  handleChunkLoadError,
} from './core/http/chunk-load-error.handler';
import { errorInterceptor } from './core/http/error.interceptor';
import { loadingInterceptor } from './core/http/loading.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalChunkErrorHandler },
    provideRouter(
      routes,
      withNavigationErrorHandler((navigationError) => {
        handleChunkLoadError(navigationError.error);
      }),
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([loadingInterceptor, authInterceptor, errorInterceptor]),
    ),
    provideAppInitializer(() => {
      clearExpiredChunkReloadAttempt();
      return inject(AuthStore).bootstrapSession();
    }),
    provideZard(),
    { provide: APP_CONFIG, useValue: environment },
  ],
};
