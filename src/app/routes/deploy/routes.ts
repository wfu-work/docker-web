import { Routes } from '@angular/router';

import { DeployConfigListComponent } from './configs/deploy-config-list.component';
import { RegistryListComponent } from './registries/list/registry-list.component';
import { DeployReleaseListComponent } from './releases/deploy-release-list.component';
import { DeployTemplateListComponent } from './templates/deploy-template-list.component';

export const routes: Routes = [
  { path: '', redirectTo: 'configs', pathMatch: 'full' },
  {
    path: 'configs',
    component: DeployConfigListComponent,
    data: { title: '部署配置' },
  },
  {
    path: 'templates',
    component: DeployTemplateListComponent,
    data: { title: '部署模板' },
  },
  {
    path: 'releases',
    component: DeployReleaseListComponent,
    data: { title: '发布记录' },
  },
  { path: 'registries', redirectTo: 'registries/list', pathMatch: 'full' },
  {
    path: 'registries/list',
    component: RegistryListComponent,
    data: { title: '镜像仓库' },
  },
];
