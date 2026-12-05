import { useIntl } from '@umijs/max';
import { Input } from 'antd';
import classNames from 'classnames';
import React from 'react';
import type { EvaluatedDeviceReadiness } from './helpers';
import { SettingSection } from './helpContent';
import styles from './index.less';

export interface WebRtcPreviewSectionsProps {
  focusedGroup: string | null;
  loadFailed?: boolean;
  selectedDeviceItem: API.DeviceItem | undefined;
  peerName: string;
  deviceEval: EvaluatedDeviceReadiness;
  iceServersText: string;
  onIceServersChange: (value: string) => void;
}

export const WebRtcPreviewSections: React.FC<WebRtcPreviewSectionsProps> = ({
  focusedGroup,
  loadFailed = false,
  selectedDeviceItem,
  peerName,
  deviceEval,
  iceServersText,
  onIceServersChange,
}) => {
  const intl = useIntl();

  return (
    <div className={styles.formSurface}>
      <SettingSection
        id="grp-rtc-policy"
        step="01"
        accent="var(--wcs-primary)"
        title={intl.formatMessage({
          id: 'pages.webClientSettings.rtc.policyTitle',
          defaultMessage: 'WebRTC P2P Strategy',
        })}
        description={intl.formatMessage({
          id: 'pages.webClientSettings.rtc.policyDesc',
          defaultMessage:
            'Direct P2P first, seamless relay fallback on failure.',
        })}
        helpKey="rtc_policy"
        focused={focusedGroup === 'grp-rtc-policy'}
      >
        <div className={styles.rowBetween}>
          <div className={styles.fieldStack} style={{ gap: 4 }}>
            <span className={styles.fieldLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.toggleLabel',
                defaultMessage:
                  'Allow browsers to attempt WebRTC P2P direct connections',
              })}
            </span>
            <span style={{ color: 'var(--wcs-muted)', fontSize: 12 }}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.toggleDesc',
                defaultMessage:
                  'Automatically falls back to the hbbr relay after 2.5 seconds if hole-punching fails.',
              })}
            </span>
          </div>
          <span className={classNames(styles.pill, styles.pillPrimary)}>
            {intl.formatMessage({
              id: 'pages.webClientSettings.tab.plannedTag',
              defaultMessage: 'Stage 3 Plan',
            })}
          </span>
        </div>
      </SettingSection>

      <SettingSection
        id="grp-rtc-ice"
        step="02"
        accent="var(--wcs-orange)"
        title={intl.formatMessage({
          id: 'pages.webClientSettings.rtc.iceTitle',
          defaultMessage: 'STUN / TURN Servers',
        })}
        description={intl.formatMessage({
          id: 'pages.webClientSettings.rtc.iceDesc',
          defaultMessage:
            'Helps peers discover public NAT addresses for hole-punching.',
        })}
        helpKey="rtc_ice"
        focused={focusedGroup === 'grp-rtc-ice'}
      >
        <div className={styles.fieldStack}>
          <div className={styles.rowBetween}>
            <span className={styles.fieldLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.iceField',
                defaultMessage: 'ICE Server List (Optional)',
              })}
            </span>
            <span style={{ color: 'var(--wcs-muted)' }}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.stage3Persist',
                defaultMessage: 'Site-wide persistence in Stage 3',
              })}
            </span>
          </div>
          <Input.TextArea
            id="fIceServers"
            rows={2}
            className={styles.mono}
            disabled={loadFailed}
            value={iceServersText}
            onChange={(e) => onIceServersChange(e.target.value)}
            placeholder={intl.formatMessage({
              id: 'pages.webClientSettings.rtc.icePlaceholder',
              defaultMessage:
                'Leave blank for built-in public STUN; custom entries replace defaults (include STUN alongside turn:turn.example.com:3478)',
            })}
          />
        </div>
      </SettingSection>

      <SettingSection
        id="grp-rtc-req"
        step="03"
        accent="var(--wcs-success)"
        title={intl.formatMessage({
          id: 'pages.webClientSettings.rtc.deviceTitle',
          defaultMessage: 'Observed Device Check',
        })}
        description={intl.formatMessage({
          id: 'pages.webClientSettings.rtc.deviceDesc',
          defaultMessage: 'Checks whether the observed device supports WebRTC.',
        })}
        helpKey="rtc_req"
        focused={focusedGroup === 'grp-rtc-req'}
      >
        <div className={styles.rtcCheckGrid}>
          <div className={styles.checkCell}>
            <span className={styles.checkLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.topo.observeDevice',
                defaultMessage: 'Observe Device',
              })}
            </span>
            <div className={styles.checkValue}>
              <span>
                {selectedDeviceItem
                  ? `${peerName} (${selectedDeviceItem.id})`
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.topo.noDeviceSelected',
                      defaultMessage: 'None Selected',
                    })}
              </span>
            </div>
          </div>

          <div className={styles.checkCell}>
            <span className={styles.checkLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.versionReq',
                defaultMessage: 'Client Version',
              })}
            </span>
            <div
              className={classNames(
                styles.checkValue,
                !deviceEval.hasDevice
                  ? styles.toneIdle
                  : deviceEval.webrtcCapable
                    ? styles.toneOk
                    : styles.toneWarn,
              )}
            >
              <span>
                {!deviceEval.hasDevice
                  ? 'RustDesk 1.5.0+'
                  : deviceEval.webrtcCapable
                    ? `v${deviceEval.version} · ${intl.formatMessage({
                        id: 'pages.webClientSettings.rtc.supportedShort',
                        defaultMessage: 'P2P Ready',
                      })}`
                    : `${deviceEval.version ? `v${deviceEval.version}` : '< 1.5.0'} · ${intl.formatMessage(
                        {
                          id: 'pages.webClientSettings.rtc.fallbackShort',
                          defaultMessage: 'Relay Only',
                        },
                      )}`}
              </span>
            </div>
          </div>

          <div className={styles.checkCell}>
            <span className={styles.checkLabel}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.expectedRoute',
                defaultMessage: 'Expected Route',
              })}
            </span>
            <div
              className={classNames(
                styles.checkValue,
                deviceEval.hasDevice &&
                  deviceEval.webrtcCapable &&
                  deviceEval.allReady
                  ? styles.tonePrimary
                  : styles.toneIdle,
              )}
            >
              <span>
                {!deviceEval.hasDevice
                  ? intl.formatMessage({
                      id: 'pages.webClientSettings.rtc.routeP2p',
                      defaultMessage: 'P2P First (2.5s Fallback)',
                    })
                  : !deviceEval.allReady
                    ? intl.formatMessage({
                        id: 'pages.webClientSettings.overall.deviceNotReady',
                        defaultMessage: 'Device Not Ready',
                      })
                    : deviceEval.webrtcCapable
                      ? intl.formatMessage({
                          id: 'pages.webClientSettings.rtc.routeP2p',
                          defaultMessage: 'P2P First (2.5s Fallback)',
                        })
                      : intl.formatMessage({
                          id: 'pages.webClientSettings.rtc.routeRelay',
                          defaultMessage: 'Controlled Relay',
                        })}
              </span>
            </div>
          </div>
        </div>
      </SettingSection>
    </div>
  );
};
