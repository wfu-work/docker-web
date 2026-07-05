import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  ContainerMetric,
  DockerTask,
  HostMetric,
  HostOverview,
} from '@shared/types/docker-gateway';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MonitorService {
  private readonly http = inject(HttpClient);

  overview(hostGuid: string): Observable<HostOverview> {
    return this.http.get<HostOverview>(`/hosts/${hostGuid}/overview`);
  }

  hostMetric(hostGuid: string): Observable<HostMetric> {
    return this.http.get<HostMetric>(`/hosts/${hostGuid}/metrics`);
  }

  containerMetrics(hostGuid: string): Observable<ContainerMetric[]> {
    return this.http.get<ContainerMetric[]>(`/hosts/${hostGuid}/metrics/containers`);
  }

  syncMetrics(hostGuid: string): Observable<DockerTask> {
    return this.http.post<DockerTask>(`/hosts/${hostGuid}/metrics/sync`, {});
  }
}
