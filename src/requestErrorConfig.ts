import type { RequestOptions } from '@@/plugin-request/request';
import type { RequestConfig } from '@umijs/max';
import { getIntl, history } from '@umijs/max';
import { message, notification } from 'antd';
import { getLoginPath, getToken, removeToken } from '@/utils/auth';
import { isUpdateDowntime } from '@/utils/updateDowntime';

export const PERMISSIONS_STALE_EVENT = 'auth:permissions-stale';

const formatMessage = (
  id: string,
  defaultMessage: string,
  values?: Record<string, string | number>,
) => getIntl().formatMessage({ id, defaultMessage }, values);

enum ErrorShowType {
  SILENT = 0,
  WARN_MESSAGE = 1,
  ERROR_MESSAGE = 2,
  NOTIFICATION = 3,
  REDIRECT = 9,
}

interface ResponseStructure {
  success: boolean;
  data: any;
  errorCode?: number;
  errorMessage?: string;
  showType?: ErrorShowType;
}

export const errorConfig: RequestConfig = {
  errorConfig: {
    errorThrower: (res) => {
      const { success, data, errorCode, errorMessage, showType } =
        res as unknown as ResponseStructure;
      if (!success) {
        const error: any = new Error(errorMessage);
        error.name = 'BizError';
        error.info = { errorCode, errorMessage, showType, data };
        throw error;
      }
    },
    errorHandler: (error: any, opts: any) => {
      if (opts?.skipErrorHandler) throw error;
      // The update dialog already explains a known service restart. Keep auth,
      // business errors and unrelated server failures visible.
      const status = error?.response?.status;
      const method = String(
        opts?.method ?? error?.config?.method ?? 'GET',
      ).toUpperCase();
      if (
        isUpdateDowntime() &&
        ['GET', 'HEAD'].includes(method) &&
        error?.name !== 'BizError' &&
        ([0, 502, 503, 504].includes(status) ||
          (!error?.response && error?.request))
      ) {
        return;
      }
      if (error.name === 'BizError') {
        const errorInfo: ResponseStructure | undefined = error.info;
        if (errorInfo) {
          const { errorMessage, errorCode } = errorInfo;
          switch (errorInfo.showType) {
            case ErrorShowType.SILENT:
              break;
            case ErrorShowType.WARN_MESSAGE:
              message.warning(errorMessage);
              break;
            case ErrorShowType.ERROR_MESSAGE:
              message.error(errorMessage);
              break;
            case ErrorShowType.NOTIFICATION:
              notification.open({
                description: errorMessage,
                title: errorCode,
              });
              break;
            case ErrorShowType.REDIRECT:
              break;
            default:
              message.error(errorMessage);
          }
        }
      } else if (error.response) {
        const status = error.response.status;
        if (status === 401) {
          removeToken();
          window.dispatchEvent(new CustomEvent('auth:session-expired'));
          history.push(getLoginPath(history.location));
          message.error(
            formatMessage(
              'pages.request.loginExpired',
              'Login expired, please sign in again',
            ),
          );
          return;
        }
        if (status === 403) {
          window.dispatchEvent(new Event(PERMISSIONS_STALE_EVENT));
          message.error(
            formatMessage(
              'pages.request.accessDenied',
              'You do not have permission to perform this action',
            ),
          );
          return;
        }
        message.error(
          formatMessage(
            'pages.request.responseStatus',
            'Request failed (HTTP {status})',
            { status },
          ),
        );
      } else if (error.request) {
        message.error(
          formatMessage(
            'pages.request.noResponse',
            'The server did not respond. Please try again.',
          ),
        );
      } else {
        message.error(
          formatMessage(
            'pages.request.error',
            'The request failed. Please try again.',
          ),
        );
      }
    },
  },

  requestInterceptors: [
    (config: RequestOptions) => {
      const token = getToken();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
  ],

  responseInterceptors: [
    (response) => {
      return response;
    },
  ],
};
