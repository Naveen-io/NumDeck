use crate::types::{HudMode, HudSettings};
use crossbeam_channel::{unbounded, Receiver, RecvTimeoutError, Sender};
use parking_lot::RwLock;
use serde::Serialize;
use std::sync::Arc;
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, Position, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

const HUD_PORTRAIT_WIDTH: f64 = 330.0;
const HUD_PORTRAIT_HEIGHT: f64 = 450.0;
const HUD_LANDSCAPE_WIDTH: f64 = 580.0;
const HUD_LANDSCAPE_HEIGHT: f64 = 260.0;

fn hud_base_dimensions(orientation: &str) -> (f64, f64) {
    if orientation.eq_ignore_ascii_case("landscape") {
        (HUD_LANDSCAPE_WIDTH, HUD_LANDSCAPE_HEIGHT)
    } else {
        (HUD_PORTRAIT_WIDTH, HUD_PORTRAIT_HEIGHT)
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct HudVisibilityEvent {
    pub visible: bool,
    pub volume_only: bool,
}

#[derive(Debug, Clone)]
enum HudCommand {
    WakePeek { volume_only: bool },
    ApplySettings(HudSettings),
    Preview,
    Stop,
}

pub struct HudController {
    app: AppHandle,
    settings: Arc<RwLock<HudSettings>>,
    tx: Sender<HudCommand>,
}

impl HudController {
    pub fn start(app: AppHandle, initial_settings: HudSettings) -> Self {
        let settings = Arc::new(RwLock::new(initial_settings.clone()));
        let (tx, rx) = unbounded::<HudCommand>();

        let app_clone = app.clone();
        let settings_clone = Arc::clone(&settings);

        let _ = thread::Builder::new()
            .name("numdeck-hud-timer".to_string())
            .spawn(move || {
                run_hud_loop(rx, app_clone, settings_clone);
            });

        let ctrl = Self { app, settings, tx };

        // Initialize HUD window state cleanly on startup
        if initial_settings.mode == HudMode::Pinned {
            ctrl.apply_settings(initial_settings);
        }

        ctrl
    }

    pub fn apply_settings(&self, new_settings: HudSettings) {
        *self.settings.write() = new_settings.clone();
        let _ = self.app.emit("hud-settings-changed", new_settings.clone());
        let _ = self.tx.send(HudCommand::ApplySettings(new_settings));
    }

    pub fn wake_for_key(&self) {
        let _ = self.tx.send(HudCommand::WakePeek { volume_only: false });
    }

    pub fn wake_for_volume(&self) {
        let _ = self.tx.send(HudCommand::WakePeek { volume_only: true });
    }

    pub fn preview(&self) {
        let _ = self.tx.send(HudCommand::Preview);
    }

    pub fn stop(&self) {
        let _ = self.tx.send(HudCommand::Stop);
    }
}

impl Drop for HudController {
    fn drop(&mut self) {
        self.stop();
    }
}

fn run_hud_loop(rx: Receiver<HudCommand>, app: AppHandle, settings: Arc<RwLock<HudSettings>>) {
    let mut peek_deadline: Option<Instant> = None;
    let mut current_volume_only = false;

    loop {
        let cmd_res = match peek_deadline {
            None => rx.recv().map_err(|_| RecvTimeoutError::Disconnected),
            Some(deadline) => {
                let now = Instant::now();
                if now >= deadline {
                    Err(RecvTimeoutError::Timeout)
                } else {
                    rx.recv_timeout(deadline - now)
                }
            }
        };

        match cmd_res {
            Ok(HudCommand::Stop) | Err(RecvTimeoutError::Disconnected) => break,

            Ok(HudCommand::ApplySettings(new_cfg)) => {
                *settings.write() = new_cfg.clone();
                match new_cfg.mode {
                    HudMode::Off => {
                        peek_deadline = None;
                        hide_hud_window(&app);
                    }
                    HudMode::Pinned => {
                        peek_deadline = None;
                        current_volume_only = false;
                        show_hud_window(&app, &new_cfg, new_cfg.click_through, false);
                    }
                    HudMode::Peek => {
                        current_volume_only = false;
                        // Briefly peek so user sees the new position/opacity/scale immediately
                        show_hud_window(&app, &new_cfg, true, false);
                        let ms = new_cfg.peek_duration_ms.clamp(800, 10000);
                        peek_deadline = Some(Instant::now() + Duration::from_millis(ms));
                    }
                }
            }

            Ok(HudCommand::Preview) => {
                let cfg = settings.read().clone();
                current_volume_only = false;
                show_hud_window(&app, &cfg, cfg.mode == HudMode::Peek || cfg.click_through, false);
                if cfg.mode != HudMode::Pinned {
                    peek_deadline = Some(Instant::now() + Duration::from_millis(3200));
                }
            }

            Ok(HudCommand::WakePeek { volume_only }) => {
                let cfg = settings.read().clone();
                match cfg.mode {
                    HudMode::Pinned => {
                        current_volume_only = false;
                        show_hud_window(&app, &cfg, cfg.click_through, false);
                    }
                    HudMode::Peek => {
                        // In Peek mode, always show full keypad + OSD bar cleanly
                        current_volume_only = false;
                        show_hud_window(&app, &cfg, true, false);
                        let ms = cfg.peek_duration_ms.clamp(800, 10000);
                        peek_deadline = Some(Instant::now() + Duration::from_millis(ms));
                    }
                    HudMode::Off => {
                        if volume_only && cfg.show_volume_osd {
                            current_volume_only = true;
                            show_hud_window(&app, &cfg, true, true);
                            peek_deadline = Some(Instant::now() + Duration::from_millis(2200));
                        }
                    }
                }
            }

            Err(RecvTimeoutError::Timeout) => {
                peek_deadline = None;
                let cfg = settings.read().clone();
                if cfg.mode != HudMode::Pinned {
                    let _ = app.emit(
                        "hud-visibility",
                        HudVisibilityEvent {
                            visible: false,
                            volume_only: current_volume_only,
                        },
                    );
                    // Wait 200ms for smooth CSS fade-out, aborting hide if new wake arrives mid-fade
                    match rx.recv_timeout(Duration::from_millis(200)) {
                        Ok(next_cmd) => {
                            // Handle immediate follow-up event
                            match next_cmd {
                                HudCommand::Stop => break,
                                HudCommand::WakePeek { volume_only } => {
                                    if cfg.mode == HudMode::Peek || (volume_only && cfg.show_volume_osd) {
                                        let vo = cfg.mode == HudMode::Off && volume_only;
                                        current_volume_only = vo;
                                        show_hud_window(&app, &cfg, true, vo);
                                        let ms = cfg.peek_duration_ms.clamp(800, 10000);
                                        peek_deadline = Some(Instant::now() + Duration::from_millis(ms));
                                    }
                                }
                                HudCommand::Preview => {
                                    current_volume_only = false;
                                    show_hud_window(&app, &cfg, cfg.click_through, false);
                                    peek_deadline = Some(Instant::now() + Duration::from_millis(3200));
                                }
                                HudCommand::ApplySettings(nc) => {
                                    *settings.write() = nc.clone();
                                    if nc.mode == HudMode::Pinned {
                                        show_hud_window(&app, &nc, nc.click_through, false);
                                    } else {
                                        hide_hud_window(&app);
                                    }
                                }
                            }
                        }
                        Err(RecvTimeoutError::Timeout) => {
                            hide_hud_window(&app);
                        }
                        Err(RecvTimeoutError::Disconnected) => break,
                    }
                }
            }
        }
    }
}

fn ensure_hud_window(app: &AppHandle, settings: &HudSettings) -> Option<WebviewWindow> {
    if let Some(win) = app.get_webview_window("hud") {
        return Some(win);
    }

    let scale = settings.scale.clamp(0.75, 1.35) as f64;
    let (base_w, base_h) = hud_base_dimensions(&settings.orientation);
    let width = base_w * scale;
    let height = base_h * scale;

    let mut builder = WebviewWindowBuilder::new(
        app,
        "hud",
        WebviewUrl::App("index.html?window=hud".into()),
    )
    .title("NumDeck HUD")
    .inner_size(width, height)
    .transparent(true)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(false)
    .shadow(false)
    .focused(false)
    .visible(false);

    #[cfg(target_os = "windows")]
    {
        builder = builder.drag_and_drop(false);
    }

    match builder.build() {
        Ok(win) => {
            apply_no_activate_style(&win);
            apply_hud_geometry(&win, settings);
            Some(win)
        }
        Err(e) => {
            log::error!("Failed to build Smart HUD window: {}", e);
            None
        }
    }
}

pub fn apply_hud_geometry(win: &WebviewWindow, settings: &HudSettings) {
    let scale = settings.scale.clamp(0.75, 1.35) as f64;
    let (base_w, base_h) = hud_base_dimensions(&settings.orientation);
    let logical_w = base_w * scale;
    let logical_h = base_h * scale;

    let _ = win.set_size(tauri::Size::Logical(tauri::LogicalSize::new(
        logical_w, logical_h,
    )));

    if settings.dock_position == "custom" {
        if let (Some(cx), Some(cy)) = (settings.custom_x, settings.custom_y) {
            let _ = win.set_position(Position::Physical(PhysicalPosition::new(cx, cy)));
            return;
        }
    }

    if let Ok(Some(monitor)) = win.primary_monitor() {
        let sf = monitor.scale_factor();
        let mon_pos = monitor.position();
        let mon_size = monitor.size();
        let win_w = (logical_w * sf) as i32;
        let win_h = (logical_h * sf) as i32;
        let margin = (22.0 * sf) as i32;
        let taskbar_pad = (54.0 * sf) as i32;

        let (x, y) = match settings.dock_position.as_str() {
            "top_left" => (mon_pos.x + margin, mon_pos.y + margin),
            "top_center" => (
                mon_pos.x + (mon_size.width as i32 - win_w) / 2,
                mon_pos.y + margin,
            ),
            "top_right" => (
                mon_pos.x + mon_size.width as i32 - win_w - margin,
                mon_pos.y + margin,
            ),
            "bottom_left" => (
                mon_pos.x + margin,
                mon_pos.y + mon_size.height as i32 - win_h - taskbar_pad,
            ),
            "bottom_center" => (
                mon_pos.x + (mon_size.width as i32 - win_w) / 2,
                mon_pos.y + mon_size.height as i32 - win_h - taskbar_pad,
            ),
            _ => (
                mon_pos.x + mon_size.width as i32 - win_w - margin,
                mon_pos.y + mon_size.height as i32 - win_h - taskbar_pad,
            ),
        };

        let _ = win.set_position(Position::Physical(PhysicalPosition::new(x, y)));
    }
}

fn show_hud_window(
    app: &AppHandle,
    settings: &HudSettings,
    ignore_cursor: bool,
    volume_only: bool,
) {
    if let Some(win) = ensure_hud_window(app, settings) {
        apply_hud_geometry(&win, settings);
        let _ = win.set_always_on_top(true);
        let _ = win.set_ignore_cursor_events(ignore_cursor);
        show_no_activate(&win);
        let _ = app.emit(
            "hud-visibility",
            HudVisibilityEvent {
                visible: true,
                volume_only,
            },
        );
    }
}

fn hide_hud_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("hud") {
        let _ = app.emit(
            "hud-visibility",
            HudVisibilityEvent {
                visible: false,
                volume_only: false,
            },
        );
        let _ = win.hide();
    }
}

#[cfg(target_os = "windows")]
fn apply_no_activate_style(win: &WebviewWindow) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetWindowLongW, SetWindowLongW, GWL_EXSTYLE, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW,
    };
    if let Ok(hwnd) = win.hwnd() {
        unsafe {
            let ex = GetWindowLongW(hwnd.0 as _, GWL_EXSTYLE);
            SetWindowLongW(
                hwnd.0 as _,
                GWL_EXSTYLE,
                ex | (WS_EX_NOACTIVATE as i32) | (WS_EX_TOOLWINDOW as i32),
            );
        }
    }
}

#[cfg(target_os = "windows")]
fn show_no_activate(win: &WebviewWindow) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_SHOWNOACTIVATE};
    if let Ok(hwnd) = win.hwnd() {
        unsafe {
            ShowWindow(hwnd.0 as _, SW_SHOWNOACTIVATE);
        }
    } else {
        let _ = win.show();
    }
}

#[cfg(not(target_os = "windows"))]
fn apply_no_activate_style(_win: &WebviewWindow) {}

#[cfg(not(target_os = "windows"))]
fn show_no_activate(win: &WebviewWindow) {
    let _ = win.show();
}
