import { request } from '@umijs/max';

export async function createInitialAdmin(body: API.SetupParams) {
  return request<{ message: string }>('/api/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    data: body,
    skipErrorHandler: true,
  });
}
