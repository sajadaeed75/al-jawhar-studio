# AL-JAWHAR — Technical Architecture & Phase 0 Engineering Spec

**Version:** 0.1.0-foundation  
**Target Host:** Adobe After Effects 2022–2026+ (`AEFT` `22.0` to `99.9`)  
**Primary Source of Truth:** Master Product Specification Version 2.0

---

## 1. Development Environment

The panel UI and core TypeScript modules can be developed and tested with Node.js and npm without After Effects. Live host integration requires a compatible Adobe After Effects installation and the CEP debug configuration described in the installation instructions. Machine-specific environment details are intentionally not part of this architecture document.

---

## 2. After Effects 2022+ Compatibility: CEP vs. ExtendScript vs. UXP

| Technology | AE 2022–2025 Support | AE 2026+ Outlook | Capabilities | Decision |
| :--- | :--- | :--- | :--- | :--- |
| **UXP** | **Not supported in AE 2022–2025.** Public Beta began on AE Beta 27.1; GA targeted Q2 2027. | Future primary UI runtime. | Sandboxed FS, modern V8 JS, C++ hybrid plugins. | **Deferred** (prepare clean adapter boundary for future migration). |
| **CEP (CSXS 11 / 12)** | **Full production support** across AE 2022 (CEP 11 / Chromium 88 / Node 15.9), AE 2023 (CEP 11), AE 2024–2025 (CEP 12). | Supported through Dec 2028 (Marketplace cutoff) / End of 2029 (CEP retirement). | Chromium UI + Node.js (`--enable-nodejs --mixed-context`) + unrestricted local file/process orchestration + native `.zxp` packaging. | **Selected for UI & local orchestrator.** |
| **ExtendScript (`.jsx` / ES3)** | **Universal support** across all AE 2022–2026+ versions (standalone `.jsx` is not deprecated with CEP). | Remains supported by AE host scripting engine. | Direct DOM access: `app.project`, compositions, layers, keyframes, expression controls, render queue, undo groups. | **Selected for AE Host Engine.** |

### Manifest Strategy
`CSXS/manifest.xml` targets:
- `<Host Name="AEFT" Version="[22.0,99.9]" />` — covers After Effects 2022 (`22.0`) through 2025 (`25.x`) and forward releases.
- `<RequiredRuntime Name="CSXS" Version="11.0" />` — guarantees CEP 11+ baseline (Chromium 88+, Node.js 15.9+) and runs natively inside CEP 12 hosts (AE 2024/2025).
- `<CEFCommandLine>` includes `--enable-nodejs`, `--mixed-context`, `--allow-file-access-from-files`.

---

## 3. External Image & Audio Processing Integration Strategy

After Effects scripting APIs (`ExtendScript`) cannot perform modern neural image matting/cutout, spectral audio denoising, loudness normalization (LUFS), or fast waveform extraction.

**Selected Architecture: Local Sidecar / Hybrid Node Worker**
1. **UI Layer (Chromium / React / TypeScript):** Handles rendering, waveform visualization, asset browsing, and scene control editing.
2. **CEP Node.js Context:** Coordinates local filesystem I/O, asset caching, and spawns dedicated worker processes without blocking the AE UI thread.
3. **External Engines (To Be Integrated in Phases 3–4):**
   - **Audio Editing & Enhancement (Phase 3):**
     - `FFmpeg` (LGPL/GPL build considerations — commercial distribution must use LGPL-compliant shared build or user-installed binary path, or WebAssembly/native audio DSP). Handles format conversion, LUFS loudness normalization (`loudnorm`), EQ/compression, stem trimming, and waveform peak extraction.
     - Optional local DSP/neural speech enhancement via `ONNX Runtime` (MIT) with permissive-licensed models.
   - **Image Cutout (Phase 4):**
     - Local `ONNX Runtime` (`onnxruntime-node` or Python sidecar) running open-weight segmentation models (e.g., RMBG-1.4 / U2-Net / BiRefNet — verify individual model commercial license before bundling!) writing 32-bit RGBA PNG/EXR alpha mattes directly into `assets/cache/` for import into AE.
   - **Optional AI Generation (Phase 7):**
     - Strictly opt-in BYOK (Bring Your Own Key) or local endpoint adapter. Disabled by default; zero paid APIs invoked automatically.

---

## 4. Technical Limitations & Commercial Licensing Requirements

### Technical Limitations
1. **ExtendScript is ES3 (1999 spec):** No `let`/`const`, no arrow functions, no native `JSON` object, no `Array.prototype.map`, no `Promise`. All `.jsx` files must be strict ES3 with a bundled `json2.jsx` parser/serializer.
2. **Single-Threaded Host Bridge (`evalScript`):** Concurrent `evalScript` calls can interleave or drop callbacks. **Mitigation:** `HostBridge` serializes all AE calls through an async FIFO queue with request IDs, timeouts, and structured JSON envelopes.
3. **CEP Deprecation Horizon:** Adobe plans to disable CEP by default in Dec 2028 and retire it end of 2029. **Mitigation:** Strict separation between UI/Domain (`src/core/`), Bridge interface (`IHostBridge`), and AE implementation (`jsx/`) enables future UXP migration without rewriting business logic.
4. **Local Binary Licensing:** Commercial redistribution of `ffmpeg.exe` with GPL codecs (`libx264`, `fdk-aac`) triggers GPL obligations. Commercial builds must compile LGPL FFmpeg or invoke user-provided/permissive DSP libraries.

### Packaging & Licensing
1. **ZXP Digital Signing (`ZXPSignCmd`):** Distribution requires a `.zxp` package signed with `-tsa` timestamping. Note that modern CA hardware-token requirements complicate `.p12` signing; self-signed certificates with timestamping or custom installer workflows are common in AE plugin distribution.
2. **Commercial Software Licensing (Separate from ZXP):** Trial/activation/seat validation must live in an independent licensing service (not implemented in Phase 1).

---

## 5. Layer Boundaries

```
+-------------------------------------------------------------------+
|  AL-JAWHAR UI (React + TypeScript + Minimalist Dark Tokens)       |
|  Views: Studio Hub | Jawhar Scenes | Audio | Cutout | BG | VFX    |
+---------------------------------+---------------------------------+
                                  | Typed Contracts
+---------------------------------v---------------------------------+
|  Core Application Architecture (src/core/)                        |
|  - ModuleRegistry   - ErrorBus   - HostDetector   - AssetManager  |
|  - SceneCatalog / Validator / CollectionStore (Phase 2 Prep)      |
+---------------------------------+---------------------------------+
                                  | Serialized JSON Envelope Queue
+---------------------------------v---------------------------------+
|  Bridge Adapter (HostBridge.ts + CSInterface.ts)                  |
|  Mode: CEP (Live AE)  <--or-->  Standalone Browser Preview        |
+---------------------------------+---------------------------------+
                                  | evalScript("ALJAWHAR.dispatch()")
+---------------------------------v---------------------------------+
|  After Effects ExtendScript Engine (jsx/host.jsx - Strict ES3)    |
|  - Host Info   - Project/Comp Inspector   - Scene Inspector Stub  |
+-------------------------------------------------------------------+
```
