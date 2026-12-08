export default {
  'pages.servers.title': 'Gestión de servidores',
  'pages.servers.exportConfig': 'Exportar configuración',
  'pages.servers.refresh': 'Actualizar',
  'pages.servers.permissionDenied':
    'No tienes permiso para ver la gestión de servidores.',
  'pages.servers.fetchFailed':
    'No se pudieron obtener los datos del servicio. La información mostrada puede estar desactualizada.',
  'pages.servers.operationFailed':
    'La operación falló. Comprueba el estado y los registros de la instancia de destino.',
  'pages.servers.serviceInstance': 'Instancia de servicio',
  'pages.servers.selectServiceInstance': 'Selecciona una instancia de servicio',
  'pages.servers.unavailable': 'No disponible',
  'pages.servers.unreachable': 'Inalcanzable',
  'pages.servers.instanceNoLongerListed':
    'La instancia {label} ya no está en la lista. Selecciona otra instancia o espera a que se reconecte. El objetivo de operación no cambiará automáticamente.',
  'pages.servers.instanceUnreachable':
    '{label} es actualmente inalcanzable; no se puede confirmar el estado de ejecución.',
  'pages.servers.restartRequested': 'Reinicio solicitado para {label}.',
  'pages.servers.overviewHint':
    'Ver el servicio principal y todos los relés juntos. Las acciones de cada tarjeta solo afectan a esa instancia de servicio.',
  'pages.servers.serviceInstancesUnavailable':
    'Las instancias de servicio no están disponibles. Comprueba la conexión de gestión.',
  'pages.servers.version': 'Versión',
  'pages.servers.uptimeSeconds': 'Tiempo de actividad (segundos)',
  'pages.servers.relayAddress': 'Dirección del relé',
  'pages.servers.relaySessions': 'Sesiones de relé',
  'pages.servers.image': 'Imagen',
  'pages.servers.restartCount': 'Número de reinicios',
  'pages.servers.publicKey': 'Clave pública',
  'pages.servers.logs': 'Registros',
  'pages.servers.configuration': 'Configuración',
  'pages.servers.restart': 'Reiniciar',
  'pages.servers.restartConfirm': '¿Reiniciar {label}?',
  'pages.servers.restartDescription':
    'Las conexiones gestionadas por esta instancia se interrumpirán.',
  'pages.servers.tcpInfoHint':
    'La información TCP a continuación describe el entorno que ejecuta el backend de la consola.',
  'pages.servers.filterRelays': 'Filtrar relés',
  'pages.servers.allRelays': 'Todos los relés',
  'pages.servers.sessionsHint':
    'Solo se muestran las sesiones de relé hbbr. La desconexión afecta al relé propietario de esa fila. Las conexiones directas usan el mecanismo de desconexión por latido del cliente.',
  'pages.servers.relayNoLongerListed':
    'El relé {filter} ya no está en la lista. El objetivo del filtro se ha conservado.',
  'pages.servers.primaryUnreachable':
    'El servicio principal es inalcanzable; la lista completa de relés no está disponible.',
  'pages.servers.noRelaysDiscovered':
    'No se descubrieron relés consultables, por lo que no se pueden listar las sesiones. Comprueba el registro de hbbr y la conexión de gestión.',
  'pages.servers.sessionQueriesFailed':
    'Las consultas de sesiones fallaron para {relays}. Los resultados están incompletos.',
  'pages.servers.relay': 'Relé',
  'pages.servers.reportedTargetId': 'ID de destino reportado',
  'pages.servers.endpoints': 'Endpoints',
  'pages.servers.transport': 'Transporte',
  'pages.servers.started': 'Inicio',
  'pages.servers.trafficBytes': 'Tráfico (bytes)',
  'pages.servers.action': 'Acción',
  'pages.servers.closeSessionConfirm': '¿Cerrar esta sesión de relé en {name}?',
  'pages.servers.sessionCloseRequested': 'Cierre de sesión solicitado.',
  'pages.servers.closing': 'Cerrando',
  'pages.servers.disconnect': 'Desconectar',
  'pages.servers.unsavedChanges':
    'Hay cambios sin guardar. No se aplicarán hasta que se guarden.',
  'pages.servers.configSavedRestartNeeded':
    'Configuración guardada; {label} aún necesita un reinicio para algunas configuraciones.',
  'pages.servers.dynamicSettingsHint':
    'Las configuraciones dinámicas no requieren reinicio después de guardar. Los campos marcados como "Reinicio requerido" se identificarán después de guardar.',
  'pages.servers.serviceOffline':
    'Servicio fuera de línea. Se muestran las configuraciones guardadas; los campos no establecidos conservan los parámetros de despliegue.',
  'pages.servers.restartRequired': 'Reinicio requerido',
  'pages.servers.dynamicSetting': 'Configuración dinámica',
  'pages.servers.secretFieldPlaceholder':
    'Conservar el valor existente o introducir uno nuevo',
  'pages.servers.saveConfiguration': 'Guardar configuración',
  'pages.servers.restartToApply': 'Reiniciar para aplicar',
  'pages.servers.restartToApplyConfirm':
    '¿Reiniciar {label} para aplicar las configuraciones guardadas?',
  'pages.servers.configSavedRestart':
    'Configuración guardada para {label}; algunas configuraciones requieren reinicio.',
  'pages.servers.dynamicConfigSaved':
    'Configuración dinámica guardada para {label}; no se requiere reinicio.',
  'pages.servers.bansScope':
    'Alcance: hbbs · {name} y todos los hbbr que gestiona. Guardar reemplaza el conjunto completo de reglas de bloqueo.',
  'pages.servers.bansScopeDescription':
    'Las reglas de ID de dispositivo bloquean el registro y las conexiones dirigidas a ese ID. Las reglas de IP comprueban ambos extremos del relé. Las conexiones directas existentes no pueden ser cerradas por el servidor de relé.',
  'pages.servers.bansPrimaryChanged':
    'El servicio principal ha cambiado. Estas reglas de bloqueo siguen perteneciendo al servicio principal anterior y no pueden guardarse en el nuevo objetivo. Actualiza y descarta el borrador para recargar.',
  'pages.servers.bansPending': 'Pendiente',
  'pages.servers.bansManagedByHbbs': 'Gestionado por hbbs',
  'pages.servers.bansApplied': 'Aplicado',
  'pages.servers.bansDistributionHint':
    'Las reglas de bloqueo son distribuidas por hbbs. Esta página no confirma la sincronización para cada relé individual.',
  'pages.servers.bansUnsaved':
    'Las reglas de bloqueo tienen cambios sin guardar.',
  'pages.servers.replaceBanRulesConfirm':
    '¿Reemplazar el conjunto completo de reglas de bloqueo?',
  'pages.servers.replaceBanRulesContent':
    'Este guardado afecta a hbbs · {name} y a todos los hbbr que gestiona, no a un solo relé.',
  'pages.servers.confirmSaveRules': 'Guardar reglas',
  'pages.servers.keepEditing': 'Seguir editando',
  'pages.servers.discardTitle': '¿Descartar los cambios no guardados?',
  'pages.servers.discardContent':
    'Los cambios en {label} no se han guardado. Continuar los descartará.',
  'pages.servers.discardOk': 'Descartar y continuar',
  'pages.servers.discardCancel': 'Seguir editando',
  'pages.servers.globalBanRulesSaved': 'Reglas de bloqueo globales guardadas.',
  'pages.servers.someRulesPending':
    'Algunas reglas siguen esperando sincronización.',
  'pages.servers.deviceIdsLabel': 'IDs de dispositivo (uno por línea)',
  'pages.servers.ipAddressesLabel': 'Direcciones IP (una por línea)',
  'pages.servers.saveRules': 'Guardar reglas',
  'pages.servers.globalBanRules': 'reglas de bloqueo globales',
  'pages.servers.tabServices': 'Servicios',
  'pages.servers.tabRelaySessions': 'Sesiones de relé',
  'pages.servers.tabLogs': 'Registros',
  'pages.servers.tabConfiguration': 'Configuración',
  'pages.servers.tabBans': 'Bloqueos',
  'pages.servers.export.title': 'Exportar configuración del servidor',
  'pages.servers.export.description':
    'Rellena las direcciones del servidor que los clientes necesitan para conectarse. La cadena de configuración y el código QR generados pueden usarse para importar rápidamente las configuraciones en los clientes RustDesk.',
  'pages.servers.export.idServer': 'Servidor ID',
  'pages.servers.export.idServerPlaceholder': 'ej. myrustdesk.example.com',
  'pages.servers.export.relayServer': 'Servidor de relé',
  'pages.servers.export.relayServerPlaceholder': 'ej. myrustdesk.example.com',
  'pages.servers.export.apiServer': 'Servidor API',
  'pages.servers.export.apiServerPlaceholder':
    'ej. https://myrustdesk.example.com',
  'pages.servers.export.key': 'Clave',
  'pages.servers.export.keyPlaceholder': 'Clave pública del servidor',
  'pages.servers.export.configString': 'Cadena de configuración',
  'pages.servers.export.pasteHint':
    'En el cliente RustDesk, ve a Red → Servidor ID/Relé y haz clic en el botón de pegar para importar.',
  'pages.servers.export.qrCode': 'Código QR',

  'pages.servers.export.qrCodeHint':
    'Los clientes móviles de RustDesk pueden escanear este código QR desde el botón de escaneo en la página de configuración.',
};
