<p align="center">
  <img src="public/logo.svg" alt="NumDeck Logo" width="380" />
</p>

<p align="center">
  <strong>Turn your ordinary numpad into a customizable Stream Deck-style shortcut controller for Windows and Linux.</strong>
</p>

<p align="center">
  <a href="https://github.com/Naveen-io/NumDeck/releases"><img src="https://img.shields.io/badge/Release-v3.2.0-blue?style=flat-square" alt="Release 3.2.0"></a>
  <a href="https://microsoft.com/windows"><img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&style=flat-square" alt="Windows 10/11"></a>
  <a href="https://kernel.org"><img src="https://img.shields.io/badge/Linux-Ubuntu%20%7C%20Debian%20%7C%20Arch%20%7C%20Fedora-FCC624?logo=linux&logoColor=black&style=flat-square" alt="Linux"></a>
  <a href="https://rust-lang.org"><img src="https://img.shields.io/badge/Backend-Rust%20%28Zero--Polling%29-DEA584?logo=rust&style=flat-square" alt="Rust Backend"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/Frontend-React%2019%20%7C%20TypeScript-61DAFB?logo=react&style=flat-square" alt="React 19"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg?style=flat-square" alt="License: MIT"></a>
</p>

---

<p align="center">
  <img src="assets/screenshots/numdeck_workspace.png" alt="NumDeck v3.1.1 Main Deck Workspace" width="900" style="border-radius: 12px; border: 1px solid #1F2532;" />
</p>

## Overview

**NumDeck** transforms any standard physical numeric keypad into a powerful, customizable desktop control surface—bringing the convenience of dedicated macro pads, per-app audio mixers, and Stream Decks to your existing laptop keyboard or external USB numpad with **zero additional hardware cost**.

---

## Interface Gallery

| Overview Dashboard | Virtual GoXLR Audio Mixer |
| :---: | :---: |
| <img src="assets/screenshots/numdeck_home.png" alt="NumDeck Overview Dashboard" width="430" /> | <img src="assets/screenshots/numdeck_mixer.png" alt="NumDeck Audio Mixer & Preloaded Presets" width="430" /> |
| **Smart HUD & Phone Link Studio** | **Dark & Pastel Workspace Themes** |
| <img src="assets/screenshots/numdeck_hud_link.png" alt="Smart HUD and Phone Link Studio" width="430" /> | <img src="assets/screenshots/numdeck_themes.png" alt="Dark and Pastel Workspace Themes" width="430" /> |

---

## What's New in NumDeck 3.2

1. **Mechanical Key Sounds Studio & Online Switch Packs (`Settings → Key Sounds`)**:
   - **7 Built-in Instant Switch Profiles**: Choose **No Sound (Silent)**, **Thocky (Milky Yellow)**, **Cherry MX Blue**, **Cherry MX Brown**, **Cherry MX Red**, **Holy Panda (Lubed)**, or **Classic Typewriter** via zero-latency Web Audio synthesis.
   - **Grab Real Sound Packs from the Internet**: One-click download & IndexedDB offline caching for real recorded switch packs (*Banana Split Lubed*, *NovelKeys Cream*, *Topre Purple Hybrid*, *Cherry MX Blue/Brown/Red/Black*, *Kailh Box Jade*, *Akko Lavender Purple*, *Everglide Oreo*) plus custom Mechvibes/Wayvibes GitHub URL import.
   - **Low-Volume Tuning, Pitch & Instant Click Preview**: Fine SFX volume (`0–100%`) with quick presets (*Whisper 12%*, *Low 25%*, *Subtle 45%*), `-6` to `+6 st` pitch tuning, Live Sound Check Pad, and optional UI grid click feedback.

2. **Redesigned Studio UI, Single-Viewport Layouts & Themes**:
   - **No-Scroll Overview & My Deck**: Clean, viewport-fitted layouts with a collapsible sidebar, header utility dock, `Ctrl+K` quick key search, and multi-color official brand icons.
   - **11 Built-in Themes**: Switch live between **Dark Modes** (*Midnight Slate*, *Obsidian Cyber*, *Nordic Forest*, *Royal Amethyst*), **Dark Pastels** (*Pastel Lavender*, *Pastel Mint*, *Pastel Peach*, *Pastel Rose Dusk*), and **Soft Pastels** (*Pastel Sky*, *Pastel Blossom*, *Pastel Matcha*).

3. **NumDeck Smart HUD (Floating Desktop Overlay)**:
   - Always-on-top, semi-transparent, non-focus-stealing (`WS_EX_NOACTIVATE`) overlay mirroring the exact 17-key physical layout with an interactive screen dock previewer.
   - **Portrait (`4×5`) & Landscape (`6×3` Wide Bar)**: Switch between vertical numpad mode and a sleek horizontal deck bar, dockable to corners or centered top/bottom edges.
   - **Peek Mode & Pinned Mode**: Pops up automatically on Deck Mode changes, profile/layer switches, key presses, or volume changes, or stays pinned with optional click-through.

4. **Virtual GoXLR (Per-App Audio Mixer + Preloaded Presets)**:
   - Native Windows Core Audio COM (`IAudioSessionManager2`, `ISimpleAudioVolume`, `IAudioEndpointVolume`) & Linux `pactl` per-application volume control.
   - Includes **4 1-Click Mixer Presets** (*Streamer & Gamer*, *Creator & OBS Studio*, *Focus & Media*, *Meetings & Calls*) plus **8 Preloaded App Strips** (*Spotify*, *Discord*, *Chrome*, *Edge*, *OBS Studio*, *VLC*, *Firefox*, *Teams*) with instant Layer B key column binding and live OSD popups.

5. **NumDeck Link (Phone / Tablet Second Screen)**:
   - Built-in local LAN HTTP + RFC 6455 WebSocket server with auto-refreshing QR code pairing, multi-IP switching for Wi-Fi/hotspots, WebSocket heartbeat keepalive, and optional 4-digit PIN lock.
   - Place any smartphone or tablet next to your physical numpad in **Portrait (`4×5`)** or **Landscape (`6×3` Wide Bar)** with **Auto-Rotate** detection.

### Core Foundations (2.0+)
- **Global Deck Mode Hotkey (`Ctrl + Shift + D`)**: Interactive shortcut recorder and conflict guard (plus Triple-Escape emergency disarm).
- **Reliable Physical Numpad Detection & USB Separation**: Distinguishes external USB keypads from built-in laptop keyboards using Raw Input (`WM_INPUT` + `WM_DEVICECHANGE`).
- **Two-Layer Support (`Layer A` & `Layer B`)**: Doubles profile capacity with dedicated `ToggleLayer` / `SwitchLayer` actions.
- **Zero-Polling Automatic Profile Switching**: Instant event-driven foreground switching (`SetWinEventHook`) with minimal CPU overhead.

---

## Release Artifacts & SHA-256 Checksums (v3.2.0)

| File | Type | SHA-256 Checksum |
| :--- | :--- | :--- |
| **`NumDeck_3.2.0_x64-setup.exe`** (`NumDeck-Windows-Setup.exe`) | NSIS Installer | `FE2AAF87E4521FEBF271CECBE48CCF09DA68A7CDCEBA5ED7CE49812635D5BA5B` |
| **`NumDeck_3.2.0_x64_en-US.msi`** (`NumDeck-Windows-Installer.msi`) | MSI Package | `0397310C8B61456DB49A60B4331E7F43EDDF1D5BF3151827C7257AB59B8E93DA` |
| **`numdeck.exe`** (`NumDeck-Windows-Portable.exe`) | Standalone Portable | `E11F6677A0EBF51B66EE58E90661D8C2415C249CA0258900C4B35916FA0C038A` |

---

## Installation & Downloads

### Windows (Windows 10 / 11)
- **Installer (Recommended)**: Download **`NumDeck-Windows-Setup.exe`** from [GitHub Releases](https://github.com/Naveen-io/NumDeck/releases) and follow the setup wizard.
- **Portable**: Download **`NumDeck-Windows-Portable.exe`** and launch directly without installing.

### Linux (Ubuntu, Debian, Fedora, Arch, and more)
- **AppImage (Universal)**: Download **`NumDeck-Linux-x86_64.AppImage`**, run `chmod +x NumDeck-Linux-x86_64.AppImage`, and launch.
- **Debian / Ubuntu Package**:
  ```bash
  sudo dpkg -i NumDeck-Linux-amd64.deb || sudo apt-get install -f -y
  ```
- **Portable Tarball**: Extract **`NumDeck-Linux-x86_64.tar.gz`** and run `./numdeck`.

---

## How to Use NumDeck

1. **Global Hotkey**: Press **`Ctrl + Shift + D`** from anywhere to toggle Deck Mode on or off (Emergency Disarm: tap **Escape 3 times** rapidly).
2. **Smart HUD**: Use **HUD & Link** to configure the visual dock overlay in **Peek Mode** or **Pinned Mode**.
3. **Virtual GoXLR**: Open **Audio Mixer** to control live apps or apply a 1-click GoXLR layout preset onto Layer A or Layer B.
4. **Phone Link**: Turn ON **Phone Link Display** in **HUD & Link**, scan the QR code with your phone browser over the same Wi-Fi/hotspot, and tap or watch keys trigger live.

---

## License

NumDeck is open-source software licensed under the [MIT License](LICENSE).

Made by **[Naveen](https://github.com/Naveen-io)**.
