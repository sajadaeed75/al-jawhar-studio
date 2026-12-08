# AL-JAWHAR Studio

AL-JAWHAR Studio is an early-stage Adobe After Effects CEP panel for building editable commercial scenes and backgrounds with native After Effects layers. The repository currently contains the studio shell, host bridge, diagnostics, scene catalog and collection model, five scene definitions, and ten background presets.

> **Project status:** Foundation / early development. Scenes and backgrounds are the active milestone. Audio processing, subject cutout, VFX, and AI generation are planned and are not implemented. Live integration has been manually verified in After Effects 2025; other supported versions have not been verified. Browser preview does not execute After Effects actions.

## Requirements

- Windows 10 or later for the included CEP installation script
- Adobe After Effects 2022 or later for live host integration
- Node.js 22.12+, 24.x, or 26+ and npm for development and builds

You can run the web preview and core tests without installing After Effects.

## Quick Start

```powershell
npm ci
npm run dev
```

Open the Vite URL printed in the terminal to explore the browser preview. Host-only actions will report that After Effects is unavailable in this mode.

## Build and Test

```powershell
npm test
npm run typecheck
npm run build
npm audit --audit-level=high
```

The production build is written to `dist/`. Run the test and build commands locally before submitting changes; GitHub Actions runs the same checks on Windows for pull requests and pushes to `main`.

## Install as a CEP Panel (Windows)

1. Install dependencies with `npm ci`.
2. Build the panel with `npm run build`.
3. In PowerShell, run `scripts/install-cep.ps1` from the project directory. The script enables CEP debug mode for the current Windows user and creates a directory junction in the Adobe CEP extensions folder.
4. Restart After Effects and open **Window > Extensions > AL-JAWHAR Studio**.

To remove the junction, run `scripts/install-cep.ps1 -Uninstall`. The installer changes the current user's CEP debug registry settings; review the script before running it. The panel requires CEP debug mode and is not a signed production installer.

## Current Modules

| Module | Status | Scope |
| --- | --- | --- |
| Studio Hub | Active | Host detection, bridge ping, and module overview |
| Jawhar Scenes | Active | Scene catalog, manifest validation, collections, and ExtendScript scene actions |
| Background Studio | Active | Background preset library and ExtendScript build actions |
| Diagnostics | Active | Host bridge and application diagnostics |
| Audio Studio | Planned | Audio trimming and enhancement |
| Cutout Lab | Planned | Local subject isolation |
| VFX & Look | Planned | Effects and finishing presets |
| AI Studio | Planned | Opt-in generation adapters |

The built-in scene and background libraries describe editable compositions and presets; they do not include finished `.aep` project files or guarantee visual output on every host. The sidecar integrations and commercial packaging described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) are future work.

## Architecture

- `src/` contains the React UI, domain models, validation, and serialized CEP bridge.
- `jsx/` contains the ExtendScript host implementation and scene/background builders. ExtendScript code must remain ES3-compatible.
- `CSXS/manifest.xml` defines the CEP extension and its After Effects host range.
- `tests/` contains the Vitest suite for core behavior and built-in catalog data.
- `docs/ARCHITECTURE.md` describes integration boundaries, compatibility decisions, and planned external processing.

The ExtendScript JSON polyfill in `jsx/lib/json2.jsx` is based on Douglas Crockford's public-domain JSON2.

## Compatibility and Limitations

The CEP manifest targets After Effects 2022 and later. The UI can be previewed in a regular browser, but host operations require the panel to run inside After Effects. CEP installation, builds inside After Effects, and generated compositions should be verified on each target After Effects release before relying on them in production.

AL-JAWHAR Studio is licensed under the MIT License. Third-party dependencies retain their respective licenses.