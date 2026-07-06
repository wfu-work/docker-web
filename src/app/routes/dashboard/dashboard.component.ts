import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { ServerDiskInfo, SystemMonitorInfo } from '@shared/types/docker-gateway';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { PanelComponent } from 'src/app/shared/components/panel/panel.component';

import { AgentsService } from '../resources/agents/agents.service';
import { HostsService } from '../resources/hosts/hosts.service';
import { SystemMonitorService } from '../system/system-monitor.service';

type DashboardTone = 'success' | 'idle' | 'warning';
type PanelTrendType = 'up' | 'down' | 'neutral';

interface DashboardPanel {
  title: string;
  value: string;
  trend: string;
  trendType: PanelTrendType;
  icon: string;
  link: string;
}

interface QuickAction {
  title: string;
  desc: string;
  icon: string;
  link: string;
}

interface DashboardCheck {
  name: string;
  flow: string;
  status: string;
  tone: DashboardTone;
  link: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent, PanelComponent],
})
export class DashboardComponent implements OnInit {
  private readonly hostsService = inject(HostsService);
  private readonly agentsService = inject(AgentsService);
  private readonly systemMonitorService = inject(SystemMonitorService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading = false;
  protected lastUpdated = 0;
  protected hostTotal = 0;
  protected onlineHostTotal = 0;
  protected agentTotal = 0;
  protected pendingAgentTotal = 0;
  protected systemMonitor: SystemMonitorInfo | null = null;

  protected readonly quickActions: QuickAction[] = [
    {
      title: '主机管理',
      desc: '维护远程 Docker 主机和 Agent 注册入口',
      icon: 'unordered-list',
      link: '/resources/hosts/list',
    },
    {
      title: 'Agent 管理',
      desc: '查看 Agent 连接、心跳和升级包入口',
      icon: 'api',
      link: '/resources/agents/list',
    },
    {
      title: '容器管理',
      desc: '后续接入容器同步、启动、停止和重启',
      icon: 'container',
      link: '/ops/docker/containers',
    },
    {
      title: '部署配置',
      desc: '后续接入 Compose/YAML 配置和发布流程',
      icon: 'deployment-unit',
      link: '/deploy/configs',
    },
  ];

  ngOnInit(): void {
    this.getData();
  }

  protected get panels(): DashboardPanel[] {
    return [
      {
        title: '主机总数',
        value: `${this.hostTotal}`,
        trend: `${this.onlineHostTotal} 在线`,
        trendType: this.onlineHostTotal > 0 ? 'up' : 'neutral',
        icon: 'cluster',
        link: '/resources/hosts/list',
      },
      {
        title: 'Agent 总数',
        value: `${this.agentTotal}`,
        trend: `${this.pendingAgentTotal} 待注册`,
        trendType: this.pendingAgentTotal > 0 ? 'down' : 'neutral',
        icon: 'api',
        link: '/resources/agents/list',
      },
      {
        title: 'Docker 资源',
        value: '容器 / 镜像',
        trend: '待 M3 联调',
        trendType: 'neutral',
        icon: 'container',
        link: '/ops/docker/containers',
      },
      {
        title: '部署发布',
        value: '配置 / 模板',
        trend: '待 M5 联调',
        trendType: 'neutral',
        icon: 'deployment-unit',
        link: '/deploy/configs',
      },
    ];
  }

  protected get checks(): DashboardCheck[] {
    return [
      {
        name: '主机管理',
        flow: 'Host 列表、创建、编辑、删除、详情和 Agent Token 生成已接入真实接口',
        status: '完成',
        tone: 'success',
        link: '/resources/hosts/list',
      },
      {
        name: 'Agent 管理',
        flow: 'Agent 列表、筛选和详情已接入真实接口，注册和心跳由 Agent 侧完成',
        status: '完成',
        tone: 'success',
        link: '/resources/agents/list',
      },
      {
        name: '系统组件',
        flow: 'M2 主机和 Agent 列表使用 ST，筛选和编辑表单使用 SE',
        status: '完成',
        tone: 'success',
        link: '/resources/hosts/list',
      },
      {
        name: 'Docker 操作',
        flow: '容器、镜像、任务、日志和部署发布留到后续里程碑继续接真实接口',
        status: '下一步',
        tone: 'idle',
        link: '/ops/docker/containers',
      },
    ];
  }

  protected getData(): void {
    this.loading = true;
    forkJoin({
      hosts: this.hostsService.list({ page: 1, size: 1 }).pipe(catchError(() => of(null))),
      onlineHosts: this.hostsService
        .list({ page: 1, size: 1, status: 'online' })
        .pipe(catchError(() => of(null))),
      agents: this.agentsService.list({ page: 1, size: 1 }).pipe(catchError(() => of(null))),
      pendingAgents: this.agentsService
        .list({ page: 1, size: 1, status: 'pending' })
        .pipe(catchError(() => of(null))),
      systemMonitor: this.systemMonitorService.runtime().pipe(catchError(() => of(null))),
    })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.lastUpdated = Date.now();
          this.cdr.markForCheck();
        }),
      )
      .subscribe(({ hosts, onlineHosts, agents, pendingAgents, systemMonitor }) => {
        this.hostTotal = hosts?.total ?? 0;
        this.onlineHostTotal = onlineHosts?.total ?? 0;
        this.agentTotal = agents?.total ?? 0;
        this.pendingAgentTotal = pendingAgents?.total ?? 0;
        this.systemMonitor = systemMonitor;
      });
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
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

  protected firstDisk(): ServerDiskInfo | null {
    return this.systemMonitor?.disk?.[0] ?? null;
  }

  protected diskPercent(item: ServerDiskInfo): number {
    return this.clampPercent(item.usedPercent);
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
}
