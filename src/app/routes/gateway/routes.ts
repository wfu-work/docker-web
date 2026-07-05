import { Routes } from '@angular/router';

import { AgentListComponent } from '../agents/list/agent-list.component';
import { AgentPackageListComponent } from '../agents/packages/agent-package-list.component';
import { DeployConfigListComponent } from '../deploy/configs/deploy-config-list.component';
import { DeployReleaseListComponent } from '../deploy/releases/deploy-release-list.component';
import { DeployTemplateListComponent } from '../deploy/templates/deploy-template-list.component';
import { ContainerListComponent } from '../docker/containers/container-list.component';
import { ImageListComponent } from '../docker/images/image-list.component';
import { ContainerLogsComponent } from '../logs/containers/container-logs.component';
import { MonitorOverviewComponent } from '../monitor/overview/monitor-overview.component';
import { ContainerMetricsComponent } from '../monitor/resources/container-metrics.component';
import { OperationApprovalListComponent } from '../operations/approvals/operation-approval-list.component';
import { OperationAuditListComponent } from '../operations/audits/operation-audit-list.component';
import { OperationPolicyListComponent } from '../operations/policies/operation-policy-list.component';
import { RegistryListComponent } from '../registries/list/registry-list.component';
import { TaskListComponent } from '../tasks/list/task-list.component';

export const agentRoutes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  {
    path: 'list',
    component: AgentListComponent,
    data: { title: 'Agent 管理' },
  },
  {
    path: 'packages',
    component: AgentPackageListComponent,
    data: { title: 'Agent 升级包' },
  },
];

export const dockerRoutes: Routes = [
  { path: '', redirectTo: 'containers', pathMatch: 'full' },
  {
    path: 'containers',
    component: ContainerListComponent,
    data: { title: '容器管理' },
  },
  {
    path: 'images',
    component: ImageListComponent,
    data: { title: '镜像管理' },
  },
];

export const taskRoutes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  {
    path: 'list',
    component: TaskListComponent,
    data: { title: '任务中心' },
  },
];

export const logRoutes: Routes = [
  { path: '', redirectTo: 'containers', pathMatch: 'full' },
  {
    path: 'containers',
    component: ContainerLogsComponent,
    data: { title: '日志中心' },
  },
];

export const monitorRoutes: Routes = [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  {
    path: 'overview',
    component: MonitorOverviewComponent,
    data: { title: '监控中心' },
  },
  {
    path: 'resources',
    component: ContainerMetricsComponent,
    data: { title: '容器指标' },
  },
];

export const deployRoutes: Routes = [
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
];

export const registryRoutes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  {
    path: 'list',
    component: RegistryListComponent,
    data: { title: '镜像仓库' },
  },
];

export const operationRoutes: Routes = [
  { path: '', redirectTo: 'policies', pathMatch: 'full' },
  {
    path: 'policies',
    component: OperationPolicyListComponent,
    data: { title: '审批策略' },
  },
  {
    path: 'approvals',
    component: OperationApprovalListComponent,
    data: { title: '审批中心' },
  },
  {
    path: 'audits',
    component: OperationAuditListComponent,
    data: { title: '审计日志' },
  },
];
