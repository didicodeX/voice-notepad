# Voice Notepad

> Hands-free notes. Tap once to speak.

![Voice Notepad screenshot](voice-notepad.png)

A minimal, voice-first notepad that runs entirely in the browser — no server, no install, no account. Tap the button once to start dictating; your notes are saved automatically to `localStorage`.

---

## Features

### Voice commands

While the mic is active, say any of these phrases instead of tapping the button:

| Command | What it does |
|---|---|
| `stop` / `done` | Stop listening |
| `read last` / `read that again` | Read the most recent note aloud |
| `delete last` / `undo` | Remove the newest note |
| `clear all` | Ask for confirmation, then erase everything |
| `help` / `commands` | TTS reads the full command list |

### Note tagging

Prefix your speech to tag a note:

- `reminder: pick up groceries` → saved as a **reminder** (amber accent)
- `note: call dentist` → saved as a **note** with the prefix stripped

### Sound cues

Short Web Audio tones give instant feedback without conflicting with the microphone:

- **Ascending beep** — mic started
- **High short beep** — note saved
- **Descending beep** — note deleted
- **Low buzz** — error

### Other

- **Interim transcript** — see what the mic is hearing in real time as you speak
- **Timestamps** — each note shows the time it was created; read aloud when using "Read last" or "Read all"
- **Per-note delete** — delete any individual note with its Delete button
- **"Read all" / "Read last" empty state** — says "You have no notes yet" instead of silence
- **Storage fallback** — if `localStorage` is unavailable (private mode, quota exceeded), notes are kept in memory for the session with a warning banner

---

## Usage

No build step required. Open `index.html` directly in Chrome or Edge (Firefox does not support the Web Speech API).

```
voice-notepad/
├── index.html
├── app.js
└── styles.css
```

> **Browser requirement:** Chrome or Edge — the Web Speech API (`SpeechRecognition`) is not supported in Firefox or Safari.

---

## Voice command reference card

```
Tap once          Start / stop listening
─────────────────────────────────────────
"stop"            Stop listening
"read last"       Read newest note
"delete last"     Remove newest note
"clear all"       Erase all (asks "yes" to confirm)
"help"            Hear this list

"reminder: ..."   Save as reminder (amber)
"note: ..."       Save as note (green)
```
