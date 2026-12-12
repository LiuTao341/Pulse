# Pulse

**A lightweight, immersive local music player for Windows.**

Built with **Tauri 2, Rust, and vanilla HTML/CSS/JavaScript**. No frontend framework or build system required.

Just a few MB in size, compared to approximately 75 MB for the Electron version.

## Features

- **Music library** – Recursive scanning, incremental updates, and support for MP3, FLAC, WAV, OGG, OPUS, M4A, AAC, and WEBM.
- **Library browsing** – Browse by artist, album, or folder, with built-in search.
- **Playback** – Queue management, shuffle, repeat, gapless playback, and adjustable crossfade.
- **Lyrics** – Synced `.lrc` and embedded lyrics, automatic downloads, GBK support, Cantonese Jyutping, and Japanese romaji.
- **Album artwork** – Embedded artwork with automatic folder artwork fallback and caching.
- **Audio enhancements** – ReplayGain, high-frequency softening, crossfeed, and soft limiting.
- **Auto mixing** – BPM and beat detection for beat-aligned transitions.
- **Immersive UI** – Dynamic album artwork backgrounds, glassmorphism, and a compact mini player.
- **System integration** – Media keys, Windows Media Session, and system tray support.
- **Listening statistics** – Yearly listening reports with shareable PNG exports.
- **Artist management** – Automatic artist merging, duplicate detection, and manual corrections.
- **Automatic updates** – Check, download, and install new releases directly within the app.

## Download

Get the latest version from [GitHub Releases](https://github.com/LiuTao341/Pulse/releases).

| Version | Description |
|---|---|
| Portable | No installation required |
| Setup | Standard Windows installer |

## Development

### Requirements

- Node.js
- [Rust](https://rustup.rs)
- Windows 10/11 with WebView2

### Commands

```bash
npm install
npm run dev       # Run in development
npm run build     # Build the application
```

For local Windows packaging, run:

```text
scripts\build-win.bat
```

The executable will be generated in `src-tauri/target/release/`.

## Preview

Want to see the interface without installing the app?

Open `preview/index.html` directly in your browser. It uses simulated data and requires no backend.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Rust
- **Framework:** Tauri 2
- **Audio metadata:** lofty
- **Image processing:** image
- **Lyrics:** LRCLIB, to-jyutping, WanaKana

## Data Storage

Application data is stored in:

```text
%APPDATA%\app.pulse.player\library.json
```

Pulse automatically imports library folders, blacklist entries, and settings from the previous Electron version.

## License

See individual third-party library licenses in their respective repositories.
