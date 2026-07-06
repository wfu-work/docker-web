import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  AgentTokenResponse,
  DockerHost,
  SaveDockerHostPayload,
} from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface HostQuery extends PageQuery {
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class HostsService {
  private readonly http = inject(HttpClient);

  list(query: HostQuery = {}): Observable<PageResult<DockerHost>> {
    return this.http.get<PageResult<DockerHost>>('/hosts/list', {
      params: this.toParams(query),
    });
  }

  get(guid: string): Observable<DockerHost> {
    return this.http.get<DockerHost>(`/hosts/${guid}`);
  }

  save(payload: SaveDockerHostPayload, guid?: string): Observable<DockerHost> {
    if (guid) {
      return this.http.put<DockerHost>(`/hosts/${guid}`, payload);
    }
    return this.http.post<DockerHost>('/hosts', payload);
  }

  delete(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/hosts/${guid}`);
  }

  generateAgentToken(guid: string): Observable<AgentTokenResponse> {
    return this.http.post<AgentTokenResponse>(`/hosts/${guid}/agent-token`, {});
  }

  private toParams(query: HostQuery): HttpParams {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      params = params.set(key, String(value));
    });
    return params;
  }
}
