import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { ConsLogItem, SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import {
  DockerContainer,
  DockerHost,
  DockerLogLine,
  DockerLogResult,
  DockerTask,
  TaskStatus,
} from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Subscription, finalize, switchMap, takeWhile, timer } from 'rxjs';

import { HostsService } from '../../../resources/hosts/hosts.service';
import { DockerService } from '../../docker/docker.service';
import { TasksService } from '../../tasks/tasks.service';
import { LogsService } from '../logs.service';

interface LogSocketMessage {
  type?: string;
  task?: DockerTask;
  taskGuid?: string;
  status?: TaskStatus;
  message?: string;
  data?: unknown;
  errorMessage?: string;
  timestamp?: number;
}

@Component({
  selector: 'app-container-logs',
  templateUrl: './container-logs.component.html',
  styleUrls: ['./container-logs.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class ContainerLogsComponent implements OnInit, OnDestroy {
  private readonly hostsService = inject(HostsService);
  private readonly dockerService = inject(DockerService);
  private readonly logsService = inject(LogsService);
  private readonly tasksService = inject(TasksService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected containers: DockerContainer[] = [];
  protected logs: ConsLogItem[] = [];
  protected hostLoading = false;
  protected containerLoading = false;
  protected recentLoading = false;
  protected streamLoading = false;
  protected streaming = false;
  protected latestTask: DockerTask | null = null;
  protected streamTaskGuid = '';

  protected readonly q = {
    hostGuid: '',
    containerId: '',
    tail: 200,
    timestamps: false,
    timeoutSeconds: 3600,
  };

  private socket: WebSocket | null = null;
  private recentPolling?: Subscription;

  ngOnInit(): void {
    this.loadHosts();
  }

  ngOnDestroy(): void {
    this.recentPolling?.unsubscribe();
    this.closeSocket();
  }

  protected get selectedContainer(): DockerContainer | undefined {
    return this.containers.find((item) => item.containerId === this.q.containerId);
  }

  protected get streamLabel(): string {
    const containerName = this.selectedContainer ? this.displayName(this.selectedContainer) : '-';
    return `${containerName} · ${this.q.hostGuid || '-'}`;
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
          this.loadContainers();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '主机列表加载失败'),
      });
  }

  protected loadContainers(): void {
    this.stopStream();
    this.logs = [];
    this.latestTask = null;
    if (!this.q.hostGuid) {
      this.containers = [];
      this.q.containerId = '';
      this.cdr.markForCheck();
      return;
    }
    this.containerLoading = true;
    this.dockerService
      .containers(this.q.hostGuid, { page: 1, size: 200 })
      .pipe(
        finalize(() => {
          this.containerLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.containers = res.data ?? [];
          if (!this.containers.some((item) => item.containerId === this.q.containerId)) {
            this.q.containerId = this.containers[0]?.containerId || '';
          }
        },
        error: (err) => this.message.error(err?.msg || err?.message || '容器列表加载失败'),
      });
  }

  protected containerChange(): void {
    this.stopStream();
    this.logs = [];
    this.latestTask = null;
  }

  protected loadRecentLogs(): void {
    if (!this.ensureTarget()) return;
    this.stopStream();
    this.recentLoading = true;
    this.logsService
      .recentContainerLogs(this.q.hostGuid, this.q.containerId, {
        tail: this.q.tail,
        timestamps: this.q.timestamps,
      })
      .subscribe({
        next: (task) => {
          this.latestTask = task;
          this.pollRecentTask(task.guid);
        },
        error: (err) => {
          this.recentLoading = false;
          this.message.error(err?.msg || err?.message || '创建日志任务失败');
          this.cdr.markForCheck();
        },
      });
  }

  protected startStream(): void {
    if (!this.ensureTarget()) return;
    this.closeSocket();
    this.logs = [];
    this.streamTaskGuid = '';
    this.streamLoading = true;
    const url = this.logsService.streamContainerLogsUrl(this.q.hostGuid, this.q.containerId, {
      tail: this.q.tail,
      timestamps: this.q.timestamps,
      timeoutSeconds: this.q.timeoutSeconds,
    });
    this.socket = new WebSocket(url);
    this.socket.onopen = () => {
      this.streaming = true;
      this.streamLoading = false;
      this.cdr.markForCheck();
    };
    this.socket.onmessage = (event) => this.handleSocketMessage(event.data);
    this.socket.onerror = () => {
      this.message.error('实时日志连接失败');
      this.streamLoading = false;
      this.streaming = false;
      this.cdr.markForCheck();
    };
    this.socket.onclose = () => {
      this.streamLoading = false;
      this.streaming = false;
      this.socket = null;
      this.cdr.markForCheck();
    };
  }

  protected stopStream(): void {
    this.closeSocket();
    this.streaming = false;
    this.streamLoading = false;
    this.cdr.markForCheck();
  }

  protected clearLogs(): void {
    this.logs = [];
    this.cdr.markForCheck();
  }

  protected exportLogs(): void {
    const content = this.logs
      .map((item) => `[${item.time}] ${item.level.toUpperCase()} ${item.message}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `container-logs-${Date.now()}.log`;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected displayName(item: DockerContainer): string {
    return this.parseTextArray(item.names)[0] || item.containerId.slice(0, 12);
  }

  protected taskStatusText(status?: string): string {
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
        return status || '-';
    }
  }

  private pollRecentTask(taskGuid: string): void {
    this.recentPolling?.unsubscribe();
    this.recentPolling = timer(0, 2000)
      .pipe(
        switchMap(() => this.tasksService.get(taskGuid)),
        takeWhile((task) => !this.isFinalStatus(task.status), true),
        finalize(() => {
          this.recentLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => {
          this.latestTask = task;
          if (task.status === 'success') {
            this.logs = this.logItemsFromTask(task);
          } else if (this.isFinalStatus(task.status) && task.errorMessage) {
            this.message.error(task.errorMessage);
          }
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.message.error(err?.msg || err?.message || '日志任务查询失败');
        },
      });
  }

  private handleSocketMessage(raw: string): void {
    const msg = this.parseSocketMessage(raw);
    if (!msg) return;
    if (msg.type === 'task.created' && msg.task) {
      this.latestTask = msg.task;
      this.streamTaskGuid = msg.task.guid;
      this.cdr.markForCheck();
      return;
    }
    if (msg.type === 'error') {
      this.message.error(msg.errorMessage || '实时日志任务失败');
      this.cdr.markForCheck();
      return;
    }
    const line = this.asLogLine(msg.data);
    if (line) {
      this.logs = [...this.logs, this.toLogItem(line)];
      this.cdr.markForCheck();
      return;
    }
    if (msg.status && this.isFinalStatus(msg.status)) {
      this.message.info(`实时日志任务${this.taskStatusText(msg.status)}`);
      this.cdr.markForCheck();
    }
  }

  private logItemsFromTask(task: DockerTask): ConsLogItem[] {
    const result = this.parseLogResult(task.result);
    return result?.lines.map((line) => this.toLogItem(line)) ?? [];
  }

  private parseLogResult(value?: string): DockerLogResult | null {
    if (!value) return null;
    try {
      const parsed = JSON.parse(value) as unknown;
      if (!this.isRecord(parsed) || !Array.isArray(parsed['lines'])) return null;
      return {
        containerId: String(parsed['containerId'] || ''),
        lines: parsed['lines']
          .map((item) => this.asLogLine(item))
          .filter((item): item is DockerLogLine => !!item),
      };
    } catch {
      return null;
    }
  }

  private parseSocketMessage(value: string): LogSocketMessage | null {
    try {
      const parsed = JSON.parse(value) as unknown;
      return this.isRecord(parsed) ? (parsed as LogSocketMessage) : null;
    } catch {
      return null;
    }
  }

  private asLogLine(value: unknown): DockerLogLine | null {
    if (!this.isRecord(value) || typeof value['line'] !== 'string') return null;
    return {
      containerId: String(value['containerId'] || ''),
      stream: String(value['stream'] || 'stdout'),
      line: value['line'],
      timestamp: typeof value['timestamp'] === 'number' ? value['timestamp'] : Date.now(),
    };
  }

  private toLogItem(line: DockerLogLine): ConsLogItem {
    return {
      time: this.formatTime(line.timestamp),
      level: line.stream === 'stderr' ? 'error' : 'info',
      message: `[${line.stream || 'stdout'}] ${line.line}`,
    };
  }

  private ensureTarget(): boolean {
    if (!this.q.hostGuid) {
      this.message.warning('请选择主机');
      return false;
    }
    if (!this.q.containerId) {
      this.message.warning('请选择容器');
      return false;
    }
    return true;
  }

  private closeSocket(): void {
    if (!this.socket) return;
    this.socket.onopen = null;
    this.socket.onmessage = null;
    this.socket.onerror = null;
    this.socket.onclose = null;
    this.socket.close();
    this.socket = null;
  }

  private isFinalStatus(status?: string): boolean {
    return ['success', 'failed', 'timeout', 'cancelled'].includes(status || '');
  }

  private parseTextArray(value?: string): string[] {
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

  private formatTime(value?: number): string {
    if (!value) return new Date().toLocaleTimeString('zh-CN', { hour12: false });
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return new Date().toLocaleTimeString('zh-CN', { hour12: false });
    }
    return date.toLocaleTimeString('zh-CN', { hour12: false });
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
