import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { DockerGatewaySettings, SystemConfig } from '@shared/types/docker-gateway';
import { Observable, map } from 'rxjs';

export const DOCKER_GATEWAY_SETTINGS_KEY = 'docker-gateway-settings';

export const DEFAULT_DOCKER_GATEWAY_SETTINGS: DockerGatewaySettings = {
  mqttEnable: true,
  mqttPort: 1883,
  heartbeatTimeoutMinutes: 10,
  taskPollCron: '0 5 * * * *',
  artifactOutputDir: 'exports/nav-docker',
};

@Injectable({ providedIn: 'root' })
export class SystemSettingsService {
  private readonly http = inject(HttpClient);

  getConfig(): Observable<SystemConfig | null> {
    return this.http.get<SystemConfig | null>('/configs');
  }

  getSettings(): Observable<DockerGatewaySettings> {
    return this.getConfig().pipe(map((config) => this.parseSettings(config)));
  }

  saveSettings(payload: DockerGatewaySettings): Observable<boolean> {
    return this.http.post<boolean>('/configs', {
      key: DOCKER_GATEWAY_SETTINGS_KEY,
      value: JSON.stringify(payload),
    });
  }

  private parseSettings(config: SystemConfig | null): DockerGatewaySettings {
    if (!config?.value) return { ...DEFAULT_DOCKER_GATEWAY_SETTINGS };
    try {
      const value = JSON.parse(config.value) as Partial<DockerGatewaySettings>;
      return {
        ...DEFAULT_DOCKER_GATEWAY_SETTINGS,
        ...value,
      };
    } catch {
      return { ...DEFAULT_DOCKER_GATEWAY_SETTINGS };
    }
  }
}
