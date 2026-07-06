import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { DockerAgent } from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface AgentQuery extends PageQuery {
  status?: string;
  hostGuid?: string;
}

@Injectable({ providedIn: 'root' })
export class AgentsService {
  private readonly http = inject(HttpClient);

  list(query: AgentQuery = {}): Observable<PageResult<DockerAgent>> {
    return this.http.get<PageResult<DockerAgent>>('/agents/list', {
      params: this.toParams(query),
    });
  }

  get(guid: string): Observable<DockerAgent> {
    return this.http.get<DockerAgent>(`/agents/${guid}`);
  }

  private toParams(query: AgentQuery): HttpParams {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      params = params.set(key, String(value));
    });
    return params;
  }
}
