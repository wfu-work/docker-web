import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { AgentStatus, DockerAgent } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { AgentsService } from '../agents.service';

@Component({
  selector: 'app-agent-list',
  templateUrl: './agent-list.component.html',
  styleUrls: ['./agent-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class AgentListComponent implements OnInit {
  private readonly service = inject(AgentsService);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    status: '',
    hostGuid: '',
  };

  protected data: DockerAgent[] = [];
  protected total = 0;
  protected loading = false;
  protected detailVisible = false;
  protected detailAgent: DockerAgent | null = null;

  protected readonly statusOptions: Array<{ label: string; value: AgentStatus }> = [
    { label: '待注册', value: 'pending' },
    { label: '在线', value: 'online' },
    { label: '离线', value: 'offline' },
    { label: '禁用', value: 'disabled' },
  ];

  protected readonly columns: Array<STColumn<DockerAgent>> = [
    { title: 'Agent', index: 'name', render: 'nameRender', width: 220 },
    { title: '主机 GUID', index: 'hostGuid', render: 'hostRender', width: 220 },
    { title: '状态', index: 'status', render: 'statusRender', width: 100 },
    { title: '版本', index: 'version', render: 'versionRender', width: 180 },
    { title: '平台', render: 'platformRender', width: 140 },
    { title: '最后心跳', index: 'lastHeartbeatAt', render: 'heartbeatRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 96 },
  ];

  ngOnInit(): void {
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
        error: (err) => this.message.error(err?.msg || err?.message || 'Agent 列表加载失败'),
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

  protected openDetail(item: DockerAgent): void {
    this.detailAgent = item;
    this.detailVisible = true;
    this.service.get(item.guid).subscribe({
      next: (agent) => {
        this.detailAgent = agent;
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || 'Agent 详情加载失败'),
    });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected statusText(status?: string): string {
    switch (status) {
      case 'pending':
        return '待注册';
      case 'online':
        return '在线';
      case 'disabled':
        return '禁用';
      case 'offline':
        return '离线';
      default:
        return '未知';
    }
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }
}
