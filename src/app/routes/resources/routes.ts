import { Routes } from '@angular/router';

import { AgentListComponent } from './agents/list/agent-list.component';
import { AgentPackageListComponent } from './agents/packages/agent-package-list.component';
import { HostListComponent } from './hosts/list/host-list.component';
import { HostTopologyComponent } from './hosts/topology/host-topology.component';

export const routes: Routes = [
  { path: '', redirectTo: 'hosts/list', pathMatch: 'full' },
  { path: 'hosts', redirectTo: 'hosts/list', pathMatch: 'full' },
  {
    path: 'hosts/list',
    component: HostListComponent,
    data: { title: '主机列表' },
  },
  {
    path: 'hosts/topology',
    component: HostTopologyComponent,
    data: { title: '主机拓扑' },
  },
  { path: 'agents', redirectTo: 'agents/list', pathMatch: 'full' },
  {
    path: 'agents/list',
    component: AgentListComponent,
    data: { title: 'Agent 管理' },
  },
  {
    path: 'agents/packages',
    component: AgentPackageListComponent,
    data: { title: 'Agent 升级包' },
  },
];
