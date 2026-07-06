import { Routes } from '@angular/router';
import { startPageGuard } from '@core';

import { LayoutBasic } from '../layout';
import { DashboardComponent } from './dashboard/dashboard.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutBasic,
    canActivate: [startPageGuard],
    data: { title: 'Docker Gateway' },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent, data: { title: '工作台' } },
      {
        path: 'resources',
        loadChildren: () => import('./resources/routes').then((m) => m.routes),
        data: { title: '资源管理' },
      },
      {
        path: 'ops',
        loadChildren: () => import('./ops/routes').then((m) => m.routes),
        data: { title: '运维中心' },
      },
      {
        path: 'deploy',
        loadChildren: () => import('./deploy/routes').then((m) => m.routes),
        data: { title: '部署发布' },
      },
      {
        path: 'system',
        loadChildren: () => import('./system/routes').then((m) => m.routes),
        data: { title: '系统设置' },
      },
    ],
  },
  { path: '', loadChildren: () => import('./passport/routes').then((m) => m.routes) },
  {
    path: 'exception',
    loadChildren: () => import('./exception/routes').then((m) => m.routes),
    data: { title: '异常页' },
  },
  { path: '**', redirectTo: 'exception/404' },
];
