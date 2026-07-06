import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  AgentUpgradePackage,
  AgentUpgradePayload,
  DockerTask,
  SaveAgentUpgradePackagePayload,
} from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface AgentUpgradePackageQuery extends PageQuery {
  status?: string;
  os?: string;
  arch?: string;
}

@Injectable({ providedIn: 'root' })
export class AgentPackagesService {
  private readonly http = inject(HttpClient);

  upgradePackages(
    query: AgentUpgradePackageQuery = {},
  ): Observable<PageResult<AgentUpgradePackage>> {
    return this.http.get<PageResult<AgentUpgradePackage>>('/agent-upgrade-packages/list', {
      params: this.toParams(query),
    });
  }

  upgradePackage(guid: string): Observable<AgentUpgradePackage> {
    return this.http.get<AgentUpgradePackage>(`/agent-upgrade-packages/${guid}`);
  }

  saveUpgradePackage(
    payload: SaveAgentUpgradePackagePayload,
    guid?: string,
  ): Observable<AgentUpgradePackage> {
    if (guid) {
      return this.http.put<AgentUpgradePackage>(`/agent-upgrade-packages/${guid}`, payload);
    }
    return this.http.post<AgentUpgradePackage>('/agent-upgrade-packages', payload);
  }

  deleteUpgradePackage(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/agent-upgrade-packages/${guid}`);
  }

  upgradeAgent(agentGuid: string, payload: AgentUpgradePayload): Observable<DockerTask> {
    return this.http.post<DockerTask>(`/agents/${agentGuid}/upgrade`, payload);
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
