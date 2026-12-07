import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import { history, useIntl } from '@umijs/max';
import { Button, Input } from 'antd';
import classNames from 'classnames';
import React, { useEffect, useRef, useState } from 'react';
import {
  isLoopbackOriginString,
  MINIMAL_NGINX_SNIPPET,
  type NodeTone,
  normalizeOriginEntry,
  type resolveEffectiveOrigins,
} from './helpers';
import { SettingSection } from './helpContent';
import styles from './index.less';

export interface OriginSectionProps {
  focused: boolean;
  loadFailed: boolean;
  secureContext: boolean;
  browserOrigin: string;
  siteFrontendOrigin: string;
  browserTone: NodeTone;
  customOrigins: string[];
  originRes: ReturnType<typeof resolveEffectiveOrigins>;
  currentOriginAllowed: boolean;
  newOriginInput: string;
  originError: string;
  availablePresets: { label: string; value: string }[];
  onNewOriginChange: (value: string) => void;
  onAddOrigin: (raw: string) => void;
  onRemoveOrigin: (index: number) => void;
  onRestoreSiteDefault: () => void;
}

export const OriginSection: React.FC<OriginSectionProps> = ({
  focused,
  loadFailed,
  secureContext,
  browserOrigin,
  siteFrontendOrigin,
  browserTone,
  customOrigins,
  originRes,
  currentOriginAllowed,
  newOriginInput,
  originError,
  availablePresets,
  onNewOriginChange,
  onAddOrigin,
  onRemoveOrigin,
  onRestoreSiteDefault,
}) => {
  const intl = useIntl();
  const normalizedSiteOrigin =
    normalizeOriginEntry(siteFrontendOrigin, true) ?? '';
  const displayedOrigins =
    customOrigins.length > 0 ? customOrigins : originRes.origins;
  const showingInherited = customOrigins.length === 0 && originRes.inherited;

  const statusText = !secureContext
    ? intl.formatMessage({
        id: 'pages.webClientSettings.origin.insecureHttp',
        defaultMessage: 'Plain HTTP Restricted',
      })
    : !originRes.valid
      ? intl.formatMessage({
          id: 'pages.webClientSettings.origin.unconfigured',
          defaultMessage: 'No Origin Configured',
        })
      : !currentOriginAllowed
        ? intl.formatMessage({
            id: 'pages.webClientSettings.origin.currentNotListed',
            defaultMessage: 'Current URL Not Listed',
          })
        : originRes.inherited
          ? intl.formatMessage({
              id: 'pages.webClientSettings.origin.inherited',
              defaultMessage: 'Inherited from Site URL',
            })
          : intl.formatMessage(
              {
                id: 'pages.webClientSettings.origin.countAllowed',
                defaultMessage: '{count} Origins Allowed',
              },
              { count: originRes.origins.length },
            );

  return (
    <SettingSection
      id="grp-entry"
      step="01"
      accent="var(--wcs-info)"
      title={intl.formatMessage({
        id: 'pages.webClientSettings.section.entry',
        defaultMessage: 'Access Entry & Origins',
      })}
      description={intl.formatMessage({
        id: 'pages.webClientSettings.section.entryDesc',
        defaultMessage: 'Browser URLs allowed to connect to the gateway.',
      })}
      helpKey="entry"
      focused={focused}
    >
      <div className={styles.fieldStack}>
        <div className={styles.rowBetween}>
          <span className={styles.fieldLabel}>
            {intl.formatMessage({
              id: 'pages.webClientSettings.allowedOriginList',
              defaultMessage: 'Allowed Origins List (Origin)',
            })}
          </span>
          <span
            className={classNames(
              styles.pill,
              browserTone === 'ok'
                ? styles.pillOk
                : browserTone === 'warn'
                  ? styles.pillWarn
                  : styles.pillError,
            )}
          >
            ● {statusText}
          </span>
        </div>

        <div className={styles.originList}>
          {displayedOrigins.length === 0 ? (
            <div className={styles.originRow}>
              <span style={{ color: 'var(--wcs-muted)' }}>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.origin.emptyList',
                  defaultMessage:
                    'No allowed origins yet. Add one below or configure Site Frontend URL in General Settings.',
                })}
              </span>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => history.push('/settings/general')}
              >
                {intl.formatMessage({
                  id: 'pages.webClientSettings.origin.goGeneral',
                  defaultMessage: 'General Settings ›',
                })}
              </button>
            </div>
          ) : (
            displayedOrigins.map((orig, idx) => {
              const entryValid =
                showingInherited || Boolean(normalizeOriginEntry(orig, false));
              const isCurrent = entryValid && orig === browserOrigin;
              const isLoop = entryValid && isLoopbackOriginString(orig);
              const isSite =
                entryValid &&
                Boolean(normalizedSiteOrigin) &&
                orig === normalizedSiteOrigin;
              return (
                <div key={orig} className={styles.originRow}>
                  <div className={styles.originRowLeft}>
                    <span
                      className={styles.mono}
                      style={{ color: 'var(--wcs-muted)', width: 18 }}
                    >
                      {idx + 1}.
                    </span>
                    <span
                      className={classNames(styles.originText, styles.mono)}
                      title={orig}
                    >
                      {orig}
                    </span>
                    <span
                      className={classNames(
                        styles.pill,
                        !entryValid
                          ? styles.pillError
                          : showingInherited
                            ? styles.pillOk
                            : isSite
                              ? styles.pillPrimary
                              : styles.pillIdle,
                      )}
                    >
                      {!entryValid
                        ? intl.formatMessage({
                            id: 'pages.webClientSettings.origin.tagInvalid',
                            defaultMessage: 'Invalid',
                          })
                        : showingInherited
                          ? intl.formatMessage({
                              id: 'pages.webClientSettings.origin.tagInherited',
                              defaultMessage: 'Site Default',
                            })
                          : isSite
                            ? intl.formatMessage({
                                id: 'pages.webClientSettings.origin.tagSite',
                                defaultMessage: 'Site URL',
                              })
                            : isLoop
                              ? intl.formatMessage({
                                  id: 'pages.webClientSettings.origin.tagLoopback',
                                  defaultMessage: 'Localhost',
                                })
                              : intl.formatMessage({
                                  id: 'pages.webClientSettings.origin.tagCustom',
                                  defaultMessage: 'Custom',
                                })}
                    </span>
                    {isCurrent && (
                      <span className={classNames(styles.pill, styles.pillOk)}>
                        {intl.formatMessage({
                          id: 'pages.webClientSettings.origin.tagCurrent',
                          defaultMessage: 'Current',
                        })}
                      </span>
                    )}
                  </div>

                  {showingInherited ? (
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => history.push('/settings/general')}
                    >
                      {intl.formatMessage({
                        id: 'pages.webClientSettings.origin.goGeneral',
                        defaultMessage: 'General Settings ›',
                      })}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={styles.dangerLinkBtn}
                      onClick={() => onRemoveOrigin(idx)}
                    >
                      {intl.formatMessage({
                        id: 'pages.webClientSettings.origin.remove',
                        defaultMessage: 'Remove',
                      })}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className={styles.originAddRow}>
          <Input
            id="fNewOrigin"
            size="middle"
            className={styles.mono}
            value={newOriginInput}
            disabled={loadFailed}
            placeholder={intl.formatMessage({
              id: 'pages.webClientSettings.origin.inputPlaceholder',
              defaultMessage:
                'Add origin, e.g. https://rd.example.com or http://localhost:21114',
            })}
            onChange={(e) => onNewOriginChange(e.target.value)}
            onPressEnter={() => onAddOrigin(newOriginInput)}
          />
          <Button
            disabled={loadFailed || !newOriginInput.trim()}
            onClick={() => onAddOrigin(newOriginInput)}
          >
            {intl.formatMessage({
              id: 'pages.webClientSettings.origin.addBtn',
              defaultMessage: '+ Add Origin',
            })}
          </Button>
        </div>

        {(availablePresets.length > 0 ||
          (!showingInherited && Boolean(normalizedSiteOrigin))) && (
          <div className={styles.presetRow}>
            {availablePresets.map((preset) => (
              <button
                key={preset.value}
                type="button"
                className={classNames(styles.presetChip, styles.mono)}
                onClick={() => onAddOrigin(preset.value)}
              >
                {preset.label}
              </button>
            ))}
            {!showingInherited && normalizedSiteOrigin && (
              <button
                type="button"
                className={styles.linkBtn}
                style={{ marginLeft: 'auto' }}
                onClick={onRestoreSiteDefault}
              >
                {intl.formatMessage({
                  id: 'pages.webClientSettings.origin.resetInherit',
                  defaultMessage: 'Restore Site Default Only',
                })}
              </button>
            )}
          </div>
        )}

        {originError && <div className={styles.errorLine}>{originError}</div>}
      </div>
    </SettingSection>
  );
};

export interface ProxySectionProps {
  focused: boolean;
  gwTone: NodeTone;
  proxyDiagText: string;
  nginxOpen: boolean;
  onToggleNginx: () => void;
}

export const ProxySection: React.FC<ProxySectionProps> = ({
  focused,
  gwTone,
  proxyDiagText,
  nginxOpen,
  onToggleNginx,
}) => {
  const intl = useIntl();
  const [nginxCopied, setNginxCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyNginx = async () => {
    try {
      await navigator.clipboard?.writeText(MINIMAL_NGINX_SNIPPET);
      setNginxCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setNginxCopied(false), 1500);
    } catch {
      // Clipboard API may be blocked in non-focused or restricted browser contexts.
    }
  };

  return (
    <SettingSection
      id="grp-proxy"
      step="02"
      accent="var(--wcs-primary)"
      title={intl.formatMessage({
        id: 'pages.webClientSettings.section.proxy',
        defaultMessage: 'Reverse Proxy Path',
      })}
      description={intl.formatMessage({
        id: 'pages.webClientSettings.section.proxyDesc',
        defaultMessage: 'Verifies outer reverse proxy WebSocket forwarding.',
      })}
      helpKey="proxy"
      focused={focused}
    >
      <div className={styles.fieldStack}>
        <div className={styles.rowBetween}>
          <span
            className={classNames(
              gwTone === 'ok'
                ? styles.toneOk
                : gwTone === 'error'
                  ? styles.toneError
                  : gwTone === 'probing'
                    ? styles.toneWarn
                    : styles.toneIdle,
            )}
            style={{ fontWeight: 500 }}
          >
            ● {proxyDiagText}
          </span>
          <span className={styles.mono} style={{ color: 'var(--wcs-muted)' }}>
            /api/web-client/socket
          </span>
        </div>

        <div>
          <div className={styles.rowBetween}>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={onToggleNginx}
            >
              {nginxOpen
                ? intl.formatMessage({
                    id: 'pages.webClientSettings.proxy.hideNginx',
                    defaultMessage: 'Hide Minimal Nginx Snippet',
                  })
                : intl.formatMessage({
                    id: 'pages.webClientSettings.proxy.showNginx',
                    defaultMessage: 'View Minimal Nginx Snippet',
                  })}
            </button>
            {nginxOpen && (
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => void handleCopyNginx()}
              >
                {nginxCopied ? <CheckOutlined /> : <CopyOutlined />}{' '}
                {nginxCopied
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.proxy.copied',
                      defaultMessage: 'Copied',
                    })
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.proxy.copy',
                      defaultMessage: 'Copy Snippet',
                    })}
              </button>
            )}
          </div>
          {nginxOpen && (
            <pre className={classNames(styles.nginxPre, styles.mono)}>
              {MINIMAL_NGINX_SNIPPET}
            </pre>
          )}
        </div>
      </div>
    </SettingSection>
  );
};
