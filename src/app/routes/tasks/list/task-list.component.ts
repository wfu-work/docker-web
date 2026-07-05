import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { DockerTask, DockerTaskEvent, TaskStatus } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTimelineModule } from 'ng-zorro-antd/timeline';
import { finalize } from 'rxjs';

import { TasksService } from '../tasks.service';

@Component({
  selector: 'app-task-list',
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent, NzTabsModule, NzTimelineModule],
})
export class TaskListComponent implements OnInit {
  private readonly service = inject(TasksService);
  private readonly route = inject(ActivatedRoute);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    status: '',
    type: '',
  };

  protected data: DockerTask[] = [];
  protected events: DockerTaskEvent[] = [];
  protected total = 0;
  protected loading = false;
  protected detailLoading = false;
  protected eventLoading = false;
  protected detailVisible = false;
  protected detailTask: DockerTask | null = null;
  protected cancellingGuid = '';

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

  protected readonly typeOptions = [
    { label: '全部', value: '' },
    { label: '同步容器', value: 'docker.container.list' },
    { label: '启动容器', value: 'docker.container.start' },
    { label: '停止容器', value: 'docker.container.stop' },
    { label: '重启容器', value: 'docker.container.restart' },
    { label: '删除容器', value: 'docker.container.remove' },
    { label: '容器日志', value: 'docker.container.logs' },
    { label: '实时日志', value: 'docker.container.logs.stream' },
    { label: '同步镜像', value: 'docker.image.list' },
    { label: '拉取镜像', value: 'docker.image.pull' },
    { label: '同步指标', value: 'docker.metrics.snapshot' },
  ];

  protected readonly columns: Array<STColumn<DockerTask>> = [
    { title: '任务', index: 'guid', render: 'taskRender', width: 260 },
    { title: '类型', index: 'type', render: 'typeRender', width: 170 },
    { title: '状态', index: 'status', render: 'statusRender', width: 110 },
    { title: '主机', index: 'hostGuid', render: 'hostRender', width: 170 },
    { title: '开始时间', index: 'startedAt', render: 'startedRender', width: 170 },
    { title: '结束时间', index: 'finishedAt', render: 'finishedRender', width: 170 },
    { title: '错误', index: 'errorMessage', render: 'errorRender' },
    { title: '操作', render: 'actionsRender', width: 140 },
  ];

  ngOnInit(): void {
    const keyword = this.route.snapshot.queryParamMap.get('keyword');
    if (keyword) {
      this.q.keyword = keyword;
    }
    this.getData();
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .list(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '任务列表加载失败'),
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
    this.q.type = '';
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

  protected openDetail(item: DockerTask): void {
    this.detailTask = item;
    this.events = [];
    this.detailVisible = true;
    this.loadDetail(item.guid);
    this.loadEvents(item.guid);
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected cancel(item: DockerTask): void {
    this.modal.confirm({
      nzTitle: '取消任务',
      nzContent: `确定取消任务「${item.guid}」吗？`,
      nzOkText: '确认',
      nzCancelText: '返回',
      nzOnOk: () => {
        this.cancellingGuid = item.guid;
        this.service
          .cancel(item.guid)
          .pipe(
            finalize(() => {
              this.cancellingGuid = '';
              this.cdr.markForCheck();
            }),
          )
          .subscribe({
            next: () => {
              this.message.success('任务已取消');
              this.getData();
            },
            error: (err) => this.message.error(err?.msg || err?.message || '取消任务失败'),
          });
      },
    });
  }

  protected canCancel(item: DockerTask): boolean {
    return !this.isFinalStatus(item.status);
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

  protected typeText(type?: string): string {
    return this.typeOptions.find((item) => item.value === type)?.label || type || '-';
  }

  protected statusClass(status?: string): string {
    return `status-${status || 'unknown'}`;
  }

  protected timelineColor(status?: string): string {
    switch (status) {
      case 'success':
        return 'green';
      case 'failed':
      case 'timeout':
      case 'cancelled':
        return 'red';
      case 'running':
      case 'dispatched':
        return 'blue';
      default:
        return 'gray';
    }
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

  protected shortGuid(value?: string): string {
    return value ? value.slice(0, 12) : '-';
  }

  protected trackEvent(_: number, item: DockerTaskEvent): string {
    return item.guid || `${item.taskGuid}-${item.createTime}-${item.status}`;
  }

  private loadDetail(guid: string): void {
    this.detailLoading = true;
    this.service
      .get(guid)
      .pipe(
        finalize(() => {
          this.detailLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => {
          this.detailTask = task;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '任务详情加载失败'),
      });
  }

  private loadEvents(guid: string): void {
    this.eventLoading = true;
    this.service
      .events(guid, { page: 1, size: 200 })
      .pipe(
        finalize(() => {
          this.eventLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.events = res.data ?? [];
        },
        error: (err) => this.message.error(err?.msg || err?.message || '任务事件加载失败'),
      });
  }

  private isFinalStatus(status?: string): boolean {
    return ['success', 'failed', 'timeout', 'cancelled'].includes(status || '');
  }
}
