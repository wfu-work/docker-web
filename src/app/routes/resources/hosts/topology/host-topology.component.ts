import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { STColumn } from '@delon/abc/st';
import { SHARED_IMPORTS, TitleLabelComponent } from '@shared';

import {
  HOST_TOPOLOGY_STATUS_LABELS,
  HostTopologyDefinition,
  HostTopologyRecord,
  HostTopologyStatus,
  getHostTopologyDefinition,
} from './host-topology.definitions';

@Component({
  selector: 'app-host-topology',
  templateUrl: './host-topology.component.html',
  styleUrls: ['./host-topology.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SHARED_IMPORTS, TitleLabelComponent],
})
export class HostTopologyComponent {
  private readonly router = inject(Router);

  protected readonly config: HostTopologyDefinition = getHostTopologyDefinition();
  protected readonly q = {
    keyword: '',
    status: '',
    category: '',
  };

  protected readonly columns: Array<STColumn<HostTopologyRecord>> = [
    { title: '功能', index: 'name', render: 'nameRender', width: 180 },
    { title: '分组', index: 'category', width: 120 },
    { title: '状态', index: 'status', render: 'statusRender', width: 110 },
    { title: '接口', index: 'api', render: 'apiRender', width: 240 },
    { title: '下一步', index: 'next' },
    { title: '操作', render: 'actionsRender', width: 100 },
  ];

  protected get filteredRows(): HostTopologyRecord[] {
    const keyword = this.q.keyword.trim().toLowerCase();
    return this.config.records.filter((item) => {
      const matchesKeyword =
        !keyword ||
        `${item.name} ${item.category} ${item.status} ${item.route} ${item.api} ${item.next}`
          .toLowerCase()
          .includes(keyword);
      const matchesStatus = !this.q.status || item.status === this.q.status;
      const matchesCategory = !this.q.category || item.category === this.q.category;
      return matchesKeyword && matchesStatus && matchesCategory;
    });
  }

  protected get categories(): string[] {
    return Array.from(new Set(this.config.records.map((item) => item.category)));
  }

  protected get statusOptions(): Array<{ label: string; value: HostTopologyStatus }> {
    return Object.entries(HOST_TOPOLOGY_STATUS_LABELS).map(([value, label]) => ({
      value: value as HostTopologyStatus,
      label,
    }));
  }

  protected statusText(status: HostTopologyStatus): string {
    return HOST_TOPOLOGY_STATUS_LABELS[status];
  }

  protected resetQuery(): void {
    this.q.keyword = '';
    this.q.status = '';
    this.q.category = '';
  }

  protected open(route: string): void {
    this.router.navigateByUrl(route);
  }
}
