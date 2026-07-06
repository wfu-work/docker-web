import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { ContainerMetric, DockerHost, DockerTask } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { HostsService } from '../../../resources/hosts/hosts.service';
import { MonitorService } from '../monitor.service';

@Component({
  selector: 'app-container-metrics',
  templateUrl: './container-metrics.component.html',
  styleUrls: ['./container-metrics.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class ContainerMetricsComponent implements OnInit {
  private readonly hostsService = inject(HostsService);
  private readonly monitorService = inject(MonitorService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: ContainerMetric[] = [];
  protected latestTask: DockerTask | null = null;
  protected hostLoading = false;
  protected loading = false;
  protected syncLoading = false;

  protected readonly q = {
    hostGuid: '',
  };

  protected readonly columns: Array<STColumn<ContainerMetric>> = [
    { title: '容器', index: 'name', render: 'nameRender', width: 240 },
    { title: 'CPU', index: 'cpuPercent', render: 'cpuRender', width: 130 },
    { title: '内存', index: 'memoryPercent', render: 'memoryRender', width: 180 },
    { title: '网络', render: 'networkRender', width: 180 },
    { title: '磁盘 IO', render: 'blockRender', width: 180 },
    { title: 'PIDs', index: 'pidsCurrent', width: 90 },
    { title: '采集时间', index: 'collectedAt', render: 'timeRender', width: 170 },
  ];

  ngOnInit(): void {
    this.loadHosts();
  }

  protected loadHosts(): void {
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
          if (!this.q.hostGuid && this.hosts.length > 0) {
            this.q.hostGuid = this.hosts[0].guid;
          }
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '主机列表加载失败'),
      });
  }

  protected getData(): void {
    if (!this.q.hostGuid) {
      this.data = [];
      this.cdr.markForCheck();
      return;
    }
    this.loading = true;
    this.monitorService
      .containerMetrics(this.q.hostGuid)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.data = res ?? [];
        },
        error: (err) => this.message.error(err?.msg || err?.message || '容器指标加载失败'),
      });
  }

  protected syncMetrics(): void {
    if (!this.q.hostGuid) return;
    this.syncLoading = true;
    this.monitorService
      .syncMetrics(this.q.hostGuid)
      .pipe(
        finalize(() => {
          this.syncLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => {
          this.latestTask = task;
          this.message.success(`指标同步任务已创建：${task.guid}`);
        },
        error: (err) => this.message.error(err?.msg || err?.message || '创建指标同步任务失败'),
      });
  }

  protected formatPercent(value?: number): string {
    return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(Number(value || 0))}%`;
  }

  protected formatBytes(value?: number): string {
    const bytes = Number(value || 0);
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let index = 0;
    while (size >= 1024 && index < units.length - 1) {
      size /= 1024;
      index += 1;
    }
    return `${new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(size)} ${units[index]}`;
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected shortId(value?: string): string {
    return value ? value.slice(0, 12) : '-';
  }
}
