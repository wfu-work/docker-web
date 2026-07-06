import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { DockerContainer, DockerHost, DockerTask } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { HostsService } from '../../../resources/hosts/hosts.service';
import { DockerService } from '../docker.service';

@Component({
  selector: 'app-container-list',
  templateUrl: './container-list.component.html',
  styleUrls: ['./container-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class ContainerListComponent implements OnInit {
  private readonly dockerService = inject(DockerService);
  private readonly hostsService = inject(HostsService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: DockerContainer[] = [];
  protected total = 0;
  protected loading = false;
  protected hostLoading = false;
  protected taskLoading = false;
  protected detailVisible = false;
  protected detailContainer: DockerContainer | null = null;

  protected readonly q = {
    hostGuid: '',
    page: 1,
    size: 10,
    keyword: '',
  };

  protected readonly columns: Array<STColumn<DockerContainer>> = [
    { title: '容器', index: 'names', render: 'nameRender', width: 220 },
    { title: '镜像', index: 'image', render: 'imageRender', width: 220 },
    { title: '状态', index: 'state', render: 'stateRender', width: 110 },
    { title: '端口', index: 'ports', render: 'portsRender', width: 180 },
    { title: '同步时间', index: 'syncedAt', render: 'syncedRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 280 },
  ];

  ngOnInit(): void {
    this.loadHosts();
  }

  protected get selectedHost(): DockerHost | undefined {
    return this.hosts.find((item) => item.guid === this.q.hostGuid);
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
      this.total = 0;
      this.cdr.markForCheck();
      return;
    }
    this.loading = true;
    this.dockerService
      .containers(this.q.hostGuid, this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '容器列表加载失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.getData();
  }

  protected resetQuery(): void {
    this.q.page = 1;
    this.q.keyword = '';
    this.getData();
  }

  protected hostChange(): void {
    this.q.page = 1;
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

  protected sync(): void {
    if (!this.q.hostGuid) return;
    this.taskLoading = true;
    this.dockerService
      .syncContainers(this.q.hostGuid)
      .pipe(
        finalize(() => {
          this.taskLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => this.taskCreated(task, '容器同步任务已创建'),
        error: (err) => this.message.error(err?.msg || err?.message || '创建容器同步任务失败'),
      });
  }

  protected start(item: DockerContainer): void {
    this.createTask('启动容器', item, () =>
      this.dockerService.startContainer(this.q.hostGuid, item.containerId),
    );
  }

  protected stop(item: DockerContainer): void {
    this.createTask('停止容器', item, () =>
      this.dockerService.stopContainer(this.q.hostGuid, item.containerId, { timeout: 120 }),
    );
  }

  protected restart(item: DockerContainer): void {
    this.createTask('重启容器', item, () =>
      this.dockerService.restartContainer(this.q.hostGuid, item.containerId, { timeout: 120 }),
    );
  }

  protected remove(item: DockerContainer): void {
    this.createTask('删除容器', item, () =>
      this.dockerService.removeContainer(this.q.hostGuid, item.containerId, {
        force: true,
        removeVolumes: false,
      }),
    );
  }

  protected openDetail(item: DockerContainer): void {
    this.detailContainer = item;
    this.detailVisible = true;
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected displayName(item: DockerContainer): string {
    return this.parseTextArray(item.names)[0] || item.containerId.slice(0, 12);
  }

  protected shortId(value?: string): string {
    return value ? value.slice(0, 12) : '-';
  }

  protected parseTextArray(value?: string): string[] {
    if (!value) return [];
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.map((item) => String(item)) : [String(parsed)];
    } catch {
      return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  protected portText(value?: string): string {
    if (!value || value === 'null') return '-';
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) return parsed.length > 0 ? `${parsed.length} 个端口` : '-';
      if (typeof parsed === 'object' && parsed) return JSON.stringify(parsed);
      return String(parsed);
    } catch {
      return value;
    }
  }

  protected stateText(state?: string): string {
    switch (state) {
      case 'running':
        return '运行中';
      case 'exited':
        return '已退出';
      case 'paused':
        return '已暂停';
      default:
        return state || '未知';
    }
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  private createTask(
    title: string,
    item: DockerContainer,
    action: () => ReturnType<DockerService['startContainer']>,
  ): void {
    if (!this.q.hostGuid) return;
    this.modal.confirm({
      nzTitle: title,
      nzContent: `确定对容器「${this.displayName(item)}」执行「${title}」吗？`,
      nzOkDanger: title.includes('删除') || title.includes('停止'),
      nzOkText: '确认',
      nzCancelText: '取消',
      nzOnOk: () =>
        action().subscribe({
          next: (task) => this.taskCreated(task, `${title}任务已创建`),
          error: (err) => this.message.error(err?.msg || err?.message || `${title}失败`),
        }),
    });
  }

  private taskCreated(task: DockerTask, text: string): void {
    this.message.success(`${text}：${task.guid}`);
  }
}
