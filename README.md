# Docker Gateway Web

`docker-web` 是 Docker Gateway 的前端工程。当前代码从其他 Angular/ng-alain 项目迁移而来，已经具备基础布局、登录页、菜单、主题、表格、图表、表单和 HTTP 拦截器等壳能力；业务模块需要逐步改造成 Docker 远程管理控制台。

后端工程位于 `../docker-go`，项目目标是通过 Server + Agent 的方式统一管理多台远程 Docker 主机，支持主机/Agent 管理、容器和镜像操作、日志查看、指标监控、Compose/YAML 发布、任务审计与操作审批。

## 技术栈

- Angular 21
- ng-alain 21
- ng-zorro-antd 21
- @delon/auth / @delon/theme / @delon/abc / @delon/form
- ECharts 6
- Less
- Vitest / Angular unit-test runner

## 本地启动

安装依赖：

```bash
pnpm install
```

启动开发服务：

```bash
pnpm start
```

常用命令：

```bash
pnpm run build          # 生产构建
pnpm run watch          # 开发构建监听
pnpm run lint           # TypeScript + Less lint
pnpm run test           # 单元测试
pnpm run test-coverage  # 覆盖率测试
```

开发环境接口前缀为 `/dev`，见 `src/environments/environment.ts`。`proxy.conf.js` 会把 `/dev/` 转发到 `http://127.0.0.1:8765/api/`。生产环境接口前缀为 `/api`，见 `src/environments/environment.prod.ts`。

## 当前迁移状态

当前前端壳已经存在：

- `src/app/layout`：基础布局、侧边栏、头部、主题外观入口。
- `src/app/routes/passport`：登录、注册、锁屏、回调页。
- `src/app/routes/dashboard`：工作台页面骨架。
- `src/app/routes/devices`：原项目设备列表、编辑、分布页面。
- `src/app/routes/system`：原项目运行监控、MQTT 监控、设置、账号页面。
- `src/app/shared`：通用组件、管道、类型、图表、上传、样式模块。
- `src/app/core/net`：统一 API 前缀、Token、响应解包和错误处理。

需要优先清理或替换：

- 菜单和标题需要统一为 Docker Gateway 语境。
- 主路由引用了部分待落地模块，但当前目录中还没有对应页面。
- 设备服务等仍是原业务模型，需要逐步改为 Docker Gateway 类型。
- README、菜单、路由和页面需要统一到 Docker Gateway 的模块模型。

## 前端模块规划

建议按“控制台概览 -> 主机/Agent -> Docker 资源 -> 部署发布 -> 任务/日志/监控 -> 系统治理”的顺序改造。第一阶段先保证能跑通主机注册、Agent 在线、容器/镜像操作、任务事件查看这条最小闭环。

| 一级模块 | 建议路由 | 页面 | 主要能力 | 后端接口 |
| --- | --- | --- | --- | --- |
| 工作台 | `/dashboard` | 总览 | 主机在线数、Agent 在线数、运行容器数、失败任务、最近操作、告警概览 | `GET /hosts/:guid/overview`、`GET /tasks/list` |
| 主机管理 | `/hosts` | 主机列表、主机详情、Agent Token | 主机 CRUD、生成 Agent Token、查看 Agent 状态和 Docker 基础信息 | `GET /hosts/list`、`POST /hosts`、`PUT /hosts/:guid`、`POST /hosts/:guid/agent-token` |
| Agent 管理 | `/agents` | Agent 列表、Agent 详情、升级包 | 注册状态、心跳、版本、升级任务 | `GET /agents/list`、`GET /agents/:guid`、`POST /agents/:guid/upgrade`、`GET /agent-upgrade-packages/list` |
| 容器管理 | `/hosts/:guid/containers` | 容器列表、容器详情、容器操作 | 同步容器、启动、停止、重启、删除、跳转日志 | `GET /hosts/:guid/containers`、`POST /hosts/:guid/containers/sync`、`POST /hosts/:guid/containers/:containerId/start` |
| 镜像管理 | `/hosts/:guid/images` | 镜像列表、拉取镜像 | 同步镜像、拉取镜像、查看镜像元数据 | `GET /hosts/:guid/images`、`POST /hosts/:guid/images/sync`、`POST /hosts/:guid/images/pull` |
| 日志中心 | `/logs` | 容器日志、实时日志 | 最近 N 行日志、WebSocket 实时订阅、停止订阅 | `GET /hosts/:guid/containers/:containerId/logs`、`GET /ws/hosts/:guid/containers/:containerId/logs` |
| 监控中心 | `/monitor` | 主机指标、容器指标 | CPU、内存、磁盘、容器资源、同步指标 | `GET /hosts/:guid/metrics`、`GET /hosts/:guid/metrics/containers`、`POST /hosts/:guid/metrics/sync` |
| 任务中心 | `/tasks` | 任务列表、任务详情、事件流 | 创建任务、取消任务、查看事件、失败原因 | `GET /tasks/list`、`GET /tasks/:guid`、`GET /tasks/:guid/events`、`POST /tasks/:guid/cancel` |
| 部署配置 | `/deploy/configs` | YAML/Compose 配置、版本 | 配置 CRUD、版本管理、校验、发布、回滚 | `GET /deploy-configs/list`、`POST /deploy-configs/:guid/versions`、`POST /deploy-configs/:guid/validate`、`POST /deploy-configs/:guid/deploy` |
| 部署模板 | `/deploy/templates` | 模板列表、模板渲染 | 模板 CRUD、参数渲染、生成部署配置 | `GET /deploy-templates/list`、`POST /deploy-templates/:guid/render`、`POST /deploy-templates/:guid/create-config` |
| 镜像仓库 | `/registries` | 仓库凭据 | Registry 凭据 CRUD、敏感字段脱敏展示 | `GET /registry-credentials/list`、`POST /registry-credentials` |
| 操作治理 | `/operations` | 审批策略、审批单、审计日志 | 风险操作审批、审批流转、操作审计 | `GET /operation-policies/list`、`GET /operation-approvals/list`、`GET /operation-audits/list` |
| 系统设置 | `/settings` | 运行参数 | Agent 超时、指标保留、部署工作区等运行时配置 | `GET /settings/list`、`POST /settings` |

## 推荐目录结构

业务模块建议从 `src/app/routes` 下重新拆分：

```text
src/app/routes/
  dashboard/
  hosts/
    list/
    detail/
    token/
    hosts.service.ts
    routes.ts
  agents/
    list/
    detail/
    upgrade/
    agents.service.ts
    routes.ts
  docker/
    containers/
    images/
    docker.service.ts
    routes.ts
  logs/
    container-logs/
    logs.service.ts
    routes.ts
  monitor/
    host-metrics/
    container-metrics/
    monitor.service.ts
    routes.ts
  tasks/
    list/
    detail/
    tasks.service.ts
    routes.ts
  deploy/
    configs/
    templates/
    releases/
    deploy.service.ts
    routes.ts
  registries/
  operations/
  settings/
```

共享能力建议放到：

```text
src/app/shared/
  components/
    status-tag/
    confirm-action/
    yaml-editor/
    log-viewer/
    metric-card/
  pipes/
    task-status.pipe.ts
    bytes-size.pipe.ts
    duration.pipe.ts
  types/
    docker-gateway.ts
    page.ts
```

## 路由和菜单建议

主菜单建议调整为：

- 工作台：`/dashboard`
- 资源管理：主机管理、Agent 管理、容器管理、镜像管理
- 运维中心：日志中心、监控中心、任务中心
- 部署发布：部署配置、部署模板、发布记录、镜像仓库
- 系统设置：操作审批、审计日志、高级设置、个人中心

当前 `src/app/layout/basic/widgets/menus.ts` 可以先替换菜单文案和链接，再逐个补齐对应 route module。未实现页面可以先落空状态页，避免菜单点击进入 404。

## 接口约定

前端服务层只写业务路径，例如：

```ts
this.http.get('/hosts/list');
```

`defaultInterceptor` 会根据环境自动拼接：

- 开发：`/dev/hosts/list`
- 生产：`/api/hosts/list`

后端标准响应会被拦截器解包，页面组件默认拿到 `data` 字段。若接口需要读取完整响应或二进制文件，应通过 `@delon/theme` 的 `RAW_BODY`、`IGNORE_BASE_URL` 等 HttpContext 配置显式声明。

## 改造里程碑

### M1：前端壳改名和导航对齐

- 替换系统名称、Logo 文案、菜单和页面标题。
- 删除或隔离原业务路由。
- 新增 Docker Gateway 类型文件和基础 page 类型。
- 保留 layout、passport、shared、core/net 等可复用能力。

### M2：主机与 Agent 闭环

- 实现主机列表、创建/编辑、详情页。
- 实现 Agent 列表、详情页。
- 支持生成并展示 Agent Token。
- 首页展示主机和 Agent 在线状态。

### M3：Docker 资源操作

- 实现容器列表、镜像列表。
- 接入同步容器、同步镜像。
- 接入容器启动、停止、重启、删除。
- 接入镜像拉取，并跳转任务详情查看执行进度。

### M4：任务、日志、监控

- 实现任务列表、任务详情、任务事件时间线。
- 实现容器最近日志和 WebSocket 实时日志。
- 实现主机指标、容器指标和概览卡片。

### M5：部署发布

- 实现 YAML/Compose 配置 CRUD。
- 接入配置版本、校验、发布、回滚。
- 实现部署模板渲染和生成配置。
- 实现发布记录列表和详情。

### M6：系统治理

- 实现镜像仓库凭据管理。
- 实现审批策略、审批单和审计日志。
- 实现 Agent 升级包管理和升级任务。
- 补齐权限、按钮级禁用和高风险操作确认。

## 页面实现约定

- 列表页优先使用 `@delon/abc/st`，统一分页、搜索、批量操作和空状态。
- 表单页优先使用 ng-zorro 表单组件，复杂动态表单可使用 `@delon/form`。
- 高风险操作必须使用确认弹窗，并在成功后刷新列表或任务详情。
- 远程操作类接口不直接假设成功完成，应跳转或提示查看任务中心。
- 状态展示统一使用状态标签组件，避免每个页面重复写颜色和文案。
- 日志流组件需要支持连接中、已断开、重连失败、手动停止和复制文本。
- YAML 编辑建议封装为共享组件，后续可接入 Monaco Editor。

## 与后端联调注意事项

- 本地后端默认端口以 `docker-go/config.yaml` 的 `system.addr` 为准；当前配置是 `8765`，已与 `proxy.conf.js` 对齐。如 Agent 启动参数或旧文档中仍出现 `8888`，需要同步改成实际端口。
- Agent WebSocket 路径为 `GET /api/agent/ws?token=xxx`，浏览器侧主要使用容器日志 WebSocket，不直接连接 Agent。
- 修改类接口会写入后端 ApiLogger，前端应在操作前展示明确对象名称。
- 任务型接口返回后，前端应轮询任务详情或跳转任务中心，而不是只显示“操作成功”。
- 敏感信息如 Token、Registry 密码只展示一次或脱敏展示。
