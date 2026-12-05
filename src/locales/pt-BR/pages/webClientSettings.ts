export default {
  'pages.webClientSettings.title': 'Cliente Web',
  'pages.webClientSettings.description':
    'Configure o cliente de controle remoto baseado em navegador exposto pelo gateway do console',
  'pages.webClientSettings.enabled': 'Ativar Cliente Web',
  'pages.webClientSettings.enableShort': 'Ativar',
  'pages.webClientSettings.enabledHelp':
    'Quando ativado, a configuração abaixo deve estar completa e válida',
  'pages.webClientSettings.unsaved': 'Não salvo',
  'pages.webClientSettings.probeButton': 'Testar Conectividade',
  'pages.webClientSettings.allowedOrigin': 'Origem Permitida',
  'pages.webClientSettings.allowedOriginList':
    'Lista de Origens Permitidas (Origin)',
  'pages.webClientSettings.allowedOriginRequired': 'Informe a origem permitida',
  'pages.webClientSettings.allowedOriginInvalid':
    'Deve ser uma origem https:// ou local http://localhost / 127.0.0.1',
  'pages.webClientSettings.allowedOriginHelp':
    'Origens permitidas no navegador; deixe vazio para herdar a URL Frontend do site',
  'pages.webClientSettings.originAddInvalid':
    'Formato inválido: use https:// ou http://localhost / 127.0.0.1 (inclua portas não padrão, sem caminho).',
  'pages.webClientSettings.idServerUrl': 'Servidor ID (hbbs)',
  'pages.webClientSettings.idServerUrlRequired': 'Informe a URL do servidor ID',
  'pages.webClientSettings.idServerUrlInvalid':
    'Deve ser uma URL ws:// ou wss://',
  'pages.webClientSettings.idServerUrlHelp':
    'URL WebSocket usada pelo backend do Console para acessar hbbs, ex.: ws://hbbs:21118',
  'pages.webClientSettings.relayServerUrl': 'Servidor de Relay (hbbr)',
  'pages.webClientSettings.relayServerUrlRequired':
    'Informe a URL do servidor de relay',
  'pages.webClientSettings.relayServerUrlInvalid':
    'Deve ser uma URL ws:// ou wss://',
  'pages.webClientSettings.relayServerUrlHelp':
    'URL WebSocket usada pelo backend do Console para acessar hbbr, ex.: ws://hbbr:21119',
  'pages.webClientSettings.serverPublicKey':
    'Chave Pública do Servidor (id_ed25519.pub)',
  'pages.webClientSettings.serverPublicKeyRequired':
    'Informe a chave pública do servidor',
  'pages.webClientSettings.serverPublicKeyInvalid':
    'Deve ser uma chave Ed25519 de 32 bytes em Base64 (mesmo par de hbbs/hbbr)',
  'pages.webClientSettings.serverPublicKeyHelp':
    'Chave pública de 32 bytes em Base64 gerada por hbbs/hbbr (id_ed25519.pub)',
  'pages.webClientSettings.upstreamTitle': 'Upstreams Internos (Opcional)',
  'pages.webClientSettings.upstreamHelp':
    'Unificados nas URLs acima; informe ws:// ou wss:// diretamente.',
  'pages.webClientSettings.iceTitle': 'Servidores ICE WebRTC (Opcional)',
  'pages.webClientSettings.iceServers': 'Servidores ICE',
  'pages.webClientSettings.iceServersHelp':
    'Servidores STUN/TURN para travessia WebRTC P2P no navegador.',
  'pages.webClientSettings.idUpstreamUrl': 'URL de Upstream ID',
  'pages.webClientSettings.idUpstreamUrlInvalid':
    'Deve ser uma URL ws:// ou wss://',
  'pages.webClientSettings.relayUpstreamUrl': 'URL de Upstream de Relay',
  'pages.webClientSettings.relayUpstreamUrlInvalid':
    'Deve ser uma URL ws:// ou wss://',
  'pages.webClientSettings.saveSuccess':
    'Configuração do cliente web salva e aplicada imediatamente',
  'pages.webClientSettings.saveFailed':
    'Falha ao salvar a configuração do cliente web',
  'pages.webClientSettings.saveIncomplete':
    'Não foi possível salvar. Corrija: {fields}',
  'pages.webClientSettings.loadFailed':
    'Falha ao carregar a configuração do cliente web',
  'pages.webClientSettings.createdAt': 'Criado em',
  'pages.webClientSettings.updatedAt': 'Atualizado em',
  'pages.webClientSettings.validation.idServerUrl':
    'URL do servidor ID inválida',
  'pages.webClientSettings.validation.relayServerUrl':
    'URL do servidor de relay inválida',
  'pages.webClientSettings.validation.serverPublicKey':
    'Chave pública do servidor inválida',
  'pages.webClientSettings.validation.allowedOrigin':
    'Origem permitida inválida',
  'pages.webClientSettings.validation.idUpstreamUrl':
    'URL de upstream ID inválida',
  'pages.webClientSettings.validation.relayUpstreamUrl':
    'URL de upstream de relay inválida',

  'pages.webClientSettings.overall.ready': 'Todos os Links OK',
  'pages.webClientSettings.overall.error': 'Rota Bloqueada',
  'pages.webClientSettings.overall.probing': 'Testando…',
  'pages.webClientSettings.overall.deviceNotReady': 'Dispositivo Indisponível',
  'pages.webClientSettings.overall.incomplete': 'Incompleto',
  'pages.webClientSettings.overall.disabled': 'Desativado',

  'pages.webClientSettings.tab.relay': 'Relay Controlado',
  'pages.webClientSettings.tab.defaultTag': 'Padrão',
  'pages.webClientSettings.tab.webrtc': 'Aceleração WebRTC P2P',
  'pages.webClientSettings.tab.plannedTag': 'Fase 3',
  'pages.webClientSettings.tab.enabledTag': 'Ativado',
  'pages.webClientSettings.tab.disabledTag': 'Desativado',

  'pages.webClientSettings.topo.tip':
    'Clique em qualquer nó ou selo de status para ir à configuração correspondente',
  'pages.webClientSettings.topo.observeDevice': 'Observar Dispositivo',
  'pages.webClientSettings.topo.noDeviceSelected': 'Apenas rota global',
  'pages.webClientSettings.topo.lastChecked': 'Último teste {time}',
  'pages.webClientSettings.topo.neverChecked': 'Nunca testado',
  'pages.webClientSettings.topo.browser': 'Navegador',
  'pages.webClientSettings.topo.console': 'Gateway Console',
  'pages.webClientSettings.topo.consoleLocal': 'Ativo · Auto Local',
  'pages.webClientSettings.topo.consoleOn': 'Ativo · Protegido',
  'pages.webClientSettings.topo.consoleOff': 'Desativado',
  'pages.webClientSettings.topo.switchOn': 'Ativado',
  'pages.webClientSettings.topo.switchOff': 'Desligado',
  'pages.webClientSettings.status.connectedShort': 'OK {ms}ms',
  'pages.webClientSettings.status.pendingShort': 'Pendente',
  'pages.webClientSettings.topo.hbbs': 'hbbs · ID e Chave',
  'pages.webClientSettings.topo.hbbr': 'hbbr · Relay',
  'pages.webClientSettings.topo.keyOk': 'Chave ✓',
  'pages.webClientSettings.topo.keyInvalid': 'Chave Inválida',
  'pages.webClientSettings.topo.keyMissing': 'Sem Chave',
  'pages.webClientSettings.topo.peerDefault': 'Dispositivo Alvo',
  'pages.webClientSettings.topo.peerGlobalReady': 'Rota Pronta',
  'pages.webClientSettings.topo.peerWaiting': 'Aguardando Config',
  'pages.webClientSettings.topo.peerAllReady': '{passed}/{total} Pronto',
  'pages.webClientSettings.topo.rtcBrowser': 'Navegador',
  'pages.webClientSettings.topo.rtcBrowserSub': 'Inicia WebRTC P2P',
  'pages.webClientSettings.topo.rtcConsole': 'Auth Console',
  'pages.webClientSettings.topo.rtcConsoleSub': 'Apenas auth e sinalização',
  'pages.webClientSettings.topo.rtcHbbs': 'hbbs · Sinalização',
  'pages.webClientSettings.topo.rtcHbbsSub': 'Troca SDP e ICE',
  'pages.webClientSettings.topo.rtcIceSub': 'Descoberta NAT e P2P',
  'pages.webClientSettings.topo.rtcIceInvalid': 'URI inválida',
  'pages.webClientSettings.topo.rtcIceOff': 'Desativado',
  'pages.webClientSettings.topo.rtcIcePlanned': 'Plano Fase 3',
  'pages.webClientSettings.topo.signaling': 'Sinalização',
  'pages.webClientSettings.topo.p2pRailDisabled':
    'WebRTC P2P desativado · Todas as sessões usam Relay Controlado',
  'pages.webClientSettings.topo.p2pRail':
    'WebRTC P2P pronto · Fallback automático para hbbr em caso de tempo esgotado',
  'pages.webClientSettings.topo.p2pRailFallback':
    'Dispositivo indisponível ou < 1.5.0 · Fallback para relay hbbr',
  'pages.webClientSettings.topo.p2pRailPlanned':
    'WebRTC P2P direto (Plano Fase 3)',
  'pages.webClientSettings.topo.p2pRailPending':
    'WebRTC P2P ativado · Aguardando teste de sinalização',
  'pages.webClientSettings.topo.p2pRailBlockedSignal':
    'WebRTC P2P bloqueado · Gateway ou sinalização hbbs inacessível',
  'pages.webClientSettings.topo.p2pRailBlockedIce':
    'WebRTC P2P bloqueado · URI STUN / TURN inválida',
  'pages.webClientSettings.topo.p2pRailBlockedPeer':
    'WebRTC P2P bloqueado · Dispositivo ou permissão não pronto',

  'pages.webClientSettings.status.connectedMs': 'OK {ms}ms',
  'pages.webClientSettings.status.probingShort': 'Testando',
  'pages.webClientSettings.status.unreachableShort': 'Inacessível',
  'pages.webClientSettings.status.proxyErrorShort': 'Erro de Proxy',
  'pages.webClientSettings.status.unset': 'Não definido',

  'pages.webClientSettings.section.entry': 'Entrada e Origens',
  'pages.webClientSettings.section.entryDesc':
    'URLs de navegador autorizadas a conectar ao gateway.',
  'pages.webClientSettings.section.proxy': 'Proxy Reverso',
  'pages.webClientSettings.section.proxyDesc':
    'Verifica encaminhamento WebSocket no proxy externo.',
  'pages.webClientSettings.section.servers': 'Servidores RustDesk',
  'pages.webClientSettings.section.serversDesc':
    'Conexão apenas do backend, oculta do navegador.',
  'pages.webClientSettings.section.access': 'Permissões e Dispositivo',
  'pages.webClientSettings.section.accessDesc':
    'Verifica permissões da conta e o dispositivo selecionado.',

  'pages.webClientSettings.origin.insecureHttp': 'HTTP Simples Restrito',
  'pages.webClientSettings.origin.unconfigured': 'Sem Origem',
  'pages.webClientSettings.origin.currentNotListed': 'URL Atual Fora da Lista',
  'pages.webClientSettings.origin.inherited': 'Herdado do Site',
  'pages.webClientSettings.origin.countAllowed': '{count} Origens Permitidas',
  'pages.webClientSettings.origin.emptyList':
    'Nenhuma origem permitida. Adicione abaixo ou defina a URL Frontend em Configurações Gerais.',
  'pages.webClientSettings.origin.goGeneral': 'Configurações Gerais ›',
  'pages.webClientSettings.origin.tagInherited': 'Padrão do Site',
  'pages.webClientSettings.origin.tagSite': 'URL do Site',
  'pages.webClientSettings.origin.tagLoopback': 'Localhost',
  'pages.webClientSettings.origin.tagCustom': 'Personalizado',
  'pages.webClientSettings.origin.tagCurrent': 'Atual',
  'pages.webClientSettings.origin.remove': 'Remover',
  'pages.webClientSettings.origin.inputPlaceholder':
    'Digite a origem, ex.: https://rd.example.com ou http://localhost:21114',
  'pages.webClientSettings.origin.addBtn': '+ Adicionar',
  'pages.webClientSettings.origin.siteDefaultShort': 'Padrão do Site',
  'pages.webClientSettings.origin.currentShort': 'URL Atual',
  'pages.webClientSettings.origin.resetInherit': 'Restaurar Padrão do Site',

  'pages.webClientSettings.proxy.probing':
    'Testando WebSocket em /api/web-client/socket…',
  'pages.webClientSettings.proxy.insecureHttp':
    'HTTP em rede local desativa o decodificador de vídeo. Use HTTPS ou localhost.',
  'pages.webClientSettings.proxy.ok':
    'Proxy reverso encaminhou WebSocket Upgrade corretamente ({ms}ms).',
  'pages.webClientSettings.proxy.rejected':
    'O gateway rejeitou a sonda. Confirme o repasse do cabeçalho Origin.',
  'pages.webClientSettings.proxy.timeout':
    'Tempo esgotado na sonda em /api/web-client/socket.',
  'pages.webClientSettings.proxy.upgradeFailed':
    'Falha no WebSocket Upgrade em /api/web-client/socket. Verifique os cabeçalhos abaixo.',
  'pages.webClientSettings.proxy.idle':
    'Clique em "Testar Conectividade" para verificar o proxy reverso.',
  'pages.webClientSettings.proxy.showNginx': 'Ver Trecho Mínimo do Nginx',
  'pages.webClientSettings.proxy.hideNginx': 'Ocultar Trecho do Nginx',
  'pages.webClientSettings.proxy.copy': 'Copiar',
  'pages.webClientSettings.proxy.copied': 'Copiado',

  'pages.webClientSettings.servers.modeLocal': 'Neste Servidor',
  'pages.webClientSettings.servers.detectedDocker': 'Docker Local',
  'pages.webClientSettings.servers.detectedLoopback': 'Local 127.0.0.1',
  'pages.webClientSettings.servers.notDetected': 'Não Detectado',
  'pages.webClientSettings.servers.localSubAuto':
    'Serviços locais e chave pública detectados automaticamente.',
  'pages.webClientSettings.servers.localSubKeyNeeded':
    'Serviços locais detectados; cole a chave pública uma vez.',
  'pages.webClientSettings.servers.localSubNone':
    'Nenhum hbbs / hbbr detectado neste host.',
  'pages.webClientSettings.servers.modeExternal': 'Outro Servidor',
  'pages.webClientSettings.servers.externalTag': 'Independente',
  'pages.webClientSettings.servers.externalSub':
    'Informe manualmente URLs e chave pública de hbbs / hbbr externos.',
  'pages.webClientSettings.servers.editKey': 'Alterar Chave',
  'pages.webClientSettings.servers.keyAutoRead': 'Leitura Auto',
  'pages.webClientSettings.servers.keyValid': '32 bytes Válida',
  'pages.webClientSettings.servers.keyInvalidShort': 'Chave Inválida',
  'pages.webClientSettings.servers.keyPasteNeeded': 'Necessário Colar',
  'pages.webClientSettings.servers.keyPlaceholder':
    'Cole id_ed25519.pub (Base64 32 bytes)',
  'pages.webClientSettings.servers.keyChangedNotice':
    'A descoberta local encontrou uma chave diferente ({discovered}) da chave aceita ({current}). A chave aceita será mantida até adoção explícita.',
  'pages.webClientSettings.servers.adoptDiscoveredKey':
    'Adotar chave descoberta',

  'pages.webClientSettings.probeError.invalidUrl':
    'Deve começar com ws:// ou wss://',
  'pages.webClientSettings.probeError.dns':
    'Falha de DNS. Verifique o host ou a rede Docker.',
  'pages.webClientSettings.probeError.refused':
    'Conexão recusada. Confirme se o serviço está ativo nessa porta.',
  'pages.webClientSettings.probeError.timeout':
    'Tempo esgotado. Verifique firewall ou rota.',
  'pages.webClientSettings.probeError.tls':
    'Falha na verificação do certificado TLS.',
  'pages.webClientSettings.probeError.httpRejected':
    'Destino retornou HTTP {status} em vez de WebSocket 101.',
  'pages.webClientSettings.probeError.upstream':
    'Falha no handshake WebSocket.',

  'pages.webClientSettings.access.currentAccount': 'Conta Atual ({name})',
  'pages.webClientSettings.access.remoteOk': 'Controle Web: Permitido',
  'pages.webClientSettings.access.remoteMissing': 'Controle Web: Negado',
  'pages.webClientSettings.access.fileOk': 'Transferência: Permitida',
  'pages.webClientSettings.access.fileMissing': 'Transferência: Negada',
  'pages.webClientSettings.access.missingCanManage':
    'Sua conta ainda não possui permissão de Controle Remoto Web.',
  'pages.webClientSettings.access.missingAskAdmin':
    'Sua conta não tem permissão de Controle Web. Solicite acesso a um administrador.',
  'pages.webClientSettings.access.goRoles': 'Editar em Funções ›',
  'pages.webClientSettings.access.deviceCheck': 'Diagnóstico do Dispositivo',
  'pages.webClientSettings.access.selectDevice':
    'Selecione um dispositivo para observar',
  'pages.webClientSettings.access.deviceReadyCount':
    'Pronto ({passed}/{total})',
  'pages.webClientSettings.access.deviceBlockedCount':
    'Bloqueado ({passed}/{total})',
  'pages.webClientSettings.access.noDevicesHint':
    'Selecione um dispositivo acima para verificar seus 4 requisitos.',

  'pages.webClientSettings.deviceCheck.label.access': 'Acesso da Conta',
  'pages.webClientSettings.deviceCheck.label.status': 'Estado',
  'pages.webClientSettings.deviceCheck.label.heartbeat': 'Heartbeat Console',
  'pages.webClientSettings.deviceCheck.label.hbbs': 'Registro hbbs',
  'pages.webClientSettings.deviceCheck.authorized': 'Autorizado',
  'pages.webClientSettings.deviceCheck.unverified': 'Aguardando teste',
  'pages.webClientSettings.deviceCheck.noConnectPerm': 'Sem Permissão Web',
  'pages.webClientSettings.deviceCheck.noDeviceScope': 'Fora do Escopo',
  'pages.webClientSettings.deviceCheck.statusActive': 'Ativo',
  'pages.webClientSettings.deviceCheck.statusDisabled': 'Desativado',
  'pages.webClientSettings.deviceCheck.statusDuplicate': 'ID Duplicado',
  'pages.webClientSettings.deviceCheck.statusNotFound': 'Não Encontrado',
  'pages.webClientSettings.deviceCheck.consoleOnline': 'Online',
  'pages.webClientSettings.deviceCheck.consoleOffline': 'Offline',
  'pages.webClientSettings.deviceCheck.hbbsOnline': 'Online no hbbs',
  'pages.webClientSettings.deviceCheck.hbbsOffline': 'Offline no hbbs',
  'pages.webClientSettings.deviceCheck.hbbsBanned': 'Banido',
  'pages.webClientSettings.deviceCheck.hbbsUnavailable': 'Não Monitorado',
  'pages.webClientSettings.deviceCheck.hbbsMismatched':
    'Outro hbbs · Não verificado',

  'pages.webClientSettings.rtc.policyTitle': 'Estratégia WebRTC P2P',
  'pages.webClientSettings.rtc.policyDesc':
    'P2P direto primeiro, fallback automático para relay.',
  'pages.webClientSettings.rtc.toggleLabel':
    'Permitir conexões diretas WebRTC P2P no navegador',
  'pages.webClientSettings.rtc.toggleDesc':
    'Retorna ao relay hbbr automaticamente após 2,5s se a travessia NAT falhar.',
  'pages.webClientSettings.rtc.iceTitle': 'Servidores STUN / TURN',
  'pages.webClientSettings.rtc.iceDesc':
    'Ajuda a descobrir endereços NAT públicos.',
  'pages.webClientSettings.rtc.iceField': 'Lista ICE (Opcional)',
  'pages.webClientSettings.rtc.stage3Persist': 'Configuração global',
  'pages.webClientSettings.rtc.siteWideDefault': 'Global · STUN integrado',
  'pages.webClientSettings.rtc.siteWideCustom':
    'Global · {count} personalizado(s)',
  'pages.webClientSettings.rtc.iceInvalid': 'Formato ICE inválido',
  'pages.webClientSettings.rtc.iceTooLong': 'Excede {max} caracteres',
  'pages.webClientSettings.rtc.iceTooMany': 'Excede {max} entradas',
  'pages.webClientSettings.rtc.boundaryNote':
    'O tráfego P2P ignora o Console: navegadores padrão consultam a revogação a cada 15s e desconectam cooperativamente, mas o Console não consegue cortar à força um cliente modificado na camada de rede. Mantenha WebRTC desativado se exigir desconexão forçada pelo servidor. Credenciais TURN só são enviadas quando ativado.',
  'pages.webClientSettings.validation.iceServers':
    'Lista ICE inválida (apenas stun:, turn:, turns:; TURN exige usuário e credencial)',
  'pages.webClientSettings.validation.iceServersTooLong':
    'A lista de servidores ICE não pode exceder {max} caracteres',
  'pages.webClientSettings.validation.iceServersTooMany':
    'A lista de servidores ICE permite no máximo {max} entradas',
  'pages.webClientSettings.rtc.icePlaceholder':
    'Em branco usa STUN público integrado; entradas personalizadas substituem o padrão (inclua STUN junto com turn:turn.example.com:3478 user pass)',
  'pages.webClientSettings.rtc.deviceTitle': 'Verificação do Dispositivo',
  'pages.webClientSettings.rtc.deviceDesc':
    'Verifica se a versão do dispositivo suporta WebRTC.',
  'pages.webClientSettings.rtc.versionReq': 'Versão do Cliente',
  'pages.webClientSettings.rtc.supportedShort': 'Suporta P2P',
  'pages.webClientSettings.rtc.fallbackShort': 'Apenas Relay',
  'pages.webClientSettings.rtc.expectedRoute': 'Rota Esperada',
  'pages.webClientSettings.rtc.routeP2p': 'P2P Primeiro (Fallback 2,5s)',
  'pages.webClientSettings.rtc.routeRelay': 'Relay Controlado',

  'pages.webClientSettings.help.entry.title':
    'Por que configurar Origens Permitidas?',
  'pages.webClientSettings.help.entry.line1':
    'Restringe quais sites podem conectar ao gateway WebSocket, evitando sequestro entre sites.',
  'pages.webClientSettings.help.entry.line2':
    'Portas: omita portas padrão (443 / 80) e inclua portas não padrão (:21114, :8443).',
  'pages.webClientSettings.help.entry.line3':
    'Herda "Configurações Gerais → Site → URL Frontend". Aceita https:// e http://localhost / 127.0.0.1.',
  'pages.webClientSettings.help.proxy.title': 'O que é o Proxy Reverso?',
  'pages.webClientSettings.help.proxy.line1':
    'Implantações HTTPS públicas normalmente usam Nginx / Caddy / Traefik à frente do Console.',
  'pages.webClientSettings.help.proxy.line2':
    'O acesso remoto usa WebSocket (/api/web-client/socket) e requer cabeçalhos Upgrade e Connection.',
  'pages.webClientSettings.help.proxy.line3':
    'Não precisa preencher campos: clique em "Testar Conectividade" para sondar o proxy.',
  'pages.webClientSettings.help.console.title':
    'Gateway de Autorização do Console',
  'pages.webClientSettings.help.console.line1':
    'Valida login, RBAC e propriedade do dispositivo antes de encaminhar tráfego criptografado ponta a ponta.',
  'pages.webClientSettings.help.console.line2':
    'Não decifra telas nem senhas e nunca expõe endereços internos de hbbs/hbbr.',
  'pages.webClientSettings.help.servers.title':
    'Detecção Local vs Servidor Externo e Chave Pública',
  'pages.webClientSettings.help.servers.line1':
    'No mesmo host ou rede Docker, o Console detecta hbbs/hbbr e lê id_ed25519.pub automaticamente.',
  'pages.webClientSettings.help.servers.line2':
    'Se hbbs/hbbr estiverem em outra VPS, escolha "Outro Servidor"; o Console continua autenticando tudo.',
  'pages.webClientSettings.help.servers.line3':
    'A chave pública Ed25519 (id_ed25519.pub) é obrigatória para o handshake seguro do RustDesk.',
  'pages.webClientSettings.help.hbbr.title': 'Servidor de Relay (hbbr)',
  'pages.webClientSettings.help.hbbr.line1':
    'Encaminha vídeo, entrada e arquivos criptografados (porta WS 21119), acessado apenas pelo Console.',
  'pages.webClientSettings.help.peer.title':
    'Como a Prontidão do Dispositivo é Verificada',
  'pages.webClientSettings.help.peer.line1':
    'Avalia 4 fatores independentes: acesso da conta, status ativo sem ID duplicado, heartbeat online e registro no hbbs.',
  'pages.webClientSettings.help.peer.line2':
    'Troque o dispositivo observado para identificar exatamente qual etapa bloqueia a conexão.',
  'pages.webClientSettings.help.rtcPolicy.title': 'Como Funciona o WebRTC P2P',
  'pages.webClientSettings.help.rtcPolicy.line1':
    'Mantém autorização no Console e sinalização no hbbs, abrindo fluxo direto P2P quando possível.',
  'pages.webClientSettings.help.rtcPolicy.line2':
    'Se firewalls bloquearem o P2P, volta automaticamente ao relay hbbr em 2,5 segundos.',
  'pages.webClientSettings.help.rtcIce.title': 'Papel do STUN e TURN',
  'pages.webClientSettings.help.rtcIce.line1':
    'STUN descobre o endereço NAT público; TURN atua como relay reserva em NAT simétrico.',
  'pages.webClientSettings.help.rtcIce.line2':
    'Em branco, usa STUN público integrado e faz fallback automático para hbbr.',
  'pages.webClientSettings.help.rtcReq.title': 'Requisitos e Controle WebRTC',
  'pages.webClientSettings.help.rtcReq.line1':
    'Exige clientes RustDesk 1.5.0+ e hbbs compatível; versões antigas usam Relay Controlado.',
  'pages.webClientSettings.help.rtcReq.line2':
    'Com P2P ativo, o navegador verifica revogação a cada 15s; desative WebRTC se exigir relay completo rigoroso.',
  'pages.webClientSettings.originMaxReached':
    'No máximo {max} origens permitidas podem ser configuradas.',
  'pages.webClientSettings.origin.tagInvalid': 'Inválido',
  'pages.webClientSettings.probeFailed':
    'Falha na solicitação de teste de conectividade. Verifique a rede ou o serviço Console.',
  'pages.webClientSettings.tab.transportAria': 'Modo de transporte',
  'pages.webClientSettings.topo.peerSelectAria': 'Selecionar dispositivo alvo',
  'pages.webClientSettings.topo.rtcIceOkTurn': 'OK {ms}ms · TURN',
  'pages.webClientSettings.topo.rtcIceOkStun': 'OK {ms}ms · NAT',
  'pages.webClientSettings.topo.rtcIceTurnPartial': 'STUN OK · TURN falhou',
  'pages.webClientSettings.topo.rtcIceHostOnly': 'Só LAN · Sem STUN',
  'pages.webClientSettings.topo.rtcIceTurnAuthFail': 'Falha auth TURN',
  'pages.webClientSettings.topo.rtcIceUnavailable': 'WebRTC indisponível',
  'pages.webClientSettings.topo.rtcIceUnreachable': 'ICE inacessível',
  'pages.webClientSettings.topo.p2pRailBlockedPerm':
    'WebRTC P2P bloqueado · Conta sem permissão de controle web',
  'pages.webClientSettings.topo.p2pRailTurnAuthFail':
    'WebRTC P2P bloqueado · Falha de autenticação TURN (ICE {code})',
  'pages.webClientSettings.topo.p2pRailUnavailable':
    'WebRTC P2P indisponível · Navegador sem RTCPeerConnection',
  'pages.webClientSettings.topo.p2pRailIceUnreachable':
    'WebRTC P2P bloqueado · Nenhum candidato ICE obtido (verifique UDP / ICE)',
  'pages.webClientSettings.topo.p2pRailBlockedPeerDetail':
    'WebRTC P2P bloqueado · {reason}',
  'pages.webClientSettings.topo.p2pRailFallbackVersion':
    'Dispositivo {version} sem suporte a WebRTC · Usa relay hbbr',
  'pages.webClientSettings.topo.p2pRailProbing':
    'WebRTC P2P · Sondando descoberta NAT STUN / TURN…',
  'pages.webClientSettings.rtc.iceDiagDisabled':
    'Ative WebRTC P2P acima para testar STUN / TURN neste navegador.',
  'pages.webClientSettings.rtc.iceDiagProbing':
    'Coletando candidatos ICE STUN / TURN neste navegador…',
  'pages.webClientSettings.rtc.iceDiagIdle':
    'Clique em "Testar Conectividade" acima para testar STUN / TURN neste navegador.',
  'pages.webClientSettings.rtc.iceDiagOkTurn':
    'Candidato relay TURN obtido ({ms}ms); travessia NAT simétrica disponível.',
  'pages.webClientSettings.rtc.iceDiagOkStun':
    'Candidato NAT público (srflx) obtido via STUN ({ms}ms).',
  'pages.webClientSettings.rtc.iceDiagTurnPartial':
    'STUN respondeu ({ms}ms), mas TURN não retornou relay{detail}; NAT simétrico usará hbbr.',
  'pages.webClientSettings.rtc.iceDiagHostOnly':
    'Apenas candidatos LAN obtidos; STUN/TURN sem resposta{detail}. P2P em LAN pode funcionar; WAN usará hbbr.',
  'pages.webClientSettings.rtc.iceDiagTurnAuth':
    'Servidor TURN rejeitou credenciais (ICE {code}). Verifique usuário e senha.',
  'pages.webClientSettings.rtc.iceDiagUnavailable':
    'RTCPeerConnection indisponível neste navegador; sessões seguirão pelo relay controlado.',
  'pages.webClientSettings.rtc.iceDiagInvalidConfig':
    'O navegador rejeitou a configuração ICE ao criar RTCPeerConnection.',
  'pages.webClientSettings.rtc.iceDiagNoCandidates':
    'Nenhum candidato ICE coletado{detail}. Verifique WebRTC, firewall UDP ou URLs ICE.',
  'pages.webClientSettings.rtc.accessDesc':
    'Verifica permissões da conta e prontidão WebRTC P2P do dispositivo.',
  'pages.webClientSettings.rtc.permMissing': 'WebRTC P2P: Requer controle web',
  'pages.webClientSettings.rtc.permReady': 'WebRTC P2P: Permitido',
  'pages.webClientSettings.rtc.permPolicyOff':
    'WebRTC P2P: Política desativada',
  'pages.webClientSettings.rtc.checkSignaling': 'Dispositivo e sinalização',
  'pages.webClientSettings.rtc.signalingConsoleOnline': 'Ativo e online',
  'pages.webClientSettings.rtc.signalingReady': 'Online e registrado',
  'pages.webClientSettings.rtc.routeFallbackVersion':
    'Fallback relay (< 1.5.0)',
  'pages.webClientSettings.rtc.routeFallbackIceInvalid':
    'Fallback relay (ICE inválido)',
  'pages.webClientSettings.rtc.routeFallbackTurnAuth':
    'Fallback relay (Auth TURN)',
  'pages.webClientSettings.rtc.routeFallbackIceFail':
    'Fallback relay (Falha ICE)',
  'pages.webClientSettings.rtc.routeLanOnly': 'P2P só LAN (WAN relay)',
  'pages.webClientSettings.rtc.routeStunOnly': 'STUN P2P (TURN falhou)',
  'pages.webClientSettings.rtc.routeP2pVerified': 'P2P pronto ({ms}ms)',
  'pages.webClientSettings.rtc.badgeRelayOff': 'Só relay (WebRTC desligado)',
  'pages.webClientSettings.rtc.badgeFallbackVersion':
    'Fallback relay (< 1.5.0)',
  'pages.webClientSettings.rtc.badgeIceBlocked':
    'P2P bloqueado ({passed}/{total})',
  'pages.webClientSettings.rtc.badgePartialCount':
    'P2P parcial ({passed}/{total})',
  'pages.webClientSettings.rtc.badgeReadyCount':
    'P2P pronto ({passed}/{total})',
  'pages.webClientSettings.rtc.p2pProbeBtn': 'Testar handshake P2P',
  'pages.webClientSettings.rtc.p2pProbeSaveFirst':
    'Salve as configurações antes de executar o teste P2P real.',
  'pages.webClientSettings.rtc.p2pProbeEnableFirst':
    'Ative o Cliente Web e o WebRTC primeiro.',
  'pages.webClientSettings.rtc.p2pProbeNoPerm':
    'É necessária permissão de controle remoto Web.',
  'pages.webClientSettings.rtc.p2pProbing':
    'Executando handshake WebRTC P2P real com o dispositivo (sem pop-up, desconecta imediatamente)…',
  'pages.webClientSettings.rtc.p2pRouteDirectNoIce':
    'Direto LAN / rede virtual',
  'pages.webClientSettings.rtc.p2pRouteNatStun': 'Travessia NAT',
  'pages.webClientSettings.rtc.p2pRouteTurnRelay': 'Retransmitido via TURN',
  'pages.webClientSettings.rtc.p2pRouteGeneric': 'Direto WebRTC P2P',
  'pages.webClientSettings.rtc.p2pProbePeerAddr': 'Par {addr}',
  'pages.webClientSettings.rtc.p2pProbeOk': 'P2P real concluído: {detail}',
  'pages.webClientSettings.rtc.p2pProbeNoRemoteIce':
    'Falha P2P real: o dispositivo {ver} respondeu, mas nenhum endereço de rede remoto chegou (verifique se o hbbs encaminha Trickle ICE)',
  'pages.webClientSettings.rtc.p2pProbeNoAnswer':
    'Falha P2P real: o dispositivo {ver} não retornou resposta WebRTC (requer cliente 1.5.0+)',
  'pages.webClientSettings.rtc.p2pProbeOffline':
    'Falha P2P real: dispositivo offline ou recusou sinalização.',
  'pages.webClientSettings.rtc.p2pProbeAuthDenied':
    'Falha P2P real: autorização negada (verifique permissão e escopo de dispositivos).',
  'pages.webClientSettings.rtc.p2pProbeGatewayError':
    'Falha P2P real: não foi possível concluir o handshake do gateway WebSocket.',
  'pages.webClientSettings.rtc.p2pProbeTimeout':
    'Falha P2P real: nem conexão direta LAN/virtual nem NAT conectaram ({ms}ms; verifique o firewall UDP ou configure TURN)',
  'pages.webClientSettings.rtc.routeLiveBothOk':
    'Direto + NAT público verificados',
  'pages.webClientSettings.rtc.routeLiveDirectOnly':
    'Direto LAN / virtual verificado',
  'pages.webClientSettings.rtc.routeLiveNatOnly':
    'NAT público / TURN verificado',
  'pages.webClientSettings.rtc.routeLiveBothFail': 'P2P sem acesso (usa relay)',
  'pages.webClientSettings.rtc.p2pRowDirectLabel': 'Direto LAN / virtual:',
  'pages.webClientSettings.rtc.p2pRowNatLabel': 'NAT público / TURN:',
  'pages.webClientSettings.rtc.p2pPathOkDetail': 'Conectado · {meta}',
  'pages.webClientSettings.rtc.p2pDirectFailReason':
    'Indisponível · Verifique rede LAN/virtual ou firewall',
  'pages.webClientSettings.rtc.p2pNatStunOkDetail': 'Conectado · {meta}',
  'pages.webClientSettings.rtc.p2pNatTurnOkDetail': 'Conectado · TURN · {meta}',
  'pages.webClientSettings.rtc.p2pNatSameNatReason':
    'Indisponível · Mesmo IP público (NAT hairpinning pode estar desativado)',
  'pages.webClientSettings.rtc.p2pNatFailReason':
    'Indisponível · Verifique o firewall UDP ou configure TURN',
  'pages.webClientSettings.topo.p2pDirectUntested': 'Direto LAN / virtual',
  'pages.webClientSettings.topo.p2pDualProbing':
    'Testando direto LAN e NAT público…',
  'pages.webClientSettings.topo.p2pDirectLiveOkAddr':
    'Direto LAN / virtual · Conectado {addr} ({ms}ms)',
  'pages.webClientSettings.topo.p2pDirectLiveOk':
    'Direto LAN / virtual · Conectado ({ms}ms)',
  'pages.webClientSettings.topo.p2pDirectLiveFailNatOk':
    'Direto LAN / virtual · Indisponível',
  'pages.webClientSettings.topo.p2pDirectLiveFail':
    'Direto LAN / virtual · Sem conexão',
  'pages.webClientSettings.topo.p2pLiveSharedFail': 'Falha no teste P2P',
  'pages.webClientSettings.topo.rtcIceLiveNatOkAddr':
    'Conectado · {addr} ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveNatOk': 'Conectado ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveTurnOk': 'TURN conectado ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveNatSameNat':
    'Mesmo NAT · Sem conexão',
  'pages.webClientSettings.topo.rtcIceLiveNatFail': 'NAT falhou',
};
