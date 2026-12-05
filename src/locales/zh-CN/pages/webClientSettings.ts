export default {
  'pages.webClientSettings.title': '网页客户端',
  'pages.webClientSettings.description':
    '配置控制台网关对外提供的浏览器远控客户端',
  'pages.webClientSettings.enabled': '启用网页客户端',
  'pages.webClientSettings.enableShort': '启用',
  'pages.webClientSettings.enabledHelp': '启用后，下方配置必须完整且有效',
  'pages.webClientSettings.unsaved': '未保存',
  'pages.webClientSettings.probeButton': '测试连通性',
  'pages.webClientSettings.allowedOrigin': '允许的来源（Origin）',
  'pages.webClientSettings.allowedOriginList': '允许的来源列表（Origin）',
  'pages.webClientSettings.allowedOriginRequired': '请输入允许的来源',
  'pages.webClientSettings.allowedOriginInvalid':
    '须为 https:// 或本机 http://localhost / 127.0.0.1 来源',
  'pages.webClientSettings.allowedOriginHelp':
    '允许打开网页客户端的浏览器来源，留空自动继承常规设置中的站点前端地址',
  'pages.webClientSettings.originAddInvalid':
    '格式不支持：须为 https:// 或本机 http://localhost / 127.0.0.1（非默认端口请带上端口号，不要带路径）。',
  'pages.webClientSettings.idServerUrl': 'ID 服务器（hbbs）',
  'pages.webClientSettings.idServerUrlRequired': '请输入 ID 服务器地址',
  'pages.webClientSettings.idServerUrlInvalid': '必须是 ws:// 或 wss:// 地址',
  'pages.webClientSettings.idServerUrlHelp':
    'Console 后端连接 hbbs 的 WebSocket 地址，例如 ws://hbbs:21118',
  'pages.webClientSettings.relayServerUrl': '中继服务器（hbbr）',
  'pages.webClientSettings.relayServerUrlRequired': '请输入中继服务器地址',
  'pages.webClientSettings.relayServerUrlInvalid':
    '必须是 ws:// 或 wss:// 地址',
  'pages.webClientSettings.relayServerUrlHelp':
    'Console 后端连接 hbbr 的 WebSocket 地址，例如 ws://hbbr:21119',
  'pages.webClientSettings.serverPublicKey': '服务器公钥（id_ed25519.pub）',
  'pages.webClientSettings.serverPublicKeyRequired': '请输入服务器公钥',
  'pages.webClientSettings.serverPublicKeyInvalid':
    '必须是 32 字节标准 Base64 Ed25519 公钥（与 hbbs/hbbr 密钥对一致）',
  'pages.webClientSettings.serverPublicKeyHelp':
    'hbbs/hbbr 生成的 32 字节 Base64 公钥（id_ed25519.pub 文件内容）',
  'pages.webClientSettings.upstreamTitle': '内部上游端点（可选）',
  'pages.webClientSettings.upstreamHelp':
    '已与上方服务器地址合并，直接填写 ws:// 或 wss:// 即可。',
  'pages.webClientSettings.iceTitle': 'WebRTC ICE 服务器（可选）',
  'pages.webClientSettings.iceServers': 'ICE 服务器',
  'pages.webClientSettings.iceServersHelp':
    '用于浏览器 WebRTC P2P 打洞的 STUN/TURN 服务器列表。',
  'pages.webClientSettings.idUpstreamUrl': 'ID 上游地址',
  'pages.webClientSettings.idUpstreamUrlInvalid': '必须是 ws:// 或 wss:// 地址',
  'pages.webClientSettings.relayUpstreamUrl': '中继上游地址',
  'pages.webClientSettings.relayUpstreamUrlInvalid':
    '必须是 ws:// 或 wss:// 地址',
  'pages.webClientSettings.saveSuccess': '网页客户端配置已保存并立即生效',
  'pages.webClientSettings.saveFailed': '网页客户端配置保存失败',
  'pages.webClientSettings.saveIncomplete': '无法保存，请修正：{fields}',
  'pages.webClientSettings.loadFailed': '加载网页客户端配置失败',
  'pages.webClientSettings.createdAt': '创建时间',
  'pages.webClientSettings.updatedAt': '更新时间',
  'pages.webClientSettings.validation.idServerUrl': 'ID 服务器地址无效',
  'pages.webClientSettings.validation.relayServerUrl': '中继服务器地址无效',
  'pages.webClientSettings.validation.serverPublicKey': '服务器公钥无效',
  'pages.webClientSettings.validation.allowedOrigin': '允许的来源无效',
  'pages.webClientSettings.validation.idUpstreamUrl': 'ID 上游地址无效',
  'pages.webClientSettings.validation.relayUpstreamUrl': '中继上游地址无效',

  // Overall status
  'pages.webClientSettings.overall.ready': '全链路可连',
  'pages.webClientSettings.overall.error': '主链路异常',
  'pages.webClientSettings.overall.probing': '正在探测…',
  'pages.webClientSettings.overall.deviceNotReady': '设备未就绪',
  'pages.webClientSettings.overall.incomplete': '待完善',
  'pages.webClientSettings.overall.disabled': '未启用',

  // Tabs
  'pages.webClientSettings.tab.relay': '受控中继方案',
  'pages.webClientSettings.tab.defaultTag': '默认',
  'pages.webClientSettings.tab.webrtc': 'WebRTC P2P 加速',
  'pages.webClientSettings.tab.plannedTag': '阶段 3 规划',
  'pages.webClientSettings.tab.enabledTag': '已开启',
  'pages.webClientSettings.tab.disabledTag': '未开启',

  // Topology canvas
  'pages.webClientSettings.topo.tip': '点击节点或状态标签定位对应配置',
  'pages.webClientSettings.topo.observeDevice': '观察设备',
  'pages.webClientSettings.topo.noDeviceSelected': '仅看全局链路',
  'pages.webClientSettings.topo.lastChecked': '最近探测 {time}',
  'pages.webClientSettings.topo.neverChecked': '尚未探测',
  'pages.webClientSettings.topo.browser': '浏览器入口',
  'pages.webClientSettings.topo.console': 'Console 网关',
  'pages.webClientSettings.topo.consoleLocal': '已启用 · 自动识别',
  'pages.webClientSettings.topo.consoleOn': '已启用 · 已鉴权',
  'pages.webClientSettings.topo.consoleOff': '已停用',
  'pages.webClientSettings.topo.switchOn': '已开启',
  'pages.webClientSettings.topo.switchOff': '已关闭',
  'pages.webClientSettings.status.connectedShort': '已通 {ms}ms',
  'pages.webClientSettings.status.pendingShort': '待探测',
  'pages.webClientSettings.topo.hbbs': 'hbbs · ID 与公钥',
  'pages.webClientSettings.topo.hbbr': 'hbbr · 中继',
  'pages.webClientSettings.topo.keyOk': '公钥 ✓',
  'pages.webClientSettings.topo.keyInvalid': '公钥无效',
  'pages.webClientSettings.topo.keyMissing': '缺公钥',
  'pages.webClientSettings.topo.peerDefault': '被控端',
  'pages.webClientSettings.topo.peerGlobalReady': '链路已就绪',
  'pages.webClientSettings.topo.peerWaiting': '待配置完成',
  'pages.webClientSettings.topo.peerAllReady': '{passed}/{total} 全部就绪',
  'pages.webClientSettings.topo.rtcBrowser': '浏览器',
  'pages.webClientSettings.topo.rtcBrowserSub': '发起 WebRTC 直连',
  'pages.webClientSettings.topo.rtcConsole': 'Console 鉴权',
  'pages.webClientSettings.topo.rtcConsoleSub': '仅校验与转发信令',
  'pages.webClientSettings.topo.rtcHbbs': 'hbbs · 信令搭桥',
  'pages.webClientSettings.topo.rtcHbbsSub': '交换 SDP 与 ICE 候选',
  'pages.webClientSettings.topo.rtcIceSub': '公网 NAT 探测与打洞',
  'pages.webClientSettings.topo.rtcIceInvalid': '地址格式无效',
  'pages.webClientSettings.topo.rtcIceOff': '已关闭',
  'pages.webClientSettings.topo.rtcIcePlanned': '阶段 3 规划',
  'pages.webClientSettings.topo.signaling': '信令',
  'pages.webClientSettings.topo.p2pRailDisabled':
    'WebRTC P2P 已关闭 · 所有会话保持受控中继',
  'pages.webClientSettings.topo.p2pRail':
    'WebRTC P2P 已就绪 · 直连超时自动回退 hbbr',
  'pages.webClientSettings.topo.p2pRailFallback':
    '当前观察设备不支持或未就绪 · 将自动回退 hbbr 中继',
  'pages.webClientSettings.topo.p2pRailPlanned':
    'WebRTC P2P 直连（阶段 3 规划）',
  'pages.webClientSettings.topo.p2pRailPending':
    'WebRTC P2P 已开启 · 待探测信令链路',
  'pages.webClientSettings.topo.p2pRailBlockedSignal':
    'WebRTC P2P 受阻 · 网关或 hbbs 信令未通',
  'pages.webClientSettings.topo.p2pRailBlockedIce':
    'WebRTC P2P 受阻 · STUN / TURN 地址格式无效',
  'pages.webClientSettings.topo.p2pRailBlockedPeer':
    'WebRTC P2P 受阻 · 被控端或权限未就绪',

  // Short status strings
  'pages.webClientSettings.status.connectedMs': '已通 {ms}ms',
  'pages.webClientSettings.status.probingShort': '探测中',
  'pages.webClientSettings.status.unreachableShort': '不可达',
  'pages.webClientSettings.status.proxyErrorShort': '反代异常',
  'pages.webClientSettings.status.unset': '未填写',

  // Sections
  'pages.webClientSettings.section.entry': '访问入口与来源',
  'pages.webClientSettings.section.entryDesc': '允许接入网关的浏览器网址列表。',
  'pages.webClientSettings.section.proxy': '反向代理通路',
  'pages.webClientSettings.section.proxyDesc': '检查外层反代是否放行长连接。',
  'pages.webClientSettings.section.servers': 'RustDesk 服务端',
  'pages.webClientSettings.section.serversDesc': '后端代连，不暴露给浏览器。',
  'pages.webClientSettings.section.access': '权限与被控端',
  'pages.webClientSettings.section.accessDesc':
    '检测当前账号与指定设备的连通条件。',

  // Origin list
  'pages.webClientSettings.origin.insecureHttp': '明文 HTTP 受限',
  'pages.webClientSettings.origin.unconfigured': '未配置来源',
  'pages.webClientSettings.origin.currentNotListed': '当前网址未在列表',
  'pages.webClientSettings.origin.inherited': '已继承站点地址',
  'pages.webClientSettings.origin.countAllowed': '已允许 {count} 个来源',
  'pages.webClientSettings.origin.emptyList':
    '尚未设置允许来源，请先在下方添加或前往常规设置配置前端地址。',
  'pages.webClientSettings.origin.goGeneral': '去常规设置 ›',
  'pages.webClientSettings.origin.tagInherited': '站点默认',
  'pages.webClientSettings.origin.tagSite': '站点地址',
  'pages.webClientSettings.origin.tagLoopback': '本机调试',
  'pages.webClientSettings.origin.tagCustom': '自定义',
  'pages.webClientSettings.origin.tagCurrent': '当前访问',
  'pages.webClientSettings.origin.remove': '移除',
  'pages.webClientSettings.origin.inputPlaceholder':
    '输入来源，例如 https://rd.example.com 或 http://localhost:21114',
  'pages.webClientSettings.origin.addBtn': '+ 添加来源',
  'pages.webClientSettings.origin.siteDefaultShort': '站点默认',
  'pages.webClientSettings.origin.currentShort': '当前网址',
  'pages.webClientSettings.origin.resetInherit': '恢复仅继承站点默认',

  // Reverse proxy
  'pages.webClientSettings.proxy.probing':
    '正在通过浏览器探测 /api/web-client/socket 握手…',
  'pages.webClientSettings.proxy.insecureHttp':
    '非本机明文 HTTP 会被浏览器禁用视频解码，请改用 HTTPS 或本机 localhost。',
  'pages.webClientSettings.proxy.ok':
    '反代已正确放行 WebSocket 长连接（{ms}ms）',
  'pages.webClientSettings.proxy.rejected':
    '网关拒绝了本次探针握手，请确认反代正确透传 Origin 请求头。',
  'pages.webClientSettings.proxy.timeout':
    '浏览器探测 /api/web-client/socket 超时，请检查反代网络。',
  'pages.webClientSettings.proxy.upgradeFailed':
    '外层反代未放行 WebSocket Upgrade，请展开下方 Nginx 片段核对。',
  'pages.webClientSettings.proxy.idle':
    '点击顶部「测试连通性」即可用浏览器真实探测外层反代。',
  'pages.webClientSettings.proxy.showNginx': '查看最小 Nginx 反向代理片段',
  'pages.webClientSettings.proxy.hideNginx': '收起 Nginx 反向代理片段',
  'pages.webClientSettings.proxy.copy': '复制配置',
  'pages.webClientSettings.proxy.copied': '已复制',

  // Server mode & fields
  'pages.webClientSettings.servers.modeLocal': '本服务器自带',
  'pages.webClientSettings.servers.detectedDocker': 'Docker 同网',
  'pages.webClientSettings.servers.detectedLoopback': '本机 127.0.0.1',
  'pages.webClientSettings.servers.notDetected': '未检测到',
  'pages.webClientSettings.servers.localSubAuto':
    '已自动识别本机服务与公钥，无需手填。',
  'pages.webClientSettings.servers.localSubKeyNeeded':
    '已识别本机服务，只需补填一次公钥。',
  'pages.webClientSettings.servers.localSubNone':
    '本机未发现运行中的 hbbs / hbbr。',
  'pages.webClientSettings.servers.modeExternal': '其它服务器',
  'pages.webClientSettings.servers.externalTag': '独立部署',
  'pages.webClientSettings.servers.externalSub':
    '手动指定外部 hbbs / hbbr 与公钥。',
  'pages.webClientSettings.servers.editKey': '修改公钥',
  'pages.webClientSettings.servers.keyAutoRead': '已自动读取',
  'pages.webClientSettings.servers.keyValid': '32 字节有效',
  'pages.webClientSettings.servers.keyInvalidShort': '格式无效',
  'pages.webClientSettings.servers.keyPasteNeeded': '需手动补填',
  'pages.webClientSettings.servers.keyPlaceholder':
    '粘贴 id_ed25519.pub（32 字节 Base64）',
  'pages.webClientSettings.servers.keyChangedNotice':
    '本机自动发现到不同的服务端公钥（{discovered}），当前仍保留已接受的公钥（{current}），如需替换请手动确认。',
  'pages.webClientSettings.servers.adoptDiscoveredKey': '采用新发现的公钥',

  // Probe errors
  'pages.webClientSettings.probeError.invalidUrl':
    '地址格式错误，需以 ws:// 或 wss:// 开头',
  'pages.webClientSettings.probeError.dns':
    'DNS 解析失败，请检查主机名或是否在同一 Docker 网络',
  'pages.webClientSettings.probeError.refused':
    '连接被拒绝，请确认服务已启动且监听对应端口',
  'pages.webClientSettings.probeError.timeout':
    '连接超时，请检查防火墙或路由是否可达',
  'pages.webClientSettings.probeError.tls': 'TLS 证书校验失败',
  'pages.webClientSettings.probeError.httpRejected':
    '目标返回 HTTP {status}（非 WebSocket 101）',
  'pages.webClientSettings.probeError.upstream': 'WebSocket 握手失败',

  // Access & target device diagnostics
  'pages.webClientSettings.access.currentAccount': '当前账号权限（{name}）',
  'pages.webClientSettings.access.remoteOk': '网页远控：已具备',
  'pages.webClientSettings.access.remoteMissing': '网页远控：未开通',
  'pages.webClientSettings.access.fileOk': '文件传输：已具备',
  'pages.webClientSettings.access.fileMissing': '文件传输：未开通',
  'pages.webClientSettings.access.missingCanManage':
    '当前账号尚未开通网页远控权限，无法发起远程连接。',
  'pages.webClientSettings.access.missingAskAdmin':
    '当前账号未开通网页远控权限，请联系系统管理员为您申请授权。',
  'pages.webClientSettings.access.goRoles': '前往角色管理修改 ›',
  'pages.webClientSettings.access.deviceCheck': '被控端状态检测',
  'pages.webClientSettings.access.selectDevice': '选择要观察检测的设备',
  'pages.webClientSettings.access.deviceReadyCount':
    '可连接 ({passed}/{total})',
  'pages.webClientSettings.access.deviceBlockedCount':
    '不可连 ({passed}/{total})',
  'pages.webClientSettings.access.noDevicesHint':
    '在上方选择一台已登记设备，即可逐项检测其 4 个连通条件。',

  'pages.webClientSettings.deviceCheck.label.access': '账号控制权',
  'pages.webClientSettings.deviceCheck.label.status': '设备状态',
  'pages.webClientSettings.deviceCheck.label.heartbeat': 'Console 心跳',
  'pages.webClientSettings.deviceCheck.label.hbbs': 'hbbs 注册',
  'pages.webClientSettings.deviceCheck.authorized': '有权控制',
  'pages.webClientSettings.deviceCheck.unverified': '待探测核验',
  'pages.webClientSettings.deviceCheck.noConnectPerm': '无远控权限',
  'pages.webClientSettings.deviceCheck.noDeviceScope': '无此设备权限',
  'pages.webClientSettings.deviceCheck.statusActive': '已激活',
  'pages.webClientSettings.deviceCheck.statusDisabled': '已禁用',
  'pages.webClientSettings.deviceCheck.statusDuplicate': 'ID 重号冲突',
  'pages.webClientSettings.deviceCheck.statusNotFound': '设备不存在',
  'pages.webClientSettings.deviceCheck.consoleOnline': '心跳在线',
  'pages.webClientSettings.deviceCheck.consoleOffline': '已离线',
  'pages.webClientSettings.deviceCheck.hbbsOnline': '已注册在线',
  'pages.webClientSettings.deviceCheck.hbbsOffline': 'hbbs 未上线',
  'pages.webClientSettings.deviceCheck.hbbsBanned': '已被封禁',
  'pages.webClientSettings.deviceCheck.hbbsUnavailable': '未对接监测',
  'pages.webClientSettings.deviceCheck.hbbsMismatched':
    '目标 hbbs 与受管实例不同，无法确认',

  // WebRTC tab
  'pages.webClientSettings.rtc.policyTitle': 'WebRTC 直连策略',
  'pages.webClientSettings.rtc.policyDesc': '优先 P2P 直连，失败自动回退中继。',
  'pages.webClientSettings.rtc.toggleLabel': '允许浏览器尝试 WebRTC P2P 直连',
  'pages.webClientSettings.rtc.toggleDesc':
    '打洞成功即直连画面；2.5 秒失败自动无缝回退 hbbr 中继。',
  'pages.webClientSettings.rtc.iceTitle': 'STUN / TURN 服务器',
  'pages.webClientSettings.rtc.iceDesc': '协助双方探测公网地址并完成打洞。',
  'pages.webClientSettings.rtc.iceField': 'ICE 服务器列表（选填）',
  'pages.webClientSettings.rtc.stage3Persist': '全站持久化生效',
  'pages.webClientSettings.rtc.siteWideDefault': '全站生效 · 内置公共 STUN',
  'pages.webClientSettings.rtc.siteWideCustom': '全站生效 · {count} 条自定义',
  'pages.webClientSettings.rtc.iceInvalid': 'ICE 格式无效',
  'pages.webClientSettings.rtc.iceTooLong': '超过 {max} 字符',
  'pages.webClientSettings.rtc.iceTooMany': '超过 {max} 条上限',
  'pages.webClientSettings.rtc.boundaryNote':
    'P2P 直连流量不经过 Console：标准浏览器每 15 秒轮询撤权并协作断开，但服务端无法在网络层强切被修改的客户端。若需撤权/踢线后由服务端强制切断远控，请保持 WebRTC 关闭。TURN 凭据仅在开启时向有权限浏览器下发。',
  'pages.webClientSettings.validation.iceServers':
    'ICE 服务器列表格式无效（仅允许 stun:/turn:/turns:，TURN 须含用户名与凭据）',
  'pages.webClientSettings.validation.iceServersTooLong':
    'ICE 服务器列表不能超过 {max} 个字符',
  'pages.webClientSettings.validation.iceServersTooMany':
    'ICE 服务器列表最多配置 {max} 条',
  'pages.webClientSettings.rtc.icePlaceholder':
    '留空默认用内置公共 STUN；填写后会替换默认列表（如需保留 STUN 请一并填写，例如 turn:turn.example.com:3478 user pass）',
  'pages.webClientSettings.rtc.deviceTitle': '当前观察设备检测',
  'pages.webClientSettings.rtc.deviceDesc': '检查目标设备版本是否支持直连。',
  'pages.webClientSettings.rtc.versionReq': '客户端版本要求',
  'pages.webClientSettings.rtc.supportedShort': '支持直连',
  'pages.webClientSettings.rtc.fallbackShort': '回退中继',
  'pages.webClientSettings.rtc.expectedRoute': '预计传输路线',
  'pages.webClientSettings.rtc.routeP2p': '优先 P2P 直连（可回退）',
  'pages.webClientSettings.rtc.routeRelay': '自动保持受控中继',

  // Help popovers
  'pages.webClientSettings.help.entry.title':
    '为什么需要配置「访问入口与来源」？',
  'pages.webClientSettings.help.entry.line1':
    '限制“只有从哪些网址打开的 Console 页面，才允许连入网页远控网关”，防止恶意网站借用登录态发起跨站 WebSocket 劫持。',
  'pages.webClientSettings.help.entry.line2':
    '端口规则：浏览器校验来源时严格匹配端口。https 默认 443 / http 默认 80 不带端口；非默认端口（如 :21114、:8443）必须带上端口。',
  'pages.webClientSettings.help.entry.line3':
    '默认继承「系统设置 → 常规设置 → 站点 → 前端地址」；仅允许 https:// 及本机 http://localhost / 127.0.0.1。',
  'pages.webClientSettings.help.proxy.title': '「反向代理通路」是什么意思？',
  'pages.webClientSettings.help.proxy.line1':
    '公网用 HTTPS 部署时，浏览器通常会先经过 Nginx / Caddy / 1Panel / 宝塔 等反向代理再转发给 Console。',
  'pages.webClientSettings.help.proxy.line2':
    '普通页面走 HTTP 默认就能通，但网页远控画面走 WebSocket 长连接（/api/web-client/socket）；如果反代漏配 Upgrade / Connection 头就会连不上。',
  'pages.webClientSettings.help.proxy.line3':
    '这里无需填参数，点「测试连通性」即可用浏览器真实探测；变红时展开下方 Nginx 片段补齐即可。',
  'pages.webClientSettings.help.console.title': 'Console 授权网关的作用',
  'pages.webClientSettings.help.console.line1':
    '网页远控前先由 Console 校验登录态、角色权限和设备归属，再由后端代连 hbbs / hbbr 转发端到端加密流。',
  'pages.webClientSettings.help.console.line2':
    'Console 不解密画面和密码，也不向普通用户浏览器暴露内网 hbbs / hbbr 地址。',
  'pages.webClientSettings.help.servers.title':
    '本机自动识别 vs 其它服务器，以及公钥的作用',
  'pages.webClientSettings.help.servers.line1':
    '如果 hbbs / hbbr 与 Console 部署在同一台服务器或同一 Docker 网络，系统会自动识别地址并尝试读取公钥，无需手填。',
  'pages.webClientSettings.help.servers.line2':
    '如果你的 hbbs / hbbr 跑在另一台独立大带宽 VPS 上，选「其它服务器」即可——流量仍先经 Console 鉴权后再转发过去。',
  'pages.webClientSettings.help.servers.line3':
    '服务器公钥（id_ed25519.pub）用于浏览器与 hbbs 握手时的加密协商与身份验签，缺少它无法建立连接。',
  'pages.webClientSettings.help.hbbr.title': 'hbbr（中继服务器）',
  'pages.webClientSettings.help.hbbr.line1':
    '转发加密后的远程画面、键鼠与文件流（默认 WS 端口 21119），仅由 Console 后端直连。',
  'pages.webClientSettings.help.peer.title': '被控端是如何判断是否可连通的？',
  'pages.webClientSettings.help.peer.line1':
    '一台被控端能否真正远控，由 4 个独立条件共同决定：账号设备控制权、Console 激活且无重号、Console 心跳在线、以及 hbbs 注册在线且未封禁。',
  'pages.webClientSettings.help.peer.line2':
    '随时切换「观察设备」即可逐项体检，一眼定位具体卡在哪一环。',
  'pages.webClientSettings.help.rtcPolicy.title': 'WebRTC P2P 直连如何工作？',
  'pages.webClientSettings.help.rtcPolicy.line1':
    '发起连接仍先过 Console 鉴权与 hbbs 交换信令；打洞成功后画面直接在浏览器与被控端之间加密传输，更低延迟且不占中继带宽。',
  'pages.webClientSettings.help.rtcPolicy.line2':
    '遇到严格防火墙无法打洞时，2.5 秒后自动无缝回退到「受控中继方案」。',
  'pages.webClientSettings.help.rtcIce.title': 'STUN 与 TURN 的作用',
  'pages.webClientSettings.help.rtcIce.line1':
    'STUN 帮助双方探测公网 NAT 地址以尝试直连；TURN 用于对称 NAT 无法打洞时的中转兜底。',
  'pages.webClientSettings.help.rtcIce.line2':
    '留空默认使用公共 STUN，无需自建 TURN 也能自动回退 hbbr 中继。',
  'pages.webClientSettings.help.rtcReq.title': 'WebRTC 版本与管控边界',
  'pages.webClientSettings.help.rtcReq.line1':
    '需要 RustDesk 1.5.0+ 被控端与支持 WebRTC 信令的 hbbs，旧版自动走受控中继。',
  'pages.webClientSettings.help.rtcReq.line2':
    'P2P 建立后画面直连传输，浏览器每 15 秒同步服务端撤权状态；如需严格网络层全流量中继，关闭 WebRTC 开关即可。',
  'pages.webClientSettings.originMaxReached':
    '最多只能配置 {max} 个允许的来源。',
  'pages.webClientSettings.origin.tagInvalid': '格式无效',
  'pages.webClientSettings.probeFailed':
    '连通性探测请求失败，请检查网络或 Console 后端服务状态。',
  'pages.webClientSettings.tab.transportAria': '传输方案切换',
  'pages.webClientSettings.topo.peerSelectAria': '在拓扑节点选择观察设备',
  'pages.webClientSettings.topo.rtcIceOkTurn': '已通 {ms}ms · TURN',
  'pages.webClientSettings.topo.rtcIceOkStun': '已通 {ms}ms · 公网 NAT',
  'pages.webClientSettings.topo.rtcIceTurnPartial': 'STUN 已通 · TURN 未通',
  'pages.webClientSettings.topo.rtcIceHostOnly': '仅内网 · STUN 未通',
  'pages.webClientSettings.topo.rtcIceTurnAuthFail': 'TURN 鉴权失败',
  'pages.webClientSettings.topo.rtcIceUnavailable': 'WebRTC 不可用',
  'pages.webClientSettings.topo.rtcIceUnreachable': 'ICE 不可达',
  'pages.webClientSettings.topo.p2pRailBlockedPerm':
    'WebRTC P2P 受阻 · 当前账号无网页远控权限',
  'pages.webClientSettings.topo.p2pRailTurnAuthFail':
    'WebRTC P2P 受阻 · TURN 鉴权失败（ICE {code}）',
  'pages.webClientSettings.topo.p2pRailUnavailable':
    'WebRTC P2P 不可用 · 当前浏览器不支持 RTCPeerConnection',
  'pages.webClientSettings.topo.p2pRailIceUnreachable':
    'WebRTC P2P 受阻 · 未收集到可用 ICE 候选（请检查 UDP 或 ICE 服务器）',
  'pages.webClientSettings.topo.p2pRailBlockedPeerDetail':
    'WebRTC P2P 受阻 · {reason}',
  'pages.webClientSettings.topo.p2pRailFallbackVersion':
    '被控端 {version} 不支持 WebRTC · 将自动走 hbbr 中继',
  'pages.webClientSettings.topo.p2pRailProbing':
    'WebRTC P2P · 正在探测 STUN / TURN 公网穿透…',
  'pages.webClientSettings.rtc.iceDiagDisabled':
    '开启上方 WebRTC 直连开关后，即可从当前浏览器真实探测 STUN / TURN 连通性。',
  'pages.webClientSettings.rtc.iceDiagProbing':
    '正在从当前浏览器探测 STUN / TURN 候选地址收集…',
  'pages.webClientSettings.rtc.iceDiagIdle':
    '点击顶部「测试连通性」即可由浏览器真实探测 STUN / TURN 连通性与延迟。',
  'pages.webClientSettings.rtc.iceDiagOkTurn':
    '已成功获取 TURN 中继候选（{ms}ms），支持对称 NAT 穿透。',
  'pages.webClientSettings.rtc.iceDiagOkStun':
    '已通过 STUN 获取公网 NAT（srflx）候选（{ms}ms）。',
  'pages.webClientSettings.rtc.iceDiagTurnPartial':
    'STUN 已通（{ms}ms），但未收到 TURN 中继候选{detail}；对称 NAT 环境将自动回退 hbbr。',
  'pages.webClientSettings.rtc.iceDiagHostOnly':
    '仅收集到局域网 host 候选，STUN / TURN 无响应{detail}；局域网仍可直连，公网将回退 hbbr。',
  'pages.webClientSettings.rtc.iceDiagTurnAuth':
    'TURN 服务器拒绝凭据（ICE {code}），请核对用户名与密码。',
  'pages.webClientSettings.rtc.iceDiagUnavailable':
    '当前浏览器环境未提供 RTCPeerConnection，会话将自动保持受控中继。',
  'pages.webClientSettings.rtc.iceDiagInvalidConfig':
    '浏览器构造 RTCPeerConnection 时拒绝了当前 ICE 服务器配置。',
  'pages.webClientSettings.rtc.iceDiagNoCandidates':
    '未收集到任何 ICE 候选{detail}，请检查浏览器 WebRTC 策略、UDP 防火墙或 ICE 服务器地址。',
  'pages.webClientSettings.rtc.accessDesc':
    '检测当前账号权限与指定设备的 WebRTC 直连条件。',
  'pages.webClientSettings.rtc.permMissing': 'WebRTC 直连：需先开通网页远控',
  'pages.webClientSettings.rtc.permReady': 'WebRTC 直连：可发起',
  'pages.webClientSettings.rtc.permPolicyOff': 'WebRTC 直连：策略未开启',
  'pages.webClientSettings.rtc.checkSignaling': '被控端与信令',
  'pages.webClientSettings.rtc.signalingConsoleOnline': '已激活且在线',
  'pages.webClientSettings.rtc.signalingReady': '在线可信令',
  'pages.webClientSettings.rtc.routeFallbackVersion':
    '回退中继（版本 < 1.5.0）',
  'pages.webClientSettings.rtc.routeFallbackIceInvalid': '回退中继（ICE 无效）',
  'pages.webClientSettings.rtc.routeFallbackTurnAuth':
    '回退中继（TURN 鉴权失败）',
  'pages.webClientSettings.rtc.routeFallbackIceFail': '回退中继（ICE 不可达）',
  'pages.webClientSettings.rtc.routeLanOnly': '仅内网直连（公网走中继）',
  'pages.webClientSettings.rtc.routeStunOnly': 'STUN 直连（TURN 未通）',
  'pages.webClientSettings.rtc.routeP2pVerified': 'P2P 已就绪（{ms}ms）',
  'pages.webClientSettings.rtc.badgeRelayOff': '仅走中继（未开启）',
  'pages.webClientSettings.rtc.badgeFallbackVersion': '回退中继（< 1.5.0）',
  'pages.webClientSettings.rtc.badgeIceBlocked': '直连受阻 ({passed}/{total})',
  'pages.webClientSettings.rtc.badgePartialCount':
    '部分就绪 ({passed}/{total})',
  'pages.webClientSettings.rtc.badgeReadyCount': '可直连 ({passed}/{total})',
  'pages.webClientSettings.rtc.p2pProbeBtn': '实测 P2P 握手',
  'pages.webClientSettings.rtc.p2pProbeSaveFirst': '请先点击保存后再运行实测。',
  'pages.webClientSettings.rtc.p2pProbeEnableFirst':
    '请先开启网页客户端与 WebRTC。',
  'pages.webClientSettings.rtc.p2pProbeNoPerm': '当前账号缺少网页远控权限。',
  'pages.webClientSettings.rtc.p2pProbing':
    '正在对被控端发起真实 WebRTC P2P 握手实测（无弹窗、不请求密码、建连即断）…',
  'pages.webClientSettings.rtc.p2pRouteDirectNoIce': '内网 / 组网直连',
  'pages.webClientSettings.rtc.p2pRouteNatStun': '公网 NAT 打洞',
  'pages.webClientSettings.rtc.p2pRouteTurnRelay': '经 TURN 服务器中转',
  'pages.webClientSettings.rtc.p2pRouteGeneric': 'WebRTC P2P 直连',
  'pages.webClientSettings.rtc.p2pProbePeerAddr': '对端 {addr}',
  'pages.webClientSettings.rtc.p2pProbeOk': '实测直连成功：{detail}',
  'pages.webClientSettings.rtc.p2pProbeNoRemoteIce':
    '实测失败：被控端 {ver} 已应答，但未收到对端网络地址（请确认 hbbs 支持 Trickle ICE 转发）',
  'pages.webClientSettings.rtc.p2pProbeNoAnswer':
    '实测失败：被控端 {ver} 未返回 WebRTC 应答（需升级客户端至 1.5.0+）',
  'pages.webClientSettings.rtc.p2pProbeOffline':
    '实测失败：被控端离线或拒绝信令连接。',
  'pages.webClientSettings.rtc.p2pProbeAuthDenied':
    '实测失败：会话鉴权被拒（请检查网页远控权限与设备授权范围）。',
  'pages.webClientSettings.rtc.p2pProbeGatewayError':
    '实测失败：无法完成 Console WebSocket 网关握手。',
  'pages.webClientSettings.rtc.p2pProbeTimeout':
    '实测失败：内网/组网与公网打洞均未连通（{ms}ms，请检查 UDP 防火墙或配置 TURN）',
  'pages.webClientSettings.rtc.routeLiveBothOk': '直连 + 公网打洞均已通',
  'pages.webClientSettings.rtc.routeLiveDirectOnly': '内网 / 组网直连已通',
  'pages.webClientSettings.rtc.routeLiveNatOnly': '公网打洞 / TURN 已通',
  'pages.webClientSettings.rtc.routeLiveBothFail': '实测 P2P 未通（走中继）',
  'pages.webClientSettings.rtc.p2pRowDirectLabel': '内网 / 组网直连：',
  'pages.webClientSettings.rtc.p2pRowNatLabel': '公网打洞 / TURN：',
  'pages.webClientSettings.rtc.p2pPathOkDetail': '已通 · {meta}',
  'pages.webClientSettings.rtc.p2pDirectFailReason':
    '未通 · 建议检查内网/组网连通性或防火墙',
  'pages.webClientSettings.rtc.p2pNatStunOkDetail': '已通 · {meta}',
  'pages.webClientSettings.rtc.p2pNatTurnOkDetail': '已通 · TURN · {meta}',
  'pages.webClientSettings.rtc.p2pNatSameNatReason':
    '未通 · 同公网出口，建议检查路由器是否开启 NAT 回流',
  'pages.webClientSettings.rtc.p2pNatFailReason':
    '未通 · 建议检查 UDP 防火墙或配置 TURN',
  'pages.webClientSettings.topo.p2pDirectUntested': '内网 / 组网直连',
  'pages.webClientSettings.topo.p2pDualProbing': '正在实测直连与公网打洞…',
  'pages.webClientSettings.topo.p2pDirectLiveOkAddr':
    '内网 / 组网直连 · 已通 {addr}（{ms}ms）',
  'pages.webClientSettings.topo.p2pDirectLiveOk':
    '内网 / 组网直连 · 已通（{ms}ms）',
  'pages.webClientSettings.topo.p2pDirectLiveFailNatOk':
    '内网 / 组网直连 · 未通',
  'pages.webClientSettings.topo.p2pDirectLiveFail': '内网 / 组网直连 · 未通',
  'pages.webClientSettings.topo.p2pLiveSharedFail': '实测握手失败',
  'pages.webClientSettings.topo.rtcIceLiveNatOkAddr': '已通 {addr}（{ms}ms）',
  'pages.webClientSettings.topo.rtcIceLiveNatOk': '已通（{ms}ms）',
  'pages.webClientSettings.topo.rtcIceLiveTurnOk': 'TURN 已通（{ms}ms）',
  'pages.webClientSettings.topo.rtcIceLiveNatSameNat': '同公网出口 · 未连通',
  'pages.webClientSettings.topo.rtcIceLiveNatFail': '公网打洞未通',
};
