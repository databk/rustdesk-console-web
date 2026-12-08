import { CloseOutlined } from '@ant-design/icons';
import React from 'react';
import styles from '../../styles/workspace.less';
import type { TextFn } from '../../types';

export function PanelHeader({
  title,
  icon,
  tone,
  meta,
  onClose,
  text,
}: {
  title: string;
  icon: React.ReactNode;
  tone?: 'success' | 'warning' | 'purple' | 'cyan';
  meta?: React.ReactNode;
  onClose?: () => void;
  text: TextFn;
}) {
  return (
    <div className={styles.panelHeader}>
      <div className={styles.panelTitleGroup}>
        <span className={styles.panelHeaderBadge} data-tone={tone}>
          {icon}
        </span>
        <h3>{title}</h3>
      </div>
      <div className={styles.panelHeaderRight}>
        {meta}
        {onClose && (
          <button
            type="button"
            className={styles.panelCloseBtn}
            aria-label={`${text('close', 'Close')} ${title}`}
            onClick={onClose}
          >
            <CloseOutlined aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
