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
import {
  DeployRelease,
  DeployReleaseAction,
  DockerHost,
  TaskStatus,
} from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { HostsService } from '../../resources/hosts/hosts.service';
import { DeployService } from '../deploy.service';

@Component({
  selector: 'app-deploy-release-list',
  templateUrl: './deploy-release-list.component.html',
  styleUrls: ['./deploy-release-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class DeployReleaseListComponent implements OnInit {
  private readonly service = inject(DeployService);
  private readonly hostsService = inject(HostsService);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: DeployRelease[] = [];
  protected total = 0;
  protected loading = false;
  protected hostLoading = false;
  protected detailVisible = false;
  protected detailLoading = false;
  protected detailRelease: DeployRelease | null = null;

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    status: '',
    action: '',
    hostGuid: '',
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

  protected readonly actionOptions: Array<{ label: string; value: DeployReleaseAction | '' }> = [
    { label: '全部', value: '' },
    { label: '启动/更新', value: 'up' },
    { label: '停止', value: 'down' },
    { label: '重启', value: 'restart' },
    { label: '拉取镜像', value: 'pull' },
    { label: '回滚', value: 'rollback' },
  ];

  protected readonly columns: Array<STColumn<DeployRelease>> = [
    { title: '发布', index: 'projectName', render: 'projectRender', width: 220 },
    { title: '动作', index: 'action', render: 'actionRender', width: 110 },
    { title: '状态', index: 'status', render: 'statusRender', width: 110 },
    { title: '主机', index: 'hostGuid', render: 'hostRender', width: 150 },
    { title: '任务', index: 'taskGuid', render: 'taskRender', width: 150 },
    { title: '开始时间', index: 'startedAt', render: 'startedRender', width: 170 },
    { title: '结束时间', index: 'finishedAt', render: 'finishedRender', width: 170 },
    { title: '错误', index: 'errorMessage', render: 'errorRender' },
    { title: '操作', render: 'actionsRender', width: 120 },
  ];

  ngOnInit(): void {
    this.getData();
    this.loadHosts();
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .releases(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '发布记录加载失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.getData();
  }

  protected resetQuery(): void {
    this.q.page = 1;
    this.q.keyword = '';
    this.q.status = '';
    this.q.action = '';
    this.q.hostGuid = '';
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

  protected openDetail(item: DeployRelease): void {
    this.detailRelease = item;
    this.detailVisible = true;
    this.detailLoading = true;
    this.service
      .release(item.guid)
      .pipe(
        finalize(() => {
          this.detailLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.detailRelease = res;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '发布详情加载失败'),
      });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected viewTask(taskGuid?: string): void {
    if (!taskGuid) return;
    this.router.navigate(['/ops/tasks/list'], { queryParams: { keyword: taskGuid } });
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

  protected actionText(action?: string): string {
    return this.actionOptions.find((item) => item.value === action)?.label || action || '-';
  }

  protected statusClass(status?: string): string {
    return `status-${status || 'unknown'}`;
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected shortGuid(value?: string): string {
    return value ? value.slice(0, 12) : '-';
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
