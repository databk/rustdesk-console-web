import { history } from '@umijs/max';
import { App } from 'antd';
import { useCallback, useEffect, useRef } from 'react';

type IntlShape = ReturnType<typeof import('@umijs/max').useIntl>;

export function useUnsavedChanges(
  dirty: boolean,
  discard: () => void,
  label: string,
  intl: IntlShape,
) {
  const { modal } = App.useApp();
  const confirming = useRef(false);
  const confirmDiscard = useCallback(
    (next: () => void) => {
      if (!dirty) {
        next();
        return;
      }
      if (confirming.current) return;
      confirming.current = true;
      modal.confirm({
        title: intl.formatMessage({ id: 'pages.servers.discardTitle' }),
        content: intl.formatMessage(
          { id: 'pages.servers.discardContent' },
          { label },
        ),
        okText: intl.formatMessage({ id: 'pages.servers.discardOk' }),
        cancelText: intl.formatMessage({ id: 'pages.servers.discardCancel' }),
        onOk: () => {
          confirming.current = false;
          discard();
          next();
        },
        onCancel: () => {
          confirming.current = false;
        },
      });
    },
    [dirty, discard, label, modal, intl],
  );

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    const unblock = history.block(({ retry }) => {
      confirmDiscard(() => {
        unblock();
        retry();
      });
    });
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      unblock();
    };
  }, [dirty, confirmDiscard]);

  return confirmDiscard;
}
