use actix_web::{
    App, HttpRequest, HttpResponse, HttpServer,
    body::{BodyStream, None as EmptyBody, SizedStream},
    middleware::Logger,
    web,
};
use bytes::Bytes;
use futures_util::StreamExt;
use reqwest::{Client, Url, redirect::Policy};
use rust_embed::Embed;
use std::borrow::Cow;
use std::env;
use std::io;
use std::sync::{
    Arc,
    atomic::{AtomicBool, Ordering},
};
use std::time::Duration;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::sync::{mpsc, watch};

const MAX_API_BODY_BYTES: u64 = 200 * 1024 * 1024;
const CONNECT_TIMEOUT: Duration = Duration::from_secs(5);
const API_TIMEOUT: Duration = Duration::from_secs(300);
const WS_HANDSHAKE_TIMEOUT: Duration = Duration::from_secs(15);
const WS_SEND_TIMEOUT: Duration = Duration::from_secs(60);
const WS_IDLE_TIMEOUT: Duration = Duration::from_secs(8 * 3600);

#[derive(Embed)]
#[folder = "../dist/"]
struct Assets;

struct AppState {
    client: Client,
    ws_client: Client,
    backend_base: Url,
    trusted_proxy: bool,
    max_api_body_bytes: u64,
    api_timeout: Duration,
    ws_handshake_timeout: Duration,
    ws_send_timeout: Duration,
    ws_idle_timeout: Duration,
}

impl AppState {
    fn new(
        backend_url: &str,
        trusted_proxy: bool,
        api_timeout: Duration,
        ws_idle_timeout: Duration,
    ) -> Self {
        let normalized = format!("{}/", backend_url.trim_end_matches('/'));
        let backend_base = Url::parse(&normalized).expect("Invalid BACKEND_URL");
        let client = Client::builder()
            .no_proxy()
            .redirect(Policy::none())
            .connect_timeout(CONNECT_TIMEOUT)
            .timeout(api_timeout)
            .pool_idle_timeout(Duration::from_secs(5))
            .build()
            .expect("Failed to create HTTP client");
        let ws_client = Client::builder()
            .no_proxy()
            .redirect(Policy::none())
            .connect_timeout(CONNECT_TIMEOUT)
            .pool_max_idle_per_host(0)
            .build()
            .expect("Failed to create WebSocket client");
        Self {
            client,
            ws_client,
            backend_base,
            trusted_proxy,
            max_api_body_bytes: MAX_API_BODY_BYTES,
            api_timeout,
            ws_handshake_timeout: WS_HANDSHAKE_TIMEOUT,
            ws_send_timeout: WS_SEND_TIMEOUT,
            ws_idle_timeout,
        }
    }
}

fn is_trusted_proxy_enabled(value: Option<&str>) -> bool {
    value
        .map(str::trim)
        .is_some_and(|v| v.eq_ignore_ascii_case("true") || v == "1")
}

fn embedded_bytes(data: Cow<'static, [u8]>) -> Bytes {
    match data {
        Cow::Borrowed(slice) => Bytes::from_static(slice),
        Cow::Owned(vec) => Bytes::from(vec),
    }
}

fn cache_control_for_asset(asset: &str) -> &'static str {
    if matches!(
        asset,
        "index.html" | "system-update-health.json" | "sw.js" | "web-client-worker.json"
    ) {
        return "no-store";
    }
    let file_name = asset.rsplit('/').next().unwrap_or(asset);
    let parts: Vec<&str> = file_name.split('.').collect();
    if parts.len() >= 3 {
        let ext = parts[parts.len() - 1];
        let hash = parts[parts.len() - 2];
        let cacheable_ext = matches!(
            ext.to_ascii_lowercase().as_str(),
            "js" | "wasm"
                | "css"
                | "png"
                | "jpg"
                | "jpeg"
                | "gif"
                | "ico"
                | "svg"
                | "woff"
                | "woff2"
                | "ttf"
                | "eot"
        );
        if cacheable_ext && hash.len() >= 8 && hash.bytes().all(|b| b.is_ascii_hexdigit()) {
            return "public, max-age=31536000, immutable";
        }
    }
    "no-cache"
}

async fn index() -> HttpResponse {
    match Assets::get("index.html") {
        Some(content) => HttpResponse::Ok()
            .insert_header(("Cache-Control", "no-store"))
            .content_type("text/html; charset=utf-8")
            .body(embedded_bytes(content.data)),
        None => HttpResponse::NotFound().body("index.html not found"),
    }
}

async fn static_files(req: HttpRequest) -> HttpResponse {
    let path = req.match_info().query("filename").trim_start_matches('/');

    if path.is_empty() {
        return index().await;
    }

    match Assets::get(path) {
        Some(content) => {
            let mime = mime_guess::from_path(path).first_or_octet_stream();
            HttpResponse::Ok()
                .insert_header(("Cache-Control", cache_control_for_asset(path)))
                .content_type(mime.as_ref())
                .body(embedded_bytes(content.data))
        }
        None if path
            .rsplit('/')
            .next()
            .is_some_and(|name| name.contains('.')) =>
        {
            HttpResponse::NotFound().finish()
        }
        None => index().await,
    }
}

async fn update_health() -> HttpResponse {
    match Assets::get("system-update-health.json") {
        Some(content) => HttpResponse::Ok()
            .insert_header(("Cache-Control", "no-store"))
            .content_type("application/json")
            .body(embedded_bytes(content.data)),
        None => HttpResponse::ServiceUnavailable().finish(),
    }
}

fn decode_percent_ascii(segment: &str) -> Option<String> {
    let bytes = segment.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            if i + 2 >= bytes.len() {
                return None;
            }
            let hi = (bytes[i + 1] as char).to_digit(16)?;
            let lo = (bytes[i + 2] as char).to_digit(16)?;
            out.push(((hi << 4) | lo) as u8);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn resolve_api_url(base: &Url, uri: &actix_web::http::Uri) -> Option<Url> {
    let raw_path = uri.path();
    if !(raw_path == "/api" || raw_path.starts_with("/api/")) || raw_path.contains('\\') {
        return None;
    }
    for segment in raw_path.split('/').skip(1) {
        if segment == "." || segment == ".." {
            return None;
        }
        let decoded = decode_percent_ascii(segment)?;
        if decoded.contains('\\')
            || decoded.contains('\0')
            || decoded.split('/').any(|part| part == "." || part == "..")
        {
            return None;
        }
    }
    let base_prefix = base.path().trim_end_matches('/');
    let combined_path = format!("{base_prefix}{raw_path}");
    let mut target = base.clone();
    target.set_path(&combined_path);
    target.set_query(uri.query());
    let expected_prefix = format!("{base_prefix}/api");
    if !(target.path() == expected_prefix
        || target.path().starts_with(&format!("{expected_prefix}/")))
    {
        return None;
    }
    Some(target)
}

fn actix_nominated_headers(headers: &actix_web::http::header::HeaderMap) -> Vec<String> {
    headers
        .get_all("connection")
        .filter_map(|v| v.to_str().ok())
        .flat_map(|s| s.split(','))
        .map(|token| token.trim().to_ascii_lowercase())
        .filter(|token| !token.is_empty())
        .collect()
}

fn reqwest_nominated_headers(headers: &reqwest::header::HeaderMap) -> Vec<String> {
    headers
        .get_all("connection")
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|s| s.split(','))
        .map(|token| token.trim().to_ascii_lowercase())
        .filter(|token| !token.is_empty())
        .collect()
}

fn is_hop_by_hop(name_lower: &str, nominated: &[String]) -> bool {
    matches!(
        name_lower,
        "connection"
            | "keep-alive"
            | "proxy-authenticate"
            | "proxy-authorization"
            | "te"
            | "trailer"
            | "transfer-encoding"
            | "upgrade"
    ) || nominated.iter().any(|item| item == name_lower)
}

fn is_websocket_upgrade(req: &HttpRequest) -> bool {
    if req.method() != actix_web::http::Method::GET || req.uri().path() != "/api/web-client/socket"
    {
        return false;
    }
    if req.headers().contains_key("transfer-encoding") {
        return false;
    }
    if let Some(raw_len) = req.headers().get("content-length")
        && raw_len
            .to_str()
            .ok()
            .and_then(|s| s.trim().parse::<u64>().ok())
            != Some(0)
    {
        return false;
    }
    let has_upgrade_conn = req
        .headers()
        .get_all("connection")
        .filter_map(|v| v.to_str().ok())
        .flat_map(|s| s.split(','))
        .any(|token| token.trim().eq_ignore_ascii_case("upgrade"));
    let is_ws = req
        .headers()
        .get("upgrade")
        .and_then(|v| v.to_str().ok())
        .is_some_and(|v| v.trim().eq_ignore_ascii_case("websocket"));
    has_upgrade_conn && is_ws
}

fn apply_forwarding_headers(
    mut builder: reqwest::RequestBuilder,
    req: &HttpRequest,
    trusted_proxy: bool,
) -> reqwest::RequestBuilder {
    let nominated = actix_nominated_headers(req.headers());
    for (key, value) in req.headers() {
        let lower = key.as_str().to_ascii_lowercase();
        if is_hop_by_hop(&lower, &nominated)
            || matches!(
                lower.as_str(),
                "host"
                    | "content-length"
                    | "forwarded"
                    | "x-real-ip"
                    | "x-forwarded-for"
                    | "x-forwarded-host"
                    | "x-forwarded-proto"
                    | "x-forwarded-port"
                    | "x-forwarded-prefix"
            )
        {
            continue;
        }
        if let Ok(header_val) = reqwest::header::HeaderValue::from_bytes(value.as_bytes()) {
            builder = builder.header(key.as_str(), header_val);
        }
    }

    let peer_ip = req.peer_addr().map(|addr| addr.ip().to_string());
    if trusted_proxy {
        let existing_xff: Vec<&str> = req
            .headers()
            .get_all("x-forwarded-for")
            .filter_map(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .collect();
        if !existing_xff.is_empty() {
            builder = builder.header("X-Forwarded-For", existing_xff.join(", "));
        } else if let Some(ref ip) = peer_ip {
            builder = builder.header("X-Forwarded-For", ip.as_str());
        }

        let real_ip = req
            .headers()
            .get("x-real-ip")
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .or(peer_ip.as_deref());
        if let Some(ip) = real_ip {
            builder = builder.header("X-Real-IP", ip);
        }

        let forwarded_host = req
            .headers()
            .get("x-forwarded-host")
            .or_else(|| req.headers().get("host"))
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| !s.is_empty());
        if let Some(host) = forwarded_host {
            builder = builder.header("X-Forwarded-Host", host);
        }

        let forwarded_proto = req
            .headers()
            .get("x-forwarded-proto")
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| s.eq_ignore_ascii_case("https") || s.eq_ignore_ascii_case("http"))
            .unwrap_or("http");
        builder.header("X-Forwarded-Proto", forwarded_proto)
    } else {
        if let Some(ref ip) = peer_ip {
            builder = builder.header("X-Forwarded-For", ip.as_str());
            builder = builder.header("X-Real-IP", ip.as_str());
        }
        if let Some(host) = req
            .headers()
            .get("host")
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| !s.is_empty())
        {
            builder = builder.header("X-Forwarded-Host", host);
        }
        builder.header("X-Forwarded-Proto", "http")
    }
}

fn build_upstream_http_response(
    method: &actix_web::http::Method,
    upstream: reqwest::Response,
) -> HttpResponse {
    let status = upstream.status().as_u16();
    let mut resp = HttpResponse::build(
        actix_web::http::StatusCode::from_u16(status)
            .unwrap_or(actix_web::http::StatusCode::BAD_GATEWAY),
    );
    let nominated = reqwest_nominated_headers(upstream.headers());
    let upstream_len = upstream
        .headers()
        .get("content-length")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.trim().parse::<u64>().ok());

    for (key, value) in upstream.headers() {
        let lower = key.as_str().to_ascii_lowercase();
        if is_hop_by_hop(&lower, &nominated) || lower == "content-length" {
            continue;
        }
        resp.append_header((key.as_str(), value.as_bytes()));
    }

    if *method == actix_web::http::Method::HEAD {
        if let Some(len) = upstream_len {
            return resp.no_chunking(len).body(SizedStream::new(
                len,
                futures_util::stream::empty::<Result<Bytes, io::Error>>(),
            ));
        }
        return resp.body(EmptyBody::new());
    }

    if matches!(status, 100..=199 | 204 | 304) {
        return resp.body(EmptyBody::new());
    }

    let body_stream = upstream.bytes_stream().map(|item| {
        item.map_err(|e| {
            log::error!("Upstream response stream interrupted: {}", e);
            io::Error::other("Backend response interrupted")
        })
    });
    if let Some(len) = upstream_len {
        return resp
            .no_chunking(len)
            .body(SizedStream::new(len, body_stream));
    }
    resp.body(BodyStream::new(body_stream))
}

async fn ws_proxy(
    req: HttpRequest,
    mut payload: web::Payload,
    state: web::Data<AppState>,
    url: Url,
) -> HttpResponse {
    let builder = apply_forwarding_headers(
        state.ws_client.get(url).version(reqwest::Version::HTTP_11),
        &req,
        state.trusted_proxy,
    )
    .header("Connection", "upgrade")
    .header("Upgrade", "websocket");

    let upstream = match tokio::time::timeout(state.ws_handshake_timeout, builder.send()).await {
        Ok(Ok(resp)) => resp,
        Ok(Err(e)) => {
            log::error!("WebSocket proxy error: {}", e);
            return HttpResponse::BadGateway().body("Backend temporarily unavailable");
        }
        Err(_) => {
            log::error!("WebSocket handshake timed out");
            return HttpResponse::GatewayTimeout().body("Backend WebSocket handshake timed out");
        }
    };

    if upstream.status() != reqwest::StatusCode::SWITCHING_PROTOCOLS {
        let status = upstream.status().as_u16();
        let mut resp = HttpResponse::build(
            actix_web::http::StatusCode::from_u16(status)
                .unwrap_or(actix_web::http::StatusCode::BAD_GATEWAY),
        );
        let nominated = reqwest_nominated_headers(upstream.headers());
        for (key, value) in upstream.headers() {
            let lower = key.as_str().to_ascii_lowercase();
            if is_hop_by_hop(&lower, &nominated) || lower == "content-length" {
                continue;
            }
            resp.append_header((key.as_str(), value.as_bytes()));
        }
        if matches!(status, 100..=199 | 204 | 304) {
            return resp.body(EmptyBody::new());
        }
        return match tokio::time::timeout(state.ws_handshake_timeout, upstream.bytes()).await {
            Ok(Ok(bytes)) => resp.body(bytes),
            Ok(Err(e)) => {
                log::error!("WebSocket rejection body interrupted: {}", e);
                HttpResponse::BadGateway().body("Backend response interrupted")
            }
            Err(_) => {
                log::error!("WebSocket rejection body timed out");
                HttpResponse::GatewayTimeout().body("Backend WebSocket rejection timed out")
            }
        };
    }

    let mut resp = HttpResponse::SwitchingProtocols();
    resp.upgrade("websocket");
    for (key, value) in upstream.headers() {
        let lower = key.as_str().to_ascii_lowercase();
        if matches!(
            lower.as_str(),
            "connection" | "upgrade" | "transfer-encoding" | "content-length"
        ) {
            continue;
        }
        resp.append_header((key.as_str(), value.as_bytes()));
    }

    let upstream_io =
        match tokio::time::timeout(state.ws_handshake_timeout, upstream.upgrade()).await {
            Ok(Ok(io)) => io,
            Ok(Err(e)) => {
                log::error!("WebSocket upgrade failed: {}", e);
                return HttpResponse::BadGateway().body("Backend WebSocket upgrade failed");
            }
            Err(_) => {
                log::error!("WebSocket upgrade timed out");
                return HttpResponse::GatewayTimeout().body("Backend WebSocket upgrade timed out");
            }
        };

    let idle_timeout = state.ws_idle_timeout;
    let send_timeout = state.ws_send_timeout;
    let (client_to_up_tx, mut client_to_up_rx) = mpsc::channel::<Bytes>(32);
    let (up_to_client_tx, up_to_client_rx) = mpsc::channel::<Bytes>(32);

    actix_web::rt::spawn(async move {
        loop {
            let chunk = tokio::select! {
                _ = client_to_up_tx.closed() => break,
                next = payload.next() => next,
            };
            match chunk {
                Some(Ok(bytes)) if !bytes.is_empty() => {
                    match tokio::time::timeout(send_timeout, client_to_up_tx.send(bytes)).await {
                        Ok(Ok(())) => {}
                        _ => break,
                    }
                }
                Some(Ok(_)) => {}
                Some(Err(_)) | None => break,
            }
        }
    });

    tokio::spawn(async move {
        let (mut up_read, mut up_write) = tokio::io::split(upstream_io);
        let write_half = async {
            while let Some(bytes) = client_to_up_rx.recv().await {
                if !matches!(
                    tokio::time::timeout(send_timeout, up_write.write_all(&bytes)).await,
                    Ok(Ok(()))
                ) {
                    break;
                }
                if !matches!(
                    tokio::time::timeout(send_timeout, up_write.flush()).await,
                    Ok(Ok(()))
                ) {
                    break;
                }
            }
            let _ = tokio::time::timeout(Duration::from_secs(5), up_write.shutdown()).await;
        };
        let read_half = async {
            let mut buf = [0u8; 16 * 1024];
            loop {
                let read_result = tokio::select! {
                    _ = up_to_client_tx.closed() => break,
                    res = tokio::time::timeout(idle_timeout, up_read.read(&mut buf)) => res,
                };
                match read_result {
                    Ok(Ok(0)) | Ok(Err(_)) | Err(_) => break,
                    Ok(Ok(n)) => {
                        let chunk = Bytes::copy_from_slice(&buf[..n]);
                        if !matches!(
                            tokio::time::timeout(send_timeout, up_to_client_tx.send(chunk)).await,
                            Ok(Ok(()))
                        ) {
                            break;
                        }
                    }
                }
            }
        };
        tokio::pin!(write_half);
        tokio::pin!(read_half);
        tokio::select! {
            _ = &mut read_half => {}
            _ = &mut write_half => {
                let _ = tokio::time::timeout(Duration::from_secs(5), &mut read_half).await;
            }
        }
    });

    let response_stream = futures_util::stream::unfold(up_to_client_rx, |mut rx| async move {
        rx.recv()
            .await
            .map(|bytes| (Ok::<Bytes, io::Error>(bytes), rx))
    });
    resp.body(BodyStream::new(response_stream))
}

async fn wait_for_abort(rx: &mut watch::Receiver<bool>) {
    loop {
        if *rx.borrow_and_update() {
            return;
        }
        if rx.changed().await.is_err() {
            if *rx.borrow() {
                return;
            }
            std::future::pending::<()>().await;
        }
    }
}

async fn api_proxy(
    req: HttpRequest,
    mut payload: web::Payload,
    state: web::Data<AppState>,
) -> HttpResponse {
    let Some(url) = resolve_api_url(&state.backend_base, req.uri()) else {
        return HttpResponse::BadRequest()
            .force_close()
            .body("Invalid API request path");
    };

    if is_websocket_upgrade(&req) {
        return ws_proxy(req, payload, state, url).await;
    }

    let content_length = match req.headers().get("content-length") {
        Some(raw) => match raw.to_str().ok().and_then(|s| s.trim().parse::<u64>().ok()) {
            Some(len) => Some(len),
            None => {
                return HttpResponse::BadRequest()
                    .force_close()
                    .body("Invalid Content-Length header");
            }
        },
        None => None,
    };
    let max_body_bytes = state.max_api_body_bytes;
    if let Some(len) = content_length
        && len > max_body_bytes
    {
        return HttpResponse::PayloadTooLarge()
            .force_close()
            .body("Request payload exceeds 200 MB limit");
    }

    let method = reqwest::Method::from_bytes(req.method().as_str().as_bytes())
        .unwrap_or(reqwest::Method::GET);
    let mut builder =
        apply_forwarding_headers(state.client.request(method, url), &req, state.trusted_proxy);
    let has_chunked = req.headers().contains_key("transfer-encoding");
    let overflowed = Arc::new(AtomicBool::new(false));
    let read_failed = Arc::new(AtomicBool::new(false));
    let body_completed = Arc::new(AtomicBool::new(false));
    let mut abort_tx: Option<watch::Sender<bool>> = None;
    let mut body_done_rx = None;
    let is_body_method = matches!(
        *req.method(),
        actix_web::http::Method::POST
            | actix_web::http::Method::PUT
            | actix_web::http::Method::PATCH
    );

    let has_body = matches!(content_length, Some(len) if len > 0) || has_chunked;
    if has_body {
        if let Some(len) = content_length
            && !has_chunked
        {
            builder = builder.header("Content-Length", len);
        }
        let (tx, rx) = mpsc::channel::<Result<Bytes, io::Error>>(8);
        let (done_tx, done_rx) = tokio::sync::oneshot::channel::<()>();
        let (sig_tx, mut pump_abort_rx) = watch::channel(false);
        let stream_abort_rx = pump_abort_rx.clone();
        abort_tx = Some(sig_tx);
        body_done_rx = Some(done_rx);
        let overflow_flag = overflowed.clone();
        let failed_flag = read_failed.clone();
        let completed_flag = body_completed.clone();
        actix_web::rt::spawn(async move {
            let mut total: u64 = 0;
            loop {
                if *pump_abort_rx.borrow() {
                    let _ = tx.try_send(Err(io::Error::other("request body aborted")));
                    break;
                }
                let next_chunk = tokio::select! {
                    _ = wait_for_abort(&mut pump_abort_rx) => {
                        let _ = tx.try_send(Err(io::Error::other("request body aborted")));
                        break;
                    }
                    chunk = payload.next() => chunk,
                };
                match next_chunk {
                    Some(Ok(bytes)) => {
                        total = total.saturating_add(bytes.len() as u64);
                        if total > max_body_bytes {
                            overflow_flag.store(true, Ordering::SeqCst);
                            tokio::select! {
                                _ = tx.send(Err(io::Error::new(
                                    io::ErrorKind::InvalidData,
                                    "payload exceeds limit",
                                ))) => {}
                                _ = wait_for_abort(&mut pump_abort_rx) => {}
                            }
                            break;
                        }
                        if !bytes.is_empty() && !tx.is_closed() {
                            tokio::select! {
                                res = tx.send(Ok(bytes)) => {
                                    if res.is_err() && *pump_abort_rx.borrow() {
                                        break;
                                    }
                                }
                                _ = wait_for_abort(&mut pump_abort_rx) => {
                                    let _ = tx.try_send(Err(io::Error::other("request body aborted")));
                                    break;
                                }
                            }
                        }
                    }
                    Some(Err(e)) => {
                        failed_flag.store(true, Ordering::SeqCst);
                        tokio::select! {
                            _ = tx.send(Err(io::Error::other(e.to_string()))) => {}
                            _ = wait_for_abort(&mut pump_abort_rx) => {}
                        }
                        break;
                    }
                    None => {
                        completed_flag.store(true, Ordering::SeqCst);
                        break;
                    }
                }
            }
            let _ = done_tx.send(());
        });
        let req_stream = futures_util::stream::unfold(
            (rx, stream_abort_rx, false),
            |(mut rx, mut abort_rx, terminated)| async move {
                if terminated {
                    return None;
                }
                if *abort_rx.borrow() {
                    return Some((
                        Err(io::Error::other("request body aborted")),
                        (rx, abort_rx, true),
                    ));
                }
                tokio::select! {
                    _ = wait_for_abort(&mut abort_rx) => Some((
                        Err(io::Error::other("request body aborted")),
                        (rx, abort_rx, true),
                    )),
                    next = rx.recv() => match next {
                        Some(Ok(bytes)) => Some((Ok(bytes), (rx, abort_rx, false))),
                        Some(Err(err)) => Some((Err(err), (rx, abort_rx, true))),
                        None if *abort_rx.borrow() => Some((
                            Err(io::Error::other("request body aborted")),
                            (rx, abort_rx, true),
                        )),
                        None => None,
                    },
                }
            },
        );
        builder = builder.body(reqwest::Body::wrap_stream(req_stream));
    } else if is_body_method {
        builder = builder.header("Content-Length", 0);
    }

    let api_deadline = tokio::time::Instant::now() + state.api_timeout;
    match builder.send().await {
        Ok(upstream) => {
            if let Some(done_rx) = body_done_rx {
                if upstream.status().is_success() {
                    if tokio::time::timeout_at(api_deadline, done_rx)
                        .await
                        .is_err()
                    {
                        if let Some(ref abort) = abort_tx {
                            let _ = abort.send(true);
                        }
                        if overflowed.load(Ordering::SeqCst) {
                            return HttpResponse::PayloadTooLarge()
                                .force_close()
                                .body("Request payload exceeds 200 MB limit");
                        }
                        return HttpResponse::GatewayTimeout()
                            .force_close()
                            .body("Request payload timed out");
                    }
                } else if !body_completed.load(Ordering::SeqCst)
                    && let Some(ref abort) = abort_tx
                {
                    let _ = abort.send(true);
                }
            }
            if overflowed.load(Ordering::SeqCst) {
                return HttpResponse::PayloadTooLarge()
                    .force_close()
                    .body("Request payload exceeds 200 MB limit");
            }
            if read_failed.load(Ordering::SeqCst) && upstream.status().is_success() {
                return HttpResponse::BadRequest()
                    .force_close()
                    .body("Request payload interrupted");
            }
            let mut response = build_upstream_http_response(req.method(), upstream);
            if has_body && !body_completed.load(Ordering::SeqCst) {
                response
                    .head_mut()
                    .set_connection_type(actix_web::http::ConnectionType::Close);
            }
            response
        }
        Err(_) if overflowed.load(Ordering::SeqCst) => HttpResponse::PayloadTooLarge()
            .force_close()
            .body("Request payload exceeds 200 MB limit"),
        Err(e) => {
            if let Some(ref abort) = abort_tx {
                let _ = abort.send(true);
            }
            log::error!("Proxy error: {}", e);
            HttpResponse::BadGateway().body("Backend temporarily unavailable")
        }
    }
}

fn configure_routes(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/system-update-health.json")
            .route(web::get().to(update_health))
            .route(web::head().to(update_health)),
    )
    .route("/api", web::route().to(api_proxy))
    .route("/api/{path:.*}", web::route().to(api_proxy))
    .service(
        web::resource("/")
            .route(web::get().to(index))
            .route(web::head().to(index)),
    )
    .service(
        web::resource("/index.html")
            .route(web::get().to(index))
            .route(web::head().to(index)),
    )
    .service(
        web::resource("/{filename:.*}")
            .route(web::get().to(static_files))
            .route(web::head().to(static_files)),
    );
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("info")).init();

    let port: u16 = env::var("PORT")
        .unwrap_or_else(|_| "21114".to_string())
        .parse()
        .unwrap_or(21114);

    let backend_url = env::var("BACKEND_URL").unwrap_or_else(|_| {
        log::warn!("BACKEND_URL not set, API proxy will not work");
        "http://localhost:3000".to_string()
    });

    let trusted_proxy = is_trusted_proxy_enabled(env::var("TRUSTED_PROXY").ok().as_deref());
    let bind_addr = env::var("BIND_ADDR").unwrap_or_else(|_| "0.0.0.0".to_string());

    log::info!("rustdesk-console-web v{}", env!("PKG_VERSION"));
    log::info!("Starting server on {}:{}", bind_addr, port);
    log::info!(
        "Backend URL: {} (trusted_proxy={})",
        backend_url,
        trusted_proxy
    );

    let data = web::Data::new(AppState::new(
        &backend_url,
        trusted_proxy,
        API_TIMEOUT,
        WS_IDLE_TIMEOUT,
    ));

    HttpServer::new(move || {
        App::new()
            .wrap(Logger::default())
            .app_data(data.clone())
            .configure(configure_routes)
    })
    .bind(format!("{}:{}", bind_addr, port))?
    .run()
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use actix_web::{http::StatusCode, test};
    use std::io::{Read, Write};
    use std::net::{SocketAddr, TcpListener, TcpStream};

    async fn assert_head_wire_is_empty(addr: SocketAddr, path: &str, status: u16) {
        let request = format!("HEAD {path} HTTP/1.1\r\nHost: {addr}\r\nConnection: close\r\n\r\n");
        let response = actix_web::rt::task::spawn_blocking(move || {
            let mut stream = TcpStream::connect_timeout(&addr, Duration::from_secs(5)).unwrap();
            stream
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            stream.write_all(request.as_bytes()).unwrap();
            let mut response = Vec::new();
            stream.read_to_end(&mut response).unwrap();
            response
        })
        .await
        .unwrap();
        assert!(
            response.starts_with(format!("HTTP/1.1 {status} ").as_bytes()),
            "{path}"
        );
        let header_end = response.windows(4).position(|b| b == b"\r\n\r\n").unwrap() + 4;
        assert_eq!(response.len(), header_end, "HEAD sent a body for {path}");
    }

    #[actix_web::test]
    async fn real_http_get_and_head_match_for_pages_health_and_every_asset() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let server = HttpServer::new(|| App::new().configure(configure_routes))
            .workers(1)
            .listen(listener)
            .unwrap()
            .run();
        let handle = server.handle();
        actix_web::rt::spawn(server);
        let client = Client::builder().no_proxy().build().unwrap();
        let mut paths = vec!["/".to_string(), "/devices".to_string()];
        paths.extend(Assets::iter().map(|name| format!("/{name}")));
        for path in paths {
            let url = format!("http://{addr}{path}");
            let get = client.get(&url).send().await.unwrap();
            let head = client.head(&url).send().await.unwrap();
            assert_eq!(get.status(), reqwest::StatusCode::OK, "GET {path}");
            assert_eq!(head.status(), get.status(), "HEAD {path}");
            for header in ["content-type", "cache-control", "content-length"] {
                assert_eq!(
                    head.headers().get(header),
                    get.headers().get(header),
                    "{header}: {path}"
                );
            }
            let asset = if path == "/" || path == "/devices" {
                "index.html"
            } else {
                path.trim_start_matches('/')
            };
            assert_eq!(
                get.headers().get("cache-control").unwrap(),
                cache_control_for_asset(asset),
                "cache-control mismatch for {path}"
            );
            let expected_mime = match asset {
                "index.html" => "text/html; charset=utf-8".to_string(),
                _ => mime_guess::from_path(asset)
                    .first_or_octet_stream()
                    .to_string(),
            };
            assert_eq!(
                get.headers().get("content-type").unwrap().to_str().unwrap(),
                expected_mime,
                "{path}"
            );
            assert_eq!(
                get.bytes().await.unwrap().as_ref(),
                Assets::get(asset).unwrap().data.as_ref(),
                "{path}"
            );
            assert!(head.bytes().await.unwrap().is_empty(), "{path}");
            assert_head_wire_is_empty(addr, &path, 200).await;
        }
        // Independent literal cache-policy checks (not coupled to cache_control_for_asset).
        for required_no_store in [
            "/index.html",
            "/system-update-health.json",
            "/web-client-worker.json",
        ] {
            let res = client
                .get(format!("http://{addr}{required_no_store}"))
                .send()
                .await
                .unwrap();
            assert_eq!(res.headers().get("cache-control").unwrap(), "no-store");
        }
        let hashed_js = Assets::iter()
            .find(|name| name.starts_with("umi.") && name.ends_with(".js"))
            .expect("expected hashed umi.<hash>.js bundle");
        let hashed_res = client
            .get(format!("http://{addr}/{hashed_js}"))
            .send()
            .await
            .unwrap();
        assert_eq!(
            hashed_res.headers().get("cache-control").unwrap(),
            "public, max-age=31536000, immutable"
        );
        let unhashed_res = client
            .get(format!("http://{addr}/release-metadata.json"))
            .send()
            .await
            .unwrap();
        assert_eq!(
            unhashed_res.headers().get("cache-control").unwrap(),
            "no-cache"
        );
        for path in ["/missing-old-chunk.js", "/assets/missing-old-chunk.css"] {
            for method in [reqwest::Method::GET, reqwest::Method::HEAD] {
                let response = client
                    .request(method, format!("http://{addr}{path}"))
                    .send()
                    .await
                    .unwrap();
                assert_eq!(response.status(), reqwest::StatusCode::NOT_FOUND, "{path}");
                assert!(response.bytes().await.unwrap().is_empty());
            }
            assert_head_wire_is_empty(addr, path, 404).await;
        }
        handle.stop(true).await;
    }

    #[actix_web::test]
    async fn real_http_api_proxy_streams_large_payloads_headers_head_len_204_302_and_blocks_traversal()
     {
        let upstream_listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let upstream_addr = upstream_listener.local_addr().unwrap();
        let upstream = HttpServer::new(|| {
            App::new()
                .app_data(web::PayloadConfig::new(10 * 1024 * 1024))
                .route(
                    "/api/{path:.*}",
                    web::route().to(|req: HttpRequest, body: web::Bytes| async move {
                        if req.uri().path() == "/api/no-content" {
                            return HttpResponse::NoContent().finish();
                        }
                        if req.uri().path() == "/api/redirect" {
                            return HttpResponse::Found()
                                .insert_header(("Location", "https://idp.example/authorize"))
                                .append_header(("Set-Cookie", "oidc_state=xyz; Path=/"))
                                .finish();
                        }
                        if req.method() == actix_web::http::Method::HEAD {
                            return HttpResponse::Ok()
                                .insert_header(("Content-Type", "application/octet-stream"))
                                .no_chunking(4096)
                                .body(SizedStream::new(
                                    4096,
                                    futures_util::stream::empty::<Result<Bytes, io::Error>>(),
                                ));
                        }
                        assert_eq!(
                            req.headers().get("authorization").unwrap(),
                            "Bearer test-only"
                        );
                        assert!(!req.headers().contains_key("forwarded"));
                        let xff = req
                            .headers()
                            .get("x-forwarded-for")
                            .unwrap()
                            .to_str()
                            .unwrap()
                            .to_string();
                        let proto = req
                            .headers()
                            .get("x-forwarded-proto")
                            .unwrap()
                            .to_str()
                            .unwrap()
                            .to_string();
                        HttpResponse::Accepted()
                            .insert_header(("Cache-Control", "no-store"))
                            .insert_header(("X-Upstream-Method", req.method().as_str()))
                            .insert_header(("X-Upstream-Uri", req.uri().to_string()))
                            .insert_header(("X-Upstream-Xff", xff))
                            .insert_header(("X-Upstream-Proto", proto))
                            .append_header(("Set-Cookie", "a=1; Path=/"))
                            .append_header(("Set-Cookie", "b=2; Path=/"))
                            .content_type("application/octet-stream")
                            .body(body)
                    }),
                )
        })
        .workers(1)
        .listen(upstream_listener)
        .unwrap()
        .run();
        let upstream_handle = upstream.handle();
        actix_web::rt::spawn(upstream);

        // 1. Untrusted proxy mode (default): spoofed client X-Forwarded-* headers are ignored.
        let untrusted_listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let untrusted_addr = untrusted_listener.local_addr().unwrap();
        let untrusted_state = web::Data::new(AppState::new(
            &format!("http://{upstream_addr}"),
            false,
            API_TIMEOUT,
            WS_IDLE_TIMEOUT,
        ));
        let untrusted_server = HttpServer::new(move || {
            App::new()
                .app_data(untrusted_state.clone())
                .configure(configure_routes)
        })
        .workers(1)
        .listen(untrusted_listener)
        .unwrap()
        .run();
        let untrusted_handle = untrusted_server.handle();
        actix_web::rt::spawn(untrusted_server);

        // 2. Trusted proxy mode: outer reverse proxy's X-Forwarded-For and https are preserved.
        let trusted_listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let trusted_addr = trusted_listener.local_addr().unwrap();
        let trusted_state = web::Data::new(AppState::new(
            &format!("http://{upstream_addr}"),
            true,
            API_TIMEOUT,
            WS_IDLE_TIMEOUT,
        ));
        let trusted_server = HttpServer::new(move || {
            App::new()
                .app_data(trusted_state.clone())
                .configure(configure_routes)
        })
        .workers(1)
        .listen(trusted_listener)
        .unwrap()
        .run();
        let trusted_handle = trusted_server.handle();
        actix_web::rt::spawn(trusted_server);

        let client = Client::builder()
            .no_proxy()
            .redirect(Policy::none())
            .build()
            .unwrap();
        let large_body = vec![0x5au8; 1536 * 1024];

        // Untrusted proxy strips spoofed X-Forwarded-For / Proto / Forwarded.
        let untrusted_resp = client
            .post(format!(
                "http://{untrusted_addr}/api/custom-client/builds/upload"
            ))
            .header("Authorization", "Bearer test-only")
            .header("X-Forwarded-Proto", "https")
            .header("X-Forwarded-For", "203.0.113.9")
            .header("Forwarded", "for=203.0.113.9;proto=https")
            .body(large_body.clone())
            .send()
            .await
            .unwrap();
        assert_eq!(untrusted_resp.status(), reqwest::StatusCode::ACCEPTED);
        assert_eq!(
            untrusted_resp.headers().get("x-upstream-xff").unwrap(),
            "127.0.0.1"
        );
        assert_eq!(
            untrusted_resp.headers().get("x-upstream-proto").unwrap(),
            "http"
        );
        let cookies: Vec<&str> = untrusted_resp
            .headers()
            .get_all("set-cookie")
            .iter()
            .map(|v| v.to_str().unwrap())
            .collect();
        assert_eq!(cookies, vec!["a=1; Path=/", "b=2; Path=/"]);
        assert_eq!(
            untrusted_resp.bytes().await.unwrap().as_ref(),
            large_body.as_slice()
        );

        // Trusted proxy preserves outer reverse proxy's client IP and https scheme.
        let trusted_resp = client
            .get(format!("http://{trusted_addr}/api/devices?page=1"))
            .header("Authorization", "Bearer test-only")
            .header("X-Forwarded-Proto", "https")
            .header("X-Forwarded-For", "198.51.100.42")
            .send()
            .await
            .unwrap();
        assert_eq!(trusted_resp.status(), reqwest::StatusCode::ACCEPTED);
        assert_eq!(
            trusted_resp.headers().get("x-upstream-xff").unwrap(),
            "198.51.100.42"
        );
        assert_eq!(
            trusted_resp.headers().get("x-upstream-proto").unwrap(),
            "https"
        );

        // HEAD preserves upstream Content-Length (4096) with zero wire body.
        let head_resp = client
            .head(format!("http://{untrusted_addr}/api/artifact.bin"))
            .send()
            .await
            .unwrap();
        assert_eq!(head_resp.status(), reqwest::StatusCode::OK);
        assert_eq!(head_resp.headers().get("content-length").unwrap(), "4096");
        assert!(head_resp.bytes().await.unwrap().is_empty());
        assert_head_wire_is_empty(untrusted_addr, "/api/artifact.bin", 200).await;

        // 204 No Content does not inject a synthetic Content-Type header.
        let no_content = client
            .delete(format!("http://{untrusted_addr}/api/no-content"))
            .send()
            .await
            .unwrap();
        assert_eq!(no_content.status(), reqwest::StatusCode::NO_CONTENT);
        assert!(no_content.headers().get("content-type").is_none());

        // 302 redirect is returned directly to the browser with Location and Set-Cookie intact.
        let redirect = client
            .get(format!("http://{untrusted_addr}/api/redirect"))
            .send()
            .await
            .unwrap();
        assert_eq!(redirect.status(), reqwest::StatusCode::FOUND);
        assert_eq!(
            redirect.headers().get("location").unwrap(),
            "https://idp.example/authorize"
        );
        assert_eq!(
            redirect.headers().get("set-cookie").unwrap(),
            "oidc_state=xyz; Path=/"
        );

        // Encoded slash without dot segments is preserved verbatim.
        let encoded_slash = client
            .get(format!("http://{untrusted_addr}/api/tags/team%2fops"))
            .header("Authorization", "Bearer test-only")
            .send()
            .await
            .unwrap();
        assert_eq!(encoded_slash.status(), reqwest::StatusCode::ACCEPTED);
        assert_eq!(
            encoded_slash.headers().get("x-upstream-uri").unwrap(),
            "/api/tags/team%2fops"
        );

        // Path traversal attempts (/api/.., %2e%2e, %2f dot segments, backslash) sent raw on the wire are rejected with 400.
        for bad_path in [
            "/api/../secret",
            "/api/%2e%2e/secret",
            "/api/foo/%2e%2e/bar",
            "/api/..%2fsecret",
            "/api/foo%2f..%2fbar",
            "/api/foo%2f.",
            "/api/a\\b",
            "/api/a%5cb",
        ] {
            let raw_resp = actix_web::rt::task::spawn_blocking(move || {
                let mut stream =
                    TcpStream::connect_timeout(&untrusted_addr, Duration::from_secs(5)).unwrap();
                stream
                    .set_read_timeout(Some(Duration::from_secs(5)))
                    .unwrap();
                let req = format!("GET {bad_path} HTTP/1.1\r\nHost: {untrusted_addr}\r\n\r\n");
                stream.write_all(req.as_bytes()).unwrap();
                let mut buf = Vec::new();
                stream.read_to_end(&mut buf).unwrap();
                String::from_utf8_lossy(&buf).into_owned()
            })
            .await
            .unwrap();
            assert!(
                raw_resp.starts_with("HTTP/1.1 400 "),
                "{bad_path} -> {raw_resp}"
            );
        }

        // Oversized Content-Length (> 200 MB) is rejected immediately with 413 and Connection: close.
        let raw_413 = actix_web::rt::task::spawn_blocking(move || {
            let mut stream =
                TcpStream::connect_timeout(&untrusted_addr, Duration::from_secs(5)).unwrap();
            stream
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let req = format!(
                "POST /api/upload HTTP/1.1\r\nHost: {untrusted_addr}\r\nContent-Length: {}\r\n\r\n",
                MAX_API_BODY_BYTES + 1
            );
            stream.write_all(req.as_bytes()).unwrap();
            let mut buf = Vec::new();
            stream.read_to_end(&mut buf).unwrap();
            String::from_utf8_lossy(&buf).into_owned()
        })
        .await
        .unwrap();
        assert!(raw_413.starts_with("HTTP/1.1 413 "), "{raw_413}");
        assert!(
            raw_413.to_ascii_lowercase().contains("connection: close"),
            "{raw_413}"
        );

        untrusted_handle.stop(true).await;
        trusted_handle.stop(true).await;
        upstream_handle.stop(true).await;
    }

    #[actix_web::test]
    async fn real_websocket_upgrade_tunnels_bidirectional_traffic_and_isolates_socket_path() {
        let ws_upstream = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let ws_upstream_addr = ws_upstream.local_addr().unwrap();
        let upstream_task = tokio::spawn(async move {
            for _ in 0..3 {
                let (mut socket, _) = ws_upstream.accept().await.unwrap();
                let mut header_buf = Vec::new();
                let mut byte = [0u8; 1];
                while !header_buf.ends_with(b"\r\n\r\n") {
                    socket.read_exact(&mut byte).await.unwrap();
                    header_buf.push(byte[0]);
                }
                let req_text = String::from_utf8_lossy(&header_buf);
                let lower = req_text.to_ascii_lowercase();

                if req_text.starts_with("GET /api/other ") {
                    // Non-socket API endpoints must NEVER receive Upgrade headers!
                    assert!(!lower.contains("upgrade:"), "{req_text}");
                    socket
                        .write_all(
                            b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok",
                        )
                        .await
                        .unwrap();
                    continue;
                }

                if req_text.starts_with("GET /api/web-client/socket?reject=1 ") {
                    socket
                        .write_all(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 6\r\nConnection: close\r\n\r\ndenied")
                        .await
                        .unwrap();
                    continue;
                }
                assert!(lower.contains("upgrade: websocket"), "{req_text}");
                assert!(lower.contains("connection: upgrade"), "{req_text}");
                assert!(
                    lower.contains("origin: https://console.example"),
                    "{req_text}"
                );
                assert!(lower.contains("x-forwarded-for: 127.0.0.1"), "{req_text}");
                socket
                    .write_all(
                        b"HTTP/1.1 101 Switching Protocols\r\n\
                          Upgrade: websocket\r\n\
                          Connection: Upgrade\r\n\
                          Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=\r\n\r\n\
                          server-hello",
                    )
                    .await
                    .unwrap();
                let mut incoming = [0u8; 12];
                socket.read_exact(&mut incoming).await.unwrap();
                assert_eq!(&incoming, b"client-frame");
                socket.write_all(b"server-reply").await.unwrap();
                socket.shutdown().await.unwrap();
            }
        });

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let state = web::Data::new(AppState::new(
            &format!("http://{ws_upstream_addr}"),
            false,
            API_TIMEOUT,
            Duration::from_secs(10),
        ));
        let server = HttpServer::new(move || {
            App::new()
                .app_data(state.clone())
                .configure(configure_routes)
        })
        .workers(1)
        .listen(listener)
        .unwrap()
        .run();
        let handle = server.handle();
        actix_web::rt::spawn(server);

        // 1. Upgrade header on non-socket /api/other is stripped and proxied as normal HTTP.
        let non_socket = Client::builder()
            .no_proxy()
            .build()
            .unwrap()
            .get(format!("http://{addr}/api/other"))
            .header("Connection", "keep-alive, Upgrade")
            .header("Upgrade", "websocket")
            .send()
            .await
            .unwrap();
        assert_eq!(non_socket.status(), reqwest::StatusCode::OK);
        assert_eq!(non_socket.text().await.unwrap(), "ok");

        // 2. Rejected upgrade on /api/web-client/socket returns upstream 403 cleanly.
        let rejected = Client::builder()
            .no_proxy()
            .build()
            .unwrap()
            .get(format!("http://{addr}/api/web-client/socket?reject=1"))
            .header("Connection", "keep-alive, Upgrade")
            .header("Upgrade", "websocket")
            .send()
            .await
            .unwrap();
        assert_eq!(rejected.status(), reqwest::StatusCode::FORBIDDEN);
        assert_eq!(rejected.text().await.unwrap(), "denied");

        // 3. Accepted upgrade (even with explicit Content-Length: 0) emits RFC 6455 headers on wire.
        let mut client_sock = tokio::net::TcpStream::connect(addr).await.unwrap();
        let handshake = format!(
            "GET /api/web-client/socket HTTP/1.1\r\n\
             Host: {addr}\r\n\
             Origin: https://console.example\r\n\
             Content-Length: 0\r\n\
             Connection: keep-alive, Upgrade\r\n\
             Upgrade: websocket\r\n\
             Sec-WebSocket-Version: 13\r\n\
             Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n"
        );
        client_sock.write_all(handshake.as_bytes()).await.unwrap();
        let mut resp_head = Vec::new();
        let mut b = [0u8; 1];
        while !resp_head.ends_with(b"\r\n\r\n") {
            client_sock.read_exact(&mut b).await.unwrap();
            resp_head.push(b[0]);
        }
        let resp_str = String::from_utf8_lossy(&resp_head);
        let resp_lower = resp_str.to_ascii_lowercase();
        assert!(resp_str.starts_with("HTTP/1.1 101 "), "{resp_str}");
        assert!(resp_lower.contains("connection: upgrade\r\n"), "{resp_str}");
        assert!(resp_lower.contains("upgrade: websocket\r\n"), "{resp_str}");
        assert!(!resp_lower.contains("content-type:"), "{resp_str}");
        assert!(
            resp_lower.contains("sec-websocket-accept: s3pplmbitxaq9kygzzhzrbk+xoo="),
            "{resp_str}"
        );

        let mut hello = [0u8; 12];
        tokio::time::timeout(Duration::from_secs(3), client_sock.read_exact(&mut hello))
            .await
            .expect("timed out reading server-hello")
            .unwrap();
        assert_eq!(&hello, b"server-hello");

        client_sock.write_all(b"client-frame").await.unwrap();
        let mut reply = [0u8; 12];
        tokio::time::timeout(Duration::from_secs(3), client_sock.read_exact(&mut reply))
            .await
            .expect("timed out reading server-reply")
            .unwrap();
        assert_eq!(&reply, b"server-reply");
        client_sock.shutdown().await.unwrap();
        drop(client_sock);

        tokio::time::timeout(Duration::from_secs(3), upstream_task)
            .await
            .expect("timed out waiting for upstream_task")
            .unwrap();
        handle.stop(true).await;
    }

    #[actix_web::test]
    async fn early_upstream_200_never_succeeds_when_chunked_upload_exceeds_limit() {
        let raw_upstream = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let raw_upstream_addr = raw_upstream.local_addr().unwrap();
        let upstream_task = tokio::spawn(async move {
            for _ in 0..2 {
                let (mut sock, _) = raw_upstream.accept().await.unwrap();
                let mut hdr = Vec::new();
                let mut b = [0u8; 1];
                while !hdr.ends_with(b"\r\n\r\n") {
                    if sock.read_exact(&mut b).await.is_err() {
                        break;
                    }
                    hdr.push(b[0]);
                }
                // Upstream responds 200 OK immediately BEFORE reading the chunked body!
                let _ = sock
                    .write_all(
                        b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok",
                    )
                    .await;
                let _ = sock.shutdown().await;
            }
        });

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let mut custom = AppState::new(
            &format!("http://{raw_upstream_addr}"),
            false,
            Duration::from_secs(5),
            Duration::from_secs(5),
        );
        custom.max_api_body_bytes = 64;
        let state = web::Data::new(custom);
        let server = HttpServer::new(move || {
            App::new()
                .app_data(state.clone())
                .configure(configure_routes)
        })
        .workers(1)
        .listen(listener)
        .unwrap()
        .run();
        let handle = server.handle();
        actix_web::rt::spawn(server);

        let send_chunked = |size: usize| async move {
            let mut sock = tokio::net::TcpStream::connect(addr).await.unwrap();
            let head = format!(
                "POST /api/upload HTTP/1.1\r\nHost: {addr}\r\nTransfer-Encoding: chunked\r\n\r\n{:x}\r\n",
                size
            );
            sock.write_all(head.as_bytes()).await.unwrap();
            sock.write_all(&vec![b'x'; size]).await.unwrap();
            sock.write_all(b"\r\n0\r\n\r\n").await.unwrap();
            let mut resp = Vec::new();
            sock.read_to_end(&mut resp).await.unwrap();
            String::from_utf8_lossy(&resp).into_owned()
        };

        // Exact limit (64 bytes) succeeds with 200 OK.
        let exact = send_chunked(64).await;
        assert!(exact.starts_with("HTTP/1.1 200 "), "{exact}");

        // Over limit (65 bytes) MUST return 413 even though upstream sent early 200 headers.
        let over = send_chunked(65).await;
        assert!(over.starts_with("HTTP/1.1 413 "), "{over}");

        upstream_task.await.unwrap();
        handle.stop(true).await;
    }

    #[actix_web::test]
    async fn aborted_or_timed_out_streaming_upload_wakes_pump_and_truncates_chunked_body() {
        let raw_upstream = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let raw_upstream_addr = raw_upstream.local_addr().unwrap();

        let upstream_task = tokio::spawn(async move {
            // 1st connection: reject immediately with 401 without draining incoming body,
            // then require EOF or connection abort within a bounded wait and verify no clean `0\r\n\r\n` terminator arrived.
            let (mut sock1, _) = raw_upstream.accept().await.unwrap();
            let check1 = tokio::spawn(async move {
                let mut hdr1 = Vec::new();
                let mut b = [0u8; 1];
                while !hdr1.ends_with(b"\r\n\r\n") {
                    sock1.read_exact(&mut b).await.unwrap();
                    hdr1.push(b[0]);
                }
                sock1
                    .write_all(b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 6\r\n\r\ndenied")
                    .await
                    .unwrap();
                let mut body_tail = Vec::new();
                let term_res =
                    tokio::time::timeout(Duration::from_secs(2), sock1.read_to_end(&mut body_tail))
                        .await
                        .expect("upstream socket stayed open instead of closing or aborting");
                if let Err(err) = term_res {
                    assert!(
                        matches!(
                            err.kind(),
                            io::ErrorKind::ConnectionReset
                                | io::ErrorKind::ConnectionAborted
                                | io::ErrorKind::BrokenPipe
                                | io::ErrorKind::UnexpectedEof
                        ),
                        "unexpected upstream read error: {err}"
                    );
                }
                assert!(
                    !body_tail.windows(5).any(|w| w == b"0\r\n\r\n"),
                    "aborted chunked upload must not contain clean 0\\r\\n\\r\\n terminator"
                );
            });

            // 2nd connection: respond 200 OK immediately while client stalls mid-stream -> proxy must return 504 via api_deadline.
            let (mut sock2, _) = raw_upstream.accept().await.unwrap();
            let mut hdr2 = Vec::new();
            let mut b2 = [0u8; 1];
            while !hdr2.ends_with(b"\r\n\r\n") {
                sock2.read_exact(&mut b2).await.unwrap();
                hdr2.push(b2[0]);
            }
            let _ = sock2
                .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok")
                .await;

            check1.await.unwrap();
        });

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let state = web::Data::new(AppState::new(
            &format!("http://{raw_upstream_addr}"),
            false,
            Duration::from_millis(200),
            Duration::from_secs(5),
        ));
        let server = HttpServer::new(move || {
            App::new()
                .app_data(state.clone())
                .configure(configure_routes)
        })
        .workers(1)
        .listen(listener)
        .unwrap()
        .run();
        let handle = server.handle();
        actix_web::rt::spawn(server);

        // 1. Early 401 while client pushes many chunks: proxy returns 401 immediately and aborts upstream chunked stream.
        let mut client1 = tokio::net::TcpStream::connect(addr).await.unwrap();
        client1
            .write_all(
                format!(
                    "POST /api/upload HTTP/1.1\r\nHost: {addr}\r\nTransfer-Encoding: chunked\r\n\r\n"
                )
                .as_bytes(),
            )
            .await
            .unwrap();
        let chunk_frame = format!("{:x}\r\n{}\r\n", 8192, "a".repeat(8192));
        for _ in 0..16 {
            if client1.write_all(chunk_frame.as_bytes()).await.is_err() {
                break;
            }
        }
        let mut resp1 = Vec::new();
        tokio::time::timeout(Duration::from_secs(2), client1.read_to_end(&mut resp1))
            .await
            .expect("401 response timed out")
            .unwrap();
        let resp1_str = String::from_utf8_lossy(&resp1);
        assert!(resp1_str.starts_with("HTTP/1.1 401 "), "{resp1_str}");
        assert!(
            resp1_str.to_ascii_lowercase().contains("connection: close"),
            "{resp1_str}"
        );
        drop(client1);

        // 2. Early 200 OK while client stalls mid-body: state.api_timeout (200 ms) triggers 504 Gateway Timeout.
        let mut client2 = tokio::net::TcpStream::connect(addr).await.unwrap();
        client2
            .write_all(
                format!(
                    "POST /api/upload HTTP/1.1\r\nHost: {addr}\r\nTransfer-Encoding: chunked\r\n\r\n4\r\nabcd\r\n"
                )
                .as_bytes(),
            )
            .await
            .unwrap();
        let mut resp2 = Vec::new();
        tokio::time::timeout(Duration::from_secs(2), client2.read_to_end(&mut resp2))
            .await
            .expect("504 response timed out")
            .unwrap();
        let resp2_str = String::from_utf8_lossy(&resp2);
        assert!(resp2_str.starts_with("HTTP/1.1 504 "), "{resp2_str}");
        assert!(
            resp2_str.ends_with("Request payload timed out"),
            "{resp2_str}"
        );
        drop(client2);

        upstream_task.await.unwrap();
        handle.stop(true).await;
    }

    #[actix_web::test]
    async fn health_is_embedded_json_and_never_cached() {
        let app = test::init_service(
            App::new().route("/system-update-health.json", web::get().to(update_health)),
        )
        .await;
        let response = test::call_service(
            &app,
            test::TestRequest::get()
                .uri("/system-update-health.json")
                .to_request(),
        )
        .await;
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(response.headers().get("cache-control").unwrap(), "no-store");
        assert_eq!(
            response.headers().get("content-type").unwrap(),
            "application/json"
        );
        let bytes = test::read_body(response).await;
        let text = std::str::from_utf8(&bytes).unwrap();
        assert!(text.contains(env!("PKG_VERSION")));
        assert!(text.contains("sourceCommit"));
        assert!(text.contains("maintenanceProtocol"));
    }

    #[actix_web::test]
    async fn stale_chunk_is_404_and_spa_page_is_not_cached() {
        let app =
            test::init_service(App::new().route("/{filename:.*}", web::get().to(static_files)))
                .await;
        let missing = test::call_service(
            &app,
            test::TestRequest::get()
                .uri("/missing-old-chunk.js")
                .to_request(),
        )
        .await;
        assert_eq!(missing.status(), StatusCode::NOT_FOUND);
        let page =
            test::call_service(&app, test::TestRequest::get().uri("/devices").to_request()).await;
        assert_eq!(page.status(), StatusCode::OK);
        assert_eq!(page.headers().get("cache-control").unwrap(), "no-store");
    }

    #[actix_web::test]
    async fn proxy_preserves_health_path_and_query_and_recovers_after_unavailability() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();
        let state = web::Data::new(AppState::new(
            &format!("http://{addr}"),
            false,
            Duration::from_secs(2),
            Duration::from_secs(2),
        ));
        let app = test::init_service(
            App::new()
                .app_data(state)
                .route("/api/{path:.*}", web::route().to(api_proxy)),
        )
        .await;
        drop(listener);
        let failed = test::call_service(
            &app,
            test::TestRequest::get()
                .uri("/api/system-update/health")
                .to_request(),
        )
        .await;
        assert_eq!(failed.status(), StatusCode::BAD_GATEWAY);
        assert_eq!(
            test::read_body(failed).await,
            "Backend temporarily unavailable"
        );
        let server = HttpServer::new(|| {
            App::new().route(
                "/api/system-update/health",
                web::get().to(|req: HttpRequest| async move {
                    HttpResponse::Ok().body(req.uri().to_string())
                }),
            )
        })
        .workers(1)
        .bind(addr)
        .unwrap()
        .run();
        let handle = server.handle();
        actix_web::rt::spawn(server);
        let recovered = test::call_service(
            &app,
            test::TestRequest::get()
                .uri("/api/system-update/health?probe=ready")
                .to_request(),
        )
        .await;
        assert_eq!(recovered.status(), StatusCode::OK);
        assert_eq!(
            test::read_body(recovered).await,
            "/api/system-update/health?probe=ready"
        );
        handle.stop(true).await;
    }
}
