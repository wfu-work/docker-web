import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { RegistryCredential, SaveRegistryCredentialPayload } from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RegistriesService {
  private readonly http = inject(HttpClient);

  registryCredentials(query: PageQuery = {}): Observable<PageResult<RegistryCredential>> {
    return this.http.get<PageResult<RegistryCredential>>('/registry-credentials/list', {
      params: this.toParams(query),
    });
  }

  registryCredential(guid: string): Observable<RegistryCredential> {
    return this.http.get<RegistryCredential>(`/registry-credentials/${guid}`);
  }

  saveRegistryCredential(
    payload: SaveRegistryCredentialPayload,
    guid?: string,
  ): Observable<RegistryCredential> {
    if (guid) {
      return this.http.put<RegistryCredential>(`/registry-credentials/${guid}`, payload);
    }
    return this.http.post<RegistryCredential>('/registry-credentials', payload);
  }

  deleteRegistryCredential(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/registry-credentials/${guid}`);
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
