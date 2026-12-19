import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/landing/pages/landing.page').then((module) => module.LandingPage),
  },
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
        path: 'dashboard',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/wallet/pages/dashboard.page').then((module) => module.DashboardPage),
      },
      {
        path: 'transactions',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/transactions/pages/transaction-history.page').then(
            (module) => module.TransactionHistoryPage,
          ),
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
        path: 'transactions/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/transactions/pages/transaction-detail.page').then(
            (module) => module.TransactionDetailPage,
          ),
      },
      {
        path: 'notifications',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/notifications/pages/notifications.page').then(
            (module) => module.NotificationsPage,
          ),
      },
      {
        path: 'statement',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/statement/pages/statement.page').then(
            (module) => module.StatementPage,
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
        path: 'admin',
        canActivate: [authGuard, roleGuard('ADMIN')],
        loadChildren: () =>
          import('./features/admin-ops/admin-ops.routes').then((module) => module.ADMIN_OPS_ROUTES),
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
