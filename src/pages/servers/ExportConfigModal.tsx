import { useIntl } from '@umijs/max';
import { Input, Modal, Space, Typography, Alert } from 'antd';
import { QRCodeSVG } from 'qrcode.react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  encodeServerConfig,
  type ServerConfigValues,
} from '@/utils/serverConfig';

const { Text, Paragraph } = Typography;

interface ExportConfigModalProps {
  open: boolean;
  onClose: () => void;
  defaultKey?: string;
}

const ExportConfigModal: React.FC<ExportConfigModalProps> = ({
  open,
  onClose,
  defaultKey = '',
}) => {
  const intl = useIntl();
  const t = (id: string) => intl.formatMessage({ id });

  const [config, setConfig] = useState<ServerConfigValues>({
    host: '',
    relay: '',
    api: typeof window !== 'undefined' ? window.location.origin : '',
    key: defaultKey,
  });

  useEffect(() => {
    if (open) {
      setConfig({
        host: '',
        relay: '',
        api: typeof window !== 'undefined' ? window.location.origin : '',
        key: defaultKey,
      });
    }
  }, [open, defaultKey]);

  const encodedString = useMemo(() => {
    if (!config.host && !config.relay && !config.api && !config.key) return '';
    return encodeServerConfig(config);
  }, [config]);

  const qrValue = useMemo(() => {
    if (!encodedString) return '';
    return `config=${encodedString}`;
  }, [encodedString]);

  return (
    <Modal
      title={t('pages.servers.export.title')}
      open={open}
      onCancel={onClose}
      footer={null}
      width={560}
      destroyOnHidden
    >
      <Space orientation="vertical" style={{ width: '100%' }} size="middle">
        <Alert
          type="info"
          showIcon
          title={t('pages.servers.export.description')}
        />

        <div>
          <Text strong>{t('pages.servers.export.idServer')}</Text>
          <Input
            placeholder={t('pages.servers.export.idServerPlaceholder')}
            value={config.host}
            onChange={(e) => setConfig({ ...config, host: e.target.value })}
          />
        </div>

        <div>
          <Text strong>{t('pages.servers.export.relayServer')}</Text>
          <Input
            placeholder={t('pages.servers.export.relayServerPlaceholder')}
            value={config.relay}
            onChange={(e) => setConfig({ ...config, relay: e.target.value })}
          />
        </div>

        <div>
          <Text strong>{t('pages.servers.export.apiServer')}</Text>
          <Input
            placeholder={t('pages.servers.export.apiServerPlaceholder')}
            value={config.api}
            onChange={(e) => setConfig({ ...config, api: e.target.value })}
          />
        </div>

        <div>
          <Text strong>{t('pages.servers.export.key')}</Text>
          <Input
            placeholder={t('pages.servers.export.keyPlaceholder')}
            value={config.key}
            onChange={(e) => setConfig({ ...config, key: e.target.value })}
          />
        </div>

        {encodedString && (
          <>
            <div>
              <Text strong>{t('pages.servers.export.configString')}</Text>
              <Paragraph>
                <Text copyable code style={{ wordBreak: 'break-all' }}>
                  {encodedString}
                </Text>
              </Paragraph>
              <Text type="secondary">
                {t('pages.servers.export.pasteHint')}
              </Text>
            </div>

            <div style={{ textAlign: 'center' }}>
              <Text strong>{t('pages.servers.export.qrCode')}</Text>
              <div style={{ marginTop: 12 }}>
                <QRCodeSVG value={qrValue} size={200} />
              </div>
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                {t('pages.servers.export.qrCodeHint')}
              </Text>
            </div>
          </>
        )}
      </Space>
    </Modal>
  );
};

export default ExportConfigModal;
