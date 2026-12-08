import {
  ArrowRightOutlined,
  EditOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Input, type InputRef } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Win11DriveIcon, Win11FolderIcon } from '../explorer-icons';
import styles from '../styles/file-explorer.less';
import type { PathSegment } from './explorer-format';

export function ExplorerAddressBar({
  ariaLabel,
  breadcrumbsLabel,
  path,
  draft,
  disabled,
  segments,
  onDraftChange,
  onSubmit,
  onNavigateSegment,
  openLabel,
  editLabel,
  isRoot,
}: {
  ariaLabel: string;
  breadcrumbsLabel: string;
  path: string;
  draft: string;
  disabled: boolean;
  segments: PathSegment[];
  onDraftChange: (value: string) => void;
  onSubmit: () => boolean | Promise<boolean> | void;
  onNavigateSegment: (nextPath: string) => void;
  openLabel: string;
  editLabel: string;
  isRoot?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const inputRef = useRef<InputRef>(null);
  const rafRef = useRef<number | undefined>(undefined);
  const submitSeqRef = useRef(0);
  const inFlightSeqRef = useRef<number | undefined>(undefined);
  const disabledRef = useRef(disabled);
  const pendingRefocusRef = useRef(false);
  const mountedRef = useRef(true);

  const cancelPendingFocus = useCallback(() => {
    if (rafRef.current !== undefined) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = undefined;
    }
  }, []);

  const scheduleFocus = useCallback(
    (selectAll: boolean) => {
      cancelPendingFocus();
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = undefined;
        if (disabledRef.current) return;
        inputRef.current?.focus();
        if (selectAll) inputRef.current?.select();
      });
    },
    [cancelPendingFocus],
  );

  const exitEditMode = useCallback(
    (shouldBlur = true) => {
      cancelPendingFocus();
      pendingRefocusRef.current = false;
      setEditing(false);
      if (shouldBlur) inputRef.current?.blur();
    },
    [cancelPendingFocus],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelPendingFocus();
    };
  }, [cancelPendingFocus]);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled) {
      cancelPendingFocus();
      if (inFlightSeqRef.current === undefined) {
        ++submitSeqRef.current;
        exitEditMode(true);
      }
      return;
    }
    if (pendingRefocusRef.current) {
      pendingRefocusRef.current = false;
      setEditing(true);
      scheduleFocus(false);
    }
  }, [disabled, cancelPendingFocus, exitEditMode, scheduleFocus]);

  useEffect(() => {
    pendingRefocusRef.current = false;
  }, [path]);

  const showBreadcrumbs = !editing && !!path && segments.length > 0;

  useEffect(() => {
    if (showBreadcrumbs && navRef.current) {
      navRef.current.scrollLeft = navRef.current.scrollWidth;
    }
  }, [showBreadcrumbs, path, segments.length]);

  const enterEditMode = () => {
    if (disabled) return;
    ++submitSeqRef.current;
    inFlightSeqRef.current = undefined;
    pendingRefocusRef.current = false;
    setEditing(true);
    scheduleFocus(true);
  };

  const commitEdit = () => {
    if (disabled) return;
    cancelPendingFocus();
    pendingRefocusRef.current = false;
    const seq = ++submitSeqRef.current;
    const finish = (ok: boolean) => {
      if (inFlightSeqRef.current === seq) inFlightSeqRef.current = undefined;
      if (!mountedRef.current || seq !== submitSeqRef.current) return;
      if (ok) {
        exitEditMode(true);
      } else if (disabledRef.current) {
        pendingRefocusRef.current = true;
      } else {
        setEditing(true);
        inputRef.current?.focus();
      }
    };
    const result = onSubmit();
    if (result instanceof Promise) {
      inFlightSeqRef.current = seq;
      void result.then(
        (ok) => finish(ok !== false),
        () => finish(false),
      );
      return;
    }
    finish(result !== false);
  };

  const handleBlur = (event: React.FocusEvent) => {
    if (containerRef.current?.contains(event.relatedTarget as Node | null)) {
      return;
    }
    if (disabledRef.current && inFlightSeqRef.current !== undefined) {
      return;
    }
    ++submitSeqRef.current;
    inFlightSeqRef.current = undefined;
    exitEditMode(false);
  };

  return (
    <div
      ref={containerRef}
      className={styles.explorerAddressBar}
      data-editing={!showBreadcrumbs}
      data-disabled={disabled}
      onKeyDown={(event) => {
        if (
          editing &&
          event.key === 'Escape' &&
          !event.nativeEvent.isComposing
        ) {
          event.stopPropagation();
          ++submitSeqRef.current;
          inFlightSeqRef.current = undefined;
          onDraftChange(path);
          exitEditMode(true);
          if (
            document.activeElement instanceof HTMLElement &&
            containerRef.current?.contains(document.activeElement)
          ) {
            document.activeElement.blur();
          }
        }
      }}
    >
      <span className={styles.explorerAddressIcon} aria-hidden="true">
        {isRoot ? <Win11DriveIcon size={15} /> : <Win11FolderIcon size={15} />}
      </span>
      <div className={styles.explorerAddressField}>
        <Input
          ref={inputRef}
          className={styles.explorerAddressInput}
          aria-label={ariaLabel}
          tabIndex={showBreadcrumbs ? -1 : 0}
          value={draft}
          disabled={disabled}
          maxLength={2048}
          onFocus={() => setEditing(true)}
          onBlur={handleBlur}
          onChange={(event) => onDraftChange(event.target.value)}
          onPressEnter={commitEdit}
        />
        {showBreadcrumbs && (
          <nav
            ref={navRef}
            className={styles.explorerBreadcrumbOverlay}
            aria-label={breadcrumbsLabel}
          >
            {segments.map((seg, idx) => (
              <React.Fragment key={seg.path}>
                {idx > 0 && (
                  <RightOutlined
                    className={styles.explorerCrumbChevron}
                    aria-hidden="true"
                  />
                )}
                <button
                  type="button"
                  className={styles.explorerCrumbBtn}
                  data-current={idx === segments.length - 1}
                  disabled={disabled}
                  onClick={() => onNavigateSegment(seg.path)}
                >
                  {seg.label}
                </button>
              </React.Fragment>
            ))}
            <button
              type="button"
              className={styles.explorerAddressSpacer}
              aria-label={editLabel}
              title={editLabel}
              disabled={disabled}
              tabIndex={-1}
              onClick={enterEditMode}
            />
          </nav>
        )}
      </div>
      {editing ? (
        <button
          type="button"
          className={styles.explorerAddressAction}
          aria-label={openLabel}
          title={openLabel}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onBlur={handleBlur}
          onClick={commitEdit}
        >
          <ArrowRightOutlined />
        </button>
      ) : (
        <button
          type="button"
          className={styles.explorerAddressAction}
          aria-label={editLabel}
          title={editLabel}
          disabled={disabled}
          onClick={enterEditMode}
        >
          <EditOutlined />
        </button>
      )}
    </div>
  );
}
