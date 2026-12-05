import { useIntl } from '@umijs/max';
import { Input } from 'antd';
import classNames from 'classnames';
import React, { useEffect, useRef } from 'react';
import { maskServerPublicKey, type NodeTone } from './helpers';
import { SettingSection } from './helpContent';
import styles from './index.less';
import { formatProbeError } from './statusDerived';
import type { EffectiveServers } from './types';

export interface ServerSectionProps {
  focused: boolean;
  loadFailed: boolean;
  localServer: API.WebClientLocalServerDiscovery | undefined;
  isLocalMode: boolean;
  keyLocked: boolean;
  discoveredKeyMismatch: boolean;
  editingKey: boolean;
  keyDraftInput: string;
  effServers: EffectiveServers;
  hbbsEdgeTone: NodeTone;
  hbbrTone: NodeTone;
  keyTone: 'ok' | 'error' | 'idle';
  keyTrimmed: string;
  idSyntaxOk: boolean;
  relaySyntaxOk: boolean;
  matchedIdProbe: API.WebClientEndpointProbeResult | undefined;
  matchedRelayProbe: API.WebClientEndpointProbeResult | undefined;
  onPickLocalMode: () => void;
  onPickExternalMode: () => void;
  onIdServerChange: (value: string) => void;
  onRelayServerChange: (value: string) => void;
  onStartEditKey: () => void;
  onKeyChange: (value: string) => void;
  onKeyBlur: () => void;
  onAdoptDiscoveredKey: () => void;
}

const EndpointStatusTag: React.FC<{
  tone: NodeTone;
  latencyMs: number | null | undefined;
}> = ({ tone, latencyMs }) => {
  const intl = useIntl();
  return (
    <span
      className={classNames(
        styles.mono,
        tone === 'ok'
          ? styles.toneOk
          : tone === 'probing'
            ? styles.toneWarn
            : tone === 'error'
              ? styles.toneError
              : styles.toneIdle,
      )}
      style={{ fontWeight: 500, whiteSpace: 'nowrap' }}
    >
      {tone === 'ok'
        ? intl.formatMessage(
            {
              id: 'pages.webClientSettings.status.connectedMs',
              defaultMessage: 'OK {ms}ms',
            },
            { ms: latencyMs ?? 0 },
          )
        : tone === 'probing'
          ? intl.formatMessage({
              id: 'pages.webClientSettings.status.probingShort',
              defaultMessage: 'Probing…',
            })
          : tone === 'error'
            ? intl.formatMessage({
                id: 'pages.webClientSettings.status.unreachableShort',
                defaultMessage: 'Unreachable',
              })
            : ''}
    </span>
  );
};

export const ServerSection: React.FC<ServerSectionProps> = ({
  focused,
  loadFailed,
  localServer,
  isLocalMode,
  keyLocked,
  discoveredKeyMismatch,
  editingKey,
  keyDraftInput,
  effServers,
  hbbsEdgeTone,
  hbbrTone,
  keyTone,
  keyTrimmed,
  idSyntaxOk,
  relaySyntaxOk,
  matchedIdProbe,
  matchedRelayProbe,
  onPickLocalMode,
  onPickExternalMode,
  onIdServerChange,
  onRelayServerChange,
  onStartEditKey,
  onKeyChange,
  onKeyBlur,
  onAdoptDiscoveredKey,
}) => {
  const intl = useIntl();
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  const keyInputDisplayValue = keyLocked
    ? maskServerPublicKey(effServers.serverPublicKey)
    : editingKey
      ? keyDraftInput
      : effServers.serverPublicKey
        ? maskServerPublicKey(effServers.serverPublicKey)
        : '';

  return (
    <SettingSection
      id="grp-servers"
      step="03"
      accent="var(--wcs-purple)"
      title={intl.formatMessage({
        id: 'pages.webClientSettings.section.servers',
        defaultMessage: 'RustDesk Servers',
      })}
      description={intl.formatMessage({
        id: 'pages.webClientSettings.section.serversDesc',
        defaultMessage: 'Backend-only connection, never exposed to browsers.',
      })}
      helpKey="servers"
      focused={focused}
    >
      <div className={styles.fieldStack}>
        {/* Dual Source Selector */}
        <div className={styles.modeGrid}>
          <button
            type="button"
            disabled={!localServer?.available || loadFailed}
            className={classNames(
              styles.modeCard,
              isLocalMode && styles.modeCardPicked,
            )}
            onClick={onPickLocalMode}
          >
            <div className={styles.modeCardHead}>
              <span className={styles.modeCardTitle}>
                <span
                  className={classNames(
                    styles.radioDot,
                    isLocalMode && styles.radioDotPicked,
                  )}
                />
                <span>
                  {intl.formatMessage({
                    id: 'pages.webClientSettings.servers.modeLocal',
                    defaultMessage: 'Co-located on This Server',
                  })}
                </span>
              </span>
              <span
                className={classNames(
                  styles.pill,
                  localServer?.available ? styles.pillOk : styles.pillIdle,
                )}
              >
                {localServer?.available
                  ? localServer.source === 'docker'
                    ? intl.formatMessage({
                        id: 'pages.webClientSettings.servers.detectedDocker',
                        defaultMessage: 'Docker Local',
                      })
                    : intl.formatMessage({
                        id: 'pages.webClientSettings.servers.detectedLoopback',
                        defaultMessage: 'Local 127.0.0.1',
                      })
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.servers.notDetected',
                      defaultMessage: 'Not Detected',
                    })}
              </span>
            </div>
            <div className={styles.modeCardSub}>
              {localServer?.available
                ? localServer.publicKeyReadable && localServer.serverPublicKey
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.servers.localSubAuto',
                      defaultMessage:
                        'Auto-detected hbbs / hbbr & public key. No manual entry needed.',
                    })
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.servers.localSubKeyNeeded',
                      defaultMessage:
                        'Auto-detected hbbs / hbbr; paste the server public key once.',
                    })
                : intl.formatMessage({
                    id: 'pages.webClientSettings.servers.localSubNone',
                    defaultMessage:
                      'No local hbbs / hbbr detected on this host.',
                  })}
            </div>
          </button>

          <button
            type="button"
            disabled={loadFailed}
            className={classNames(
              styles.modeCard,
              !isLocalMode && styles.modeCardPicked,
            )}
            onClick={onPickExternalMode}
          >
            <div className={styles.modeCardHead}>
              <span className={styles.modeCardTitle}>
                <span
                  className={classNames(
                    styles.radioDot,
                    !isLocalMode && styles.radioDotPicked,
                  )}
                />
                <span>
                  {intl.formatMessage({
                    id: 'pages.webClientSettings.servers.modeExternal',
                    defaultMessage: 'External Server',
                  })}
                </span>
              </span>
              <span className={classNames(styles.pill, styles.pillIdle)}>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.servers.externalTag',
                  defaultMessage: 'Standalone',
                })}
              </span>
            </div>
            <div className={styles.modeCardSub}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.servers.externalSub',
                defaultMessage:
                  'Manually specify remote hbbs / hbbr URLs and public key.',
              })}
            </div>
          </button>
        </div>

        {/* Row 1: hbbs | hbbr */}
        <div className={styles.twoColFields}>
          <div className={styles.inputGroup}>
            <div className={styles.rowBetween}>
              <label htmlFor="fIdServerUrl" className={styles.fieldLabel}>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.idServerUrl',
                  defaultMessage: 'ID Server (hbbs)',
                })}{' '}
                *
              </label>
              <EndpointStatusTag
                tone={hbbsEdgeTone}
                latencyMs={
                  matchedIdProbe?.latencyMs ??
                  (isLocalMode ? localServer?.idLatencyMs : undefined)
                }
              />
            </div>
            <Input
              id="fIdServerUrl"
              className={styles.mono}
              disabled={isLocalMode || loadFailed}
              value={effServers.idServerUrl}
              placeholder="ws://hbbs:21118"
              onChange={(e) => onIdServerChange(e.target.value)}
            />
            {hbbsEdgeTone === 'error' && (
              <div className={styles.errorLine}>
                {!idSyntaxOk
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.probeError.invalidUrl',
                      defaultMessage: 'Must start with ws:// or wss://',
                    })
                  : formatProbeError(intl, matchedIdProbe)}
              </div>
            )}
          </div>

          <div className={styles.inputGroup}>
            <div className={styles.rowBetween}>
              <label htmlFor="fRelayServerUrl" className={styles.fieldLabel}>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.relayServerUrl',
                  defaultMessage: 'Relay Server (hbbr)',
                })}{' '}
                *
              </label>
              <EndpointStatusTag
                tone={hbbrTone}
                latencyMs={
                  matchedRelayProbe?.latencyMs ??
                  (isLocalMode ? localServer?.relayLatencyMs : undefined)
                }
              />
            </div>
            <Input
              id="fRelayServerUrl"
              className={styles.mono}
              disabled={isLocalMode || loadFailed}
              value={effServers.relayServerUrl}
              placeholder="ws://hbbr:21119"
              onChange={(e) => onRelayServerChange(e.target.value)}
            />
            {hbbrTone === 'error' && (
              <div className={styles.errorLine}>
                {!relaySyntaxOk
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.probeError.invalidUrl',
                      defaultMessage: 'Must start with ws:// or wss://',
                    })
                  : formatProbeError(intl, matchedRelayProbe)}
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Full-Width Privacy-Masked Public Key */}
        <div className={styles.inputGroup}>
          <div className={styles.rowBetween}>
            <label htmlFor="fServerPublicKey" className={styles.fieldLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.serverPublicKey',
                defaultMessage: 'Server Public Key (id_ed25519.pub)',
              })}{' '}
              *
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {!keyLocked && !editingKey && Boolean(keyTrimmed) && (
                <button
                  type="button"
                  className={styles.linkBtn}
                  onClick={() => {
                    onStartEditKey();
                    if (focusTimerRef.current)
                      clearTimeout(focusTimerRef.current);
                    focusTimerRef.current = setTimeout(() => {
                      document.getElementById('fServerPublicKey')?.focus();
                    }, 0);
                  }}
                >
                  {intl.formatMessage({
                    id: 'pages.webClientSettings.servers.editKey',
                    defaultMessage: 'Change Key',
                  })}
                </button>
              )}
              <span
                className={classNames(
                  keyLocked || keyTone === 'ok'
                    ? styles.toneOk
                    : keyTone === 'error'
                      ? styles.toneError
                      : styles.toneWarn,
                )}
                style={{ fontWeight: 500, whiteSpace: 'nowrap' }}
              >
                {keyLocked
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.servers.keyAutoRead',
                      defaultMessage: 'Auto-read',
                    })
                  : keyTone === 'ok'
                    ? intl.formatMessage({
                        id: 'pages.webClientSettings.servers.keyValid',
                        defaultMessage: '32-byte Valid',
                      })
                    : keyTone === 'error'
                      ? intl.formatMessage({
                          id: 'pages.webClientSettings.servers.keyInvalidShort',
                          defaultMessage: 'Invalid Key',
                        })
                      : isLocalMode
                        ? intl.formatMessage({
                            id: 'pages.webClientSettings.servers.keyPasteNeeded',
                            defaultMessage: 'Paste Required',
                          })
                        : ''}
              </span>
            </div>
          </div>

          <Input
            id="fServerPublicKey"
            className={styles.mono}
            type={editingKey && !keyLocked ? 'password' : 'text'}
            autoComplete="off"
            disabled={keyLocked || loadFailed}
            readOnly={!keyLocked && !editingKey && Boolean(keyTrimmed)}
            value={keyInputDisplayValue}
            placeholder={intl.formatMessage({
              id: 'pages.webClientSettings.servers.keyPlaceholder',
              defaultMessage: 'Paste id_ed25519.pub (32-byte Base64)',
            })}
            onChange={(e) => onKeyChange(e.target.value)}
            onBlur={onKeyBlur}
          />
          {!keyLocked && keyTone === 'error' && (
            <div className={styles.errorLine}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.serverPublicKeyInvalid',
                defaultMessage:
                  'Must be a base64-encoded 32-byte key (same as the hbbs/hbbr key pair)',
              })}
            </div>
          )}
          {discoveredKeyMismatch && localServer?.serverPublicKey && (
            <div className={classNames(styles.permBanner, styles.pillWarn)}>
              <span>
                {intl.formatMessage(
                  {
                    id: 'pages.webClientSettings.servers.keyChangedNotice',
                    defaultMessage:
                      'Local discovery found a different public key ({discovered}) than the currently accepted key ({current}). Keeping accepted key until you explicitly adopt it.',
                  },
                  {
                    current: maskServerPublicKey(effServers.serverPublicKey),
                    discovered: maskServerPublicKey(
                      localServer.serverPublicKey,
                    ),
                  },
                )}
              </span>
              <button
                type="button"
                className={styles.linkBtn}
                style={{ color: 'inherit', fontWeight: 600 }}
                onClick={onAdoptDiscoveredKey}
              >
                {intl.formatMessage({
                  id: 'pages.webClientSettings.servers.adoptDiscoveredKey',
                  defaultMessage: 'Adopt Discovered Key',
                })}
              </button>
            </div>
          )}
        </div>
      </div>
    </SettingSection>
  );
};
