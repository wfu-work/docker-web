import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { STChange, STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';
import {
  DeployConfig,
  DeployConfigActionResponse,
  DeployConfigVersion,
  DeployReleaseAction,
  DockerHost,
} from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { HostsService } from '../../resources/hosts/hosts.service';
import { DeployService } from '../deploy.service';

type DeployActionMode = 'validate' | 'deploy' | 'rollback';

@Component({
  selector: 'app-deploy-config-list',
  templateUrl: './deploy-config-list.component.html',
  styleUrls: ['./deploy-config-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class DeployConfigListComponent implements OnInit {
  private readonly service = inject(DeployService);
  private readonly hostsService = inject(HostsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected data: DeployConfig[] = [];
  protected versions: DeployConfigVersion[] = [];
  protected total = 0;
  protected versionTotal = 0;
  protected loading = false;
  protected hostLoading = false;
  protected saving = false;
  protected versionSaving = false;
  protected actionSaving = false;
  protected editorVisible = false;
  protected versionsVisible = false;
  protected versionEditorVisible = false;
  protected actionVisible = false;
  protected detailVisible = false;
  protected versionLoading = false;
  protected editingConfig: DeployConfig | null = null;
  protected activeConfig: DeployConfig | null = null;
  protected detailVersion: DeployConfigVersion | null = null;
  protected actionMode: DeployActionMode = 'deploy';

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    type: '',
  };

  protected readonly versionQ = {
    page: 1,
    size: 5,
  };

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    projectName: ['', [Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(1000)]],
    content: ['', [Validators.required]],
    message: [''],
    createdBy: [''],
  });

  protected readonly versionForm = this.fb.group({
    content: ['', [Validators.required]],
    message: [''],
    createdBy: [''],
  });

  protected readonly actionForm = this.fb.group({
    hostGuid: ['', [Validators.required]],
    versionGuid: ['', [Validators.required]],
    projectName: [''],
    action: ['up' as Exclude<DeployReleaseAction, 'rollback'>],
    pull: [false],
    removeOrphans: [false],
    services: [''],
    profiles: [''],
    timeoutSeconds: [900],
    operator: [''],
  });

  protected readonly columns: Array<STColumn<DeployConfig>> = [
    { title: '配置', index: 'name', render: 'nameRender', width: 240 },
    { title: '项目名', index: 'projectName', render: 'projectRender', width: 180 },
    { title: '类型', index: 'type', render: 'typeRender', width: 90 },
    { title: '当前版本', index: 'currentVersionGuid', render: 'versionRender', width: 150 },
    { title: '描述', index: 'description', render: 'descriptionRender' },
    { title: '更新时间', index: 'updateTime', render: 'timeRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 320 },
  ];

  protected readonly versionColumns: Array<STColumn<DeployConfigVersion>> = [
    { title: '版本', index: 'versionNo', render: 'versionNoRender', width: 120 },
    { title: '说明', index: 'message', render: 'messageRender' },
    { title: '创建人', index: 'createdBy', width: 100 },
    { title: '创建时间', index: 'createTime', render: 'versionTimeRender', width: 170 },
    { title: '操作', render: 'versionActionsRender', width: 100 },
  ];

  protected readonly actionOptions: Array<{
    label: string;
    value: Exclude<DeployReleaseAction, 'rollback'>;
  }> = [
    { label: '启动/更新', value: 'up' },
    { label: '停止', value: 'down' },
    { label: '重启', value: 'restart' },
    { label: '拉取镜像', value: 'pull' },
  ];

  ngOnInit(): void {
    const keyword = this.route.snapshot.queryParamMap.get('keyword');
    if (keyword) {
      this.q.keyword = keyword;
    }
    this.getData();
    this.loadHosts();
  }

  protected get editorTitle(): string {
    return this.editingConfig ? '编辑部署配置' : '新建部署配置';
  }

  protected get actionTitle(): string {
    switch (this.actionMode) {
      case 'validate':
        return '校验配置';
      case 'rollback':
        return '回滚发布';
      default:
        return '执行发布';
    }
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .configs(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '部署配置加载失败'),
      });
  }

  protected search(): void {
    this.q.page = 1;
    this.getData();
  }

  protected resetQuery(): void {
    this.q.page = 1;
    this.q.keyword = '';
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

  protected versionTableChange(event: STChange): void {
    switch (event.type) {
      case 'pi':
      case 'ps':
        this.versionQ.page = event.pi;
        this.versionQ.size = event.ps;
        this.loadVersions();
        break;
      default:
        break;
    }
  }

  protected openCreate(): void {
    this.editingConfig = null;
    this.form.reset({
      name: '',
      projectName: '',
      description: '',
      content: this.defaultComposeContent(),
      message: '初始化配置',
      createdBy: '',
    });
    this.editorVisible = true;
  }

  protected openEdit(item: DeployConfig): void {
    this.editingConfig = item;
    this.form.reset({
      name: item.name || '',
      projectName: item.projectName || '',
      description: item.description || '',
      content: '',
      message: '',
      createdBy: '',
    });
    this.editorVisible = true;
    this.service.config(item.guid).subscribe({
      next: (detail) => {
        this.form.patchValue({
          content: detail.currentVersion?.content || '',
        });
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '配置详情加载失败'),
    });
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
    this.saving = true;
    this.service
      .saveConfig(
        {
          name: value.name.trim(),
          type: 'compose',
          projectName: value.projectName.trim(),
          description: value.description.trim(),
          content: value.content,
          message: value.message.trim(),
          createdBy: value.createdBy.trim(),
        },
        this.editingConfig?.guid,
      )
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editingConfig ? '部署配置已更新' : '部署配置已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存部署配置失败'),
      });
  }

  protected remove(item: DeployConfig): void {
    this.modal.confirm({
      nzTitle: '删除部署配置',
      nzContent: `确定删除「${item.name}」吗？`,
      nzOkDanger: true,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOnOk: () =>
        this.service.deleteConfig(item.guid).subscribe({
          next: () => {
            this.message.success('部署配置已删除');
            this.getData();
          },
          error: (err) => this.message.error(err?.msg || err?.message || '删除部署配置失败'),
        }),
    });
  }

  protected openVersions(item: DeployConfig): void {
    this.activeConfig = item;
    this.versionQ.page = 1;
    this.versions = [];
    this.versionTotal = 0;
    this.versionsVisible = true;
    this.loadVersions();
  }

  protected closeVersions(): void {
    this.versionsVisible = false;
  }

  protected loadVersions(): void {
    if (!this.activeConfig) return;
    this.versionLoading = true;
    this.service
      .versions(this.activeConfig.guid, this.versionQ)
      .pipe(
        finalize(() => {
          this.versionLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.versions = res.data ?? [];
          this.versionTotal = res.total ?? 0;
          this.versionQ.page = res.page || this.versionQ.page;
          this.versionQ.size = res.size || this.versionQ.size;
        },
        error: (err) => this.message.error(err?.msg || err?.message || '版本列表加载失败'),
      });
  }

  protected openVersionCreate(): void {
    if (!this.activeConfig) return;
    this.versionForm.reset({
      content: this.detailVersion?.content || this.defaultComposeContent(),
      message: '',
      createdBy: '',
    });
    this.versionEditorVisible = true;
  }

  protected closeVersionEditor(): void {
    if (this.versionSaving) return;
    this.versionEditorVisible = false;
  }

  protected createVersion(): void {
    if (!this.activeConfig) return;
    if (this.versionForm.invalid) {
      this.markDirty(this.versionForm.controls);
      return;
    }
    const value = this.versionForm.getRawValue();
    this.versionSaving = true;
    this.service
      .createVersion(this.activeConfig.guid, {
        content: value.content,
        message: value.message.trim(),
        createdBy: value.createdBy.trim(),
      })
      .pipe(
        finalize(() => {
          this.versionSaving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success('新版本已创建');
          this.versionEditorVisible = false;
          this.loadVersions();
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '创建版本失败'),
      });
  }

  protected openVersionDetail(item: DeployConfigVersion): void {
    this.detailVersion = item;
    this.detailVisible = true;
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected openAction(mode: DeployActionMode, item: DeployConfig): void {
    this.actionMode = mode;
    this.activeConfig = item;
    this.versions = [];
    this.versionTotal = 0;
    this.actionForm.reset({
      hostGuid: this.hosts[0]?.guid || '',
      versionGuid: item.currentVersionGuid || '',
      projectName: item.projectName || '',
      action: 'up',
      pull: mode === 'deploy',
      removeOrphans: false,
      services: '',
      profiles: '',
      timeoutSeconds: mode === 'validate' ? 120 : 900,
      operator: '',
    });
    this.actionVisible = true;
    this.loadVersionsForAction(item);
  }

  protected closeAction(): void {
    if (this.actionSaving) return;
    this.actionVisible = false;
  }

  protected submitAction(): void {
    if (!this.activeConfig) return;
    if (this.actionForm.invalid) {
      this.markDirty(this.actionForm.controls);
      return;
    }
    const value = this.actionForm.getRawValue();
    const payload = {
      hostGuid: value.hostGuid,
      versionGuid: value.versionGuid,
      projectName: value.projectName.trim(),
      action: value.action,
      pull: value.pull,
      removeOrphans: value.removeOrphans,
      services: this.toStringList(value.services),
      profiles: this.toStringList(value.profiles),
      timeoutSeconds: Number(value.timeoutSeconds || 0),
      operator: value.operator.trim(),
    };
    const request =
      this.actionMode === 'validate'
        ? this.service.validateConfig(this.activeConfig.guid, payload)
        : this.actionMode === 'rollback'
          ? this.service.rollbackConfig(this.activeConfig.guid, payload)
          : this.service.deployConfig(this.activeConfig.guid, payload);
    this.actionSaving = true;
    request
      .pipe(
        finalize(() => {
          this.actionSaving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.actionVisible = false;
          this.taskCreated(res, `${this.actionTitle}任务已创建`);
        },
        error: (err) => this.message.error(err?.msg || err?.message || `${this.actionTitle}失败`),
      });
  }

  protected shortGuid(value?: string): string {
    return value ? value.slice(0, 12) : '-';
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected checksumText(value?: string): string {
    return value ? value.slice(0, 12) : '-';
  }

  protected typeText(type?: string): string {
    return type === 'compose' ? 'Compose' : type || '-';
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

  private loadVersionsForAction(item: DeployConfig): void {
    this.service.versions(item.guid, { page: 1, size: 100 }).subscribe({
      next: (res) => {
        this.versions = res.data ?? [];
        const current = item.currentVersionGuid || this.versions[0]?.guid || '';
        this.actionForm.patchValue({ versionGuid: current });
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '版本列表加载失败'),
    });
  }

  private taskCreated(res: DeployConfigActionResponse, text: string): void {
    const taskGuid = res.task?.guid;
    if (!taskGuid) {
      this.message.success(text);
      return;
    }
    this.modal.confirm({
      nzTitle: text,
      nzContent: `任务 GUID：${taskGuid}`,
      nzOkText: '查看任务',
      nzCancelText: '留在当前页',
      nzOnOk: () =>
        this.router.navigate(['/ops/tasks/list'], {
          queryParams: { keyword: taskGuid },
        }),
    });
  }

  private toStringList(value: string): string[] {
    return value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private markDirty(
    controls: Record<string, { markAsDirty: () => void; updateValueAndValidity: () => void }>,
  ): void {
    Object.values(controls).forEach((control) => {
      control.markAsDirty();
      control.updateValueAndValidity();
    });
  }

  private defaultComposeContent(): string {
    return ['services:', '  app:', '    image: nginx:latest', '    restart: unless-stopped'].join(
      '\n',
    );
  }
}
