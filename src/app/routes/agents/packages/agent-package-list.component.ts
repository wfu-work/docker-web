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
import { AgentUpgradePackage, DockerAgent } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { GovernanceService } from '../../governance/governance.service';
import { AgentsService } from '../agents.service';

@Component({
  selector: 'app-agent-package-list',
  templateUrl: './agent-package-list.component.html',
  styleUrls: ['./agent-package-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class AgentPackageListComponent implements OnInit {
  private readonly service = inject(GovernanceService);
  private readonly agentsService = inject(AgentsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected data: AgentUpgradePackage[] = [];
  protected agents: DockerAgent[] = [];
  protected total = 0;
  protected loading = false;
  protected agentLoading = false;
  protected saving = false;
  protected upgradeSaving = false;
  protected editorVisible = false;
  protected detailVisible = false;
  protected upgradeVisible = false;
  protected editing: AgentUpgradePackage | null = null;
  protected detail: AgentUpgradePackage | null = null;
  protected activePackage: AgentUpgradePackage | null = null;

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    status: '',
    os: '',
    arch: '',
  };

  protected readonly form = this.fb.group({
    version: ['', [Validators.required, Validators.maxLength(80)]],
    os: [''],
    arch: [''],
    downloadUrl: ['', [Validators.required, Validators.maxLength(1000)]],
    sha256: ['', [Validators.required, Validators.pattern(/^[0-9a-fA-F]{64}$/)]],
    signature: [''],
    status: ['enabled' as 'enabled' | 'disabled'],
    releaseNotes: [''],
  });

  protected readonly upgradeForm = this.fb.group({
    agentGuid: ['', [Validators.required]],
    force: [false],
    restartDelaySeconds: [3],
    approvalGuid: [''],
    operator: [''],
  });

  protected readonly columns: Array<STColumn<AgentUpgradePackage>> = [
    { title: '版本', index: 'version', render: 'versionRender', width: 200 },
    { title: '平台', render: 'platformRender', width: 130 },
    { title: '下载地址', index: 'downloadUrl', render: 'urlRender' },
    { title: '状态', index: 'status', render: 'statusRender', width: 100 },
    { title: '更新时间', index: 'updateTime', render: 'timeRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 240 },
  ];

  ngOnInit(): void {
    this.getData();
    this.loadAgents();
  }

  protected get editorTitle(): string {
    return this.editing ? '编辑升级包' : '新建升级包';
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .upgradePackages(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '升级包加载失败'),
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
    this.q.os = '';
    this.q.arch = '';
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
      version: '',
      os: '',
      arch: '',
      downloadUrl: '',
      sha256: '',
      signature: '',
      status: 'enabled',
      releaseNotes: '',
    });
    this.editorVisible = true;
  }

  protected openEdit(item: AgentUpgradePackage): void {
    this.editing = item;
    this.form.reset({
      version: item.version || '',
      os: item.os || '',
      arch: item.arch || '',
      downloadUrl: item.downloadUrl || '',
      sha256: item.sha256 || '',
      signature: item.signature || '',
      status: item.status || 'enabled',
      releaseNotes: item.releaseNotes || '',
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
    this.saving = true;
    this.service
      .saveUpgradePackage(
        {
          version: value.version.trim(),
          os: value.os.trim(),
          arch: value.arch.trim(),
          downloadUrl: value.downloadUrl.trim(),
          sha256: value.sha256.trim().toLowerCase(),
          signature: value.signature.trim(),
          status: value.status,
          releaseNotes: value.releaseNotes.trim(),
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
          this.message.success(this.editing ? '升级包已更新' : '升级包已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存升级包失败'),
      });
  }

  protected openDetail(item: AgentUpgradePackage): void {
    this.detail = item;
    this.detailVisible = true;
    this.service.upgradePackage(item.guid).subscribe({
      next: (res) => {
        this.detail = res;
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '升级包详情加载失败'),
    });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected remove(item: AgentUpgradePackage): void {
    this.modal.confirm({
      nzTitle: '删除升级包',
      nzContent: `确定删除 Agent 升级包「${item.version}」吗？`,
      nzOkDanger: true,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOnOk: () =>
        this.service.deleteUpgradePackage(item.guid).subscribe({
          next: () => {
            this.message.success('升级包已删除');
            this.getData();
          },
          error: (err) => this.message.error(err?.msg || err?.message || '删除升级包失败'),
        }),
    });
  }

  protected openUpgrade(item: AgentUpgradePackage): void {
    this.activePackage = item;
    this.upgradeForm.reset({
      agentGuid: '',
      force: false,
      restartDelaySeconds: 3,
      approvalGuid: '',
      operator: '',
    });
    this.upgradeVisible = true;
  }

  protected closeUpgrade(): void {
    if (this.upgradeSaving) return;
    this.upgradeVisible = false;
  }

  protected submitUpgrade(): void {
    if (!this.activePackage) return;
    if (this.upgradeForm.invalid) {
      this.markDirty(this.upgradeForm.controls);
      return;
    }
    const value = this.upgradeForm.getRawValue();
    const agent = this.agents.find((item) => item.guid === value.agentGuid);
    this.modal.confirm({
      nzTitle: '创建 Agent 升级任务',
      nzContent: `确定将 Agent「${agent?.name || value.agentGuid}」升级到 ${this.activePackage.version} 吗？`,
      nzOkText: '创建任务',
      nzCancelText: '取消',
      nzOnOk: () => this.createUpgradeTask(),
    });
  }

  protected statusText(status?: string): string {
    return status === 'disabled' ? '禁用' : '启用';
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected short(value?: string, length = 12): string {
    return value ? value.slice(0, length) : '-';
  }

  private createUpgradeTask(): void {
    if (!this.activePackage) return;
    const value = this.upgradeForm.getRawValue();
    this.upgradeSaving = true;
    this.service
      .upgradeAgent(value.agentGuid, {
        packageGuid: this.activePackage.guid,
        force: value.force,
        restartDelaySeconds: Number(value.restartDelaySeconds || 3),
        approvalGuid: value.approvalGuid.trim(),
        operator: value.operator.trim(),
      })
      .pipe(
        finalize(() => {
          this.upgradeSaving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => {
          this.upgradeVisible = false;
          this.modal.confirm({
            nzTitle: '升级任务已创建',
            nzContent: `任务 GUID：${task.guid}`,
            nzOkText: '查看任务',
            nzCancelText: '留在当前页',
            nzOnOk: () =>
              this.router.navigate(['/tasks/list'], { queryParams: { keyword: task.guid } }),
          });
        },
        error: (err) => this.message.error(err?.msg || err?.message || '创建升级任务失败'),
      });
  }

  private loadAgents(): void {
    this.agentLoading = true;
    this.agentsService
      .list({ page: 1, size: 200 })
      .pipe(
        finalize(() => {
          this.agentLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.agents = res.data ?? [];
        },
        error: (err) => this.message.error(err?.msg || err?.message || 'Agent 列表加载失败'),
      });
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
