import { UndoOutlined } from '@ant-design/icons';
import { FormattedMessage, useIntl } from '@umijs/max';
import {
  Alert,
  App,
  Button,
  Empty,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  listDeviceTombstones,
  restoreDeviceTombstone,
} from '@/services/rustdesk-console/device';

export interface DeletedDevicesModalProps {
  open: boolean;
  onCancel: () => void;
  /** Called after a successful restore so the caller can refresh its list. */
  onRestored?: () => void;
}

/**
 * Lists tombstoned (deleted) devices and lets an administrator restore them.
 *
 * A tombstone keeps a deleted device deleted: heartbeats from it are ignored
 * until the tombstone is removed. Restoring here also lifts the hbbs protocol
 * ban recorded at deletion time, so the device can register again.
 */
const DeletedDevicesModal: React.FC<DeletedDevicesModalProps> = ({
  open,
  onCancel,
  onRestored,
}) => {
  const intl = useIntl();
  const { message: msgApi } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [restoringUuid, setRestoringUuid] = useState<string | null>(null);
  const [rows, setRows] = useState<API.DeviceTombstone[]>([]);
  // Ignore responses from superseded list requests (close/reopen, reload).
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const nextRows = await listDeviceTombstones();
      if (requestId !== requestIdRef.current) return;
      setRows(nextRows);
    } catch {
      if (requestId !== requestIdRef.current) return;
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.deletedDevicesLoadFailed',
          defaultMessage: 'Failed to load deleted devices',
        }),
      );
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [intl, msgApi]);

  useEffect(() => {
    if (open) {
      void load();
    } else {
      // Invalidate any in-flight request when the dialog closes.
      requestIdRef.current += 1;
      setLoading(false);
    }
  }, [open, load]);

  const handleRestore = async (record: API.DeviceTombstone) => {
    setRestoringUuid(record.uuid);
    try {
      const result = await restoreDeviceTombstone(record.uuid);
      const blocked =
        result.protocolEnforcement?.enforced === false ||
        result.idRelease?.enforced === false;
      if (blocked) {
        msgApi.warning(
          result.protocolEnforcement?.detail ||
            result.idRelease?.detail ||
            intl.formatMessage({
              id: 'pages.devices.restoreFailed',
              defaultMessage: 'Failed to restore device',
            }),
        );
      } else {
        msgApi.success(
          intl.formatMessage({
            id: 'pages.devices.restoreSuccess',
            defaultMessage: 'Device restored; it can register again',
          }),
        );
      }
      await load();
      onRestored?.();
    } catch {
      msgApi.error(
        intl.formatMessage({
          id: 'pages.devices.restoreFailed',
          defaultMessage: 'Failed to restore device',
        }),
      );
    } finally {
      setRestoringUuid(null);
    }
  };

  const columns: ColumnsType<API.DeviceTombstone> = [
    {
      title: intl.formatMessage({
        id: 'pages.devices.id',
        defaultMessage: 'Device ID',
      }),
      dataIndex: 'deviceId',
      key: 'deviceId',
      render: (value: string) => (
        <Typography.Text code>{value}</Typography.Text>
      ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.devices.banned',
        defaultMessage: 'Banned',
      }),
      dataIndex: 'banned',
      key: 'banned',
      render: (value: boolean) =>
        value ? (
          <Tag color="red">
            <FormattedMessage
              id="pages.devices.banned"
              defaultMessage="Banned"
            />
          </Tag>
        ) : (
          <span>-</span>
        ),
    },
    {
      title: intl.formatMessage({
        id: 'pages.devices.releaseStatus',
        defaultMessage: 'ID release',
      }),
      key: 'releaseStatus',
      render: (_: unknown, record) => {
        if (!record.releaseRequested) {
          return (
            <span>
              <FormattedMessage
                id="pages.devices.releaseNotRequested"
                defaultMessage="Not requested"
              />
            </span>
          );
        }
        return record.idReleased ? (
          <Tag color="green">
            <FormattedMessage
              id="pages.devices.idReleased"
              defaultMessage="Released"
            />
          </Tag>
        ) : (
          <Tag color="orange">
            <FormattedMessage
              id="pages.devices.idNotReleased"
              defaultMessage="Pending"
            />
          </Tag>
        );
      },
    },
    {
      title: intl.formatMessage({
        id: 'pages.devices.deletedBy',
        defaultMessage: 'Deleted by',
      }),
      dataIndex: 'deletedByName',
      key: 'deletedByName',
      render: (value: string | null | undefined, record) =>
        value || record.deletedBy || '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.devices.deletedAt',
        defaultMessage: 'Deleted at',
      }),
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) =>
        value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: intl.formatMessage({
        id: 'pages.common.action',
        defaultMessage: 'Action',
      }),
      key: 'action',
      width: 120,
      render: (_: unknown, record) => (
        <Popconfirm
          title={intl.formatMessage({
            id: 'pages.devices.restoreConfirm',
            defaultMessage:
              'Restore this device? It will be able to register again.',
          })}
          onConfirm={() => handleRestore(record)}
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
            size="small"
            icon={<UndoOutlined />}
            loading={restoringUuid === record.uuid}
          >
            <FormattedMessage
              id="pages.devices.restore"
              defaultMessage="Restore"
            />
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      width={900}
      title={intl.formatMessage({
        id: 'pages.devices.deletedDevices',
        defaultMessage: 'Deleted Devices',
      })}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message={intl.formatMessage({
            id: 'pages.devices.deletedDevicesHint',
            defaultMessage:
              'Deleted devices no longer register. Restoring a device removes its tombstone and lifts the protocol ban, so the next heartbeat can register it again.',
          })}
        />
        <Table<API.DeviceTombstone>
          rowKey="uuid"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={rows}
          pagination={false}
          scroll={{ y: 420 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={intl.formatMessage({
                  id: 'pages.devices.noDeletedDevices',
                  defaultMessage: 'No deleted devices',
                })}
              />
            ),
          }}
        />
      </Space>
    </Modal>
  );
};

export default DeletedDevicesModal;
