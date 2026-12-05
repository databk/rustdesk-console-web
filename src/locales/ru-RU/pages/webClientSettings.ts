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
  'pages.webClientSettings.tab.plannedTag': 'Этап 3',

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
  'pages.webClientSettings.topo.rtcIcePlanned': 'План этапа 3',
  'pages.webClientSettings.topo.signaling': 'Сигналинг',
  'pages.webClientSettings.topo.p2pRail':
    'Прямой канал WebRTC P2P · Автооткат на hbbr через 2,5с',
  'pages.webClientSettings.topo.p2pRailFallback':
    'Устройство недоступно или < 1.5.0 · Откат на hbbr relay',
  'pages.webClientSettings.topo.p2pRailPlanned': 'Прямой WebRTC P2P (Этап 3)',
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
  'pages.webClientSettings.rtc.stage3Persist': 'Глобальное хранение на Этапе 3',
  'pages.webClientSettings.rtc.icePlaceholder':
    'Если пусто, используется встроенный STUN; свой список заменяет значения по умолчанию (укажите STUN вместе с turn:turn.example.com:3478)',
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
    'При успешном WebRTC P2P с локальными ICE-настройками браузера трафик идёт мимо Console; глобальная политика WebRTC появится на Этапе 3.',
  'pages.webClientSettings.originMaxReached':
    'Можно указать не более {max} разрешённых источников.',
  'pages.webClientSettings.origin.tagInvalid': 'Некорректно',
  'pages.webClientSettings.probeFailed':
    'Не удалось выполнить проверку соединения. Проверьте сеть или службу Console.',
  'pages.webClientSettings.tab.transportAria': 'Режим передачи',
};
