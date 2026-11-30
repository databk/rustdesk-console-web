import { afterEach, expect, jest, test } from '@jest/globals';
import { message } from 'antd';
import { removeToken } from '@/utils/auth';
import { beginUpdateDowntime } from '@/utils/updateDowntime';

jest.mock('@umijs/max', () => ({
  getIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) =>
      defaultMessage,
  }),
  history: { push: jest.fn(), location: { pathname: '/devices' } },
}));
jest.mock('antd', () => ({
  message: { error: jest.fn(), warning: jest.fn() },
  notification: { open: jest.fn() },
}));
jest.mock('@/utils/auth', () => ({
  getToken: jest.fn(),
  removeToken: jest.fn(),
  getLoginPath: () => '/user/login',
}));

import { errorConfig, PERMISSIONS_STALE_EVENT } from './requestErrorConfig';

afterEach(() => {
  jest.clearAllMocks();
});

const handle = errorConfig.errorConfig?.errorHandler as (
  error: unknown,
  options: unknown,
) => void;

test('only transient read failures are quiet while an update controller owns downtime', () => {
  const done = beginUpdateDowntime();
  try {
    for (const status of [0, 502, 503, 504]) {
      handle({ response: { status } }, {});
    }
    handle({ response: { status: 503 } }, { method: 'head' });
    handle({ request: {} }, {});
    expect(message.error).not.toHaveBeenCalled();

    handle({ response: { status: 503 }, config: { method: 'post' } }, {});
    handle({ response: { status: 500 } }, {});
    handle({ name: 'BizError', info: { errorMessage: 'Cannot save' } }, {});
    expect(message.error).toHaveBeenCalledTimes(3);

    handle({ response: { status: 401 } }, {});
    expect(removeToken).toHaveBeenCalledTimes(1);
  } finally {
    done();
  }
  handle({ response: { status: 503 } }, {});
  expect(message.error).toHaveBeenCalledTimes(5);
});

test('a 403 requests one permission refresh event without retrying the request', () => {
  const refresh = jest.fn();
  window.addEventListener(PERMISSIONS_STALE_EVENT, refresh);

  handle({ response: { status: 403 } }, {});

  expect(refresh).toHaveBeenCalledTimes(1);
  window.removeEventListener(PERMISSIONS_STALE_EVENT, refresh);
});
