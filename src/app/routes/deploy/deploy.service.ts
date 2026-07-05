import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  CreateConfigFromTemplatePayload,
  CreateDeployConfigVersionPayload,
  DeployConfig,
  DeployConfigActionResponse,
  DeployConfigDetail,
  DeployConfigVersion,
  DeployRelease,
  DeployTaskPayload,
  DeployTemplate,
  DeployTemplateRenderResponse,
  SaveDeployConfigPayload,
  SaveDeployTemplatePayload,
} from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface DeployConfigQuery extends PageQuery {
  type?: string;
}

export interface DeployReleaseQuery extends PageQuery {
  configGuid?: string;
  versionGuid?: string;
  hostGuid?: string;
  taskGuid?: string;
  action?: string;
  status?: string;
  projectName?: string;
}

@Injectable({ providedIn: 'root' })
export class DeployService {
  private readonly http = inject(HttpClient);

  configs(query: DeployConfigQuery = {}): Observable<PageResult<DeployConfig>> {
    return this.http.get<PageResult<DeployConfig>>('/deploy-configs/list', {
      params: this.toParams(query),
    });
  }

  config(guid: string): Observable<DeployConfigDetail> {
    return this.http.get<DeployConfigDetail>(`/deploy-configs/${guid}`);
  }

  saveConfig(payload: SaveDeployConfigPayload, guid?: string): Observable<DeployConfigDetail> {
    if (guid) {
      return this.http.put<DeployConfigDetail>(`/deploy-configs/${guid}`, payload);
    }
    return this.http.post<DeployConfigDetail>('/deploy-configs', payload);
  }

  deleteConfig(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/deploy-configs/${guid}`);
  }

  versions(guid: string, query: PageQuery = {}): Observable<PageResult<DeployConfigVersion>> {
    return this.http.get<PageResult<DeployConfigVersion>>(`/deploy-configs/${guid}/versions`, {
      params: this.toParams(query),
    });
  }

  version(guid: string, versionGuid: string): Observable<DeployConfigVersion> {
    return this.http.get<DeployConfigVersion>(`/deploy-configs/${guid}/versions/${versionGuid}`);
  }

  createVersion(
    guid: string,
    payload: CreateDeployConfigVersionPayload,
  ): Observable<DeployConfigVersion> {
    return this.http.post<DeployConfigVersion>(`/deploy-configs/${guid}/versions`, payload);
  }

  validateConfig(guid: string, payload: DeployTaskPayload): Observable<DeployConfigActionResponse> {
    return this.http.post<DeployConfigActionResponse>(`/deploy-configs/${guid}/validate`, payload);
  }

  deployConfig(guid: string, payload: DeployTaskPayload): Observable<DeployConfigActionResponse> {
    return this.http.post<DeployConfigActionResponse>(`/deploy-configs/${guid}/deploy`, payload);
  }

  rollbackConfig(guid: string, payload: DeployTaskPayload): Observable<DeployConfigActionResponse> {
    return this.http.post<DeployConfigActionResponse>(`/deploy-configs/${guid}/rollback`, payload);
  }

  releases(query: DeployReleaseQuery = {}): Observable<PageResult<DeployRelease>> {
    return this.http.get<PageResult<DeployRelease>>('/deploy-releases/list', {
      params: this.toParams(query),
    });
  }

  release(guid: string): Observable<DeployRelease> {
    return this.http.get<DeployRelease>(`/deploy-releases/${guid}`);
  }

  templates(query: PageQuery = {}): Observable<PageResult<DeployTemplate>> {
    return this.http.get<PageResult<DeployTemplate>>('/deploy-templates/list', {
      params: this.toParams(query),
    });
  }

  template(guid: string): Observable<DeployTemplate> {
    return this.http.get<DeployTemplate>(`/deploy-templates/${guid}`);
  }

  saveTemplate(payload: SaveDeployTemplatePayload, guid?: string): Observable<DeployTemplate> {
    if (guid) {
      return this.http.put<DeployTemplate>(`/deploy-templates/${guid}`, payload);
    }
    return this.http.post<DeployTemplate>('/deploy-templates', payload);
  }

  deleteTemplate(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/deploy-templates/${guid}`);
  }

  renderTemplate(
    guid: string,
    values: Record<string, unknown>,
  ): Observable<DeployTemplateRenderResponse> {
    return this.http.post<DeployTemplateRenderResponse>(`/deploy-templates/${guid}/render`, {
      values,
    });
  }

  createConfigFromTemplate(
    guid: string,
    payload: CreateConfigFromTemplatePayload,
  ): Observable<DeployConfigDetail> {
    return this.http.post<DeployConfigDetail>(`/deploy-templates/${guid}/create-config`, payload);
  }

  private toParams(query: PageQuery): HttpParams {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      params = params.set(key, String(value));
    });
    return params;
  }
}
