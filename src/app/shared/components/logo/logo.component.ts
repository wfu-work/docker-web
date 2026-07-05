import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'logo',
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1024 1024"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="NAV Docker Gateway logo"
    >
      <defs>
        <linearGradient
          id="dockerGatewayShell"
          x1="196"
          y1="126"
          x2="846"
          y2="880"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stop-color="#38bdf8" />
          <stop offset=".48" stop-color="var(--nm-primary)" />
          <stop offset="1" stop-color="#155eef" />
        </linearGradient>
        <linearGradient
          id="dockerGatewayAccent"
          x1="278"
          y1="696"
          x2="762"
          y2="286"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stop-color="#22c55e" />
          <stop offset=".58" stop-color="#5eead4" />
          <stop offset="1" stop-color="#a7f3d0" />
        </linearGradient>
        <linearGradient
          id="dockerGatewayPanel"
          x1="260"
          y1="302"
          x2="710"
          y2="706"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stop-color="#ffffff" stop-opacity=".98" />
          <stop offset="1" stop-color="#e0f2fe" stop-opacity=".9" />
        </linearGradient>
        <filter
          id="dockerGatewaySoftShadow"
          x="-16%"
          y="-16%"
          width="132%"
          height="132%"
          color-interpolation-filters="sRGB"
        >
          <feDropShadow
            dx="0"
            dy="30"
            stdDeviation="28"
            flood-color="#0f3a8a"
            flood-opacity=".24"
          />
        </filter>
      </defs>

      <g filter="url(#dockerGatewaySoftShadow)">
        <path
          d="M512 92 798 250c39 22 64 63 64 108v308c0 45-25 86-64 108L512 932 226 774c-39-22-64-63-64-108V358c0-45 25-86 64-108L512 92Z"
          fill="url(#dockerGatewayShell)"
        />
        <path
          d="M512 151 746 281c25 14 41 40 41 69v324c0 29-16 55-41 69L512 873 278 743c-25-14-41-40-41-69V350c0-29 16-55 41-69l234-130Z"
          fill="#ffffff"
          fill-opacity=".09"
          stroke="#ffffff"
          stroke-opacity=".22"
          stroke-width="18"
        />
        <path
          d="M328 304c54-54 122-86 196-94 64-7 128 7 184 41"
          fill="none"
          stroke="#ffffff"
          stroke-width="30"
          stroke-linecap="round"
          stroke-opacity=".34"
        />

        <g>
          <rect x="268" y="458" width="320" height="92" rx="18" fill="url(#dockerGatewayPanel)" />
          <rect
            x="314"
            y="354"
            width="276"
            height="92"
            rx="18"
            fill="url(#dockerGatewayPanel)"
            opacity=".94"
          />
          <rect
            x="374"
            y="250"
            width="218"
            height="92"
            rx="18"
            fill="url(#dockerGatewayPanel)"
            opacity=".88"
          />

          <path
            d="M310 504h86M438 504h42M526 504h28"
            stroke="#155eef"
            stroke-width="22"
            stroke-linecap="round"
          />
          <path
            d="M356 400h78M476 400h36M416 296h74"
            stroke="#155eef"
            stroke-width="20"
            stroke-linecap="round"
            opacity=".82"
          />
        </g>

        <path
          d="M612 314h78c52 0 94 42 94 94v198c0 52-42 94-94 94H506c-52 0-94-42-94-94v-48"
          fill="none"
          stroke="url(#dockerGatewayAccent)"
          stroke-width="40"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          d="M688 606 786 704l-98 98"
          fill="none"
          stroke="url(#dockerGatewayAccent)"
          stroke-width="40"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <circle cx="612" cy="314" r="42" fill="#ecfeff" />
        <circle cx="412" cy="606" r="42" fill="#ecfeff" />
        <circle cx="786" cy="704" r="48" fill="#ffffff" />
        <circle cx="612" cy="314" r="15" fill="#0f766e" />
        <circle cx="412" cy="606" r="15" fill="#0f766e" />
        <circle cx="786" cy="704" r="18" fill="#155eef" />
      </g>
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        flex: 0 0 auto;
        aspect-ratio: 1;
      }

      svg {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoComponent {}
