export const DEFAULT_GENERAL_SETTINGS: API.GeneralSettings = {
  watermarkEnabled: true,
  defaultLanguage: 'en-US',
  jwtExpiryDays: 30,
  auditRetentionDays: 0,
  deviceCloneIsolation: false,
  site: {
    frontendUrl: '',
    backendUrl: '',
  },
  webauthn: {
    enabled: false,
    rpName: 'RustDesk Console',
  },
};

export const DEFAULT_FRONTEND_SETTINGS: API.FrontendSettings = {
  watermarkEnabled: true,
  defaultLanguage: 'en-US',
  webauthnEnabled: false,
  setupRequired: false,
};

export const toFrontendSettings = (
  settings: API.GeneralSettings,
  setupRequired = false,
): API.FrontendSettings => ({
  watermarkEnabled: settings.watermarkEnabled,
  defaultLanguage: settings.defaultLanguage,
  webauthnEnabled: settings.webauthn.enabled,
  setupRequired,
});

export const getUsernameWatermark = (
  settings: { watermarkEnabled: boolean },
  username?: string,
) =>
  settings.watermarkEnabled && username ? { content: username } : undefined;
