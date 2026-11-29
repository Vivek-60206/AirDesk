
<div align="center">

<img src="assets/website/airdesk-mark.svg" alt="AirDesk Logo" width="90" height="90" />

# AirDesk

### Your Desktop. Your Gestures. Your Control.

**Control Beyond Touch.**

A touchless Windows desktop controller powered by real-time computer vision, adaptive filtering, and a safety-first PySide6 Control Center.

<br>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-d6b779?style=for-the-badge&logo=githubpages&logoColor=10110f)](https://vivek-60206.github.io/AirDesk/)
[![Platform](https://img.shields.io/badge/Platform-Windows%2011-0078D4?style=for-the-badge&logo=windows11&logoColor=white)](docs/release-status.md)
[![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white)](#technology-stack)
[![Tests](https://img.shields.io/badge/Core%20Suite-164%20Passed-2ea44f?style=for-the-badge)](#project-status)

<br>

**[Try Live Browser Demo](https://vivek-60206.github.io/AirDesk/)** · **[Architecture](docs/architecture.md)** · **[Gesture Guide](docs/gestures.md)** · **[Release Status](docs/release-status.md)**

</div>

---

<div align="center">

## AirDesk in Action

### The Touchless Desktop Experience

Experience AirDesk through a full-quality project walkthrough showcasing real-time computer vision, gesture-based desktop interaction, cursor precision, click and drag controls, scrolling, audio management, and safety features.

<br>

### ▶ [WATCH AIRDESK IN ACTION](https://vivek-60206.github.io/AirDesk/?v=20261129#demonstration)

**[Experience AirDesk](https://vivek-60206.github.io/AirDesk/)** · **[View Original Video](https://github.com/Vivek-60206/AirDesk/releases/tag/demo-v1.0)**

<br>

*From hand movements to meaningful desktop interactions.*

</div>

> **Video availability:** The full-resolution project video is hosted on GitHub Releases. Depending on your browser, opening the MP4 may start a download.

---

## Explore AirDesk

| Section | Description |
|:---|:---|
| [Overview](#overview) | What AirDesk is and how it works |
| [Key Engineering Highlights](#key-engineering-highlights) | Core engineering decisions |
| [Gesture Reference](#gesture-reference) | Supported hand gestures |
| [Interactive Browser Demo](#interactive-browser-demo) | Experience gesture tracking online |
| [System Architecture](#system-architecture) | From camera input to desktop action |
| [Technology Stack](#technology-stack) | Frameworks and technologies |
| [Project Status](#project-status) | Testing and release progress |
| [Documentation](#documentation) | Technical references |
| [Repository Structure](#repository-structure) | Public project organization |

---

## Overview

**AirDesk** transforms a standard webcam into a responsive, low-latency desktop controller—allowing you to move the cursor, click, double-click desktop shortcuts, drag windows, scroll, and adjust system audio without touching a physical mouse.

All vision inference and desktop actions execute **100% locally** on your machine.

Rather than relying entirely on conventional input devices, AirDesk explores natural hand movements as an additional way to interact with a Windows desktop.

### At a Glance

| | |
|:---|:---|
| **Platform** | Windows 11 |
| **Core language** | Python 3.13 |
| **Input method** | Webcam-based hand tracking |
| **Desktop interface** | PySide6 Control Center |
| **Interaction** | Cursor, click, drag, scroll and audio |
| **Safety controls** | F8 pause, suppression pose and Emergency Stop |
| **Core validation** | 164 reported passing tests |
| **Public experience** | Website and interactive browser demo |

---

## Key Engineering Highlights

AirDesk brings computer vision, precision filtering, operating-system integration, and safety controls together in one desktop interaction system.

| Capability | How AirDesk Solves It |
|:---|:---|
| **Full-Screen & Taskbar Reach** | Maps a compact, ergonomically centered **44% × 44%** camera zone to the entire monitor so small hand movements reach every corner and the Windows taskbar without leaving the frame. |
| **Zero-Jitter Precision + Zero-Lag Snap** | **One Euro adaptive filtering** keeps the cursor rock-steady over small taskbar icons while snapping instantaneously during fast hand sweeps. |
| **Reliable Desktop Shortcut Opening** | Uses a **1.5s human-paced double-click window** and explicit OS double-click dispatch, paired with native Windows taskbar hit-testing so taskbar clicks never turn into accidental drags. |
| **Low-Latency Concurrent Pipeline** | Initializes camera capture and MediaPipe inference concurrently with single-frame driver buffering (`BUFFERSIZE=1`) and a **30 FPS** PySide6 Control Center preview. |
| **Safety-First Control Model** | Desktop actions start **OFF by default**, include a global **`F8`** pause/resume hotkey, a **3-finger suppression pose**, and a one-click **Emergency Stop**. |

---

## Gesture Reference

### Seven Gestures. Practical Desktop Control.

Six gestures perform everyday desktop actions, while a seventh provides an additional safety mechanism.

| Gesture | Desktop Action | Category |
|:---|:---|:---|
| **Index Finger** | Move cursor across full screen & taskbar | `Pointer` |
| **Thumb–Index Pinch** | Left click, double-click shortcuts & window drag | `Click` |
| **Victory (2 Fingers)** | Smooth native Windows wheel scrolling | `Navigation` |
| **Thumb Up** | System volume up | `Audio` |
| **Thumb Down** | System volume down | `Audio` |
| **Closed Fist** | Mute / unmute system audio | `Audio` |
| **Three Fingers** | Safety suppression pose (blocks accidental clicks) | `Safety` |

> **Recognition note:** Actual recognition accuracy depends on camera placement, lighting, and tracking conditions.

For additional information, explore the [Gesture Guide](docs/gestures.md).

---

## Interactive Browser Demo

### Experience AirDesk Without Installing Anything

Experience AirDesk's hand tracking, virtual cursor, and pinch interactions directly in your browser.

<div align="center">

[![Live Demo](https://img.shields.io/badge/LAUNCH_INTERACTIVE_EXPERIENCE-d6b779?style=for-the-badge&logo=googlechrome&logoColor=10110f)](https://vivek-60206.github.io/AirDesk/)

</div>

### Browser Experience

- **Live URL:** <https://vivek-60206.github.io/AirDesk/>
- **Opt-in Camera:** Video access starts only when you click **Start camera demo** and stops immediately on **Stop** or page exit.
- **Video Only:** No microphone access is requested; frames are processed locally in your browser.
- **Privacy Note:** The browser demo loads MediaPipe Tasks SDK; Google's [MediaPipe privacy notice](https://developers.google.com/edge/mediapipe/solutions/privacy) describes usage/performance metrics sent by the SDK.

> **Important:** The browser demo is a simulated showcase workspace and does not control your operating system.

---

## System Architecture

### From Hand Movement to Desktop Action

AirDesk connects webcam input, hand landmark tracking, gesture recognition, and desktop automation through a coordinated processing pipeline.

```mermaid
flowchart TD
    A["Webcam Input"]
    B["OpenCV Frame Processing"]
    C["MediaPipe Hand Tracking"]
    D["Gesture Recognition"]
    E["One Euro Adaptive Filtering"]
    F["Windows Desktop Actions"]
    G["PySide6 Control Center"]
    H["Safety Controls"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    G --> H
    H -. "Pause / Stop" .-> F
```

**Processing overview:** Camera frames provide visual input, hand landmarks support gesture interpretation, and supported gestures are translated into Windows desktop controls.

The PySide6 Control Center provides the application interface, while safety controls enable users to interrupt gesture-driven interaction.

For a detailed technical description, visit [Architecture Overview](docs/architecture.md).

---

## Technology Stack

AirDesk combines computer vision, machine learning utilities, desktop automation, and a native Windows interface.

| Layer | Technologies |
|:---|:---|
| **Core & Vision** | Python 3.13, OpenCV, MediaPipe, NumPy, scikit-learn |
| **Desktop UI & Control** | PySide6 (Qt), PyAutoGUI, Windows User32 Hit-Testing |
| **Verification** | Pytest (`164` automated tests passing in the private core) |

### Technology Highlights

<div align="center">

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=flat-square&logo=opencv&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-0097A7?style=flat-square)
![NumPy](https://img.shields.io/badge/NumPy-013243?style=flat-square&logo=numpy&logoColor=white)
![PySide6](https://img.shields.io/badge/PySide6-41CD52?style=flat-square&logo=qt&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)

</div>

---

## Project Status

### Development and Validation

| Component | Current Status |
|:---|:---|
| **Windows desktop core** | Launched and manually verified |
| **Core automated tests** | 164 passing tests reported |
| **Public website** | Hosted on GitHub Pages |
| **Interactive browser demo** | Available |
| **Project demonstration video** | Available through GitHub Releases |
| **Standalone executable** | Not publicly available |
| **Release verification** | Signing and verification in progress |

### Current Release Details

- **Desktop Core:** Launched and manually verified on Windows 11 with `164` passing unit and lifecycle tests in the private `AirDesk-Core` repository.
- **Public Showcase & Website:** Hosted via GitHub Actions on GitHub Pages (`.github/workflows/pages.yml`).
- **Standalone Executable:** The unsigned PyInstaller candidate is not yet a public release due to Windows 11 Smart App Control policy; code-signing via MSIX is tracked in [Windows release status](docs/release-status.md).

> **Release clarification:** The project demonstration video is not an application installer. No verified public standalone executable is currently available.

---

## Documentation

Explore the technical details and development process through the public project documentation.

| Document | Description |
|:---|:---|
| [Architecture Overview](docs/architecture.md) | System architecture and processing pipeline |
| [Gesture Guide](docs/gestures.md) | Supported gestures and desktop controls |
| [Development & Testing](docs/development.md) | Development environment and verification |
| [Windows Release Status](docs/release-status.md) | Distribution progress and release requirements |

---

## Repository Structure

```text
AirDesk/
├── .github/
│   └── workflows/
│       └── pages.yml
├── assets/
│   └── website/
├── docs/
├── scripts/
│   └── validate_site.py
├── index.html
├── styles.css
├── script.js
├── demo.css
├── demo.js
├── LICENSE
└── README.md
```

**Repository contents**

- `.github/workflows/pages.yml` — Automated GitHub Pages deployment
- `assets/website/` — Brand mark and visual assets
- `docs/` — Architecture, gesture, development, and release documentation
- `scripts/validate_site.py` — HTML, asset, and anchor validation script
- `index.html` — Showcase landing page and live demo
- `styles.css` — Showcase styling
- `script.js` — Navigation and interactive UI
- `demo.css` / `demo.js` — Browser MediaPipe hand-tracking demo
- `LICENSE` — All rights reserved
- `README.md` — Project overview and documentation navigation

---

## License & Source Separation

**All rights reserved.** See [LICENSE](LICENSE).

This repository is the **public product showcase, live browser demo, and documentation** for AirDesk.

The private production desktop source code and test suite remain in the separate private **`AirDesk-Core`** repository.

---

<div align="center">

### AirDesk

**Your Desktop. Your Gestures. Your Control.**

A different way to interact.

<br>

[![Experience AirDesk](https://img.shields.io/badge/EXPERIENCE_AIRDESK-d6b779?style=for-the-badge&logo=githubpages&logoColor=10110f)](https://vivek-60206.github.io/AirDesk/)

**[Watch AirDesk in Action](https://vivek-60206.github.io/AirDesk/?v=20261129#demonstration)**

---

<sub>Built for a more natural way to interact with Windows.</sub>

</div>
