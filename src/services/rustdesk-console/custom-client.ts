import { request } from '@umijs/max';
import type { AxiosResponse } from 'axios';

// Build APIs

export async function getBuildList() {
  return request<API.CustomClientBuild[]>('/api/custom-client/builds', {
    method: 'GET',
    skipErrorHandler: true,
  });
}

export async function submitBuild(data: API.SubmitCustomClientBuildParams) {
  return request<API.SubmitCustomClientBuildResult>(
    '/api/custom-client/builds',
    {
      method: 'POST',
      data,
      skipErrorHandler: true,
    },
  );
}

export async function deleteBuild(uuid: string) {
  return request(`/api/custom-client/builds/${uuid}`, {
    method: 'DELETE',
    skipErrorHandler: true,
  });
}

export async function getBuildFiles(uuid: string) {
  return request<string[]>(`/api/custom-client/builds/${uuid}/files`, {
    method: 'GET',
    skipErrorHandler: true,
  });
}

export async function downloadBuildFile(
  uuid: string,
  filename: string,
): Promise<{ blob: Blob; downloadFilename: string }> {
  const res = await request<AxiosResponse<Blob>>(
    `/api/custom-client/builds/${uuid}/files/${encodeURIComponent(filename)}`,
    {
      method: 'GET',
      responseType: 'blob',
      getResponse: true,
      skipErrorHandler: true,
    },
  );
  const blob = res.data as unknown as Blob;
  const disposition = res.headers?.['content-disposition'] ?? '';
  const downloadFilename = parseContentDispositionFilename(disposition, filename);
  return { blob, downloadFilename };
}

function parseContentDispositionFilename(
  disposition: string,
  fallback: string,
): string {
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return fallback;
    }
  }
  const asciiMatch = disposition.match(/filename="([^"]+)"/i);
  if (asciiMatch) {
    return asciiMatch[1];
  }
  return fallback;
}

export async function getBuildProgress(uuid: string) {
  return request<API.CustomClientBuildProgress>(
    `/api/custom-client/builds/${uuid}/progress`,
    {
      method: 'GET',
      skipErrorHandler: true,
    },
  );
}

// Settings APIs (admin only)

export async function getCustomClientSettings() {
  return request<API.CustomClientSettings>('/api/custom-client/settings', {
    method: 'GET',
    skipErrorHandler: true,
  });
}

export async function updateCustomClientSettings(
  data: API.UpdateCustomClientSettingsParams,
) {
  return request<API.CustomClientSettings>('/api/custom-client/settings', {
    method: 'PUT',
    data,
    skipErrorHandler: true,
  });
}

// Logo APIs (admin only)

export async function getLogoList() {
  return request<string[]>('/api/custom-client/logos', {
    method: 'GET',
    skipErrorHandler: true,
  });
}

export async function uploadLogo(filename: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return request<{ message: string; filename: string }>(
    `/api/custom-client/logos/${encodeURIComponent(filename)}`,
    {
      method: 'POST',
      data: formData,
      skipErrorHandler: true,
    },
  );
}

export async function deleteLogo(filename: string) {
  return request(`/api/custom-client/logos/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    skipErrorHandler: true,
  });
}
