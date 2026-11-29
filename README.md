<div align="center">

<img src="assets/website/airdesk-mark.svg" alt="AirDesk Logo" width="76" height="76" />

# AirDesk

### **Your Desktop. Your Gestures. Your Control.**

A touchless Windows desktop controller powered by real-time computer vision, adaptive filtering, and a safety-first PySide6 Control Center.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-d6b779?style=for-the-badge&logo=githubpages&logoColor=10110f)](https://vivek-60206.github.io/AirDesk/)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011-0078D4?style=for-the-badge&logo=windows11&logoColor=white)](docs/release-status.md)
[![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white)](#technology-stack)
[![Tests](https://img.shields.io/badge/Core%20Suite-164%20Passed-2ea44f?style=for-the-badge)](#project-status)

[Try Live Browser Demo](https://vivek-60206.github.io/AirDesk/) · [Architecture](docs/architecture.md) · [Gesture Guide](docs/gestures.md) · [Release Status](docs/release-status.md)

</div>

---


---

## AirDesk in Action

### The Touchless Desktop Experience

Experience AirDesk through a full-quality project walkthrough showcasing real-time computer vision, gesture-based desktop interaction, cursor precision, click and drag controls, scrolling, audio management, and safety features.

<div align="center">

### ▶ [WATCH AIRDESK IN ACTION](https://github.com/Vivek-60206/AirDesk/releases/download/demo-v1.0/Linkdin_FinaL_Video.mp4)

**[Watch the Project Film](https://github.com/Vivek-60206/AirDesk/releases/tag/demo-v1.0)** · **[Explore the Live Experience](https://vivek-60206.github.io/AirDesk/)**

</div>

> The full-resolution project video is hosted on GitHub Releases. Depending on your browser, opening the MP4 may start a download.

---

## Overview

**AirDesk** transforms a standard webcam into a responsive, low-latency desktop controller—allowing you to move the cursor, click, double-click desktop shortcuts, drag windows, scroll, and adjust system audio without touching a physical mouse.

All vision inference and desktop actions execute **100% locally** on your machine.

---

## Key Engineering Highlights

| Capability | How AirDesk Solves It |
|---|---|
| **Full-Screen & Taskbar Reach** | Maps a compact, ergonomically centered **44% × 44%** camera zone to the entire monitor so small hand movements reach every corner and the Windows taskbar without leaving the frame. |
| **Zero-Jitter Precision + Zero-Lag Snap** | **One Euro adaptive filtering** keeps the cursor rock-steady over small taskbar icons while snapping instantaneously during fast hand sweeps. |
| **Reliable Desktop Shortcut Opening** | Uses a **1.5s human-paced double-click window** and explicit OS double-click dispatch, paired with native Windows taskbar hit-testing so taskbar clicks never turn into accidental drags. |
| **Low-Latency Concurrent Pipeline** | Initializes camera capture and MediaPipe inference concurrently with single-frame driver buffering (`BUFFERSIZE=1`) and a **30 FPS** PySide6 Control Center preview. |
| **Safety-First Control Model** | Desktop actions start **OFF by default**, include a global **`F8`** pause/resume hotkey, a **3-finger suppression pose**, and a one-click **Emergency Stop**. |

---

## Gesture Reference

| Gesture | Desktop Action | Category |
|---|---|---|
| **Index Finger** | Move cursor across full screen & taskbar | `Pointer` |
| **Thumb–Index Pinch** | Left click, double-click shortcuts & window drag | `Click` |
| **Victory (2 Fingers)** | Smooth native Windows wheel scrolling | `Navigation` |
| **Thumb Up** | System volume up | `Audio` |
| **Thumb Down** | System volume down | `Audio` |
| **Closed Fist** | Mute / unmute system audio | `Audio` |
| **Three Fingers** | Safety suppression pose (blocks accidental clicks) | `Safety` |

> *Actual recognition accuracy depends on camera placement, lighting, and tracking conditions.*

---

## Interactive Browser Demo

Experience AirDesk's hand tracking, virtual cursor, and pinch interactions directly in your browser without installing anything:

- **Live URL:** <https://vivek-60206.github.io/AirDesk/>
- **Opt-in Camera:** Video access starts only when you click **Start camera demo** and stops immediately on **Stop** or page exit.
- **Video Only:** No microphone access is requested; frames are processed locally in your browser.
- **Privacy Note:** The browser demo loads MediaPipe Tasks SDK; Google's [MediaPipe privacy notice](https://developers.google.com/edge/mediapipe/solutions/privacy) describes usage/performance metrics sent by the SDK.

*The browser demo is a simulated showcase workspace and does not control your operating system.*

---

## Technology Stack

- **Core & Vision:** Python 3.13, OpenCV, MediaPipe, NumPy, scikit-learn
- **Desktop UI & Control:** PySide6 (Qt), PyAutoGUI, Windows User32 Hit-Testing
- **Verification:** Pytest (`164` automated tests passing in the private core)

---

## Project Status

- **Desktop Core:** Launched and manually verified on Windows 11 with `164` passing unit and lifecycle tests in the private `AirDesk-Core` repository.
- **Public Showcase & Website:** Hosted via GitHub Actions on GitHub Pages (`.github/workflows/pages.yml`).
- **Standalone Executable:** The unsigned PyInstaller candidate is not yet a public release due to Windows 11 Smart App Control policy; code-signing via MSIX is tracked in [Windows release status](docs/release-status.md).

---

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Gesture Guide](docs/gestures.md)
- [Development & Testing](docs/development.md)
- [Windows Release Status](docs/release-status.md)

---

## Repository Structure

```text
AirDesk/
├── .github/workflows/pages.yml   # Automated GitHub Pages deployment
├── assets/website/               # Brand mark & visual assets
├── docs/                         # Architecture, gestures, and release docs
├── scripts/validate_site.py      # HTML/asset/anchor validation script
├── index.html                    # Showcase landing page & live demo
├── styles.css                    # Showcase styling
├── script.js                     # Navigation & interactive UI
├── demo.css / demo.js            # Browser MediaPipe hand-tracking demo
├── LICENSE                       # All rights reserved
└── README.md
```

---

## License & Source Separation

**All rights reserved.** See [LICENSE](LICENSE).

This repository is the **public product showcase, live browser demo, and documentation** for AirDesk. The private production desktop source code and test suite remain in the separate private **`AirDesk-Core`** repository.
