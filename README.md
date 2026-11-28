<p align="center">
  <img src="public/logo.svg" alt="NumDeck Logo" width="380" />
</p>

<p align="center">
  <strong>Turn your ordinary numpad into a customizable Stream Deck-style shortcut controller for Windows and Linux.</strong>
</p>

<p align="center">
  <a href="https://github.com/Naveen-io/NumDeck/releases"><img src="https://img.shields.io/badge/Release-v3.0.0-blue?style=flat-square" alt="Release 3.0.0"></a>
  <a href="https://microsoft.com/windows"><img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?logo=windows&style=flat-square" alt="Windows 10/11"></a>
  <a href="https://kernel.org"><img src="https://img.shields.io/badge/Linux-Ubuntu%20%7C%20Debian%20%7C%20Arch%20%7C%20Fedora-FCC624?logo=linux&logoColor=black&style=flat-square" alt="Linux"></a>
  <a href="https://rust-lang.org"><img src="https://img.shields.io/badge/Backend-Rust%20%28Zero--Polling%29-DEA584?logo=rust&style=flat-square" alt="Rust Backend"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/Frontend-React%2019%20%7C%20TypeScript-61DAFB?logo=react&style=flat-square" alt="React 19"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg?style=flat-square" alt="License: MIT"></a>
</p>

---

<p align="center">
  <img src="assets/screenshots/numdeck_workspace.png" alt="NumDeck Main Workspace" width="900" style="border-radius: 12px; border: 1px solid #1F2532;" />
</p>

## Overview

**NumDeck** transforms any standard physical numeric keypad into a powerful, customizable desktop control surface—bringing the convenience of expensive macro pads, audio mixers, and Stream Decks to your existing laptop keyboard or external USB numpad with **zero additional hardware cost**.

---

## What's New in NumDeck 3.0

1. **NumDeck Smart HUD (Floating Desktop Overlay)**:
   - Always-on-top, semi-transparent, non-focus-stealing (`WS_EX_NOACTIVATE`) overlay mirroring the exact 17-key physical layout.
   - **Portrait (`4×5`) & Landscape (`6×3` Wide Bar)**: Switch between vertical numpad mode and a sleek horizontal deck bar, dockable to corners or `Top Center` / `Bottom Center`.
   - **Peek Mode**: Pops up automatically when toggling Deck Mode, switching profiles/layers, pressing keys, or adjusting audio, then fades out smoothly.
   - **Pinned Mode**: Stays visible at any docked edge or custom dragged coordinates, with optional mouse click-through.

2. **Virtual GoXLR (Per-App Audio Mixer)**:
   - Native Windows Core Audio COM (`IAudioSessionManager2`, `ISimpleAudioVolume`, `IAudioEndpointVolume`) & Linux `pactl` per-application volume control.
   - Independently adjust or mute **Discord**, **Spotify**, **Active Foreground Game/Window** (`active_window`), **Master Output**, and **Microphone**, with hold-to-slide smooth volume stepping.
   - Live Audio OSD popup bar displays app icon, label, mute status, and percentage on screen.
   - Includes a dedicated **Audio Mixer** tab and **1-Click GoXLR Numpad Layout** template (also pre-loaded onto `Gaming` Layer B).

3. **NumDeck Link (Phone / Tablet Second Screen)**:
   - Built-in local LAN HTTP + RFC 6455 WebSocket server with instant QR code pairing and optional 4-digit PIN lock.
   - Place any smartphone or tablet next to your physical numpad in **Portrait (`4×5`)** or **Landscape (`6×3` Wide Bar)**—with **Auto-Rotate** detection and a tap-to-cycle layout pill—to display crisp live icons, labels, active layer, and animated key feedback in real time.

### Core Foundations (2.0+)
- **Global Deck Mode Hotkey (`Ctrl + Shift + D`)**: Interactive shortcut recorder and conflict guard.
- **Reliable Physical Numpad Detection & USB Isolation**: Distinguishes external USB keypads from built-in laptop keyboards using Raw Input (`WM_INPUT` + `WM_DEVICECHANGE` unplug pass-through).
- **Two-Layer Support (`Layer A` & `Layer B`)**: Doubles profile capacity with dedicated `ToggleLayer` / `SwitchLayer` actions.
- **Zero-Polling Automatic Profile Switching**: Instant event-driven foreground switching (`SetWinEventHook`) with 0.0% idle CPU.
- **Defender-Compliant Native Win32 Engine**: Zero child `powershell.exe` spawning; uses native Win32 APIs (`GetOpenFileNameW`, `ExtractIconExW`, `GetDIBits`).

---

## Release Artifacts & SHA-256 Checksums (v3.0.0)

| File | Type | SHA-256 Checksum |
| :--- | :--- | :--- |
| **`NumDeck-Windows-Setup.exe`** (`NumDeck_3.0.0_x64-setup.exe`) | NSIS Installer | `BC20781EFFAB5A77D5B273C0478A2BDE4E1D4D128AC926514A5E4539E1641C44` |
| **`NumDeck-Windows-Installer.msi`** (`NumDeck_3.0.0_x64_en-US.msi`) | MSI Package | `FB3A560155C6E89002FAC6C1E3BAA03FFB46129D2C81FCC053D876B618ED3A18` |
| **`NumDeck-Windows-Portable.exe`** (`numdeck.exe`) | Standalone Portable | `962210A18A994012D43D3E65AB1349177F77E099E1F375BB25CAE1623DC66146` |

---

## Installation & Downloads

### 🪟 Windows (Windows 10 / 11)
- **Installer (Recommended)**: Download **`NumDeck-Windows-Setup.exe`** from [GitHub Releases](https://github.com/Naveen-io/NumDeck/releases) and follow the setup wizard.
- **Portable**: Download **`NumDeck-Windows-Portable.exe`** and launch directly without installing.

### 🐧 Linux (Ubuntu, Debian, Fedora, Arch, and more)
- **AppImage (Universal)**: Download **`NumDeck-Linux-x86_64.AppImage`**, run `chmod +x NumDeck-Linux-x86_64.AppImage`, and launch.
- **Debian / Ubuntu Package**:
  ```bash
  sudo dpkg -i NumDeck-Linux-amd64.deb || sudo apt-get install -f -y
  ```
- **Portable Tarball**: Extract **`NumDeck-Linux-x86_64.tar.gz`** and run `./numdeck`.

---

## How to Use NumDeck

1. **Global Hotkey**: Press **`Ctrl + Shift + D`** from anywhere to toggle Deck Mode on or off (Emergency Disarm: tap **Escape 3 times** rapidly).
2. **Smart HUD**: Use **HUD & Link** to switch between **Peek Mode** (auto-fade overlay) and **Pinned Mode** (always visible).
3. **Virtual GoXLR**: Open **Audio Mixer** to test channels or load the 1-click GoXLR layout onto Layer B (`Gaming` &rarr; `Layer B` comes ready out of the box).
4. **Phone Link**: Turn ON **NumDeck Link** in **HUD & Link**, scan the QR code with your phone camera, and enjoy tactile hardware keys paired with a live dynamic companion display.

---

## License

NumDeck is open-source software licensed under the [MIT License](LICENSE).

Made by **[Naveen](https://github.com/Naveen-io)**.
