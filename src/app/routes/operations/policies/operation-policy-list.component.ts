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
import { DockerHost, OperationPolicy } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { GovernanceService } from '../../governance/governance.service';
import { HostsService } from '../../hosts/hosts.service';

@Component({
  selector: 'app-operation-policy-list',
  templateUrl: './operation-policy-list.component.html',
  styleUrls: ['./operation-policy-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class OperationPolicyListComponent implements OnInit {
  private readonly service = inject(GovernanceService);
  private readonly hostsService = inject(HostsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: OperationPolicy[] = [];
  protected total = 0;
  protected loading = false;
  protected hostLoading = false;
  protected saving = false;
  protected editorVisible = false;
  protected editing: OperationPolicy | null = null;

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
  };

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    hostGuid: [''],
    action: ['', [Validators.required]],
    resourceType: [''],
    approvalRequired: [true],
    enabled: [true],
    description: ['', [Validators.maxLength(1000)]],
  });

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

  protected readonly columns: Array<STColumn<OperationPolicy>> = [
    { title: '策略', index: 'name', render: 'nameRender', width: 220 },
    { title: '动作', index: 'action', render: 'actionRender', width: 170 },
    { title: '主机', index: 'hostGuid', render: 'hostRender', width: 150 },
    { title: '资源', index: 'resourceType', render: 'resourceRender', width: 110 },
    { title: '审批', index: 'approvalRequired', render: 'approvalRender', width: 90 },
    { title: '启用', index: 'enabled', render: 'enabledRender', width: 90 },
    { title: '更新时间', index: 'updateTime', render: 'timeRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 160 },
  ];

  ngOnInit(): void {
    this.getData();
    this.loadHosts();
  }

  protected get editorTitle(): string {
    return this.editing ? '编辑审批策略' : '新建审批策略';
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .policies(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '审批策略加载失败'),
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
    this.editing = null;
    this.form.reset({
      name: '',
      hostGuid: '',
      action: '',
      resourceType: '',
      approvalRequired: true,
      enabled: true,
      description: '',
    });
    this.editorVisible = true;
  }

  protected openEdit(item: OperationPolicy): void {
    this.editing = item;
    this.form.reset({
      name: item.name || '',
      hostGuid: item.hostGuid || '',
      action: item.action || '',
      resourceType: item.resourceType || '',
      approvalRequired: item.approvalRequired,
      enabled: item.enabled,
      description: item.description || '',
    });
    this.editorVisible = true;
  }

  protected closeEditor(): void {
    if (this.saving) return;
    this.editorVisible = false;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.markDirty();
      return;
    }
    const value = this.form.getRawValue();
    this.saving = true;
    this.service
      .savePolicy(
        {
          name: value.name.trim(),
          hostGuid: value.hostGuid,
          action: value.action,
          resourceType: value.resourceType,
          approvalRequired: value.approvalRequired,
          enabled: value.enabled,
          description: value.description.trim(),
        },
        this.editing?.guid,
      )
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editing ? '审批策略已更新' : '审批策略已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存审批策略失败'),
      });
  }

  protected remove(item: OperationPolicy): void {
    this.modal.confirm({
      nzTitle: '删除审批策略',
      nzContent: `确定删除策略「${item.name}」吗？相关高风险操作将不再按该策略审批。`,
      nzOkDanger: true,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOnOk: () =>
        this.service.deletePolicy(item.guid).subscribe({
          next: () => {
            this.message.success('审批策略已删除');
            this.getData();
          },
          error: (err) => this.message.error(err?.msg || err?.message || '删除审批策略失败'),
        }),
    });
  }

  protected actionText(value?: string): string {
    return this.actionOptions.find((item) => item.value === value)?.label || value || '-';
  }

  protected resourceText(value?: string): string {
    return this.resourceTypeOptions.find((item) => item.value === value)?.label || value || '不限';
  }

  protected hostText(value?: string): string {
    if (!value) return '全局';
    const host = this.hosts.find((item) => item.guid === value);
    return host?.name || value.slice(0, 12);
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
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

  private markDirty(): void {
    Object.values(this.form.controls).forEach((control) => {
      control.markAsDirty();
      control.updateValueAndValidity();
    });
  }
}
