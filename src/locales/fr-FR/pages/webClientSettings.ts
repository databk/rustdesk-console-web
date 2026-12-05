export default {
  'pages.webClientSettings.title': 'Client Web',
  'pages.webClientSettings.description':
    'Configurez le client de contrôle à distance dans le navigateur exposé par la passerelle de la console',
  'pages.webClientSettings.enabled': 'Activer le client Web',
  'pages.webClientSettings.enableShort': 'Activer',
  'pages.webClientSettings.enabledHelp':
    'Une fois activé, la configuration ci-dessous doit être complète et valide',
  'pages.webClientSettings.unsaved': 'Non enregistré',
  'pages.webClientSettings.probeButton': 'Tester la connectivité',
  'pages.webClientSettings.allowedOrigin': 'Origine autorisée',
  'pages.webClientSettings.allowedOriginList':
    'Liste des origines autorisées (Origin)',
  'pages.webClientSettings.allowedOriginRequired':
    "Veuillez saisir l'origine autorisée",
  'pages.webClientSettings.allowedOriginInvalid':
    'Doit être une origine https:// ou locale http://localhost / 127.0.0.1',
  'pages.webClientSettings.allowedOriginHelp':
    'Origines navigateur autorisées ; laissez vide pour hériter de l’URL frontale du site',
  'pages.webClientSettings.originAddInvalid':
    'Format invalide : utilisez https:// ou http://localhost / 127.0.0.1 (incluez les ports non standards, sans chemin).',
  'pages.webClientSettings.idServerUrl': 'Serveur ID (hbbs)',
  'pages.webClientSettings.idServerUrlRequired':
    "Veuillez saisir l'URL du serveur ID",
  'pages.webClientSettings.idServerUrlInvalid':
    'Doit être une URL ws:// ou wss://',
  'pages.webClientSettings.idServerUrlHelp':
    'URL WebSocket utilisée par le backend Console pour joindre hbbs, p. ex. ws://hbbs:21118',
  'pages.webClientSettings.relayServerUrl': 'Serveur relais (hbbr)',
  'pages.webClientSettings.relayServerUrlRequired':
    "Veuillez saisir l'URL du serveur relais",
  'pages.webClientSettings.relayServerUrlInvalid':
    'Doit être une URL ws:// ou wss://',
  'pages.webClientSettings.relayServerUrlHelp':
    'URL WebSocket utilisée par le backend Console pour joindre hbbr, p. ex. ws://hbbr:21119',
  'pages.webClientSettings.serverPublicKey':
    'Clé publique du serveur (id_ed25519.pub)',
  'pages.webClientSettings.serverPublicKeyRequired':
    'Veuillez saisir la clé publique du serveur',
  'pages.webClientSettings.serverPublicKeyInvalid':
    'Doit être une clé Ed25519 de 32 octets en Base64 (identique à hbbs/hbbr)',
  'pages.webClientSettings.serverPublicKeyHelp':
    'Clé publique Base64 de 32 octets générée par hbbs/hbbr (id_ed25519.pub)',
  'pages.webClientSettings.upstreamTitle':
    'Points de sortie internes (facultatif)',
  'pages.webClientSettings.upstreamHelp':
    'Fusionnés avec les URL serveur ci-dessus ; saisissez directement ws:// ou wss://.',
  'pages.webClientSettings.iceTitle': 'Serveurs ICE WebRTC (facultatif)',
  'pages.webClientSettings.iceServers': 'Serveurs ICE',
  'pages.webClientSettings.iceServersHelp':
    'Serveurs STUN/TURN pour la traversée WebRTC P2P du navigateur.',
  'pages.webClientSettings.idUpstreamUrl': 'URL de sortie ID',
  'pages.webClientSettings.idUpstreamUrlInvalid':
    'Doit être une URL ws:// ou wss://',
  'pages.webClientSettings.relayUpstreamUrl': 'URL de sortie relais',
  'pages.webClientSettings.relayUpstreamUrlInvalid':
    'Doit être une URL ws:// ou wss://',
  'pages.webClientSettings.saveSuccess':
    'Configuration du client Web enregistrée et appliquée immédiatement',
  'pages.webClientSettings.saveFailed':
    "Échec de l'enregistrement de la configuration du client Web",
  'pages.webClientSettings.saveIncomplete':
    'Enregistrement impossible. Veuillez corriger : {fields}',
  'pages.webClientSettings.loadFailed':
    'Échec du chargement de la configuration du client Web',
  'pages.webClientSettings.createdAt': 'Créé le',
  'pages.webClientSettings.updatedAt': 'Mis à jour le',
  'pages.webClientSettings.validation.idServerUrl':
    'URL du serveur ID invalide',
  'pages.webClientSettings.validation.relayServerUrl':
    'URL du serveur relais invalide',
  'pages.webClientSettings.validation.serverPublicKey':
    'Clé publique du serveur invalide',
  'pages.webClientSettings.validation.allowedOrigin':
    'Origine autorisée invalide',
  'pages.webClientSettings.validation.idUpstreamUrl':
    'URL de sortie ID invalide',
  'pages.webClientSettings.validation.relayUpstreamUrl':
    'URL de sortie relais invalide',

  'pages.webClientSettings.overall.ready': 'Tous les liens prêts',
  'pages.webClientSettings.overall.error': 'Route bloquée',
  'pages.webClientSettings.overall.probing': 'Test en cours…',
  'pages.webClientSettings.overall.deviceNotReady': 'Appareil non prêt',
  'pages.webClientSettings.overall.incomplete': 'Incomplet',
  'pages.webClientSettings.overall.disabled': 'Désactivé',

  'pages.webClientSettings.tab.relay': 'Relais contrôlé',
  'pages.webClientSettings.tab.defaultTag': 'Par défaut',
  'pages.webClientSettings.tab.webrtc': 'Accélération WebRTC P2P',
  'pages.webClientSettings.tab.plannedTag': 'Étape 3',
  'pages.webClientSettings.tab.enabledTag': 'Activé',
  'pages.webClientSettings.tab.disabledTag': 'Désactivé',

  'pages.webClientSettings.topo.tip':
    'Cliquez sur un nœud ou un badge d’état pour accéder au réglage correspondant',
  'pages.webClientSettings.topo.observeDevice': 'Appareil observé',
  'pages.webClientSettings.topo.noDeviceSelected': 'Route globale uniquement',
  'pages.webClientSettings.topo.lastChecked': 'Dernier test {time}',
  'pages.webClientSettings.topo.neverChecked': 'Jamais testé',
  'pages.webClientSettings.topo.browser': 'Navigateur',
  'pages.webClientSettings.topo.console': 'Passerelle Console',
  'pages.webClientSettings.topo.consoleLocal': 'Activé · Auto local',
  'pages.webClientSettings.topo.consoleOn': 'Activé · Protégé',
  'pages.webClientSettings.topo.consoleOff': 'Désactivé',
  'pages.webClientSettings.topo.switchOn': 'Activé',
  'pages.webClientSettings.topo.switchOff': 'Désactivé',
  'pages.webClientSettings.status.connectedShort': 'OK {ms}ms',
  'pages.webClientSettings.status.pendingShort': 'En attente',
  'pages.webClientSettings.topo.hbbs': 'hbbs · ID et clé',
  'pages.webClientSettings.topo.hbbr': 'hbbr · Relais',
  'pages.webClientSettings.topo.keyOk': 'Clé ✓',
  'pages.webClientSettings.topo.keyInvalid': 'Clé invalide',
  'pages.webClientSettings.topo.keyMissing': 'Sans clé',
  'pages.webClientSettings.topo.peerDefault': 'Appareil cible',
  'pages.webClientSettings.topo.peerGlobalReady': 'Route prête',
  'pages.webClientSettings.topo.peerWaiting': 'Configuration requise',
  'pages.webClientSettings.topo.peerAllReady': '{passed}/{total} Prêt',
  'pages.webClientSettings.topo.rtcBrowser': 'Navigateur',
  'pages.webClientSettings.topo.rtcBrowserSub': 'Initie WebRTC P2P',
  'pages.webClientSettings.topo.rtcConsole': 'Auth Console',
  'pages.webClientSettings.topo.rtcConsoleSub': 'Auth et signalisation',
  'pages.webClientSettings.topo.rtcHbbs': 'hbbs · Signalisation',
  'pages.webClientSettings.topo.rtcHbbsSub': 'Échange SDP et ICE',
  'pages.webClientSettings.topo.rtcIceSub': 'Découverte NAT et traversée',
  'pages.webClientSettings.topo.rtcIceInvalid': 'URI invalide',
  'pages.webClientSettings.topo.rtcIceOff': 'Désactivé',
  'pages.webClientSettings.topo.rtcIcePlanned': 'Plan Phase 3',
  'pages.webClientSettings.topo.signaling': 'Signalisation',
  'pages.webClientSettings.topo.p2pRailDisabled':
    'WebRTC P2P désactivé · Toutes les sessions utilisent le Relais contrôlé',
  'pages.webClientSettings.topo.p2pRail':
    'WebRTC P2P prêt · Repli automatique hbbr en cas d’expiration',
  'pages.webClientSettings.topo.p2pRailFallback':
    'Appareil indisponible ou < 1.5.0 · Repli sur relais hbbr',
  'pages.webClientSettings.topo.p2pRailPlanned':
    'WebRTC P2P direct (Plan Phase 3)',
  'pages.webClientSettings.topo.p2pRailPending':
    'WebRTC P2P activé · Test de signalisation en attente',
  'pages.webClientSettings.topo.p2pRailBlockedSignal':
    'WebRTC P2P bloqué · Passerelle ou signalisation hbbs injoignable',
  'pages.webClientSettings.topo.p2pRailBlockedIce':
    'WebRTC P2P bloqué · URI STUN / TURN invalide',
  'pages.webClientSettings.topo.p2pRailBlockedPeer':
    'WebRTC P2P bloqué · Appareil ou permission non prêt',

  'pages.webClientSettings.status.connectedMs': 'OK {ms}ms',
  'pages.webClientSettings.status.probingShort': 'Test',
  'pages.webClientSettings.status.unreachableShort': 'Injoignable',
  'pages.webClientSettings.status.proxyErrorShort': 'Erreur proxy',
  'pages.webClientSettings.status.unset': 'Non défini',

  'pages.webClientSettings.section.entry': 'Entrée et origines',
  'pages.webClientSettings.section.entryDesc':
    'URL navigateur autorisées à joindre la passerelle.',
  'pages.webClientSettings.section.proxy': 'Proxy inverse',
  'pages.webClientSettings.section.proxyDesc':
    'Vérifie le relais WebSocket du proxy externe.',
  'pages.webClientSettings.section.servers': 'Serveurs RustDesk',
  'pages.webClientSettings.section.serversDesc':
    'Connexion backend uniquement, jamais exposée au navigateur.',
  'pages.webClientSettings.section.access': 'Droits et appareil cible',
  'pages.webClientSettings.section.accessDesc':
    'Vérifie vos permissions et l’état de l’appareil choisi.',

  'pages.webClientSettings.origin.insecureHttp': 'HTTP non sécurisé bloqué',
  'pages.webClientSettings.origin.unconfigured': 'Aucune origine',
  'pages.webClientSettings.origin.currentNotListed': 'URL actuelle absente',
  'pages.webClientSettings.origin.inherited': 'Hérité du site',
  'pages.webClientSettings.origin.countAllowed': '{count} origines autorisées',
  'pages.webClientSettings.origin.emptyList':
    'Aucune origine autorisée. Ajoutez-en une ci-dessous ou configurez l’URL frontale dans Paramètres généraux.',
  'pages.webClientSettings.origin.goGeneral': 'Paramètres généraux ›',
  'pages.webClientSettings.origin.tagInherited': 'Par défaut',
  'pages.webClientSettings.origin.tagSite': 'URL du site',
  'pages.webClientSettings.origin.tagLoopback': 'Localhost',
  'pages.webClientSettings.origin.tagCustom': 'Personnalisé',
  'pages.webClientSettings.origin.tagCurrent': 'Actuel',
  'pages.webClientSettings.origin.remove': 'Supprimer',
  'pages.webClientSettings.origin.inputPlaceholder':
    'Saisir une origine, p. ex. https://rd.example.com ou http://localhost:21114',
  'pages.webClientSettings.origin.addBtn': '+ Ajouter',
  'pages.webClientSettings.origin.siteDefaultShort': 'Site par défaut',
  'pages.webClientSettings.origin.currentShort': 'URL actuelle',
  'pages.webClientSettings.origin.resetInherit': 'Revenir à l’héritage du site',

  'pages.webClientSettings.proxy.probing':
    'Test WebSocket sur /api/web-client/socket…',
  'pages.webClientSettings.proxy.insecureHttp':
    'Le HTTP non local désactive le décodage vidéo. Utilisez HTTPS ou localhost.',
  'pages.webClientSettings.proxy.ok':
    'Le proxy inverse relaie correctement WebSocket Upgrade ({ms}ms).',
  'pages.webClientSettings.proxy.rejected':
    'La passerelle a rejeté la sonde. Vérifiez le transfert de l’en-tête Origin.',
  'pages.webClientSettings.proxy.timeout':
    'Délai dépassé sur /api/web-client/socket.',
  'pages.webClientSettings.proxy.upgradeFailed':
    'Échec de WebSocket Upgrade sur /api/web-client/socket. Vérifiez Upgrade / Connection.',
  'pages.webClientSettings.proxy.idle':
    'Cliquez sur « Tester la connectivité » pour vérifier le proxy inverse.',
  'pages.webClientSettings.proxy.showNginx': 'Voir l’extrait Nginx minimal',
  'pages.webClientSettings.proxy.hideNginx': 'Masquer l’extrait Nginx',
  'pages.webClientSettings.proxy.copy': 'Copier',
  'pages.webClientSettings.proxy.copied': 'Copié',

  'pages.webClientSettings.servers.modeLocal': 'Sur ce serveur',
  'pages.webClientSettings.servers.detectedDocker': 'Docker local',
  'pages.webClientSettings.servers.detectedLoopback': 'Local 127.0.0.1',
  'pages.webClientSettings.servers.notDetected': 'Non détecté',
  'pages.webClientSettings.servers.localSubAuto':
    'Services locaux et clé publique détectés automatiquement.',
  'pages.webClientSettings.servers.localSubKeyNeeded':
    'Services locaux détectés ; collez la clé publique une fois.',
  'pages.webClientSettings.servers.localSubNone':
    'Aucun hbbs / hbbr détecté sur cet hôte.',
  'pages.webClientSettings.servers.modeExternal': 'Autre serveur',
  'pages.webClientSettings.servers.externalTag': 'Autonome',
  'pages.webClientSettings.servers.externalSub':
    'Spécifier manuellement des serveurs hbbs / hbbr distants.',
  'pages.webClientSettings.servers.editKey': 'Modifier la clé',
  'pages.webClientSettings.servers.keyAutoRead': 'Lecture auto',
  'pages.webClientSettings.servers.keyValid': '32 octets valide',
  'pages.webClientSettings.servers.keyInvalidShort': 'Clé invalide',
  'pages.webClientSettings.servers.keyPasteNeeded': 'Saisie requise',
  'pages.webClientSettings.servers.keyPlaceholder':
    'Collez id_ed25519.pub (Base64 32 octets)',
  'pages.webClientSettings.servers.keyChangedNotice':
    'La détection locale a trouvé une clé différente ({discovered}) de celle acceptée ({current}). La clé acceptée est conservée jusqu’à confirmation explicite.',
  'pages.webClientSettings.servers.adoptDiscoveredKey':
    'Adopter la clé détectée',

  'pages.webClientSettings.probeError.invalidUrl':
    'Doit commencer par ws:// ou wss://',
  'pages.webClientSettings.probeError.dns':
    'Échec DNS. Vérifiez le nom d’hôte ou le réseau Docker.',
  'pages.webClientSettings.probeError.refused':
    'Connexion refusée. Vérifiez que le service écoute sur ce port.',
  'pages.webClientSettings.probeError.timeout':
    'Délai dépassé. Vérifiez le pare-feu ou le routage.',
  'pages.webClientSettings.probeError.tls':
    'Échec de vérification du certificat TLS.',
  'pages.webClientSettings.probeError.httpRejected':
    'Le serveur a répondu HTTP {status} au lieu de WebSocket 101.',
  'pages.webClientSettings.probeError.upstream':
    'Échec du handshake WebSocket.',

  'pages.webClientSettings.access.currentAccount': 'Compte actuel ({name})',
  'pages.webClientSettings.access.remoteOk': 'Contrôle Web : Autorisé',
  'pages.webClientSettings.access.remoteMissing': 'Contrôle Web : Non autorisé',
  'pages.webClientSettings.access.fileOk': 'Transfert fichiers : Autorisé',
  'pages.webClientSettings.access.fileMissing':
    'Transfert fichiers : Non autorisé',
  'pages.webClientSettings.access.missingCanManage':
    'Votre compte ne dispose pas encore du droit de contrôle à distance Web.',
  'pages.webClientSettings.access.missingAskAdmin':
    'Votre compte ne dispose pas du contrôle Web. Demandez l’accès à un administrateur.',
  'pages.webClientSettings.access.goRoles': 'Modifier dans Rôles ›',
  'pages.webClientSettings.access.deviceCheck':
    'Diagnostic de l’appareil cible',
  'pages.webClientSettings.access.selectDevice':
    'Choisir un appareil à observer',
  'pages.webClientSettings.access.deviceReadyCount': 'Prêt ({passed}/{total})',
  'pages.webClientSettings.access.deviceBlockedCount':
    'Bloqué ({passed}/{total})',
  'pages.webClientSettings.access.noDevicesHint':
    'Sélectionnez un appareil ci-dessus pour inspecter ses 4 conditions.',

  'pages.webClientSettings.deviceCheck.label.access': 'Droit d’accès',
  'pages.webClientSettings.deviceCheck.label.status': 'État appareil',
  'pages.webClientSettings.deviceCheck.label.heartbeat': 'Signal Console',
  'pages.webClientSettings.deviceCheck.label.hbbs': 'Registre hbbs',
  'pages.webClientSettings.deviceCheck.authorized': 'Autorisé',
  'pages.webClientSettings.deviceCheck.unverified': 'En attente de test',
  'pages.webClientSettings.deviceCheck.noConnectPerm': 'Sans droit Web',
  'pages.webClientSettings.deviceCheck.noDeviceScope': 'Hors périmètre',
  'pages.webClientSettings.deviceCheck.statusActive': 'Actif',
  'pages.webClientSettings.deviceCheck.statusDisabled': 'Désactivé',
  'pages.webClientSettings.deviceCheck.statusDuplicate': 'ID en double',
  'pages.webClientSettings.deviceCheck.statusNotFound': 'Introuvable',
  'pages.webClientSettings.deviceCheck.consoleOnline': 'En ligne',
  'pages.webClientSettings.deviceCheck.consoleOffline': 'Hors ligne',
  'pages.webClientSettings.deviceCheck.hbbsOnline': 'En ligne sur hbbs',
  'pages.webClientSettings.deviceCheck.hbbsOffline': 'Absent de hbbs',
  'pages.webClientSettings.deviceCheck.hbbsBanned': 'Banni',
  'pages.webClientSettings.deviceCheck.hbbsUnavailable': 'Non supervisé',
  'pages.webClientSettings.deviceCheck.hbbsMismatched':
    'Autre hbbs · Non vérifié',

  'pages.webClientSettings.rtc.policyTitle': 'Stratégie WebRTC P2P',
  'pages.webClientSettings.rtc.policyDesc':
    'P2P direct en priorité, repli automatique sur relais.',
  'pages.webClientSettings.rtc.toggleLabel':
    'Autoriser les connexions directes WebRTC P2P',
  'pages.webClientSettings.rtc.toggleDesc':
    'Repli automatique sur hbbr après 2,5 secondes en cas d’échec NAT.',
  'pages.webClientSettings.rtc.iceTitle': 'Serveurs STUN / TURN',
  'pages.webClientSettings.rtc.iceDesc':
    'Aide à découvrir les adresses NAT publiques.',
  'pages.webClientSettings.rtc.iceField': 'Serveurs ICE (facultatif)',
  'pages.webClientSettings.rtc.stage3Persist': 'Réglage global',
  'pages.webClientSettings.rtc.siteWideDefault': 'Global · STUN intégré',
  'pages.webClientSettings.rtc.siteWideCustom':
    'Global · {count} personnalisé(s)',
  'pages.webClientSettings.rtc.iceInvalid': 'Syntaxe ICE invalide',
  'pages.webClientSettings.rtc.iceTooLong': 'Dépasse {max} caractères',
  'pages.webClientSettings.rtc.iceTooMany': 'Dépasse {max} entrées',
  'pages.webClientSettings.rtc.boundaryNote':
    'Le trafic P2P contourne Console : les navigateurs standard vérifient la révocation toutes les 15s et se déconnectent de façon coopérative, mais Console ne peut pas couper de force un client modifié au niveau réseau. Laissez WebRTC désactivé si une coupure forcée côté serveur est exigée. Les identifiants TURN ne sont transmis que si activé.',
  'pages.webClientSettings.validation.iceServers':
    'Serveurs ICE invalides (stun:, turn:, turns: uniquement ; identifiant et mot de passe requis pour TURN)',
  'pages.webClientSettings.validation.iceServersTooLong':
    'La liste des serveurs ICE ne doit pas dépasser {max} caractères',
  'pages.webClientSettings.validation.iceServersTooMany':
    'La liste des serveurs ICE autorise au maximum {max} entrées',
  'pages.webClientSettings.rtc.icePlaceholder':
    'Vide par défaut : STUN public intégré ; une liste personnalisée remplace les valeurs par défaut (incluez STUN avec turn:turn.example.com:3478 user pass)',
  'pages.webClientSettings.rtc.deviceTitle':
    'Vérification de l’appareil observé',
  'pages.webClientSettings.rtc.deviceDesc':
    'Vérifie la compatibilité WebRTC de l’appareil.',
  'pages.webClientSettings.rtc.versionReq': 'Version client',
  'pages.webClientSettings.rtc.supportedShort': 'P2P prêt',
  'pages.webClientSettings.rtc.fallbackShort': 'Relais seul',
  'pages.webClientSettings.rtc.expectedRoute': 'Route prévue',
  'pages.webClientSettings.rtc.routeP2p': 'P2P prioritaire (repli 2,5s)',
  'pages.webClientSettings.rtc.routeRelay': 'Relais contrôlé',

  'pages.webClientSettings.help.entry.title':
    'Pourquoi configurer les origines autorisées ?',
  'pages.webClientSettings.help.entry.line1':
    'Limite les sites navigateur autorisés à se connecter à la passerelle afin de bloquer le détournement WebSocket intersites.',
  'pages.webClientSettings.help.entry.line2':
    'Règle des ports : omettez les ports par défaut (443 / 80), incluez tout port non standard (:21114, :8443).',
  'pages.webClientSettings.help.entry.line3':
    'Hérite par défaut de « Paramètres généraux → Site → URL frontale ». Accepte https:// et http://localhost / 127.0.0.1.',
  'pages.webClientSettings.help.proxy.title':
    'Qu’est-ce que le chemin Proxy inverse ?',
  'pages.webClientSettings.help.proxy.line1':
    'Les déploiements HTTPS publics placent Nginx / Caddy / Traefik devant Console.',
  'pages.webClientSettings.help.proxy.line2':
    'Le bureau distant utilise WebSocket (/api/web-client/socket) qui exige les en-têtes Upgrade et Connection.',
  'pages.webClientSettings.help.proxy.line3':
    'Aucun champ à remplir : cliquez sur « Tester la connectivité » pour sonder réellement le proxy.',
  'pages.webClientSettings.help.console.title':
    'Passerelle d’autorisation Console',
  'pages.webClientSettings.help.console.line1':
    'Vérifie la session, les droits RBAC et l’appartenance de l’appareil avant de relayer le trafic chiffré de bout en bout.',
  'pages.webClientSettings.help.console.line2':
    'Ne déchiffre ni la vidéo ni les mots de passe et masque les adresses internes hbbs/hbbr.',
  'pages.webClientSettings.help.servers.title':
    'Détection locale vs Serveur externe et Clé publique',
  'pages.webClientSettings.help.servers.line1':
    'Sur le même hôte ou réseau Docker, Console détecte hbbs/hbbr et lit id_ed25519.pub automatiquement.',
  'pages.webClientSettings.help.servers.line2':
    'Si hbbs/hbbr tournent sur un VPS séparé, choisissez « Autre serveur » ; Console continue de sécuriser l’accès.',
  'pages.webClientSettings.help.servers.line3':
    'La clé publique Ed25519 (id_ed25519.pub) est requise par RustDesk pour la négociation chiffrée.',
  'pages.webClientSettings.help.hbbr.title': 'Serveur relais (hbbr)',
  'pages.webClientSettings.help.hbbr.line1':
    'Relaie les flux chiffrés vidéo, clavier/souris et fichiers (port WS 21119), contacté uniquement par Console.',
  'pages.webClientSettings.help.peer.title':
    'Comment l’appareil cible est-il vérifié ?',
  'pages.webClientSettings.help.peer.line1':
    'Évalue 4 critères indépendants : autorisation du compte, état actif sans doublon d’ID, signal Console en ligne et registre hbbs.',
  'pages.webClientSettings.help.peer.line2':
    'Changez d’appareil observé pour identifier immédiatement le facteur bloquant.',
  'pages.webClientSettings.help.rtcPolicy.title': 'Fonctionnement WebRTC P2P',
  'pages.webClientSettings.help.rtcPolicy.line1':
    'Passe toujours par Console et hbbs pour l’auth et la signalisation, puis établit un flux direct P2P.',
  'pages.webClientSettings.help.rtcPolicy.line2':
    'En cas de blocage NAT/pare-feu, repli automatique vers hbbr après 2,5 secondes.',
  'pages.webClientSettings.help.rtcIce.title': 'Rôle de STUN et TURN',
  'pages.webClientSettings.help.rtcIce.line1':
    'STUN découvre les adresses NAT publiques ; TURN sert de relais de secours pour les NAT symétriques.',
  'pages.webClientSettings.help.rtcIce.line2':
    'Vide par défaut : utilise des serveurs STUN publics et retombe sur hbbr si besoin.',
  'pages.webClientSettings.help.rtcReq.title':
    'Prérequis WebRTC et périmètre de contrôle',
  'pages.webClientSettings.help.rtcReq.line1':
    'Nécessite des clients RustDesk 1.5.0+ et un hbbs compatible ; les anciens clients restent en relais contrôlé.',
  'pages.webClientSettings.help.rtcReq.line2':
    'Une fois le P2P établi, le navigateur vérifie l’état de révocation toutes les 15s ; désactivez WebRTC pour imposer le relais complet.',
  'pages.webClientSettings.originMaxReached':
    'Vous pouvez configurer au maximum {max} origines autorisées.',
  'pages.webClientSettings.origin.tagInvalid': 'Invalide',
  'pages.webClientSettings.probeFailed':
    'Échec de la sonde de connectivité. Vérifiez le réseau ou le service Console.',
  'pages.webClientSettings.tab.transportAria': 'Mode de transport',
  'pages.webClientSettings.topo.peerSelectAria':
    'Sélectionner l’appareil cible',
  'pages.webClientSettings.topo.rtcIceOkTurn': 'OK {ms}ms · TURN',
  'pages.webClientSettings.topo.rtcIceOkStun': 'OK {ms}ms · NAT',
  'pages.webClientSettings.topo.rtcIceTurnPartial': 'STUN OK · TURN KO',
  'pages.webClientSettings.topo.rtcIceHostOnly': 'LAN seul · Sans STUN',
  'pages.webClientSettings.topo.rtcIceTurnAuthFail': 'Échec auth TURN',
  'pages.webClientSettings.topo.rtcIceUnavailable': 'WebRTC indisponible',
  'pages.webClientSettings.topo.rtcIceUnreachable': 'ICE inaccessible',
  'pages.webClientSettings.topo.p2pRailBlockedPerm':
    'WebRTC P2P bloqué · Permission de contrôle web manquante',
  'pages.webClientSettings.topo.p2pRailTurnAuthFail':
    'WebRTC P2P bloqué · Authentification TURN refusée (ICE {code})',
  'pages.webClientSettings.topo.p2pRailUnavailable':
    'WebRTC P2P indisponible · RTCPeerConnection absent dans ce navigateur',
  'pages.webClientSettings.topo.p2pRailIceUnreachable':
    'WebRTC P2P bloqué · Aucun candidat ICE obtenu (vérifiez UDP / ICE)',
  'pages.webClientSettings.topo.p2pRailBlockedPeerDetail':
    'WebRTC P2P bloqué · {reason}',
  'pages.webClientSettings.topo.p2pRailFallbackVersion':
    'Appareil {version} incompatible WebRTC · Utilise le relais hbbr',
  'pages.webClientSettings.topo.p2pRailProbing':
    'WebRTC P2P · Test STUN / TURN en cours…',
  'pages.webClientSettings.rtc.iceDiagDisabled':
    'Activez WebRTC P2P ci-dessus pour tester STUN / TURN depuis ce navigateur.',
  'pages.webClientSettings.rtc.iceDiagProbing':
    'Collecte des candidats ICE STUN / TURN depuis ce navigateur…',
  'pages.webClientSettings.rtc.iceDiagIdle':
    'Cliquez sur « Tester la connectivité » pour sonder STUN / TURN depuis ce navigateur.',
  'pages.webClientSettings.rtc.iceDiagOkTurn':
    'Candidat relais TURN collecté ({ms}ms) ; traversée NAT symétrique disponible.',
  'pages.webClientSettings.rtc.iceDiagOkStun':
    'Candidat NAT public (srflx) collecté via STUN ({ms}ms).',
  'pages.webClientSettings.rtc.iceDiagTurnPartial':
    'STUN a répondu ({ms}ms) mais TURN n’a renvoyé aucun candidat relais{detail} ; NAT symétrique utilisera hbbr.',
  'pages.webClientSettings.rtc.iceDiagHostOnly':
    'Candidats LAN uniquement ; STUN/TURN sans réponse{detail}. P2P LAN possible, WAN basculera sur hbbr.',
  'pages.webClientSettings.rtc.iceDiagTurnAuth':
    'Le serveur TURN a rejeté les identifiants (ICE {code}). Vérifiez utilisateur et mot de passe.',
  'pages.webClientSettings.rtc.iceDiagUnavailable':
    'RTCPeerConnection indisponible dans ce navigateur ; les sessions restent en relais contrôlé.',
  'pages.webClientSettings.rtc.iceDiagInvalidConfig':
    'Le navigateur a rejeté la configuration ICE lors de la création de RTCPeerConnection.',
  'pages.webClientSettings.rtc.iceDiagNoCandidates':
    'Aucun candidat ICE collecté{detail}. Vérifiez WebRTC, pare-feu UDP ou serveurs ICE.',
  'pages.webClientSettings.rtc.accessDesc':
    'Vérifie les droits du compte et l’état WebRTC P2P de l’appareil cible.',
  'pages.webClientSettings.rtc.permMissing': 'WebRTC P2P : Contrôle web requis',
  'pages.webClientSettings.rtc.permReady': 'WebRTC P2P : Autorisé',
  'pages.webClientSettings.rtc.permPolicyOff': 'WebRTC P2P : Désactivé',
  'pages.webClientSettings.rtc.checkSignaling': 'Appareil et signalisation',
  'pages.webClientSettings.rtc.signalingConsoleOnline': 'Actif et en ligne',
  'pages.webClientSettings.rtc.signalingReady': 'En ligne et enregistré',
  'pages.webClientSettings.rtc.routeFallbackVersion': 'Repli relais (< 1.5.0)',
  'pages.webClientSettings.rtc.routeFallbackIceInvalid':
    'Repli relais (ICE invalide)',
  'pages.webClientSettings.rtc.routeFallbackTurnAuth':
    'Repli relais (Auth TURN)',
  'pages.webClientSettings.rtc.routeFallbackIceFail':
    'Repli relais (Échec ICE)',
  'pages.webClientSettings.rtc.routeLanOnly': 'P2P LAN seul (WAN relais)',
  'pages.webClientSettings.rtc.routeStunOnly': 'STUN P2P (TURN KO)',
  'pages.webClientSettings.rtc.routeP2pVerified': 'P2P prêt ({ms}ms)',
  'pages.webClientSettings.rtc.badgeRelayOff': 'Relais seul (WebRTC désactivé)',
  'pages.webClientSettings.rtc.badgeFallbackVersion': 'Repli relais (< 1.5.0)',
  'pages.webClientSettings.rtc.badgeIceBlocked':
    'P2P bloqué ({passed}/{total})',
  'pages.webClientSettings.rtc.badgePartialCount':
    'P2P partiel ({passed}/{total})',
  'pages.webClientSettings.rtc.badgeReadyCount': 'P2P prêt ({passed}/{total})',
  'pages.webClientSettings.rtc.p2pProbeBtn': 'Tester la poignée P2P',
  'pages.webClientSettings.rtc.p2pProbeSaveFirst':
    'Enregistrez d’abord les paramètres avant le test P2P réel.',
  'pages.webClientSettings.rtc.p2pProbeEnableFirst':
    'Activez d’abord le Client Web et WebRTC.',
  'pages.webClientSettings.rtc.p2pProbeNoPerm':
    'L’autorisation de contrôle distant Web est requise.',
  'pages.webClientSettings.rtc.p2pProbing':
    'Test de poignée de main WebRTC P2P en cours (non intrusif, déconnexion immédiate)…',
  'pages.webClientSettings.rtc.p2pRouteDirectNoIce':
    'Direct LAN / réseau virtuel',
  'pages.webClientSettings.rtc.p2pRouteNatStun': 'Traversée NAT',
  'pages.webClientSettings.rtc.p2pRouteTurnRelay': 'Relayé via TURN',
  'pages.webClientSettings.rtc.p2pRouteGeneric': 'Direct WebRTC P2P',
  'pages.webClientSettings.rtc.p2pProbePeerAddr': 'Pair {addr}',
  'pages.webClientSettings.rtc.p2pProbeOk': 'P2P réel réussi : {detail}',
  'pages.webClientSettings.rtc.p2pProbeNoRemoteIce':
    'Échec P2P réel : le pair {ver} a répondu, mais aucune adresse réseau distante n’est parvenue (vérifiez que hbbs relaie Trickle ICE)',
  'pages.webClientSettings.rtc.p2pProbeNoAnswer':
    'Échec P2P réel : le pair {ver} n’a renvoyé aucune réponse WebRTC (client 1.5.0+ requis)',
  'pages.webClientSettings.rtc.p2pProbeOffline':
    'Échec P2P réel : l’appareil cible est hors ligne ou a refusé la signalisation.',
  'pages.webClientSettings.rtc.p2pProbeAuthDenied':
    'Échec P2P réel : autorisation refusée (vérifiez la permission et le périmètre).',
  'pages.webClientSettings.rtc.p2pProbeGatewayError':
    'Échec P2P réel : échec de la poignée de main WebSocket avec Console.',
  'pages.webClientSettings.rtc.p2pProbeTimeout':
    'Échec P2P réel : échec du lien direct LAN/virtuel et NAT ({ms}ms ; vérifiez UDP ou configurez TURN)',
  'pages.webClientSettings.rtc.routeLiveBothOk': 'Direct + NAT public vérifiés',
  'pages.webClientSettings.rtc.routeLiveDirectOnly':
    'Direct LAN / virtuel vérifié',
  'pages.webClientSettings.rtc.routeLiveNatOnly': 'NAT public / TURN vérifié',
  'pages.webClientSettings.rtc.routeLiveBothFail':
    'P2P inaccessible (utilise le relais)',
  'pages.webClientSettings.rtc.p2pRowDirectLabel': 'Direct LAN / virtuel :',
  'pages.webClientSettings.rtc.p2pRowNatLabel': 'NAT public / TURN :',
  'pages.webClientSettings.rtc.p2pPathOkDetail': 'Connecté · {meta}',
  'pages.webClientSettings.rtc.p2pDirectFailReason':
    'Indisponible · Vérifiez le réseau LAN/virtuel ou le pare-feu',
  'pages.webClientSettings.rtc.p2pNatStunOkDetail': 'Connecté · {meta}',
  'pages.webClientSettings.rtc.p2pNatTurnOkDetail': 'Connecté · TURN · {meta}',
  'pages.webClientSettings.rtc.p2pNatSameNatReason':
    'Indisponible · Même IP publique (hairpinning NAT peut être inactif)',
  'pages.webClientSettings.rtc.p2pNatFailReason':
    'Indisponible · Vérifiez UDP ou configurez TURN',
  'pages.webClientSettings.topo.p2pDirectUntested': 'Direct LAN / virtuel',
  'pages.webClientSettings.topo.p2pDualProbing':
    'Test direct LAN et NAT public en cours…',
  'pages.webClientSettings.topo.p2pDirectLiveOkAddr':
    'Direct LAN / virtuel · Connecté {addr} ({ms}ms)',
  'pages.webClientSettings.topo.p2pDirectLiveOk':
    'Direct LAN / virtuel · Connecté ({ms}ms)',
  'pages.webClientSettings.topo.p2pDirectLiveFailNatOk':
    'Direct LAN / virtuel · Indisponible',
  'pages.webClientSettings.topo.p2pDirectLiveFail':
    'Direct LAN / virtuel · Inaccessible',
  'pages.webClientSettings.topo.p2pLiveSharedFail': 'Échec du test P2P',
  'pages.webClientSettings.topo.rtcIceLiveNatOkAddr':
    'Connecté · {addr} ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveNatOk': 'Connecté ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveTurnOk': 'TURN connecté ({ms}ms)',
  'pages.webClientSettings.topo.rtcIceLiveNatSameNat':
    'Même NAT · Inaccessible',
  'pages.webClientSettings.topo.rtcIceLiveNatFail': 'NAT échoué',
};
