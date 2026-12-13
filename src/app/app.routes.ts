import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/auth/auth.routes').then((module) => module.AUTH_ROUTES),
  },
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/shell.component').then((module) => module.ShellComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/wallet/pages/dashboard.page').then((module) => module.DashboardPage),
      },
      {
        path: 'transactions/topup',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/transactions/pages/topup.page').then((module) => module.TopupPage),
      },
      {
        path: 'transactions/transfer',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/transactions/pages/transfer.page').then(
            (module) => module.TransferPage,
          ),
      },
      {
        path: 'transactions/withdraw',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/transactions/pages/withdraw.page').then(
            (module) => module.WithdrawPage,
          ),
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/pages/profile.page').then((module) => module.ProfilePage),
      },
      {
        path: 'settings/security',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/pages/security.page').then((module) => module.SecurityPage),
      },
      {
        path: '403',
        loadComponent: () =>
          import('./core/layout/forbidden.page').then((module) => module.ForbiddenPage),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./core/layout/not-found.page').then((module) => module.NotFoundPage),
  },
];
