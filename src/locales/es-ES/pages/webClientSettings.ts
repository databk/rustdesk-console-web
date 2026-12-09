export default {
  'pages.webClientSettings.title': 'Cliente web',
  'pages.webClientSettings.description':
    'Configura el cliente de control remoto basado en navegador que ofrece la pasarela de la consola',
  'pages.webClientSettings.enabled': 'Activar cliente web',
  'pages.webClientSettings.enableShort': 'Activar',
  'pages.webClientSettings.enabledHelp':
    'Si se activa, la configuración siguiente debe estar completa y ser válida',
  'pages.webClientSettings.unsaved': 'Sin guardar',
  'pages.webClientSettings.probeButton': 'Probar conectividad',
  'pages.webClientSettings.allowedOrigin': 'Origen permitido',
  'pages.webClientSettings.allowedOriginList':
    'Lista de orígenes permitidos (Origin)',
  'pages.webClientSettings.allowedOriginRequired':
    'Introduce el origen permitido',
  'pages.webClientSettings.allowedOriginInvalid':
    'Debe ser un origen https:// o local http://localhost / 127.0.0.1',
  'pages.webClientSettings.allowedOriginHelp':
    'Orígenes de navegador permitidos; déjalo vacío para heredar la URL del frontend del sitio',
  'pages.webClientSettings.originAddInvalid':
    'Formato no válido: usa https:// o http://localhost / 127.0.0.1 (incluye puertos no estándar, sin ruta).',
  'pages.webClientSettings.idServerUrl': 'Servidor de ID (hbbs)',
  'pages.webClientSettings.idServerUrlRequired':
    'Introduce la URL del servidor de ID',
  'pages.webClientSettings.idServerUrlInvalid':
    'Debe ser una URL ws:// o wss://',
  'pages.webClientSettings.idServerUrlHelp':
    'URL WebSocket usada por el backend de Console para conectar con hbbs, p. ej. ws://hbbs:21118',
  'pages.webClientSettings.relayServerUrl': 'Servidor de retransmisión (hbbr)',
  'pages.webClientSettings.relayServerUrlRequired':
    'Introduce la URL del servidor de retransmisión',
  'pages.webClientSettings.relayServerUrlInvalid':
    'Debe ser una URL ws:// o wss://',
  'pages.webClientSettings.relayServerUrlHelp':
    'URL WebSocket usada por el backend de Console para conectar con hbbr, p. ej. ws://hbbr:21119',
  'pages.webClientSettings.serverPublicKey':
    'Clave pública del servidor (id_ed25519.pub)',
  'pages.webClientSettings.serverPublicKeyRequired':
    'Introduce la clave pública del servidor',
  'pages.webClientSettings.serverPublicKeyInvalid':
    'Debe ser una clave Ed25519 de 32 bytes en Base64 (igual que hbbs/hbbr)',
  'pages.webClientSettings.serverPublicKeyHelp':
    'Clave pública Base64 de 32 bytes generada por hbbs/hbbr (id_ed25519.pub)',
  'pages.webClientSettings.upstreamTitle': 'Destinos internos (opcional)',
  'pages.webClientSettings.upstreamHelp':
    'Unificados en las URL anteriores; introduce ws:// o wss:// directamente.',
  'pages.webClientSettings.iceTitle': 'Servidores ICE de WebRTC (opcional)',
  'pages.webClientSettings.iceServers': 'Servidores ICE',
  'pages.webClientSettings.iceServersHelp':
    'Servidores STUN/TURN para el cruce NAT de WebRTC P2P en el navegador.',
  'pages.webClientSettings.idUpstreamUrl': 'URL interna de ID',
  'pages.webClientSettings.idUpstreamUrlInvalid':
    'Debe ser una URL ws:// o wss://',
  'pages.webClientSettings.relayUpstreamUrl': 'URL interna de retransmisión',
  'pages.webClientSettings.relayUpstreamUrlInvalid':
    'Debe ser una URL ws:// o wss://',
  'pages.webClientSettings.saveSuccess':
    'Configuración del cliente web guardada y activa de inmediato',
  'pages.webClientSettings.saveFailed':
    'No se pudo guardar la configuración del cliente web',
  'pages.webClientSettings.saveIncomplete':
    'No se puede guardar. Corrige: {fields}',
  'pages.webClientSettings.loadFailed':
    'No se pudo cargar la configuración del cliente web',
  'pages.webClientSettings.createdAt': 'Fecha de creación',
  'pages.webClientSettings.updatedAt': 'Fecha de actualización',
  'pages.webClientSettings.validation.idServerUrl':
    'URL del servidor de ID no válida',
  'pages.webClientSettings.validation.relayServerUrl':
    'URL del servidor de retransmisión no válida',
  'pages.webClientSettings.validation.serverPublicKey':
    'Clave pública del servidor no válida',
  'pages.webClientSettings.validation.allowedOrigin':
    'Origen permitido no válido',
  'pages.webClientSettings.validation.idUpstreamUrl':
    'URL interna de ID no válida',
  'pages.webClientSettings.validation.relayUpstreamUrl':
    'URL interna de retransmisión no válida',

  'pages.webClientSettings.overall.ready': 'Todos los enlaces listos',
  'pages.webClientSettings.overall.error': 'Ruta bloqueada',
  'pages.webClientSettings.overall.probing': 'Probando…',
  'pages.webClientSettings.overall.deviceNotReady': 'Equipo no listo',
  'pages.webClientSettings.overall.incomplete': 'Incompleto',
  'pages.webClientSettings.overall.disabled': 'Desactivado',

  'pages.webClientSettings.tab.relay': 'Retransmisión controlada',
  'pages.webClientSettings.tab.defaultTag': 'Predeterminado',
  'pages.webClientSettings.tab.webrtc': 'Aceleración WebRTC P2P',
  'pages.webClientSettings.tab.plannedTag': 'Planificado',
  'pages.webClientSettings.tab.enabledTag': 'Activado',
  'pages.webClientSettings.tab.disabledTag': 'Desactivado',

  'pages.webClientSettings.topo.tip':
    'Haz clic en cualquier nodo o etiqueta de estado para ir a su configuración',
  'pages.webClientSettings.topo.observeDevice': 'Equipo observado',
  'pages.webClientSettings.topo.noDeviceSelected': 'Solo ruta global',
  'pages.webClientSettings.topo.lastChecked': 'Última prueba {time}',
  'pages.webClientSettings.topo.neverChecked': 'Sin probar',
  'pages.webClientSettings.topo.browser': 'Navegador',
  'pages.webClientSettings.topo.console': 'Pasarela Console',
  'pages.webClientSettings.topo.consoleLocal': 'Activo · Auto local',
  'pages.webClientSettings.topo.consoleOn': 'Activo · Protegido',
  'pages.webClientSettings.topo.consoleOff': 'Desactivado',
  'pages.webClientSettings.topo.switchOn': 'Activado',
  'pages.webClientSettings.topo.switchOff': 'Apagado',
  'pages.webClientSettings.status.connectedShort': 'OK {ms}ms',
  'pages.webClientSettings.status.pendingShort': 'Pendiente',
  'pages.webClientSettings.topo.hbbs': 'hbbs · ID y clave',
  'pages.webClientSettings.topo.hbbr': 'hbbr · Retransmisión',
  'pages.webClientSettings.topo.keyOk': 'Clave ✓',
  'pages.webClientSettings.topo.keyInvalid': 'Clave inválida',
  'pages.webClientSettings.topo.keyMissing': 'Sin clave',
  'pages.webClientSettings.topo.peerDefault': 'Equipo destino',
  'pages.webClientSettings.topo.peerGlobalReady': 'Ruta lista',
  'pages.webClientSettings.topo.peerWaiting': 'Pendiente',
  'pages.webClientSettings.topo.peerAllReady': '{passed}/{total} Listo',
  'pages.webClientSettings.topo.rtcBrowser': 'Navegador',
  'pages.webClientSettings.topo.rtcBrowserSub': 'Inicia WebRTC P2P',
  'pages.webClientSettings.topo.rtcConsole': 'Auth Console',
  'pages.webClientSettings.topo.rtcConsoleSub': 'Solo auth y señalización',
  'pages.webClientSettings.topo.rtcHbbs': 'hbbs · Señalización',
  'pages.webClientSettings.topo.rtcHbbsSub': 'Intercambia SDP e ICE',
  'pages.webClientSettings.topo.rtcIceSub': 'Detección NAT y P2P',
  'pages.webClientSettings.topo.rtcIceInvalid': 'URI inválida',
  'pages.webClientSettings.topo.rtcIceOff': 'Desactivado',
  'pages.webClientSettings.topo.rtcIcePlanned': 'Planificado',
  'pages.webClientSettings.topo.signaling': 'Señalización',
  'pages.webClientSettings.topo.p2pRailDisabled':
    'WebRTC P2P desactivado · Todas las sesiones usan Retransmisión controlada',
  'pages.webClientSettings.topo.p2pRail':
    'WebRTC P2P listo · Respaldo automático hbbr si agota tiempo',
  'pages.webClientSettings.topo.p2pRailFallback':
    'Equipo no disponible o < 1.5.0 · Respaldo por hbbr',
  'pages.webClientSettings.topo.p2pRailPlanned':
    'WebRTC P2P directo (planificado)',
  'pages.webClientSettings.topo.p2pRailPending':
    'WebRTC P2P activado · Pendiente probar señalización',
  'pages.webClientSettings.topo.p2pRailBlockedSignal':
    'WebRTC P2P bloqueado · Puerta o señalización hbbs inaccesible',
  'pages.webClientSettings.topo.p2pRailBlockedIce':
    'WebRTC P2P bloqueado · URI STUN / TURN no válida',
  'pages.webClientSettings.topo.p2pRailBlockedPeer':
    'WebRTC P2P bloqueado · Equipo o permiso no listo',

  'pages.webClientSettings.status.connectedMs': 'OK {ms}ms',
  'pages.webClientSettings.status.probingShort': 'Probando',
  'pages.webClientSettings.status.unreachableShort': 'Inalcanzable',
  'pages.webClientSettings.status.proxyErrorShort': 'Error proxy',
  'pages.webClientSettings.status.unset': 'Sin definir',

  'pages.webClientSettings.section.entry': 'Entrada y orígenes',
  'pages.webClientSettings.section.entryDesc':
    'URLs de navegador autorizadas a conectar.',
  'pages.webClientSettings.section.proxy': 'Proxy inverso',
  'pages.webClientSettings.section.proxyDesc':
    'Comprueba el paso WebSocket del proxy externo.',
  'pages.webClientSettings.section.servers': 'Servidores RustDesk',
  'pages.webClientSettings.section.serversDesc':
    'Solo conexión de backend, oculta al navegador.',
  'pages.webClientSettings.section.access': 'Permisos y equipo',
  'pages.webClientSettings.section.accessDesc':
    'Comprueba tus permisos y el equipo seleccionado.',

  'pages.webClientSettings.origin.insecureHttp': 'HTTP plano restringido',
  'pages.webClientSettings.origin.unconfigured': 'Sin orígenes',
  'pages.webClientSettings.origin.currentNotListed': 'URL actual no listada',
  'pages.webClientSettings.origin.inherited': 'Heredado del sitio',
  'pages.webClientSettings.origin.countAllowed': '{count} orígenes permitidos',
  'pages.webClientSettings.origin.emptyList':
    'Sin orígenes permitidos. Añade uno abajo o configura la URL del frontend en Ajustes generales.',
  'pages.webClientSettings.origin.goGeneral': 'Ajustes generales ›',
  'pages.webClientSettings.origin.tagInherited': 'Predeterminado',
  'pages.webClientSettings.origin.tagSite': 'URL del sitio',
  'pages.webClientSettings.origin.tagLoopback': 'Localhost',
  'pages.webClientSettings.origin.tagCustom': 'Personalizado',
  'pages.webClientSettings.origin.tagCurrent': 'Actual',
  'pages.webClientSettings.origin.remove': 'Quitar',
  'pages.webClientSettings.origin.inputPlaceholder':
    'Introduce origen, p. ej. https://rd.example.com o http://localhost:21114',
  'pages.webClientSettings.origin.addBtn': '+ Añadir',
  'pages.webClientSettings.origin.siteDefaultShort': 'Sitio predeterminado',
  'pages.webClientSettings.origin.currentShort': 'URL actual',
  'pages.webClientSettings.origin.resetInherit':
    'Restaurar solo predeterminado del sitio',

  'pages.webClientSettings.proxy.probing':
    'Probando WebSocket en /api/web-client/socket…',
  'pages.webClientSettings.proxy.insecureHttp':
    'HTTP en red local desactiva la decodificación de vídeo. Usa HTTPS o localhost.',
  'pages.webClientSettings.proxy.ok':
    'El proxy inverso reenvió WebSocket Upgrade correctamente ({ms}ms).',
  'pages.webClientSettings.proxy.rejected':
    'La pasarela rechazó la sonda. Revisa el reenvío del encabezado Origin.',
  'pages.webClientSettings.proxy.timeout':
    'Tiempo agotado en /api/web-client/socket.',
  'pages.webClientSettings.proxy.upgradeFailed':
    'Falló WebSocket Upgrade en /api/web-client/socket. Revisa los encabezados abajo.',
  'pages.webClientSettings.proxy.idle':
    'Haz clic en «Probar conectividad» para verificar el proxy inverso.',
  'pages.webClientSettings.proxy.showNginx': 'Ver fragmento mínimo de Nginx',
  'pages.webClientSettings.proxy.hideNginx': 'Ocultar fragmento de Nginx',
  'pages.webClientSettings.proxy.copy': 'Copiar',
  'pages.webClientSettings.proxy.copied': 'Copiado',

  'pages.webClientSettings.servers.modeLocal': 'En este servidor',
  'pages.webClientSettings.servers.detectedDocker': 'Docker local',
  'pages.webClientSettings.servers.detectedLoopback': 'Local 127.0.0.1',
  'pages.webClientSettings.servers.notDetected': 'No detectado',
  'pages.webClientSettings.servers.localSubAuto':
    'Servicios locales y clave pública detectados automáticamente.',
  'pages.webClientSettings.servers.localSubKeyNeeded':
    'Servicios locales detectados; pega la clave pública una vez.',
  'pages.webClientSettings.servers.localSubNone':
    'No se detectaron hbbs / hbbr activos en este host.',
  'pages.webClientSettings.servers.modeExternal': 'Otro servidor',
  'pages.webClientSettings.servers.externalTag': 'Independiente',
  'pages.webClientSettings.servers.externalSub':
    'Indicar manualmente hbbs / hbbr externos y clave pública.',
  'pages.webClientSettings.servers.editKey': 'Cambiar clave',
  'pages.webClientSettings.servers.keyAutoRead': 'Lectura auto',
  'pages.webClientSettings.servers.keyValid': '32 bytes válida',
  'pages.webClientSettings.servers.keyInvalidShort': 'Clave inválida',
  'pages.webClientSettings.servers.keyPasteNeeded': 'Pegar clave',
  'pages.webClientSettings.servers.keyPlaceholder':
    'Pega id_ed25519.pub (Base64 de 32 bytes)',
  'pages.webClientSettings.servers.keyChangedNotice':
    'La detección local encontró una clave distinta ({discovered}) a la aceptada ({current}). Se mantiene la clave aceptada hasta que la adoptes explícitamente.',
  'pages.webClientSettings.servers.adoptDiscoveredKey':
    'Adoptar clave detectada',

  'pages.webClientSettings.probeError.invalidUrl':
    'Debe empezar por ws:// o wss://',
  'pages.webClientSettings.probeError.dns':
    'Error de DNS. Revisa el nombre de host o la red Docker.',
  'pages.webClientSettings.probeError.refused':
    'Conexión rechazada. Verifica que el servicio escuche en ese puerto.',
  'pages.webClientSettings.probeError.timeout':
    'Tiempo de espera agotado. Revisa el firewall o la ruta.',
  'pages.webClientSettings.probeError.tls':
    'Error de verificación de certificado TLS.',
  'pages.webClientSettings.probeError.httpRejected':
    'El destino devolvió HTTP {status} en lugar de WebSocket 101.',
  'pages.webClientSettings.probeError.upstream':
    'Error de handshake WebSocket.',

  'pages.webClientSettings.access.currentAccount': 'Cuenta actual ({name})',
  'pages.webClientSettings.access.remoteOk': 'Control web: Concedido',
  'pages.webClientSettings.access.remoteMissing': 'Control web: Sin permiso',
  'pages.webClientSettings.access.fileOk': 'Archivos: Concedido',
  'pages.webClientSettings.access.fileMissing': 'Archivos: Sin permiso',
  'pages.webClientSettings.access.missingCanManage':
    'Tu cuenta aún no tiene permiso de Control Remoto Web.',
  'pages.webClientSettings.access.missingAskAdmin':
    'Tu cuenta no tiene permiso de Control Web. Solicítalo a un administrador.',
  'pages.webClientSettings.access.goRoles': 'Editar en Roles ›',
  'pages.webClientSettings.access.deviceCheck':
    'Diagnóstico del equipo destino',
  'pages.webClientSettings.access.selectDevice':
    'Selecciona un equipo para observar',
  'pages.webClientSettings.access.deviceReadyCount': 'Listo ({passed}/{total})',
  'pages.webClientSettings.access.deviceBlockedCount':
    'Bloqueado ({passed}/{total})',
  'pages.webClientSettings.access.noDevicesHint':
    'Selecciona un equipo arriba para inspeccionar sus 4 condiciones.',

  'pages.webClientSettings.deviceCheck.label.access': 'Acceso de cuenta',
  'pages.webClientSettings.deviceCheck.label.status': 'Estado',
  'pages.webClientSettings.deviceCheck.label.heartbeat': 'Latido Console',
  'pages.webClientSettings.deviceCheck.label.hbbs': 'Registro hbbs',
  'pages.webClientSettings.deviceCheck.authorized': 'Autorizado',
  'pages.webClientSettings.deviceCheck.unverified': 'Pendiente de prueba',
  'pages.webClientSettings.deviceCheck.noConnectPerm': 'Sin permiso web',
  'pages.webClientSettings.deviceCheck.noDeviceScope': 'Fuera de alcance',
  'pages.webClientSettings.deviceCheck.statusActive': 'Activo',
  'pages.webClientSettings.deviceCheck.statusDisabled': 'Desactivado',
  'pages.webClientSettings.deviceCheck.statusDuplicate': 'ID duplicado',
  'pages.webClientSettings.deviceCheck.statusNotFound': 'No encontrado',
  'pages.webClientSettings.deviceCheck.consoleOnline': 'En línea',
  'pages.webClientSettings.deviceCheck.consoleOffline': 'Sin conexión',
  'pages.webClientSettings.deviceCheck.hbbsOnline': 'En línea en hbbs',
  'pages.webClientSettings.deviceCheck.hbbsOffline': 'Sin conexión en hbbs',
  'pages.webClientSettings.deviceCheck.hbbsBanned': 'Bloqueado',
  'pages.webClientSettings.deviceCheck.hbbsUnavailable': 'Sin supervisar',
  'pages.webClientSettings.deviceCheck.hbbsMismatched':
    'Otro hbbs · Sin verificar',

  'pages.webClientSettings.rtc.policyTitle': 'Estrategia WebRTC P2P',
  'pages.webClientSettings.rtc.policyDesc':
    'P2P directo primero, respaldo automático por relay.',
  'pages.webClientSettings.rtc.toggleLabel':
    'Permitir conexiones directas WebRTC P2P',
  'pages.webClientSettings.rtc.toggleDesc':
    'Vuelve automáticamente al relay hbbr tras 2,5 segundos si falla el NAT.',
  'pages.webClientSettings.rtc.iceTitle': 'Servidores STUN / TURN',
  'pages.webClientSettings.rtc.iceDesc':
    'Ayuda a descubrir direcciones NAT públicas.',
  'pages.webClientSettings.rtc.iceField': 'Lista ICE (opcional)',
  'pages.webClientSettings.rtc.stage3Persist': 'Configuración global',
  'pages.webClientSettings.rtc.siteWideDefault': 'Global · STUN integrado',
  'pages.webClientSettings.rtc.siteWideCustom':
    'Global · {count} personalizado(s)',
  'pages.webClientSettings.rtc.iceInvalid': 'Formato ICE inválido',
  'pages.webClientSettings.rtc.iceTooLong': 'Supera {max} caracteres',
  'pages.webClientSettings.rtc.iceTooMany': 'Supera {max} entradas',
  'pages.webClientSettings.rtc.boundaryNote':
    'El tráfico P2P omite Console: los navegadores estándar consultan el estado de revocación cada 15s y se desconectan de forma cooperativa, pero Console no puede cortar a la fuerza un cliente modificado en la capa de red. Mantén WebRTC desactivado si requieres corte forzoso desde el servidor. Las credenciales TURN solo se envían cuando está activado.',
  'pages.webClientSettings.validation.iceServers':
    'Lista ICE inválida (solo stun:, turn:, turns:; TURN requiere usuario y credencial)',
  'pages.webClientSettings.validation.iceServersTooLong':
    'La lista de servidores ICE no puede superar los {max} caracteres',
  'pages.webClientSettings.validation.iceServersTooMany':
    'La lista de servidores ICE permite como máximo {max} entradas',
  'pages.webClientSettings.rtc.icePlaceholder':
    'Vacío usa STUN público integrado; las entradas personalizadas reemplazan los valores predeterminados (incluye STUN junto a turn:turn.example.com:3478 user pass)',
  'pages.webClientSettings.rtc.deviceTitle': 'Comprobación del equipo',
  'pages.webClientSettings.rtc.deviceDesc':
    'Verifica si el equipo soporta WebRTC.',
  'pages.webClientSettings.rtc.versionReq': 'Versión del cliente',
  'pages.webClientSettings.rtc.supportedShort': 'Listo P2P',
  'pages.webClientSettings.rtc.fallbackShort': 'Solo Relay',
  'pages.webClientSettings.rtc.expectedRoute': 'Ruta esperada',
  'pages.webClientSettings.rtc.routeP2p': 'P2P primero (respaldo 2,5s)',
  'pages.webClientSettings.rtc.routeRelay': 'Retransmisión controlada',

  'pages.webClientSettings.help.entry.title':
    '¿Por qué configurar orígenes permitidos?',
  'pages.webClientSettings.help.entry.line1':
    'Limita qué sitios pueden conectar a la pasarela WebSocket para prevenir secuestro entre sitios.',
  'pages.webClientSettings.help.entry.line2':
    'Puertos: omite puertos estándar (443 / 80) e incluye puertos no estándar (:21114, :8443).',
  'pages.webClientSettings.help.entry.line3':
    'Hereda «Ajustes generales → Sitio → URL del frontend». Permite https:// y http://localhost / 127.0.0.1.',
  'pages.webClientSettings.help.proxy.title':
    '¿Qué es la ruta de Proxy inverso?',
  'pages.webClientSettings.help.proxy.line1':
    'Los despliegues HTTPS públicos suelen colocar Nginx / Caddy / Traefik delante de Console.',
  'pages.webClientSettings.help.proxy.line2':
    'El control remoto usa WebSocket (/api/web-client/socket) y exige encabezados Upgrade y Connection.',
  'pages.webClientSettings.help.proxy.line3':
    'No requiere rellenar campos: pulsa «Probar conectividad» para verificar el proxy.',
  'pages.webClientSettings.help.console.title':
    'Pasarela de autorización Console',
  'pages.webClientSettings.help.console.line1':
    'Verifica sesión, permisos RBAC y propiedad del equipo antes de reenviar tráfico cifrado extremo a extremo.',
  'pages.webClientSettings.help.console.line2':
    'No descifra vídeo ni contraseñas y oculta direcciones internas de hbbs/hbbr.',
  'pages.webClientSettings.help.servers.title':
    'Detección local vs Servidor externo y Clave pública',
  'pages.webClientSettings.help.servers.line1':
    'En el mismo host o red Docker, Console detecta hbbs/hbbr y lee id_ed25519.pub automáticamente.',
  'pages.webClientSettings.help.servers.line2':
    'Si hbbs/hbbr están en otro VPS, elige «Otro servidor»; Console sigue autorizando todo.',
  'pages.webClientSettings.help.servers.line3':
    'La clave pública Ed25519 (id_ed25519.pub) es obligatoria para el handshake seguro de RustDesk.',
  'pages.webClientSettings.help.hbbr.title': 'Servidor de retransmisión (hbbr)',
  'pages.webClientSettings.help.hbbr.line1':
    'Retransmite vídeo, entrada y archivos cifrados (puerto WS 21119), conectado solo por Console.',
  'pages.webClientSettings.help.peer.title':
    '¿Cómo se comprueba el equipo destino?',
  'pages.webClientSettings.help.peer.line1':
    'Evalúa 4 factores independientes: acceso de cuenta, estado activo sin ID duplicado, latido en línea y registro hbbs.',
  'pages.webClientSettings.help.peer.line2':
    'Cambia el equipo observado para detectar exactamente qué bloquea la conexión.',
  'pages.webClientSettings.help.rtcPolicy.title': 'Cómo funciona WebRTC P2P',
  'pages.webClientSettings.help.rtcPolicy.line1':
    'Mantiene autorización en Console y señalización en hbbs antes de abrir el canal directo P2P.',
  'pages.webClientSettings.help.rtcPolicy.line2':
    'Si el firewall bloquea P2P, vuelve automáticamente al relay hbbr tras 2,5 segundos.',
  'pages.webClientSettings.help.rtcIce.title': 'Función de STUN y TURN',
  'pages.webClientSettings.help.rtcIce.line1':
    'STUN descubre la dirección NAT pública; TURN actúa como respaldo para NAT simétrico.',
  'pages.webClientSettings.help.rtcIce.line2':
    'Vacío por defecto: usa STUN público integrado y respaldo automático hbbr.',
  'pages.webClientSettings.help.rtcReq.title': 'Requisitos y control de WebRTC',
  'pages.webClientSettings.help.rtcReq.line1':
    'Requiere RustDesk 1.5.0+ y hbbs compatible; versiones anteriores siguen en Retransmisión controlada.',
  'pages.webClientSettings.help.rtcReq.line2':
    'Con P2P activo, el navegador consulta el estado de revocación cada 15s; desactiva WebRTC para exigir retransmisión completa.',
  'pages.webClientSettings.originMaxReached':
    'Se pueden configurar como máximo {max} orígenes permitidos.',
  'pages.webClientSettings.origin.tagInvalid': 'Inválido',
  'pages.webClientSettings.probeFailed':
    'Falló la solicitud de prueba de conectividad. Verifica la red o el servicio de Console.',
  'pages.webClientSettings.tab.transportAria': 'Modo de transporte',
  'pages.webClientSettings.topo.peerSelectAria': 'Seleccionar equipo destino',
  'pages.webClientSettings.topo.rtcIceOkTurn': 'OK {ms}ms · TURN',
  'pages.webClientSettings.topo.rtcIceOkStun': 'OK {ms}ms · NAT',
  'pages.webClientSettings.topo.rtcIceTurnPartial': 'STUN OK · TURN falló',
  'pages.webClientSettings.topo.rtcIceHostOnly': 'Solo LAN · Sin STUN',
  'pages.webClientSettings.topo.rtcIceTurnAuthFail': 'Error auth TURN',
  'pages.webClientSettings.topo.rtcIceUnavailable': 'WebRTC no disponible',
  'pages.webClientSettings.topo.rtcIceUnreachable': 'ICE inaccesible',
  'pages.webClientSettings.topo.p2pRailBlockedPerm':
    'WebRTC P2P bloqueado · Sin permiso de control web',
  'pages.webClientSettings.topo.p2pRailTurnAuthFail':
    'WebRTC P2P bloqueado · Error de autenticación TURN (ICE {code})',
  'pages.webClientSettings.topo.p2pRailUnavailable':
    'WebRTC P2P no disponible · El navegador no admite RTCPeerConnection',
  'pages.webClientSettings.topo.p2pRailIceUnreachable':
    'WebRTC P2P bloqueado · No se obtuvieron candidatos ICE (revisa UDP / ICE)',
  'pages.webClientSettings.topo.p2pRailBlockedPeerDetail':
    'WebRTC P2P bloqueado · {reason}',
  'pages.webClientSettings.topo.p2pRailFallbackVersion':
    'El equipo {version} no admite WebRTC · Usa relay hbbr',
  'pages.webClientSettings.topo.p2pRailProbing':
    'WebRTC P2P · Probando descubrimiento NAT STUN / TURN…',
  'pages.webClientSettings.rtc.iceDiagDisabled':
    'Activa WebRTC P2P arriba para probar STUN / TURN desde este navegador.',
  'pages.webClientSettings.rtc.iceDiagProbing':
    'Probando obtención de candidatos ICE STUN / TURN desde el navegador…',
  'pages.webClientSettings.rtc.iceDiagIdle':
    'Pulsa «Probar conectividad» arriba para verificar STUN / TURN desde este navegador.',
  'pages.webClientSettings.rtc.iceDiagOkTurn':
    'Candidato relay TURN obtenido ({ms}ms); NAT simétrico soportado.',
  'pages.webClientSettings.rtc.iceDiagOkStun':
    'Candidato NAT público (srflx) obtenido vía STUN ({ms}ms).',
  'pages.webClientSettings.rtc.iceDiagTurnPartial':
    'STUN respondió ({ms}ms) pero TURN no devolvió candidato relay{detail}; NAT simétrico usará hbbr.',
  'pages.webClientSettings.rtc.iceDiagHostOnly':
    'Solo se obtuvieron candidatos LAN; STUN/TURN no respondió{detail}. LAN puede conectar directo y WAN usará hbbr.',
  'pages.webClientSettings.rtc.iceDiagTurnAuth':
    'El servidor TURN rechazó las credenciales (ICE {code}). Revisa usuario y clave.',
  'pages.webClientSettings.rtc.iceDiagUnavailable':
    'RTCPeerConnection no está disponible en este navegador; se mantendrá el relay controlado.',
  'pages.webClientSettings.rtc.iceDiagInvalidConfig':
    'El navegador rechazó la configuración ICE al crear RTCPeerConnection.',
  'pages.webClientSettings.rtc.iceDiagNoCandidates':
    'No se obtuvieron candidatos ICE{detail}. Revisa WebRTC, firewall UDP o servidores ICE.',
  'pages.webClientSettings.rtc.accessDesc':
    'Comprueba permisos de cuenta y preparación WebRTC P2P del equipo destino.',
  'pages.webClientSettings.rtc.permMissing': 'WebRTC P2P: Requiere control web',
  'pages.webClientSettings.rtc.permReady': 'WebRTC P2P: Permitido',
  'pages.webClientSettings.rtc.permPolicyOff': 'WebRTC P2P: Desactivado',
  'pages.webClientSettings.rtc.checkSignaling': 'Equipo y señalización',
  'pages.webClientSettings.rtc.signalingConsoleOnline': 'Activo y en línea',
  'pages.webClientSettings.rtc.signalingReady': 'En línea y registrado',
  'pages.webClientSettings.rtc.routeFallbackVersion':
    'Respaldo relay (< 1.5.0)',
  'pages.webClientSettings.rtc.routeFallbackIceInvalid':
    'Respaldo relay (ICE inválido)',
  'pages.webClientSettings.rtc.routeFallbackTurnAuth':
    'Respaldo relay (Auth TURN)',
  'pages.webClientSettings.rtc.routeFallbackIceFail':
    'Respaldo relay (Error ICE)',
  'pages.webClientSettings.rtc.routeLanOnly': 'Solo P2P LAN (WAN relay)',
  'pages.webClientSettings.rtc.routeStunOnly': 'STUN P2P (TURN falló)',
  'pages.webClientSettings.rtc.routeP2pVerified': 'P2P listo ({ms}ms)',
  'pages.webClientSettings.rtc.badgeRelayOff':
    'Solo relay (WebRTC desactivado)',
  'pages.webClientSettings.rtc.badgeFallbackVersion':
    'Respaldo relay (< 1.5.0)',
  'pages.webClientSettings.rtc.badgeIceBlocked':
    'P2P bloqueado ({passed}/{total})',
  'pages.webClientSettings.rtc.badgePartialCount':
    'P2P parcial ({passed}/{total})',
  'pages.webClientSettings.rtc.badgeReadyCount': 'P2P listo ({passed}/{total})',
  'pages.webClientSettings.rtc.p2pProbeBtn': 'Probar handshake P2P',
  'pages.webClientSettings.rtc.p2pProbeSaveFirst':
    'Guarda los cambios antes de ejecutar la prueba P2P real.',
  'pages.webClientSettings.rtc.p2pProbeEnableFirst':
    'Activa primero el Cliente Web y WebRTC.',
  'pages.webClientSettings.rtc.p2pProbeNoPerm':
    'Se requiere permiso de control remoto web.',
  'pages.webClientSettings.rtc.p2pProbing':
    'Ejecutando handshake WebRTC P2P real con el dispositivo (sin ventana emergente, se desconecta al instante)…',
  'pages.webClientSettings.rtc.p2pRouteDirectNoIce':
    'Directo LAN / red virtual',
  'pages.webClientSettings.rtc.p2pRouteNatStun': 'NAT público',
  'pages.webClientSettings.rtc.p2pRouteTurnRelay': 'Retransmitido vía TURN',
  'pages.webClientSettings.rtc.p2pRouteGeneric': 'WebRTC P2P directo',
  'pages.webClientSettings.rtc.p2pProbePeerAddr': 'Equipo {addr}',
  'pages.webClientSettings.rtc.p2pProbeOk': 'P2P real correcto: {detail}',
  'pages.webClientSettings.rtc.p2pProbeNoRemoteIce':
    'Fallo P2P real: el equipo {ver} respondió, pero no llegaron direcciones de red remotas (verifica que hbbs reenvíe Trickle ICE)',
  'pages.webClientSettings.rtc.p2pProbeNoAnswer':
    'Fallo P2P real: el equipo {ver} no devolvió respuesta WebRTC (requiere cliente 1.5.0+)',
  'pages.webClientSettings.rtc.p2pProbeOffline':
    'Fallo P2P real: el dispositivo está desconectado o rechazó la señalización.',
  'pages.webClientSettings.rtc.p2pProbeAuthDenied':
    'Fallo P2P real: autorización denegada (revisa permisos y alcance de dispositivos).',
  'pages.webClientSettings.rtc.p2pProbeGatewayError':
    'Fallo P2P real: no se pudo completar el handshake del gateway WebSocket.',
  'pages.webClientSettings.rtc.p2pProbeTimeout':
    'Fallo P2P real: ni directo LAN/red virtual ni NAT lograron conectar ({ms}ms; revisa el firewall UDP o configura TURN)',
  'pages.webClientSettings.rtc.routeLiveBothOk':
    'Directo + NAT público verificados',
  'pages.webClientSettings.rtc.routeLiveDirectOnly':
    'Directo LAN / red virtual verificado',
  'pages.webClientSettings.rtc.routeLiveNatOnly':
    'NAT público / TURN verificado',
  'pages.webClientSettings.rtc.routeLiveBothFail':
    'P2P sin conexión (usa relé)',
  'pages.webClientSettings.rtc.p2pRowDirectLabel': 'Directo LAN / red virtual:',
  'pages.webClientSettings.rtc.p2pRowNatLabel': 'NAT público / TURN:',
  'pages.webClientSettings.rtc.p2pPathOkDetail': 'Conectado · {meta}',
  'pages.webClientSettings.rtc.p2pDirectFailReason':
    'Sin conexión · Revisa acceso LAN/red virtual o firewall',
  'pages.webClientSettings.rtc.p2pNatStunOkDetail': 'Conectado · {meta}',
  'pages.webClientSettings.rtc.p2pNatTurnOkDetail': 'Conectado · TURN · {meta}',
  'pages.webClientSettings.rtc.p2pNatSameNatReason':
    'Sin conexión · Misma IP pública (el router puede bloquear hairpin)',
  'pages.webClientSettings.rtc.p2pNatFailReason':
    'Sin conexión · Revisa firewall UDP o configura TURN',
  'pages.webClientSettings.topo.p2pDirectUntested': 'Directo LAN / red virtual',
  'pages.webClientSettings.topo.p2pDualProbing':
    'Probando directo LAN y NAT público…',
  'pages.webClientSettings.topo.p2pDirectLiveOkAddr':
    'Directo LAN / virtual · Conectado {addr} ({ms}ms)',
  'pages.webClientSettings.topo.p2pDirectLiveOk':
    'Directo LAN / virtual · Conectado ({ms}ms)',
  'pages.webClientSettings.topo.p2pDirectLiveFailNatOk':
    'Directo LAN / virtual · Sin conexión',
  'pages.webClientSettings.topo.p2pDirectLiveFail':
    'Directo LAN / virtual · Sin conexión',
  'pages.webClientSettings.topo.p2pLiveSharedFail': 'Fallo en prueba P2P',
  'pages.webClientSettings.topo.rtcIceLiveNatOkAddr':
    'Conectado · {addr} ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveNatOk': 'Conectado ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveTurnOk': 'TURN conectado ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveNatSameNat':
    'Mismo NAT · Sin conexión',
  'pages.webClientSettings.topo.rtcIceLiveNatFail': 'NAT fallido',
};
