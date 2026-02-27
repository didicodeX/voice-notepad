(function () {
  'use strict';

  const STORAGE_KEY = 'voice-notepad-notes';

  const micBtn        = document.getElementById('micBtn');
  const statusEl      = document.getElementById('status');
  const interimEl     = document.getElementById('interim');
  const notesList     = document.getElementById('notesList');
  const readAllBtn    = document.getElementById('readAllBtn');
  const readLastBtn   = document.getElementById('readLastBtn');
  const unsupportedBanner = document.getElementById('unsupported');
  const errorBanner   = document.getElementById('error');

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    unsupportedBanner.classList.remove('hidden');
    micBtn.disabled = true;
    return;
  }

  // ── Storage availability ───────────────────────────────
  let storageAvailable = true;
  try {
    localStorage.setItem('__test__', '1');
    localStorage.removeItem('__test__');
  } catch (_) {
    storageAvailable = false;
  }

  // ── State ──────────────────────────────────────────────
  let notes          = loadNotes();
  let recognition    = null;
  let isListening    = false;
  let pendingClearAll = false;
  let audioCtx       = null;

  // ── Voice commands ─────────────────────────────────────
  const VOICE_COMMANDS = {
    stop:       ['stop', 'done', 'stop listening', 'stop recording'],
    readLast:   ['read last', 'read that again', 'read it again', 'repeat that'],
    deleteLast: ['delete last', 'remove last', 'undo'],
    clearAll:   ['clear all', 'delete all', 'erase all', 'clear notes'],
    help:       ['help', 'commands', 'what can i say'],
  };

  const HELP_TEXT =
    'Available commands. ' +
    'Stop or Done — stop listening. ' +
    'Read last — hear your latest note. ' +
    'Delete last — remove the newest note. ' +
    'Clear all — erase everything. ' +
    'Say Reminder colon before your text to tag it as a reminder. ' +
    'Help — hear this list again.';

  // ── Audio ──────────────────────────────────────────────
  function ensureAudioCtx() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (_) {}
    }
  }

  function playBeep(type) {
    if (!audioCtx) return;
    try {
      const osc  = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const t = audioCtx.currentTime;

      if (type === 'start') {
        osc.frequency.setValueAtTime(440, t);
        osc.frequency.linearRampToValueAtTime(660, t + 0.15);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.start(t); osc.stop(t + 0.25);

      } else if (type === 'save') {
        osc.frequency.setValueAtTime(880, t);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.start(t); osc.stop(t + 0.15);

      } else if (type === 'delete') {
        osc.frequency.setValueAtTime(550, t);
        osc.frequency.linearRampToValueAtTime(330, t + 0.2);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.start(t); osc.stop(t + 0.25);

      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.start(t); osc.stop(t + 0.35);
      }
    } catch (_) {}
  }

  // ── Storage ────────────────────────────────────────────
  function loadNotes() {
    if (!storageAvailable) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw).map(function (n, i) {
        // Migrate old plain-string format
        if (typeof n === 'string') {
          return { id: i + '_legacy', text: n, createdAt: Date.now(), type: 'note' };
        }
        return n;
      });
    } catch (_) {
      return [];
    }
  }

  function saveNotes() {
    if (!storageAvailable) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (_) {
      storageAvailable = false;
      showError('Storage full — notes won\'t be saved this session.');
    }
  }

  // ── UI helpers ─────────────────────────────────────────
  function showError(msg) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
    setTimeout(function () { errorBanner.classList.add('hidden'); }, 5000);
  }

  function setStatus(text) { statusEl.textContent = text; }
  function setInterim(text) { interimEl.textContent = text; }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function updateMicBtn() {
    micBtn.classList.toggle('listening', isListening);
    micBtn.textContent = isListening ? 'Tap to stop' : 'Tap to speak';
  }

  // ── Notes CRUD ─────────────────────────────────────────
  function addNote(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    let type    = 'note';
    let content = trimmed;

    if (/^reminder[: ]/i.test(trimmed)) {
      type    = 'reminder';
      content = trimmed.replace(/^reminder[: ]+/i, '').trim();
    } else if (/^note: /i.test(trimmed)) {
      content = trimmed.replace(/^note: +/i, '').trim();
    }

    if (!content) return;

    const id = Date.now() + '_' + Math.random().toString(36).slice(2);
    notes.push({ id, text: content, createdAt: Date.now(), type });
    saveNotes();
    renderNotes();
    playBeep('save');
  }

  function deleteNote(id) {
    notes = notes.filter(function (n) { return n.id !== id; });
    saveNotes();
    renderNotes();
    playBeep('delete');
  }

  function deleteLast() {
    if (notes.length === 0) { speak('No notes to delete.'); return; }
    notes.pop();
    saveNotes();
    renderNotes();
    playBeep('delete');
  }

  function clearAll() {
    notes = [];
    saveNotes();
    renderNotes();
    playBeep('delete');
  }

  // ── Render ─────────────────────────────────────────────
  function renderNotes() {
    notesList.innerHTML = '';
    notes.forEach(function (note) {
      const li = document.createElement('li');
      li.className = 'note note--' + note.type;

      const metaEl = document.createElement('div');
      metaEl.className = 'note-meta';

      const typeEl = document.createElement('span');
      typeEl.className = 'note-type';
      typeEl.textContent = note.type;

      const timeEl = document.createElement('span');
      timeEl.className = 'note-time';
      timeEl.textContent = formatTime(note.createdAt);

      metaEl.appendChild(typeEl);
      metaEl.appendChild(timeEl);

      const textEl = document.createElement('span');
      textEl.className = 'note-text';
      textEl.textContent = note.text;

      const actionsEl = document.createElement('div');
      actionsEl.className = 'note-actions';

      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'note-btn note-read';
      readBtn.setAttribute('aria-label', 'Read note');
      readBtn.textContent = 'Read';
      readBtn.addEventListener('click', function () { speakNote(note); });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'note-btn note-delete';
      delBtn.setAttribute('aria-label', 'Delete note');
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () {
        ensureAudioCtx();
        deleteNote(note.id);
      });

      actionsEl.appendChild(readBtn);
      actionsEl.appendChild(delBtn);

      li.appendChild(metaEl);
      li.appendChild(textEl);
      li.appendChild(actionsEl);
      notesList.appendChild(li);
    });
  }

  // ── TTS ────────────────────────────────────────────────
  function speak(text) {
    if (!text.trim()) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  function speakNote(note) {
    speak(formatTime(note.createdAt) + '. ' + note.text);
  }

  // ── Voice command matching ─────────────────────────────
  function matchCommand(transcript) {
    // Strip common leading filler words
    const t = transcript.toLowerCase().trim()
      .replace(/^(please|ok|okay)\s+/, '');
    for (var key in VOICE_COMMANDS) {
      if (VOICE_COMMANDS[key].indexOf(t) !== -1) return key;
    }
    return null;
  }

  // ── Recognition ───────────────────────────────────────
  function initRecognition() {
    const rec = new SpeechRecognition();
    rec.continuous     = true;
    rec.interimResults = true;
    rec.lang           = 'en-US';

    rec.onresult = function (e) {
      var interim = '';
      var final   = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final   += e.results[i][0].transcript;
        else                       interim += e.results[i][0].transcript;
      }

      setInterim(interim);
      if (!final) return;
      setInterim('');

      // Handle pending "clear all" confirmation
      if (pendingClearAll) {
        pendingClearAll = false;
        const t = final.toLowerCase().trim();
        if (t === 'yes' || t.startsWith('yes ')) {
          clearAll();
          setStatus('Listening…');
        } else {
          speak('Cancelled.');
          setStatus('Listening…');
        }
        return;
      }

      const cmd = matchCommand(final);
      switch (cmd) {
        case 'stop':
          stopListening();
          break;
        case 'readLast':
          if (notes.length === 0) speak('You have no notes yet.');
          else speakNote(notes[notes.length - 1]);
          break;
        case 'deleteLast':
          deleteLast();
          break;
        case 'clearAll':
          pendingClearAll = true;
          setStatus('Say "yes" to clear all notes, or anything else to cancel.');
          speak('Say yes to clear all notes, or anything else to cancel.');
          break;
        case 'help':
          speak(HELP_TEXT);
          break;
        default:
          addNote(final);
      }
    };

    rec.onerror = function (e) {
      if (e.error === 'not-allowed') {
        showError('Microphone access denied.');
        playBeep('error');
        isListening = false;
        updateMicBtn();
      } else if (e.error !== 'no-speech') {
        setStatus('');
      }
    };

    rec.onend = function () {
      if (isListening) {
        try { rec.start(); } catch (_) {}
      } else {
        setInterim('');
        setStatus('');
        updateMicBtn();
      }
    };

    return rec;
  }

  function stopListening() {
    isListening     = false;
    pendingClearAll = false;
    setInterim('');
    recognition.stop();
    updateMicBtn();
  }

  recognition = initRecognition();

  micBtn.addEventListener('click', function () {
    ensureAudioCtx();
    if (isListening) { stopListening(); return; }
    isListening = true;
    updateMicBtn();
    setStatus('Listening…');
    playBeep('start');
    try {
      recognition.start();
    } catch (_) {
      showError('Could not start recognition.');
      isListening = false;
      updateMicBtn();
    }
  });

  readAllBtn.addEventListener('click', function () {
    ensureAudioCtx();
    speechSynthesis.cancel();
    if (notes.length === 0) { speak('You have no notes yet.'); return; }
    var i = 0;
    function next() {
      if (i >= notes.length) return;
      const u = new SpeechSynthesisUtterance(
        formatTime(notes[i].createdAt) + '. ' + notes[i].text
      );
      u.lang = 'en-US';
      u.onend = function () { i++; next(); };
      speechSynthesis.speak(u);
    }
    next();
  });

  readLastBtn.addEventListener('click', function () {
    ensureAudioCtx();
    if (notes.length === 0) { speak('You have no notes yet.'); return; }
    speakNote(notes[notes.length - 1]);
  });

  if (!storageAvailable) {
    showError('Storage unavailable — notes will be lost on page refresh.');
  }

  renderNotes();
})();
