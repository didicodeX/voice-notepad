# AGENTS.md

## Cursor Cloud specific instructions

**Product**: Voice Notepad — a zero-dependency, client-side-only web app (HTML + CSS + JS). No build step, no package manager, no framework.

### Running the app

Serve the static files from the repo root with any HTTP server:

```
python3 -m http.server 8080
```

Then open `http://localhost:8080/` in Chrome/Chromium. The app uses the Web Speech API which is only available in Chromium-based browsers.

### Key caveats

- **No linter/test/build tooling exists** in this repo. There is no `package.json`, no test framework, and no build system. Linting/testing must be done manually or by adding tooling.
- **Microphone access** is unavailable in headless/cloud VMs — the "Tap to speak" voice input feature will show "Microphone access denied". All other functionality (note CRUD, localStorage persistence, rendering, per-note delete, Read all/Read last buttons) works without a microphone.
- **Browser requirement**: Chrome or Edge only. Firefox/Safari do not support the Web Speech API.
- Notes are persisted to `localStorage`; to test with pre-populated state, set the `voice-notepad-notes` key via the DevTools console.
