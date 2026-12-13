import { Routes } from '@angular/router';

export const ADMIN_OPS_ROUTES: Routes = [
  {
    path: 'reversal',
    loadComponent: () =>
      import('./pages/admin-reversal.page').then((module) => module.AdminReversalPage),
  },
];
