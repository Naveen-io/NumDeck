pub mod actions;
pub mod audio;
pub mod config;
pub mod hud;
pub mod icons;
pub mod keyboard;
pub mod link_server;
pub mod types;

use actions::ActionExecutor;
use config::ConfigManager;
use hud::HudController;
use keyboard::KeyboardEngine;
use link_server::LinkServer;
use parking_lot::RwLock;
use tauri::{
    command,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, State,
};
use types::*;

#[cfg(target_os = "windows")]
use windows_sys::Win32::System::Registry::{
    RegCloseKey, RegDeleteValueW, RegOpenKeyExW, RegSetValueExW, HKEY_CURRENT_USER, KEY_SET_VALUE,
    REG_SZ,
};
#[cfg(target_os = "windows")]
use windows_sys::Win32::UI::Input::KeyboardAndMouse::*;

#[cfg(target_os = "windows")]
pub fn update_startup_registry(enable: bool) -> Result<(), String> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;

    fn to_wide(s: &str) -> Vec<u16> {
        OsStr::new(s).encode_wide().chain(std::iter::once(0)).collect()
    }

    let subkey = to_wide("Software\\Microsoft\\Windows\\CurrentVersion\\Run");
    let mut hkey = std::ptr::null_mut();

    let status = unsafe {
        RegOpenKeyExW(
            HKEY_CURRENT_USER,
            subkey.as_ptr(),
            0,
            KEY_SET_VALUE,
            &mut hkey,
        )
    };

    if status != 0 {
        return Err(format!("Failed to open Run registry key: error code {}", status));
    }

    let value_name = to_wide("NumDeck");

    let result = if enable {
        let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
        let exe_str = format!("\"{}\"", exe_path.to_string_lossy());
        let wide_data = to_wide(&exe_str);
        let byte_len = (wide_data.len() * 2) as u32;

        let set_status = unsafe {
            RegSetValueExW(
                hkey,
                value_name.as_ptr(),
                0,
                REG_SZ,
                wide_data.as_ptr() as *const u8,
                byte_len,
            )
        };
        if set_status == 0 {
            Ok(())
        } else {
            Err(format!("Failed to set registry value: error code {}", set_status))
        }
    } else {
        unsafe {
            let _ = RegDeleteValueW(hkey, value_name.as_ptr());
        }
        Ok(())
    };

    unsafe {
        RegCloseKey(hkey);
    }

    result
}

#[cfg(target_os = "linux")]
pub fn update_startup_registry(enable: bool) -> Result<(), String> {
    let home = std::env::var("HOME").map_err(|e| e.to_string())?;
    let autostart_dir = std::path::PathBuf::from(home).join(".config").join("autostart");
    let desktop_file = autostart_dir.join("numdeck.desktop");

    if enable {
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let content = format!(
            "[Desktop Entry]\nType=Application\nName=NumDeck\nComment=Turn your numpad into a stream deck\nExec={}\nTerminal=false\nCategories=Utility;\n",
            exe.display()
        );
        std::fs::create_dir_all(&autostart_dir).map_err(|e| e.to_string())?;
        std::fs::write(&desktop_file, content).map_err(|e| e.to_string())?;
    } else if desktop_file.exists() {
        let _ = std::fs::remove_file(&desktop_file);
    }
    Ok(())
}

pub struct AppContext {
    pub engine: RwLock<Option<KeyboardEngine>>,
    pub config_manager: ConfigManager,
    pub data: RwLock<AppData>,
    pub hud_ctrl: RwLock<Option<HudController>>,
    pub link_server: RwLock<Option<LinkServer>>,
}

#[command]
fn get_initial_data(context: State<'_, AppContext>) -> Result<AppData, String> {
    Ok(context.data.read().clone())
}

#[command]
fn get_engine_mode(context: State<'_, AppContext>) -> Result<EngineMode, String> {
    if let Some(engine) = context.engine.read().as_ref() {
        Ok(*engine.state().mode.read())
    } else {
        Ok(EngineMode::Normal)
    }
}

#[command]
fn set_engine_mode(
    mode: EngineMode,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<(), String> {
    if let Some(engine) = context.engine.read().as_ref() {
        *engine.state().mode.write() = mode;
        if mode != EngineMode::Calibrating {
            let is_deck = mode == EngineMode::Deck;
            let _ = app.emit("deck-mode-changed", is_deck);
        }
        log::info!("Engine mode set to: {:?}", mode);
    }
    if mode != EngineMode::Calibrating {
        {
            let mut data = context.data.write();
            data.settings.deck_mode = mode == EngineMode::Deck;
            let _ = context.config_manager.save(&data);
        }
        if mode == EngineMode::Deck {
            if let Some(hud) = context.hud_ctrl.read().as_ref() {
                hud.wake_for_key();
            }
        }
        if let Some(link) = context.link_server.read().as_ref() {
            link.broadcast_current_state();
        }
    }
    Ok(())
}

#[command]
#[cfg(target_os = "windows")]
fn get_numlock_state() -> bool {
    unsafe { (GetKeyState(VK_NUMLOCK as i32) & 1) != 0 }
}

#[command]
#[cfg(target_os = "linux")]
fn get_numlock_state() -> bool {
    true
}

#[command]
fn set_active_profile(
    profile_id: String,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<(), String> {
    let mut data = context.data.write();
    let target = data.profiles.iter().find(|p| p.id == profile_id).cloned();

    if let Some(profile) = target {
        data.settings.active_profile_id = profile_id.clone();
        if let Some(engine) = context.engine.read().as_ref() {
            *engine.state().active_profile.write() = profile;
            *engine.state().active_folder_id.write() = None;
            *engine.state().base_profile_id.write() = profile_id.clone();
        }
        let _ = context.config_manager.save(&data);
        drop(data);
        let _ = app.emit("profile-switched", profile_id);
        if let Some(hud) = context.hud_ctrl.read().as_ref() {
            hud.wake_for_key();
        }
        if let Some(link) = context.link_server.read().as_ref() {
            link.broadcast_current_state();
        }
        Ok(())
    } else {
        Err(format!("Profile '{}' not found", profile_id))
    }
}

#[command]
fn save_profiles(
    profiles: Vec<Profile>,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<(), String> {
    {
        let mut data = context.data.write();
        data.profiles = profiles.clone();

        let active_id = data.settings.active_profile_id.clone();
        if let Some(curr) = data.profiles.iter().find(|p| p.id == active_id).cloned() {
            if let Some(engine) = context.engine.read().as_ref() {
                *engine.state().active_profile.write() = curr;
                *engine.state().all_profiles.write() = profiles.clone();
            }
        } else if let Some(engine) = context.engine.read().as_ref() {
            *engine.state().all_profiles.write() = profiles.clone();
        }

        context.config_manager.save(&data)?;
    }

    let _ = app.emit("profiles-updated", profiles);
    if let Some(link) = context.link_server.read().as_ref() {
        link.broadcast_current_state();
    }
    Ok(())
}

#[command]
fn save_settings(
    settings: AppSettings,
    context: State<'_, AppContext>,
) -> Result<(), String> {
    {
        let mut data = context.data.write();
        let old_run_at_startup = data.settings.run_at_startup;
        data.settings = settings.clone();

        if let Some(engine) = context.engine.read().as_ref() {
            engine
                .state()
                .emergency_shortcut_enabled
                .store(settings.emergency_shortcut_enabled, std::sync::atomic::Ordering::Relaxed);
            engine
                .state()
                .sound_feedback
                .store(settings.sound_feedback, std::sync::atomic::Ordering::Relaxed);
            engine
                .state()
                .auto_profile_switching
                .store(settings.auto_profile_switching, std::sync::atomic::Ordering::Relaxed);
            *engine.state().active_layer.write() = settings.active_layer;
            *engine.state().target_keyboard_device.write() = settings.target_keyboard_device.clone();
            engine.update_global_hotkey(settings.global_hotkey.clone());
        }

        if old_run_at_startup != settings.run_at_startup {
            if let Err(e) = update_startup_registry(settings.run_at_startup) {
                log::warn!("Failed to update autostart registry: {}", e);
            }
        }

        context.config_manager.save(&data)?;
    }

    if let Some(hud) = context.hud_ctrl.read().as_ref() {
        hud.apply_settings(settings.hud.clone());
    }
    if let Some(link) = context.link_server.read().as_ref() {
        link.update_settings(settings.link.clone());
    }

    Ok(())
}

#[command]
fn get_active_layer(context: State<'_, AppContext>) -> Result<u8, String> {
    if let Some(engine) = context.engine.read().as_ref() {
        Ok(*engine.state().active_layer.read())
    } else {
        Ok(0)
    }
}

#[command]
fn set_active_layer(
    layer: u8,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<(), String> {
    if let Some(engine) = context.engine.read().as_ref() {
        *engine.state().active_layer.write() = layer;
        let _ = app.emit("layer-changed", layer);
    }
    {
        let mut data = context.data.write();
        data.settings.active_layer = layer;
        let _ = context.config_manager.save(&data);
    }
    if let Some(hud) = context.hud_ctrl.read().as_ref() {
        hud.wake_for_key();
    }
    if let Some(link) = context.link_server.read().as_ref() {
        link.broadcast_current_state();
    }
    Ok(())
}

#[command]
fn get_connected_keyboards() -> Result<Vec<KeyboardDeviceInfo>, String> {
    Ok(keyboard::enumerate_keyboards())
}

#[command]
fn start_detecting_keyboard() -> Result<(), String> {
    keyboard::start_detecting_keyboard();
    Ok(())
}

#[command]
fn stop_detecting_keyboard() -> Result<(), String> {
    keyboard::stop_detecting_keyboard();
    Ok(())
}

#[command]
fn reset_profile_to_default(
    profile_id: String,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<Profile, String> {
    let default_profile = ConfigManager::get_default_profile(&profile_id)
        .ok_or_else(|| format!("Default profile for '{}' not found", profile_id))?;

    let updated_profiles = {
        let mut data = context.data.write();
        if let Some(existing) = data.profiles.iter_mut().find(|p| p.id == profile_id) {
            *existing = default_profile.clone();
        } else {
            data.profiles.push(default_profile.clone());
        }

        if data.settings.active_profile_id == profile_id {
            if let Some(engine) = context.engine.read().as_ref() {
                *engine.state().active_profile.write() = default_profile.clone();
                *engine.state().active_folder_id.write() = None;
            }
        }

        let _ = context.config_manager.save(&data);
        data.profiles.clone()
    };

    let _ = app.emit("profiles-updated", updated_profiles);
    if let Some(link) = context.link_server.read().as_ref() {
        link.broadcast_current_state();
    }
    Ok(default_profile)
}

#[command]
fn reset_all_profiles_to_default(
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<Vec<Profile>, String> {
    let defaults = ConfigManager::get_all_default_profiles();
    {
        let mut data = context.data.write();
        data.profiles = defaults.clone();

        let active_id = data.settings.active_profile_id.clone();
        let active_profile = data
            .profiles
            .iter()
            .find(|p| p.id == active_id)
            .cloned()
            .unwrap_or_else(|| defaults[0].clone());

        if let Some(engine) = context.engine.read().as_ref() {
            *engine.state().active_profile.write() = active_profile;
            *engine.state().active_folder_id.write() = None;
        }

        let _ = context.config_manager.save(&data);
    }

    let _ = app.emit("profiles-updated", defaults.clone());
    if let Some(link) = context.link_server.read().as_ref() {
        link.broadcast_current_state();
    }
    Ok(defaults)
}

#[command]
fn save_calibration(
    calibration: CalibrationProfile,
    context: State<'_, AppContext>,
) -> Result<(), String> {
    let mut data = context.data.write();
    data.calibration = calibration.clone();

    if let Some(engine) = context.engine.read().as_ref() {
        *engine.state().calibration.write() = calibration;
    }

    context.config_manager.save(&data)
}

#[command]
fn reset_calibration_to_default(
    context: State<'_, AppContext>,
) -> Result<CalibrationProfile, String> {
    let default_cal = CalibrationProfile::standard_default();
    let mut data = context.data.write();
    data.calibration = default_cal.clone();

    if let Some(engine) = context.engine.read().as_ref() {
        *engine.state().calibration.write() = default_cal.clone();
    }

    let _ = context.config_manager.save(&data);
    Ok(default_cal)
}

#[command]
fn test_action(
    action: ActionConfig,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<(), String> {
    if let Some(osd) = ActionExecutor::execute_with_osd(action)? {
        let _ = app.emit("audio-osd", osd.clone());
        if let Some(hud) = context.hud_ctrl.read().as_ref() {
            hud.wake_for_volume();
        }
        if let Some(link) = context.link_server.read().as_ref() {
            link.broadcast_audio_osd(&osd);
        }
    }
    Ok(())
}

#[command]
fn browse_executable_file() -> Result<Option<String>, String> {
    icons::browse_executable()
}

#[command]
fn extract_app_icon(path: String) -> Result<String, String> {
    icons::extract_icon_base64(&path)
}

#[command]
fn trigger_deck_key(key_id: String, context: State<'_, AppContext>) -> Result<(), String> {
    if let Some(engine) = context.engine.read().as_ref() {
        let state = engine.state();
        if *state.mode.read() == EngineMode::Deck {
            let profile = state.active_profile.read();
            let active_folder = state.active_folder_id.read();
            let active_layer = *state.active_layer.read();

            let assignment = if active_layer == 1 {
                profile
                    .layer_b_keys
                    .get(&key_id)
                    .or_else(|| profile.keys.get(&key_id))
                    .cloned()
            } else if let Some(folder_id) = active_folder.as_ref() {
                profile
                    .folders
                    .iter()
                    .find(|f| f.id == *folder_id)
                    .and_then(|f| f.keys.get(&key_id))
                    .or_else(|| profile.keys.get(&key_id))
                    .cloned()
            } else {
                profile.keys.get(&key_id).cloned()
            };

            if let Some(assign) = assignment {
                if let Some(action) = assign.action {
                    let _ = engine.worker_tx.send(crate::keyboard::WorkerMessage::ExecuteAction {
                        key_id: key_id.clone(),
                        action,
                    });
                }
            }
        }
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Virtual GoXLR Audio Mixer Commands
// ---------------------------------------------------------------------------

#[command]
fn get_audio_sessions() -> Result<Vec<AudioSessionInfo>, String> {
    audio::list_audio_sessions()
}

#[command]
fn adjust_audio_session(
    target: String,
    operation: String,
    amount: f32,
    context: State<'_, AppContext>,
    app: AppHandle,
) -> Result<AudioOsdEvent, String> {
    let osd = audio::execute_app_volume(&target, &operation, amount)?;
    let _ = app.emit("audio-osd", osd.clone());
    if let Some(hud) = context.hud_ctrl.read().as_ref() {
        hud.wake_for_volume();
    }
    if let Some(link) = context.link_server.read().as_ref() {
        link.broadcast_audio_osd(&osd);
    }
    Ok(osd)
}

#[command]
fn get_goxlr_mixer_template() -> std::collections::HashMap<String, KeyAssignment> {
    ConfigManager::create_goxlr_mixer_keys()
}

// ---------------------------------------------------------------------------
// Smart HUD Commands
// ---------------------------------------------------------------------------

#[command]
fn set_hud_settings(hud: HudSettings, context: State<'_, AppContext>) -> Result<(), String> {
    {
        let mut data = context.data.write();
        data.settings.hud = hud.clone();
        context.config_manager.save(&data)?;
    }
    if let Some(ctrl) = context.hud_ctrl.read().as_ref() {
        ctrl.apply_settings(hud);
    }
    Ok(())
}

#[command]
fn preview_hud(context: State<'_, AppContext>) -> Result<(), String> {
    if let Some(ctrl) = context.hud_ctrl.read().as_ref() {
        ctrl.preview();
    }
    Ok(())
}

#[command]
fn save_hud_custom_position(
    x: i32,
    y: i32,
    context: State<'_, AppContext>,
) -> Result<(), String> {
    let updated_hud = {
        let mut data = context.data.write();
        data.settings.hud.dock_position = "custom".to_string();
        data.settings.hud.custom_x = Some(x);
        data.settings.hud.custom_y = Some(y);
        let _ = context.config_manager.save(&data);
        data.settings.hud.clone()
    };
    if let Some(ctrl) = context.hud_ctrl.read().as_ref() {
        ctrl.apply_settings(updated_hud);
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// NumDeck Link (Mobile/Tablet Web HUD) Commands
// ---------------------------------------------------------------------------

#[command]
fn get_link_status(context: State<'_, AppContext>) -> Result<LinkStatus, String> {
    if let Some(link) = context.link_server.read().as_ref() {
        Ok(link.get_status())
    } else {
        Ok(LinkStatus::default())
    }
}

#[command]
fn set_link_settings(link: LinkSettings, context: State<'_, AppContext>) -> Result<LinkStatus, String> {
    {
        let mut data = context.data.write();
        data.settings.link = link.clone();
        context.config_manager.save(&data)?;
    }
    if let Some(server) = context.link_server.read().as_ref() {
        server.update_settings(link);
        Ok(server.get_status())
    } else {
        Ok(LinkStatus::default())
    }
}

#[command]
fn regenerate_link_pin(context: State<'_, AppContext>) -> Result<LinkStatus, String> {
    let new_pin = generate_random_pin();
    let updated_link = {
        let mut data = context.data.write();
        data.settings.link.pin = new_pin;
        let _ = context.config_manager.save(&data);
        data.settings.link.clone()
    };
    if let Some(server) = context.link_server.read().as_ref() {
        server.update_settings(updated_link);
        Ok(server.get_status())
    } else {
        Ok(LinkStatus::default())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let config_manager = ConfigManager::new();
    let app_data = config_manager.load();

    let context = AppContext {
        engine: RwLock::new(None),
        config_manager,
        data: RwLock::new(app_data.clone()),
        hud_ctrl: RwLock::new(None),
        link_server: RwLock::new(None),
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::new().build())
        .manage(context)
        .setup(move |app| {
            let app_handle = app.handle().clone();
            let app_context = app.state::<AppContext>();

            // Ensure autostart setting is synchronized
            if app_data.settings.run_at_startup {
                if let Err(e) = update_startup_registry(true) {
                    log::warn!("Initial autostart registry check failed: {}", e);
                }
            }

            // Find current active profile
            let active_id = app_data.settings.active_profile_id.clone();
            let active_profile = app_data
                .profiles
                .iter()
                .find(|p| p.id == active_id)
                .cloned()
                .unwrap_or_else(|| {
                    app_data
                        .profiles
                        .first()
                        .cloned()
                        .expect("At least one profile must exist")
                });

            // 1. Start Authoritative WH_KEYBOARD_LL Engine
            let engine = KeyboardEngine::start(
                app_handle.clone(),
                app_data.calibration.clone(),
                active_profile,
                app_data.profiles.clone(),
                app_data.settings.deck_mode,
                app_data.settings.target_keyboard_device.clone(),
                app_data.settings.global_hotkey.clone(),
                app_data.settings.auto_profile_switching,
                app_data.settings.active_layer,
            );
            *app_context.engine.write() = Some(engine);

            // 2. Start Smart HUD Controller
            let hud_ctrl = HudController::start(app_handle.clone(), app_data.settings.hud.clone());
            *app_context.hud_ctrl.write() = Some(hud_ctrl);

            // 3. Start NumDeck Link Server (only opens socket when link.enabled == true)
            let link_server = LinkServer::new(app_handle.clone(), app_data.settings.link.clone());
            *app_context.link_server.write() = Some(link_server);

            // Configure System Tray
            let open_i = MenuItem::with_id(app, "open", "Open NumDeck", true, None::<&str>)?;
            let toggle_deck_i = MenuItem::with_id(app, "toggle_deck", "Toggle Deck Mode", true, None::<&str>)?;
            let toggle_hud_i = MenuItem::with_id(app, "toggle_hud", "Toggle Smart HUD", true, None::<&str>)?;
            let exit_i = MenuItem::with_id(app, "exit", "Exit NumDeck", true, None::<&str>)?;
            let tray_menu = Menu::with_items(app, &[&open_i, &toggle_deck_i, &toggle_hud_i, &exit_i])?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&tray_menu)
                .tooltip("NumDeck")
                .on_menu_event(|app, event| {
                    match event.id.as_ref() {
                        "open" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.unminimize();
                                let _ = window.set_focus();
                            }
                        }
                        "toggle_deck" => {
                            if let Some(context) = app.try_state::<AppContext>() {
                                let target_mode = if let Some(engine) = context.engine.read().as_ref() {
                                    let current = *engine.state().mode.read();
                                    let target = if current == EngineMode::Deck {
                                        EngineMode::Normal
                                    } else {
                                        EngineMode::Deck
                                    };
                                    *engine.state().mode.write() = target;
                                    let is_deck = target == EngineMode::Deck;
                                    let _ = app.emit("deck-mode-changed", is_deck);
                                    target
                                } else {
                                    EngineMode::Normal
                                };

                                {
                                    let mut data = context.data.write();
                                    data.settings.deck_mode = target_mode == EngineMode::Deck;
                                    let _ = context.config_manager.save(&data);
                                }
                                if target_mode == EngineMode::Deck {
                                    if let Some(hud) = context.hud_ctrl.read().as_ref() {
                                        hud.wake_for_key();
                                    }
                                }
                                if let Some(link) = context.link_server.read().as_ref() {
                                    link.broadcast_current_state();
                                }
                            }
                        }
                        "toggle_hud" => {
                            if let Some(context) = app.try_state::<AppContext>() {
                                let next_hud = {
                                    let mut data = context.data.write();
                                    data.settings.hud.mode = match data.settings.hud.mode {
                                        HudMode::Off => HudMode::Pinned,
                                        HudMode::Pinned => HudMode::Peek,
                                        HudMode::Peek => HudMode::Off,
                                    };
                                    let _ = context.config_manager.save(&data);
                                    data.settings.hud.clone()
                                };
                                if let Some(hud) = context.hud_ctrl.read().as_ref() {
                                    hud.apply_settings(next_hud);
                                }
                            }
                        }
                        "exit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }

            let _ = tray_builder.build(app)?;

            log::info!("NumDeck Backend initialized successfully (with Audio Mixer, Smart HUD, and Link).");
            Ok(())
        })
        .on_window_event(|window, event| {
            let label = window.label();
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    if label == "main" {
                        let app = window.app_handle();
                        if let Some(context) = app.try_state::<AppContext>() {
                            let minimize_to_tray = context.data.read().settings.minimize_to_tray;
                            if minimize_to_tray {
                                api.prevent_close();
                                let _ = window.hide();
                            } else {
                                app.exit(0);
                            }
                        }
                    } else {
                        // Never exit main app when HUD window receives close request
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
                tauri::WindowEvent::Moved(pos) => {
                    if label == "hud" {
                        let app = window.app_handle();
                        if let Some(context) = app.try_state::<AppContext>() {
                            let mut data = context.data.write();
                            if data.settings.hud.dock_position == "custom" {
                                data.settings.hud.custom_x = Some(pos.x);
                                data.settings.hud.custom_y = Some(pos.y);
                                let _ = context.config_manager.save(&data);
                            }
                        }
                    }
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_initial_data,
            get_engine_mode,
            set_engine_mode,
            get_numlock_state,
            set_active_profile,
            save_profiles,
            save_settings,
            save_calibration,
            reset_calibration_to_default,
            reset_profile_to_default,
            reset_all_profiles_to_default,
            test_action,
            browse_executable_file,
            extract_app_icon,
            trigger_deck_key,
            get_connected_keyboards,
            start_detecting_keyboard,
            stop_detecting_keyboard,
            get_active_layer,
            set_active_layer,
            get_audio_sessions,
            adjust_audio_session,
            get_goxlr_mixer_template,
            set_hud_settings,
            preview_hud,
            save_hud_custom_position,
            get_link_status,
            set_link_settings,
            regenerate_link_pin
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
