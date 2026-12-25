import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { kycGuard } from './core/guards/kyc.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: 'kyc',
        loadComponent: () =>
          import('./features/kyc/kyc.component').then((m) => m.KycComponent),
      },
      {
        path: 'location',
        loadComponent: () =>
          import('./features/location/my-location.component').then((m) => m.MyLocationComponent),
      },
      {
        path: 'discover',
        canActivate: [kycGuard],
        loadComponent: () =>
          import('./features/discovery/discover/discover.component').then((m) => m.DiscoverComponent),
      },
      {
        path: 'discover/:id',
        canActivate: [kycGuard],
        loadComponent: () =>
          import('./features/discovery/discover-detail/discover-detail.component').then(
            (m) => m.DiscoverDetailComponent,
          ),
      },
      {
        path: 'items',
        loadComponent: () =>
          import('./features/items/my-items/my-items.component').then((m) => m.MyItemsComponent),
      },
      {
        path: 'items/new',
        loadComponent: () =>
          import('./features/items/item-form/item-form.component').then((m) => m.ItemFormComponent),
      },
      {
        path: 'items/:id/edit',
        loadComponent: () =>
          import('./features/items/item-form/item-form.component').then((m) => m.ItemFormComponent),
      },
      {
        path: '',
        loadComponent: () =>
          import('./features/home/home.component').then((m) => m.HomeComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
