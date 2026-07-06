import { Routes } from '@angular/router';

import { ContainerListComponent } from './docker/containers/container-list.component';
import { ImageListComponent } from './docker/images/image-list.component';
import { ContainerLogsComponent } from './logs/containers/container-logs.component';
import { MonitorOverviewComponent } from './monitor/overview/monitor-overview.component';
import { ContainerMetricsComponent } from './monitor/resources/container-metrics.component';
import { OperationApprovalListComponent } from './operations/approvals/operation-approval-list.component';
import { OperationAuditListComponent } from './operations/audits/operation-audit-list.component';
import { OperationPolicyListComponent } from './operations/policies/operation-policy-list.component';
import { TaskListComponent } from './tasks/list/task-list.component';

export const routes: Routes = [
  { path: '', redirectTo: 'docker/containers', pathMatch: 'full' },
  { path: 'docker', redirectTo: 'docker/containers', pathMatch: 'full' },
  {
    path: 'docker/containers',
    component: ContainerListComponent,
    data: { title: '容器管理' },
  },
  {
    path: 'docker/images',
    component: ImageListComponent,
    data: { title: '镜像管理' },
  },
  { path: 'tasks', redirectTo: 'tasks/list', pathMatch: 'full' },
  {
    path: 'tasks/list',
    component: TaskListComponent,
    data: { title: '任务中心' },
  },
  { path: 'logs', redirectTo: 'logs/containers', pathMatch: 'full' },
  {
    path: 'logs/containers',
    component: ContainerLogsComponent,
    data: { title: '日志中心' },
  },
  { path: 'monitor', redirectTo: 'monitor/overview', pathMatch: 'full' },
  {
    path: 'monitor/overview',
    component: MonitorOverviewComponent,
    data: { title: '监控概览' },
  },
  {
    path: 'monitor/resources',
    component: ContainerMetricsComponent,
    data: { title: '容器指标' },
  },
  { path: 'operations', redirectTo: 'operations/policies', pathMatch: 'full' },
  {
    path: 'operations/policies',
    component: OperationPolicyListComponent,
    data: { title: '审批策略' },
  },
  {
    path: 'operations/approvals',
    component: OperationApprovalListComponent,
    data: { title: '审批中心' },
  },
  {
    path: 'operations/audits',
    component: OperationAuditListComponent,
    data: { title: '审计日志' },
  },
];
