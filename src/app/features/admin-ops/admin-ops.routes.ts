import { Routes } from '@angular/router';

export const ADMIN_OPS_ROUTES: Routes = [
  {
    path: 'reversal',
    loadComponent: () =>
      import('./pages/admin-reversal.page').then((module) => module.AdminReversalPage),
  },
  {
    path: 'reconciliation',
    loadComponent: () =>
      import('./pages/admin-reconciliation.page').then(
        (module) => module.AdminReconciliationPage,
      ),
  },
  {
    path: 'audit',
    loadComponent: () =>
      import('./pages/admin-audit.page').then((module) => module.AdminAuditPage),
  },
];
