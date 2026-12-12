import {
  DeleteOutlined,
  DownloadOutlined,
  HistoryOutlined,
  MinusCircleOutlined,
  PlusCircleOutlined,
  SelectOutlined,
} from '@ant-design/icons';
import type { ActionType } from '@ant-design/pro-components';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { FormattedMessage, useAccess, useIntl } from '@umijs/max';
import { App, Button, Popconfirm, Space } from 'antd';
import dayjs from 'dayjs';
import React, { useRef, useState } from 'react';
import { getDeviceColumns } from '@/components/DeviceSelectTable/columns';
import {
  batchUpdateDeviceStatus,
  deleteDevice,
  getAdminDeviceList,
} from '@/services/rustdesk-console/device';
import { removeDeviceFromGroup } from '@/services/rustdesk-console/deviceGroup';
import { buildCsv, downloadCsv } from '@/utils/csv';
import { DEFAULT_PAGINATION, toTableResult } from '@/utils/pagination';
import { toTableSortParams } from '@/utils/tableSort';
import { getActionColumn } from './columns';
import DeletedDevicesModal from './components/DeletedDevicesModal';
import EditDeviceModal from './components/EditDeviceModal';
import ImportDevicesModal from './components/ImportDevicesModal';
import PresenceAlert from './components/PresenceAlert';

export interface DeviceListProps {
  deviceGroupGuid?: string;
  title?: string;
  onBack?: () => void;
}

const DeviceList: React.FC<DeviceListProps> = ({
  deviceGroupGuid,
  title,
  onBack,
}) => {
  const intl = useIntl();
  const { message: msgApi, modal } = App.useApp();
  const access = useAccess();
  const actionRef = useRef<ActionType>(null);
  const searchParamsRef = useRef<Record<string, unknown>>({});
  const sortParamsRef = useRef<API.DeviceSortParams>({});

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<API.DeviceItem | null>(
    null,
  );
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [deletedDevicesVisible, setDeletedDevicesVisible] = useState(false);

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [selectedRows, setSelectedRows] = useState<API.DeviceItem[]>([]);
  const [batchRemoving, setBatchRemoving] = useState(false);
  const [batchStatusUpdating, setBatchStatusUpdating] = useState(false);
  const [hasDisabledDevice, setHasDisabledDevice] = useState(false);
  const [presenceDiagnostics, setPresenceDiagnostics] =
    useState<API.DevicePresenceDiagnostics | null>(null);

  const handleEnable = async (guid: string) => {
    try {
      const result = await batchUpdateDeviceStatus({
        guids: [guid],
        status: 'enabled',
      });
      if (result.failedCount > 0) {
        msgApi.warning(
          intl.formatMessage({
            id: 'pages.devices.enableFailed',
            defaultMessage: 'Failed to enable device',
          }),
        );
      } else {
        msgApi.success(
          intl.formatMessage({
            id: 'pages.devices.enableSuccess',
            defaultMessage: 'Device enabled',
          }),
        );
      }
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.enableFailed',
          defaultMessage: 'Failed to enable device',
        }),
      );
    }
  };

  const handleDisable = async (guid: string) => {
    try {
      const result = await batchUpdateDeviceStatus({
        guids: [guid],
        status: 'disabled',
      });
      if (result.failedCount > 0) {
        msgApi.warning(
          intl.formatMessage({
            id: 'pages.devices.disableFailed',
            defaultMessage: 'Failed to disable device',
          }),
        );
      } else {
        msgApi.success(
          intl.formatMessage({
            id: 'pages.devices.disableSuccess',
            defaultMessage: 'Device disabled',
          }),
        );
      }
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.disableFailed',
          defaultMessage: 'Failed to disable device',
        }),
      );
    }
  };

  const handleDelete = async (guid: string) => {
    try {
      const result = await deleteDevice(guid);
      // The device is deleted even when the hbbs ban or ID release failed, but
      // the operator should know to check Deleted Devices before assuming the
      // ID is reusable.
      const partiallyApplied =
        result?.protocolEnforcement?.enforced === false ||
        result?.idRelease?.enforced === false;
      if (partiallyApplied) {
        // A group-scoped operator can delete but cannot open Deleted Devices,
        // which requires a global devices.delete scope.
        msgApi.warning(
          access.canManageDeletedDevices
            ? intl.formatMessage({
                id: 'pages.devices.deletePartialWarning',
                defaultMessage:
                  'Device deleted, but the server-side ban or ID release was not fully applied. Check Deleted Devices for details.',
              })
            : intl.formatMessage({
                id: 'pages.devices.deletePartialWarningNoAccess',
                defaultMessage:
                  'Device deleted, but the server-side ban or ID release was not fully applied. Contact an administrator with global device-delete permission.',
              }),
        );
      } else {
        msgApi.success(
          intl.formatMessage({
            id: 'pages.devices.deleteSuccess',
            defaultMessage: 'Device deleted',
          }),
        );
      }
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.deleteFailed',
          defaultMessage: 'Failed to delete device',
        }),
      );
    }
  };

  const handleRemoveFromGroup = async (deviceId: string) => {
    if (!deviceGroupGuid) return;
    try {
      await removeDeviceFromGroup(deviceGroupGuid, [deviceId]);
      msgApi.success(
        intl.formatMessage({
          id: 'pages.devices.removeFromGroupSuccess',
          defaultMessage: 'Device removed from group',
        }),
      );
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.removeFromGroupFailed',
          defaultMessage: 'Failed to remove device from group',
        }),
      );
    }
  };

  const handleBatchEnable = async () => {
    if (selectedRows.length === 0) return;
    setBatchStatusUpdating(true);
    try {
      const guids = selectedRows.map((row) => row.guid);
      const result = await batchUpdateDeviceStatus({
        guids,
        status: 'enabled',
      });
      if (result.failedCount > 0) {
        msgApi.warning(
          intl.formatMessage(
            {
              id: 'pages.devices.batchEnablePartialFailed',
              defaultMessage:
                'Successfully enabled {success} device(s), {failed} failed',
            },
            { success: result.succeededCount, failed: result.failedCount },
          ),
        );
      } else {
        msgApi.success(
          intl.formatMessage(
            {
              id: 'pages.devices.batchEnableSuccess',
              defaultMessage: 'Successfully enabled {count} device(s)',
            },
            { count: result.succeededCount },
          ),
        );
      }
      setSelectedRowKeys([]);
      setSelectedRows([]);
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.batchEnableFailed',
          defaultMessage: 'Failed to enable devices',
        }),
      );
    } finally {
      setBatchStatusUpdating(false);
    }
  };

  const handleBatchDisable = async () => {
    if (selectedRows.length === 0) return;
    setBatchStatusUpdating(true);
    try {
      const guids = selectedRows.map((row) => row.guid);
      const result = await batchUpdateDeviceStatus({
        guids,
        status: 'disabled',
      });
      if (result.failedCount > 0) {
        msgApi.warning(
          intl.formatMessage(
            {
              id: 'pages.devices.batchDisablePartialFailed',
              defaultMessage:
                'Successfully disabled {success} device(s), {failed} failed',
            },
            { success: result.succeededCount, failed: result.failedCount },
          ),
        );
      } else {
        msgApi.success(
          intl.formatMessage(
            {
              id: 'pages.devices.batchDisableSuccess',
              defaultMessage: 'Successfully disabled {count} device(s)',
            },
            { count: result.succeededCount },
          ),
        );
      }
      setSelectedRowKeys([]);
      setSelectedRows([]);
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.batchDisableFailed',
          defaultMessage: 'Failed to disable devices',
        }),
      );
    } finally {
      setBatchStatusUpdating(false);
    }
  };

  const handleBatchRemoveFromGroup = async () => {
    if (!deviceGroupGuid || selectedRows.length === 0) return;
    setBatchRemoving(true);
    try {
      const deviceIds = selectedRows.map((row) => row.id);
      await removeDeviceFromGroup(deviceGroupGuid, deviceIds);
      msgApi.success(
        intl.formatMessage(
          {
            id: 'pages.devices.batchRemoveFromGroupSuccess',
            defaultMessage: 'Successfully removed {count} device(s) from group',
          },
          { count: selectedRows.length },
        ),
      );
      setSelectedRowKeys([]);
      setSelectedRows([]);
      actionRef.current?.reload();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.batchRemoveFromGroupFailed',
          defaultMessage: 'Failed to remove devices from group',
        }),
      );
    } finally {
      setBatchRemoving(false);
    }
  };

  const handleExportCsv = async () => {
    modal.confirm({
      title: intl.formatMessage({
        id: 'pages.devices.exportCsv',
        defaultMessage: 'Export CSV',
      }),
      content: intl.formatMessage({
        id: 'pages.audits.exportConfirmContent',
        defaultMessage: 'Export up to 1000 records. Continue?',
      }),
      okText: intl.formatMessage({
        id: 'pages.common.confirm',
        defaultMessage: 'Yes',
      }),
      cancelText: intl.formatMessage({
        id: 'pages.common.cancel',
        defaultMessage: 'No',
      }),
      onOk: async () => {
        try {
          const params = searchParamsRef.current;
          const sortParams = sortParamsRef.current;
          const allDevices: API.DeviceItem[] = [];
          let total = 0;
          const pageSize = 100;
          let current = 0;

          do {
            current++;
            const result = await getAdminDeviceList({
              current,
              pageSize,
              id: params.id as string | undefined,
              status: params.status as string | undefined,
              is_online: params.is_online as string | undefined,
              device_name: params.device_name as string | undefined,
              user_name: params.user_name as string | undefined,
              os: params.os as string | undefined,
              device_group_name: params.device_group_name_search as
                | string
                | undefined,
              device_group_guid: deviceGroupGuid,
              ...sortParams,
            });
            const tableResult = toTableResult(result);
            if (total === 0) total = tableResult.total;
            allDevices.push(...tableResult.data);
          } while (current < 10 && pageSize * current < total);

          if (allDevices.length === 0) {
            msgApi.warning(
              intl.formatMessage({
                id: 'pages.audits.noDataToExport',
                defaultMessage: 'No data to export',
              }),
            );
            return;
          }

          const headers = [
            'ID',
            'Device',
            'User',
            'Group',
            'Status',
            'Online',
            'IP',
            'OS',
            'CPU',
            'Memory',
            'Version',
            'Note',
          ];
          const rows = allDevices.map((d) => [
            d.id ?? '',
            d.info?.username && d.info?.device_name
              ? `${d.info.username}@${d.info.device_name}`
              : d.info?.device_name || d.info?.username || '',
            d.user_name ?? '',
            d.device_group_name ?? '',
            d.status === 1
              ? intl.formatMessage({
                  id: 'pages.devices.statusNormal',
                  defaultMessage: 'Normal',
                })
              : intl.formatMessage({
                  id: 'pages.devices.statusDisabled',
                  defaultMessage: 'Disabled',
                }),
            d.is_online
              ? intl.formatMessage({
                  id: 'pages.devices.online',
                  defaultMessage: 'Online',
                })
              : intl.formatMessage({
                  id: 'pages.devices.offline',
                  defaultMessage: 'Offline',
                }),
            d.info?.ip ?? '',
            d.info?.os ?? '',
            d.info?.cpu ?? '',
            d.info?.memory ?? '',
            d.info?.version ?? '',
            d.note ?? '',
          ]);

          const csv = buildCsv(headers, rows);
          downloadCsv(
            `devices-${dayjs().format('YYYY-MM-DD-HHmmss')}.csv`,
            csv,
          );
          msgApi.success(
            intl.formatMessage(
              {
                id: 'pages.devices.exportCsvSuccess',
                defaultMessage: 'Exported {count} device(s) to CSV',
              },
              { count: allDevices.length },
            ),
          );
        } catch {
          msgApi.error(
            intl.formatMessage({
              id: 'pages.devices.exportCsvFailed',
              defaultMessage: 'Failed to export CSV',
            }),
          );
        }
      },
    });
  };

  // Use shared columns definition and add action column
  const baseColumns = getDeviceColumns();

  // Filter out device group column if deviceGroupGuid is provided
  const filteredColumns = deviceGroupGuid
    ? baseColumns.filter(
        (col) =>
          col.dataIndex !== 'device_group_name' &&
          col.dataIndex !== 'device_group_name_search',
      )
    : baseColumns;

  const actionWidth = deviceGroupGuid ? 90 : hasDisabledDevice ? 240 : 170;

  const actionColumn = getActionColumn(
    {
      onEdit: (record) => {
        setEditingRecord(record);
        setEditModalVisible(true);
      },
      onEnable: handleEnable,
      onDisable: handleDisable,
      onDelete: handleDelete,
      onRemoveFromGroup: handleRemoveFromGroup,
      deviceGroupGuid,
      canEdit: access.canDevicesEdit,
      canStatus: access.canDevicesStatus,
      canDelete: access.canDevicesDelete,
      canManageGroup: access.isSuperAdmin,
    },
    actionWidth,
  );

  const columns = [...filteredColumns, actionColumn];

  return (
    <PageContainer
      title={
        title || (
          <FormattedMessage
            id="pages.devices.list"
            defaultMessage="Device List"
          />
        )
      }
      onBack={onBack}
    >
      <PresenceAlert diagnostics={presenceDiagnostics} />
      <ProTable<API.DeviceItem>
        headerTitle={
          <FormattedMessage
            id="pages.devices.list"
            defaultMessage="Device List"
          />
        }
        columnsState={{
          persistenceType: 'localStorage',
          persistenceKey: 'device_list_columns_state',
        }}
        actionRef={actionRef}
        rowKey="guid"
        rowSelection={
          (deviceGroupGuid && access.isSuperAdmin) ||
          (!deviceGroupGuid && access.canDevicesStatus)
            ? {
                selectedRowKeys,
                onChange: (keys, rows) => {
                  setSelectedRowKeys(keys);
                  setSelectedRows(rows);
                },
              }
            : undefined
        }
        tableAlertOptionRender={() => (
          <Space size={16}>
            {deviceGroupGuid ? (
              <Popconfirm
                title={
                  <FormattedMessage
                    id="pages.devices.batchRemoveFromGroupConfirm"
                    defaultMessage="Are you sure to remove selected devices from the group?"
                  />
                }
                onConfirm={handleBatchRemoveFromGroup}
                okText={intl.formatMessage({
                  id: 'pages.common.confirm',
                  defaultMessage: 'Yes',
                })}
                cancelText={intl.formatMessage({
                  id: 'pages.common.cancel',
                  defaultMessage: 'No',
                })}
              >
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                  loading={batchRemoving}
                  style={{ padding: 0 }}
                >
                  <FormattedMessage
                    id="pages.devices.batchRemove"
                    defaultMessage="Batch Remove"
                  />
                </Button>
              </Popconfirm>
            ) : (
              <>
                <Popconfirm
                  title={
                    <FormattedMessage
                      id="pages.devices.batchEnableConfirm"
                      defaultMessage="Are you sure to enable selected devices?"
                    />
                  }
                  onConfirm={handleBatchEnable}
                  okText={intl.formatMessage({
                    id: 'pages.common.confirm',
                    defaultMessage: 'Yes',
                  })}
                  cancelText={intl.formatMessage({
                    id: 'pages.common.cancel',
                    defaultMessage: 'No',
                  })}
                >
                  <Button
                    type="link"
                    icon={<PlusCircleOutlined />}
                    loading={batchStatusUpdating}
                    style={{ padding: 0 }}
                  >
                    <FormattedMessage
                      id="pages.devices.batchEnable"
                      defaultMessage="Batch Enable"
                    />
                  </Button>
                </Popconfirm>
                <Popconfirm
                  title={
                    <FormattedMessage
                      id="pages.devices.batchDisableConfirm"
                      defaultMessage="Are you sure to disable selected devices?"
                    />
                  }
                  onConfirm={handleBatchDisable}
                  okText={intl.formatMessage({
                    id: 'pages.common.confirm',
                    defaultMessage: 'Yes',
                  })}
                  cancelText={intl.formatMessage({
                    id: 'pages.common.cancel',
                    defaultMessage: 'No',
                  })}
                >
                  <Button
                    type="link"
                    icon={<MinusCircleOutlined />}
                    loading={batchStatusUpdating}
                    style={{ padding: 0 }}
                  >
                    <FormattedMessage
                      id="pages.devices.batchDisable"
                      defaultMessage="Batch Disable"
                    />
                  </Button>
                </Popconfirm>
              </>
            )}
          </Space>
        )}
        request={async (params, sort) => {
          searchParamsRef.current = params;
          const sortParams = toTableSortParams(sort, {
            status_display: 'status',
          });
          sortParamsRef.current = sortParams;
          const result = await getAdminDeviceList({
            current: params.current || 1,
            pageSize: params.pageSize || 20,
            id: params.id,
            status: params.status,
            is_online: params.is_online,
            device_name: params.device_name,
            user_name: params.user_name,
            os: params.os,
            device_group_name: params.device_group_name_search,
            device_group_guid: deviceGroupGuid,
            ...sortParams,
          });
          const tableResult = toTableResult(result);
          setPresenceDiagnostics(result.diagnostics ?? null);
          setHasDisabledDevice(tableResult.data.some((d) => d.status === 0));
          return tableResult;
        }}
        columns={columns}
        pagination={DEFAULT_PAGINATION}
        scroll={{ x: '100%' }}
        toolBarRender={() => {
          const buttons: React.ReactNode[] = [];
          if (!deviceGroupGuid) {
            buttons.push(
              <Button
                key="export-csv"
                icon={<DownloadOutlined />}
                onClick={handleExportCsv}
              >
                <FormattedMessage
                  id="pages.devices.exportCsv"
                  defaultMessage="Export CSV"
                />
              </Button>,
            );
          }
          if (deviceGroupGuid && access.isSuperAdmin) {
            buttons.push(
              <Button
                key="import"
                icon={<SelectOutlined />}
                onClick={() => setImportModalVisible(true)}
              >
                <FormattedMessage
                  id="pages.deviceGroups.import"
                  defaultMessage="Import"
                />
              </Button>,
            );
          }
          if (!deviceGroupGuid && access.canManageDeletedDevices) {
            buttons.push(
              <Button
                key="deleted-devices"
                icon={<HistoryOutlined />}
                onClick={() => setDeletedDevicesVisible(true)}
              >
                <FormattedMessage
                  id="pages.devices.deletedDevices"
                  defaultMessage="Deleted Devices"
                />
              </Button>,
            );
          }
          return buttons;
        }}
        options={{
          density: true,
          setting: {
            listsHeight: 400,
          },
          fullScreen: false,
          reload: true,
        }}
      />

      {deviceGroupGuid && (
        <ImportDevicesModal
          open={importModalVisible}
          deviceGroupGuid={deviceGroupGuid}
          onCancel={() => setImportModalVisible(false)}
          onSuccess={() => actionRef.current?.reload()}
        />
      )}

      <EditDeviceModal
        open={editModalVisible}
        record={editingRecord}
        isSuperAdmin={access.isSuperAdmin}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingRecord(null);
        }}
        onSuccess={() => actionRef.current?.reload()}
      />

      <DeletedDevicesModal
        open={deletedDevicesVisible}
        onCancel={() => setDeletedDevicesVisible(false)}
        onRestored={() => actionRef.current?.reload()}
      />
    </PageContainer>
  );
};

export default DeviceList;
