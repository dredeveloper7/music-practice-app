import { PitchDetector } from "https://esm.sh/pitchy@4";

export class AudioProcessor {
  constructor() {
    this.A4 = 440;
    this.rawNoteNames = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
    this.preferredNames = {
      "C#": "C#", "Db": "C#", "D#": "Eb", "Eb": "Eb",
      "F#": "F#", "Gb": "F#", "G#": "Ab", "Ab": "Ab",
      "A#": "Bb", "Bb": "Bb",
    };
    
    this.audioContext = null;
    this.analyser = null;
    this.detector = null;
    this.buffer = null;
    this.isRunning = false;
    this.onPitchDetected = null;
  }

  freqToNote(freq) {
    const noteNumber = Math.round(12 * Math.log2(freq / this.A4) + 69);
    let rawName = this.rawNoteNames[noteNumber % 12];
    let finalName = this.preferredNames[rawName] || rawName;
    return { 
      name: finalName, 
      octave: Math.floor(noteNumber/12)-1, 
      midi: noteNumber,
      frequency: freq
    };
  }

  calculateAccuracy(detectedFreq, targetFreq) {
    if (!targetFreq || !detectedFreq) return 0;
    const ratio = Math.abs(detectedFreq - targetFreq) / targetFreq;
    return Math.max(0, Math.round((1 - ratio) * 100));
  }

  async initialize() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: false, 
          noiseSuppression: false,
          autoGainControl: false,
          latency: 0
        } 
      });
      
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 4096;
      this.analyser.smoothingTimeConstant = 0.3;
      source.connect(this.analyser);

      this.detector = PitchDetector.forFloat32Array(this.analyser.fftSize);
      this.buffer = new Float32Array(this.analyser.fftSize);
      
      console.log('Audio processor initialized successfully');
      return true;
    } catch (error) {
      console.error('Error initializing audio processor:', error);
      throw error;
    }
  }

  start(onPitchDetected) {
    if (!this.analyser || !this.detector) {
      throw new Error('Audio processor not initialized');
    }
    
    this.onPitchDetected = onPitchDetected;
    this.isRunning = true;
    this.processPitch();
  }

  stop() {
    this.isRunning = false;
    this.onPitchDetected = null;
  }

  processPitch() {
    if (!this.isRunning) return;
    
    this.analyser.getFloatTimeDomainData(this.buffer);
    const [pitch, clarity] = this.detector.findPitch(this.buffer, this.audioContext.sampleRate);
    
    if (clarity > 0.85 && pitch > 20 && pitch < 2000) {
      const note = this.freqToNote(pitch);
      if (this.onPitchDetected) {
        this.onPitchDetected(note, clarity);
      }
    } else {
      if (this.onPitchDetected) {
        this.onPitchDetected(null, clarity);
      }
    }
    
    if (this.isRunning) {
      requestAnimationFrame(() => this.processPitch());
    }
  }

  pause() {
    // Audio processing continues but we can control the flow externally
  }

  resume() {
    // No special action needed as processing is continuous
  }
}