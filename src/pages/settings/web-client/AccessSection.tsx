import { ThunderboltOutlined } from '@ant-design/icons';
import { history, useIntl } from '@umijs/max';
import { Button, Select, Tooltip } from 'antd';
import classNames from 'classnames';
import React from 'react';
import type { IceProbeResult } from '@/features/web-client/core/ice-probe';
import type { P2pHandshakeProbeResult } from '@/features/web-client/core/p2p-probe';
import { SettingSection } from './helpContent';
import type { EvaluatedDeviceReadiness } from './helpers';
import styles from './index.less';
import {
  P2pProbeResultBanner,
  type StatusTone,
  toneDotClass,
  toneTextClass,
} from './P2pProbeResultBanner';
import type { DeviceOption } from './types';

export interface AccessSectionWebRtcContext {
  enabled: boolean;
  iceValid: boolean;
  iceProbing?: boolean;
  iceProbe?: IceProbeResult;
  p2pProbing?: boolean;
  p2pProbe?: P2pHandshakeProbeResult;
  isDirty?: boolean;
  masterEnabled?: boolean;
  onRunP2pProbe?: () => void;
}

export interface AccessSectionProps {
  mode?: 'relay' | 'webrtc';
  focused: boolean;
  viewerDisplayName: string;
  viewer: API.WebClientViewerPermissions;
  deviceOptions: DeviceOption[];
  devicesLoading?: boolean;
  selectedDeviceUuid: string | undefined;
  deviceEval: EvaluatedDeviceReadiness;
  webrtc?: AccessSectionWebRtcContext;
  onSelectDevice: (uuid: string | undefined) => void;
  onSearchDevices?: (value: string) => void;
  onDevicePopupScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
}

interface CheckDisplayItem {
  key: string;
  label: string;
  tone: StatusTone;
  text: string;
}

export const AccessSection: React.FC<AccessSectionProps> = ({
  mode = 'relay',
  focused,
  viewerDisplayName,
  viewer,
  deviceOptions,
  devicesLoading = false,
  selectedDeviceUuid,
  deviceEval,
  webrtc,
  onSelectDevice,
  onSearchDevices,
  onDevicePopupScroll,
}) => {
  const intl = useIntl();
  const isWebRtc = mode === 'webrtc';
  const rtcEnabled = Boolean(webrtc?.enabled);
  const rtcIceValid = webrtc?.iceValid ?? true;
  const rtcIceProbing = Boolean(webrtc?.iceProbing);
  const rtcIceProbe = webrtc?.iceProbe;

  const checkItems: CheckDisplayItem[] = (() => {
    if (!deviceEval.hasDevice) return [];
    if (!isWebRtc) {
      return deviceEval.checks.map((c) => ({
        key: c.key,
        label: intl.formatMessage({
          id: `pages.webClientSettings.deviceCheck.label.${c.key}`,
          defaultMessage: c.key,
        }),
        tone: c.tone,
        text: intl.formatMessage({
          id: `pages.webClientSettings.${c.detailKey}`,
          defaultMessage: c.detailKey,
        }),
      }));
    }

    const accessCheck = deviceEval.checks[0];
    const statusCheck = deviceEval.checks.find((c) => c.key === 'status');
    const heartbeatCheck = deviceEval.checks.find((c) => c.key === 'heartbeat');
    const hbbsCheck = deviceEval.checks.find((c) => c.key === 'hbbs');

    const signalingFailure = [statusCheck, heartbeatCheck, hbbsCheck].find(
      (c) => c && !c.ok && c.tone === 'error',
    );
    const signalingItem: CheckDisplayItem = signalingFailure
      ? {
          key: 'signaling',
          label: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.checkSignaling',
            defaultMessage: 'Peer & Signaling',
          }),
          tone: 'error',
          text: intl.formatMessage({
            id: `pages.webClientSettings.${signalingFailure.detailKey}`,
            defaultMessage: signalingFailure.detailKey,
          }),
        }
      : hbbsCheck?.tone === 'idle'
        ? {
            key: 'signaling',
            label: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.checkSignaling',
              defaultMessage: 'Peer & Signaling',
            }),
            tone: 'ok',
            text: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.signalingConsoleOnline',
              defaultMessage: 'Active & Online',
            }),
          }
        : {
            key: 'signaling',
            label: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.checkSignaling',
              defaultMessage: 'Peer & Signaling',
            }),
            tone: 'ok',
            text: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.signalingReady',
              defaultMessage: 'Online & Registered',
            }),
          };

    const versionItem: CheckDisplayItem = {
      key: 'version',
      label: intl.formatMessage({
        id: 'pages.webClientSettings.rtc.versionReq',
        defaultMessage: 'Client Version',
      }),
      tone: deviceEval.webrtcCapable ? 'ok' : 'warn',
      text: deviceEval.webrtcCapable
        ? `v${deviceEval.version} · ${intl.formatMessage({
            id: 'pages.webClientSettings.rtc.supportedShort',
            defaultMessage: 'P2P Ready',
          })}`
        : `${deviceEval.version ? `v${deviceEval.version}` : '< 1.5.0'} · ${intl.formatMessage(
            {
              id: 'pages.webClientSettings.rtc.fallbackShort',
              defaultMessage: 'Relay Only',
            },
          )}`,
    };

    const routeItem: CheckDisplayItem = (() => {
      const label = intl.formatMessage({
        id: 'pages.webClientSettings.rtc.expectedRoute',
        defaultMessage: 'Expected Route',
      });
      if (!deviceEval.allReady) {
        const blocker = deviceEval.firstBlockerKey
          ? intl.formatMessage({
              id: `pages.webClientSettings.${deviceEval.firstBlockerKey}`,
              defaultMessage: 'Device Not Ready',
            })
          : intl.formatMessage({
              id: 'pages.webClientSettings.overall.deviceNotReady',
              defaultMessage: 'Device Not Ready',
            });
        return {
          key: 'route',
          label,
          tone: deviceEval.checks.some((c) => c.tone === 'error')
            ? 'error'
            : 'idle',
          text: blocker,
        };
      }
      if (!rtcEnabled) {
        return {
          key: 'route',
          label,
          tone: 'idle',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeRelay',
            defaultMessage: 'Controlled Relay',
          }),
        };
      }
      if (!deviceEval.webrtcCapable) {
        return {
          key: 'route',
          label,
          tone: 'warn',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeFallbackVersion',
            defaultMessage: 'Relay Fallback (< 1.5.0)',
          }),
        };
      }
      if (!rtcIceValid) {
        return {
          key: 'route',
          label,
          tone: 'error',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeFallbackIceInvalid',
            defaultMessage: 'Relay Fallback (Invalid ICE)',
          }),
        };
      }
      if (webrtc?.p2pProbing || rtcIceProbing) {
        return {
          key: 'route',
          label,
          tone: 'warn',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.status.probingShort',
            defaultMessage: 'Probing',
          }),
        };
      }
      if (webrtc?.p2pProbe?.direct && webrtc?.p2pProbe?.nat) {
        const dOk = webrtc.p2pProbe.direct.status === 'ok';
        const nOk = webrtc.p2pProbe.nat.status === 'ok';
        if (dOk && nOk) {
          return {
            key: 'route',
            label,
            tone: 'ok',
            text: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.routeLiveBothOk',
              defaultMessage: 'Direct + Public NAT Verified',
            }),
          };
        }
        if (dOk) {
          return {
            key: 'route',
            label,
            tone: 'ok',
            text: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.routeLiveDirectOnly',
              defaultMessage: 'LAN / Overlay Direct Verified',
            }),
          };
        }
        if (nOk) {
          return {
            key: 'route',
            label,
            tone: 'ok',
            text: intl.formatMessage({
              id: 'pages.webClientSettings.rtc.routeLiveNatOnly',
              defaultMessage: 'Public NAT / TURN Verified',
            }),
          };
        }
        return {
          key: 'route',
          label,
          tone: 'error',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeLiveBothFail',
            defaultMessage: 'P2P Unreachable (Uses Relay)',
          }),
        };
      }
      if (webrtc?.p2pProbe?.status === 'error') {
        return {
          key: 'route',
          label,
          tone: 'error',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.topo.p2pLiveSharedFail',
            defaultMessage: 'Live P2P Handshake Failed',
          }),
        };
      }
      if (rtcIceProbe?.code === 'turn_auth_failed') {
        return {
          key: 'route',
          label,
          tone: 'error',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeFallbackTurnAuth',
            defaultMessage: 'Relay Fallback (TURN Auth)',
          }),
        };
      }
      if (rtcIceProbe?.status === 'error') {
        return {
          key: 'route',
          label,
          tone: 'error',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeFallbackIceFail',
            defaultMessage: 'Relay Fallback (ICE Failed)',
          }),
        };
      }
      if (rtcIceProbe?.code === 'host_only') {
        return {
          key: 'route',
          label,
          tone: 'warn',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeLanOnly',
            defaultMessage: 'LAN P2P Only (WAN Relay)',
          }),
        };
      }
      if (rtcIceProbe?.code === 'turn_partial') {
        return {
          key: 'route',
          label,
          tone: 'warn',
          text: intl.formatMessage({
            id: 'pages.webClientSettings.rtc.routeStunOnly',
            defaultMessage: 'STUN P2P (TURN Failed)',
          }),
        };
      }
      if (rtcIceProbe?.status === 'ok') {
        return {
          key: 'route',
          label,
          tone: 'ok',
          text: intl.formatMessage(
            {
              id: 'pages.webClientSettings.rtc.routeP2pVerified',
              defaultMessage: 'P2P Ready ({ms}ms)',
            },
            { ms: rtcIceProbe.latencyMs ?? 0 },
          ),
        };
      }
      return {
        key: 'route',
        label,
        tone: 'primary',
        text: intl.formatMessage({
          id: 'pages.webClientSettings.rtc.routeP2p',
          defaultMessage: 'P2P First (Auto Fallback)',
        }),
      };
    })();

    return [
      {
        key: 'access',
        label: intl.formatMessage({
          id: 'pages.webClientSettings.deviceCheck.label.access',
          defaultMessage: 'Account Access',
        }),
        tone: accessCheck?.tone ?? 'idle',
        text: accessCheck
          ? intl.formatMessage({
              id: `pages.webClientSettings.${accessCheck.detailKey}`,
              defaultMessage: accessCheck.detailKey,
            })
          : '-',
      },
      signalingItem,
      versionItem,
      routeItem,
    ];
  })();

  const statusBadge = (() => {
    if (!deviceEval.hasDevice) return null;
    const hasDeviceFailure = deviceEval.checks.some((c) => c.tone === 'error');
    if (!isWebRtc) {
      return {
        pillCls: deviceEval.allReady
          ? styles.pillOk
          : hasDeviceFailure
            ? styles.pillError
            : styles.pillIdle,
        label: deviceEval.allReady
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.access.deviceReadyCount',
                defaultMessage: 'Ready ({passed}/{total})',
              },
              { passed: deviceEval.passed, total: deviceEval.total },
            )
          : hasDeviceFailure
            ? intl.formatMessage(
                {
                  id: 'pages.webClientSettings.access.deviceBlockedCount',
                  defaultMessage: 'Blocked ({passed}/{total})',
                },
                { passed: deviceEval.passed, total: deviceEval.total },
              )
            : intl.formatMessage({
                id: 'pages.webClientSettings.deviceCheck.unverified',
                defaultMessage: 'Pending Probe',
              }),
      };
    }

    const rtcPassed = checkItems.filter(
      (item) => item.tone === 'ok' || item.tone === 'primary',
    ).length;
    const rtcTotal = checkItems.length || 4;
    if (!deviceEval.allReady) {
      return {
        pillCls: hasDeviceFailure ? styles.pillError : styles.pillIdle,
        label: hasDeviceFailure
          ? intl.formatMessage(
              {
                id: 'pages.webClientSettings.access.deviceBlockedCount',
                defaultMessage: 'Blocked ({passed}/{total})',
              },
              { passed: rtcPassed, total: rtcTotal },
            )
          : intl.formatMessage({
              id: 'pages.webClientSettings.deviceCheck.unverified',
              defaultMessage: 'Pending Probe',
            }),
      };
    }
    if (!rtcEnabled) {
      return {
        pillCls: styles.pillIdle,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.rtc.badgeRelayOff',
          defaultMessage: 'Relay Only (WebRTC Off)',
        }),
      };
    }
    if (!deviceEval.webrtcCapable) {
      return {
        pillCls: styles.pillWarn,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.rtc.badgeFallbackVersion',
          defaultMessage: 'Relay Fallback (< 1.5.0)',
        }),
      };
    }
    if (webrtc?.p2pProbing || rtcIceProbing) {
      return {
        pillCls: styles.pillWarn,
        label: intl.formatMessage({
          id: 'pages.webClientSettings.status.probingShort',
          defaultMessage: 'Probing',
        }),
      };
    }
    if (!rtcIceValid || webrtc?.p2pProbe?.status === 'error') {
      return {
        pillCls: styles.pillError,
        label: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.badgeIceBlocked',
            defaultMessage: 'P2P Blocked ({passed}/{total})',
          },
          { passed: rtcPassed, total: rtcTotal },
        ),
      };
    }
    if (webrtc?.p2pProbe?.status === 'ok') {
      return {
        pillCls: styles.pillOk,
        label: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.badgeReadyCount',
            defaultMessage: 'P2P Ready ({passed}/{total})',
          },
          { passed: rtcPassed, total: rtcTotal },
        ),
      };
    }
    if (rtcIceProbe?.status === 'error') {
      return {
        pillCls: styles.pillError,
        label: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.badgeIceBlocked',
            defaultMessage: 'P2P Blocked ({passed}/{total})',
          },
          { passed: rtcPassed, total: rtcTotal },
        ),
      };
    }
    if (rtcIceProbe?.status === 'warn') {
      return {
        pillCls: styles.pillWarn,
        label: intl.formatMessage(
          {
            id: 'pages.webClientSettings.rtc.badgePartialCount',
            defaultMessage: 'Partial P2P ({passed}/{total})',
          },
          { passed: rtcPassed, total: rtcTotal },
        ),
      };
    }
    return {
      pillCls: styles.pillOk,
      label: intl.formatMessage(
        {
          id: 'pages.webClientSettings.rtc.badgeReadyCount',
          defaultMessage: 'P2P Ready ({passed}/{total})',
        },
        { passed: rtcPassed, total: rtcTotal },
      ),
    };
  })();

  return (
    <SettingSection
      id={isWebRtc ? 'grp-rtc-access' : 'grp-access'}
      step={isWebRtc ? '03' : '04'}
      accent="var(--wcs-success)"
      title={intl.formatMessage({
        id: 'pages.webClientSettings.section.access',
        defaultMessage: 'Permissions & Target Device',
      })}
      description={
        isWebRtc
          ? intl.formatMessage({
              id: 'pages.webClientSettings.rtc.accessDesc',
              defaultMessage:
                'Checks account permissions and target device WebRTC P2P readiness.',
            })
          : intl.formatMessage({
              id: 'pages.webClientSettings.section.accessDesc',
              defaultMessage:
                'Checks your account permissions and target device readiness.',
            })
      }
      helpKey={isWebRtc ? 'rtc_req' : 'peer'}
      focused={focused}
    >
      <div className={styles.fieldStack}>
        {/* Current Viewer Permission Self-Check */}
        <div className={styles.rowBetween}>
          <span className={styles.fieldLabel}>
            {intl.formatMessage(
              {
                id: 'pages.webClientSettings.access.currentAccount',
                defaultMessage: 'Current Account ({name})',
              },
              { name: viewerDisplayName || '-' },
            )}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span
              className={classNames(
                styles.pill,
                viewer.canConnect ? styles.pillOk : styles.pillError,
              )}
            >
              ●{' '}
              {viewer.canConnect
                ? intl.formatMessage({
                    id: 'pages.webClientSettings.access.remoteOk',
                    defaultMessage: 'Web Control: Granted',
                  })
                : intl.formatMessage({
                    id: 'pages.webClientSettings.access.remoteMissing',
                    defaultMessage: 'Web Control: Not Granted',
                  })}
            </span>
            {isWebRtc ? (
              <span
                className={classNames(
                  styles.pill,
                  !viewer.canConnect
                    ? styles.pillError
                    : rtcEnabled
                      ? styles.pillOk
                      : styles.pillIdle,
                )}
              >
                ●{' '}
                {!viewer.canConnect
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.rtc.permMissing',
                      defaultMessage: 'WebRTC P2P: Requires Web Control',
                    })
                  : rtcEnabled
                    ? intl.formatMessage({
                        id: 'pages.webClientSettings.rtc.permReady',
                        defaultMessage: 'WebRTC P2P: Allowed',
                      })
                    : intl.formatMessage({
                        id: 'pages.webClientSettings.rtc.permPolicyOff',
                        defaultMessage: 'WebRTC P2P: Policy Off',
                      })}
              </span>
            ) : (
              <span
                className={classNames(
                  styles.pill,
                  viewer.canFileTransfer ? styles.pillOk : styles.pillIdle,
                )}
              >
                ●{' '}
                {viewer.canFileTransfer
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.access.fileOk',
                      defaultMessage: 'File Transfer: Granted',
                    })
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.access.fileMissing',
                      defaultMessage: 'File Transfer: Not Granted',
                    })}
              </span>
            )}
          </div>
        </div>

        {/* Conditional Banner: Role-Management Jump ONLY when viewer.canManageRoles === true */}
        {!viewer.canConnect && (
          <div className={classNames(styles.permBanner, styles.pillError)}>
            <span>
              {viewer.canManageRoles
                ? intl.formatMessage({
                    id: 'pages.webClientSettings.access.missingCanManage',
                    defaultMessage:
                      'Your account does not yet have Web Remote Control permission.',
                  })
                : intl.formatMessage({
                    id: 'pages.webClientSettings.access.missingAskAdmin',
                    defaultMessage:
                      'Your account lacks Web Remote Control permission. Please request access from an administrator.',
                  })}
            </span>
            {viewer.canManageRoles && (
              <button
                type="button"
                className={styles.linkBtn}
                style={{ color: 'inherit', fontWeight: 600 }}
                onClick={() => history.push('/roles')}
              >
                {intl.formatMessage({
                  id: 'pages.webClientSettings.access.goRoles',
                  defaultMessage: 'Edit in Role Management ›',
                })}
              </button>
            )}
          </div>
        )}

        {/* Multi-Factor Target Device Readiness */}
        <div className={classNames(styles.fieldStack, styles.dividerTop)}>
          <div className={styles.rowBetween}>
            <span className={styles.fieldLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.access.deviceCheck',
                defaultMessage: 'Target Device Diagnostics',
              })}
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <Select
                size="small"
                aria-label={intl.formatMessage({
                  id: 'pages.webClientSettings.access.deviceCheck',
                  defaultMessage: 'Target Device Diagnostics',
                })}
                allowClear
                showSearch
                filterOption={onSearchDevices ? false : undefined}
                optionFilterProp="label"
                loading={devicesLoading}
                style={{ minWidth: 200 }}
                placeholder={intl.formatMessage({
                  id: 'pages.webClientSettings.access.selectDevice',
                  defaultMessage: 'Select a device to inspect',
                })}
                value={selectedDeviceUuid}
                options={deviceOptions}
                onSearch={onSearchDevices}
                onPopupScroll={onDevicePopupScroll}
                onChange={onSelectDevice}
              />
              {statusBadge && (
                <span className={classNames(styles.pill, statusBadge.pillCls)}>
                  ● {statusBadge.label}
                </span>
              )}
              {isWebRtc && webrtc?.onRunP2pProbe && (
                <Tooltip
                  title={
                    webrtc.isDirty
                      ? intl.formatMessage({
                          id: 'pages.webClientSettings.rtc.p2pProbeSaveFirst',
                          defaultMessage:
                            'Save settings first before running a live P2P handshake test.',
                        })
                      : !webrtc.masterEnabled || !rtcEnabled
                        ? intl.formatMessage({
                            id: 'pages.webClientSettings.rtc.p2pProbeEnableFirst',
                            defaultMessage:
                              'Enable Web Client and WebRTC first.',
                          })
                        : !viewer.canConnect
                          ? intl.formatMessage({
                              id: 'pages.webClientSettings.rtc.p2pProbeNoPerm',
                              defaultMessage:
                                'Web Remote Control permission is required.',
                            })
                          : undefined
                  }
                >
                  <Button
                    size="small"
                    icon={<ThunderboltOutlined />}
                    loading={webrtc.p2pProbing}
                    disabled={
                      !deviceEval.hasDevice ||
                      !viewer.canConnect ||
                      !rtcEnabled ||
                      !webrtc.masterEnabled ||
                      !rtcIceValid ||
                      Boolean(webrtc.isDirty)
                    }
                    onClick={webrtc.onRunP2pProbe}
                  >
                    {intl.formatMessage({
                      id: 'pages.webClientSettings.rtc.p2pProbeBtn',
                      defaultMessage: 'Test P2P Handshake',
                    })}
                  </Button>
                </Tooltip>
              )}
            </div>
          </div>

          {deviceEval.hasDevice ? (
            <>
              <div className={styles.checkGrid}>
                {checkItems.map((c) => (
                  <div key={c.key} className={styles.checkCell}>
                    <span className={styles.checkLabel}>{c.label}</span>
                    <div
                      className={classNames(
                        styles.checkValue,
                        toneTextClass(c.tone),
                      )}
                      title={c.text}
                    >
                      <span
                        className={classNames(
                          styles.pingCore,
                          toneDotClass(c.tone),
                        )}
                        style={{ width: 6, height: 6, flexShrink: 0 }}
                      />
                      <span>{c.text}</span>
                    </div>
                  </div>
                ))}
              </div>
              {isWebRtc && (
                <P2pProbeResultBanner
                  probing={webrtc?.p2pProbing}
                  probe={webrtc?.p2pProbe}
                />
              )}
            </>
          ) : (
            <div style={{ color: 'var(--wcs-muted)' }}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.access.noDevicesHint',
                defaultMessage:
                  'Select a registered device above to inspect its 4 readiness factors individually.',
              })}
            </div>
          )}
        </div>
      </div>
    </SettingSection>
  );
};
