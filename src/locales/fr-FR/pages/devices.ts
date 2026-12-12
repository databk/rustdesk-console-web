export default {
  'pages.devices.list': 'Liste des appareils',
  'pages.devices.os': "Système d'exploitation",
  'pages.devices.status': 'Statut',
  'pages.devices.user': 'Utilisateur',
  'pages.devices.deviceGroup': 'Groupe',
  'pages.devices.note': 'Note',
  'pages.devices.online': 'En ligne',
  'pages.devices.offline': 'Hors ligne',
  'pages.devices.days': 'jours',
  'pages.devices.hours': 'heures',
  'pages.devices.minutes': 'minutes',
  'pages.devices.justNow': "à l'instant",
  'pages.devices.enable': 'Activer',
  'pages.devices.disable': 'Désactiver',
  'pages.devices.enableSuccess': 'Appareil activé',
  'pages.devices.enableFailed': "Échec de l'activation de l'appareil",
  'pages.devices.disableSuccess': 'Appareil désactivé',
  'pages.devices.disableFailed': "Échec de la désactivation de l'appareil",
  'pages.devices.deleteSuccess': 'Appareil supprimé',
  'pages.devices.deleteFailed': "Échec de la suppression de l'appareil",
  'pages.devices.deleteConfirm':
    'Êtes-vous sûr de vouloir supprimer cet appareil ?',
  'pages.devices.deletePartialWarning':
    "Appareil supprimé, mais le blocage ou la libération de l'ID côté serveur n'a pas été entièrement appliqué. Consultez « Appareils supprimés » pour plus de détails.",
  'pages.devices.deletePartialWarningNoAccess':
    "Appareil supprimé, mais le blocage ou la libération de l'ID côté serveur n'a pas été entièrement appliqué. Contactez un administrateur disposant de l'autorisation globale de suppression d'appareils.",
  'pages.devices.deviceInfo': 'nom_utilisateur@nom_appareil',
  'pages.devices.strategyInfo': 'Informations sur la stratégie',
  'pages.devices.device': 'Appareil',
  'pages.devices.strategy': 'Stratégie',
  'pages.devices.info': 'Infos',
  'pages.devices.statusNormal': 'Normal',
  'pages.devices.statusDisabled': 'Désactivé',
  'pages.devices.onlineStatus': 'Statut en ligne',
  'pages.devices.deviceGroupSearchTip': "Filtrer par nom de groupe d'appareils",
  'pages.devices.remove': 'Retirer',
  'pages.devices.removeFromGroupSuccess': 'Appareil retiré du groupe',
  'pages.devices.removeFromGroupFailed':
    "Échec du retrait de l'appareil du groupe",
  'pages.devices.removeFromGroupConfirm':
    'Êtes-vous sûr de vouloir retirer cet appareil du groupe ?',
  'pages.devices.batchRemove': 'Retirer en lot',
  'pages.devices.batchRemoveFromGroupSuccess':
    '{count} appareil(s) retiré(s) du groupe avec succès',
  'pages.devices.batchRemoveFromGroupFailed':
    'Échec du retrait des appareils du groupe',
  'pages.devices.batchRemoveFromGroupConfirm':
    'Êtes-vous sûr de vouloir retirer les appareils sélectionnés du groupe ?',
  'pages.devices.batchEnable': 'Activer en lot',
  'pages.devices.batchDisable': 'Désactiver en lot',
  'pages.devices.batchEnableConfirm':
    'Êtes-vous sûr de vouloir activer les appareils sélectionnés ?',
  'pages.devices.batchDisableConfirm':
    'Êtes-vous sûr de vouloir désactiver les appareils sélectionnés ?',
  'pages.devices.batchEnableSuccess':
    '{count} appareil(s) activé(s) avec succès',
  'pages.devices.batchEnableFailed': "Échec de l'activation des appareils",
  'pages.devices.batchEnablePartialFailed':
    '{success} appareil(s) activé(s) avec succès, {failed} échec(s)',
  'pages.devices.batchDisableSuccess':
    '{count} appareil(s) désactivé(s) avec succès',
  'pages.devices.batchDisableFailed': 'Échec de la désactivation des appareils',
  'pages.devices.batchDisablePartialFailed':
    '{success} appareil(s) désactivé(s) avec succès, {failed} échec(s)',
  'pages.devices.edit': "Modifier l'appareil",
  'pages.devices.updateSuccess': 'Appareil mis à jour',
  'pages.devices.updateFailed': "Échec de la mise à jour de l'appareil",
  'pages.devices.selectUser': "Sélectionner l'utilisateur",
  'pages.devices.selectDeviceGroup': "Sélectionner le groupe d'appareils",
  'pages.devices.selectStrategy': 'Sélectionner la stratégie',
  'pages.devices.connect': 'Connecter',
  'pages.devices.connectRemoteDesktop': 'Bureau distant',
  'pages.devices.connectFileTransfer': 'Transfert de fichiers',
  'pages.devices.connectViewCamera': 'Voir la caméra',
  'pages.devices.connectPortForward': 'Transfert de port',
  'pages.devices.connectRdp': 'RDP',
  'pages.devices.connectTerminal': 'Terminal',
  'pages.devices.connectTerminalAdmin': 'Terminal (Admin)',
  'pages.devices.searchIdPlaceholder': 'Rechercher par ID de périphérique',
  'pages.devices.searchUserPlaceholder': "Rechercher par nom d'utilisateur",
  'pages.devices.searchOsPlaceholder': 'Rechercher par OS',
  'pages.devices.searchDeviceGroupPlaceholder':
    'Rechercher par nom de groupe de périphériques',
  'pages.devices.searchDeviceNamePlaceholder':
    'Rechercher par nom de périphérique',
  'pages.devices.exportCsv': 'Exporter CSV',
  'pages.devices.exportCsvSuccess': '{count} périphérique(s) exporté(s) en CSV',
  'pages.devices.exportCsvFailed': "Échec de l'export CSV",
  'pages.devices.presenceAnomalyTitle':
    '{count} appareil(s) présentent une présence incohérente',
  'pages.devices.presenceAnomalyHint':
    "hbbs et le battement de cœur Console sont deux sources distinctes. Vérifiez l'adresse du serveur API du client et la connectivité entre le client, hbbs et la Console.",
  'pages.devices.presence.hbbsOnlineConsoleOffline':
    'Enregistré sur hbbs mais sans battement de cœur Console',
  'pages.devices.presence.consoleOnlineHbbsOffline':
    "A atteint l'API Console mais n'est pas enregistré sur hbbs",
  'pages.devices.presence.hbbsOnly':
    "En ligne sur hbbs mais absent de l'inventaire Console",
  'pages.devices.presence.hbbsOnlyTombstoned':
    "{count} d'entre eux ont été supprimés dans la Console ; restaurez-les depuis « Appareils supprimés » s'ils doivent revenir.",
  'pages.devices.presence.hbbsOnlyTombstonedNoAccess':
    "{count} d'entre eux ont été supprimés dans la Console ; contactez un administrateur disposant de l'autorisation globale de suppression d'appareils pour les restaurer.",
  'pages.devices.id': "ID de l'appareil",
  'pages.devices.deletedDevices': 'Appareils supprimés',
  'pages.devices.deletedDevicesHint':
    "Les appareils supprimés ne s'enregistrent plus. Restaurer un appareil supprime sa pierre tombale et lève le blocage du protocole, afin que le prochain battement de cœur puisse l'enregistrer à nouveau.",
  'pages.devices.deletedDevicesLoadFailed':
    'Échec du chargement des appareils supprimés',
  'pages.devices.noDeletedDevices': 'Aucun appareil supprimé',
  'pages.devices.banned': 'Bloqué',
  'pages.devices.releaseStatus': "Libération de l'ID",
  'pages.devices.releaseNotRequested': 'Non demandée',
  'pages.devices.idReleased': 'Libéré',
  'pages.devices.idNotReleased': 'En attente',
  'pages.devices.deletedBy': 'Supprimé par',
  'pages.devices.deletedAt': 'Supprimé le',
  'pages.devices.restore': 'Restaurer',
  'pages.devices.restoreConfirm':
    'Restaurer cet appareil ? Il pourra à nouveau s’enregistrer.',
  'pages.devices.restoreSuccess':
    'Appareil restauré ; il peut s’enregistrer à nouveau',
  'pages.devices.restoreFailed': "Échec de la restauration de l'appareil",
};
