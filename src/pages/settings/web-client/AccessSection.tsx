import { history, useIntl } from '@umijs/max';
import { Select } from 'antd';
import classNames from 'classnames';
import React from 'react';
import type { EvaluatedDeviceReadiness } from './helpers';
import { SettingSection } from './helpContent';
import styles from './index.less';
import type { DeviceOption } from './types';

export interface AccessSectionProps {
  focused: boolean;
  viewerDisplayName: string;
  viewer: API.WebClientViewerPermissions;
  deviceOptions: DeviceOption[];
  devicesLoading?: boolean;
  selectedDeviceUuid: string | undefined;
  deviceEval: EvaluatedDeviceReadiness;
  onSelectDevice: (uuid: string | undefined) => void;
  onSearchDevices?: (value: string) => void;
  onDevicePopupScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
}

export const AccessSection: React.FC<AccessSectionProps> = ({
  focused,
  viewerDisplayName,
  viewer,
  deviceOptions,
  devicesLoading = false,
  selectedDeviceUuid,
  deviceEval,
  onSelectDevice,
  onSearchDevices,
  onDevicePopupScroll,
}) => {
  const intl = useIntl();

  return (
    <SettingSection
      id="grp-access"
      step="04"
      accent="var(--wcs-success)"
      title={intl.formatMessage({
        id: 'pages.webClientSettings.section.access',
        defaultMessage: 'Permissions & Target Device',
      })}
      description={intl.formatMessage({
        id: 'pages.webClientSettings.section.accessDesc',
        defaultMessage:
          'Checks your account permissions and target device readiness.',
      })}
      helpKey="peer"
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
              {deviceEval.hasDevice &&
                (() => {
                  const hasDeviceFailure = deviceEval.checks.some(
                    (c) => c.tone === 'error',
                  );
                  return (
                    <span
                      className={classNames(
                        styles.pill,
                        deviceEval.allReady
                          ? styles.pillOk
                          : hasDeviceFailure
                            ? styles.pillError
                            : styles.pillIdle,
                      )}
                    >
                      ●{' '}
                      {deviceEval.allReady
                        ? intl.formatMessage(
                            {
                              id: 'pages.webClientSettings.access.deviceReadyCount',
                              defaultMessage: 'Ready ({passed}/{total})',
                            },
                            {
                              passed: deviceEval.passed,
                              total: deviceEval.total,
                            },
                          )
                        : hasDeviceFailure
                          ? intl.formatMessage(
                              {
                                id: 'pages.webClientSettings.access.deviceBlockedCount',
                                defaultMessage: 'Blocked ({passed}/{total})',
                              },
                              {
                                passed: deviceEval.passed,
                                total: deviceEval.total,
                              },
                            )
                          : intl.formatMessage({
                              id: 'pages.webClientSettings.deviceCheck.unverified',
                              defaultMessage: 'Pending Probe',
                            })}
                    </span>
                  );
                })()}
            </div>
          </div>

          {deviceEval.hasDevice ? (
            <div className={styles.checkGrid}>
              {deviceEval.checks.map((c) => (
                <div key={c.key} className={styles.checkCell}>
                  <span className={styles.checkLabel}>
                    {intl.formatMessage({
                      id: `pages.webClientSettings.deviceCheck.label.${c.key}`,
                      defaultMessage: c.key,
                    })}
                  </span>
                  <div
                    className={classNames(
                      styles.checkValue,
                      c.tone === 'ok'
                        ? styles.toneOk
                        : c.tone === 'error'
                          ? styles.toneError
                          : styles.toneIdle,
                    )}
                  >
                    <span
                      className={classNames(
                        styles.pingCore,
                        c.tone === 'ok'
                          ? styles.dotOk
                          : c.tone === 'error'
                            ? styles.dotError
                            : styles.dotIdle,
                      )}
                      style={{ width: 6, height: 6, flexShrink: 0 }}
                    />
                    <span>
                      {intl.formatMessage({
                        id: `pages.webClientSettings.${c.detailKey}`,
                        defaultMessage: c.detailKey,
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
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
