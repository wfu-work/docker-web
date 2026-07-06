import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import {
  DockerHost,
  OperationApproval,
  OperationApprovalStatus,
} from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';

import { HostsService } from '../../../resources/hosts/hosts.service';
import { OperationsService } from '../operations.service';

type ReviewMode = 'approve' | 'reject' | 'cancel';

@Component({
  selector: 'app-operation-approval-list',
  templateUrl: './operation-approval-list.component.html',
  styleUrls: ['./operation-approval-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class OperationApprovalListComponent implements OnInit {
  private readonly service = inject(OperationsService);
  private readonly hostsService = inject(HostsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: OperationApproval[] = [];
  protected total = 0;
  protected loading = false;
  protected hostLoading = false;
  protected saving = false;
  protected reviewing = false;
  protected detailLoading = false;
  protected editorVisible = false;
  protected detailVisible = false;
  protected reviewVisible = false;
  protected detail: OperationApproval | null = null;
  protected activeApproval: OperationApproval | null = null;
  protected reviewMode: ReviewMode = 'approve';

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    hostGuid: '',
    status: '',
    action: '',
    resourceType: '',
  };

  protected readonly form = this.fb.group({
    hostGuid: ['', [Validators.required]],
    action: ['', [Validators.required]],
    resourceType: [''],
    resourceGuid: [''],
    requestPayload: ['{}'],
    reason: ['', [Validators.maxLength(1000)]],
    createdBy: ['', [Validators.maxLength(50)]],
  });

  protected readonly reviewForm = this.fb.group({
    reviewedBy: ['', [Validators.maxLength(50)]],
    reason: ['', [Validators.maxLength(1000)]],
  });

  protected readonly statusOptions: Array<{ label: string; value: OperationApprovalStatus | '' }> =
    [
      { label: '全部', value: '' },
      { label: '待审批', value: 'pending' },
      { label: '已批准', value: 'approved' },
      { label: '已拒绝', value: 'rejected' },
      { label: '已取消', value: 'cancelled' },
      { label: '已使用', value: 'used' },
    ];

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

  protected readonly columns: Array<STColumn<OperationApproval>> = [
    { title: '审批单', index: 'guid', render: 'approvalRender', width: 230 },
    { title: '动作', index: 'action', render: 'actionRender', width: 170 },
    { title: '主机', index: 'hostGuid', render: 'hostRender', width: 150 },
    { title: '资源', render: 'resourceRender', width: 170 },
    { title: '状态', index: 'status', render: 'statusRender', width: 110 },
    { title: '申请人', index: 'createdBy', render: 'creatorRender', width: 110 },
    { title: '审核人', index: 'reviewedBy', render: 'reviewerRender', width: 110 },
    { title: '更新时间', index: 'updateTime', render: 'timeRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 250 },
  ];

  ngOnInit(): void {
    this.getData();
    this.loadHosts();
  }

  protected get reviewTitle(): string {
    switch (this.reviewMode) {
      case 'reject':
        return '拒绝审批';
      case 'cancel':
        return '取消审批';
      default:
        return '通过审批';
    }
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .approvals(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '审批单加载失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.getData();
  }

  protected resetQuery(): void {
    this.q.page = 1;
    this.q.keyword = '';
    this.q.hostGuid = '';
    this.q.status = '';
    this.q.action = '';
    this.q.resourceType = '';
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
    this.form.reset({
      hostGuid: '',
      action: '',
      resourceType: '',
      resourceGuid: '',
      requestPayload: '{}',
      reason: '',
      createdBy: '',
    });
    this.editorVisible = true;
  }

  protected closeEditor(): void {
    if (this.saving) return;
    this.editorVisible = false;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.markDirty(this.form.controls);
      return;
    }
    const value = this.form.getRawValue();
    const requestPayload = this.parseRequestPayload(value.requestPayload);
    if (!requestPayload) return;

    this.saving = true;
    this.service
      .createApproval({
        hostGuid: value.hostGuid,
        action: value.action,
        resourceType: value.resourceType,
        resourceGuid: value.resourceGuid.trim(),
        requestPayload,
        reason: value.reason.trim(),
        createdBy: value.createdBy.trim(),
      })
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success('审批单已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '创建审批单失败'),
      });
  }

  protected openDetail(item: OperationApproval): void {
    this.detail = item;
    this.detailVisible = true;
    this.detailLoading = true;
    this.service
      .approval(item.guid)
      .pipe(
        finalize(() => {
          this.detailLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.detail = res;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '审批详情加载失败'),
      });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected openReview(item: OperationApproval, mode: ReviewMode): void {
    if (!this.canReview(item)) return;
    this.activeApproval = item;
    this.reviewMode = mode;
    this.reviewForm.reset({
      reviewedBy: '',
      reason: item.reason || '',
    });
    this.reviewVisible = true;
  }

  protected closeReview(): void {
    if (this.reviewing) return;
    this.reviewVisible = false;
  }

  protected submitReview(): void {
    if (!this.activeApproval) return;
    if (this.reviewForm.invalid) {
      this.markDirty(this.reviewForm.controls);
      return;
    }
    const value = this.reviewForm.getRawValue();
    const payload = {
      reviewedBy: value.reviewedBy.trim(),
      reason: value.reason.trim(),
    };
    const request =
      this.reviewMode === 'reject'
        ? this.service.reject(this.activeApproval.guid, payload)
        : this.reviewMode === 'cancel'
          ? this.service.cancel(this.activeApproval.guid, payload)
          : this.service.approve(this.activeApproval.guid, payload);

    this.reviewing = true;
    request
      .pipe(
        finalize(() => {
          this.reviewing = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.message.success(this.reviewSuccessText());
          this.reviewVisible = false;
          this.detail = this.detail?.guid === res.guid ? res : this.detail;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '审批操作失败'),
      });
  }

  protected canReview(item: OperationApproval): boolean {
    return item.status === 'pending' || item.status === 'approved';
  }

  protected openTask(item: OperationApproval): void {
    if (!item.taskGuid) return;
    this.router.navigate(['/ops/tasks/list'], { queryParams: { keyword: item.taskGuid } });
  }

  protected statusText(status?: string): string {
    switch (status) {
      case 'pending':
        return '待审批';
      case 'approved':
        return '已批准';
      case 'rejected':
        return '已拒绝';
      case 'cancelled':
        return '已取消';
      case 'used':
        return '已使用';
      default:
        return status || '未知';
    }
  }

  protected statusClass(status?: string): string {
    return `status-${status || 'unknown'}`;
  }

  protected actionText(value?: string): string {
    return this.actionOptions.find((item) => item.value === value)?.label || value || '-';
  }

  protected resourceText(value?: string): string {
    return this.resourceTypeOptions.find((item) => item.value === value)?.label || value || '不限';
  }

  protected hostText(value?: string): string {
    if (!value) return '-';
    const host = this.hosts.find((item) => item.guid === value);
    return host?.name || value.slice(0, 12);
  }

  protected short(value?: string, length = 12): string {
    return value ? value.slice(0, length) : '-';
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

  private parseRequestPayload(raw: string): Record<string, unknown> | null {
    const text = raw.trim();
    if (!text) return {};
    try {
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.message.error('请求载荷必须是 JSON 对象');
        return null;
      }
      return parsed as Record<string, unknown>;
    } catch {
      this.message.error('请求载荷不是合法 JSON');
      return null;
    }
  }

  private reviewSuccessText(): string {
    switch (this.reviewMode) {
      case 'reject':
        return '审批单已拒绝';
      case 'cancel':
        return '审批单已取消';
      default:
        return '审批单已通过';
    }
  }

  private markDirty(
    controls: Record<string, { markAsDirty: () => void; updateValueAndValidity: () => void }>,
  ): void {
    Object.values(controls).forEach((control) => {
      control.markAsDirty();
      control.updateValueAndValidity();
    });
  }
}
