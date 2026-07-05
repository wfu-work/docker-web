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
        path: 'hosts',
        loadChildren: () => import('./hosts/routes').then((m) => m.routes),
        data: { title: '主机管理' },
      },
      {
        path: 'agents',
        loadChildren: () => import('./gateway/routes').then((m) => m.agentRoutes),
        data: { title: 'Agent 管理' },
      },
      {
        path: 'docker',
        loadChildren: () => import('./gateway/routes').then((m) => m.dockerRoutes),
        data: { title: 'Docker 资源' },
      },
      {
        path: 'tasks',
        loadChildren: () => import('./gateway/routes').then((m) => m.taskRoutes),
        data: { title: '运维中心' },
      },
      {
        path: 'logs',
        loadChildren: () => import('./gateway/routes').then((m) => m.logRoutes),
        data: { title: '日志中心' },
      },
      {
        path: 'monitor',
        loadChildren: () => import('./gateway/routes').then((m) => m.monitorRoutes),
        data: { title: '监控中心' },
      },
      {
        path: 'deploy',
        loadChildren: () => import('./gateway/routes').then((m) => m.deployRoutes),
        data: { title: '部署发布' },
      },
      {
        path: 'registries',
        loadChildren: () => import('./gateway/routes').then((m) => m.registryRoutes),
        data: { title: '镜像仓库' },
      },
      {
        path: 'operations',
        loadChildren: () => import('./gateway/routes').then((m) => m.operationRoutes),
        data: { title: '系统治理' },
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
