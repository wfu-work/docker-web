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
  DeployConfigDetail,
  DeployTemplate,
  DeployTemplateRenderResponse,
} from '@shared/types/docker-gateway';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { finalize } from 'rxjs';

import { DeployService } from '../deploy.service';

@Component({
  selector: 'app-deploy-template-list',
  templateUrl: './deploy-template-list.component.html',
  styleUrls: ['./deploy-template-list.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class DeployTemplateListComponent implements OnInit {
  private readonly service = inject(DeployService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected data: DeployTemplate[] = [];
  protected total = 0;
  protected loading = false;
  protected saving = false;
  protected renderSaving = false;
  protected createSaving = false;
  protected editorVisible = false;
  protected renderVisible = false;
  protected createVisible = false;
  protected preview: DeployTemplateRenderResponse | null = null;
  protected editingTemplate: DeployTemplate | null = null;
  protected activeTemplate: DeployTemplate | null = null;

  protected readonly q = {
    page: 1,
    size: 10,
    keyword: '',
  };

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(1000)]],
    content: ['', [Validators.required]],
    variables: ['{}', [Validators.required]],
  });

  protected readonly renderForm = this.fb.group({
    values: ['{}', [Validators.required]],
  });

  protected readonly createForm = this.fb.group({
    name: ['', [Validators.maxLength(120)]],
    projectName: ['', [Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(1000)]],
    message: ['由模板生成配置'],
    createdBy: [''],
    values: ['{}', [Validators.required]],
  });

  protected readonly columns: Array<STColumn<DeployTemplate>> = [
    { title: '模板', index: 'name', render: 'nameRender', width: 240 },
    { title: '类型', index: 'type', render: 'typeRender', width: 90 },
    { title: '变量', index: 'variables', render: 'variablesRender', width: 180 },
    { title: '描述', index: 'description', render: 'descriptionRender' },
    { title: '更新时间', index: 'updateTime', render: 'timeRender', width: 170 },
    { title: '操作', render: 'actionsRender', width: 260 },
  ];

  ngOnInit(): void {
    this.getData();
  }

  protected get editorTitle(): string {
    return this.editingTemplate ? '编辑部署模板' : '新建部署模板';
  }

  protected getData(): void {
    this.loading = true;
    this.service
      .templates(this.q)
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
        error: (err) => this.message.error(err?.msg || err?.message || '部署模板加载失败'),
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
    this.editingTemplate = null;
    this.form.reset({
      name: '',
      description: '',
      content: this.defaultTemplateContent(),
      variables: JSON.stringify({ image: 'nginx:latest', port: 8080 }, null, 2),
    });
    this.editorVisible = true;
  }

  protected openEdit(item: DeployTemplate): void {
    this.editingTemplate = item;
    this.editorVisible = true;
    this.form.reset({
      name: item.name || '',
      description: item.description || '',
      content: item.content || '',
      variables: this.jsonText(item.variables || '{}'),
    });
    this.service.template(item.guid).subscribe({
      next: (detail) => {
        this.form.reset({
          name: detail.name || '',
          description: detail.description || '',
          content: detail.content || '',
          variables: this.jsonText(detail.variables || '{}'),
        });
        this.cdr.markForCheck();
      },
      error: (err) => this.message.error(err?.msg || err?.message || '模板详情加载失败'),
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
    const variables = this.parseJsonObject(value.variables, '变量 JSON');
    if (!variables) return;
    this.saving = true;
    this.service
      .saveTemplate(
        {
          name: value.name.trim(),
          type: 'compose',
          content: value.content,
          variables,
          description: value.description.trim(),
        },
        this.editingTemplate?.guid,
      )
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.message.success(this.editingTemplate ? '部署模板已更新' : '部署模板已创建');
          this.editorVisible = false;
          this.getData();
        },
        error: (err) => this.message.error(err?.msg || err?.message || '保存部署模板失败'),
      });
  }

  protected remove(item: DeployTemplate): void {
    this.modal.confirm({
      nzTitle: '删除部署模板',
      nzContent: `确定删除「${item.name}」吗？`,
      nzOkDanger: true,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOnOk: () =>
        this.service.deleteTemplate(item.guid).subscribe({
          next: () => {
            this.message.success('部署模板已删除');
            this.getData();
          },
          error: (err) => this.message.error(err?.msg || err?.message || '删除部署模板失败'),
        }),
    });
  }

  protected openRender(item: DeployTemplate): void {
    this.activeTemplate = item;
    this.preview = null;
    this.renderForm.reset({
      values: this.jsonText(item.variables || '{}'),
    });
    this.renderVisible = true;
  }

  protected closeRender(): void {
    if (this.renderSaving) return;
    this.renderVisible = false;
  }

  protected render(): void {
    if (!this.activeTemplate) return;
    if (this.renderForm.invalid) {
      this.markDirty(this.renderForm.controls);
      return;
    }
    const values = this.parseJsonObject(this.renderForm.getRawValue().values, '渲染值 JSON');
    if (!values) return;
    this.renderSaving = true;
    this.service
      .renderTemplate(this.activeTemplate.guid, values)
      .pipe(
        finalize(() => {
          this.renderSaving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.preview = res;
          this.message.success('模板已渲染');
        },
        error: (err) => this.message.error(err?.msg || err?.message || '渲染模板失败'),
      });
  }

  protected openCreateConfig(item: DeployTemplate): void {
    this.activeTemplate = item;
    this.createForm.reset({
      name: item.name,
      projectName: '',
      description: item.description || '',
      message: '由模板生成配置',
      createdBy: '',
      values: this.jsonText(item.variables || '{}'),
    });
    this.createVisible = true;
  }

  protected closeCreateConfig(): void {
    if (this.createSaving) return;
    this.createVisible = false;
  }

  protected createConfig(): void {
    if (!this.activeTemplate) return;
    if (this.createForm.invalid) {
      this.markDirty(this.createForm.controls);
      return;
    }
    const value = this.createForm.getRawValue();
    const values = this.parseJsonObject(value.values, '变量值 JSON');
    if (!values) return;
    this.createSaving = true;
    this.service
      .createConfigFromTemplate(this.activeTemplate.guid, {
        name: value.name.trim(),
        projectName: value.projectName.trim(),
        description: value.description.trim(),
        message: value.message.trim(),
        createdBy: value.createdBy.trim(),
        values,
      })
      .pipe(
        finalize(() => {
          this.createSaving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (detail) => {
          this.createVisible = false;
          this.configCreated(detail);
        },
        error: (err) => this.message.error(err?.msg || err?.message || '生成部署配置失败'),
      });
  }

  protected variableSummary(value?: string): string {
    const parsed = this.parseJsonText(value || '{}');
    const keys = Object.keys(parsed);
    return keys.length ? keys.join(', ') : '-';
  }

  protected typeText(type?: string): string {
    return type === 'compose' ? 'Compose' : type || '-';
  }

  protected formatTime(value?: number): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('zh-CN', { hour12: false });
  }

  protected shortGuid(value?: string): string {
    return value ? value.slice(0, 12) : '-';
  }

  private configCreated(detail: DeployConfigDetail): void {
    const guid = detail.config?.guid;
    this.modal.confirm({
      nzTitle: '部署配置已生成',
      nzContent: guid ? `配置 GUID：${guid}` : '可以前往部署配置继续发布。',
      nzOkText: '查看配置',
      nzCancelText: '留在当前页',
      nzOnOk: () =>
        this.router.navigate(['/deploy/configs'], { queryParams: guid ? { keyword: guid } : {} }),
    });
  }

  private parseJsonObject(value: string, label: string): Record<string, unknown> | null {
    try {
      const parsed = JSON.parse(value || '{}') as unknown;
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        this.message.error(`${label} 必须是 JSON 对象`);
        return null;
      }
      return parsed as Record<string, unknown>;
    } catch {
      this.message.error(`${label} 格式不正确`);
      return null;
    }
  }

  private parseJsonText(value: string): Record<string, unknown> {
    try {
      const parsed = JSON.parse(value || '{}') as unknown;
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }

  private jsonText(value: string): string {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value || '{}';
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

  private defaultTemplateContent(): string {
    return [
      'services:',
      '  app:',
      '    image: "{{image}}"',
      '    ports:',
      '      - "{{port}}:80"',
      '    restart: unless-stopped',
    ].join('\n');
  }
}
