export default {
  'pages.servers.title': 'Gestion des serveurs',
  'pages.servers.exportConfig': 'Exporter la configuration',
  'pages.servers.refresh': 'Actualiser',
  'pages.servers.permissionDenied':
    "Vous n'avez pas la permission de consulter la gestion des serveurs.",
  'pages.servers.fetchFailed':
    'Impossible de récupérer les données du service. Les informations affichées peuvent être obsolètes.',
  'pages.servers.operationFailed':
    "L'opération a échoué. Vérifiez le statut et les journaux de l'instance cible.",
  'pages.servers.serviceInstance': 'Instance de service',
  'pages.servers.selectServiceInstance': 'Sélectionnez une instance de service',
  'pages.servers.unavailable': 'Indisponible',
  'pages.servers.unreachable': 'Inaccessible',
  'pages.servers.instanceNoLongerListed':
    "L'instance {label} n'est plus listée. Sélectionnez une autre instance ou attendez qu'elle se reconnecte. La cible de l'opération ne changera pas automatiquement.",
  'pages.servers.instanceUnreachable':
    "{label} est actuellement inaccessible ; le statut d'exécution ne peut pas être confirmé.",
  'pages.servers.restartRequested': 'Redémarrage demandé pour {label}.',
  'pages.servers.overviewHint':
    'Visualisez le service principal et tous les relais ensemble. Les actions de chaque carte ne ciblent que cette instance de service.',
  'pages.servers.serviceInstancesUnavailable':
    'Les instances de service ne sont pas disponibles. Vérifiez la connexion de gestion.',
  'pages.servers.version': 'Version',
  'pages.servers.uptimeSeconds': 'Durée de fonctionnement (secondes)',
  'pages.servers.relayAddress': 'Adresse du relais',
  'pages.servers.relaySessions': 'Sessions de relais',
  'pages.servers.image': 'Image',
  'pages.servers.restartCount': 'Nombre de redémarrages',
  'pages.servers.publicKey': 'Clé publique',
  'pages.servers.logs': 'Journaux',
  'pages.servers.configuration': 'Configuration',
  'pages.servers.restart': 'Redémarrer',
  'pages.servers.restartConfirm': 'Redémarrer {label} ?',
  'pages.servers.restartDescription':
    'Les connexions gérées par cette instance seront interrompues.',
  'pages.servers.tcpInfoHint':
    "Les informations TCP ci-dessous décrivent l'environnement exécutant le backend de la console.",
  'pages.servers.filterRelays': 'Filtrer les relais',
  'pages.servers.allRelays': 'Tous les relais',
  'pages.servers.sessionsHint':
    'Seules les sessions de relais hbbr sont affichées. La déconnexion cible le relais propriétaire de cette ligne. Les connexions directes utilisent le mécanisme de déconnexion par battement de cœur du client.',
  'pages.servers.relayNoLongerListed':
    "Le relais {filter} n'est plus listé. La cible du filtre a été conservée.",
  'pages.servers.primaryUnreachable':
    "Le service principal est inaccessible ; la liste complète des relais n'est pas disponible.",
  'pages.servers.noRelaysDiscovered':
    "Aucun relais interrogeable n'a été découvert, les sessions ne peuvent pas être listées. Vérifiez l'enregistrement hbbr et la connexion de gestion.",
  'pages.servers.sessionQueriesFailed':
    'Les requêtes de session ont échoué pour {relays}. Les résultats sont incomplets.',
  'pages.servers.relay': 'Relais',
  'pages.servers.reportedTargetId': 'ID cible signalé',
  'pages.servers.endpoints': 'Endpoints',
  'pages.servers.transport': 'Transport',
  'pages.servers.started': 'Démarré',
  'pages.servers.trafficBytes': 'Trafic (octets)',
  'pages.servers.action': 'Action',
  'pages.servers.closeSessionConfirm':
    'Fermer cette session de relais sur {name} ?',
  'pages.servers.sessionCloseRequested': 'Fermeture de session demandée.',
  'pages.servers.closing': 'Fermeture',
  'pages.servers.disconnect': 'Déconnecter',
  'pages.servers.unsavedChanges':
    "Il y a des modifications non enregistrées. Elles ne seront pas appliquées tant qu'elles ne sont pas enregistrées.",
  'pages.servers.configSavedRestartNeeded':
    "Configuration enregistrée ; {label} a encore besoin d'un redémarrage pour certains paramètres.",
  'pages.servers.dynamicSettingsHint':
    'Les paramètres dynamiques ne nécessitent pas de redémarrage après l\'enregistrement. Les champs marqués "Redémarrage requis" seront identifiés après l\'enregistrement.',
  'pages.servers.serviceOffline':
    'Service hors ligne. Les remplacements enregistrés sont affichés ; les champs non définis conservent les paramètres de déploiement.',
  'pages.servers.restartRequired': 'Redémarrage requis',
  'pages.servers.dynamicSetting': 'Paramètre dynamique',
  'pages.servers.secretFieldPlaceholder':
    'Conserver la valeur existante ou saisir un remplacement',
  'pages.servers.saveConfiguration': 'Enregistrer la configuration',
  'pages.servers.restartToApply': 'Redémarrer pour appliquer',
  'pages.servers.restartToApplyConfirm':
    'Redémarrer {label} pour appliquer les paramètres enregistrés ?',
  'pages.servers.configSavedRestart':
    'Configuration enregistrée pour {label} ; certains paramètres nécessitent un redémarrage.',
  'pages.servers.dynamicConfigSaved':
    "Configuration dynamique enregistrée pour {label} ; aucun redémarrage n'est requis.",
  'pages.servers.bansScope':
    "Portée : hbbs · {name} et tous les hbbr qu'il gère. L'enregistrement remplace l'ensemble complet des règles de bannissement.",
  'pages.servers.bansScopeDescription':
    "Les règles d'ID d'appareil bloquent l'enregistrement et les connexions ciblant cet ID. Les règles d'IP vérifient les deux extrémités du relais. Les connexions directes existantes ne peuvent pas être fermées par le serveur de relais.",
  'pages.servers.bansPrimaryChanged':
    'Le service principal a changé. Ces règles de bannissement appartiennent toujours au service principal précédent et ne peuvent pas être enregistrées vers la nouvelle cible. Actualisez et abandonnez le brouillon pour recharger.',
  'pages.servers.bansPending': 'En attente',
  'pages.servers.bansManagedByHbbs': 'Géré par hbbs',
  'pages.servers.bansApplied': 'Appliqué',
  'pages.servers.bansDistributionHint':
    'Les règles de bannissement sont distribuées par hbbs. Cette page ne confirme pas la synchronisation pour chaque relais individuel.',
  'pages.servers.bansUnsaved':
    'Les règles de bannissement ont des modifications non enregistrées.',
  'pages.servers.replaceBanRulesConfirm':
    "Remplacer l'ensemble complet des règles de bannissement ?",
  'pages.servers.replaceBanRulesContent':
    "Cet enregistrement affecte hbbs · {name} et tous les hbbr qu'il gère, plutôt qu'un seul relais.",
  'pages.servers.confirmSaveRules': 'Enregistrer les règles',
  'pages.servers.keepEditing': "Continuer l'édition",
  'pages.servers.discardTitle':
    'Abandonner les modifications non enregistrées ?',
  'pages.servers.discardContent':
    "Les modifications de {label} n'ont pas été enregistrées. Continuer les abandonnera.",
  'pages.servers.discardOk': 'Abandonner et continuer',
  'pages.servers.discardCancel': "Continuer l'édition",
  'pages.servers.globalBanRulesSaved':
    'Règles de bannissement globales enregistrées.',
  'pages.servers.someRulesPending':
    'Certaines règles sont encore en attente de synchronisation.',
  'pages.servers.deviceIdsLabel': "IDs d'appareil (un par ligne)",
  'pages.servers.ipAddressesLabel': 'Adresses IP (une par ligne)',
  'pages.servers.saveRules': 'Enregistrer les règles',
  'pages.servers.globalBanRules': 'règles de bannissement globales',
  'pages.servers.tabServices': 'Services',
  'pages.servers.tabRelaySessions': 'Sessions de relais',
  'pages.servers.tabLogs': 'Journaux',
  'pages.servers.tabConfiguration': 'Configuration',
  'pages.servers.tabBans': 'Bannissements',
  'pages.servers.export.title': 'Exporter la configuration du serveur',
  'pages.servers.export.description':
    'Remplissez les adresses du serveur que les clients doivent utiliser pour se connecter. La chaîne de configuration et le code QR générés peuvent être utilisés pour importer rapidement les paramètres dans les clients RustDesk.',
  'pages.servers.export.idServer': 'Serveur ID',
  'pages.servers.export.idServerPlaceholder': 'ex. myrustdesk.example.com',
  'pages.servers.export.relayServer': 'Serveur de relais',
  'pages.servers.export.relayServerPlaceholder': 'ex. myrustdesk.example.com',
  'pages.servers.export.apiServer': 'Serveur API',
  'pages.servers.export.apiServerPlaceholder':
    'ex. https://myrustdesk.example.com',
  'pages.servers.export.key': 'Clé',
  'pages.servers.export.keyPlaceholder': 'Clé publique du serveur',
  'pages.servers.export.configString': 'Chaîne de configuration',
  'pages.servers.export.pasteHint':
    'Dans le client RustDesk, allez dans Réseau → Serveur ID/Relais et cliquez sur le bouton coller pour importer.',
  'pages.servers.export.qrCode': 'Code QR',
  'pages.servers.export.qrCodeHint':
    'Les clients mobiles RustDesk peuvent scanner ce code QR depuis le bouton de scan dans la page des paramètres.',
};
