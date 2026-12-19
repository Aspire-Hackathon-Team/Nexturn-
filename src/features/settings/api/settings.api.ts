import { apiGet, apiPatch, apiPost, publicApiClient } from '../../../lib/api/client.ts';
import { SETTINGS_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface DemoPreferences {
  simulationEnabled: boolean;
  tickSeconds: number;
}

export const settingsApi = {
  getSnapshot: (signal?: AbortSignal) =>
    apiGet<ApiResponse<Record<string, unknown>>>(
      SETTINGS_ENDPOINTS.STATE_SNAPSHOT,
      { signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  updateDemoPreferences: (updates: Partial<DemoPreferences>) =>
    apiPatch<ApiResponse<DemoPreferences>, Partial<DemoPreferences>>(
      SETTINGS_ENDPOINTS.DEMO_PREFERENCES,
      updates
    ).then((res) => res.data),

  resetDemoData: () =>
    apiPost<ApiResponse<Record<string, unknown>>>(
      SETTINGS_ENDPOINTS.RESET_DEMO_DATA,
      {},
      { meta: { allowAuthRetry: false } }
    ).then((res) => res.data),
};
