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
  DockerImage,
  DockerTask,
  RegistryCredential,
} from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { HostsService } from '../../../resources/hosts/hosts.service';
import { DockerService } from '../docker.service';

@Component({
  selector: 'app-image-list',
  templateUrl: './image-list.component.html',
  styleUrls: ['./image-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class ImageListComponent implements OnInit {
  private readonly dockerService = inject(DockerService);
  private readonly hostsService = inject(HostsService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected hosts: DockerHost[] = [];
  protected credentials: RegistryCredential[] = [];
  protected data: DockerImage[] = [];
  protected total = 0;
  protected loading = false;
  protected hostLoading = false;
  protected credentialLoading = false;
  protected taskLoading = false;
  protected pullVisible = false;
  protected pullSaving = false;
  protected detailVisible = false;
  protected detailImage: DockerImage | null = null;

  protected readonly q = {
    hostGuid: '',
    page: 1,
    size: 10,
    keyword: '',
  };

  protected readonly pullForm = this.fb.group({
    image: ['', [Validators.required]],
    platform: [''],
    registryCredentialGuid: [''],
  });

  protected readonly columns: Array<STColumn<DockerImage>> = [
    { title: '镜像', index: 'repoTags', render: 'nameRender', width: 260 },
    { title: '镜像 ID', index: 'imageId', render: 'idRender', width: 170 },
    { title: '大小', index: 'size', render: 'sizeRender', width: 110 },
    { title: '关联容器', index: 'containers', width: 100 },
    { title: '创建时间', index: 'createdAt', render: 'createdRender', width: 170 },
    { title: '同步时间', index: 'syncedAt', render: 'syncedRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 90 },
  ];

  ngOnInit(): void {
    this.loadHosts();
    this.loadCredentials();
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
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '主机列表加载失败'),
      });
  }

  protected loadCredentials(): void {
    this.credentialLoading = true;
    this.dockerService
      .registryCredentials({ page: 1, size: 200, status: 'enabled' })
      .pipe(
        finalize(() => {
          this.credentialLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.credentials = res.data ?? [];
        },
        error: () => {
          this.credentials = [];
        },
      });
  }

  protected getData(): void {
    if (!this.q.hostGuid) {
      this.data = [];
      this.total = 0;
      this.cdr.markForCheck();
      return;
    }
    this.loading = true;
    this.dockerService
      .images(this.q.hostGuid, this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '镜像列表加载失败'),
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

  protected hostChange(): void {
    this.q.page = 1;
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

  protected sync(): void {
    if (!this.q.hostGuid) return;
    this.taskLoading = true;
    this.dockerService
      .syncImages(this.q.hostGuid)
      .pipe(
        finalize(() => {
          this.taskLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => this.taskCreated(task, '镜像同步任务已创建'),
        error: (err) => this.message.error(err?.msg || err?.message || '创建镜像同步任务失败'),
      });
  }

  protected openPull(): void {
    this.pullForm.reset({
      image: '',
      platform: '',
      registryCredentialGuid: '',
    });
    this.pullVisible = true;
  }

  protected closePull(): void {
    if (this.pullSaving) return;
    this.pullVisible = false;
  }

  protected pull(): void {
    if (!this.q.hostGuid) return;
    if (this.pullForm.invalid) {
      Object.values(this.pullForm.controls).forEach((control) => {
        control.markAsDirty();
        control.updateValueAndValidity();
      });
      return;
    }
    const value = this.pullForm.getRawValue();
    this.pullSaving = true;
    this.dockerService
      .pullImage(this.q.hostGuid, {
        image: value.image.trim(),
        platform: value.platform.trim(),
        registryCredentialGuid: value.registryCredentialGuid,
      })
      .pipe(
        finalize(() => {
          this.pullSaving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (task) => {
          this.pullVisible = false;
          this.taskCreated(task, '镜像拉取任务已创建', true);
        },
        error: (err) => this.message.error(err?.msg || err?.message || '创建镜像拉取任务失败'),
      });
  }

  protected openDetail(item: DockerImage): void {
    this.detailImage = item;
    this.detailVisible = true;
  }

  protected closeDetail(): void {
    this.detailVisible = false;
  }

  protected imageName(item: DockerImage): string {
    return this.parseTextArray(item.repoTags)[0] || this.shortId(item.imageId);
  }

  protected shortId(value?: string): string {
    return value ? value.replace(/^sha256:/, '').slice(0, 12) : '-';
  }

  protected parseTextArray(value?: string): string[] {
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

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  private taskCreated(task: DockerTask, text: string, showTaskEntry = false): void {
    if (showTaskEntry) {
      this.modal.confirm({
        nzTitle: text,
        nzContent: `任务 GUID：${task.guid}`,
        nzOkText: '查看任务',
        nzCancelText: '留在当前页',
        nzOnOk: () =>
          this.router.navigate(['/ops/tasks/list'], {
            queryParams: { keyword: task.guid },
          }),
      });
      return;
    }
    this.message.success(`${text}：${task.guid}`);
  }
}
