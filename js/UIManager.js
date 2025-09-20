export class UIManager {
  constructor() {
    this.elements = this.cacheElements();
    this.audioContext = null;
    this.initCardElement();
    this.updateModeControls && this.updateModeControls();
  }

  cacheElements() {
    return {
      scoreDisplay: document.getElementById('scoreDisplay'),
      streakDisplay: document.getElementById('streakDisplay'),
      levelDisplay: document.getElementById('levelDisplay'),
      statusDot: document.getElementById('statusDot'),
      statusText: document.getElementById('statusText'),
      challengeText: document.getElementById('challengeText'),
      timerText: document.getElementById('timerText'),
      detectedNote: document.getElementById('detectedNote'),
      frequency: document.getElementById('frequency'),
      accuracy: document.getElementById('accuracy'),
      feedback: document.getElementById('feedback'),
      startBtn: document.getElementById('startBtn'),
      pauseBtn: document.getElementById('pauseBtn'),
      difficulty: document.getElementById('difficulty'),
      mode: document.getElementById('mode'),
      practiceKey: document.getElementById('practiceKey'),
      degreesGroup: document.getElementById('degrees'),
      targetString: document.getElementById('targetString'),
      voicePrompts: document.getElementById('voicePrompts'),
      bassType: document.getElementById('bassType'),
      stringChoices: document.getElementById('stringChoices'),
      progressCircle: document.querySelector('.progress-ring-circle'),
      card: document.querySelector('.card'),
      correctSound: document.getElementById('correctSound'),
      tabConfig: document.getElementById('tabConfig'),
      tabSession: document.getElementById('tabSession'),
      configPanel: document.getElementById('configPanel'),
      sessionPanel: document.getElementById('sessionPanel')
    };
  }

  initCardElement() {
    // Ensure card element reference exists even if constructed pre-DOM ready
    if (!this.elements.card) {
      this.elements.card = document.querySelector('.card');
    }
  }

  ensureAudioContext() {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
      }
    }
    return this.audioContext;
  }

  async playCorrectChime() {
    try {
      // Prefer provided audio element if present
      if (this.elements.correctSound) {
        const el = this.elements.correctSound;
        el.currentTime = 0;
        await el.play();
        return;
      }
      const ctx = this.ensureAudioContext();
      if (!ctx) return;
      // Resume context if suspended (iOS/Chrome policies)
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const now = ctx.currentTime;
      const duration = 0.12;

      const createBeep = (frequency, startTime, gainValue = 0.08) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, startTime);
        gain.gain.setValueAtTime(gainValue, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        osc.connect(gain).connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      // Pleasant ascending two-tone chime
      createBeep(660, now);            // E5
      createBeep(880, now + 0.08);     // A5 slightly after
    } catch (_) {
      // Silently ignore audio errors
    }
  }

  flashCardSuccess() {
    if (!this.elements.card) return;
    this.elements.card.classList.remove('glow-success');
    // Force reflow to restart animation if already applied
    // eslint-disable-next-line no-unused-expressions
    void this.elements.card.offsetWidth;
    this.elements.card.classList.add('glow-success');
    // Remove class after animation to keep DOM clean
    setTimeout(() => {
      if (this.elements && this.elements.card) {
        this.elements.card.classList.remove('glow-success');
      }
    }, 800);
  }

  updateScore(score) {
    this.elements.scoreDisplay.textContent = `Score: ${score}`;
  }
  
  updateStreak(streak) {
    if (this.elements.streakDisplay) {
      this.elements.streakDisplay.textContent = streak;
    }
  }
  
  updateLevel(level) {
    if (this.elements.levelDisplay) {
      this.elements.levelDisplay.textContent = level;
    }
  }

  updateConnectionStatus(connected) {
    if (this.elements.statusDot && this.elements.statusText) {
      if (connected) {
        this.elements.statusDot.classList.add('connected');
        this.elements.statusText.textContent = 'Connected';
      } else {
        this.elements.statusDot.classList.remove('connected');
        this.elements.statusText.textContent = 'Disconnected';
      }
    }
  }

  updateChallenge(text) {
    this.elements.challengeText.innerHTML = text;
  }

  setChallengeWithSubtext(mainHTML, subtext) {
    if (!this.elements.challengeText) return;
    const sub = subtext ? `<div class="challenge-subtext">${subtext}</div>` : '';
    this.elements.challengeText.innerHTML = `<div class="challenge-main">${mainHTML}</div>${sub}`;
  }

  isVoiceEnabled() {
    return !!this.elements.voicePrompts?.checked;
  }

  speakInstruction(text) {
    try {
      if (!this.isVoiceEnabled()) return;
      const synth = window.speechSynthesis;
      if (!synth || !text) return;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      const voices = synth.getVoices();
      const preferred = voices.find(v => /en-US|en_GB|English/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      synth.speak(utter);
    } catch (_) {
      // ignore TTS errors
    }
  }

  updateTimer(timeLeft) {
    this.elements.timerText.textContent = timeLeft;
  }

  updateTimerProgress(timeLeft, totalTime) {
    const circumference = 351.86;
    const progress = totalTime > 0 ? (timeLeft / totalTime) : 0;
    const offset = circumference - (progress * circumference);
    this.elements.progressCircle.style.strokeDashoffset = offset;
  }

  updateDetection(note, frequency, accuracy) {
    this.elements.detectedNote.innerHTML = note || '--';
    this.elements.frequency.textContent = frequency ? `${frequency.toFixed(1)} Hz` : '-- Hz';
    this.elements.accuracy.textContent = accuracy !== null ? `${accuracy}%` : '--%';
  }

  formatNoteHTML(name, octave) {
    if (!name) return '';
    const letter = name.charAt(0);
    const accidental = name.charAt(1);
    const accidentalHTML = accidental === 'b' ? '<span class="accidental">♭</span>' : (accidental === '#' ? '<span class="accidental">♯</span>' : '');
    const octaveHTML = typeof octave === 'number' ? `<span class="octave-small">(octave ${octave})</span>` : '';
    return `<span class="note-display">${letter}${accidentalHTML}${octave ? '' : ''}</span>`;
  }

  showFeedback(type, text, duration = 2000) {
    this.elements.feedback.textContent = text;
    this.elements.feedback.className = `feedback ${type}`;
    
    if (type === 'correct') {
      this.flashCardSuccess();
      this.playCorrectChime();
    }

    if (type && duration > 0) {
      setTimeout(() => {
        this.elements.feedback.className = 'feedback';
        this.elements.feedback.textContent = '';
      }, duration);
    }
  }

  setButtonStates(startDisabled, pauseDisabled, pauseText = '⏸ Pause') {
    this.elements.startBtn.disabled = startDisabled;
    this.elements.pauseBtn.disabled = pauseDisabled;
    this.elements.pauseBtn.innerHTML = `<span>${pauseText.split(' ')[0]}</span> ${pauseText.split(' ')[1]}`;
  }

  getSelectedStrings() {
    return [...document.querySelectorAll("#stringChoices .toggle-btn.active")]
      .map(btn => btn.dataset.string);
  }

  getSelectedNotes() {
    return [...document.querySelectorAll(".note-chip.active")]
      .map(chip => chip.dataset.note);
  }

  getDifficulty() {
    return parseInt(this.elements.difficulty.value);
  }

  getMode() {
    return this.elements.mode ? this.elements.mode.value : 'notes';
  }

  getPracticeKey() {
    return this.elements.practiceKey ? this.elements.practiceKey.value : 'C';
  }

  getSelectedDegrees() {
    if (!this.elements.degreesGroup) return ['1','2','3','4','5','6','7'];
    return [...this.elements.degreesGroup.querySelectorAll('.toggle-btn.active')]
      .map(btn => btn.dataset.degree);
  }

  getTargetString() {
    return this.elements.targetString ? this.elements.targetString.value : 'auto';
  }

  updateModeControls() {
    const mode = this.getMode();
    const numbersVisible = mode === 'numbers';
    ['numbersControls', 'keyControls', 'stringTargetControls'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = numbersVisible ? '' : 'none';
    });
  }

  getBassType() {
    return parseInt(this.elements.bassType.value);
  }

  updateAvailableStrings(bassConfigurations, currentBassType, selectedStrings = []) {
    const stringOrder = ['B', 'E', 'A', 'D', 'G', 'C']; // Physical order on bass
    const availableStrings = Object.keys(bassConfigurations[currentBassType]);
    
    // Clear existing strings
    this.elements.stringChoices.innerHTML = '';
    
    // Add strings in correct order
    stringOrder.forEach(stringName => {
      if (availableStrings.includes(stringName)) {
        const btn = document.createElement('div');
        btn.className = 'toggle-btn';
        btn.textContent = stringName;
        btn.dataset.string = stringName;
        
        // Set active state based on selectedStrings or default to all active
        if (selectedStrings.length > 0) {
          btn.classList.toggle('active', selectedStrings.includes(stringName));
        } else {
          btn.classList.add('active');
        }
        
        this.elements.stringChoices.appendChild(btn);
      }
    });
    
    console.log(`Updated strings for ${currentBassType}-string bass:`, availableStrings);
  }

  resetTimer() {
    this.elements.timerText.textContent = '--';
    this.updateTimerProgress(0, 1);
  }

  resetDetection() {
    this.updateDetection(null, null, null);
  }

  bindEvents(callbacks) {
    // Bass type selection
    this.elements.bassType.addEventListener('change', callbacks.onBassTypeChange);

    // Control events
    this.elements.startBtn.addEventListener('click', callbacks.onStart);
    this.elements.pauseBtn.addEventListener('click', callbacks.onPause);
    this.elements.difficulty.addEventListener('change', callbacks.onSelectionChange);
    if (this.elements.mode) this.elements.mode.addEventListener('change', () => { this.updateModeControls(); if (callbacks.onSelectionChange) callbacks.onSelectionChange(); });
    if (this.elements.practiceKey) this.elements.practiceKey.addEventListener('change', callbacks.onSelectionChange);
    if (this.elements.voicePrompts) {
      this.elements.voicePrompts.addEventListener('change', callbacks.onSelectionChange);
    }

    // Tabs
    if (this.elements.tabConfig && this.elements.tabSession) {
      this.elements.tabConfig.addEventListener('click', () => this.switchTab('config'));
      this.elements.tabSession.addEventListener('click', () => this.switchTab('session'));
    }
  }

  switchTab(tab) {
    const isConfig = tab === 'config';
    const { tabConfig, tabSession, configPanel, sessionPanel } = this.elements;
    if (!tabConfig || !tabSession || !configPanel || !sessionPanel) return;

    tabConfig.classList.toggle('active', isConfig);
    tabSession.classList.toggle('active', !isConfig);
    configPanel.classList.toggle('active', isConfig);
    sessionPanel.classList.toggle('active', !isConfig);

    // Show score only on session
    const statusBar = document.getElementById('statusBar');
    if (statusBar) {
      statusBar.style.display = isConfig ? 'none' : '';
    }
  }

  bindStringEvents(callback) {
    // Bind events to current string buttons (called after strings are updated)
    document.querySelectorAll("#stringChoices .toggle-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        btn.classList.toggle("active");
        if (callback) callback();
      });
    });
  }

  bindNoteEvents(callback) {
    // Bind events to note chips
    document.querySelectorAll(".note-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        // Allow multi-select in all modes
        chip.classList.toggle("active");
        if (callback) callback();
      });
    });
  }

  addKeyboardShortcuts(callbacks) {
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (callbacks.onSpacePress) callbacks.onSpacePress();
      } else if (e.code === 'Escape') {
        if (callbacks.onEscape) callbacks.onEscape();
      } else if (e.code === 'KeyR' && e.ctrlKey) {
        e.preventDefault();
        if (callbacks.onReset) callbacks.onReset();
      }
    });
  }
}