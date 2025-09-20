import { AudioProcessor } from './AudioProcessor.js';
import { UIManager } from './UIManager.js';
import { PreferencesManager } from './PreferencesManager.js';

export class BassTrainer {
  constructor() {
    this.bassConfigurations = {
      4: { E: 28, A: 33, D: 38, G: 43 },
      5: { B: 23, E: 28, A: 33, D: 38, G: 43 },
      6: { B: 23, E: 28, A: 33, D: 38, G: 43, C: 48 }
    };
    
    this.currentBassType = 4;
    
    this.audioProcessor = new AudioProcessor();
    this.ui = new UIManager();
    this.preferences = new PreferencesManager();
    
    this.currentChallenge = null;
    this.score = 0;
    this.timerId = null;
    this.challengeActive = false;
    this.paused = false;
    this.timeLeft = 0;
    this.totalTime = 0;
    this.isRunning = false;

    this.init();
  }

  init() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.setupUI();
        this.bindEvents();
        this.loadPreferences();
      });
    } else {
      this.setupUI();
      this.bindEvents();
      this.loadPreferences();
    }
  }

  setupUI() {
    console.log('Setting up UI...');
    this.ui.updateConnectionStatus(false);
    
    // Initialize strings for default bass type
    this.updateStringsForBassType(this.currentBassType);
    this.updateUI();
  }

  updateStringsForBassType(bassType, selectedStrings = []) {
    this.currentBassType = bassType;
    
    // Update available strings in UI
    this.ui.updateAvailableStrings(this.bassConfigurations, bassType, selectedStrings);
    
    // Rebind string events
    this.ui.bindStringEvents(() => {
      this.updateUI();
      this.preferences.autoSave();
    });
    
    console.log(`Switched to ${bassType}-string bass configuration`);
  }

  bindEvents() {
    const callbacks = {
      onStart: () => this.startGame(),
      onPause: () => this.togglePause(),
      onSelectionChange: () => this.updateUI(),
      onBassTypeChange: () => this.handleBassTypeChange(),
      onSpacePress: () => {
        if (this.isRunning) {
          this.togglePause();
        } else {
          this.startGame();
        }
      },
      onEscape: () => this.stop(),
      onReset: () => this.reset()
    };

    this.ui.bindEvents(callbacks);
    this.ui.bindNoteEvents(() => {
      this.updateUI();
      this.preferences.autoSave();
    });
    this.ui.addKeyboardShortcuts(callbacks);
  }

  handleBassTypeChange() {
    const newBassType = this.ui.getBassType();
    const prefs = this.preferences.load();
    const savedStringsForType = prefs.strings[newBassType] || this.preferences.defaultPrefs.strings[newBassType];
    
    this.updateStringsForBassType(newBassType, savedStringsForType);
    this.preferences.applyStringPreferences(prefs, newBassType);
    this.updateUI();
    this.preferences.autoSave();
  }

  loadPreferences() {
    const prefs = this.preferences.load();
    this.preferences.applyPreferences(prefs);
    
    // Set up bass type and strings
    this.currentBassType = prefs.bassType;
    this.updateStringsForBassType(this.currentBassType, prefs.strings[this.currentBassType]);
    this.preferences.applyStringPreferences(prefs, this.currentBassType);
    
    this.preferences.setupAutoSave();
    this.updateUI();
  }

  updateUI() {
    const selectedStrings = this.ui.getSelectedStrings();
    const selectedNotes = this.ui.getSelectedNotes();
    const hasValidSelection = selectedStrings.length > 0 && selectedNotes.length > 0;
    
    this.ui.setButtonStates(!hasValidSelection && !this.isRunning, !this.isRunning);
  }

  generateChallenge() {
    const mode = this.ui.getMode ? this.ui.getMode() : 'notes';
    const selectedStrings = this.ui.getSelectedStrings();
    const selectedNotes = this.ui.getSelectedNotes();

    if (!selectedStrings.length || !selectedNotes.length) {
      return null;
    }

    const currentBassStrings = this.bassConfigurations[this.currentBassType];

    if (mode === 'numbers') {
      const practiceKey = this.ui.getPracticeKey ? this.ui.getPracticeKey() : 'C';
      const degrees = this.ui.getSelectedDegrees ? this.ui.getSelectedDegrees() : ['1','2','3','4','5','6','7'];
      const targetString = this.ui.getTargetString ? this.ui.getTargetString() : 'auto';
      // Approximate major scale semitone steps from key root
      const majorSteps = { '1':0,'b2':1,'2':2,'b3':3,'3':4,'4':5,'#4':6,'b5':6,'5':7,'b6':8,'6':9,'b7':10,'7':11 };
      const rootMidi = 60; // Use C4 base then transpose by key offset
      const keyOffsets = {C:0,'G':7,'D':2,'A':9,'E':4,'B':11,'F#':6,'Db':1,'Ab':8,'Eb':3,'Bb':10,'F':5};
      const offset = keyOffsets[practiceKey] ?? 0;

      // Choose degree and string
      const degree = degrees[Math.floor(Math.random()*degrees.length)];
      const semis = (rootMidi + offset + majorSteps[degree]) % 12;

      // Find a matching midi on available strings within first 12 frets
      const candidates = [];
      const stringsToUse = targetString !== 'auto' ? [targetString] : selectedStrings;
      stringsToUse.forEach(stringName => {
        const openMidi = currentBassStrings[stringName];
        for (let fret=0; fret<=12; fret++) {
          const midi = openMidi + fret;
          if (midi % 12 === semis) {
            candidates.push({ string: stringName, fret, midi });
          }
        }
      });
      if (candidates.length) {
        const pick = candidates[Math.floor(Math.random()*candidates.length)];
        const { name, octave } = this.audioProcessor.freqToNote(440 * Math.pow(2, (pick.midi - 69) / 12));
        return { ...pick, name, octave, degree, key: practiceKey, mode };
      }
      return null;
    }

    // Note-by-note mode: respect multi-select Notes to Practice
    if (mode === 'notes') {
      const pool = selectedNotes.length ? selectedNotes : this.preferences.defaultPrefs.notes;
      let note = null;
      let attempts = 0;
      while (!note && attempts < 50) {
        const string = selectedStrings[Math.floor(Math.random() * selectedStrings.length)];
        const fret = Math.floor(Math.random() * 13);
        const midi = currentBassStrings[string] + fret;
        const { name, octave } = this.audioProcessor.freqToNote(440 * Math.pow(2, (midi - 69) / 12));
        if (pool.includes(name)) {
          note = { string, fret, midi, name, octave };
        }
        attempts++;
      }
      return note;
    }

    let note = null;
    let attempts = 0;
    while (!note && attempts < 50) {
      const string = selectedStrings[Math.floor(Math.random() * selectedStrings.length)];
      const fret = Math.floor(Math.random() * 13);
      const midi = currentBassStrings[string] + fret;
      const { name, octave } = this.audioProcessor.freqToNote(440 * Math.pow(2, (midi - 69) / 12));
      if (selectedNotes.includes(name)) {
        note = { string, fret, midi, name, octave };
      }
      attempts++;
    }

    return note;
  }

  getSpokenNoteName(noteName) {
    if (!noteName) return '';
    const nameStr = String(noteName);
    const letter = nameStr.charAt(0).toUpperCase();
    const accidental = nameStr.charAt(1);
    if (accidental === 'b') return `${letter} flat`;
    if (accidental === '#') return `${letter} sharp`;
    return letter;
  }

  startNewChallenge() {
    if (this.paused) return;
    
    clearInterval(this.timerId);
    this.challengeActive = true;
    this.ui.showFeedback("", "");

    // Ensure Session tab is visible when a challenge starts
    this.ui.switchTab && this.ui.switchTab('session');

    const challenge = this.generateChallenge();
    if (!challenge) {
      this.ui.updateChallenge("⚠️ Please select strings & notes to practice!");
      return;
    }

    this.currentChallenge = challenge;
    const formattedNote = this.ui.formatNoteHTML ? this.ui.formatNoteHTML(challenge.name) : `${challenge.name}`;
    const isNumbersMode = challenge.mode === 'numbers';
    const mainInstruction = isNumbersMode
      ? `Key of ${challenge.key} - degree ${challenge.degree} on ${challenge.string} string`
      : `Play ${formattedNote} on ${challenge.string} string`;
    const subtext = isNumbersMode
      ? `(target note ${challenge.name}${challenge.octave}) • fret ${challenge.fret}`
      : `(octave ${challenge.octave}) • fret ${challenge.fret}`;
    const spokenNote = this.getSpokenNoteName(challenge.name);
    const degreeVoice = (d => d.replace('b','flat ').replace('#','sharp '))(challenge.degree || '');
    const audioInstruction = isNumbersMode
      ? `Key of ${challenge.key} - degree ${degreeVoice} on the ${challenge.string} string`
      : `Play ${spokenNote} on the ${challenge.string} string`;
    if (this.ui.setChallengeWithSubtext) {
      this.ui.setChallengeWithSubtext(`🎯 ${mainInstruction}`, subtext);
    } else {
      this.ui.updateChallenge(`🎯 ${mainInstruction} — ${subtext}`);
    }
    if (this.ui.speakInstruction) {
      this.ui.speakInstruction(audioInstruction);
    }

    const difficulty = this.ui.getDifficulty();
    this.timeLeft = difficulty;
    this.totalTime = difficulty;
    this.ui.updateTimer(this.timeLeft);
    this.ui.updateTimerProgress(this.timeLeft, this.totalTime);

    this.timerId = setInterval(() => {
      if (this.paused) return;
      this.timeLeft--;
      if (this.timeLeft >= 0) {
        this.ui.updateTimer(this.timeLeft);
        this.ui.updateTimerProgress(this.timeLeft, this.totalTime);
      }
      if (this.timeLeft < 0) {
        clearInterval(this.timerId);
        this.challengeActive = false;
        this.ui.showFeedback("wrong", "⏰ Time's up! Try again.");
        setTimeout(() => this.startNewChallenge(), 1500);
      }
    }, 1000);
  }

  onPitchDetected = (note, clarity) => {
    if (note) {
      const targetFreq = this.currentChallenge ? 
        440 * Math.pow(2, (this.currentChallenge.midi - 69) / 12) : null;
      const accuracy = this.audioProcessor.calculateAccuracy(note.frequency, targetFreq);
      
      const noteHTML = this.ui.formatNoteHTML ? this.ui.formatNoteHTML(note.name, note.octave) : `${note.name}${note.octave}`;
      this.ui.updateDetection(noteHTML, note.frequency, accuracy);
      
      this.checkNote(note.midi, accuracy);
    } else {
      this.ui.updateDetection(null, null, null);
    }
  }

  checkNote(detectedMidi, accuracy) {
    if (!this.currentChallenge || !this.challengeActive || this.paused) return;
    
    if (detectedMidi === this.currentChallenge.midi) {
      this.score++;
      this.ui.updateScore(this.score);
      this.ui.showFeedback("correct", `🎉 Perfect! +1 point`);
      this.challengeActive = false;
      clearInterval(this.timerId);
      setTimeout(() => this.startNewChallenge(), 1200);
    }
  }

  async startGame() {
    try {
      await this.audioProcessor.initialize();
      this.ui.updateConnectionStatus(true);
      
      this.ui.setButtonStates(true, false);
      this.isRunning = true;
      
      this.audioProcessor.start(this.onPitchDetected);
      this.startNewChallenge();
      
    } catch (error) {
      console.error('Error starting game:', error);
      this.ui.showFeedback("wrong", "❌ Could not access microphone. Please check permissions.");
      this.ui.updateConnectionStatus(false);
    }
  }

  togglePause() {
    this.paused = !this.paused;
    
    if (this.paused) {
      this.ui.setButtonStates(true, false, '▶ Resume');
      this.ui.showFeedback("", "⏸️ Paused");
    } else {
      this.ui.setButtonStates(true, false, '⏸ Pause');
      this.ui.showFeedback("", "");
    }
  }

  stop() {
    this.isRunning = false;
    this.challengeActive = false;
    this.paused = false;
    clearInterval(this.timerId);
    
    this.audioProcessor.stop();
    
    this.ui.setButtonStates(false, true);
    this.ui.updateConnectionStatus(false);
    this.ui.showFeedback("", "");
    this.ui.updateChallenge("Ready to start training!");
    this.ui.resetTimer();
    this.ui.resetDetection();
    
    this.updateUI();
  }

  reset() {
    this.stop();
    this.score = 0;
    this.ui.updateScore(this.score);
    this.preferences.reset();
  }
}