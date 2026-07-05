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
import { RegistryCredential } from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { GovernanceService } from '../../governance/governance.service';

@Component({
  selector: 'app-registry-list',
  templateUrl: './registry-list.component.html',
  styleUrls: ['./registry-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class RegistryListComponent implements OnInit {
  private readonly service = inject(GovernanceService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected data: RegistryCredential[] = [];
  protected total = 0;
  protected loading = false;
  protected saving = false;
  protected editorVisible = false;
  protected detailVisible = false;
  protected editing: RegistryCredential | null = null;
  protected detail: RegistryCredential | null = null;

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
    status: '',
  };

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    registry: ['', [Validators.required, Validators.maxLength(255)]],
    username: ['', [Validators.required, Validators.maxLength(255)]],
    password: [''],
    email: ['', [Validators.maxLength(255)]],
    status: ['enabled' as 'enabled' | 'disabled'],
    description: ['', [Validators.maxLength(1000)]],
  });

  protected readonly columns: Array<STColumn<RegistryCredential>> = [
    { title: '凭据', index: 'name', render: 'nameRender', width: 220 },
    { title: 'Registry', index: 'registry', render: 'registryRender' },
    { title: '用户', index: 'username', width: 150 },
    { title: '状态', index: 'status', render: 'statusRender', width: 100 },
    { title: '最近使用', index: 'lastUsedAt', render: 'usedRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 180 },
  ];

  ngOnInit(): void {
    this.getData();
  }

  protected get editorTitle(): string {
    return this.editing ? '编辑仓库凭据' : '新建仓库凭据';
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .registryCredentials(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '仓库凭据加载失败'),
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
    this.editing = null;
    this.form.reset({
      name: '',
      registry: '',
      username: '',
      password: '',
      email: '',
      status: 'enabled',
      description: '',
    });
    this.editorVisible = true;
  }

  protected openEdit(item: RegistryCredential): void {
    this.editing = item;
    this.form.reset({
      name: item.name || '',
      registry: item.registry || '',
      username: item.username || '',
      password: '',
      email: item.email || '',
      status: item.status || 'enabled',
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
      Object.values(this.form.controls).forEach((control) => {
        control.markAsDirty();
        control.updateValueAndValidity();
      });
      return;
    }
    const value = this.form.getRawValue();
    this.saving = true;
    this.service
      .saveRegistryCredential(
        {
          name: value.name.trim(),
          registry: value.registry.trim(),
          username: value.username.trim(),
          password: value.password,
          email: value.email.trim(),
          status: value.status,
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
          this.message.success(this.editing ? '仓库凭据已更新' : '仓库凭据已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存仓库凭据失败'),
      });
  }

  protected openDetail(item: RegistryCredential): void {
    this.detail = item;
    this.detailVisible = true;
    this.service.registryCredential(item.guid).subscribe({
      next: (res) => {
        this.detail = res;
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '仓库凭据详情加载失败'),
    });
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected remove(item: RegistryCredential): void {
    this.modal.confirm({
      nzTitle: '删除仓库凭据',
      nzContent: `确定删除「${item.name}」吗？镜像拉取任务将无法再使用该凭据。`,
      nzOkDanger: true,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOnOk: () =>
        this.service.deleteRegistryCredential(item.guid).subscribe({
          next: () => {
            this.message.success('仓库凭据已删除');
            this.getData();
          },
          error: (err) => this.message.error(err?.msg || err?.message || '删除仓库凭据失败'),
        }),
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
}
