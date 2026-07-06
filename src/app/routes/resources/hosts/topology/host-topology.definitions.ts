export type HostTopologyStatus = 'ready' | 'next' | 'planned';

export interface HostTopologyMetric {
  label: string;
  value: string;
  hint: string;
}

export interface HostTopologyRecord {
  name: string;
  category: string;
  status: HostTopologyStatus;
  route: string;
  api: string;
  next: string;
}

export interface HostTopologyDefinition {
  title: string;
  description: string;
  primaryAction: string;
  metrics: HostTopologyMetric[];
  records: HostTopologyRecord[];
}

const topologyMetrics: HostTopologyMetric[] = [
  { label: '页面状态', value: '规划中', hint: '当前保留拓扑入口' },
  { label: '数据来源', value: 'Host / Agent', hint: '后续复用现有主机与 Agent 接口' },
  { label: '组件规范', value: 'ST / SE', hint: '列表和筛选继续使用系统组件' },
];

export const HOST_TOPOLOGY_STATUS_LABELS: Record<HostTopologyStatus, string> = {
  ready: '已可用',
  next: '待接接口',
  planned: '规划中',
};

export const HOST_TOPOLOGY_DEFINITION: HostTopologyDefinition = {
  title: '主机拓扑',
  description: '按主机、Agent 和 Docker 资源关系展示部署拓扑。',
  primaryAction: '查看模块',
  metrics: topologyMetrics,
  records: [
    {
      name: '拓扑视图',
      category: '资源管理',
      status: 'planned',
      route: '/resources/hosts/topology',
      api: 'GET /hosts/list',
      next: '接入主机、Agent、容器和部署关系图',
    },
    {
      name: '离线识别',
      category: '资源管理',
      status: 'next',
      route: '/resources/agents/list',
      api: 'GET /agents/list',
      next: '按 Agent 心跳状态高亮离线主机',
    },
  ],
};

export function getHostTopologyDefinition(): HostTopologyDefinition {
  return HOST_TOPOLOGY_DEFINITION;
}
