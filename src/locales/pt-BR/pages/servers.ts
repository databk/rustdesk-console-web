export default {
  'pages.servers.title': 'Gerenciamento de servidores',
  'pages.servers.exportConfig': 'Exportar configuração',
  'pages.servers.refresh': 'Atualizar',
  'pages.servers.permissionDenied':
    'Você não tem permissão para visualizar o gerenciamento de servidores.',
  'pages.servers.fetchFailed':
    'Não foi possível obter os dados do serviço. As informações exibidas podem estar desatualizadas.',
  'pages.servers.operationFailed':
    'A operação falhou. Verifique o status e os logs da instância de destino.',
  'pages.servers.serviceInstance': 'Instância de serviço',
  'pages.servers.selectServiceInstance': 'Selecione uma instância de serviço',
  'pages.servers.unavailable': 'Indisponível',
  'pages.servers.unreachable': 'Inacessível',
  'pages.servers.instanceNoLongerListed':
    'A instância {label} não está mais listada. Selecione outra instância ou aguarde a reconexão. O destino da operação não será alterado automaticamente.',
  'pages.servers.instanceUnreachable':
    '{label} está atualmente inacessível; o status de execução não pode ser confirmado.',
  'pages.servers.restartRequested': 'Reinício solicitado para {label}.',
  'pages.servers.overviewHint':
    'Visualize o serviço principal e todos os relés juntos. As ações de cada cartão afetam apenas essa instância de serviço.',
  'pages.servers.serviceInstancesUnavailable':
    'As instâncias de serviço não estão disponíveis. Verifique a conexão de gerenciamento.',
  'pages.servers.version': 'Versão',
  'pages.servers.uptimeSeconds': 'Tempo de atividade (segundos)',
  'pages.servers.relayAddress': 'Endereço do relé',
  'pages.servers.relaySessions': 'Sessões de relé',
  'pages.servers.image': 'Imagem',
  'pages.servers.restartCount': 'Número de reinícios',
  'pages.servers.publicKey': 'Chave pública',
  'pages.servers.logs': 'Logs',
  'pages.servers.configuration': 'Configuração',
  'pages.servers.restart': 'Reiniciar',
  'pages.servers.restartConfirm': 'Reiniciar {label}?',
  'pages.servers.restartDescription':
    'As conexões gerenciadas por esta instância serão interrompidas.',
  'pages.servers.tcpInfoHint':
    'As informações TCP abaixo descrevem o ambiente que executa o backend do console.',
  'pages.servers.filterRelays': 'Filtrar relés',
  'pages.servers.allRelays': 'Todos os relés',
  'pages.servers.sessionsHint':
    'Apenas sessões de relé hbbr são exibidas. A desconexão afeta o relé proprietário daquela linha. Conexões diretas usam o mecanismo de desconexão por heartbeat do cliente.',
  'pages.servers.relayNoLongerListed':
    'O relé {filter} não está mais listado. O destino do filtro foi preservado.',
  'pages.servers.primaryUnreachable':
    'O serviço principal está inacessível; a lista completa de relés não está disponível.',
  'pages.servers.noRelaysDiscovered':
    'Nenhum relé consultável foi descoberto, então as sessões não podem ser listadas. Verifique o registro do hbbr e a conexão de gerenciamento.',
  'pages.servers.sessionQueriesFailed':
    'As consultas de sessão falharam para {relays}. Os resultados estão incompletos.',
  'pages.servers.relay': 'Relé',
  'pages.servers.reportedTargetId': 'ID de destino reportado',
  'pages.servers.endpoints': 'Endpoints',
  'pages.servers.transport': 'Transporte',
  'pages.servers.started': 'Início',
  'pages.servers.trafficBytes': 'Tráfego (bytes)',
  'pages.servers.action': 'Ação',
  'pages.servers.closeSessionConfirm': 'Fechar esta sessão de relé em {name}?',
  'pages.servers.sessionCloseRequested': 'Fechamento de sessão solicitado.',
  'pages.servers.closing': 'Fechando',
  'pages.servers.disconnect': 'Desconectar',
  'pages.servers.unsavedChanges':
    'Há alterações não salvas. Elas não serão aplicadas até que sejam salvas.',
  'pages.servers.configSavedRestartNeeded':
    'Configuração salva; {label} ainda precisa de um reinício para algumas configurações.',
  'pages.servers.dynamicSettingsHint':
    'Configurações dinâmicas não exigem reinício após salvar. Campos marcados como "Reinício necessário" serão identificados após salvar.',
  'pages.servers.serviceOffline':
    'Serviço offline. As substituições salvas são exibidas; campos não definidos mantêm os parâmetros de implantação.',
  'pages.servers.restartRequired': 'Reinício necessário',
  'pages.servers.dynamicSetting': 'Configuração dinâmica',
  'pages.servers.secretFieldPlaceholder':
    'Manter o valor existente ou inserir um substituto',
  'pages.servers.saveConfiguration': 'Salvar configuração',
  'pages.servers.restartToApply': 'Reiniciar para aplicar',
  'pages.servers.restartToApplyConfirm':
    'Reiniciar {label} para aplicar as configurações salvas?',
  'pages.servers.configSavedRestart':
    'Configuração salva para {label}; algumas configurações exigem reinício.',
  'pages.servers.dynamicConfigSaved':
    'Configuração dinâmica salva para {label}; nenhum reinício é necessário.',
  'pages.servers.bansScope':
    'Escopo: hbbs · {name} e todos os hbbr que ele gerencia. Salvar substitui o conjunto completo de regras de banimento.',
  'pages.servers.bansScopeDescription':
    'Regras de ID de dispositivo bloqueiam registro e conexões direcionadas a esse ID. Regras de IP verificam ambos os endpoints do relé. Conexões diretas existentes não podem ser fechadas pelo servidor de relé.',
  'pages.servers.bansPrimaryChanged':
    'O serviço principal mudou. Estas regras de banimento ainda pertencem ao serviço principal anterior e não podem ser salvas no novo destino. Atualize e descarte o rascunho para recarregar.',
  'pages.servers.bansPending': 'Pendente',
  'pages.servers.bansManagedByHbbs': 'Gerenciado por hbbs',
  'pages.servers.bansApplied': 'Aplicado',
  'pages.servers.bansDistributionHint':
    'As regras de banimento são distribuídas pelo hbbs. Esta página não confirma a sincronização para cada relé individual.',
  'pages.servers.bansUnsaved':
    'As regras de banimento têm alterações não salvas.',
  'pages.servers.replaceBanRulesConfirm':
    'Substituir o conjunto completo de regras de banimento?',
  'pages.servers.replaceBanRulesContent':
    'Este salvamento afeta hbbs · {name} e todos os hbbr que ele gerencia, em vez de um único relé.',
  'pages.servers.confirmSaveRules': 'Salvar regras',
  'pages.servers.keepEditing': 'Continuar editando',
  'pages.servers.discardTitle': 'Descartar as alterações não salvas?',
  'pages.servers.discardContent':
    'As alterações em {label} não foram salvas. Continuar as descartará.',
  'pages.servers.discardOk': 'Descartar e continuar',
  'pages.servers.discardCancel': 'Continuar editando',
  'pages.servers.globalBanRulesSaved': 'Regras de banimento globais salvas.',
  'pages.servers.someRulesPending':
    'Algumas regras ainda estão aguardando sincronização.',
  'pages.servers.deviceIdsLabel': 'IDs de dispositivo (um por linha)',
  'pages.servers.ipAddressesLabel': 'Endereços IP (um por linha)',
  'pages.servers.saveRules': 'Salvar regras',
  'pages.servers.globalBanRules': 'regras de banimento globais',
  'pages.servers.tabServices': 'Serviços',
  'pages.servers.tabRelaySessions': 'Sessões de relé',
  'pages.servers.tabLogs': 'Logs',
  'pages.servers.tabConfiguration': 'Configuração',
  'pages.servers.tabBans': 'Banimentos',
  'pages.servers.export.title': 'Exportar configuração do servidor',
  'pages.servers.export.description':
    'Preencha os endereços do servidor que os clientes precisam para se conectar. A string de configuração e o código QR gerados podem ser usados para importar rapidamente as configurações nos clientes RustDesk.',
  'pages.servers.export.idServer': 'Servidor ID',
  'pages.servers.export.idServerPlaceholder': 'ex. myrustdesk.example.com',
  'pages.servers.export.relayServer': 'Servidor de relé',
  'pages.servers.export.relayServerPlaceholder': 'ex. myrustdesk.example.com',
  'pages.servers.export.apiServer': 'Servidor API',
  'pages.servers.export.apiServerPlaceholder':
    'ex. https://myrustdesk.example.com',
  'pages.servers.export.key': 'Chave',
  'pages.servers.export.keyPlaceholder': 'Chave pública do servidor',
  'pages.servers.export.configString': 'String de configuração',
  'pages.servers.export.pasteHint':
    'No cliente RustDesk, vá para Rede → Servidor ID/Relé e clique no botão colar para importar.',
  'pages.servers.export.qrCode': 'Código QR',
  'pages.servers.export.qrCodeHint':
    'Clientes móveis do RustDesk podem escanear este código QR a partir do botão de scan na página de configurações.',
};
