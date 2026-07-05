export type GatewayFeatureStatus = 'ready' | 'next' | 'planned';

export interface GatewayFeatureMetric {
  label: string;
  value: string;
  hint: string;
}

export interface GatewayFeatureRecord {
  name: string;
  category: string;
  status: GatewayFeatureStatus;
  route: string;
  api: string;
  next: string;
}

export interface GatewayFeatureDefinition {
  title: string;
  description: string;
  primaryAction: string;
  metrics: GatewayFeatureMetric[];
  records: GatewayFeatureRecord[];
}

const topologyMetrics: GatewayFeatureMetric[] = [
  { label: '页面状态', value: '规划中', hint: '当前保留拓扑入口' },
  { label: '数据来源', value: 'Host / Agent', hint: '后续复用现有主机与 Agent 接口' },
  { label: '组件规范', value: 'ST / SE', hint: '列表和筛选继续使用系统组件' },
];

export const GATEWAY_STATUS_LABELS: Record<GatewayFeatureStatus, string> = {
  ready: '已可用',
  next: '待接接口',
  planned: '规划中',
};

export const HOSTS_TOPOLOGY_FEATURE: GatewayFeatureDefinition = {
  title: '主机拓扑',
  description: '按主机、Agent 和 Docker 资源关系展示部署拓扑。',
  primaryAction: '查看模块',
  metrics: topologyMetrics,
  records: [
    {
      name: '拓扑视图',
      category: '资源管理',
      status: 'planned',
      route: '/hosts/topology',
      api: 'GET /hosts/list',
      next: '接入主机、Agent、容器和部署关系图',
    },
    {
      name: '离线识别',
      category: '资源管理',
      status: 'next',
      route: '/agents/list',
      api: 'GET /agents/list',
      next: '按 Agent 心跳状态高亮离线主机',
    },
  ],
};

export function getGatewayFeatureDefinition(): GatewayFeatureDefinition {
  return HOSTS_TOPOLOGY_FEATURE;
}
