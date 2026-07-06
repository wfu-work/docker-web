import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  ContainerTaskPayload,
  DockerContainer,
  DockerImage,
  DockerTask,
  PullImagePayload,
  RegistryCredential,
} from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface DockerResourceQuery extends PageQuery {
  keyword?: string;
  content?: string;
}

@Injectable({ providedIn: 'root' })
export class DockerService {
  private readonly http = inject(HttpClient);

  containers(
    hostGuid: string,
    query: DockerResourceQuery = {},
  ): Observable<PageResult<DockerContainer>> {
    return this.http.get<PageResult<DockerContainer>>(`/hosts/${hostGuid}/containers`, {
      params: this.toParams(query),
    });
  }

  images(hostGuid: string, query: DockerResourceQuery = {}): Observable<PageResult<DockerImage>> {
    return this.http.get<PageResult<DockerImage>>(`/hosts/${hostGuid}/images`, {
      params: this.toParams(query),
    });
  }

  syncContainers(hostGuid: string): Observable<DockerTask> {
    return this.http.post<DockerTask>(`/hosts/${hostGuid}/containers/sync`, {});
  }

  syncImages(hostGuid: string): Observable<DockerTask> {
    return this.http.post<DockerTask>(`/hosts/${hostGuid}/images/sync`, {});
  }

  startContainer(hostGuid: string, containerId: string): Observable<DockerTask> {
    return this.http.post<DockerTask>(
      `/hosts/${hostGuid}/containers/${encodeURIComponent(containerId)}/start`,
      {},
    );
  }

  stopContainer(
    hostGuid: string,
    containerId: string,
    payload: ContainerTaskPayload = {},
  ): Observable<DockerTask> {
    return this.http.post<DockerTask>(
      `/hosts/${hostGuid}/containers/${encodeURIComponent(containerId)}/stop`,
      payload,
    );
  }

  restartContainer(
    hostGuid: string,
    containerId: string,
    payload: ContainerTaskPayload = {},
  ): Observable<DockerTask> {
    return this.http.post<DockerTask>(
      `/hosts/${hostGuid}/containers/${encodeURIComponent(containerId)}/restart`,
      payload,
    );
  }

  removeContainer(
    hostGuid: string,
    containerId: string,
    payload: ContainerTaskPayload = {},
  ): Observable<DockerTask> {
    return this.http.delete<DockerTask>(
      `/hosts/${hostGuid}/containers/${encodeURIComponent(containerId)}`,
      {
        body: payload,
      },
    );
  }

  pullImage(hostGuid: string, payload: PullImagePayload): Observable<DockerTask> {
    return this.http.post<DockerTask>(`/hosts/${hostGuid}/images/pull`, payload);
  }

  registryCredentials(query: PageQuery = {}): Observable<PageResult<RegistryCredential>> {
    return this.http.get<PageResult<RegistryCredential>>('/registry-credentials/list', {
      params: this.toParams(query),
    });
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
