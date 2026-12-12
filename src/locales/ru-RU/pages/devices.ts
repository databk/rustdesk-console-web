export default {
  'pages.devices.list': 'Список устройств',
  'pages.devices.os': 'ОС',
  'pages.devices.status': 'Статус',
  'pages.devices.user': 'Пользователь',
  'pages.devices.deviceGroup': 'Группа',
  'pages.devices.note': 'Примечание',
  'pages.devices.online': 'В сети',
  'pages.devices.offline': 'Не в сети',
  'pages.devices.days': 'дней',
  'pages.devices.hours': 'часов',
  'pages.devices.minutes': 'минут',
  'pages.devices.justNow': 'только что',
  'pages.devices.enable': 'Включить',
  'pages.devices.disable': 'Отключить',
  'pages.devices.enableSuccess': 'Устройство включено',
  'pages.devices.enableFailed': 'Не удалось включить устройство',
  'pages.devices.disableSuccess': 'Устройство отключено',
  'pages.devices.disableFailed': 'Не удалось отключить устройство',
  'pages.devices.deleteSuccess': 'Устройство удалено',
  'pages.devices.deleteFailed': 'Не удалось удалить устройство',
  'pages.devices.deleteConfirm':
    'Вы уверены, что хотите удалить это устройство?',
  'pages.devices.deletePartialWarning':
    'Устройство удалено, но блокировка или освобождение ID на сервере применены не полностью. Подробности — в разделе «Удалённые устройства».',
  'pages.devices.deletePartialWarningNoAccess':
    'Устройство удалено, но блокировка или освобождение ID на сервере применены не полностью. Обратитесь к администратору с глобальным правом удаления устройств.',
  'pages.devices.deviceInfo': 'username@device_name',
  'pages.devices.strategyInfo': 'Информация о стратегии',
  'pages.devices.device': 'Устройство',
  'pages.devices.strategy': 'Стратегия',
  'pages.devices.info': 'Информация',
  'pages.devices.statusNormal': 'Нормально',
  'pages.devices.statusDisabled': 'Отключено',
  'pages.devices.onlineStatus': 'Статус соединения',
  'pages.devices.deviceGroupSearchTip': 'Фильтр по названию группы устройств',
  'pages.devices.remove': 'Удалить',
  'pages.devices.removeFromGroupSuccess': 'Устройство удалено из группы',
  'pages.devices.removeFromGroupFailed':
    'Не удалось удалить устройство из группы',
  'pages.devices.removeFromGroupConfirm':
    'Вы уверены, что хотите удалить это устройство из группы?',
  'pages.devices.batchRemove': 'Массовое удаление',
  'pages.devices.batchRemoveFromGroupSuccess':
    'Успешно удалено {count} устройство(а) из группы',
  'pages.devices.batchRemoveFromGroupFailed':
    'Не удалось удалить устройства из группы',
  'pages.devices.batchRemoveFromGroupConfirm':
    'Вы уверены, что хотите удалить выбранные устройства из группы?',
  'pages.devices.batchEnable': 'Массовое включение',
  'pages.devices.batchDisable': 'Массовое отключение',
  'pages.devices.batchEnableConfirm':
    'Вы уверены, что хотите включить выбранные устройства?',
  'pages.devices.batchDisableConfirm':
    'Вы уверены, что хотите отключить выбранные устройства?',
  'pages.devices.batchEnableSuccess': 'Успешно включено {count} устройство(а)',
  'pages.devices.batchEnableFailed': 'Не удалось включить устройства',
  'pages.devices.batchEnablePartialFailed':
    'Успешно включено {success} устройство(а), {failed} не удалось',
  'pages.devices.batchDisableSuccess':
    'Успешно отключено {count} устройство(а)',
  'pages.devices.batchDisableFailed': 'Не удалось отключить устройства',
  'pages.devices.batchDisablePartialFailed':
    'Успешно отключено {success} устройство(а), {failed} не удалось',
  'pages.devices.edit': 'Редактировать устройство',
  'pages.devices.updateSuccess': 'Устройство обновлено',
  'pages.devices.updateFailed': 'Не удалось обновить устройство',
  'pages.devices.selectUser': 'Выберите пользователя',
  'pages.devices.selectDeviceGroup': 'Выберите группу устройств',
  'pages.devices.selectStrategy': 'Выберите стратегию',
  'pages.devices.connect': 'Подключить',
  'pages.devices.connectRemoteDesktop': 'Удалённый рабочий стол',
  'pages.devices.connectFileTransfer': 'Передача файлов',
  'pages.devices.connectViewCamera': 'Просмотр камеры',
  'pages.devices.connectPortForward': 'Перенаправление портов',
  'pages.devices.connectRdp': 'RDP',
  'pages.devices.connectTerminal': 'Терминал',
  'pages.devices.connectTerminalAdmin': 'Терминал (Админ)',
  'pages.devices.searchIdPlaceholder': 'Поиск по ID устройства',
  'pages.devices.searchUserPlaceholder': 'Поиск по имени пользователя',
  'pages.devices.searchOsPlaceholder': 'Поиск по ОС',
  'pages.devices.searchDeviceGroupPlaceholder':
    'Поиск по названию группы устройств',
  'pages.devices.searchDeviceNamePlaceholder': 'Поиск по названию устройства',
  'pages.devices.exportCsv': 'Экспорт CSV',
  'pages.devices.exportCsvSuccess': 'Экспортировано {count} устройств(а) в CSV',
  'pages.devices.exportCsvFailed': 'Ошибка экспорта CSV',
  'pages.devices.presenceAnomalyTitle':
    'У {count} устройств(а) несогласованное состояние',
  'pages.devices.presenceAnomalyHint':
    'hbbs и heartbeat Console — независимые источники. Проверьте адрес API-сервера клиента и связь между клиентом, hbbs и Console.',
  'pages.devices.presence.hbbsOnlineConsoleOffline':
    'Зарегистрировано в hbbs, но нет heartbeat Console',
  'pages.devices.presence.consoleOnlineHbbsOffline':
    'Достигает API Console, но не зарегистрировано в hbbs',
  'pages.devices.presence.hbbsOnly':
    'В сети в hbbs, но отсутствует в списке устройств Console',
  'pages.devices.presence.hbbsOnlyTombstoned':
    '{count} из них удалены в Console; восстановите их в разделе «Удалённые устройства», если они должны вернуться.',
  'pages.devices.presence.hbbsOnlyTombstonedNoAccess':
    '{count} из них удалены в Console; чтобы восстановить их, обратитесь к администратору с глобальным правом удаления устройств.',
  'pages.devices.id': 'ID устройства',
  'pages.devices.deletedDevices': 'Удалённые устройства',
  'pages.devices.deletedDevicesHint':
    'Удалённые устройства больше не регистрируются. Восстановление удаляет надгробие и снимает блокировку протокола, чтобы следующий heartbeat мог зарегистрировать устройство снова.',
  'pages.devices.deletedDevicesLoadFailed':
    'Не удалось загрузить удалённые устройства',
  'pages.devices.noDeletedDevices': 'Нет удалённых устройств',
  'pages.devices.banned': 'Заблокировано',
  'pages.devices.releaseStatus': 'Освобождение ID',
  'pages.devices.releaseNotRequested': 'Не запрошено',
  'pages.devices.idReleased': 'Освобождён',
  'pages.devices.idNotReleased': 'Ожидает',
  'pages.devices.deletedBy': 'Удалил',
  'pages.devices.deletedAt': 'Удалено',
  'pages.devices.restore': 'Восстановить',
  'pages.devices.restoreConfirm':
    'Восстановить это устройство? Оно сможет снова зарегистрироваться.',
  'pages.devices.restoreSuccess':
    'Устройство восстановлено; оно может снова зарегистрироваться',
  'pages.devices.restoreFailed': 'Не удалось восстановить устройство',
};
