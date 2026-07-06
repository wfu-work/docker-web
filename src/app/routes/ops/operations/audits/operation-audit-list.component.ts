import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { DockerHost, OperationAudit, TaskStatus } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { HostsService } from '../../../resources/hosts/hosts.service';
import { OperationsService } from '../operations.service';

@Component({
  selector: 'app-operation-audit-list',
  templateUrl: './operation-audit-list.component.html',
  styleUrls: ['./operation-audit-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class OperationAuditListComponent implements OnInit {
  private readonly service = inject(OperationsService);
  private readonly hostsService = inject(HostsService);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: OperationAudit[] = [];
  protected total = 0;
  protected loading = false;
  protected hostLoading = false;
  protected detailLoading = false;
  protected detailVisible = false;
  protected detail: OperationAudit | null = null;

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    hostGuid: '',
    status: '',
    action: '',
    resourceType: '',
  };

  protected readonly statusOptions: Array<{ label: string; value: TaskStatus | '' }> = [
    { label: '全部', value: '' },
    { label: '待调度', value: 'pending' },
    { label: '已派发', value: 'dispatched' },
    { label: '运行中', value: 'running' },
    { label: '成功', value: 'success' },
    { label: '失败', value: 'failed' },
    { label: '超时', value: 'timeout' },
    { label: '已取消', value: 'cancelled' },
  ];

  protected readonly actionOptions = [
    { label: 'Agent 升级', value: 'agent.upgrade' },
    { label: '启动容器', value: 'docker.container.start' },
    { label: '停止容器', value: 'docker.container.stop' },
    { label: '重启容器', value: 'docker.container.restart' },
    { label: '删除容器', value: 'docker.container.remove' },
    { label: '拉取镜像', value: 'docker.image.pull' },
    { label: '校验配置', value: 'docker.config.validate' },
    { label: '发布配置', value: 'docker.config.deploy' },
  ];

  protected readonly resourceTypeOptions = [
    { label: '不限', value: '' },
    { label: 'Agent', value: 'agent' },
    { label: '容器', value: 'container' },
    { label: '镜像', value: 'image' },
    { label: '部署配置', value: 'deploy_config' },
  ];

  protected readonly columns: Array<STColumn<OperationAudit>> = [
    { title: '任务', index: 'taskGuid', render: 'taskRender', width: 230 },
    { title: '动作', index: 'action', render: 'actionRender', width: 170 },
    { title: '资源', render: 'resourceRender', width: 170 },
    { title: '状态', index: 'status', render: 'statusRender', width: 110 },
    { title: '主机', index: 'hostGuid', render: 'hostRender', width: 150 },
    { title: '操作人', index: 'operator', render: 'operatorRender', width: 110 },
    { title: '客户端 IP', index: 'clientIp', render: 'clientRender', width: 130 },
    { title: '开始时间', index: 'startedAt', render: 'startedRender', width: 170 },
    { title: '错误', index: 'errorMessage', render: 'errorRender' },
    { title: '操作', render: 'actionsRender', width: 130 },
  ];

  ngOnInit(): void {
    this.getData();
    this.loadHosts();
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .audits(this.q)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.data = res.data ?? [];
          this.total = res.total ?? 0;
          this.q.page = res.page || this.q.page;
          this.q.size = res.size || this.q.size;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '审计日志加载失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.getData();
  }

  protected resetQuery(): void {
    this.q.page = 1;
    this.q.keyword = '';
    this.q.hostGuid = '';
    this.q.status = '';
    this.q.action = '';
    this.q.resourceType = '';
    this.getData();
  }

  protected tableChange(event: STChange): void {
    switch (event.type) {
      case 'pi':
      case 'ps':
      case 'filter':
      case 'sort':
        this.q.page = event.pi;
        this.q.size = event.ps;
        this.getData();
        break;
      default:
        break;
    }
  }

  protected openDetail(item: OperationAudit): void {
    this.detail = item;
    this.detailVisible = true;
    this.detailLoading = true;
    this.service
      .audit(item.guid)
      .pipe(
        finalize(() => {
          this.detailLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.detail = res;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '审计详情加载失败'),
      });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected openTask(item: OperationAudit): void {
    this.router.navigate(['/ops/tasks/list'], { queryParams: { keyword: item.taskGuid } });
  }

  protected statusText(status?: string): string {
    switch (status) {
      case 'pending':
        return '待调度';
      case 'dispatched':
        return '已派发';
      case 'running':
        return '运行中';
      case 'success':
        return '成功';
      case 'failed':
        return '失败';
      case 'timeout':
        return '超时';
      case 'cancelled':
        return '已取消';
      default:
        return status || '未知';
    }
  }

  protected statusClass(status?: string): string {
    return `status-${status || 'unknown'}`;
  }

  protected actionText(value?: string): string {
    return this.actionOptions.find((item) => item.value === value)?.label || value || '-';
  }

  protected resourceText(value?: string): string {
    return this.resourceTypeOptions.find((item) => item.value === value)?.label || value || '不限';
  }

  protected hostText(value?: string): string {
    if (!value) return '-';
    const host = this.hosts.find((item) => item.guid === value);
    return host?.name || value.slice(0, 12);
  }

  protected short(value?: string, length = 12): string {
    return value ? value.slice(0, length) : '-';
  }

  protected duration(item: OperationAudit): string {
    if (!item.startedAt || !item.finishedAt) return '-';
    const durationMs = item.finishedAt - item.startedAt;
    if (durationMs < 0) return '-';
    if (durationMs < 1000) return `${durationMs}ms`;
    return `${(durationMs / 1000).toFixed(1)}s`;
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected jsonText(value?: string): string {
    if (!value) return '-';
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }

  private loadHosts(): void {
    this.hostLoading = true;
    this.hostsService
      .list({ page: 1, size: 200 })
      .pipe(
        finalize(() => {
          this.hostLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.hosts = res.data ?? [];
        },
        error: (err) => this.message.error(err?.msg || err?.message || '主机列表加载失败'),
      });
  }
}
