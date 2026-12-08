export default {
  'pages.servers.title': 'Управление серверами',
  'pages.servers.exportConfig': 'Экспорт конфигурации',
  'pages.servers.refresh': 'Обновить',
  'pages.servers.permissionDenied':
    'У вас нет прав для просмотра управления серверами.',
  'pages.servers.fetchFailed':
    'Не удалось получить данные сервиса. Отображаемая информация может быть устаревшей.',
  'pages.servers.operationFailed':
    'Операция не удалась. Проверьте статус и журналы целевого экземпляра.',
  'pages.servers.serviceInstance': 'Экземпляр сервиса',
  'pages.servers.selectServiceInstance': 'Выберите экземпляр сервиса',
  'pages.servers.unavailable': 'Недоступно',
  'pages.servers.unreachable': 'Недостижим',
  'pages.servers.instanceNoLongerListed':
    'Экземпляр {label} больше не в списке. Выберите другой экземпляр или дождитесь его переподключения. Цель операции не изменится автоматически.',
  'pages.servers.instanceUnreachable':
    '{label} в настоящее время недостижим; статус выполнения не может быть подтверждён.',
  'pages.servers.restartRequested': 'Запрошен перезапуск для {label}.',
  'pages.servers.overviewHint':
    'Просматривайте основной сервис и все реле вместе. Действия каждой карточки относятся только к этому экземпляру сервиса.',
  'pages.servers.serviceInstancesUnavailable':
    'Экземпляры сервиса недоступны. Проверьте управляющее подключение.',
  'pages.servers.version': 'Версия',
  'pages.servers.uptimeSeconds': 'Время работы (секунды)',
  'pages.servers.relayAddress': 'Адрес реле',
  'pages.servers.relaySessions': 'Сессии реле',
  'pages.servers.image': 'Образ',
  'pages.servers.restartCount': 'Количество перезапусков',
  'pages.servers.publicKey': 'Публичный ключ',
  'pages.servers.logs': 'Журналы',
  'pages.servers.configuration': 'Конфигурация',
  'pages.servers.restart': 'Перезапустить',
  'pages.servers.restartConfirm': 'Перезапустить {label}?',
  'pages.servers.restartDescription':
    'Подключения, обрабатываемые этим экземпляром, будут прерваны.',
  'pages.servers.tcpInfoHint':
    'Информация TCP ниже описывает среду, в которой работает бэкенд консоли.',
  'pages.servers.filterRelays': 'Фильтр реле',
  'pages.servers.allRelays': 'Все реле',
  'pages.servers.sessionsHint':
    'Показаны только сессии реле hbbr. Отключение направлено на реле, владеющее этой строкой. Прямые подключения используют механизм отключения по пульсу клиента.',
  'pages.servers.relayNoLongerListed':
    'Реле {filter} больше не в списке. Цель фильтра сохранена.',
  'pages.servers.primaryUnreachable':
    'Основной сервис недостижим; полный список реле недоступен.',
  'pages.servers.noRelaysDiscovered':
    'Не обнаружено реле для запроса, поэтому сессии не могут быть перечислены. Проверьте регистрацию hbbr и управляющее подключение.',
  'pages.servers.sessionQueriesFailed':
    'Запросы сессий не удались для {relays}. Результаты неполные.',
  'pages.servers.relay': 'Реле',
  'pages.servers.reportedTargetId': 'Сообщённый целевой ID',
  'pages.servers.endpoints': 'Endpoints',
  'pages.servers.transport': 'Транспорт',
  'pages.servers.started': 'Начало',
  'pages.servers.trafficBytes': 'Трафик (байты)',
  'pages.servers.action': 'Действие',
  'pages.servers.closeSessionConfirm': 'Закрыть эту сессию реле на {name}?',
  'pages.servers.sessionCloseRequested': 'Запрошено закрытие сессии.',
  'pages.servers.closing': 'Закрытие',
  'pages.servers.disconnect': 'Отключить',
  'pages.servers.unsavedChanges':
    'Есть несохранённые изменения. Они не будут применены до сохранения.',
  'pages.servers.configSavedRestartNeeded':
    'Конфигурация сохранена; {label} всё ещё требует перезапуска для некоторых настроек.',
  'pages.servers.dynamicSettingsHint':
    'Динамические настройки не требуют перезапуска после сохранения. Поля, отмеченные "Требуется перезапуск", будут определены после сохранения.',
  'pages.servers.serviceOffline':
    'Сервис офлайн. Показаны сохранённые переопределения; незаданные поля сохраняют параметры развёртывания.',
  'pages.servers.restartRequired': 'Требуется перезапуск',
  'pages.servers.dynamicSetting': 'Динамическая настройка',
  'pages.servers.secretFieldPlaceholder':
    'Сохранить текущее значение или ввести новое',
  'pages.servers.saveConfiguration': 'Сохранить конфигурацию',
  'pages.servers.restartToApply': 'Перезапустить для применения',
  'pages.servers.restartToApplyConfirm':
    'Перезапустить {label} для применения сохранённых настроек?',
  'pages.servers.configSavedRestart':
    'Конфигурация сохранена для {label}; некоторые настройки требуют перезапуска.',
  'pages.servers.dynamicConfigSaved':
    'Динамическая конфигурация сохранена для {label}; перезапуск не требуется.',
  'pages.servers.bansScope':
    'Область: hbbs · {name} и все hbbr, которыми он управляет. Сохранение заменяет полный набор правил блокировки.',
  'pages.servers.bansScopeDescription':
    'Правила ID устройства блокируют регистрацию и подключения, нацеленные на этот ID. Правила IP проверяют оба конца реле. Существующие прямые подключения не могут быть закрыты сервером реле.',
  'pages.servers.bansPrimaryChanged':
    'Основной сервис изменился. Эти правила блокировки всё ещё принадлежат предыдущему основному сервису и не могут быть сохранены для новой цели. Обновите и отмените черновик для перезагрузки.',
  'pages.servers.bansPending': 'Ожидание',
  'pages.servers.bansManagedByHbbs': 'Управляется hbbs',
  'pages.servers.bansApplied': 'Применено',
  'pages.servers.bansDistributionHint':
    'Правила блокировки распределяются hbbs. Эта страница не подтверждает синхронизацию для каждого отдельного реле.',
  'pages.servers.bansUnsaved':
    'Правила блокировки имеют несохранённые изменения.',
  'pages.servers.replaceBanRulesConfirm':
    'Заменить полный набор правил блокировки?',
  'pages.servers.replaceBanRulesContent':
    'Это сохранение затрагивает hbbs · {name} и все hbbr, которыми он управляет, а не одно реле.',
  'pages.servers.confirmSaveRules': 'Сохранить правила',
  'pages.servers.keepEditing': 'Продолжить редактирование',
  'pages.servers.discardTitle': 'Отменить несохранённые изменения?',
  'pages.servers.discardContent':
    'Изменения в {label} не сохранены. Продолжение отменит их.',
  'pages.servers.discardOk': 'Отменить и продолжить',
  'pages.servers.discardCancel': 'Продолжить редактирование',
  'pages.servers.globalBanRulesSaved':
    'Глобальные правила блокировки сохранены.',
  'pages.servers.someRulesPending':
    'Некоторые правила всё ещё ожидают синхронизации.',
  'pages.servers.deviceIdsLabel': 'ID устройств (по одному на строку)',
  'pages.servers.ipAddressesLabel': 'IP-адреса (по одному на строку)',
  'pages.servers.saveRules': 'Сохранить правила',
  'pages.servers.globalBanRules': 'глобальные правила блокировки',
  'pages.servers.tabServices': 'Сервисы',
  'pages.servers.tabRelaySessions': 'Сессии реле',
  'pages.servers.tabLogs': 'Журналы',
  'pages.servers.tabConfiguration': 'Конфигурация',
  'pages.servers.tabBans': 'Блокировки',
  'pages.servers.export.title': 'Экспорт конфигурации сервера',
  'pages.servers.export.description':
    'Заполните адреса серверов, к которым клиентам нужно подключаться. Сгенерированная строка конфигурации и QR-код могут использоваться для быстрого импорта настроек в клиенты RustDesk.',
  'pages.servers.export.idServer': 'ID-сервер',
  'pages.servers.export.idServerPlaceholder': 'напр. myrustdesk.example.com',
  'pages.servers.export.relayServer': 'Сервер реле',
  'pages.servers.export.relayServerPlaceholder': 'напр. myrustdesk.example.com',
  'pages.servers.export.apiServer': 'API-сервер',
  'pages.servers.export.apiServerPlaceholder':
    'напр. https://myrustdesk.example.com',
  'pages.servers.export.key': 'Ключ',
  'pages.servers.export.keyPlaceholder': 'Публичный ключ сервера',
  'pages.servers.export.configString': 'Строка конфигурации',
  'pages.servers.export.pasteHint':
    'В клиенте RustDesk перейдите в Сеть → ID/Relay-сервер и нажмите кнопку вставки для импорта.',
  'pages.servers.export.qrCode': 'QR-код',
  'pages.servers.export.qrCodeHint':
    'Мобильные клиенты RustDesk могут сканировать этот QR-код с помощью кнопки сканирования на странице настроек.',
};
