export class PreferencesManager {
    constructor() {
      this.storageKey = 'bassTrainerPrefs';
      this.defaultPrefs = {
        bassType: 4,
        difficulty: '6',
        mode: 'notes',
        practiceKey: 'C',
        degrees: ['1','b2','2','b3','3','4','#4','b5','5','b6','6','b7','7'],
        targetString: 'auto',
        strings: {
          4: ['E', 'A', 'D', 'G'],
          5: ['B', 'E', 'A', 'D', 'G'],
          6: ['B', 'E', 'A', 'D', 'G', 'C']
        },
        notes: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
      };
    }
  
    save(preferences) {
      try {
        // Store in memory for Claude.ai compatibility
        window.bassTrainerPrefs = preferences;
        console.log('Preferences saved to memory');
      } catch (error) {
        console.warn('Could not save preferences:', error);
      }
    }
  
    load() {
      try {
        const prefs = window.bassTrainerPrefs;
        return prefs ? { ...this.defaultPrefs, ...prefs } : this.defaultPrefs;
      } catch (error) {
        console.warn('Could not load preferences, using defaults:', error);
        return this.defaultPrefs;
      }
    }
  
    getCurrentPreferences() {
      const bassType = parseInt(document.getElementById('bassType')?.value) || this.defaultPrefs.bassType;
      const difficulty = document.getElementById('difficulty')?.value || this.defaultPrefs.difficulty;
      
      const strings = [...document.querySelectorAll('#stringChoices .toggle-btn.active')]
        .map(btn => btn.dataset.string);
      
      const notes = [...document.querySelectorAll('.note-chip.active')]
        .map(chip => chip.dataset.note);
  
      return {
        bassType,
        difficulty,
        mode: document.getElementById('mode')?.value || this.defaultPrefs.mode,
        practiceKey: document.getElementById('practiceKey')?.value || this.defaultPrefs.practiceKey,
        degrees: [...document.querySelectorAll('#degrees .toggle-btn.active')].map(d => d.dataset.degree),
        targetString: document.getElementById('targetString')?.value || this.defaultPrefs.targetString,
        strings: {
          ...this.defaultPrefs.strings,
          [bassType]: strings.length > 0 ? strings : this.defaultPrefs.strings[bassType]
        },
        notes: notes.length > 0 ? notes : this.defaultPrefs.notes
      };
    }
  
    applyPreferences(preferences) {
      // Apply bass type
      const bassTypeSelect = document.getElementById('bassType');
      if (bassTypeSelect) {
        bassTypeSelect.value = preferences.bassType;
      }
  
      // Apply difficulty
      const difficultySelect = document.getElementById('difficulty');
      if (difficultySelect) {
        difficultySelect.value = preferences.difficulty;
      }

      // Apply mode settings
      const modeSelect = document.getElementById('mode');
      if (modeSelect) modeSelect.value = preferences.mode;
      const keySelect = document.getElementById('practiceKey');
      if (keySelect) keySelect.value = preferences.practiceKey;
      const targetString = document.getElementById('targetString');
      if (targetString) targetString.value = preferences.targetString;
      if (preferences.degrees?.length) {
        document.querySelectorAll('#degrees .toggle-btn').forEach(btn => {
          btn.classList.toggle('active', preferences.degrees.includes(btn.dataset.degree));
        });
      }
  
      // Apply note selection
      document.querySelectorAll('.note-chip').forEach(chip => {
        const isSelected = preferences.notes.includes(chip.dataset.note);
        chip.classList.toggle('active', isSelected);
      });
  
      console.log('Preferences applied:', preferences);
    }
  
    applyStringPreferences(preferences, bassType) {
      // Apply string selection for current bass type
      const stringsForBassType = preferences.strings[bassType] || this.defaultPrefs.strings[bassType];
      
      document.querySelectorAll('#stringChoices .toggle-btn').forEach(btn => {
        const isSelected = stringsForBassType.includes(btn.dataset.string);
        btn.classList.toggle('active', isSelected);
      });
  
      console.log(`Applied string preferences for ${bassType}-string bass:`, stringsForBassType);
    }
  
    autoSave() {
      const prefs = this.getCurrentPreferences();
      this.save(prefs);
    }
  
    setupAutoSave() {
      // Auto-save on bass type change
      const bassTypeSelect = document.getElementById('bassType');
      if (bassTypeSelect) {
        bassTypeSelect.addEventListener('change', () => this.autoSave());
      }
  
      // Auto-save on difficulty change
      const difficultySelect = document.getElementById('difficulty');
      if (difficultySelect) {
        difficultySelect.addEventListener('change', () => this.autoSave());
      }
  
      // Auto-save on string/note selection changes
      document.addEventListener('click', (e) => {
        if (e.target.classList.contains('toggle-btn') || e.target.classList.contains('note-chip')) {
          setTimeout(() => this.autoSave(), 100);
        }
      });
    }
  
    reset() {
      this.applyPreferences(this.defaultPrefs);
      this.save(this.defaultPrefs);
    }
  }