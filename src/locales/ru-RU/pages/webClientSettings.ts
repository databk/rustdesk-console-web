export default {
  'pages.webClientSettings.title': 'Веб-клиент',
  'pages.webClientSettings.description':
    'Настройка браузерного клиента удалённого управления, предоставляемого шлюзом консоли',
  'pages.webClientSettings.enabled': 'Включить веб-клиент',
  'pages.webClientSettings.enableShort': 'Вкл.',
  'pages.webClientSettings.enabledHelp':
    'После включения конфигурация ниже должна быть полной и корректной',
  'pages.webClientSettings.unsaved': 'Не сохранено',
  'pages.webClientSettings.probeButton': 'Проверить связь',
  'pages.webClientSettings.allowedOrigin': 'Разрешённый источник',
  'pages.webClientSettings.allowedOriginList':
    'Список разрешённых источников (Origin)',
  'pages.webClientSettings.allowedOriginRequired':
    'Введите разрешённый источник',
  'pages.webClientSettings.allowedOriginInvalid':
    'Должен быть источник https:// или локальный http://localhost / 127.0.0.1',
  'pages.webClientSettings.allowedOriginHelp':
    'Разрешённые источники браузера; оставьте пустым для наследования URL фронтенда',
  'pages.webClientSettings.originAddInvalid':
    'Неверный формат: используйте https:// или http://localhost / 127.0.0.1 (указывайте нестандартный порт, без пути).',
  'pages.webClientSettings.idServerUrl': 'ID-сервер (hbbs)',
  'pages.webClientSettings.idServerUrlRequired': 'Введите URL ID-сервера',
  'pages.webClientSettings.idServerUrlInvalid':
    'Должен быть URL ws:// или wss://',
  'pages.webClientSettings.idServerUrlHelp':
    'WebSocket-URL для подключения бэкенда Console к hbbs, напр. ws://hbbs:21118',
  'pages.webClientSettings.relayServerUrl': 'Relay-сервер (hbbr)',
  'pages.webClientSettings.relayServerUrlRequired': 'Введите URL relay-сервера',
  'pages.webClientSettings.relayServerUrlInvalid':
    'Должен быть URL ws:// или wss://',
  'pages.webClientSettings.relayServerUrlHelp':
    'WebSocket-URL для подключения бэкенда Console к hbbr, напр. ws://hbbr:21119',
  'pages.webClientSettings.serverPublicKey':
    'Публичный ключ сервера (id_ed25519.pub)',
  'pages.webClientSettings.serverPublicKeyRequired':
    'Введите публичный ключ сервера',
  'pages.webClientSettings.serverPublicKeyInvalid':
    'Должен быть ключ Ed25519 в Base64 длиной 32 байта (как у hbbs/hbbr)',
  'pages.webClientSettings.serverPublicKeyHelp':
    'Публичный ключ в Base64 длиной 32 байта от hbbs/hbbr (id_ed25519.pub)',
  'pages.webClientSettings.upstreamTitle':
    'Внутренние апстримы (необязательно)',
  'pages.webClientSettings.upstreamHelp':
    'Объединены с адресами серверов выше; указывайте ws:// или wss:// напрямую.',
  'pages.webClientSettings.iceTitle': 'Серверы WebRTC ICE (необязательно)',
  'pages.webClientSettings.iceServers': 'Серверы ICE',
  'pages.webClientSettings.iceServersHelp':
    'STUN/TURN-серверы для обхода NAT в WebRTC P2P.',
  'pages.webClientSettings.idUpstreamUrl': 'URL апстрима ID',
  'pages.webClientSettings.idUpstreamUrlInvalid':
    'Должен быть URL ws:// или wss://',
  'pages.webClientSettings.relayUpstreamUrl': 'URL апстрима relay',
  'pages.webClientSettings.relayUpstreamUrlInvalid':
    'Должен быть URL ws:// или wss://',
  'pages.webClientSettings.saveSuccess':
    'Конфигурация веб-клиента сохранена и применена',
  'pages.webClientSettings.saveFailed':
    'Не удалось сохранить конфигурацию веб-клиента',
  'pages.webClientSettings.saveIncomplete':
    'Невозможно сохранить. Исправьте: {fields}',
  'pages.webClientSettings.loadFailed':
    'Не удалось загрузить конфигурацию веб-клиента',
  'pages.webClientSettings.createdAt': 'Дата создания',
  'pages.webClientSettings.updatedAt': 'Дата обновления',
  'pages.webClientSettings.validation.idServerUrl':
    'Недействительный URL ID-сервера',
  'pages.webClientSettings.validation.relayServerUrl':
    'Недействительный URL relay-сервера',
  'pages.webClientSettings.validation.serverPublicKey':
    'Недействительный публичный ключ сервера',
  'pages.webClientSettings.validation.allowedOrigin':
    'Недействительный разрешённый источник',
  'pages.webClientSettings.validation.idUpstreamUrl':
    'Недействительный URL апстрима ID',
  'pages.webClientSettings.validation.relayUpstreamUrl':
    'Недействительный URL апстрима relay',

  'pages.webClientSettings.overall.ready': 'Все узлы готовы',
  'pages.webClientSettings.overall.error': 'Маршрут заблокирован',
  'pages.webClientSettings.overall.probing': 'Проверка…',
  'pages.webClientSettings.overall.deviceNotReady': 'Устройство не готово',
  'pages.webClientSettings.overall.incomplete': 'Не завершено',
  'pages.webClientSettings.overall.disabled': 'Отключено',

  'pages.webClientSettings.tab.relay': 'Управляемый Relay',
  'pages.webClientSettings.tab.defaultTag': 'По умолчанию',
  'pages.webClientSettings.tab.webrtc': 'Ускорение WebRTC P2P',
  'pages.webClientSettings.tab.plannedTag': 'Запланировано',
  'pages.webClientSettings.tab.enabledTag': 'Включено',
  'pages.webClientSettings.tab.disabledTag': 'Выключено',

  'pages.webClientSettings.topo.tip':
    'Нажмите на узел или метку статуса, чтобы перейти к настройке ниже',
  'pages.webClientSettings.topo.observeDevice': 'Наблюдаемое устройство',
  'pages.webClientSettings.topo.noDeviceSelected': 'Только общий маршрут',
  'pages.webClientSettings.topo.lastChecked': 'Проверка {time}',
  'pages.webClientSettings.topo.neverChecked': 'Не проверялось',
  'pages.webClientSettings.topo.browser': 'Браузер',
  'pages.webClientSettings.topo.console': 'Шлюз Console',
  'pages.webClientSettings.topo.consoleLocal': 'Вкл. · Локальный авто',
  'pages.webClientSettings.topo.consoleOn': 'Вкл. · Под защитой',
  'pages.webClientSettings.topo.consoleOff': 'Отключено',
  'pages.webClientSettings.topo.switchOn': 'Включено',
  'pages.webClientSettings.topo.switchOff': 'Выключено',
  'pages.webClientSettings.status.connectedShort': 'OK {ms}мс',
  'pages.webClientSettings.status.pendingShort': 'Ожидание',
  'pages.webClientSettings.topo.hbbs': 'hbbs · ID и ключ',
  'pages.webClientSettings.topo.hbbr': 'hbbr · Relay',
  'pages.webClientSettings.topo.keyOk': 'Ключ ✓',
  'pages.webClientSettings.topo.keyInvalid': 'Ключ неверен',
  'pages.webClientSettings.topo.keyMissing': 'Нет ключа',
  'pages.webClientSettings.topo.peerDefault': 'Устройство',
  'pages.webClientSettings.topo.peerGlobalReady': 'Маршрут готов',
  'pages.webClientSettings.topo.peerWaiting': 'Ожидает настройки',
  'pages.webClientSettings.topo.peerAllReady': '{passed}/{total} Готово',
  'pages.webClientSettings.topo.rtcBrowser': 'Браузер',
  'pages.webClientSettings.topo.rtcBrowserSub': 'Инициирует WebRTC P2P',
  'pages.webClientSettings.topo.rtcConsole': 'Авторизация Console',
  'pages.webClientSettings.topo.rtcConsoleSub': 'Только права и сигналинг',
  'pages.webClientSettings.topo.rtcHbbs': 'hbbs · Сигналинг',
  'pages.webClientSettings.topo.rtcHbbsSub': 'Обмен SDP и ICE',
  'pages.webClientSettings.topo.rtcIceSub': 'Определение NAT и P2P',
  'pages.webClientSettings.topo.rtcIceInvalid': 'Неверный формат',
  'pages.webClientSettings.topo.rtcIceOff': 'Выключено',
  'pages.webClientSettings.topo.rtcIcePlanned': 'Запланировано',
  'pages.webClientSettings.topo.signaling': 'Сигналинг',
  'pages.webClientSettings.topo.p2pRailDisabled':
    'WebRTC P2P отключён · Все сессии идут через управляемый Relay',
  'pages.webClientSettings.topo.p2pRail':
    'WebRTC P2P готов · Автооткат на hbbr при таймауте',
  'pages.webClientSettings.topo.p2pRailFallback':
    'Устройство недоступно или < 1.5.0 · Откат на hbbr relay',
  'pages.webClientSettings.topo.p2pRailPlanned':
    'Прямой WebRTC P2P (запланировано)',
  'pages.webClientSettings.topo.p2pRailPending':
    'WebRTC P2P включён · Ожидание проверки сигналинга',
  'pages.webClientSettings.topo.p2pRailBlockedSignal':
    'WebRTC P2P заблокирован · Шлюз или сигналинг hbbs недоступен',
  'pages.webClientSettings.topo.p2pRailBlockedIce':
    'WebRTC P2P заблокирован · Неверный формат STUN / TURN',
  'pages.webClientSettings.topo.p2pRailBlockedPeer':
    'WebRTC P2P заблокирован · Устройство или права не готовы',

  'pages.webClientSettings.status.connectedMs': 'OK {ms}ms',
  'pages.webClientSettings.status.probingShort': 'Проверка',
  'pages.webClientSettings.status.unreachableShort': 'Недоступно',
  'pages.webClientSettings.status.proxyErrorShort': 'Ошибка прокси',
  'pages.webClientSettings.status.unset': 'Не задано',

  'pages.webClientSettings.section.entry': 'Вход и источники',
  'pages.webClientSettings.section.entryDesc':
    'URL браузера, которым разрешён доступ к шлюзу.',
  'pages.webClientSettings.section.proxy': 'Обратный прокси',
  'pages.webClientSettings.section.proxyDesc':
    'Проверка проброса WebSocket внешним прокси.',
  'pages.webClientSettings.section.servers': 'Серверы RustDesk',
  'pages.webClientSettings.section.serversDesc':
    'Подключение только с бэкенда, скрыто от браузера.',
  'pages.webClientSettings.section.access': 'Права и устройство',
  'pages.webClientSettings.section.accessDesc':
    'Проверка прав аккаунта и выбранного устройства.',

  'pages.webClientSettings.origin.insecureHttp': 'Открытый HTTP запрещён',
  'pages.webClientSettings.origin.unconfigured': 'Источники не заданы',
  'pages.webClientSettings.origin.currentNotListed': 'Текущий URL не в списке',
  'pages.webClientSettings.origin.inherited': 'Наследовано от сайта',
  'pages.webClientSettings.origin.countAllowed': 'Разрешено: {count}',
  'pages.webClientSettings.origin.emptyList':
    'Список пуст. Добавьте источник ниже или задайте URL фронтенда в Общих настройках.',
  'pages.webClientSettings.origin.goGeneral': 'Общие настройки ›',
  'pages.webClientSettings.origin.tagInherited': 'По умолчанию',
  'pages.webClientSettings.origin.tagSite': 'URL сайта',
  'pages.webClientSettings.origin.tagLoopback': 'Localhost',
  'pages.webClientSettings.origin.tagCustom': 'Свой',
  'pages.webClientSettings.origin.tagCurrent': 'Текущий',
  'pages.webClientSettings.origin.remove': 'Удалить',
  'pages.webClientSettings.origin.inputPlaceholder':
    'Введите источник, напр. https://rd.example.com или http://localhost:21114',
  'pages.webClientSettings.origin.addBtn': '+ Добавить',
  'pages.webClientSettings.origin.siteDefaultShort': 'По умолчанию',
  'pages.webClientSettings.origin.currentShort': 'Текущий URL',
  'pages.webClientSettings.origin.resetInherit': 'Вернуть только URL сайта',

  'pages.webClientSettings.proxy.probing':
    'Проверка WebSocket /api/web-client/socket…',
  'pages.webClientSettings.proxy.insecureHttp':
    'Открытый HTTP по сети отключает видеодекодер браузера. Используйте HTTPS или localhost.',
  'pages.webClientSettings.proxy.ok':
    'Обратный прокси корректно пробрасывает WebSocket ({ms}ms).',
  'pages.webClientSettings.proxy.rejected':
    'Шлюз отклонил пробу. Проверьте передачу заголовка Origin.',
  'pages.webClientSettings.proxy.timeout':
    'Таймаут WebSocket-пробы на /api/web-client/socket.',
  'pages.webClientSettings.proxy.upgradeFailed':
    'Сбой WebSocket Upgrade на /api/web-client/socket. Проверьте заголовки Upgrade / Connection.',
  'pages.webClientSettings.proxy.idle':
    'Нажмите «Проверить связь» для теста обратного прокси.',
  'pages.webClientSettings.proxy.showNginx':
    'Показать минимальный фрагмент Nginx',
  'pages.webClientSettings.proxy.hideNginx': 'Скрыть фрагмент Nginx',
  'pages.webClientSettings.proxy.copy': 'Копировать',
  'pages.webClientSettings.proxy.copied': 'Скопировано',

  'pages.webClientSettings.servers.modeLocal': 'На этом сервере',
  'pages.webClientSettings.servers.detectedDocker': 'Docker локально',
  'pages.webClientSettings.servers.detectedLoopback': 'Локально 127.0.0.1',
  'pages.webClientSettings.servers.notDetected': 'Не найдено',
  'pages.webClientSettings.servers.localSubAuto':
    'Локальные сервисы и ключ определены автоматически.',
  'pages.webClientSettings.servers.localSubKeyNeeded':
    'Локальные сервисы найдены; вставьте публичный ключ один раз.',
  'pages.webClientSettings.servers.localSubNone':
    'На этом хосте не обнаружены работающие hbbs / hbbr.',
  'pages.webClientSettings.servers.modeExternal': 'Другой сервер',
  'pages.webClientSettings.servers.externalTag': 'Внешний',
  'pages.webClientSettings.servers.externalSub':
    'Указать удалённые адреса hbbs / hbbr и ключ вручную.',
  'pages.webClientSettings.servers.editKey': 'Изменить ключ',
  'pages.webClientSettings.servers.keyAutoRead': 'Авточтение',
  'pages.webClientSettings.servers.keyValid': '32 байта OK',
  'pages.webClientSettings.servers.keyInvalidShort': 'Неверный ключ',
  'pages.webClientSettings.servers.keyPasteNeeded': 'Нужно вставить',
  'pages.webClientSettings.servers.keyPlaceholder':
    'Вставьте id_ed25519.pub (Base64 32 байта)',
  'pages.webClientSettings.servers.keyChangedNotice':
    'Локальное обнаружение нашло другой ключ ({discovered}), отличный от принятого ({current}). Принятый ключ сохраняется до явного подтверждения.',
  'pages.webClientSettings.servers.adoptDiscoveredKey':
    'Принять найденный ключ',

  'pages.webClientSettings.probeError.invalidUrl':
    'Должен начинаться с ws:// или wss://',
  'pages.webClientSettings.probeError.dns':
    'Ошибка DNS. Проверьте имя хоста или сеть Docker.',
  'pages.webClientSettings.probeError.refused':
    'Соединение отклонено. Проверьте, запущен ли сервис на этом порту.',
  'pages.webClientSettings.probeError.timeout':
    'Таймаут соединения. Проверьте файрвол или маршрутизацию.',
  'pages.webClientSettings.probeError.tls': 'Ошибка проверки TLS-сертификата.',
  'pages.webClientSettings.probeError.httpRejected':
    'Сервер вернул HTTP {status} вместо WebSocket 101.',
  'pages.webClientSettings.probeError.upstream':
    'Ошибка рукопожатия WebSocket.',

  'pages.webClientSettings.access.currentAccount': 'Текущий аккаунт ({name})',
  'pages.webClientSettings.access.remoteOk': 'Веб-управление: Есть',
  'pages.webClientSettings.access.remoteMissing': 'Веб-управление: Нет',
  'pages.webClientSettings.access.fileOk': 'Файлы: Есть',
  'pages.webClientSettings.access.fileMissing': 'Файлы: Нет',
  'pages.webClientSettings.access.missingCanManage':
    'У вашей учётной записи пока нет права на веб-управление.',
  'pages.webClientSettings.access.missingAskAdmin':
    'У вас нет права на веб-управление. Запросите доступ у администратора.',
  'pages.webClientSettings.access.goRoles': 'Настроить в Ролях ›',
  'pages.webClientSettings.access.deviceCheck': 'Диагностика устройства',
  'pages.webClientSettings.access.selectDevice':
    'Выберите устройство для проверки',
  'pages.webClientSettings.access.deviceReadyCount':
    'Готово ({passed}/{total})',
  'pages.webClientSettings.access.deviceBlockedCount':
    'Блокировка ({passed}/{total})',
  'pages.webClientSettings.access.noDevicesHint':
    'Выберите устройство выше, чтобы проверить 4 условия готовности.',

  'pages.webClientSettings.deviceCheck.label.access': 'Доступ аккаунта',
  'pages.webClientSettings.deviceCheck.label.status': 'Статус',
  'pages.webClientSettings.deviceCheck.label.heartbeat': 'Пульс Console',
  'pages.webClientSettings.deviceCheck.label.hbbs': 'Регистрация hbbs',
  'pages.webClientSettings.deviceCheck.authorized': 'Разрешено',
  'pages.webClientSettings.deviceCheck.unverified': 'Ожидает проверки',
  'pages.webClientSettings.deviceCheck.noConnectPerm': 'Нет права веб-доступа',
  'pages.webClientSettings.deviceCheck.noDeviceScope': 'Вне группы доступа',
  'pages.webClientSettings.deviceCheck.statusActive': 'Активно',
  'pages.webClientSettings.deviceCheck.statusDisabled': 'Отключено',
  'pages.webClientSettings.deviceCheck.statusDuplicate': 'Дубликат ID',
  'pages.webClientSettings.deviceCheck.statusNotFound': 'Не найдено',
  'pages.webClientSettings.deviceCheck.consoleOnline': 'В сети',
  'pages.webClientSettings.deviceCheck.consoleOffline': 'Не в сети',
  'pages.webClientSettings.deviceCheck.hbbsOnline': 'В сети в hbbs',
  'pages.webClientSettings.deviceCheck.hbbsOffline': 'Нет в hbbs',
  'pages.webClientSettings.deviceCheck.hbbsBanned': 'Заблокировано',
  'pages.webClientSettings.deviceCheck.hbbsUnavailable': 'Не отслеживается',
  'pages.webClientSettings.deviceCheck.hbbsMismatched':
    'Другой hbbs · Не подтверждено',

  'pages.webClientSettings.rtc.policyTitle': 'Стратегия WebRTC P2P',
  'pages.webClientSettings.rtc.policyDesc':
    'Сначала прямое P2P, при сбое откат на relay.',
  'pages.webClientSettings.rtc.toggleLabel':
    'Разрешить браузерам прямое подключение WebRTC P2P',
  'pages.webClientSettings.rtc.toggleDesc':
    'Автоматический возврат к hbbr через 2,5 секунды при неудачном пробитии NAT.',
  'pages.webClientSettings.rtc.iceTitle': 'Серверы STUN / TURN',
  'pages.webClientSettings.rtc.iceDesc':
    'Помогают определить внешний NAT-адрес.',
  'pages.webClientSettings.rtc.iceField': 'Список ICE (необязательно)',
  'pages.webClientSettings.rtc.stage3Persist': 'Глобальная настройка',
  'pages.webClientSettings.rtc.siteWideDefault': 'Глобально · Встроенный STUN',
  'pages.webClientSettings.rtc.siteWideCustom':
    'Глобально · {count} сервер(ов)',
  'pages.webClientSettings.rtc.iceInvalid': 'Неверный формат ICE',
  'pages.webClientSettings.rtc.iceTooLong': 'Превышено {max} симв.',
  'pages.webClientSettings.rtc.iceTooMany': 'Превышено {max} записей',
  'pages.webClientSettings.rtc.boundaryNote':
    'Трафик P2P идёт в обход Console: стандартные браузеры проверяют отзыв прав каждые 15с и кооперативно отключаются, но Console не может принудительно разорвать соединение модифицированного клиента на сетевом уровне. Оставьте WebRTC выключенным, если требуется строгое серверное отключение. Учётные данные TURN передаются только при включении.',
  'pages.webClientSettings.validation.iceServers':
    'Неверный список ICE (допустимы только stun:, turn:, turns:; для TURN нужны логин и пароль)',
  'pages.webClientSettings.validation.iceServersTooLong':
    'Список серверов ICE не должен превышать {max} символов',
  'pages.webClientSettings.validation.iceServersTooMany':
    'Список серверов ICE допускает не более {max} записей',
  'pages.webClientSettings.rtc.icePlaceholder':
    'Если пусто, используется встроенный STUN; свой список заменяет значения по умолчанию (укажите STUN вместе с turn:turn.example.com:3478 user pass)',
  'pages.webClientSettings.rtc.deviceTitle': 'Проверка устройства',
  'pages.webClientSettings.rtc.deviceDesc':
    'Проверяет поддержку WebRTC версией клиента.',
  'pages.webClientSettings.rtc.versionReq': 'Версия клиента',
  'pages.webClientSettings.rtc.supportedShort': 'P2P готов',
  'pages.webClientSettings.rtc.fallbackShort': 'Только Relay',
  'pages.webClientSettings.rtc.expectedRoute': 'Ожидаемый маршрут',
  'pages.webClientSettings.rtc.routeP2p': 'Сначала P2P (откат 2,5с)',
  'pages.webClientSettings.rtc.routeRelay': 'Управляемый Relay',

  'pages.webClientSettings.help.entry.title':
    'Зачем нужны разрешённые источники?',
  'pages.webClientSettings.help.entry.line1':
    'Ограничивает сайты, с которых разрешено открывать WebSocket к шлюзу, защищая от межсайтового перехвата.',
  'pages.webClientSettings.help.entry.line2':
    'Порты: стандартные 443/80 не указываются, нестандартные (:21114, :8443) обязательны.',
  'pages.webClientSettings.help.entry.line3':
    'По умолчанию наследует «Общие настройки → Сайт → URL фронтенда». Разрешены https:// и http://localhost / 127.0.0.1.',
  'pages.webClientSettings.help.proxy.title':
    'Что такое путь обратного прокси?',
  'pages.webClientSettings.help.proxy.line1':
    'В публичном HTTPS перед Console обычно стоит Nginx / Caddy / Traefik.',
  'pages.webClientSettings.help.proxy.line2':
    'Удалённый экран работает через WebSocket (/api/web-client/socket) и требует заголовки Upgrade и Connection.',
  'pages.webClientSettings.help.proxy.line3':
    'Заполнять ничего не нужно — нажмите «Проверить связь» для реальной проверки прокси.',
  'pages.webClientSettings.help.console.title': 'Шлюз авторизации Console',
  'pages.webClientSettings.help.console.line1':
    'Проверяет вход, права RBAC и принадлежность устройства, затем прозрачно проксирует шифрованный трафик.',
  'pages.webClientSettings.help.console.line2':
    'Не расшифровывает экран и пароли, не раскрывает внутренние адреса hbbs/hbbr.',
  'pages.webClientSettings.help.servers.title':
    'Автоопределение vs Внешний сервер и Публичный ключ',
  'pages.webClientSettings.help.servers.line1':
    'На том же хосте или в сети Docker Console сама находит hbbs/hbbr и читает id_ed25519.pub.',
  'pages.webClientSettings.help.servers.line2':
    'Если hbbs/hbbr на другом VPS, выберите «Другой сервер» — авторизация всё равно идёт через Console.',
  'pages.webClientSettings.help.servers.line3':
    'Публичный ключ Ed25519 (id_ed25519.pub) обязателен для проверки подлинности hbbs.',
  'pages.webClientSettings.help.hbbr.title': 'Relay-сервер (hbbr)',
  'pages.webClientSettings.help.hbbr.line1':
    'Ретранслирует зашифрованное видео, ввод и файлы (порт WS 21119), к нему подключается только Console.',
  'pages.webClientSettings.help.peer.title':
    'Как проверяется готовность устройства?',
  'pages.webClientSettings.help.peer.line1':
    'Оцениваются 4 независимых фактора: права аккаунта, активный статус без дублей ID, онлайн-пульс Console и регистрация в hbbs.',
  'pages.webClientSettings.help.peer.line2':
    'Переключайте наблюдаемое устройство, чтобы сразу видеть, что мешает подключению.',
  'pages.webClientSettings.help.rtcPolicy.title': 'Как работает WebRTC P2P',
  'pages.webClientSettings.help.rtcPolicy.line1':
    'Авторизация и сигналинг идут через Console и hbbs, после чего поток идёт напрямую P2P.',
  'pages.webClientSettings.help.rtcPolicy.line2':
    'При жёстком NAT через 2,5 секунды выполняется автоматический откат на hbbr.',
  'pages.webClientSettings.help.rtcIce.title': 'Роль STUN и TURN',
  'pages.webClientSettings.help.rtcIce.line1':
    'STUN определяет внешний NAT-адрес; TURN служит резервным ретранслятором.',
  'pages.webClientSettings.help.rtcIce.line2':
    'Если оставить пустым, используются публичные STUN и откат на hbbr.',
  'pages.webClientSettings.help.rtcReq.title': 'Требования и контроль WebRTC',
  'pages.webClientSettings.help.rtcReq.line1':
    'Нужен RustDesk 1.5.0+ и совместимый hbbs; старые клиенты остаются на Relay.',
  'pages.webClientSettings.help.rtcReq.line2':
    'После установки P2P браузер проверяет статус отзыва каждые 15с; отключите WebRTC при строгом сетевом контроле.',
  'pages.webClientSettings.originMaxReached':
    'Можно указать не более {max} разрешённых источников.',
  'pages.webClientSettings.origin.tagInvalid': 'Некорректно',
  'pages.webClientSettings.probeFailed':
    'Не удалось выполнить проверку соединения. Проверьте сеть или службу Console.',
  'pages.webClientSettings.tab.transportAria': 'Режим передачи',
  'pages.webClientSettings.topo.peerSelectAria': 'Выбрать целевое устройство',
  'pages.webClientSettings.topo.rtcIceOkTurn': 'ОК {ms}ms · TURN',
  'pages.webClientSettings.topo.rtcIceOkStun': 'ОК {ms}ms · NAT',
  'pages.webClientSettings.topo.rtcIceTurnPartial': 'STUN ОК · TURN сбой',
  'pages.webClientSettings.topo.rtcIceHostOnly': 'Только LAN · Нет STUN',
  'pages.webClientSettings.topo.rtcIceTurnAuthFail': 'Ошибка auth TURN',
  'pages.webClientSettings.topo.rtcIceUnavailable': 'WebRTC недоступен',
  'pages.webClientSettings.topo.rtcIceUnreachable': 'ICE недоступен',
  'pages.webClientSettings.topo.p2pRailBlockedPerm':
    'WebRTC P2P заблокирован · Нет права веб-управления',
  'pages.webClientSettings.topo.p2pRailTurnAuthFail':
    'WebRTC P2P заблокирован · Ошибка авторизации TURN (ICE {code})',
  'pages.webClientSettings.topo.p2pRailUnavailable':
    'WebRTC P2P недоступен · Браузер не поддерживает RTCPeerConnection',
  'pages.webClientSettings.topo.p2pRailIceUnreachable':
    'WebRTC P2P заблокирован · Не получены ICE-кандидаты (проверьте UDP / ICE)',
  'pages.webClientSettings.topo.p2pRailBlockedPeerDetail':
    'WebRTC P2P заблокирован · {reason}',
  'pages.webClientSettings.topo.p2pRailFallbackVersion':
    'Устройство {version} не поддерживает WebRTC · Используется hbbr',
  'pages.webClientSettings.topo.p2pRailProbing':
    'WebRTC P2P · Проверка STUN / TURN…',
  'pages.webClientSettings.rtc.iceDiagDisabled':
    'Включите WebRTC P2P выше для проверки STUN / TURN из браузера.',
  'pages.webClientSettings.rtc.iceDiagProbing':
    'Проверка сбора ICE-кандидатов STUN / TURN в браузере…',
  'pages.webClientSettings.rtc.iceDiagIdle':
    'Нажмите «Проверить связь» выше, чтобы проверить STUN / TURN из браузера.',
  'pages.webClientSettings.rtc.iceDiagOkTurn':
    'Получен relay-кандидат TURN ({ms}ms); обход симметричного NAT доступен.',
  'pages.webClientSettings.rtc.iceDiagOkStun':
    'Получен публичный NAT-кандидат (srflx) через STUN ({ms}ms).',
  'pages.webClientSettings.rtc.iceDiagTurnPartial':
    'STUN ответил ({ms}ms), но TURN не вернул relay-кандидат{detail}; симметричный NAT уйдёт на hbbr.',
  'pages.webClientSettings.rtc.iceDiagHostOnly':
    'Собраны только LAN-кандидаты; STUN/TURN не ответили{detail}. В LAN возможен P2P, через интернет — hbbr.',
  'pages.webClientSettings.rtc.iceDiagTurnAuth':
    'Сервер TURN отклонил учётные данные (ICE {code}). Проверьте логин и пароль.',
  'pages.webClientSettings.rtc.iceDiagUnavailable':
    'RTCPeerConnection недоступен в этом браузере; сессии останутся на ретрансляторе.',
  'pages.webClientSettings.rtc.iceDiagInvalidConfig':
    'Браузер отклонил конфигурацию ICE при создании RTCPeerConnection.',
  'pages.webClientSettings.rtc.iceDiagNoCandidates':
    'Не получено ни одного ICE-кандидата{detail}. Проверьте WebRTC, UDP-файрвол или адреса ICE.',
  'pages.webClientSettings.rtc.accessDesc':
    'Проверяет права аккаунта и готовность устройства к WebRTC P2P.',
  'pages.webClientSettings.rtc.permMissing':
    'WebRTC P2P: Требуется веб-управление',
  'pages.webClientSettings.rtc.permReady': 'WebRTC P2P: Доступен',
  'pages.webClientSettings.rtc.permPolicyOff': 'WebRTC P2P: Отключён политикой',
  'pages.webClientSettings.rtc.checkSignaling': 'Устройство и сигналинг',
  'pages.webClientSettings.rtc.signalingConsoleOnline': 'Активно и онлайн',
  'pages.webClientSettings.rtc.signalingReady': 'Онлайн и зарегистрировано',
  'pages.webClientSettings.rtc.routeFallbackVersion':
    'Откат на relay (< 1.5.0)',
  'pages.webClientSettings.rtc.routeFallbackIceInvalid':
    'Откат на relay (неверный ICE)',
  'pages.webClientSettings.rtc.routeFallbackTurnAuth':
    'Откат на relay (ошибка TURN)',
  'pages.webClientSettings.rtc.routeFallbackIceFail':
    'Откат на relay (сбой ICE)',
  'pages.webClientSettings.rtc.routeLanOnly': 'Только LAN P2P (WAN relay)',
  'pages.webClientSettings.rtc.routeStunOnly': 'STUN P2P (TURN сбой)',
  'pages.webClientSettings.rtc.routeP2pVerified': 'P2P готов ({ms}ms)',
  'pages.webClientSettings.rtc.badgeRelayOff': 'Только relay (WebRTC выкл.)',
  'pages.webClientSettings.rtc.badgeFallbackVersion':
    'Откат на relay (< 1.5.0)',
  'pages.webClientSettings.rtc.badgeIceBlocked':
    'P2P заблокирован ({passed}/{total})',
  'pages.webClientSettings.rtc.badgePartialCount':
    'Частичный P2P ({passed}/{total})',
  'pages.webClientSettings.rtc.badgeReadyCount': 'P2P готов ({passed}/{total})',
  'pages.webClientSettings.rtc.p2pProbeBtn': 'Тест P2P-рукопожатия',
  'pages.webClientSettings.rtc.p2pProbeSaveFirst':
    'Сначала сохраните настройки перед живым тестом P2P.',
  'pages.webClientSettings.rtc.p2pProbeEnableFirst':
    'Сначала включите веб-клиент и WebRTC.',
  'pages.webClientSettings.rtc.p2pProbeNoPerm':
    'Требуется разрешение на веб-управление.',
  'pages.webClientSettings.rtc.p2pProbing':
    'Выполняется живой тест WebRTC P2P-рукопожатия (без всплывающих окон, немедленный разрыв)…',
  'pages.webClientSettings.rtc.p2pRouteDirectNoIce':
    'Прямая локальная / виртуальная сеть',
  'pages.webClientSettings.rtc.p2pRouteNatStun': 'Обход NAT',
  'pages.webClientSettings.rtc.p2pRouteTurnRelay': 'Через TURN-сервер',
  'pages.webClientSettings.rtc.p2pRouteGeneric': 'Прямое WebRTC P2P',
  'pages.webClientSettings.rtc.p2pProbePeerAddr': 'Узел {addr}',
  'pages.webClientSettings.rtc.p2pProbeOk': 'Живой P2P успешен: {detail}',
  'pages.webClientSettings.rtc.p2pProbeNoRemoteIce':
    'Сбой P2P: клиент {ver} ответил, но сетевые адреса не поступили (проверьте пересылку Trickle ICE в hbbs)',
  'pages.webClientSettings.rtc.p2pProbeNoAnswer':
    'Сбой P2P: клиент {ver} не вернул ответ WebRTC (нужен клиент 1.5.0+)',
  'pages.webClientSettings.rtc.p2pProbeOffline':
    'Сбой P2P: устройство не в сети или отклонило сигнализацию.',
  'pages.webClientSettings.rtc.p2pProbeAuthDenied':
    'Сбой P2P: отказано в авторизации (проверьте права и область устройств).',
  'pages.webClientSettings.rtc.p2pProbeGatewayError':
    'Сбой P2P: не удалось завершить рукопожатие со шлюзом WebSocket.',
  'pages.webClientSettings.rtc.p2pProbeTimeout':
    'Сбой P2P: ни прямое локальное/VPN-подключение, ни обход NAT не удались ({ms}мс; проверьте UDP или настройте TURN)',
  'pages.webClientSettings.rtc.routeLiveBothOk': 'Прямой + NAT проверены',
  'pages.webClientSettings.rtc.routeLiveDirectOnly':
    'Прямое локальное / VPN проверено',
  'pages.webClientSettings.rtc.routeLiveNatOnly':
    'Публичный NAT / TURN проверен',
  'pages.webClientSettings.rtc.routeLiveBothFail':
    'P2P недоступен (ретранслятор)',
  'pages.webClientSettings.rtc.p2pRowDirectLabel':
    'Локальная / виртуальная сеть:',
  'pages.webClientSettings.rtc.p2pRowNatLabel': 'Публичный NAT / TURN:',
  'pages.webClientSettings.rtc.p2pPathOkDetail': 'Подключено · {meta}',
  'pages.webClientSettings.rtc.p2pDirectFailReason':
    'Недоступно · Проверьте локальную/VPN-сеть или файрвол',
  'pages.webClientSettings.rtc.p2pNatStunOkDetail': 'Подключено · {meta}',
  'pages.webClientSettings.rtc.p2pNatTurnOkDetail':
    'Подключено · TURN · {meta}',
  'pages.webClientSettings.rtc.p2pNatSameNatReason':
    'Недоступно · Общий публичный IP (возможно отключён NAT hairpinning)',
  'pages.webClientSettings.rtc.p2pNatFailReason':
    'Недоступно · Проверьте UDP или настройте TURN',
  'pages.webClientSettings.topo.p2pDirectUntested': 'Локальное / VPN прямое',
  'pages.webClientSettings.topo.p2pDualProbing':
    'Проверка прямого и NAT-подключения…',
  'pages.webClientSettings.topo.p2pDirectLiveOkAddr':
    'Локальное / VPN · {addr} ({ms}мс)',
  'pages.webClientSettings.topo.p2pDirectLiveOk':
    'Локальное / VPN · Подключено ({ms}мс)',
  'pages.webClientSettings.topo.p2pDirectLiveFailNatOk':
    'Локальное / VPN · Недоступно',
  'pages.webClientSettings.topo.p2pDirectLiveFail':
    'Локальное / VPN · Недоступно',
  'pages.webClientSettings.topo.p2pLiveSharedFail': 'Сбой живого P2P-теста',
  'pages.webClientSettings.topo.rtcIceLiveNatOkAddr':
    'Подключено · {addr} ({ms}мс)',
  'pages.webClientSettings.topo.rtcIceLiveNatOk': 'Подключено ({ms}мс)',
  'pages.webClientSettings.topo.rtcIceLiveTurnOk': 'TURN подключён ({ms}мс)',
  'pages.webClientSettings.topo.rtcIceLiveNatSameNat': 'Общий NAT · Нет связи',
  'pages.webClientSettings.topo.rtcIceLiveNatFail': 'NAT недоступен',
};
