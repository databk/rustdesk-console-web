export default {
  'pages.devices.list': 'Lista de dispositivos',
  'pages.devices.os': 'SO',
  'pages.devices.status': 'Estado',
  'pages.devices.user': 'Usuario',
  'pages.devices.deviceGroup': 'Grupo',
  'pages.devices.note': 'Nota',
  'pages.devices.online': 'En línea',
  'pages.devices.offline': 'Sin conexión',
  'pages.devices.days': 'días',
  'pages.devices.hours': 'horas',
  'pages.devices.minutes': 'minutos',
  'pages.devices.justNow': 'ahora mismo',
  'pages.devices.enable': 'Activar',
  'pages.devices.disable': 'Desactivar',
  'pages.devices.enableSuccess': 'Dispositivo activado',
  'pages.devices.enableFailed': 'No se pudo activar el dispositivo',
  'pages.devices.disableSuccess': 'Dispositivo desactivado',
  'pages.devices.disableFailed': 'No se pudo desactivar el dispositivo',
  'pages.devices.deleteSuccess': 'Dispositivo eliminado',
  'pages.devices.deleteFailed': 'No se pudo eliminar el dispositivo',
  'pages.devices.deleteConfirm':
    '¿Seguro que quieres eliminar este dispositivo?',
  'pages.devices.deletePartialWarning':
    'Dispositivo eliminado, pero el bloqueo o la liberación del ID en el servidor no se aplicó por completo. Consulta «Dispositivos eliminados» para ver los detalles.',
  'pages.devices.deletePartialWarningNoAccess':
    'Dispositivo eliminado, pero el bloqueo o la liberación del ID en el servidor no se aplicó por completo. Contacta con un administrador con permiso global para eliminar dispositivos.',
  'pages.devices.deviceInfo': 'usuario@nombre_del_dispositivo',
  'pages.devices.strategyInfo': 'Información de la estrategia',
  'pages.devices.device': 'Dispositivo',
  'pages.devices.strategy': 'Estrategia',
  'pages.devices.info': 'Información',
  'pages.devices.statusNormal': 'Normal',
  'pages.devices.statusDisabled': 'Desactivado',
  'pages.devices.onlineStatus': 'Conexión',
  'pages.devices.deviceGroupSearchTip':
    'Filtrar por nombre del grupo de dispositivos',
  'pages.devices.remove': 'Quitar',
  'pages.devices.removeFromGroupSuccess': 'Dispositivo quitado del grupo',
  'pages.devices.removeFromGroupFailed':
    'No se pudo quitar el dispositivo del grupo',
  'pages.devices.removeFromGroupConfirm':
    '¿Seguro que quieres quitar este dispositivo del grupo?',
  'pages.devices.batchRemove': 'Quitar en lote',
  'pages.devices.batchRemoveFromGroupSuccess':
    'Se han quitado {count} dispositivo(s) del grupo',
  'pages.devices.batchRemoveFromGroupFailed':
    'No se pudieron quitar los dispositivos del grupo',
  'pages.devices.batchRemoveFromGroupConfirm':
    '¿Seguro que quieres quitar del grupo los dispositivos seleccionados?',
  'pages.devices.batchEnable': 'Activar en lote',
  'pages.devices.batchDisable': 'Desactivar en lote',
  'pages.devices.batchEnableConfirm':
    '¿Seguro que quieres activar los dispositivos seleccionados?',
  'pages.devices.batchDisableConfirm':
    '¿Seguro que quieres desactivar los dispositivos seleccionados?',
  'pages.devices.batchEnableSuccess': 'Se han activado {count} dispositivo(s)',
  'pages.devices.batchEnableFailed': 'No se pudieron activar los dispositivos',
  'pages.devices.batchEnablePartialFailed':
    'Se han activado {success} dispositivo(s); {failed} con error',
  'pages.devices.batchDisableSuccess':
    'Se han desactivado {count} dispositivo(s)',
  'pages.devices.batchDisableFailed':
    'No se pudieron desactivar los dispositivos',
  'pages.devices.batchDisablePartialFailed':
    'Se han desactivado {success} dispositivo(s); {failed} con error',
  'pages.devices.edit': 'Editar dispositivo',
  'pages.devices.updateSuccess': 'Dispositivo actualizado',
  'pages.devices.updateFailed': 'No se pudo actualizar el dispositivo',
  'pages.devices.selectUser': 'Selecciona un usuario',
  'pages.devices.selectDeviceGroup': 'Selecciona un grupo de dispositivos',
  'pages.devices.selectStrategy': 'Selecciona una estrategia',
  'pages.devices.connect': 'Conectar',
  'pages.devices.connectRemoteDesktop': 'Escritorio remoto',
  'pages.devices.connectFileTransfer': 'Transferencia de archivos',
  'pages.devices.connectViewCamera': 'Ver cámara',
  'pages.devices.connectPortForward': 'Redirección de puertos',
  'pages.devices.connectRdp': 'RDP',
  'pages.devices.connectTerminal': 'Terminal',
  'pages.devices.connectTerminalAdmin': 'Terminal (administrador)',
  'pages.devices.searchIdPlaceholder': 'Buscar por ID del dispositivo',
  'pages.devices.searchUserPlaceholder': 'Buscar por nombre de usuario',
  'pages.devices.searchOsPlaceholder': 'Buscar por SO',
  'pages.devices.searchDeviceGroupPlaceholder':
    'Buscar por nombre del grupo de dispositivos',
  'pages.devices.searchDeviceNamePlaceholder':
    'Buscar por nombre del dispositivo',
  'pages.devices.exportCsv': 'Exportar CSV',
  'pages.devices.exportCsvSuccess':
    'Se han exportado {count} dispositivo(s) a CSV',
  'pages.devices.exportCsvFailed': 'No se pudo exportar el CSV',
  'pages.devices.presenceAnomalyTitle':
    '{count} dispositivo(s) con presencia incoherente',
  'pages.devices.presenceAnomalyHint':
    'hbbs y el latido de la consola son fuentes distintas. Comprueba la dirección del servidor de API del cliente y la conectividad entre el cliente, hbbs y la consola.',
  'pages.devices.presence.hbbsOnlineConsoleOffline':
    'Registrado en hbbs, pero sin latido de la consola',
  'pages.devices.presence.consoleOnlineHbbsOffline':
    'Ha contactado con la API de la consola, pero ahora no está registrado en hbbs',
  'pages.devices.presence.hbbsOnly':
    'En línea en hbbs, pero no figura en el inventario de la consola',
  'pages.devices.presence.hbbsOnlyTombstoned':
    '{count} de ellos se eliminaron en la consola; restáuralos desde «Dispositivos eliminados» si deben volver.',
  'pages.devices.presence.hbbsOnlyTombstonedNoAccess':
    '{count} de ellos se eliminaron en la consola; contacta con un administrador con permiso global para eliminar dispositivos si hay que restaurarlos.',
  'pages.devices.id': 'ID del dispositivo',
  'pages.devices.deletedDevices': 'Dispositivos eliminados',
  'pages.devices.deletedDevicesHint':
    'Los dispositivos eliminados ya no se registran. Restaurar un dispositivo elimina su lápida y levanta el bloqueo de protocolo, de modo que el siguiente latido pueda registrarlo de nuevo.',
  'pages.devices.deletedDevicesLoadFailed':
    'No se pudieron cargar los dispositivos eliminados',
  'pages.devices.noDeletedDevices': 'No hay dispositivos eliminados',
  'pages.devices.banned': 'Bloqueado',
  'pages.devices.releaseStatus': 'Liberación de ID',
  'pages.devices.releaseNotRequested': 'No solicitada',
  'pages.devices.idReleased': 'Liberado',
  'pages.devices.idNotReleased': 'Pendiente',
  'pages.devices.deletedBy': 'Eliminado por',
  'pages.devices.deletedAt': 'Eliminado el',
  'pages.devices.restore': 'Restaurar',
  'pages.devices.restoreConfirm':
    '¿Restaurar este dispositivo? Podrá registrarse de nuevo.',
  'pages.devices.restoreSuccess':
    'Dispositivo restaurado; puede registrarse de nuevo',
  'pages.devices.restoreFailed': 'No se pudo restaurar el dispositivo',
};
