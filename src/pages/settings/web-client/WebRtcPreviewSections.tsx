import { useIntl } from '@umijs/max';
import { Input, Switch } from 'antd';
import classNames from 'classnames';
import React from 'react';
import type { IceProbeResult } from '@/features/web-client/core/ice-probe';
import type { P2pHandshakeProbeResult } from '@/features/web-client/core/p2p-probe';
import { ICE_LIMITS } from '@/features/web-client/core/profile';
import { AccessSection } from './AccessSection';
import { SettingSection } from './helpContent';
import type {
  EvaluatedDeviceReadiness,
  IceValidationErrorReason,
} from './helpers';
import styles from './index.less';
import { buildIceProbeDiagText } from './statusDerived';
import type { DeviceOption } from './types';

export interface WebRtcPreviewSectionsProps {
  focusedGroup: string | null;
  loadFailed: boolean;
  masterEnabled: boolean;
  isDirty: boolean;
  webrtcEnabled: boolean;
  onWebRtcEnabledChange: (checked: boolean) => void;
  viewerDisplayName: string;
  viewer: API.WebClientViewerPermissions;
  deviceOptions: DeviceOption[];
  devicesLoading?: boolean;
  selectedDeviceUuid: string | undefined;
  deviceEval: EvaluatedDeviceReadiness;
  onSelectDevice: (uuid: string | undefined) => void;
  onSearchDevices?: (value: string) => void;
  onDevicePopupScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  iceServersText: string;
  iceValid: boolean;
  iceReason?: IceValidationErrorReason;
  iceCount: number;
  iceProbing: boolean;
  iceProbe: IceProbeResult | undefined;
  p2pProbing: boolean;
  p2pProbe: P2pHandshakeProbeResult | undefined;
  onRunP2pProbe: () => void;
  onIceServersChange: (value: string) => void;
}

export const WebRtcPreviewSections: React.FC<WebRtcPreviewSectionsProps> = ({
  focusedGroup,
  loadFailed,
  masterEnabled,
  isDirty,
  webrtcEnabled,
  onWebRtcEnabledChange,
  viewerDisplayName,
  viewer,
  deviceOptions,
  devicesLoading = false,
  selectedDeviceUuid,
  deviceEval,
  onSelectDevice,
  onSearchDevices,
  onDevicePopupScroll,
  iceServersText,
  iceValid,
  iceReason,
  iceCount,
  iceProbing,
  iceProbe,
  p2pProbing,
  p2pProbe,
  onRunP2pProbe,
  onIceServersChange,
}) => {
  const intl = useIntl();
  const iceDiag = buildIceProbeDiagText({
    intl,
    webrtcEnabled,
    iceValid,
    iceReason,
    iceProbing,
    iceProbe,
  });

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
        <div className={styles.fieldStack}>
          <div className={styles.toggleRow}>
            <div className={styles.fieldStack} style={{ gap: 4, flex: 1 }}>
              <label htmlFor="fWebRtcEnabled" className={styles.fieldLabel}>
                {intl.formatMessage({
                  id: 'pages.webClientSettings.rtc.toggleLabel',
                  defaultMessage:
                    'Allow browsers to attempt WebRTC P2P direct connections',
                })}
              </label>
              <span
                style={{
                  color: 'var(--wcs-muted)',
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {intl.formatMessage({
                  id: 'pages.webClientSettings.rtc.toggleDesc',
                  defaultMessage:
                    'Automatically falls back to the hbbr relay after 2.5 seconds if hole-punching fails.',
                })}
              </span>
            </div>
            <Switch
              id="fWebRtcEnabled"
              style={{ flexShrink: 0, marginTop: 2 }}
              checked={webrtcEnabled}
              disabled={loadFailed}
              onChange={onWebRtcEnabledChange}
            />
          </div>
          {webrtcEnabled && (
            <div className={styles.inlineHint}>
              {intl.formatMessage({
                id: 'pages.webClientSettings.rtc.boundaryNote',
                defaultMessage:
                  'P2P media bypasses Console: standard browsers poll revocation status every 15s and cooperatively disconnect, but Console cannot force-cut a modified client at the network layer. Keep WebRTC off if strict server-enforced cutoff is required. TURN credentials are only delivered to authorized browsers when enabled.',
              })}
            </div>
          )}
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
            <span
              className={classNames(
                styles.pill,
                !iceValid
                  ? styles.pillError
                  : iceCount > 0
                    ? styles.pillOk
                    : styles.pillIdle,
              )}
            >
              {!iceValid
                ? iceReason === 'too_long'
                  ? intl.formatMessage(
                      {
                        id: 'pages.webClientSettings.rtc.iceTooLong',
                        defaultMessage: 'Exceeds {max} chars',
                      },
                      { max: ICE_LIMITS.maxTextLength },
                    )
                  : iceReason === 'too_many'
                    ? intl.formatMessage(
                        {
                          id: 'pages.webClientSettings.rtc.iceTooMany',
                          defaultMessage: 'Exceeds {max} entries',
                        },
                        { max: ICE_LIMITS.count },
                      )
                    : intl.formatMessage({
                        id: 'pages.webClientSettings.rtc.iceInvalid',
                        defaultMessage: 'Invalid ICE syntax',
                      })
                : iceCount > 0
                  ? intl.formatMessage(
                      {
                        id: 'pages.webClientSettings.rtc.siteWideCustom',
                        defaultMessage: 'Site-wide · {count} custom',
                      },
                      { count: iceCount },
                    )
                  : intl.formatMessage({
                      id: 'pages.webClientSettings.rtc.siteWideDefault',
                      defaultMessage: 'Site-wide · Built-in STUN',
                    })}
            </span>
          </div>
          <Input.TextArea
            id="fIceServers"
            rows={2}
            disabled={loadFailed}
            status={!iceValid ? 'error' : undefined}
            className={styles.mono}
            value={iceServersText}
            count={{
              max: ICE_LIMITS.maxTextLength,
              strategy: (value) => value.trim().length,
              show: ({ count, maxLength }) =>
                count > 0 ? `${count} / ${maxLength}` : '',
            }}
            onChange={(e) => onIceServersChange(e.target.value)}
            placeholder={intl.formatMessage({
              id: 'pages.webClientSettings.rtc.icePlaceholder',
              defaultMessage:
                'Leave blank for built-in public STUN; custom entries replace defaults (include STUN alongside turn:turn.example.com:3478 user pass)',
            })}
          />
          <div
            className={classNames(
              styles.checkValue,
              iceDiag.tone === 'ok'
                ? styles.toneOk
                : iceDiag.tone === 'warn'
                  ? styles.toneWarn
                  : iceDiag.tone === 'error'
                    ? styles.toneError
                    : styles.toneIdle,
            )}
          >
            <span
              className={classNames(
                styles.pingCore,
                iceDiag.tone === 'ok'
                  ? styles.dotOk
                  : iceDiag.tone === 'warn'
                    ? styles.dotWarn
                    : iceDiag.tone === 'error'
                      ? styles.dotError
                      : styles.dotIdle,
              )}
              style={{ width: 6, height: 6, flexShrink: 0 }}
            />
            <span style={{ whiteSpace: 'normal' }}>{iceDiag.text}</span>
          </div>
        </div>
      </SettingSection>

      <AccessSection
        mode="webrtc"
        focused={focusedGroup === 'grp-rtc-access'}
        viewerDisplayName={viewerDisplayName}
        viewer={viewer}
        deviceOptions={deviceOptions}
        devicesLoading={devicesLoading}
        selectedDeviceUuid={selectedDeviceUuid}
        deviceEval={deviceEval}
        webrtc={{
          enabled: webrtcEnabled,
          iceValid,
          iceProbing,
          iceProbe,
          p2pProbing,
          p2pProbe,
          isDirty,
          masterEnabled,
          onRunP2pProbe,
        }}
        onSelectDevice={onSelectDevice}
        onSearchDevices={onSearchDevices}
        onDevicePopupScroll={onDevicePopupScroll}
      />
    </div>
  );
};
