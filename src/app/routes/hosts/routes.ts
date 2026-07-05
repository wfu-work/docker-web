import { Routes } from '@angular/router';

import { FeaturePageComponent } from '../gateway/feature-page.component';
import { HostListComponent } from './list/host-list.component';

export const routes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  {
    path: 'list',
    component: HostListComponent,
    data: { title: '主机管理' },
  },
  {
    path: 'topology',
    component: FeaturePageComponent,
    data: { title: '主机拓扑' },
  },
];
