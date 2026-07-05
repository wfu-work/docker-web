import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';

type ExceptionCode = 403 | 404 | 500;

interface ExceptionView {
  eyebrow: string;
  title: string;
  description: string;
  status: string;
  tone: string;
}

const EXCEPTION_VIEWS: Record<ExceptionCode, ExceptionView> = {
  403: {
    eyebrow: 'ACCESS DENIED',
    title: '访问被网关拦截',
    description: '当前账号没有访问该控制台资源的权限，请切换账号或联系管理员调整授权。',
    status: '策略拒绝',
    tone: 'warning',
  },
  404: {
    eyebrow: 'ROUTE LOST',
    title: '页面没有接入网关',
    description: '你访问的地址不存在，可能是路由已调整、链接失效，或资源已经被移除。',
    status: '路由未命中',
    tone: 'primary',
  },
  500: {
    eyebrow: 'GATEWAY FAULT',
    title: '服务暂时不可用',
    description: '后端服务返回异常，请稍后重试，或前往运行监控查看服务状态。',
    status: '服务异常',
    tone: 'danger',
  },
};

@Component({
  selector: 'app-exception',
  template: `
    <section class="exception-page" [class]="'exception-' + view.tone">
      <div class="exception-shell">
        <div class="visual-panel" aria-hidden="true">
          <div class="gateway-map">
            <svg viewBox="0 0 620 520" role="img">
              <defs>
                <linearGradient id="nodeCore" x1="110" y1="54" x2="514" y2="478">
                  <stop offset="0" stop-color="#38bdf8" />
                  <stop offset=".56" stop-color="var(--nm-primary)" />
                  <stop offset="1" stop-color="#155eef" />
                </linearGradient>
                <linearGradient id="lineAccent" x1="146" y1="420" x2="504" y2="158">
                  <stop offset="0" stop-color="#22c55e" />
                  <stop offset="1" stop-color="#67e8f9" />
                </linearGradient>
                <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow
                    dx="0"
                    dy="18"
                    stdDeviation="22"
                    flood-color="#0f3a8a"
                    flood-opacity=".18"
                  />
                </filter>
              </defs>

              <path
                class="orbit orbit-a"
                d="M82 262c54-134 174-208 300-185 106 19 178 99 188 198"
              />
              <path class="orbit orbit-b" d="M130 299c45-91 138-141 234-122 79 15 131 76 138 151" />
              <path class="route route-muted" d="M108 344 230 280 352 336 496 198" />
              <path class="route route-live" d="M130 392 252 330" />
              <path class="route route-break" d="M360 336 476 224" />

              <g filter="url(#softShadow)">
                <path
                  d="M260 116 398 190c20 11 32 31 32 54v148c0 23-12 43-32 54l-138 74-138-74c-20-11-32-31-32-54V244c0-23 12-43 32-54l138-74Z"
                  fill="url(#nodeCore)"
                />
                <path
                  d="M260 153 368 211c12 7 20 20 20 34v146c0 14-8 27-20 34l-108 58-108-58c-12-7-20-20-20-34V245c0-14 8-27 20-34l108-58Z"
                  fill="#fff"
                  opacity=".1"
                />

                <rect x="168" y="286" width="160" height="48" rx="10" fill="#f8fbff" />
                <rect x="192" y="230" width="138" height="48" rx="10" fill="#eef7ff" />
                <rect x="224" y="174" width="110" height="48" rx="10" fill="#e1f0ff" />
                <path
                  d="M190 310h44M258 310h28M214 254h44M278 254h22M248 198h46"
                  stroke="#155eef"
                  stroke-width="12"
                  stroke-linecap="round"
                />
              </g>

              <circle class="node node-a" cx="108" cy="344" r="22" />
              <circle class="node node-b" cx="252" cy="330" r="26" />
              <circle class="node node-c" cx="496" cy="198" r="30" />
              <path class="break-mark" d="M447 180 493 226M493 180 447 226" />
              <path class="pulse" d="M360 418h110" />
              <path class="pulse short" d="M386 456h66" />
            </svg>
          </div>
        </div>

        <div class="content-panel">
          <span class="eyebrow">{{ view.eyebrow }}</span>
          <div class="code-row">
            <strong>{{ code }}</strong>
            <span>{{ view.status }}</span>
          </div>
          <h1>{{ view.title }}</h1>
          <p>{{ view.description }}</p>

          @if (requestedUrl) {
            <div class="request-path">
              <span>请求路径</span>
              <code>{{ requestedUrl }}</code>
            </div>
          }

          <div class="actions">
            <a nz-button nzType="primary" routerLink="/dashboard">
              <i nz-icon nzType="home"></i>
              返回工作台
            </a>
            <button nz-button type="button" (click)="back()">
              <i nz-icon nzType="rollback"></i>
              返回上一页
            </button>
            @if (code === 500) {
              <a nz-button type="button" routerLink="/system/monitor">
                <i nz-icon nzType="dashboard"></i>
                运行监控
              </a>
            }
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
        color: #1f2a3d;
        background: transparent;
      }

      .exception-page {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        padding: 48px 28px;
      }

      .exception-shell {
        overflow: hidden;
        display: grid;
        grid-template-columns: minmax(320px, 0.96fr) minmax(340px, 0.74fr);
        gap: 36px;
        align-items: center;
        width: min(1120px, 100%);
        padding: 42px;
        border: 0;
        border-radius: 28px;
        background: transparent;
        box-shadow: none;
        backdrop-filter: none;
      }

      .visual-panel {
        min-width: 0;
      }

      .gateway-map {
        display: grid;
        place-items: center;
        min-height: 430px;
        border-radius: 24px;
        background: transparent;
      }

      svg {
        display: block;
        width: min(520px, 100%);
        height: auto;
      }

      .orbit {
        fill: none;
        stroke: #9fb0c4;
        stroke-width: 3;
        stroke-dasharray: 18 18;
        opacity: 0.55;
      }

      .orbit-b {
        opacity: 0.42;
      }

      .route {
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .route-muted {
        stroke: #94a3b8;
        stroke-width: 8;
        stroke-dasharray: 2 18;
        opacity: 0.42;
      }

      .route-live {
        stroke: url(#lineAccent);
        stroke-width: 12;
      }

      .route-break {
        stroke: #94a3b8;
        stroke-width: 10;
        stroke-dasharray: 20 18;
        opacity: 0.62;
      }

      .node {
        fill: #fff;
        stroke: url(#lineAccent);
        stroke-width: 12;
      }

      .node-c {
        stroke: #f97316;
      }

      .break-mark {
        fill: none;
        stroke: #f97316;
        stroke-width: 16;
        stroke-linecap: round;
      }

      .pulse {
        fill: none;
        stroke: rgb(var(--nm-primary-rgb) / 42%);
        stroke-width: 12;
        stroke-linecap: round;
      }

      .pulse.short {
        stroke: rgb(34 197 94 / 46%);
      }

      .content-panel {
        min-width: 0;
      }

      .eyebrow {
        display: inline-flex;
        margin-bottom: 16px;
        padding: 6px 10px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 900;
        letter-spacing: 0.08em;
        color: var(--nm-primary);
        background: rgb(var(--nm-primary-rgb) / 10%);
      }

      .code-row {
        display: flex;
        gap: 14px;
        align-items: baseline;
        margin-bottom: 10px;
      }

      .code-row strong {
        font-size: clamp(72px, 9vw, 122px);
        font-weight: 900;
        line-height: 0.9;
        color: #172033;
      }

      .code-row span {
        font-size: 15px;
        font-weight: 900;
        color: #667085;
      }

      h1 {
        margin: 0 0 14px;
        font-size: clamp(28px, 4vw, 44px);
        font-weight: 900;
        color: #172033;
      }

      p {
        max-width: 460px;
        margin: 0;
        font-size: 16px;
        line-height: 1.8;
        color: #667085;
      }

      .request-path {
        display: grid;
        gap: 8px;
        margin-top: 24px;
        padding: 0;
        border: 0;
        background: transparent;
      }

      .request-path span {
        font-size: 12px;
        font-weight: 800;
        color: #667085;
      }

      .request-path code {
        overflow: hidden;
        display: block;
        border: 0;
        background: transparent;
        font-family:
          SFMono-Regular,
          Consolas,
          Liberation Mono,
          Menlo,
          monospace;
        font-size: 12px;
        color: #344054;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 32px;
      }

      .actions a,
      .actions button {
        display: inline-flex;
        gap: 8px;
        align-items: center;
        min-height: 40px;
        border-radius: 8px;
        font-weight: 800;
      }

      .exception-warning .eyebrow {
        color: #a15c07;
        background: #fff6df;
      }

      .exception-danger .eyebrow {
        color: #b42318;
        background: #fef3f2;
      }

      .exception-warning .node-c,
      .exception-warning .break-mark {
        stroke: #f59e0b;
      }

      .exception-danger .node-c,
      .exception-danger .break-mark {
        stroke: #ef4444;
      }

      :host-context(.nm-theme-dark) {
        color: #f8fafc;
        background: transparent;
      }

      :host-context(.nm-theme-dark) .exception-shell {
        border: 0;
        background: transparent;
        box-shadow: none;
        backdrop-filter: none;
      }

      :host-context(.nm-theme-dark) .gateway-map {
        background: transparent;
      }

      :host-context(.nm-theme-dark) .orbit {
        stroke: #64748b;
      }

      :host-context(.nm-theme-dark) .route-muted,
      :host-context(.nm-theme-dark) .route-break {
        stroke: #64748b;
      }

      :host-context(.nm-theme-dark) .code-row strong,
      :host-context(.nm-theme-dark) h1 {
        color: rgb(248 250 252 / 96%);
      }

      :host-context(.nm-theme-dark) .code-row span,
      :host-context(.nm-theme-dark) p,
      :host-context(.nm-theme-dark) .request-path span {
        color: rgb(226 232 240 / 72%);
      }

      :host-context(.nm-theme-dark) .request-path {
        border: 0;
        background: transparent;
      }

      :host-context(.nm-theme-dark) .request-path code {
        background: transparent;
        color: rgb(248 250 252 / 86%);
      }

      @media (max-width: 900px) {
        .exception-page {
          padding: 24px 16px;
        }

        .exception-shell {
          grid-template-columns: 1fr;
          gap: 20px;
          padding: 24px;
        }

        .gateway-map {
          min-height: 260px;
        }

        svg {
          width: min(360px, 100%);
        }
      }

      @media (max-width: 560px) {
        .exception-shell {
          border-radius: 20px;
          padding: 20px;
        }

        .visual-panel {
          display: none;
        }

        .code-row {
          flex-direction: column;
          gap: 8px;
          align-items: flex-start;
        }

        .actions a,
        .actions button {
          width: 100%;
          justify-content: center;
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NzButtonModule, NzIconModule],
})
export class ExceptionComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);

  protected get code(): ExceptionCode {
    const type = this.route.snapshot.data['type'];
    return type === 403 || type === 500 ? type : 404;
  }

  protected get view(): ExceptionView {
    return EXCEPTION_VIEWS[this.code];
  }

  protected get requestedUrl(): string {
    return this.route.snapshot.queryParamMap.get('url') || '';
  }

  protected back(): void {
    this.location.back();
  }
}
