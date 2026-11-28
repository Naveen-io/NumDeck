use crate::keyboard::WorkerMessage;
use crate::types::{AudioOsdEvent, LinkSettings, LinkStatus, ALL_NUMPAD_KEYS};
use crate::AppContext;
use crossbeam_channel::{unbounded, Sender};
use parking_lot::{Mutex, RwLock};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream, UdpSocket};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};

const MOBILE_HUD_HTML: &str = include_str!("mobile_hud.html");
const WS_GUID: &str = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MAX_CLIENTS: usize = 16;

#[derive(Debug, Clone, Serialize)]
pub struct LinkKeyPayload {
    pub key_id: String,
    pub label: String,
    pub icon: String,
    pub color: Option<String>,
    pub has_action: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct LinkStatePayload {
    #[serde(rename = "type")]
    pub msg_type: &'static str,
    pub profile_id: String,
    pub profile_name: String,
    pub active_layer: u8,
    pub deck_mode: bool,
    pub allow_touch_trigger: bool,
    pub link_orientation: String,
    pub keys: HashMap<String, LinkKeyPayload>,
}

#[derive(Debug, Deserialize)]
struct ClientIncomingMsg {
    #[serde(rename = "type")]
    msg_type: String,
    key_id: Option<String>,
}

struct ActiveClient {
    id: u64,
    tx: Sender<String>,
    stream: TcpStream,
}

pub struct LinkServer {
    app: AppHandle,
    settings: Arc<RwLock<LinkSettings>>,
    running: Arc<AtomicBool>,
    bound_port: Arc<AtomicU64>,
    last_error: Arc<RwLock<Option<String>>>,
    clients: Arc<Mutex<Vec<ActiveClient>>>,
    next_client_id: Arc<AtomicU64>,
    accept_thread: Mutex<Option<thread::JoinHandle<()>>>,
}

impl LinkServer {
    pub fn new(app: AppHandle, initial_settings: LinkSettings) -> Self {
        let server = Self {
            app,
            settings: Arc::new(RwLock::new(initial_settings.clone())),
            running: Arc::new(AtomicBool::new(false)),
            bound_port: Arc::new(AtomicU64::new(initial_settings.port as u64)),
            last_error: Arc::new(RwLock::new(None)),
            clients: Arc::new(Mutex::new(Vec::new())),
            next_client_id: Arc::new(AtomicU64::new(1)),
            accept_thread: Mutex::new(None),
        };

        if initial_settings.enabled {
            server.start_server();
        }

        server
    }

    pub fn update_settings(&self, new_settings: LinkSettings) {
        let prev = self.settings.read().clone();
        *self.settings.write() = new_settings.clone();

        if !new_settings.enabled {
            self.stop_server();
        } else if !self.running.load(Ordering::SeqCst) || prev.port != new_settings.port {
            self.stop_server();
            self.start_server();
        } else {
            // Update running clients if allow_touch_trigger or PIN changed
            self.broadcast_current_state();
        }
        self.emit_status_event();
    }

    pub fn get_status(&self) -> LinkStatus {
        let cfg = self.settings.read().clone();
        let is_running = self.running.load(Ordering::SeqCst);
        let port = if is_running {
            self.bound_port.load(Ordering::SeqCst) as u16
        } else {
            cfg.port
        };
        let available_ips = detect_all_local_ips();
        let ip = available_ips
            .first()
            .cloned()
            .unwrap_or_else(|| "127.0.0.1".to_string());
        let base_url = format!("http://{}:{}", ip, port);
        let url = if cfg.require_pin && !cfg.pin.is_empty() {
            format!("{}/?pin={}", base_url, cfg.pin)
        } else {
            base_url.clone()
        };
        let connected_clients = self.clients.lock().len();
        let error = self.last_error.read().clone();

        LinkStatus {
            running: is_running,
            url,
            base_url,
            ip,
            available_ips,
            port,
            pin: cfg.pin,
            require_pin: cfg.require_pin,
            connected_clients,
            error,
        }
    }

    pub fn emit_status_event(&self) {
        let status = self.get_status();
        let _ = self.app.emit("link-status-changed", status);
    }

    pub fn broadcast_current_state(&self) {
        if !self.running.load(Ordering::SeqCst) || self.clients.lock().is_empty() {
            return;
        }
        if let Some(payload) = self.build_state_json() {
            self.broadcast_raw(&payload);
        }
    }

    pub fn broadcast_key_triggered(&self, key_id: &str) {
        if !self.running.load(Ordering::SeqCst) || self.clients.lock().is_empty() {
            return;
        }
        let msg = serde_json::json!({
            "type": "key_triggered",
            "key_id": key_id
        })
        .to_string();
        self.broadcast_raw(&msg);
    }

    pub fn broadcast_audio_osd(&self, osd: &AudioOsdEvent) {
        if !self.running.load(Ordering::SeqCst) || self.clients.lock().is_empty() {
            return;
        }
        let msg = serde_json::json!({
            "type": "audio_osd",
            "display_name": osd.display_name,
            "icon": osd.icon,
            "volume": osd.volume,
            "is_muted": osd.is_muted,
            "active": osd.active,
        })
        .to_string();
        self.broadcast_raw(&msg);
    }

    fn broadcast_raw(&self, msg: &str) {
        let mut guard = self.clients.lock();
        guard.retain(|c| c.tx.send(msg.to_string()).is_ok());
    }

    fn build_state_json(&self) -> Option<String> {
        let ctx = self.app.try_state::<AppContext>()?;
        let data = ctx.data.read().clone();
        let link_cfg = self.settings.read().clone();

        let (deck_mode, active_layer, active_profile, active_folder_id) =
            if let Some(engine) = ctx.engine.read().as_ref() {
                let st = engine.state();
                let mode = *st.mode.read() == crate::types::EngineMode::Deck;
                let layer = *st.active_layer.read();
                let prof = st.active_profile.read().clone();
                let folder = st.active_folder_id.read().clone();
                (mode, layer, prof, folder)
            } else {
                let prof = data
                    .profiles
                    .iter()
                    .find(|p| p.id == data.settings.active_profile_id)
                    .or_else(|| data.profiles.first())
                    .cloned()?;
                (
                    data.settings.deck_mode,
                    data.settings.active_layer,
                    prof,
                    data.settings.active_folder_id.clone(),
                )
            };

        let mut keys_map = HashMap::new();
        for &kid in ALL_NUMPAD_KEYS {
            let assign = if active_layer == 1 {
                active_profile
                    .layer_b_keys
                    .get(kid)
                    .or_else(|| active_profile.keys.get(kid))
            } else if let Some(fid) = active_folder_id.as_ref() {
                active_profile
                    .folders
                    .iter()
                    .find(|f| &f.id == fid)
                    .and_then(|f| f.keys.get(kid))
                    .or_else(|| active_profile.keys.get(kid))
            } else {
                active_profile.keys.get(kid)
            };

            if let Some(a) = assign {
                keys_map.insert(
                    kid.to_string(),
                    LinkKeyPayload {
                        key_id: kid.to_string(),
                        label: a.label.clone(),
                        icon: a.icon.clone(),
                        color: a.color.clone(),
                        has_action: a.action.is_some(),
                    },
                );
            }
        }

        let payload = LinkStatePayload {
            msg_type: "state",
            profile_id: active_profile.id,
            profile_name: active_profile.name,
            active_layer,
            deck_mode,
            allow_touch_trigger: link_cfg.allow_touch_trigger,
            link_orientation: link_cfg.orientation,
            keys: keys_map,
        };

        serde_json::to_string(&payload).ok()
    }

    fn start_server(&self) {
        if self.running.load(Ordering::SeqCst) {
            return;
        }
        let cfg = self.settings.read().clone();
        let start_port = if cfg.port < 1024 { 3789 } else { cfg.port };

        let mut bound_listener: Option<TcpListener> = None;
        let mut actual_port = start_port;

        // Try requested port, or up to +8 sequential ports if busy
        for offset in 0..=8 {
            let candidate = start_port.saturating_add(offset);
            if let Ok(listener) = TcpListener::bind(("0.0.0.0", candidate)) {
                actual_port = candidate;
                bound_listener = Some(listener);
                break;
            }
        }

        let Some(listener) = bound_listener else {
            let err_msg = format!("Unable to bind port {} (and fallbacks) for NumDeck Link", start_port);
            log::error!("{}", err_msg);
            *self.last_error.write() = Some(err_msg);
            self.running.store(false, Ordering::SeqCst);
            return;
        };

        *self.last_error.write() = None;
        self.bound_port.store(actual_port as u64, Ordering::SeqCst);
        self.running.store(true, Ordering::SeqCst);
        log::info!("NumDeck Link HTTP/WebSocket server listening on 0.0.0.0:{}", actual_port);

        let app = self.app.clone();
        let settings = Arc::clone(&self.settings);
        let running = Arc::clone(&self.running);
        let clients = Arc::clone(&self.clients);
        let next_client_id = Arc::clone(&self.next_client_id);

        let handle = thread::Builder::new()
            .name("numdeck-link-accept".to_string())
            .spawn(move || {
                for stream_res in listener.incoming() {
                    if !running.load(Ordering::SeqCst) {
                        break;
                    }
                    let Ok(stream) = stream_res else { continue };
                    let app_c = app.clone();
                    let settings_c = Arc::clone(&settings);
                    let running_c = Arc::clone(&running);
                    let clients_c = Arc::clone(&clients);
                    let id_c = Arc::clone(&next_client_id);

                    let _ = thread::Builder::new()
                        .name("numdeck-link-client".to_string())
                        .spawn(move || {
                            handle_connection(stream, app_c, settings_c, running_c, clients_c, id_c);
                        });
                }
                log::info!("NumDeck Link accept loop stopped.");
            })
            .ok();

        *self.accept_thread.lock() = handle;
    }

    pub fn stop_server(&self) {
        let was_running = self.running.swap(false, Ordering::SeqCst);
        if was_running {
            let port = self.bound_port.load(Ordering::SeqCst) as u16;
            // Wake blocking accept() immediately
            let _ = TcpStream::connect_timeout(
                &format!("127.0.0.1:{}", port).parse().unwrap(),
                Duration::from_millis(100),
            );
        }

        // Shutdown all connected WebSocket clients
        let active: Vec<ActiveClient> = {
            let mut g = self.clients.lock();
            std::mem::take(&mut *g)
        };
        for client in active {
            let _ = client.stream.shutdown(Shutdown::Both);
            drop(client.tx);
        }

        if let Some(handle) = self.accept_thread.lock().take() {
            let _ = handle.join();
        }
    }
}

impl Drop for LinkServer {
    fn drop(&mut self) {
        self.stop_server();
    }
}

fn handle_connection(
    mut stream: TcpStream,
    app: AppHandle,
    settings: Arc<RwLock<LinkSettings>>,
    running: Arc<AtomicBool>,
    clients: Arc<Mutex<Vec<ActiveClient>>>,
    next_client_id: Arc<AtomicU64>,
) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let mut buf = [0u8; 8192];
    let mut total = 0usize;

    loop {
        match stream.read(&mut buf[total..]) {
            Ok(0) => return,
            Ok(n) => {
                total += n;
                if let Some(_) = find_header_end(&buf[..total]) {
                    break;
                }
                if total >= buf.len() {
                    return;
                }
            }
            Err(_) => return,
        }
    }

    let req_str = String::from_utf8_lossy(&buf[..total]);
    let mut lines = req_str.lines();
    let Some(request_line) = lines.next() else { return };
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let raw_target = parts.next().unwrap_or("/");

    if method != "GET" && method != "HEAD" {
        let _ = stream.write_all(b"HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        let _ = stream.flush();
        let _ = stream.shutdown(Shutdown::Write);
        return;
    }

    let (path, query) = match raw_target.split_once('?') {
        Some((p, q)) => (p, q),
        None => (raw_target, ""),
    };

    let mut headers: HashMap<String, String> = HashMap::new();
    for line in lines {
        if line.is_empty() {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            headers.insert(k.trim().to_lowercase(), v.trim().to_string());
        }
    }

    if path == "/health" {
        let health_body = b"{\"ok\":true,\"service\":\"numdeck-link\"}";
        let head = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
            health_body.len()
        );
        let _ = stream.write_all(head.as_bytes());
        if method == "GET" {
            let _ = stream.write_all(health_body);
        }
        let _ = stream.flush();
        let _ = stream.shutdown(Shutdown::Write);
        return;
    }

    let is_ws = headers
        .get("upgrade")
        .map(|v| v.to_lowercase().contains("websocket"))
        .unwrap_or(false)
        && path == "/ws";

    if !is_ws {
        // Serve the self-contained Mobile Web HUD HTML
        let body = MOBILE_HUD_HTML.as_bytes();
        let resp_head = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
            body.len()
        );
        let _ = stream.write_all(resp_head.as_bytes());
        if method == "GET" {
            let _ = stream.write_all(body);
        }
        let _ = stream.flush();
        let _ = stream.shutdown(Shutdown::Write);
        log::info!("NumDeck Link served {} {} ({} bytes)", method, path, body.len());
        return;
    }

    let Some(ws_key) = headers.get("sec-websocket-key") else {
        let _ = stream.write_all(b"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n");
        return;
    };

    let accept_val = compute_ws_accept(ws_key);
    let upgrade_resp = format!(
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {}\r\n\r\n",
        accept_val
    );
    if stream.write_all(upgrade_resp.as_bytes()).is_err() {
        return;
    }

    // Check PIN before adding client
    let provided_pin = extract_query_param(query, "pin").unwrap_or_default();
    let cfg = settings.read().clone();
    if cfg.require_pin && provided_pin != cfg.pin {
        let auth_err = serde_json::json!({
            "type": "auth_required",
            "reason": "PIN mismatch. Check the 4-digit PIN displayed in NumDeck."
        })
        .to_string();
        let _ = write_ws_frame(&mut stream, 0x1, auth_err.as_bytes());
        let _ = write_ws_frame(&mut stream, 0x8, &[]);
        let _ = stream.flush();
        let _ = stream.shutdown(Shutdown::Write);
        return;
    }

    // Clear read timeout for persistent WebSocket session
    let _ = stream.set_read_timeout(None);

    let client_id = next_client_id.fetch_add(1, Ordering::SeqCst);
    let Ok(mut write_stream) = stream.try_clone() else { return };
    let Ok(shutdown_stream) = stream.try_clone() else { return };
    let (tx, rx) = unbounded::<String>();

    {
        let mut guard = clients.lock();
        if guard.len() >= MAX_CLIENTS {
            let _ = write_ws_frame(&mut stream, 0x8, &[]);
            return;
        }
        guard.push(ActiveClient {
            id: client_id,
            tx: tx.clone(),
            stream: shutdown_stream,
        });
    }

    // Notify UI of updated client count + push initial state
    if let Some(ctx) = app.try_state::<AppContext>() {
        if let Some(link) = ctx.link_server.read().as_ref() {
            link.emit_status_event();
            if let Some(init_json) = link.build_state_json() {
                let _ = tx.send(init_json);
            }
        }
    }

    // Dedicated zero-polling writer thread for this client
    let writer_handle = thread::Builder::new()
        .name(format!("numdeck-link-wr-{}", client_id))
        .spawn(move || {
            while let Ok(msg) = rx.recv() {
                if write_ws_frame(&mut write_stream, 0x1, msg.as_bytes()).is_err() {
                    break;
                }
            }
        })
        .ok();

    // Blocking reader loop for client commands / Ping / Close
    while running.load(Ordering::SeqCst) {
        let Some((opcode, payload)) = read_ws_frame(&mut stream) else {
            break;
        };

        match opcode {
            0x8 => {
                // RFC 6455 close handshake reply before closing TCP
                let _ = write_ws_frame(&mut stream, 0x8, &[]);
                break;
            }
            0x9 => {
                // RFC 6455 Pong frame (opcode 0xA)
                let _ = write_ws_frame(&mut stream, 0xA, &payload);
            }
            0x1 => {
                // Text frame command from phone
                if let Ok(text) = std::str::from_utf8(&payload) {
                    if let Ok(cmd) = serde_json::from_str::<ClientIncomingMsg>(text) {
                        if cmd.msg_type == "ping" {
                            let _ = tx.send("{\"type\":\"pong\"}".to_string());
                        } else {
                            handle_remote_command(&app, &settings, cmd);
                        }
                    }
                }
            }
            _ => {}
        }
    }

    let _ = stream.shutdown(Shutdown::Both);
    drop(tx);
    if let Some(wh) = writer_handle {
        let _ = wh.join();
    }

    {
        let mut guard = clients.lock();
        guard.retain(|c| c.id != client_id);
    }

    if let Some(ctx) = app.try_state::<AppContext>() {
        if let Some(link) = ctx.link_server.read().as_ref() {
            link.emit_status_event();
        }
    }
}

fn handle_remote_command(
    app: &AppHandle,
    settings: &Arc<RwLock<LinkSettings>>,
    cmd: ClientIncomingMsg,
) {
    if !settings.read().allow_touch_trigger {
        return;
    }
    let Some(ctx) = app.try_state::<AppContext>() else { return };

    match cmd.msg_type.as_str() {
        "trigger_key" => {
            if let Some(key_id) = cmd.key_id {
                if let Some(engine) = ctx.engine.read().as_ref() {
                    let st = engine.state();
                    let active_layer = *st.active_layer.read();
                    let profile = st.active_profile.read();
                    let active_folder = st.active_folder_id.read();

                    let assign = if active_layer == 1 {
                        profile.layer_b_keys.get(&key_id).or_else(|| profile.keys.get(&key_id))
                    } else if let Some(fid) = active_folder.as_ref() {
                        profile
                            .folders
                            .iter()
                            .find(|f| &f.id == fid)
                            .and_then(|f| f.keys.get(&key_id))
                            .or_else(|| profile.keys.get(&key_id))
                    } else {
                        profile.keys.get(&key_id)
                    }
                    .cloned();

                    drop(profile);
                    drop(active_folder);

                    if let Some(a) = assign {
                        if let Some(action) = a.action {
                            let _ = engine.worker_tx.send(WorkerMessage::ExecuteAction {
                                key_id,
                                action,
                            });
                        }
                    }
                }
            }
        }
        "toggle_layer" => {
            if let Some(engine) = ctx.engine.read().as_ref() {
                let st = engine.state();
                let mut layer = st.active_layer.write();
                *layer = if *layer == 0 { 1 } else { 0 };
                let new_layer = *layer;
                drop(layer);
                let _ = app.emit("layer-changed", new_layer);
                if let Some(link) = ctx.link_server.read().as_ref() {
                    link.broadcast_current_state();
                }
            }
        }
        "toggle_deck_mode" => {
            let new_is_deck = if let Some(engine) = ctx.engine.read().as_ref() {
                let st = engine.state();
                let mut mode = st.mode.write();
                let next = if *mode == crate::types::EngineMode::Deck {
                    crate::types::EngineMode::Normal
                } else {
                    crate::types::EngineMode::Deck
                };
                *mode = next;
                next == crate::types::EngineMode::Deck
            } else {
                false
            };

            {
                let mut data = ctx.data.write();
                data.settings.deck_mode = new_is_deck;
                let _ = ctx.config_manager.save(&data);
            }
            let _ = app.emit("deck-mode-changed", new_is_deck);
            if let Some(link) = ctx.link_server.read().as_ref() {
                link.broadcast_current_state();
            }
        }
        _ => {}
    }
}

fn find_header_end(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n").map(|p| p + 4)
}

fn extract_query_param(query: &str, name: &str) -> Option<String> {
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            if k == name {
                return Some(v.to_string());
            }
        }
    }
    None
}

/// Discovers active local LAN IPv4 addresses sorted by usefulness (Wi-Fi/Ethernet LAN first)
pub fn detect_all_local_ips() -> Vec<String> {
    let mut ips: Vec<String> = Vec::new();
    let probe_targets = [
        "8.8.8.8:80",
        "1.1.1.1:80",
        "192.168.1.1:80",
        "192.168.0.1:80",
        "192.168.137.1:80",
        "192.168.43.1:80",
        "172.20.10.1:80",
        "10.0.0.1:80",
    ];
    for target in probe_targets {
        if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
            if sock.connect(target).is_ok() {
                if let Ok(addr) = sock.local_addr() {
                    let ip = addr.ip().to_string();
                    if !ip.starts_with("127.") && ip != "0.0.0.0" && !ips.contains(&ip) {
                        ips.push(ip);
                    }
                }
            }
        }
    }

    // Prioritize standard LAN subnets (192.168.* and 10.*) over virtual/link-local ranges
    ips.sort_by_key(|ip| {
        if ip.starts_with("192.168.") {
            0
        } else if ip.starts_with("10.") {
            1
        } else if ip.starts_with("172.") {
            2
        } else {
            3
        }
    });

    if ips.is_empty() {
        ips.push("127.0.0.1".to_string());
    }
    ips
}

/// Discovers the primary active LAN IPv4 address using zero-packet OS route resolution
pub fn detect_local_ip() -> String {
    detect_all_local_ips()
        .into_iter()
        .next()
        .unwrap_or_else(|| "127.0.0.1".to_string())
}

// ---------------------------------------------------------------------------
// Minimal Zero-Dependency RFC 6455 SHA-1 + Base64 + Frame Codec
// ---------------------------------------------------------------------------

pub fn compute_ws_accept(client_key: &str) -> String {
    let input = format!("{}{}", client_key.trim(), WS_GUID);
    let digest = sha1_digest(input.as_bytes());
    base64_encode(&digest)
}

fn sha1_digest(data: &[u8]) -> [u8; 20] {
    let mut h0: u32 = 0x67452301;
    let mut h1: u32 = 0xEFCDAB89;
    let mut h2: u32 = 0x98BADCFE;
    let mut h3: u32 = 0x10325476;
    let mut h4: u32 = 0xC3D2E1F0;

    let mut msg = data.to_vec();
    let bit_len = (data.len() as u64) * 8;
    msg.push(0x80);
    while (msg.len() % 64) != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in msg.chunks_exact(64) {
        let mut w = [0u32; 80];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[i * 4],
                chunk[i * 4 + 1],
                chunk[i * 4 + 2],
                chunk[i * 4 + 3],
            ]);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }

        let (mut a, mut b, mut c, mut d, mut e) = (h0, h1, h2, h3, h4);
        for (i, &wi) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | ((!b) & d), 0x5A827999u32),
                20..=39 => (b ^ c ^ d, 0x6ED9EBA1u32),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1BBCDCu32),
                _ => (b ^ c ^ d, 0xCA62C1D6u32),
            };
            let temp = a
                .rotate_left(5)
                .wrapping_add(f)
                .wrapping_add(e)
                .wrapping_add(k)
                .wrapping_add(wi);
            e = d;
            d = c;
            c = b.rotate_left(30);
            b = a;
            a = temp;
        }

        h0 = h0.wrapping_add(a);
        h1 = h1.wrapping_add(b);
        h2 = h2.wrapping_add(c);
        h3 = h3.wrapping_add(d);
        h4 = h4.wrapping_add(e);
    }

    let mut out = [0u8; 20];
    out[0..4].copy_from_slice(&h0.to_be_bytes());
    out[4..8].copy_from_slice(&h1.to_be_bytes());
    out[8..12].copy_from_slice(&h2.to_be_bytes());
    out[12..16].copy_from_slice(&h3.to_be_bytes());
    out[16..20].copy_from_slice(&h4.to_be_bytes());
    out
}

fn base64_encode(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((bytes.len() + 2) / 3 * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 0x3F) as usize] as char);
        out.push(TABLE[((n >> 12) & 0x3F) as usize] as char);
        out.push(if chunk.len() > 1 { TABLE[((n >> 6) & 0x3F) as usize] as char } else { '=' });
        out.push(if chunk.len() > 2 { TABLE[(n & 0x3F) as usize] as char } else { '=' });
    }
    out
}

fn write_ws_frame(stream: &mut TcpStream, opcode: u8, payload: &[u8]) -> std::io::Result<()> {
    let mut header = Vec::with_capacity(10);
    header.push(0x80 | (opcode & 0x0F));
    let len = payload.len();
    if len <= 125 {
        header.push(len as u8);
    } else if len <= 65535 {
        header.push(126);
        header.extend_from_slice(&(len as u16).to_be_bytes());
    } else {
        header.push(127);
        header.extend_from_slice(&(len as u64).to_be_bytes());
    }
    stream.write_all(&header)?;
    if !payload.is_empty() {
        stream.write_all(payload)?;
    }
    stream.flush()
}

fn read_ws_frame(stream: &mut TcpStream) -> Option<(u8, Vec<u8>)> {
    let mut b = [0u8; 2];
    stream.read_exact(&mut b).ok()?;
    let opcode = b[0] & 0x0F;
    let masked = (b[1] & 0x80) != 0;
    let len_code = b[1] & 0x7F;

    let payload_len: usize = match len_code {
        0..=125 => len_code as usize,
        126 => {
            let mut ext = [0u8; 2];
            stream.read_exact(&mut ext).ok()?;
            u16::from_be_bytes(ext) as usize
        }
        127 => {
            let mut ext = [0u8; 8];
            stream.read_exact(&mut ext).ok()?;
            u64::from_be_bytes(ext) as usize
        }
        _ => return None,
    };

    // Guard against absurd/malicious frame sizes
    if payload_len > 65_536 {
        return None;
    }

    let mask_key = if masked {
        let mut mk = [0u8; 4];
        stream.read_exact(&mut mk).ok()?;
        Some(mk)
    } else {
        None
    };

    let mut payload = vec![0u8; payload_len];
    if payload_len > 0 {
        stream.read_exact(&mut payload).ok()?;
    }

    if let Some(mk) = mask_key {
        for (i, byte) in payload.iter_mut().enumerate() {
            *byte ^= mk[i % 4];
        }
    }

    Some((opcode, payload))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rfc6455_websocket_accept_vector() {
        // Standard RFC 6455 Section 1.3 handshake example
        let accept = compute_ws_accept("dGhlIHNhbXBsZSBub25jZQ==");
        assert_eq!(accept, "s3pPLMBiTxaQ9kYGzzhZRbK+xOo=");
    }

    #[test]
    fn test_query_param_extraction() {
        assert_eq!(extract_query_param("pin=4829", "pin"), Some("4829".to_string()));
        assert_eq!(extract_query_param("foo=1&pin=9921&bar=2", "pin"), Some("9921".to_string()));
        assert_eq!(extract_query_param("", "pin"), None);
    }

    #[test]
    fn test_detect_local_ips_non_empty() {
        let ips = detect_all_local_ips();
        assert!(!ips.is_empty());
    }

    #[test]
    fn test_ws_frame_roundtrip_and_large_payload() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();

        let server = thread::spawn(move || {
            let (mut sock, _) = listener.accept().unwrap();
            let payload = vec![b'x'; 2048];
            write_ws_frame(&mut sock, 0x1, &payload).unwrap();
            let (op, msg) = read_ws_frame(&mut sock).unwrap();
            assert_eq!(op, 0x1);
            assert_eq!(msg, b"ping");
        });

        let mut client = TcpStream::connect(addr).unwrap();
        let (op, data) = read_ws_frame(&mut client).unwrap();
        assert_eq!(op, 0x1);
        assert_eq!(data.len(), 2048);

        // Send masked client frame (RFC 6455 client -> server masking bit 0x80)
        let mask = [0x12, 0x34, 0x56, 0x78];
        let raw = b"ping";
        let mut frame = vec![0x81u8, 0x80 | (raw.len() as u8)];
        frame.extend_from_slice(&mask);
        for (i, b) in raw.iter().enumerate() {
            frame.push(b ^ mask[i % 4]);
        }
        client.write_all(&frame).unwrap();
        client.flush().unwrap();

        server.join().unwrap();
    }
}
