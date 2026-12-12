import { request } from '@umijs/max';

export async function getDeviceList(
  params: API.DeviceListParams,
  options?: Record<string, unknown>,
) {
  return request<API.PaginatedResult<API.DeviceItem>>('/api/peers', {
    method: 'GET',
    params,
    ...(options || {}),
  });
}

export async function getAdminDeviceList(
  params: API.AdminDeviceListParams,
  options?: Record<string, unknown>,
) {
  return request<API.PaginatedResult<API.DeviceItem>>('/api/devices', {
    method: 'GET',
    params,
    ...(options || {}),
  });
}

export async function batchUpdateDeviceStatus(params: {
  guids: string[];
  status: 'enabled' | 'disabled';
}) {
  const response = await request<{
    success: boolean;
    data: {
      succeeded: string[];
      failed: Array<{ guid: string; reason: string }>;
      total: number;
      succeededCount: number;
      failedCount: number;
    };
  }>('/api/devices/status', {
    method: 'PATCH',
    data: params,
  });

  const data = response?.data;
  if (
    !response ||
    typeof response !== 'object' ||
    !data ||
    !Array.isArray(data.succeeded) ||
    !Array.isArray(data.failed) ||
    typeof data.total !== 'number' ||
    typeof data.succeededCount !== 'number' ||
    typeof data.failedCount !== 'number'
  ) {
    throw new Error('Invalid batch device status response');
  }
  return data;
}

export type DeviceEnforcementResult = {
  enforced?: boolean;
  reason?: string;
  detail?: string;
};

export type DeleteDeviceResult = {
  message?: string;
  protocolEnforcement?: DeviceEnforcementResult;
  idRelease?: DeviceEnforcementResult;
};

export async function deleteDevice(
  guid: string,
): Promise<DeleteDeviceResult> {
  return request<DeleteDeviceResult>(
    `/api/devices/${encodeURIComponent(guid)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function updateDevice(
  guid: string,
  data: API.UpdateDeviceParams,
) {
  return request(`/api/devices/${encodeURIComponent(guid)}`, {
    method: 'PATCH',
    data,
  });
}

export async function listDeviceTombstones(): Promise<API.DeviceTombstone[]> {
  const response = await request<{ data?: API.DeviceTombstone[] }>(
    '/api/devices/tombstones',
    { method: 'GET' },
  );
  return Array.isArray(response?.data) ? response.data : [];
}

export type RestoreDeviceTombstoneResult = {
  message?: string;
  protocolEnforcement?: {
    enforced?: boolean;
    reason?: string;
    detail?: string;
  };
  idRelease?: {
    enforced?: boolean;
    reason?: string;
    detail?: string;
  };
};

export async function restoreDeviceTombstone(
  uuid: string,
): Promise<RestoreDeviceTombstoneResult> {
  return request<RestoreDeviceTombstoneResult>(
    `/api/devices/tombstones/${encodeURIComponent(uuid)}/restore`,
    { method: 'POST' },
  );
}
