export type HostStatus = 'online' | 'offline' | 'disabled';
export type AgentStatus = 'pending' | 'online' | 'offline' | 'disabled';

export interface DockerHost {
  guid: string;
  name: string;
  address?: string;
  description?: string;
  status: HostStatus;
  lastHeartbeatAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface SaveDockerHostPayload {
  name: string;
  address?: string;
  description?: string;
  status?: HostStatus;
}

export interface DockerAgent {
  guid: string;
  hostGuid: string;
  name?: string;
  version?: string;
  dockerVersion?: string;
  os?: string;
  arch?: string;
  status: AgentStatus;
  registeredAt?: number;
  lastHeartbeatAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface AgentTokenResponse {
  hostGuid: string;
  agentGuid: string;
  token: string;
}

export type TaskStatus =
  | 'pending'
  | 'dispatched'
  | 'running'
  | 'success'
  | 'failed'
  | 'timeout'
  | 'cancelled';

export interface DockerTask {
  guid: string;
  hostGuid: string;
  agentGuid?: string;
  approvalGuid?: string;
  type: string;
  status: TaskStatus;
  payload?: string;
  result?: string;
  errorMessage?: string;
  timeoutSeconds?: number;
  startedAt?: number;
  finishedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface DockerTaskEvent {
  guid: string;
  taskGuid: string;
  status: TaskStatus;
  message?: string;
  data?: string;
  createTime?: number;
  updateTime?: number;
}

export interface DockerContainer {
  guid: string;
  hostGuid: string;
  containerId: string;
  names?: string;
  image?: string;
  imageId?: string;
  command?: string;
  state?: string;
  status?: string;
  ports?: string;
  labels?: string;
  createdAt?: number;
  syncedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface DockerImage {
  guid: string;
  hostGuid: string;
  imageId: string;
  repoTags?: string;
  repoDigests?: string;
  labels?: string;
  size?: number;
  containers?: number;
  createdAt?: number;
  syncedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface ContainerTaskPayload {
  approvalGuid?: string;
  force?: boolean;
  removeVolumes?: boolean;
  timeout?: number;
  operator?: string;
}

export interface PullImagePayload {
  image: string;
  platform?: string;
  registryAuth?: string;
  registryCredentialGuid?: string;
  approvalGuid?: string;
  operator?: string;
}

export interface RegistryCredential {
  guid: string;
  name: string;
  registry: string;
  username?: string;
  email?: string;
  status: 'enabled' | 'disabled';
  description?: string;
  lastUsedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface SaveRegistryCredentialPayload {
  name: string;
  registry: string;
  username: string;
  password?: string;
  email?: string;
  status?: 'enabled' | 'disabled';
  description?: string;
}

export interface DockerLogLine {
  containerId: string;
  stream: string;
  line: string;
  timestamp?: number;
}

export interface DockerLogResult {
  containerId: string;
  lines: DockerLogLine[];
}

export interface HostMetric {
  guid: string;
  hostGuid: string;
  cpuPercent: number;
  cpuCores: number;
  memoryTotal: number;
  memoryUsed: number;
  memoryPercent: number;
  diskTotal: number;
  diskUsed: number;
  diskPercent: number;
  networkRxBytes: number;
  networkTxBytes: number;
  collectedAt: number;
  createTime?: number;
  updateTime?: number;
}

export interface ContainerMetric {
  guid: string;
  hostGuid: string;
  containerId: string;
  name?: string;
  cpuPercent: number;
  memoryUsage: number;
  memoryLimit: number;
  memoryPercent: number;
  networkRxBytes: number;
  networkTxBytes: number;
  blockReadBytes: number;
  blockWriteBytes: number;
  pidsCurrent: number;
  collectedAt: number;
  createTime?: number;
  updateTime?: number;
}

export interface HostOverview {
  host?: DockerHost;
  latestMetric?: HostMetric;
  containerMetrics?: ContainerMetric[];
  containerTotal: number;
  containerRunning: number;
  imageTotal: number;
}

export type DeployConfigType = 'compose';
export type DeployReleaseAction = 'up' | 'down' | 'restart' | 'pull' | 'rollback';

export interface DeployConfig {
  guid: string;
  name: string;
  type: DeployConfigType;
  projectName: string;
  currentVersionGuid?: string;
  description?: string;
  createTime?: number;
  updateTime?: number;
}

export interface DeployConfigVersion {
  guid: string;
  configGuid: string;
  versionNo: number;
  content: string;
  checksum?: string;
  message?: string;
  createdBy?: string;
  createTime?: number;
  updateTime?: number;
}

export interface DeployConfigDetail {
  config?: DeployConfig;
  currentVersion?: DeployConfigVersion;
}

export interface SaveDeployConfigPayload {
  name: string;
  type: DeployConfigType;
  projectName?: string;
  description?: string;
  content?: string;
  message?: string;
  createdBy?: string;
}

export interface CreateDeployConfigVersionPayload {
  content: string;
  message?: string;
  createdBy?: string;
}

export interface DeployTaskPayload {
  hostGuid: string;
  approvalGuid?: string;
  versionGuid?: string;
  content?: string;
  projectName?: string;
  action?: Exclude<DeployReleaseAction, 'rollback'>;
  pull?: boolean;
  removeOrphans?: boolean;
  services?: string[];
  profiles?: string[];
  timeoutSeconds?: number;
  operator?: string;
}

export interface DeployRelease {
  guid: string;
  configGuid: string;
  versionGuid: string;
  hostGuid: string;
  agentGuid?: string;
  taskGuid: string;
  action: DeployReleaseAction;
  projectName: string;
  status: TaskStatus;
  result?: string;
  errorMessage?: string;
  startedAt?: number;
  finishedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface DeployConfigActionResponse {
  task?: DockerTask;
  release?: DeployRelease;
  version?: DeployConfigVersion;
}

export interface DeployTemplate {
  guid: string;
  name: string;
  type: DeployConfigType;
  content: string;
  variables?: string;
  description?: string;
  createTime?: number;
  updateTime?: number;
}

export interface SaveDeployTemplatePayload {
  name: string;
  type: DeployConfigType;
  content: string;
  variables?: Record<string, unknown>;
  description?: string;
}

export interface DeployTemplateRenderResponse {
  templateGuid: string;
  content: string;
  values?: Record<string, unknown>;
}

export interface CreateConfigFromTemplatePayload {
  name?: string;
  projectName?: string;
  description?: string;
  message?: string;
  createdBy?: string;
  values?: Record<string, unknown>;
}

export type OperationApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'used';

export interface OperationPolicy {
  guid: string;
  name: string;
  hostGuid?: string;
  action: string;
  resourceType?: string;
  approvalRequired: boolean;
  enabled: boolean;
  description?: string;
  createTime?: number;
  updateTime?: number;
}

export interface SaveOperationPolicyPayload {
  name: string;
  hostGuid?: string;
  action: string;
  resourceType?: string;
  approvalRequired: boolean;
  enabled?: boolean;
  description?: string;
}

export interface OperationApproval {
  guid: string;
  hostGuid: string;
  action: string;
  resourceType?: string;
  resourceGuid?: string;
  taskGuid?: string;
  status: OperationApprovalStatus;
  requestPayload?: string;
  reason?: string;
  createdBy?: string;
  reviewedBy?: string;
  reviewedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface SaveOperationApprovalPayload {
  hostGuid: string;
  action: string;
  resourceType?: string;
  resourceGuid?: string;
  requestPayload?: Record<string, unknown>;
  reason?: string;
  createdBy?: string;
}

export interface ReviewOperationApprovalPayload {
  reviewedBy?: string;
  reason?: string;
}

export interface OperationAudit {
  guid: string;
  taskGuid: string;
  approvalGuid?: string;
  hostGuid: string;
  agentGuid?: string;
  action: string;
  resourceType?: string;
  resourceGuid?: string;
  status: TaskStatus;
  requestPayload?: string;
  result?: string;
  errorMessage?: string;
  operator?: string;
  clientIp?: string;
  startedAt?: number;
  finishedAt?: number;
  createTime?: number;
  updateTime?: number;
}

export interface AgentUpgradePackage {
  guid: string;
  version: string;
  os?: string;
  arch?: string;
  downloadUrl: string;
  sha256: string;
  signature?: string;
  status: 'enabled' | 'disabled';
  releaseNotes?: string;
  createTime?: number;
  updateTime?: number;
}

export interface SaveAgentUpgradePackagePayload {
  version: string;
  os?: string;
  arch?: string;
  downloadUrl: string;
  sha256: string;
  signature?: string;
  status?: 'enabled' | 'disabled';
  releaseNotes?: string;
}

export interface AgentUpgradePayload {
  packageGuid: string;
  force?: boolean;
  restartDelaySeconds?: number;
  approvalGuid?: string;
  operator?: string;
}

export interface ServiceRuntimeInfo {
  name: string;
  status: string;
  pid: number;
  startedAt: number;
  uptimeSeconds: number;
  workingDir: string;
  executable: string;
  goVersion: string;
  goos: string;
  compiler: string;
  numCpu: number;
  numGoroutine: number;
  allocBytes: number;
  sysBytes: number;
  heapAllocBytes: number;
  heapInuseBytes: number;
  lastGcPauseNano: number;
}

export interface ServerCPUInfo {
  cpus: number[];
  cores: number;
}

export interface ServerRAMInfo {
  usedMb: number;
  usedGb: number;
  totalMb: number;
  totalGb: number;
  usedPercent: number;
}

export interface ServerDiskInfo {
  mountPoint: string;
  usedMb: number;
  usedGb: number;
  totalMb: number;
  totalGb: number;
  usedPercent: number;
}

export interface SystemMonitorInfo {
  service: ServiceRuntimeInfo;
  cpu: ServerCPUInfo;
  ram: ServerRAMInfo;
  disk: ServerDiskInfo[];
  warnings: string[];
  checkedAt: number;
}

export interface MqttMonitorInfo {
  enable: boolean;
  running: boolean;
  host: string;
  port: number;
  address: string;
  handlerCount: number;
  totalMessages: number;
  lastMessageAt: number;
  lastClientId: string;
  lastTopic: string;
  lastPayloadSize: number;
  startedAt: number;
  uptimeSeconds: number;
  warnings: string[];
  checkedAt: number;
}

export interface SystemConfig {
  guid?: string;
  key: string;
  value: string;
}

export interface DockerGatewaySettings {
  mqttEnable: boolean;
  mqttPort: number;
  heartbeatTimeoutMinutes: number;
  taskPollCron: string;
  artifactOutputDir: string;
}
