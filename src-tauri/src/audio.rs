use crate::types::{AudioOsdEvent, AudioSessionInfo};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

/// Maps an executable filename or special target ("master", "mic", "active_window")
/// to a friendly display name and matching icon identifier.
pub fn format_target_meta(target: &str) -> (String, String) {
    let lower = target.trim().to_lowercase();
    let stem = lower.strip_suffix(".exe").unwrap_or(&lower);
    match stem {
        "master" => ("Master Audio".to_string(), "Volume2".to_string()),
        "mic" | "microphone" => ("Microphone".to_string(), "Mic".to_string()),
        "active_window" => ("Active App".to_string(), "Activity".to_string()),
        "discord" => ("Discord".to_string(), "discord".to_string()),
        "spotify" => ("Spotify".to_string(), "spotify".to_string()),
        "chrome" => ("Google Chrome".to_string(), "chrome".to_string()),
        "msedge" | "edge" => ("Microsoft Edge".to_string(), "edge".to_string()),
        "firefox" => ("Firefox".to_string(), "firefox".to_string()),
        "obs64" | "obs32" | "obs" => ("OBS Studio".to_string(), "obs".to_string()),
        "steam" | "steamwebhelper" => ("Steam".to_string(), "steam".to_string()),
        "vlc" => ("VLC Player".to_string(), "vlc".to_string()),
        "teams" | "ms-teams" => ("Microsoft Teams".to_string(), "teams".to_string()),
        "slack" => ("Slack".to_string(), "slack".to_string()),
        other => {
            let clean = other
                .replace("-win64-shipping", "")
                .replace(['_', '-'], " ");
            let mut chars = clean.chars();
            let title = match chars.next() {
                None => "App Audio".to_string(),
                Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
            };
            (title, "Volume2".to_string())
        }
    }
}

fn normalize_exe_match(a: &str, b: &str) -> bool {
    let na = a.trim().to_lowercase();
    let nb = b.trim().to_lowercase();
    let sa = na.strip_suffix(".exe").unwrap_or(&na);
    let sb = nb.strip_suffix(".exe").unwrap_or(&nb);
    !sa.is_empty() && !sb.is_empty() && (sa == sb || sa.contains(sb) || sb.contains(sa))
}

#[cfg(target_os = "windows")]
mod win_impl {
    use super::*;
    use std::ptr;
    use windows::core::Interface;
    use windows::Win32::Foundation::{RPC_E_CHANGED_MODE, S_FALSE, S_OK};
    use windows::Win32::Media::Audio::Endpoints::IAudioEndpointVolume;
    use windows::Win32::Media::Audio::{
        eCapture, eCommunications, eMultimedia, eRender, IAudioSessionControl2,
        IAudioSessionEnumerator, IAudioSessionManager2, IMMDeviceEnumerator, ISimpleAudioVolume,
        MMDeviceEnumerator,
    };
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL, COINIT_MULTITHREADED,
    };
    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowThreadProcessId};

    struct ComScope {
        should_uninit: bool,
    }

    impl ComScope {
        fn init() -> Result<Self, String> {
            let hr = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
            if hr == S_OK || hr == S_FALSE {
                Ok(Self { should_uninit: true })
            } else if hr == RPC_E_CHANGED_MODE {
                Ok(Self { should_uninit: false })
            } else {
                Err(format!("COM initialization failed: {:?}", hr))
            }
        }
    }

    impl Drop for ComScope {
        fn drop(&mut self) {
            if self.should_uninit {
                unsafe { CoUninitialize() };
            }
        }
    }

    fn pid_to_exe_name(pid: u32) -> Option<String> {
        if pid == 0 {
            return None;
        }
        unsafe {
            let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if handle.is_null() {
                return None;
            }
            let mut buf = [0u16; 512];
            let mut size = buf.len() as u32;
            let ok = QueryFullProcessImageNameW(handle, 0, buf.as_mut_ptr(), &mut size);
            CloseHandle(handle);
            if ok != 0 && size > 0 {
                let full_path = String::from_utf16_lossy(&buf[..size as usize]);
                std::path::Path::new(&full_path)
                    .file_name()
                    .and_then(|n| n.to_str())
                    .map(|s| s.to_string())
            } else {
                None
            }
        }
    }

    pub fn get_foreground_exe() -> Option<String> {
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.is_null() {
                return None;
            }
            let mut pid = 0u32;
            GetWindowThreadProcessId(hwnd, &mut pid);
            pid_to_exe_name(pid)
        }
    }

    fn get_enumerator() -> Result<IMMDeviceEnumerator, String> {
        unsafe {
            CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
                .map_err(|e| format!("Failed to create MMDeviceEnumerator: {}", e))
        }
    }

    fn adjust_endpoint_volume(
        is_capture: bool,
        target_id: &str,
        operation: &str,
        amount: f32,
    ) -> Result<AudioOsdEvent, String> {
        let _com = ComScope::init()?;
        let enumerator = get_enumerator()?;

        let flow = if is_capture { eCapture } else { eRender };
        let role = if is_capture { eCommunications } else { eMultimedia };

        let device = unsafe {
            enumerator
                .GetDefaultAudioEndpoint(flow, role)
                .or_else(|_| enumerator.GetDefaultAudioEndpoint(flow, eMultimedia))
                .map_err(|e| format!("No default audio device found for {}: {}", target_id, e))?
        };

        let endpoint: IAudioEndpointVolume = unsafe {
            device
                .Activate(CLSCTX_ALL, None)
                .map_err(|e| format!("Failed to activate audio endpoint: {}", e))?
        };

        let curr_vol = unsafe {
            endpoint
                .GetMasterVolumeLevelScalar()
                .map_err(|e| format!("GetMasterVolumeLevelScalar failed: {}", e))?
        };
        let curr_mute = unsafe {
            endpoint
                .GetMute()
                .map(|b| b.as_bool())
                .unwrap_or(false)
        };

        let (new_vol, new_mute) = compute_next_audio_state(curr_vol, curr_mute, operation, amount);

        unsafe {
            if operation == "mute_toggle" {
                endpoint
                    .SetMute(new_mute, ptr::null())
                    .map_err(|e| format!("SetMute failed: {}", e))?;
            } else {
                endpoint
                    .SetMasterVolumeLevelScalar(new_vol, ptr::null())
                    .map_err(|e| format!("SetMasterVolumeLevelScalar failed: {}", e))?;
                if curr_mute && !new_mute {
                    let _ = endpoint.SetMute(false, ptr::null());
                }
            }
        }

        let (display_name, icon) = format_target_meta(target_id);
        Ok(AudioOsdEvent {
            target: target_id.to_string(),
            display_name,
            icon,
            volume: (new_vol * 100.0).round().clamp(0.0, 100.0) as u8,
            is_muted: new_mute,
            active: true,
            timestamp_ms: now_ms(),
        })
    }

    fn get_session_enumerator(enumerator: &IMMDeviceEnumerator) -> Result<IAudioSessionEnumerator, String> {
        let device = unsafe {
            enumerator
                .GetDefaultAudioEndpoint(eRender, eMultimedia)
                .map_err(|e| format!("Failed to get default render device: {}", e))?
        };
        let mgr: IAudioSessionManager2 = unsafe {
            device
                .Activate(CLSCTX_ALL, None)
                .map_err(|e| format!("Failed to activate IAudioSessionManager2: {}", e))?
        };
        unsafe {
            mgr.GetSessionEnumerator()
                .map_err(|e| format!("Failed to get IAudioSessionEnumerator: {}", e))
        }
    }

    pub fn list_audio_sessions() -> Result<Vec<AudioSessionInfo>, String> {
        let _com = ComScope::init()?;
        let enumerator = get_enumerator()?;
        let mut sessions = Vec::new();

        // 1. Master Output
        if let Ok(device) = unsafe { enumerator.GetDefaultAudioEndpoint(eRender, eMultimedia) } {
            if let Ok(endpoint) = unsafe { device.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None) } {
                let vol = unsafe { endpoint.GetMasterVolumeLevelScalar().unwrap_or(1.0) };
                let muted = unsafe { endpoint.GetMute().map(|b| b.as_bool()).unwrap_or(false) };
                sessions.push(AudioSessionInfo {
                    id: "master".to_string(),
                    exe_name: "master".to_string(),
                    display_name: "Master Output".to_string(),
                    volume: (vol * 100.0).round().clamp(0.0, 100.0) as u8,
                    is_muted: muted,
                    is_system: true,
                });
            }
        }

        // 2. Default Microphone Input
        if let Ok(device) = unsafe {
            enumerator
                .GetDefaultAudioEndpoint(eCapture, eCommunications)
                .or_else(|_| enumerator.GetDefaultAudioEndpoint(eCapture, eMultimedia))
        } {
            if let Ok(endpoint) = unsafe { device.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None) } {
                let vol = unsafe { endpoint.GetMasterVolumeLevelScalar().unwrap_or(1.0) };
                let muted = unsafe { endpoint.GetMute().map(|b| b.as_bool()).unwrap_or(false) };
                sessions.push(AudioSessionInfo {
                    id: "mic".to_string(),
                    exe_name: "mic".to_string(),
                    display_name: "Microphone".to_string(),
                    volume: (vol * 100.0).round().clamp(0.0, 100.0) as u8,
                    is_muted: muted,
                    is_system: true,
                });
            }
        }

        // 3. Per-App Audio Sessions (deduplicated by lowercased exe name)
        if let Ok(sess_enum) = get_session_enumerator(&enumerator) {
            let count = unsafe { sess_enum.GetCount().unwrap_or(0) };
            let mut app_map: HashMap<String, AudioSessionInfo> = HashMap::new();

            for i in 0..count {
                let Ok(ctrl) = (unsafe { sess_enum.GetSession(i) }) else { continue };
                let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else { continue };
                let pid = unsafe { ctrl2.GetProcessId().unwrap_or(0) };
                if pid == 0 {
                    continue;
                }
                let Some(exe) = pid_to_exe_name(pid) else { continue };
                let exe_lower = exe.to_lowercase();

                // Skip NumDeck itself
                if exe_lower == "numdeck.exe" {
                    continue;
                }

                let Ok(simple) = ctrl.cast::<ISimpleAudioVolume>() else { continue };
                let vol = unsafe { simple.GetMasterVolume().unwrap_or(1.0) };
                let muted = unsafe { simple.GetMute().map(|b| b.as_bool()).unwrap_or(false) };
                let vol_pct = (vol * 100.0).round().clamp(0.0, 100.0) as u8;

                let (display_name, _) = format_target_meta(&exe);
                app_map.entry(exe_lower.clone()).or_insert(AudioSessionInfo {
                    id: exe.clone(),
                    exe_name: exe,
                    display_name,
                    volume: vol_pct,
                    is_muted: muted,
                    is_system: false,
                });
            }

            let mut app_list: Vec<AudioSessionInfo> = app_map.into_values().collect();
            app_list.sort_by(|a, b| a.display_name.to_lowercase().cmp(&b.display_name.to_lowercase()));
            sessions.extend(app_list);
        }

        Ok(sessions)
    }

    pub fn execute_app_volume(
        target: &str,
        operation: &str,
        amount: f32,
    ) -> Result<AudioOsdEvent, String> {
        let lower = target.trim().to_lowercase();

        if lower == "master" {
            return adjust_endpoint_volume(false, "master", operation, amount);
        }
        if lower == "mic" || lower == "microphone" {
            return adjust_endpoint_volume(true, "mic", operation, amount);
        }

        let resolved_target = if lower == "active_window" {
            get_foreground_exe().unwrap_or_else(|| "active_window".to_string())
        } else {
            target.trim().to_string()
        };

        let _com = ComScope::init()?;
        let enumerator = get_enumerator()?;
        let sess_enum = get_session_enumerator(&enumerator)?;
        let count = unsafe { sess_enum.GetCount().unwrap_or(0) };

        let mut matching_volumes: Vec<(ISimpleAudioVolume, f32, bool)> = Vec::new();

        for i in 0..count {
            let Ok(ctrl) = (unsafe { sess_enum.GetSession(i) }) else { continue };
            let Ok(ctrl2) = ctrl.cast::<IAudioSessionControl2>() else { continue };
            let pid = unsafe { ctrl2.GetProcessId().unwrap_or(0) };
            if pid == 0 {
                continue;
            }
            let Some(exe) = pid_to_exe_name(pid) else { continue };
            if normalize_exe_match(&exe, &resolved_target) {
                if let Ok(simple) = ctrl.cast::<ISimpleAudioVolume>() {
                    let vol = unsafe { simple.GetMasterVolume().unwrap_or(1.0) };
                    let muted = unsafe { simple.GetMute().map(|b| b.as_bool()).unwrap_or(false) };
                    matching_volumes.push((simple, vol, muted));
                }
            }
        }

        let (display_name, icon) = format_target_meta(&resolved_target);

        if matching_volumes.is_empty() {
            // Return informative inactive OSD so user clearly sees the app has no active audio stream
            return Ok(AudioOsdEvent {
                target: resolved_target,
                display_name,
                icon,
                volume: 0,
                is_muted: false,
                active: false,
                timestamp_ms: now_ms(),
            });
        }

        // Read base volume/mute from first matching active session
        let base_vol = matching_volumes[0].1;
        let base_mute = matching_volumes[0].2;
        let (new_vol, new_mute) = compute_next_audio_state(base_vol, base_mute, operation, amount);

        // Apply consistently across all matching sub-sessions (e.g., Discord/Chrome workers)
        for (simple, _, _) in &matching_volumes {
            unsafe {
                if operation == "mute_toggle" {
                    let _ = simple.SetMute(new_mute, ptr::null());
                } else {
                    let _ = simple.SetMasterVolume(new_vol, ptr::null());
                    if base_mute && !new_mute {
                        let _ = simple.SetMute(false, ptr::null());
                    }
                }
            }
        }

        Ok(AudioOsdEvent {
            target: resolved_target,
            display_name,
            icon,
            volume: (new_vol * 100.0).round().clamp(0.0, 100.0) as u8,
            is_muted: new_mute,
            active: true,
            timestamp_ms: now_ms(),
        })
    }
}

#[cfg(target_os = "linux")]
mod linux_impl {
    use super::*;
    use std::process::Command;

    pub fn list_audio_sessions() -> Result<Vec<AudioSessionInfo>, String> {
        let mut list = vec![
            AudioSessionInfo {
                id: "master".to_string(),
                exe_name: "master".to_string(),
                display_name: "Master Output".to_string(),
                volume: parse_pactl_sink_volume().unwrap_or(100),
                is_muted: parse_pactl_sink_mute().unwrap_or(false),
                is_system: true,
            },
            AudioSessionInfo {
                id: "mic".to_string(),
                exe_name: "mic".to_string(),
                display_name: "Microphone".to_string(),
                volume: 100,
                is_muted: false,
                is_system: true,
            },
        ];

        // Parse active PulseAudio/PipeWire sink-inputs
        if let Ok(output) = Command::new("pactl").args(["list", "sink-inputs"]).output() {
            let text = String::from_utf8_lossy(&output.stdout);
            let mut curr_app: Option<String> = None;
            let mut curr_vol: u8 = 100;
            let mut curr_mute: bool = false;
            let mut seen = std::collections::HashSet::new();

            for line in text.lines() {
                let trimmed = line.trim();
                if trimmed.starts_with("Sink Input #") {
                    if let Some(app) = curr_app.take() {
                        if seen.insert(app.to_lowercase()) {
                            let (disp, _) = format_target_meta(&app);
                            list.push(AudioSessionInfo {
                                id: app.clone(),
                                exe_name: app,
                                display_name: disp,
                                volume: curr_vol,
                                is_muted: curr_mute,
                                is_system: false,
                            });
                        }
                    }
                    curr_vol = 100;
                    curr_mute = false;
                } else if trimmed.starts_with("Mute:") {
                    curr_mute = trimmed.contains("yes");
                } else if trimmed.starts_with("Volume:") {
                    if let Some(pct) = extract_first_pct(trimmed) {
                        curr_vol = pct;
                    }
                } else if let Some(val) = trimmed.strip_prefix("application.process.binary = ") {
                    curr_app = Some(val.trim_matches('"').to_string());
                } else if curr_app.is_none() {
                    if let Some(val) = trimmed.strip_prefix("application.name = ") {
                        curr_app = Some(val.trim_matches('"').to_string());
                    }
                }
            }
            if let Some(app) = curr_app {
                if seen.insert(app.to_lowercase()) {
                    let (disp, _) = format_target_meta(&app);
                    list.push(AudioSessionInfo {
                        id: app.clone(),
                        exe_name: app,
                        display_name: disp,
                        volume: curr_vol,
                        is_muted: curr_mute,
                        is_system: false,
                    });
                }
            }
        }
        Ok(list)
    }

    fn extract_first_pct(line: &str) -> Option<u8> {
        for tok in line.split_whitespace() {
            if let Some(num_str) = tok.strip_suffix('%') {
                if let Ok(v) = num_str.parse::<u16>() {
                    return Some(v.min(100) as u8);
                }
            }
        }
        None
    }

    fn parse_pactl_sink_volume() -> Option<u8> {
        let out = Command::new("pactl")
            .args(["get-sink-volume", "@DEFAULT_SINK@"])
            .output()
            .ok()?;
        let text = String::from_utf8_lossy(&out.stdout);
        extract_first_pct(&text)
    }

    fn parse_pactl_sink_mute() -> Option<bool> {
        let out = Command::new("pactl")
            .args(["get-sink-mute", "@DEFAULT_SINK@"])
            .output()
            .ok()?;
        Some(String::from_utf8_lossy(&out.stdout).contains("yes"))
    }

    pub fn execute_app_volume(
        target: &str,
        operation: &str,
        amount: f32,
    ) -> Result<AudioOsdEvent, String> {
        let lower = target.trim().to_lowercase();
        let (display_name, icon) = format_target_meta(target);
        let step_pct = (amount * 100.0).round().clamp(1.0, 100.0) as i32;

        if lower == "master" {
            match operation {
                "volume_up" => {
                    let _ = Command::new("pactl")
                        .args(["set-sink-volume", "@DEFAULT_SINK@", &format!("+{}%", step_pct)])
                        .output();
                }
                "volume_down" => {
                    let _ = Command::new("pactl")
                        .args(["set-sink-volume", "@DEFAULT_SINK@", &format!("-{}%", step_pct)])
                        .output();
                }
                "mute_toggle" => {
                    let _ = Command::new("pactl")
                        .args(["set-sink-mute", "@DEFAULT_SINK@", "toggle"])
                        .output();
                }
                "set_volume" => {
                    let _ = Command::new("pactl")
                        .args(["set-sink-volume", "@DEFAULT_SINK@", &format!("{}%", step_pct)])
                        .output();
                }
                _ => {}
            }
            return Ok(AudioOsdEvent {
                target: target.to_string(),
                display_name,
                icon,
                volume: parse_pactl_sink_volume().unwrap_or(50),
                is_muted: parse_pactl_sink_mute().unwrap_or(false),
                active: true,
                timestamp_ms: now_ms(),
            });
        }

        if lower == "mic" || lower == "microphone" {
            match operation {
                "mute_toggle" => {
                    let _ = Command::new("pactl")
                        .args(["set-source-mute", "@DEFAULT_SOURCE@", "toggle"])
                        .output();
                }
                "volume_up" => {
                    let _ = Command::new("pactl")
                        .args(["set-source-volume", "@DEFAULT_SOURCE@", &format!("+{}%", step_pct)])
                        .output();
                }
                "volume_down" => {
                    let _ = Command::new("pactl")
                        .args(["set-source-volume", "@DEFAULT_SOURCE@", &format!("-{}%", step_pct)])
                        .output();
                }
                "set_volume" => {
                    let _ = Command::new("pactl")
                        .args(["set-source-volume", "@DEFAULT_SOURCE@", &format!("{}%", step_pct)])
                        .output();
                }
                _ => {}
            }
            return Ok(AudioOsdEvent {
                target: target.to_string(),
                display_name,
                icon,
                volume: 100,
                is_muted: false,
                active: true,
                timestamp_ms: now_ms(),
            });
        }

        // App-specific PulseAudio sink-input lookup & update
        let mut matched_ids: Vec<(String, u8, bool)> = Vec::new();
        if let Ok(out) = Command::new("pactl").args(["list", "sink-inputs"]).output() {
            let text = String::from_utf8_lossy(&out.stdout);
            let mut curr_id: Option<String> = None;
            let mut curr_vol: u8 = 100;
            let mut curr_mute: bool = false;
            let mut is_match = false;

            for line in text.lines() {
                let trimmed = line.trim();
                if let Some(rest) = trimmed.strip_prefix("Sink Input #") {
                    if let (Some(id), true) = (curr_id.take(), is_match) {
                        matched_ids.push((id, curr_vol, curr_mute));
                    }
                    curr_id = Some(rest.trim().to_string());
                    curr_vol = 100;
                    curr_mute = false;
                    is_match = false;
                } else if trimmed.starts_with("Mute:") {
                    curr_mute = trimmed.contains("yes");
                } else if trimmed.starts_with("Volume:") {
                    if let Some(pct) = extract_first_pct(trimmed) {
                        curr_vol = pct;
                    }
                } else if let Some(val) = trimmed.strip_prefix("application.process.binary = ") {
                    if normalize_exe_match(val.trim_matches('"'), target) {
                        is_match = true;
                    }
                } else if let Some(val) = trimmed.strip_prefix("application.name = ") {
                    if normalize_exe_match(val.trim_matches('"'), target) {
                        is_match = true;
                    }
                }
            }
            if let (Some(id), true) = (curr_id, is_match) {
                matched_ids.push((id, curr_vol, curr_mute));
            }
        }

        if matched_ids.is_empty() {
            return Ok(AudioOsdEvent {
                target: target.to_string(),
                display_name,
                icon,
                volume: 0,
                is_muted: false,
                active: false,
                timestamp_ms: now_ms(),
            });
        }

        let base_vol = (matched_ids[0].1 as f32) / 100.0;
        let base_mute = matched_ids[0].2;
        let (new_vol, new_mute) = compute_next_audio_state(base_vol, base_mute, operation, amount);
        let new_pct = (new_vol * 100.0).round().clamp(0.0, 100.0) as u8;

        for (id, _, _) in &matched_ids {
            if operation == "mute_toggle" {
                let _ = Command::new("pactl")
                    .args(["set-sink-input-mute", id, if new_mute { "1" } else { "0" }])
                    .output();
            } else {
                let _ = Command::new("pactl")
                    .args(["set-sink-input-volume", id, &format!("{}%", new_pct)])
                    .output();
                if base_mute && !new_mute {
                    let _ = Command::new("pactl")
                        .args(["set-sink-input-mute", id, "0"])
                        .output();
                }
            }
        }

        Ok(AudioOsdEvent {
            target: target.to_string(),
            display_name,
            icon,
            volume: new_pct,
            is_muted: new_mute,
            active: true,
            timestamp_ms: now_ms(),
        })
    }
}

/// Computes next clamped (volume 0.0..=1.0, is_muted) given current state & operation
pub fn compute_next_audio_state(
    curr_vol: f32,
    curr_mute: bool,
    operation: &str,
    amount: f32,
) -> (f32, bool) {
    let step = if amount <= 0.0 { 0.05 } else { amount };
    let round_pct = |v: f32| -> f32 { (v.clamp(0.0, 1.0) * 100.0).round() / 100.0 };
    match operation {
        "volume_up" => (round_pct(curr_vol + step), false),
        "volume_down" => (round_pct(curr_vol - step), curr_mute),
        "mute_toggle" => (curr_vol, !curr_mute),
        "set_volume" => (round_pct(amount), false),
        _ => (curr_vol, curr_mute),
    }
}

pub fn list_audio_sessions() -> Result<Vec<AudioSessionInfo>, String> {
    #[cfg(target_os = "windows")]
    {
        win_impl::list_audio_sessions()
    }
    #[cfg(target_os = "linux")]
    {
        linux_impl::list_audio_sessions()
    }
}

pub fn execute_app_volume(
    target: &str,
    operation: &str,
    amount: f32,
) -> Result<AudioOsdEvent, String> {
    #[cfg(target_os = "windows")]
    {
        win_impl::execute_app_volume(target, operation, amount)
    }
    #[cfg(target_os = "linux")]
    {
        linux_impl::execute_app_volume(target, operation, amount)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_compute_next_audio_state_clamping_and_unmute() {
        assert_eq!(compute_next_audio_state(0.50, false, "volume_up", 0.05), (0.55, false));
        assert_eq!(compute_next_audio_state(0.98, false, "volume_up", 0.05), (1.0, false));
        assert_eq!(compute_next_audio_state(0.40, true, "volume_up", 0.05), (0.45, false));
        assert_eq!(compute_next_audio_state(0.02, false, "volume_down", 0.05), (0.0, false));
        assert_eq!(compute_next_audio_state(0.50, false, "mute_toggle", 0.05), (0.50, true));
        assert_eq!(compute_next_audio_state(0.50, true, "mute_toggle", 0.05), (0.50, false));
        assert_eq!(compute_next_audio_state(0.50, true, "set_volume", 0.75), (0.75, false));
    }

    #[test]
    fn test_normalize_exe_match() {
        assert!(normalize_exe_match("Discord.exe", "discord.exe"));
        assert!(normalize_exe_match("Discord.exe", "discord"));
        assert!(normalize_exe_match("Spotify.exe", "spotify"));
        assert!(!normalize_exe_match("chrome.exe", "discord.exe"));
    }

    #[test]
    fn test_format_target_meta() {
        assert_eq!(format_target_meta("discord.exe"), ("Discord".to_string(), "discord".to_string()));
        assert_eq!(format_target_meta("master"), ("Master Audio".to_string(), "Volume2".to_string()));
        assert_eq!(format_target_meta("mic"), ("Microphone".to_string(), "Mic".to_string()));
        assert_eq!(format_target_meta("active_window"), ("Active App".to_string(), "Activity".to_string()));
    }
}
