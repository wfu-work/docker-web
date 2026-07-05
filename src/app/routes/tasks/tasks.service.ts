import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { DockerTask, DockerTaskEvent } from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface TaskQuery extends PageQuery {
  type?: string;
  status?: string;
  hostGuid?: string;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);

  list(query: TaskQuery = {}): Observable<PageResult<DockerTask>> {
    return this.http.get<PageResult<DockerTask>>('/tasks/list', {
      params: this.toParams(query),
    });
  }

  get(guid: string): Observable<DockerTask> {
    return this.http.get<DockerTask>(`/tasks/${guid}`);
  }

  events(guid: string, query: PageQuery = {}): Observable<PageResult<DockerTaskEvent>> {
    return this.http.get<PageResult<DockerTaskEvent>>(`/tasks/${guid}/events`, {
      params: this.toParams(query),
    });
  }

  cancel(guid: string): Observable<DockerTask> {
    return this.http.post<DockerTask>(`/tasks/${guid}/cancel`, {});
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
