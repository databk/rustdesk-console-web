export default {
  'pages.servers.title': 'Server management',
  'pages.servers.exportConfig': 'Export Config',
  'pages.servers.refresh': 'Refresh',
  'pages.servers.permissionDenied':
    'You do not have permission to view server management.',
  'pages.servers.fetchFailed':
    'Unable to fetch service data. Displayed information may be stale.',
  'pages.servers.operationFailed':
    'Operation failed. Check the target instance status and logs.',
  'pages.servers.serviceInstance': 'Service instance',
  'pages.servers.selectServiceInstance': 'Select a service instance',
  'pages.servers.unavailable': 'Unavailable',
  'pages.servers.unreachable': 'Unreachable',
  'pages.servers.instanceNoLongerListed':
    'Instance {label} is no longer listed. Select another instance or wait for it to reconnect. The operation target will not change automatically.',
  'pages.servers.instanceUnreachable':
    '{label} is currently unreachable; runtime status cannot be confirmed.',
  'pages.servers.restartRequested': 'Restart requested for {label}.',
  'pages.servers.overviewHint':
    'View the primary service and every relay together. Card actions target that service instance only.',
  'pages.servers.serviceInstancesUnavailable':
    'Service instances are unavailable. Check the management connection.',
  'pages.servers.version': 'Version',
  'pages.servers.uptimeSeconds': 'Uptime (seconds)',
  'pages.servers.relayAddress': 'Relay address',
  'pages.servers.relaySessions': 'Relay sessions',
  'pages.servers.image': 'Image',
  'pages.servers.restartCount': 'Restart count',
  'pages.servers.publicKey': 'Public key',
  'pages.servers.logs': 'Logs',
  'pages.servers.configuration': 'Configuration',
  'pages.servers.restart': 'Restart',
  'pages.servers.restartConfirm': 'Restart {label}?',
  'pages.servers.restartDescription':
    'Connections handled by this instance will be interrupted.',
  'pages.servers.tcpInfoHint':
    'The TCP information below describes the environment running the Console backend.',
  'pages.servers.filterRelays': 'Filter relays',
  'pages.servers.allRelays': 'All relays',
  'pages.servers.sessionsHint':
    'Only hbbr relay sessions are shown. Disconnect targets the relay owning that row. Direct connections use the client heartbeat disconnect mechanism.',
  'pages.servers.relayNoLongerListed':
    'Relay {filter} is no longer listed. The filter target has been preserved.',
  'pages.servers.primaryUnreachable':
    'The primary service is unreachable; the full relay list is unavailable.',
  'pages.servers.noRelaysDiscovered':
    'No queryable relays were discovered, so sessions cannot be listed. Check hbbr registration and the management connection.',
  'pages.servers.sessionQueriesFailed':
    'Session queries failed for {relays}. Results are incomplete.',
  'pages.servers.relay': 'Relay',
  'pages.servers.reportedTargetId': 'Reported target ID',
  'pages.servers.endpoints': 'Endpoints',
  'pages.servers.transport': 'Transport',
  'pages.servers.started': 'Started',
  'pages.servers.trafficBytes': 'Traffic (bytes)',
  'pages.servers.action': 'Action',
  'pages.servers.closeSessionConfirm': 'Close this relay session on {name}?',
  'pages.servers.sessionCloseRequested': 'Session close requested.',
  'pages.servers.closing': 'Closing',
  'pages.servers.disconnect': 'Disconnect',
  'pages.servers.unsavedChanges':
    'There are unsaved changes. They will not be applied until saved.',
  'pages.servers.configSavedRestartNeeded':
    'Configuration saved; {label} still needs a restart for some settings.',
  'pages.servers.dynamicSettingsHint':
    'Dynamic settings do not require a restart after saving. Fields marked "Restart required" will be identified after saving.',
  'pages.servers.serviceOffline':
    'Service offline. Saved overrides are shown; unset fields retain deployment settings.',
  'pages.servers.restartRequired': 'Restart required',
  'pages.servers.dynamicSetting': 'Dynamic setting',
  'pages.servers.secretFieldPlaceholder':
    'Keep the existing value or enter a replacement',
  'pages.servers.saveConfiguration': 'Save configuration',
  'pages.servers.restartToApply': 'Restart to apply',
  'pages.servers.restartToApplyConfirm':
    'Restart {label} to apply saved settings?',
  'pages.servers.configSavedRestart':
    'Configuration saved for {label}; some settings require a restart.',
  'pages.servers.dynamicConfigSaved':
    'Dynamic configuration saved for {label}; no restart is required.',
  'pages.servers.bansScope':
    'Scope: hbbs · {name} and every hbbr it manages. Saving replaces the complete ban rule set.',
  'pages.servers.bansScopeDescription':
    'Device ID rules block registration and connections targeting that ID. IP rules check both relay endpoints. Existing direct connections cannot be closed by the relay server.',
  'pages.servers.bansPrimaryChanged':
    'The primary service has changed. These ban rules still belong to the previous primary and cannot be saved to the new target. Refresh and discard the draft to reload.',
  'pages.servers.bansPending': 'Pending',
  'pages.servers.bansManagedByHbbs': 'Managed by hbbs',
  'pages.servers.bansApplied': 'Applied',
  'pages.servers.bansDistributionHint':
    'Ban rules are distributed by hbbs. This page does not confirm synchronization for each individual relay.',
  'pages.servers.bansUnsaved': 'Ban rules have unsaved changes.',
  'pages.servers.replaceBanRulesConfirm': 'Replace the complete ban rule set?',
  'pages.servers.replaceBanRulesContent':
    'This save affects hbbs · {name} and every hbbr it manages, rather than one relay.',
  'pages.servers.confirmSaveRules': 'Save rules',
  'pages.servers.keepEditing': 'Keep editing',
  'pages.servers.discardTitle': 'Discard unsaved changes?',
  'pages.servers.discardContent':
    'Changes to {label} have not been saved. Continuing will discard them.',
  'pages.servers.discardOk': 'Discard and continue',
  'pages.servers.discardCancel': 'Keep editing',
  'pages.servers.globalBanRulesSaved': 'Global ban rules saved.',
  'pages.servers.someRulesPending':
    'Some rules are still waiting to synchronize.',
  'pages.servers.deviceIdsLabel': 'Device IDs (one per line)',
  'pages.servers.ipAddressesLabel': 'IP addresses (one per line)',
  'pages.servers.saveRules': 'Save rules',
  'pages.servers.globalBanRules': 'global ban rules',
  'pages.servers.tabServices': 'Services',
  'pages.servers.tabRelaySessions': 'Relay sessions',
  'pages.servers.tabLogs': 'Logs',
  'pages.servers.tabConfiguration': 'Configuration',
  'pages.servers.tabBans': 'Bans',
  'pages.servers.export.title': 'Export Server Configuration',
  'pages.servers.export.description':
    'Fill in the server addresses that clients need to connect to. The generated config string and QR code can be used to quickly import settings into RustDesk clients.',
  'pages.servers.export.idServer': 'ID Server',
  'pages.servers.export.idServerPlaceholder': 'e.g. myrustdesk.example.com',
  'pages.servers.export.relayServer': 'Relay Server',
  'pages.servers.export.relayServerPlaceholder': 'e.g. myrustdesk.example.com',
  'pages.servers.export.apiServer': 'API Server',
  'pages.servers.export.apiServerPlaceholder':
    'e.g. https://myrustdesk.example.com',
  'pages.servers.export.key': 'Key',
  'pages.servers.export.keyPlaceholder': 'Server public key',
  'pages.servers.export.configString': 'Config String',
  'pages.servers.export.pasteHint':
    'In RustDesk client, go to Network → ID/Relay Server settings and click the paste button to import.',
  'pages.servers.export.qrCode': 'QR Code',
  'pages.servers.export.qrCodeHint':
    'Mobile RustDesk clients can scan this QR code from the settings page scan button.',
};
