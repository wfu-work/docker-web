import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  OperationApproval,
  OperationAudit,
  OperationPolicy,
  ReviewOperationApprovalPayload,
  SaveOperationApprovalPayload,
  SaveOperationPolicyPayload,
} from '@shared/types/docker-gateway';
import { PageQuery, PageResult } from '@shared/types/page';
import { Observable } from 'rxjs';

export interface OperationQuery extends PageQuery {
  hostGuid?: string;
  agentGuid?: string;
  action?: string;
  resourceType?: string;
  resourceGuid?: string;
  status?: string;
  taskGuid?: string;
  approvalGuid?: string;
}

@Injectable({ providedIn: 'root' })
export class OperationsService {
  private readonly http = inject(HttpClient);

  policies(query: OperationQuery = {}): Observable<PageResult<OperationPolicy>> {
    return this.http.get<PageResult<OperationPolicy>>('/operation-policies/list', {
      params: this.toParams(query),
    });
  }

  policy(guid: string): Observable<OperationPolicy> {
    return this.http.get<OperationPolicy>(`/operation-policies/${guid}`);
  }

  savePolicy(payload: SaveOperationPolicyPayload, guid?: string): Observable<OperationPolicy> {
    if (guid) {
      return this.http.put<OperationPolicy>(`/operation-policies/${guid}`, payload);
    }
    return this.http.post<OperationPolicy>('/operation-policies', payload);
  }

  deletePolicy(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/operation-policies/${guid}`);
  }

  approvals(query: OperationQuery = {}): Observable<PageResult<OperationApproval>> {
    return this.http.get<PageResult<OperationApproval>>('/operation-approvals/list', {
      params: this.toParams(query),
    });
  }

  approval(guid: string): Observable<OperationApproval> {
    return this.http.get<OperationApproval>(`/operation-approvals/${guid}`);
  }

  createApproval(payload: SaveOperationApprovalPayload): Observable<OperationApproval> {
    return this.http.post<OperationApproval>('/operation-approvals', payload);
  }

  approve(guid: string, payload: ReviewOperationApprovalPayload): Observable<OperationApproval> {
    return this.http.post<OperationApproval>(`/operation-approvals/${guid}/approve`, payload);
  }

  reject(guid: string, payload: ReviewOperationApprovalPayload): Observable<OperationApproval> {
    return this.http.post<OperationApproval>(`/operation-approvals/${guid}/reject`, payload);
  }

  cancel(guid: string, payload: ReviewOperationApprovalPayload): Observable<OperationApproval> {
    return this.http.post<OperationApproval>(`/operation-approvals/${guid}/cancel`, payload);
  }

  audits(query: OperationQuery = {}): Observable<PageResult<OperationAudit>> {
    return this.http.get<PageResult<OperationAudit>>('/operation-audits/list', {
      params: this.toParams(query),
    });
  }

  audit(guid: string): Observable<OperationAudit> {
    return this.http.get<OperationAudit>(`/operation-audits/${guid}`);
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
