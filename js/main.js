import { BassTrainer } from './BassTrainer.js';

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  console.log('🎸 Bass Trainer Pro - Starting up...');
  
  try {
    const bassTrainer = new BassTrainer();
    
    // Make bassTrainer globally accessible for debugging
    window.bassTrainer = bassTrainer;
    
    console.log('✅ Bass Trainer Pro initialized successfully');
    
    // Add PWA capabilities
    registerServiceWorker();
    
    // Add performance monitoring
    setupPerformanceMonitoring();
    
    // Add mobile enhancements
    setupMobileEnhancements();
    
    // Global error handling
    setupErrorHandling();
    
  } catch (error) {
    console.error('❌ Failed to initialize Bass Trainer Pro:', error);
    showStartupError(error);
  }
});

// Service Worker registration for PWA capabilities
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('data:text/javascript,console.log("SW registered")')
      .then(() => console.log('Service Worker registered'))
      .catch(err => console.log('Service Worker registration failed:', err));
  }
}

// Performance monitoring
function setupPerformanceMonitoring() {
  if ('PerformanceObserver' in window) {
    const perfObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'measure') {
          console.log(`⚡ ${entry.name}: ${entry.duration.toFixed(2)}ms`);
        }
      }
    });
    
    if (PerformanceObserver.supportedEntryTypes.includes('measure')) {
      perfObserver.observe({ entryTypes: ['measure'] });
    }
  }
}

// Mobile-specific enhancements
function setupMobileEnhancements() {
  // Prevent overscroll on mobile
  let touchStartY = 0;
  document.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
  });

  document.addEventListener('touchmove', (e) => {
    const touchY = e.touches[0].clientY;
    const deltaY = touchStartY - touchY;
    
    // Prevent overscroll
    if (deltaY < 0 && window.scrollY <= 0) {
      e.preventDefault();
    }
  }, { passive: false });

  // Add haptic feedback for mobile devices
  const vibrate = (pattern = 50) => {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  };

  // Enhance button feedback
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn') || 
        e.target.classList.contains('toggle-btn') || 
        e.target.classList.contains('note-chip')) {
      vibrate(25);
    }
  });
}

// Global error handling
function setupErrorHandling() {
  window.addEventListener('error', (e) => {
    console.error('🚨 Bass Trainer Error:', e.error);
    showError('Something went wrong. Please refresh the page.');
  });

  window.addEventListener('unhandledrejection', (e) => {
    console.error('🚨 Unhandled Promise Rejection:', e.reason);
    e.preventDefault();
    showError('An unexpected error occurred.');
  });
}

// Error display functions
function showError(message) {
  const feedback = document.getElementById('feedback');
  if (feedback) {
    feedback.textContent = `❌ ${message}`;
    feedback.className = 'feedback wrong';
    setTimeout(() => {
      feedback.className = 'feedback';
      feedback.textContent = '';
    }, 5000);
  }
}

function showStartupError(error) {
  const container = document.querySelector('.app-container');
  if (container) {
    container.innerHTML = `
      <div class="card">
        <h1 style="color: #ef4444; margin-bottom: 20px;">⚠️ Startup Error</h1>
        <p style="color: #a1a1aa; margin-bottom: 20px;">
          Bass Trainer Pro failed to initialize. Please refresh the page and try again.
        </p>
        <button onclick="window.location.reload()" style="
          padding: 12px 24px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
        ">
          🔄 Refresh Page
        </button>
        <details style="margin-top: 20px; text-align: left;">
          <summary style="cursor: pointer; color: #6b7280;">Technical Details</summary>
          <pre style="margin-top: 10px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 4px; font-size: 12px; overflow: auto;">
${error.stack || error.message}
          </pre>
        </details>
      </div>
    `;
  }
}

// Expose utilities for debugging
window.BassTrainerUtils = {
  showError,
  vibrate: (pattern = 50) => {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  },
  checkAudioSupport: () => {
    return {
      audioContext: !!(window.AudioContext || window.webkitAudioContext),
      getUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      webAudio: 'createAnalyser' in (new (window.AudioContext || window.webkitAudioContext)())
    };
  }
};