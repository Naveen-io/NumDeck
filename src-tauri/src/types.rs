use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Identifiers for the standard 17-key numeric keypad
pub const ALL_NUMPAD_KEYS: &[&str] = &[
    "numpad_numlock",
    "numpad_divide",
    "numpad_multiply",
    "numpad_subtract",
    "numpad_7",
    "numpad_8",
    "numpad_9",
    "numpad_add",
    "numpad_4",
    "numpad_5",
    "numpad_6",
    "numpad_1",
    "numpad_2",
    "numpad_3",
    "numpad_enter",
    "numpad_0",
    "numpad_decimal",
];

/// Physical hardware signature of a key captured from KBDLLHOOKSTRUCT
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub struct KeySignature {
    pub vk_code: u32,
    pub scan_code: u32,
    pub is_extended: bool,
}

/// Validate whether an incoming physical key event can legitimately belong to a numeric keypad.
/// Defensively rejects main-keyboard keys, Windows keys, Escape, Tab, top-row digits, and dedicated arrow clusters.
pub fn is_valid_numpad_event(vk_code: u32, scan_code: u32, is_extended: bool) -> bool {
    // 1. Explicitly reject system and main-keyboard control keys
    match vk_code {
        0x5B | 0x5C => return false, // VK_LWIN, VK_RWIN (Windows keys)
        0x1B => return false,        // VK_ESCAPE
        0x09 => return false,        // VK_TAB
        0x14 => return false,        // VK_CAPITAL
        0x20 => return false,        // VK_SPACE
        0x08 => return false,        // VK_BACK
        0xC0 => return false,        // VK_OEM_3 (~)
        0x30..=0x39 => return false, // Top-row numbers 0-9
        0x41..=0x5A => return false, // Letters A-Z
        _ => {}
    }

    // 2. Distinguish Main Enter (Ext=0) from Numpad Enter (Ext=1)
    if vk_code == 0x0D {
        return is_extended; // Only Numpad Enter has is_extended == true
    }

    // 3. Dedicated navigation cluster keys (Ext=1) vs Numpad keys (Ext=0)
    match vk_code {
        0x21..=0x28 | 0x2D | 0x2E => {
            // VK_PRIOR, VK_NEXT, VK_END, VK_HOME, VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN, VK_INSERT, VK_DELETE
            // Dedicated navigation keys have is_extended = true.
            // On a numpad, these navigation keys have is_extended = false.
            if is_extended {
                return false;
            }
        }
        _ => {}
    }

    // 4. Standard numpad scan codes check
    // 0x45 (NumLock), 0x35 (Divide), 0x37 (Multiply), 0x4A (Subtract), 0x4E (Add), 0x1C (Enter)
    // 0x47..=0x53 (7, 8, 9, 4, 5, 6, 1, 2, 3, 0, Decimal)
    match scan_code {
        0x45 | 0x35 | 0x37 | 0x4A | 0x4E | 0x1C => true,
        0x47..=0x53 => true,
        _ => {
            // If custom laptop scan code, allow ONLY if vk_code is a standard numpad VK
            matches!(vk_code, 0x60..=0x6F | 0x90 | 0x0C)
        }
    }
}

impl KeySignature {
    pub fn new(vk_code: u32, scan_code: u32, is_extended: bool) -> Self {
        Self {
            vk_code,
            scan_code,
            is_extended,
        }
    }

    /// Check if this incoming hardware event matches this calibrated signature.
    /// Hardware scan code + extended bit defines physical key position on Windows.
    pub fn matches_hardware(&self, scan_code: u32, is_extended: bool) -> bool {
        self.scan_code == scan_code && self.is_extended == is_extended
    }

    /// Formatted display string for debugging and UI
    pub fn display_summary(&self) -> String {
        format!(
            "VK: 0x{:02X} | Scan: 0x{:02X} | Ext: {}",
            self.vk_code,
            self.scan_code,
            if self.is_extended { 1 } else { 0 }
        )
    }
}

/// Operational Mode of Numpad Deck
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum EngineMode {
    Normal,
    Deck,
    Calibrating,
}

/// Live Diagnostic Event sent from Low-Level Hook to UI
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiagnosticEvent {
    pub timestamp: u64,
    pub event_type: String, // "keydown" | "keyup"
    pub vk_code: u32,
    pub vk_name: String,
    pub scan_code: u32,
    pub is_extended: bool,
    pub is_injected: bool,
    pub numlock_on: bool,
    pub is_suppressed: bool,
    pub matched_logical_key: Option<String>,
}

/// Calibration state and captured signatures per logical key
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CalibrationProfile {
    pub signatures: HashMap<String, Vec<KeySignature>>,
    pub calibrated_at: Option<String>,
    pub is_completed: bool,
}

impl CalibrationProfile {
    /// Return default fallback signatures based on standard PC keyboard architecture
    pub fn standard_default() -> Self {
        let mut signatures = HashMap::new();
        // NumLock (Scan 0x45, Ext: 0 or 1, and generic VK_NUMLOCK)
        signatures.insert(
            "numpad_numlock".to_string(),
            vec![
                KeySignature::new(0x90, 0x45, false),
                KeySignature::new(0x90, 0x45, true),
                KeySignature::new(0x90, 0x00, false),
                KeySignature::new(0x90, 0x00, true),
            ],
        );
        // Divide / (Scan 0x35, Ext: 1)
        signatures.insert(
            "numpad_divide".to_string(),
            vec![KeySignature::new(0x6F, 0x35, true)],
        );
        // Multiply * (Scan 0x37, Ext: 0)
        signatures.insert(
            "numpad_multiply".to_string(),
            vec![KeySignature::new(0x6A, 0x37, false)],
        );
        // Subtract - (Scan 0x4A, Ext: 0)
        signatures.insert(
            "numpad_subtract".to_string(),
            vec![KeySignature::new(0x6D, 0x4A, false)],
        );
        // Add + (Scan 0x4E, Ext: 0)
        signatures.insert(
            "numpad_add".to_string(),
            vec![KeySignature::new(0x6B, 0x4E, false)],
        );
        // Numpad Enter (Scan 0x1C, Ext: 1) -- Distinguishes from Main Enter (Ext: 0)
        signatures.insert(
            "numpad_enter".to_string(),
            vec![KeySignature::new(0x0D, 0x1C, true)],
        );
        // 7 / Home (Scan 0x47, Ext: 0) -- Distinguishes from Dedicated Home (Ext: 1)
        signatures.insert(
            "numpad_7".to_string(),
            vec![
                KeySignature::new(0x67, 0x47, false), // NumLock ON
                KeySignature::new(0x24, 0x47, false), // NumLock OFF (VK_HOME)
            ],
        );
        // 8 / Up (Scan 0x48, Ext: 0) -- Distinguishes from Dedicated Up (Ext: 1)
        signatures.insert(
            "numpad_8".to_string(),
            vec![
                KeySignature::new(0x68, 0x48, false), // NumLock ON
                KeySignature::new(0x26, 0x48, false), // NumLock OFF (VK_UP)
            ],
        );
        // 9 / PgUp (Scan 0x49, Ext: 0) -- Distinguishes from Dedicated PgUp (Ext: 1)
        signatures.insert(
            "numpad_9".to_string(),
            vec![
                KeySignature::new(0x69, 0x49, false),
                KeySignature::new(0x21, 0x49, false),
            ],
        );
        // 4 / Left (Scan 0x4B, Ext: 0) -- Distinguishes from Dedicated Left (Ext: 1)
        signatures.insert(
            "numpad_4".to_string(),
            vec![
                KeySignature::new(0x64, 0x4B, false),
                KeySignature::new(0x25, 0x4B, false),
            ],
        );
        // 5 / Clear (Scan 0x4C, Ext: 0)
        signatures.insert(
            "numpad_5".to_string(),
            vec![
                KeySignature::new(0x65, 0x4C, false),
                KeySignature::new(0x0C, 0x4C, false),
            ],
        );
        // 6 / Right (Scan 0x4D, Ext: 0) -- Distinguishes from Dedicated Right (Ext: 1)
        signatures.insert(
            "numpad_6".to_string(),
            vec![
                KeySignature::new(0x66, 0x4D, false),
                KeySignature::new(0x27, 0x4D, false),
            ],
        );
        // 1 / End (Scan 0x4F, Ext: 0) -- Distinguishes from Dedicated End (Ext: 1)
        signatures.insert(
            "numpad_1".to_string(),
            vec![
                KeySignature::new(0x61, 0x4F, false),
                KeySignature::new(0x23, 0x4F, false),
            ],
        );
        // 2 / Down (Scan 0x50, Ext: 0) -- Distinguishes from Dedicated Down (Ext: 1)
        signatures.insert(
            "numpad_2".to_string(),
            vec![
                KeySignature::new(0x62, 0x50, false),
                KeySignature::new(0x28, 0x50, false),
            ],
        );
        // 3 / PgDn (Scan 0x51, Ext: 0) -- Distinguishes from Dedicated PgDn (Ext: 1)
        signatures.insert(
            "numpad_3".to_string(),
            vec![
                KeySignature::new(0x63, 0x51, false),
                KeySignature::new(0x22, 0x51, false),
            ],
        );
        // 0 / Ins (Scan 0x52, Ext: 0) -- Distinguishes from Dedicated Ins (Ext: 1)
        signatures.insert(
            "numpad_0".to_string(),
            vec![
                KeySignature::new(0x60, 0x52, false),
                KeySignature::new(0x2D, 0x52, false),
            ],
        );
        // Decimal / Del (Scan 0x53, Ext: 0) -- Distinguishes from Dedicated Del (Ext: 1)
        signatures.insert(
            "numpad_decimal".to_string(),
            vec![
                KeySignature::new(0x6E, 0x53, false),
                KeySignature::new(0x2E, 0x53, false),
            ],
        );

        Self {
            signatures,
            calibrated_at: None,
            is_completed: false,
        }
    }

    /// Match an incoming physical key event against calibrated keys.
    /// Returns the logical key id if matched.
    pub fn find_matched_key(&self, vk_code: u32, scan_code: u32, is_extended: bool) -> Option<String> {
        // Direct recognition for NumLock (VK 0x90) across all variations of external USB keypads
        if vk_code == 0x90 {
            return Some("numpad_numlock".to_string());
        }

        // Enforce physical numpad validity first: system keys, main keyboard keys, and dedicated nav keys are immediately rejected
        if !is_valid_numpad_event(vk_code, scan_code, is_extended) {
            return None;
        }

        for (key_id, sigs) in &self.signatures {
            for sig in sigs {
                // Primary check: scan code + extended bit must match
                if sig.matches_hardware(scan_code, is_extended) {
                    return Some(key_id.clone());
                }
            }
        }
        None
    }
}

/// Action types supported by Numpad Deck
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "type", content = "payload")]
pub enum ActionConfig {
    LaunchApp {
        path: String,
        arguments: Option<String>,
    },
    OpenPath {
        path: String, // file, folder, or URL
    },
    Hotkey {
        modifiers: Vec<String>, // "ctrl", "alt", "shift", "win"
        key: String,
    },
    TypeText {
        text: String,
    },
    SystemMedia {
        command: String, // "volume_up", "volume_down", "mute", "play_pause", "next_track", "prev_track"
    },
    MultiAction {
        steps: Vec<ActionStep>,
    },
    SwitchProfile {
        profile_id: String,
    },
    NavigateFolder {
        folder_id: String,
    },
    BackToRootFolder,
    ToggleDeckMode,
    ToggleLayer,
    SwitchLayer {
        layer: u8,
    },
    AppVolume {
        target: String,    // "master" | "mic" | "active_window" | "<exe_name>"
        operation: String, // "volume_up" | "volume_down" | "mute_toggle" | "set_volume"
        #[serde(default = "default_volume_step")]
        amount: f32,
    },
    Passthrough,
}

fn default_volume_step() -> f32 {
    0.05
}

/// Active audio application or system audio endpoint
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AudioSessionInfo {
    pub id: String,
    pub exe_name: String,
    pub display_name: String,
    pub volume: u8,
    pub is_muted: bool,
    pub is_system: bool,
}

/// Live audio change telemetry emitted to Smart HUD & NumDeck Link
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AudioOsdEvent {
    pub target: String,
    pub display_name: String,
    pub icon: String,
    pub volume: u8,
    pub is_muted: bool,
    pub active: bool,
    pub timestamp_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ActionStep {
    pub action: ActionConfig,
    pub delay_ms: u64,
}

/// Visual and execution binding for a single key on the Deck
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct KeyAssignment {
    pub key_id: String,
    pub label: String,
    pub icon: String,
    pub color: Option<String>,
    pub action: Option<ActionConfig>,
}

/// Folder or page inside a Deck profile
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DeckFolder {
    pub id: String,
    pub name: String,
    pub keys: HashMap<String, KeyAssignment>,
}

/// User profile containing key assignments
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub keys: HashMap<String, KeyAssignment>,
    #[serde(default)]
    pub layer_b_keys: HashMap<String, KeyAssignment>,
    #[serde(default)]
    pub folders: Vec<DeckFolder>,
    #[serde(default)]
    pub app_association: Option<String>,
}

/// Physical keyboard device enumerated via Windows Raw Input
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct KeyboardDeviceInfo {
    pub id: String,
    pub name: String,
    pub raw_path: String,
    pub is_internal: bool,
    pub is_virtual: bool,
    #[serde(default)]
    pub is_connected: bool,
}

/// Configurable Global Hotkey to Toggle Deck Mode
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct GlobalHotkeyConfig {
    pub enabled: bool,
    pub modifiers: Vec<String>, // "ctrl", "alt", "shift", "win"
    pub key: String,            // "D", "N", "F12", etc.
}

impl Default for GlobalHotkeyConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            modifiers: vec!["ctrl".to_string(), "shift".to_string()],
            key: "D".to_string(),
        }
    }
}

fn default_true() -> bool {
    true
}

/// Visibility mode for the Smart HUD floating desktop overlay
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum HudMode {
    Off,
    Pinned,
    Peek,
}

impl Default for HudMode {
    fn default() -> Self {
        HudMode::Peek
    }
}

fn default_hud_dock() -> String {
    "bottom_right".to_string()
}

fn default_hud_opacity() -> f32 {
    0.92
}

fn default_hud_scale() -> f32 {
    1.0
}

fn default_peek_ms() -> u64 {
    2200
}

fn default_hud_orientation() -> String {
    "portrait".to_string()
}

/// Settings for NumDeck Smart HUD Floating Overlay
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HudSettings {
    #[serde(default)]
    pub mode: HudMode,
    #[serde(default = "default_hud_orientation")]
    pub orientation: String,
    #[serde(default = "default_hud_dock")]
    pub dock_position: String,
    #[serde(default)]
    pub custom_x: Option<i32>,
    #[serde(default)]
    pub custom_y: Option<i32>,
    #[serde(default = "default_hud_opacity")]
    pub opacity: f32,
    #[serde(default = "default_hud_scale")]
    pub scale: f32,
    #[serde(default = "default_peek_ms")]
    pub peek_duration_ms: u64,
    #[serde(default)]
    pub click_through: bool,
    #[serde(default = "default_true")]
    pub show_volume_osd: bool,
}

impl Default for HudSettings {
    fn default() -> Self {
        Self {
            mode: HudMode::Peek,
            orientation: "portrait".to_string(),
            dock_position: "bottom_right".to_string(),
            custom_x: None,
            custom_y: None,
            opacity: 0.92,
            scale: 1.0,
            peek_duration_ms: 2200,
            click_through: false,
            show_volume_osd: true,
        }
    }
}

fn default_link_port() -> u16 {
    3789
}

fn default_link_pin() -> String {
    generate_random_pin()
}

fn default_link_orientation() -> String {
    "auto".to_string()
}

pub fn generate_random_pin() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .subsec_nanos();
    let code = 1000 + (nanos % 9000);
    format!("{:04}", code)
}

/// Settings for NumDeck Link Mobile/Tablet Web HUD Server
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LinkSettings {
    #[serde(default)]
    pub enabled: bool,
    #[serde(default = "default_link_port")]
    pub port: u16,
    #[serde(default = "default_true")]
    pub require_pin: bool,
    #[serde(default = "default_link_pin")]
    pub pin: String,
    #[serde(default = "default_true")]
    pub allow_touch_trigger: bool,
    #[serde(default = "default_link_orientation")]
    pub orientation: String,
}

impl Default for LinkSettings {
    fn default() -> Self {
        Self {
            enabled: false,
            port: 3789,
            require_pin: true,
            pin: generate_random_pin(),
            allow_touch_trigger: true,
            orientation: "auto".to_string(),
        }
    }
}

/// Live status returned to the desktop UI for NumDeck Link pairing
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct LinkStatus {
    pub running: bool,
    pub url: String,
    pub base_url: String,
    pub ip: String,
    #[serde(default)]
    pub available_ips: Vec<String>,
    pub port: u16,
    pub pin: String,
    pub require_pin: bool,
    pub connected_clients: usize,
    pub error: Option<String>,
}

/// Global Application Settings
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub deck_mode: bool,
    pub active_profile_id: String,
    pub active_folder_id: Option<String>,
    pub emergency_shortcut_enabled: bool,
    pub sound_feedback: bool,
    pub run_at_startup: bool,
    pub minimize_to_tray: bool,
    #[serde(default)]
    pub target_keyboard_device: Option<String>,
    #[serde(default)]
    pub global_hotkey: GlobalHotkeyConfig,
    #[serde(default = "default_true")]
    pub auto_profile_switching: bool,
    #[serde(default)]
    pub active_layer: u8,
    #[serde(default)]
    pub hud: HudSettings,
    #[serde(default)]
    pub link: LinkSettings,
    #[serde(default)]
    pub theme_id: Option<String>,
    #[serde(default)]
    pub keypad_density: Option<String>,
    #[serde(default)]
    pub sfx_pack: Option<String>,
    #[serde(default)]
    pub sfx_volume: Option<u8>,
    #[serde(default)]
    pub sfx_pitch: Option<i8>,
    #[serde(default)]
    pub sfx_ui_clicks: Option<bool>,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            deck_mode: false,
            active_profile_id: "general".to_string(),
            active_folder_id: None,
            emergency_shortcut_enabled: true,
            sound_feedback: true,
            run_at_startup: false,
            minimize_to_tray: false,
            target_keyboard_device: None,
            global_hotkey: GlobalHotkeyConfig::default(),
            auto_profile_switching: true,
            active_layer: 0,
            hud: HudSettings::default(),
            link: LinkSettings::default(),
            theme_id: Some("midnight".to_string()),
            keypad_density: Some("cozy".to_string()),
            sfx_pack: Some("thocky".to_string()),
            sfx_volume: Some(45),
            sfx_pitch: Some(0),
            sfx_ui_clicks: Some(true),
        }
    }
}

/// Complete Persistent State saved to disk
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppData {
    pub version: u32,
    pub settings: AppSettings,
    pub calibration: CalibrationProfile,
    pub profiles: Vec<Profile>,
}

/// Core suppression and routing decision produced by the low-level hook pipeline
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HookDecision {
    SuppressAndExecute,
    SuppressOnly,
    PassThrough,
}

/// Pure decision function mirroring low_level_keyboard_proc logic for regression testing
pub fn evaluate_key_event(
    mode: EngineMode,
    cal: &CalibrationProfile,
    pressed_keys: &mut std::collections::HashSet<String>,
    vk_code: u32,
    scan_code: u32,
    is_extended: bool,
    is_injected: bool,
    is_key_down: bool,
) -> (HookDecision, Option<String>) {
    if is_injected {
        return (HookDecision::PassThrough, None);
    }
    match mode {
        EngineMode::Calibrating => (HookDecision::SuppressOnly, None),
        EngineMode::Deck => {
            if let Some(key_id) = cal.find_matched_key(vk_code, scan_code, is_extended) {
                if is_key_down {
                    let first = pressed_keys.insert(key_id.clone());
                    if first {
                        (HookDecision::SuppressAndExecute, Some(key_id))
                    } else {
                        (HookDecision::SuppressOnly, Some(key_id))
                    }
                } else {
                    pressed_keys.remove(&key_id);
                    (HookDecision::SuppressOnly, Some(key_id))
                }
            } else {
                (HookDecision::PassThrough, None)
            }
        }
        EngineMode::Normal => (HookDecision::PassThrough, None),
    }
}
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_numpad_vs_top_row_numbers() {
        let cal = CalibrationProfile::standard_default();

        // Numpad 7 (Scan: 0x47, Ext: false)
        assert_eq!(cal.find_matched_key(0x67, 0x47, false), Some("numpad_7".to_string()));

        // Top-row number 7 (VK: 0x37, Scan: 0x08, Ext: false)
        assert_eq!(cal.find_matched_key(0x37, 0x08, false), None);

        // Top-row number 1 (VK: 0x31, Scan: 0x02, Ext: false)
        assert_eq!(cal.find_matched_key(0x31, 0x02, false), None);

        // Top-row number 0 (VK: 0x30, Scan: 0x0B, Ext: false)
        assert_eq!(cal.find_matched_key(0x30, 0x0B, false), None);
    }

    #[test]
    fn test_main_enter_vs_numpad_enter() {
        let cal = CalibrationProfile::standard_default();

        // Main keyboard Enter: Scan 0x1C, is_extended = false
        assert_eq!(cal.find_matched_key(0x0D, 0x1C, false), None);

        // Numpad Enter: Scan 0x1C, is_extended = true
        assert_eq!(cal.find_matched_key(0x0D, 0x1C, true), Some("numpad_enter".to_string()));
    }

    #[test]
    fn test_dedicated_nav_keys_vs_numpad_nav_keys_when_numlock_off() {
        let cal = CalibrationProfile::standard_default();

        // Dedicated Home key on navigation cluster: Scan 0x47, is_extended = true
        assert_eq!(cal.find_matched_key(0x24, 0x47, true), None);

        // Numpad 7 acting as Home when NumLock is OFF: Scan 0x47, is_extended = false
        assert_eq!(cal.find_matched_key(0x24, 0x47, false), Some("numpad_7".to_string()));

        // Dedicated Up arrow on navigation cluster: Scan 0x48, is_extended = true
        assert_eq!(cal.find_matched_key(0x26, 0x48, true), None);

        // Numpad 8 acting as Up when NumLock is OFF: Scan 0x48, is_extended = false
        assert_eq!(cal.find_matched_key(0x26, 0x48, false), Some("numpad_8".to_string()));

        // Dedicated Page Up: Scan 0x49, is_extended = true
        assert_eq!(cal.find_matched_key(0x21, 0x49, true), None);

        // Numpad 9 acting as PgUp: Scan 0x49, is_extended = false
        assert_eq!(cal.find_matched_key(0x21, 0x49, false), Some("numpad_9".to_string()));
    }

    #[test]
    fn test_numlock_on_and_off_both_match_same_physical_key() {
        let cal = CalibrationProfile::standard_default();

        // Numpad 1 with NumLock ON: VK_NUMPAD1 (0x61), Scan 0x4F, Ext: false
        assert_eq!(cal.find_matched_key(0x61, 0x4F, false), Some("numpad_1".to_string()));

        // Numpad 1 with NumLock OFF: VK_END (0x23), Scan 0x4F, Ext: false
        assert_eq!(cal.find_matched_key(0x23, 0x4F, false), Some("numpad_1".to_string()));

        // Numpad 0 with NumLock ON: VK_NUMPAD0 (0x60), Scan 0x52, Ext: false
        assert_eq!(cal.find_matched_key(0x60, 0x52, false), Some("numpad_0".to_string()));

        // Numpad 0 with NumLock OFF: VK_INSERT (0x2D), Scan 0x52, Ext: false
        assert_eq!(cal.find_matched_key(0x2D, 0x52, false), Some("numpad_0".to_string()));
    }

    #[test]
    fn test_custom_calibrated_signature() {
        let mut cal = CalibrationProfile::default();
        // Suppose user has a laptop where Numpad 7 emits custom scan code 0x88 with is_extended = false
        cal.signatures.insert(
            "numpad_7".to_string(),
            vec![KeySignature::new(0x67, 0x88, false)],
        );

        assert_eq!(cal.find_matched_key(0x67, 0x88, false), Some("numpad_7".to_string()));
        assert_eq!(cal.find_matched_key(0x67, 0x47, false), None);
    }

    #[test]
    fn test_system_keys_never_matched() {
        let mut cal = CalibrationProfile::standard_default();
        // Simulate corrupted signatures (like the ones found in user's config.json)
        cal.signatures.insert(
            "numpad_0".to_string(),
            vec![KeySignature::new(0x5B, 0x5B, true)], // Left Windows Key
        );
        cal.signatures.insert(
            "numpad_divide".to_string(),
            vec![KeySignature::new(0x1B, 0x01, false)], // Escape Key
        );
        cal.signatures.insert(
            "numpad_multiply".to_string(),
            vec![KeySignature::new(0xC0, 0x29, false)], // Tilde Key
        );

        // Windows key (0x5B) MUST NEVER MATCH, even if present in signatures
        assert_eq!(cal.find_matched_key(0x5B, 0x5B, true), None);

        // Escape key (0x1B) MUST NEVER MATCH, even if present in signatures
        assert_eq!(cal.find_matched_key(0x1B, 0x01, false), None);

        // Tilde key (0xC0) MUST NEVER MATCH, even if present in signatures
        assert_eq!(cal.find_matched_key(0xC0, 0x29, false), None);

        // Tab key (0x09) MUST NEVER MATCH
        assert_eq!(cal.find_matched_key(0x09, 0x0F, false), None);
    }

    #[test]
    fn test_regression_deck_mode_on_suppresses_and_executes() {
        let cal = CalibrationProfile::standard_default();
        let mut pressed = std::collections::HashSet::new();

        // Numpad 7 Key Down: Must SuppressAndExecute
        let (decision, key) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x67,
            0x47,
            false,
            false,
            true,
        );
        assert_eq!(decision, HookDecision::SuppressAndExecute);
        assert_eq!(key, Some("numpad_7".to_string()));

        // Numpad 7 Key Repeat (held down): Must SuppressOnly (no duplicate action)
        let (decision_repeat, key_repeat) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x67,
            0x47,
            false,
            false,
            true,
        );
        assert_eq!(decision_repeat, HookDecision::SuppressOnly);
        assert_eq!(key_repeat, Some("numpad_7".to_string()));

        // Numpad 7 Key Up: Must SuppressOnly and release from pressed set
        let (decision_up, key_up) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x67,
            0x47,
            false,
            false,
            false,
        );
        assert_eq!(decision_up, HookDecision::SuppressOnly);
        assert_eq!(key_up, Some("numpad_7".to_string()));
        assert!(!pressed.contains("numpad_7"));
    }

    #[test]
    fn test_regression_deck_mode_off_passes_through_all_keys() {
        let cal = CalibrationProfile::standard_default();
        let mut pressed = std::collections::HashSet::new();

        // Numpad 7 in Normal Mode: Must PassThrough
        let (decision, key) = evaluate_key_event(
            EngineMode::Normal,
            &cal,
            &mut pressed,
            0x67,
            0x47,
            false,
            false,
            true,
        );
        assert_eq!(decision, HookDecision::PassThrough);
        assert_eq!(key, None);

        // Top-row numbers in Normal Mode: Must PassThrough
        let (decision_top, _) = evaluate_key_event(
            EngineMode::Normal,
            &cal,
            &mut pressed,
            0x37,
            0x08,
            false,
            false,
            true,
        );
        assert_eq!(decision_top, HookDecision::PassThrough);
    }

    #[test]
    fn test_regression_main_keyboard_never_suppressed_in_deck_mode() {
        let cal = CalibrationProfile::standard_default();
        let mut pressed = std::collections::HashSet::new();

        // Main Enter (Scan 0x1C, Ext: false): MUST PassThrough even when Deck Mode is ON!
        let (decision_enter, _) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x0D,
            0x1C,
            false,
            false,
            true,
        );
        assert_eq!(decision_enter, HookDecision::PassThrough);

        // Top-row number 7 (Scan 0x08, Ext: false): MUST PassThrough even when Deck Mode is ON!
        let (decision_top7, _) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x37,
            0x08,
            false,
            false,
            true,
        );
        assert_eq!(decision_top7, HookDecision::PassThrough);

        // Dedicated Down Arrow (Scan 0x50, Ext: true): MUST PassThrough even when Deck Mode is ON!
        let (decision_arrow, _) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x28,
            0x50,
            true,
            false,
            true,
        );
        assert_eq!(decision_arrow, HookDecision::PassThrough);

        // Injected Key: MUST PassThrough even if matching numpad scan code!
        let (decision_injected, _) = evaluate_key_event(
            EngineMode::Deck,
            &cal,
            &mut pressed,
            0x67,
            0x47,
            false,
            true, // is_injected = true
            true,
        );
        assert_eq!(decision_injected, HookDecision::PassThrough);
    }

    #[test]
    fn test_numlock_variations_always_match_numpad_numlock() {
        let cal = CalibrationProfile::standard_default();
        // Standard NumLock
        assert_eq!(cal.find_matched_key(0x90, 0x45, false), Some("numpad_numlock".to_string()));
        // Extended NumLock (found on various external USB numeric keypads)
        assert_eq!(cal.find_matched_key(0x90, 0x45, true), Some("numpad_numlock".to_string()));
        // Zero-scan NumLock
        assert_eq!(cal.find_matched_key(0x90, 0x00, false), Some("numpad_numlock".to_string()));
    }

    #[test]
    fn test_passthrough_action_serialization() {
        let action = ActionConfig::Passthrough;
        let json = serde_json::to_string(&action).unwrap();
        assert_eq!(json, r#"{"type":"Passthrough"}"#);
        let deserialized: ActionConfig = serde_json::from_str(&json).unwrap();
        assert_eq!(deserialized, ActionConfig::Passthrough);
    }

    #[test]
    fn test_layer_switch_actions_serialization() {
        let toggle = ActionConfig::ToggleLayer;
        let toggle_json = serde_json::to_string(&toggle).unwrap();
        assert_eq!(toggle_json, r#"{"type":"ToggleLayer"}"#);
        let deserialized_toggle: ActionConfig = serde_json::from_str(&toggle_json).unwrap();
        assert_eq!(deserialized_toggle, ActionConfig::ToggleLayer);

        let switch = ActionConfig::SwitchLayer { layer: 1 };
        let switch_json = serde_json::to_string(&switch).unwrap();
        assert_eq!(switch_json, r#"{"type":"SwitchLayer","payload":{"layer":1}}"#);
        let deserialized_switch: ActionConfig = serde_json::from_str(&switch_json).unwrap();
        assert_eq!(deserialized_switch, ActionConfig::SwitchLayer { layer: 1 });
    }

    #[test]
    fn test_global_hotkey_serialization() {
        let hotkey = GlobalHotkeyConfig {
            enabled: true,
            modifiers: vec!["ctrl".to_string(), "shift".to_string()],
            key: "D".to_string(),
        };
        let json = serde_json::to_string(&hotkey).unwrap();
        let deserialized: GlobalHotkeyConfig = serde_json::from_str(&json).unwrap();
        assert!(deserialized.enabled);
        assert_eq!(deserialized.modifiers, vec!["ctrl", "shift"]);
        assert_eq!(deserialized.key, "D");
    }

    #[test]
    fn test_profile_with_layer_b_keys() {
        let mut prof = Profile {
            id: "test".to_string(),
            name: "Test Profile".to_string(),
            icon: "LayoutGrid".to_string(),
            keys: HashMap::new(),
            layer_b_keys: HashMap::new(),
            folders: vec![],
            app_association: Some("obs64.exe".to_string()),
        };

        prof.keys.insert("numpad_7".to_string(), KeyAssignment {
            key_id: "numpad_7".to_string(),
            label: "Layer A Key".to_string(),
            icon: "chrome".to_string(),
            color: None,
            action: Some(ActionConfig::Passthrough),
        });

        prof.layer_b_keys.insert("numpad_7".to_string(), KeyAssignment {
            key_id: "numpad_7".to_string(),
            label: "Layer B Key".to_string(),
            icon: "Layers".to_string(),
            color: Some("#8B5CF6".to_string()),
            action: Some(ActionConfig::ToggleLayer),
        });

        let json = serde_json::to_string(&prof).unwrap();
        let deserialized: Profile = serde_json::from_str(&json).unwrap();
        assert_eq!(deserialized.keys.get("numpad_7").unwrap().label, "Layer A Key");
        assert_eq!(deserialized.layer_b_keys.get("numpad_7").unwrap().label, "Layer B Key");
        assert_eq!(deserialized.app_association, Some("obs64.exe".to_string()));
    }

    #[test]
    fn test_app_volume_action_serialization() {
        let action = ActionConfig::AppVolume {
            target: "discord.exe".to_string(),
            operation: "volume_up".to_string(),
            amount: 0.05,
        };
        let json = serde_json::to_string(&action).unwrap();
        let deserialized: ActionConfig = serde_json::from_str(&json).unwrap();
        assert_eq!(action, deserialized);
    }

    #[test]
    fn test_app_settings_backward_compatibility() {
        // Legacy v2.0 JSON without hud / link fields must deserialize cleanly
        let legacy_json = r#"{
            "deck_mode": true,
            "active_profile_id": "gaming",
            "active_folder_id": null,
            "emergency_shortcut_enabled": true,
            "sound_feedback": false,
            "run_at_startup": false,
            "minimize_to_tray": true,
            "auto_profile_switching": true,
            "active_layer": 1
        }"#;
        let parsed: AppSettings = serde_json::from_str(legacy_json).unwrap();
        assert_eq!(parsed.active_profile_id, "gaming");
        assert_eq!(parsed.hud.mode, HudMode::Peek);
        assert_eq!(parsed.hud.orientation, "portrait");
        assert!(parsed.hud.show_volume_osd);
        assert!(!parsed.link.enabled);
        assert_eq!(parsed.link.port, 3789);
        assert_eq!(parsed.link.orientation, "auto");
    }
}
