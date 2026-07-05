import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import { AgentTokenResponse, DockerHost, HostStatus } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { HostsService } from '../hosts.service';

@Component({
  selector: 'app-host-list',
  templateUrl: './host-list.component.html',
  styleUrls: ['./host-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class HostListComponent implements OnInit {
  private readonly service = inject(HostsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    status: '',
  };

  protected data: DockerHost[] = [];
  protected total = 0;
  protected loading = false;
  protected saving = false;
  protected editorVisible = false;
  protected detailVisible = false;
  protected tokenVisible = false;
  protected tokenLoadingGuid = '';
  protected editingHost: DockerHost | null = null;
  protected detailHost: DockerHost | null = null;
  protected tokenResult: AgentTokenResponse | null = null;

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    address: ['', [Validators.maxLength(255)]],
    status: ['offline' as HostStatus, [Validators.required]],
    description: ['', [Validators.maxLength(500)]],
  });

  protected readonly statusOptions: Array<{ label: string; value: HostStatus }> = [
    { label: '在线', value: 'online' },
    { label: '离线', value: 'offline' },
    { label: '禁用', value: 'disabled' },
  ];

  protected readonly columns: Array<STColumn<DockerHost>> = [
    { title: '主机', index: 'name', render: 'nameRender', width: 220 },
    { title: '地址', index: 'address', render: 'addressRender', width: 220 },
    { title: '状态', index: 'status', render: 'statusRender', width: 96 },
    { title: '最后心跳', index: 'lastHeartbeatAt', render: 'heartbeatRender', width: 170 },
    { title: '备注', index: 'description', render: 'descriptionRender' },
    { title: '操作', render: 'actionsRender', width: 260 },
  ];

  ngOnInit(): void {
    this.getData();
  }

  protected get editorTitle(): string {
    return this.editingHost ? '编辑主机' : '新建主机';
  }

  protected get agentCommand(): string {
    if (!this.tokenResult) return '';
    return [
      'go run ./cmd/nav-docker-agent',
      '-server http://127.0.0.1:8765/api',
      `-agent-guid ${this.tokenResult.agentGuid}`,
      `-token ${this.tokenResult.token}`,
    ].join(' ');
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
        error: (err) => this.message.error(err?.msg || err?.message || '主机列表加载失败'),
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

  protected openCreate(): void {
    this.editingHost = null;
    this.form.reset({
      name: '',
      address: '',
      status: 'offline',
      description: '',
    });
    this.editorVisible = true;
  }

  protected openEdit(item: DockerHost): void {
    this.editingHost = item;
    this.form.reset({
      name: item.name ?? '',
      address: item.address ?? '',
      status: item.status ?? 'offline',
      description: item.description ?? '',
    });
    this.editorVisible = true;
  }

  protected closeEditor(): void {
    if (this.saving) return;
    this.editorVisible = false;
  }

  protected save(): void {
    if (this.form.invalid) {
      Object.values(this.form.controls).forEach((control) => {
        control.markAsDirty();
        control.updateValueAndValidity();
      });
      return;
    }

    const value = this.form.getRawValue();
    this.saving = true;
    this.service
      .save(
        {
          name: value.name.trim(),
          address: value.address.trim(),
          description: value.description.trim(),
          status: value.status,
        },
        this.editingHost?.guid,
      )
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editingHost ? '主机已更新' : '主机已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存主机失败'),
      });
  }

  protected openDetail(item: DockerHost): void {
    this.detailHost = item;
    this.detailVisible = true;
    this.service.get(item.guid).subscribe({
      next: (host) => {
        this.detailHost = host;
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '主机详情加载失败'),
    });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected remove(item: DockerHost): void {
    this.modal.confirm({
      nzTitle: '删除主机',
      nzContent: `确定删除「${item.name}」吗？删除后该主机的 Agent 需要重新注册。`,
      nzOkDanger: true,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOnOk: () =>
        this.service.delete(item.guid).subscribe({
          next: () => {
            this.message.success('主机已删除');
            this.getData();
          },
          error: (err) => this.message.error(err?.msg || err?.message || '删除主机失败'),
        }),
    });
  }

  protected generateToken(item: DockerHost): void {
    this.tokenLoadingGuid = item.guid;
    this.service
      .generateAgentToken(item.guid)
      .pipe(
        finalize(() => {
          this.tokenLoadingGuid = '';
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (token) => {
          this.tokenResult = token;
          this.tokenVisible = true;
          this.message.success('Agent Token 已生成，请及时保存');
        },
        error: (err) => this.message.error(err?.msg || err?.message || '生成 Agent Token 失败'),
      });
  }

  protected closeToken(): void {
    this.tokenVisible = false;
  }

  protected copy(value: string): void {
    if (!value) return;
    const clipboard = globalThis.navigator?.clipboard;
    if (!clipboard) {
      this.message.warning('当前浏览器不支持自动复制，请手动复制');
      return;
    }
    void clipboard
      .writeText(value)
      .then(() => this.message.success('已复制'))
      .catch(() => this.message.error('复制失败，请手动复制'));
  }

  protected statusText(status?: string): string {
    switch (status) {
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
