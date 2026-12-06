import { Routes } from '@angular/router';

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
