(function () {
  const STORAGE_KEY = 'voice-notepad-notes';

  const micBtn = document.getElementById('micBtn');
  const statusEl = document.getElementById('status');
  const notesList = document.getElementById('notesList');
  const readAllBtn = document.getElementById('readAllBtn');
  const unsupportedBanner = document.getElementById('unsupported');
  const errorBanner = document.getElementById('error');

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    unsupportedBanner.classList.remove('hidden');
    micBtn.disabled = true;
    return;
  }

  let notes = loadNotes();
  let recognition = null;
  let isListening = false;

  function loadNotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (e) {
      showError('Could not save notes.');
    }
  }

  function showError(msg) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
    setTimeout(function () {
      errorBanner.classList.add('hidden');
    }, 5000);
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function addNote(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    notes.push(trimmed);
    saveNotes();
    renderNotes();
  }

  function renderNotes() {
    notesList.innerHTML = '';
    notes.forEach(function (text, i) {
      const li = document.createElement('li');
      li.className = 'note';
      li.innerHTML =
        '<span class="note-text"></span>' +
        '<button type="button" class="note-read" aria-label="Read this note">Read</button>';
      li.querySelector('.note-text').textContent = text;
      li.querySelector('.note-read').addEventListener('click', function () {
        speak(text);
      });
      notesList.appendChild(li);
    });
  }

  function speak(text) {
    if (!text.trim()) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  function initRecognition() {
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = function (e) {
      let final = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const item = e.results[i];
        if (item.isFinal) {
          final += item[0].transcript;
        }
      }
      if (final) addNote(final);
    };

    rec.onerror = function (e) {
      if (e.error === 'not-allowed') {
        showError('Microphone access denied.');
      } else if (e.error === 'no-speech') {
        setStatus('No speech heard. Try again.');
      } else {
        setStatus('');
      }
    };

    rec.onend = function () {
      if (isListening) {
        try {
          rec.start();
        } catch (_) {}
      } else {
        setStatus('');
        micBtn.classList.remove('listening');
        micBtn.textContent = 'Tap to speak';
      }
    };

    return rec;
  }

  recognition = initRecognition();

  micBtn.addEventListener('click', function () {
    if (isListening) {
      isListening = false;
      recognition.stop();
      return;
    }
    setStatus('Listening…');
    micBtn.classList.add('listening');
    micBtn.textContent = 'Tap to stop';
    isListening = true;
    try {
      recognition.start();
    } catch (e) {
      showError('Could not start recognition.');
      isListening = false;
      micBtn.classList.remove('listening');
      micBtn.textContent = 'Tap to speak';
    }
  });

  readAllBtn.addEventListener('click', function () {
    if (notes.length === 0) return;
    speechSynthesis.cancel();
    let i = 0;
    function next() {
      if (i >= notes.length) return;
      const u = new SpeechSynthesisUtterance(notes[i]);
      u.lang = 'en-US';
      u.onend = function () {
        i++;
        next();
      };
      speechSynthesis.speak(u);
    }
    next();
  });

  renderNotes();
})();
