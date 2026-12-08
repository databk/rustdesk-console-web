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
  const zh = intl.locale.startsWith('zh');
  const t = (cn: string, en: string) => (zh ? cn : en);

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
      title={t('导出服务器配置', 'Export Server Configuration')}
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
          title={t(
            '填写客户端连接所需的服务器地址，生成的配置字符串和二维码可用于 RustDesk 客户端快速导入。',
            'Fill in the server addresses that clients need to connect to. The generated config string and QR code can be used to quickly import settings into RustDesk clients.',
          )}
        />

        <div>
          <Text strong>{t('ID 服务器', 'ID Server')}</Text>
          <Input
            placeholder={t(
              '例如：myrustdesk.example.com',
              'e.g. myrustdesk.example.com',
            )}
            value={config.host}
            onChange={(e) => setConfig({ ...config, host: e.target.value })}
          />
        </div>

        <div>
          <Text strong>{t('中继服务器', 'Relay Server')}</Text>
          <Input
            placeholder={t(
              '例如：myrustdesk.example.com',
              'e.g. myrustdesk.example.com',
            )}
            value={config.relay}
            onChange={(e) => setConfig({ ...config, relay: e.target.value })}
          />
        </div>

        <div>
          <Text strong>{t('API 服务器', 'API Server')}</Text>
          <Input
            placeholder={t(
              '例如：https://myrustdesk.example.com',
              'e.g. https://myrustdesk.example.com',
            )}
            value={config.api}
            onChange={(e) => setConfig({ ...config, api: e.target.value })}
          />
        </div>

        <div>
          <Text strong>{t('Key', 'Key')}</Text>
          <Input
            placeholder={t('服务器公钥', 'Server public key')}
            value={config.key}
            onChange={(e) => setConfig({ ...config, key: e.target.value })}
          />
        </div>

        {encodedString && (
          <>
            <div>
              <Text strong>{t('配置字符串', 'Config String')}</Text>
              <Paragraph>
                <Text copyable code style={{ wordBreak: 'break-all' }}>
                  {encodedString}
                </Text>
              </Paragraph>
              <Text type="secondary">
                {t(
                  '在 RustDesk 客户端的 网络 → ID/中继服务器 设置中，点击粘贴按钮即可导入。',
                  'In RustDesk client, go to Network → ID/Relay Server settings and click the paste button to import.',
                )}
              </Text>
            </div>

            <div style={{ textAlign: 'center' }}>
              <Text strong>{t('二维码', 'QR Code')}</Text>
              <div style={{ marginTop: 12 }}>
                <QRCodeSVG value={qrValue} size={200} />
              </div>
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                {t(
                  '移动端 RustDesk 可在设置页面点击扫码按钮扫描此二维码。',
                  'Mobile RustDesk clients can scan this QR code from the settings page scan button.',
                )}
              </Text>
            </div>
          </>
        )}
      </Space>
    </Modal>
  );
};

export default ExportConfigModal;
