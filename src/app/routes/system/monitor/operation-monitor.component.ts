import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import {
  DockerAgent,
  DockerHost,
  ServerDiskInfo,
  SystemMonitorInfo,
} from '@shared/types/docker-gateway';
import { catchError, finalize, forkJoin, of } from 'rxjs';

import { AgentsService } from '../../resources/agents/agents.service';
import { HostsService } from '../../resources/hosts/hosts.service';
import { SystemMonitorService } from '../system-monitor.service';

interface MonitorMetric {
  label: string;
  value: number;
  hint: string;
  tone: 'primary' | 'success' | 'warning' | 'danger' | 'idle';
  link: string;
}

interface MonitorLink {
  title: string;
  desc: string;
  link: string;
}

@Component({
  selector: 'app-operation-monitor',
  templateUrl: './operation-monitor.component.html',
  styleUrls: ['./operation-monitor.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class OperationMonitorComponent implements OnInit, OnDestroy {
  private readonly hostsService = inject(HostsService);
  private readonly agentsService = inject(AgentsService);
  private readonly systemMonitorService = inject(SystemMonitorService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  protected loading = false;
  protected autoRefresh = true;
  protected lastUpdated = 0;
  protected hostTotal = 0;
  protected onlineHostTotal = 0;
  protected offlineHostTotal = 0;
  protected agentTotal = 0;
  protected pendingAgentTotal = 0;
  protected recentHosts: DockerHost[] = [];
  protected agents: DockerAgent[] = [];
  protected systemMonitor: SystemMonitorInfo | null = null;

  protected readonly operationLinks: MonitorLink[] = [
    {
      title: '部署配置',
      desc: 'Compose/YAML 配置、版本、校验和发布入口',
      link: '/deploy/configs',
    },
    {
      title: '任务中心',
      desc: '查看远程操作任务状态和事件流',
      link: '/ops/tasks/list',
    },
    {
      title: '日志中心',
      desc: '查看容器最近日志和实时日志流',
      link: '/ops/logs/containers',
    },
  ];

  ngOnInit(): void {
    this.getData();
  }

  ngOnDestroy(): void {
    this.clearRefreshTimer();
  }

  protected getData(): void {
    this.loading = true;
    this.clearRefreshTimer();
    forkJoin({
      hosts: this.hostsService.list({ page: 1, size: 6 }).pipe(catchError(() => of(null))),
      onlineHosts: this.hostsService
        .list({ page: 1, size: 1, status: 'online' })
        .pipe(catchError(() => of(null))),
      offlineHosts: this.hostsService
        .list({ page: 1, size: 1, status: 'offline' })
        .pipe(catchError(() => of(null))),
      agents: this.agentsService.list({ page: 1, size: 5 }).pipe(catchError(() => of(null))),
      pendingAgents: this.agentsService
        .list({ page: 1, size: 1, status: 'pending' })
        .pipe(catchError(() => of(null))),
      systemMonitor: this.systemMonitorService.runtime().pipe(catchError(() => of(null))),
    })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.lastUpdated = Date.now();
          this.scheduleRefresh();
          this.cdr.markForCheck();
        }),
      )
      .subscribe(({ hosts, onlineHosts, offlineHosts, agents, pendingAgents, systemMonitor }) => {
        this.hostTotal = hosts?.total ?? 0;
        this.onlineHostTotal = onlineHosts?.total ?? 0;
        this.offlineHostTotal = offlineHosts?.total ?? 0;
        this.agentTotal = agents?.total ?? 0;
        this.pendingAgentTotal = pendingAgents?.total ?? 0;
        this.recentHosts = hosts?.data ?? [];
        this.agents = agents?.data ?? [];
        this.systemMonitor = systemMonitor;
      });
  }

  protected toggleAutoRefresh(): void {
    this.autoRefresh = !this.autoRefresh;
    if (this.autoRefresh) {
      this.scheduleRefresh();
    } else {
      this.clearRefreshTimer();
    }
  }

  protected metrics(): MonitorMetric[] {
    return [
      {
        label: '主机总数',
        value: this.hostTotal,
        hint: '已纳管的 Docker 主机',
        tone: this.hostTotal > 0 ? 'primary' : 'idle',
        link: '/resources/hosts/list',
      },
      {
        label: '在线主机',
        value: this.onlineHostTotal,
        hint: '最近有 Agent 心跳',
        tone: this.onlineHostTotal > 0 ? 'success' : 'idle',
        link: '/resources/hosts/list',
      },
      {
        label: '离线主机',
        value: this.offlineHostTotal,
        hint: '超过 10 分钟未上报心跳',
        tone: this.offlineHostTotal > 0 ? 'warning' : 'success',
        link: '/resources/hosts/list',
      },
      {
        label: 'Agent 总数',
        value: this.agentTotal,
        hint: `${this.pendingAgentTotal} 个待注册`,
        tone: this.agentTotal > 0 ? 'primary' : 'idle',
        link: '/resources/agents/list',
      },
      {
        label: '监控入口',
        value: 2,
        hint: '主机指标和容器指标入口已接入',
        tone: 'primary',
        link: '/ops/monitor/overview',
      },
    ];
  }

  protected openLink(link: string): void {
    this.router.navigateByUrl(link);
  }

  protected serviceHealthTone(): 'success' | 'warning' | 'danger' | 'idle' {
    if (!this.systemMonitor) return 'idle';
    if (this.systemMonitor.warnings?.length) return 'warning';
    return this.systemMonitor.service.status === 'running' ? 'success' : 'danger';
  }

  protected cpuPercent(): number {
    const cpus = this.systemMonitor?.cpu?.cpus ?? [];
    if (cpus.length === 0) return 0;
    const total = cpus.reduce((sum, item) => sum + Number(item || 0), 0);
    return this.clampPercent(total / cpus.length);
  }

  protected memoryPercent(): number {
    return this.clampPercent(this.systemMonitor?.ram?.usedPercent ?? 0);
  }

  protected diskPercent(item: ServerDiskInfo): number {
    return this.clampPercent(item.usedPercent);
  }

  protected firstDisk(): ServerDiskInfo | null {
    return this.systemMonitor?.disk?.[0] ?? null;
  }

  protected percentStatus(value: number): 'success' | 'exception' | 'active' | 'normal' {
    if (value >= 90) return 'exception';
    if (value >= 75) return 'active';
    if (value <= 50) return 'success';
    return 'normal';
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

  protected formatMb(value?: number): string {
    return this.formatBytes((value || 0) * 1024 * 1024);
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected duration(value?: number): string {
    if (!value || value < 0) return '-';
    if (value < 1000) return `${value}ms`;
    const seconds = Math.round(value / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }

  protected durationSeconds(value?: number): string {
    return this.duration((value || 0) * 1000);
  }

  private clampPercent(value: number): number {
    return Math.max(0, Math.min(100, Math.round(Number(value || 0))));
  }

  private scheduleRefresh(): void {
    if (!this.autoRefresh) return;
    this.clearRefreshTimer();
    this.refreshTimer = setTimeout(() => this.getData(), 5000);
  }

  private clearRefreshTimer(): void {
    if (!this.refreshTimer) return;
    clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
  }
}
