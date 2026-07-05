import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { DockerTask } from '@shared/types/docker-gateway';
import { Observable } from 'rxjs';

export interface ContainerLogQuery {
  tail?: number | string;
  since?: string;
  until?: string;
  timestamps?: boolean;
  timeoutSeconds?: number;
}

@Injectable({ providedIn: 'root' })
export class LogsService {
  private readonly http = inject(HttpClient);

  recentContainerLogs(
    hostGuid: string,
    containerId: string,
    query: ContainerLogQuery = {},
  ): Observable<DockerTask> {
    return this.http.get<DockerTask>(
      `/hosts/${hostGuid}/containers/${encodeURIComponent(containerId)}/logs`,
      {
        params: this.toParams(query),
      },
    );
  }

  streamContainerLogsUrl(
    hostGuid: string,
    containerId: string,
    query: ContainerLogQuery = {},
  ): string {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const baseUrl = `${protocol}://${window.location.host}/api/ws`;
    const params = this.toParams(query).toString();
    const path = `/hosts/${hostGuid}/containers/${encodeURIComponent(containerId)}/logs`;
    return params ? `${baseUrl}${path}?${params}` : `${baseUrl}${path}`;
  }

  private toParams(query: ContainerLogQuery): HttpParams {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      params = params.set(key, String(value));
    });
    return params;
  }
}
